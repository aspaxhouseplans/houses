// Printing: takes PDF uploads, counts the pages itself, then starts a Paystack payment.
import { getDocumentProxy } from "npm:unpdf@1";
import { allowedOrigin, db, ipHash, paystackKey, readBuyer, reply, startPayment, text, tooMany } from "./shared.ts";

const MAX_BYTES = 25 * 1024 * 1024;
const SIZES = ["A0", "A1", "A2", "A3", "A4"];

/** Gives the browser a one-time address to upload one PDF to. */
export async function printUpload(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  if (!allowedOrigin(req)) return reply(req, { error: "Please upload from aspaxhouseplans.com." }, 403);
  try {
    const body = await req.json().catch(() => ({}));
    if (!/\.pdf$/i.test(text(body.filename, 200))) return reply(req, { error: "Only PDF files can be printed." }, 400);
    if (!(Number(body.size) > 0 && Number(body.size) <= MAX_BYTES)) return reply(req, { error: "Each PDF can be up to 25 MB. Send larger files on WhatsApp." }, 400);
    if (await tooMany("upload", await ipHash(req), 0, 60)) return reply(req, { error: "Too many uploads. Wait an hour, or send your files on WhatsApp." }, 429);
    const path = `${crypto.randomUUID()}.pdf`;
    const { data, error } = await db.storage.from("prints").createSignedUploadUrl(path);
    if (error) throw error;
    return reply(req, { path, token: data.token });
  } catch (e) {
    console.error("print-upload", String(e));
    return reply(req, { error: "The upload could not start. Please try again." }, 500);
  }
}

async function countPages(path: string) {
  const { data, error } = await db.storage.from("prints").download(path);
  if (error || !data) return null;
  try {
    const doc = await getDocumentProxy(new Uint8Array(await data.arrayBuffer()));
    const n = doc.numPages; await doc.loadingTask.destroy(); return n > 0 ? n : null;
  } catch { return null; }
}

export async function printCheckout(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  if (!allowedOrigin(req)) return reply(req, { error: "Please check out from aspaxhouseplans.com." }, 403);
  try {
    const body = await req.json().catch(() => ({}));
    const checked = readBuyer(body);
    if ("error" in checked) return reply(req, checked, 400);
    const delivery = text(body.delivery, 10); const address = text(body.address, 300);
    if (!["pickup", "cbd", "country"].includes(delivery)) return reply(req, { error: "Choose how to get your prints.", field: "delivery" }, 400);
    if (delivery !== "pickup" && address.length < 4) return reply(req, { error: "Tell us where to deliver.", field: "address" }, 400);
    const files: any[] = Array.isArray(body.files) ? body.files : [];
    if (!files.length || files.length > 10) return reply(req, { error: "Add between 1 and 10 PDF files.", field: "files" }, 400);

    const { data: s, error } = await db.from("settings").select("print_prices, cbd_fee, country_fee").single();
    if (error) throw error;
    const rows = []; const pagesFound: { path: string; pages: number }[] = [];
    for (const f of files) {
      const path = text(f?.path, 60); const filename = text(f?.filename, 150).replace(/[\r\n<>]/g, " ") || "drawing.pdf"; const copies = Number(f?.copies); const size = text(f?.size, 2);
      if (!/^[0-9a-f-]{36}\.pdf$/.test(path) || !SIZES.includes(size) || !Number.isInteger(copies) || copies < 1 || copies > 500) {
        return reply(req, { error: `Check the size and copies for ${filename}.`, field: "files" }, 400);
      }
      const pages = await countPages(path);
      if (!pages) return reply(req, { error: `We could not read ${filename}. It may be damaged or locked with a password. Try saving it as a new PDF, or send it on WhatsApp.`, field: "files" }, 400);
      const sheet_price = Number(s.print_prices?.[size]?.[f.colour ? "colour" : "bw"]);
      if (!(Number.isInteger(sheet_price) && sheet_price > 0)) return reply(req, { error: `We do not print ${size} online yet. Ask us on WhatsApp.`, field: "files" }, 400);
      pagesFound.push({ path, pages });
      rows.push({ filename, storage_path: path, pages, copies, size, colour: Boolean(f.colour), sheet_price, price: pages * copies * sheet_price });
    }
    const delivery_fee = delivery === "country" ? s.country_fee : delivery === "cbd" ? s.cbd_fee : 0;
    const total = rows.reduce((sum, r) => sum + r.price, 0) + delivery_fee;
    if (total !== Number(body.expectedTotal)) {
      return reply(req, { error: "The total has been updated. Check it, then pay.", pages: pagesFound, settings: s }, 409);
    }
    if (!paystackKey()) return reply(req, { error: "Online payment is not switched on yet. Order on WhatsApp instead.", offline: true }, 503);
    return await startPayment(req, checked.buyer, total,
      { kind: "print", delivery, delivery_fee, address: delivery === "pickup" ? null : address, note: text(body.note, 500) || null },
      "print_items", rows, "/blueprint-printing-services-in-kenya/");
  } catch (e) {
    console.error("print-checkout", String(e));
    return reply(req, { error: "Something went wrong and nothing was charged. Please try again." }, 500);
  }
}
