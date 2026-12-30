// Used by checkout, order and webhook.
import { createClient } from "npm:@supabase/supabase-js@2";

export const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

export const paystackKey = () => Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";

const LIVE = "https://aspaxhouseplans.com";
/** Extra addresses the shop runs on, such as a preview: set SITE_URL, separated by commas. */
const extra = () => (Deno.env.get("SITE_URL") ?? "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

/** Buyers are sent back to this address after paying, so only the shop's own sites are accepted. */
export function allowedOrigin(req: Request): string | null {
  const origin = req.headers.get("origin") ?? "";
  return [LIVE, "https://www.aspaxhouseplans.com", ...extra()].includes(origin) ? origin : null;
}

export function reply(req: Request, body: unknown, status = 200): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": allowedOrigin(req) ?? LIVE,
      "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}

export async function paystack(path: string, body?: unknown) {
  const res = await fetch("https://api.paystack.co" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${paystackKey()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status) {
    console.error("paystack", path.split("/").slice(0, 3).join("/"), res.status, json?.message);
    return null;
  }
  return json.data;
}

export const text = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

export async function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")));
  return [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** Counts recent sign-in codes or uploads, and records this one. Returns true when there have been too many. */
export async function tooMany(kind: string, ip_hash: string, perKind: number, perIp: number) {
  const since = new Date(Date.now() - 3600000).toISOString();
  const count = async (column: string, value: string) =>
    (await db.from("code_requests").select("id", { count: "exact", head: true }).eq(column, value).gte("created_at", since)).count ?? 0;
  if (await count("ip_hash", ip_hash) >= perIp || (perKind > 0 && await count("email", kind) >= perKind)) return true;
  await db.from("code_requests").insert({ email: kind, ip_hash });
  return false;
}

export interface Buyer { name: string; email: string; phone: string }
/** Checks the buyer's details. Returns a message for the form if something is wrong. */
export function readBuyer(body: any): { buyer: Buyer } | { error: string; field: string } {
  const email = text(body.email, 200).toLowerCase();
  const name = text(body.name, 100);
  let phone = text(body.phone, 30).replace(/[\s()-]/g, "");
  if (/^0[17]\d{8}$/.test(phone)) phone = "+254" + phone.slice(1);
  else if (/^254[17]\d{8}$/.test(phone)) phone = "+" + phone;
  if (!isEmail(email)) return { error: "Check your email address.", field: "email" };
  if (name.length < 2) return { error: "Enter your name.", field: "name" };
  if (!/^\+\d{9,15}$/.test(phone)) return { error: "Enter a phone number like 0712 345 678. Outside Kenya, start with + and the country code.", field: "phone" };
  return { buyer: { name, email, phone } };
}

/** Saves the order with its items, then opens a Paystack payment for it. */
export async function startPayment(req: Request, buyer: Buyer, total: number, extraFields: Record<string, unknown>, table: "order_items" | "print_items", rows: Record<string, unknown>[], cancel: string) {
  const origin = allowedOrigin(req)!;
  const ip_hash = await ipHash(req);
  const { count } = await db.from("orders").select("id", { count: "exact", head: true })
    .eq("ip_hash", ip_hash).gte("created_at", new Date(Date.now() - 600000).toISOString());
  if ((count ?? 0) >= 15) return reply(req, { error: "Too many attempts. Wait ten minutes, then try again." }, 429);

  const reference = "AHP-" + crypto.randomUUID();
  const { data: order, error } = await db.from("orders")
    .insert({ reference, ...buyer, total, ip_hash, ...extraFields }).select("id, token, number").single();
  if (error) throw error;
  const { error: itemError } = await db.from(table).insert(rows.map((r) => ({ order_id: order.id, ...r })));
  if (itemError) throw itemError;

  const tx = await paystack("/transaction/initialize", {
    email: buyer.email,
    amount: total * 100,
    currency: "KES",
    reference,
    channels: ["mobile_money", "card"],
    callback_url: `${origin}/order/?t=${order.token}`,
    metadata: {
      cancel_action: origin + cancel,
      custom_fields: [
        { display_name: "Order", variable_name: "order", value: String(order.number) },
        { display_name: "Phone", variable_name: "phone", value: buyer.phone },
      ],
    },
  });
  if (!tx?.authorization_url) {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id);
    return reply(req, { error: "We could not reach Paystack. Nothing was charged. Try again, or order on WhatsApp." }, 502);
  }
  return reply(req, { url: tx.authorization_url });
}

/**
 * Ask Paystack what happened to an order's payment, and record it.
 * Only Paystack's own answer can mark an order as paid, and the amount and currency must match.
 */
export async function settle(reference: string) {
  const { data: order } = await db.from("orders").select("*").eq("reference", reference).maybeSingle();
  if (!order || order.status === "paid") return order;

  const tx = await paystack("/transaction/verify/" + encodeURIComponent(reference));
  if (!tx || tx.reference !== reference) return order;

  if (tx.status === "success") {
    if (tx.currency !== "KES" || Number(tx.amount) < order.total * 100) {
      console.error("amount mismatch on order", order.number, tx.amount, tx.currency);
      return order;
    }
    const { data: paid, error } = await db.from("orders")
      .update({ status: "paid", paid_at: new Date().toISOString(), channel: tx.channel ?? null })
      .eq("id", order.id).neq("status", "paid").select().maybeSingle();
    if (error) throw error;
    if (paid) await emailOrder(paid).catch((e) => console.error("email", String(e)));
    return paid ?? { ...order, status: "paid" };
  }
  if (tx.status === "failed" || tx.status === "reversed") {
    await db.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
    return { ...order, status: "failed" };
  }
  return order; // abandoned or still processing: the customer may yet finish paying
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ksh = (n: number) => "KSh " + n.toLocaleString("en-KE");
const SHOP_EMAIL = () => Deno.env.get("SHOP_EMAIL") ?? "sales@aspaxhouseplans.com";

async function send(key: string, id: string, mail: { to: string; replyTo: string; subject: string; html: string; text: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": id },
    body: JSON.stringify({
      from: Deno.env.get("MAIL_FROM") ?? "Aspax House Plans <orders@aspaxhouseplans.com>",
      to: [mail.to], reply_to: mail.replyTo, subject: mail.subject, html: mail.html, text: mail.text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) console.error("resend", id.split("-")[0], res.status, (await res.text()).slice(0, 200));
  return res.ok;
}

const page = (title: string, preview: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head><body style="margin:0;background:#f7f5fc;color:#21143f;font:16px/1.55 Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${preview}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px"><tr><td style="background:#6f2bdc;color:#ffffff;padding:18px 28px;border-radius:14px 14px 0 0;font-size:18px;font-weight:bold">Aspax House Plans</td></tr><tr><td style="padding:28px"><h1 style="font-size:23px;line-height:1.25;margin:0 0 14px">${title}</h1>${body}</td></tr></table><p style="font-size:14px;color:#5b4f78;margin:16px 0">Aspax House Plans, Room 306, 3rd Floor, Pioneer House, Tom Mboya Street, Nairobi<br>WhatsApp +254 799 482 906</p></td></tr></table></body></html>`;

/** Sends a sign-in code. Returns false when email is not switched on. */
export async function emailCode(to: string, code: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return false;
  return await send(key, `code-${crypto.randomUUID()}`, {
    to, replyTo: SHOP_EMAIL(), subject: `${code} is your Aspax sign-in code`,
    html: page("Your sign-in code", "It works for a short time only.", `<p style="margin:0">Type this code on the Aspax website to sign in:</p><p style="font:bold 32px/1.2 Consolas,Menlo,monospace;letter-spacing:6px;margin:18px 0">${code}</p><p style="margin:0;font-size:15px;color:#5b4f78">If you did not ask for this, ignore this email. Never share the code with anyone, including us.</p>`),
    text: `Your Aspax sign-in code is ${code}\n\nType it on the Aspax website to sign in. If you did not ask for this, ignore this email. Never share the code with anyone, including us.`,
  });
}

export const printLine = (i: any) => `${i.filename} (${i.pages} ${i.pages === 1 ? "page" : "pages"} × ${i.copies}, ${i.size}, ${i.colour ? "colour" : "black and white"})`;
export const deliveryText = (o: any) => o.delivery === "pickup" ? "Collect from our office at Room 306, 3rd Floor, Pioneer House, Tom Mboya Street, Nairobi" : o.delivery === "cbd" ? `Delivery in Nairobi CBD: ${o.address}` : `Delivery: ${o.address}`;

/** When an order is paid: the buyer gets their order link, and the shop gets a notice. Needs RESEND_API_KEY. */
async function emailOrder(order: Record<string, any>) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  const print = order.kind === "print";
  const site = extra()[0] ?? LIVE;
  const link = `${site}/order/?t=${order.token}`;
  const { data } = print
    ? await db.from("print_items").select("*").eq("order_id", order.id).order("id")
    : await db.from("order_items").select("product_id, name, price, products(file_ready)").eq("order_id", order.id).order("id");
  const items = ((data ?? []) as any[]).map((i) => ({ ...i, name: print ? printLine(i) : i.name }));
  const waiting = print ? [] : items.filter((i) => !i.products?.file_ready);
  if (print && order.delivery_fee) items.push({ name: "Delivery", price: order.delivery_fee });
  const note = print
    ? `We are getting your drawings ready to print. ${deliveryText(order)}. We will message you on ${order.phone} when they are ready.`
    : waiting.length
    ? `We will send ${waiting.length === items.length ? "your files" : "the rest of your files"} to this address during working hours, Monday to Friday, 8am to 5pm.`
    : "Your plans are ready to download now.";
  const rows = items.map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #d9d0ec">${esc(i.name)}</td><td align="right" style="padding:10px 0 10px 16px;border-bottom:1px solid #d9d0ec;white-space:nowrap">${ksh(i.price)}</td></tr>`).join("");
  const lines = items.map((i) => `- ${i.name}: ${ksh(i.price)}`).join("\n");
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0">${rows}<tr><td style="padding:12px 0;font-weight:bold">Total paid</td><td align="right" style="padding:12px 0;font-weight:bold;white-space:nowrap">${ksh(order.total)}</td></tr></table>`;
  const todo = print
    ? `Print this order. ${deliveryText(order)}.${order.note ? ` Note from the buyer: ${order.note}` : ""} The files are on the admin page, under Printing.`
    : waiting.length ? `Send these files yourself: ${waiting.map((i) => `${i.product_id} ${i.name}`).join("; ")}. Then mark the order as sent on the admin page.`
    : "The buyer can download everything. There is nothing for you to send.";

  await Promise.allSettled([
    send(key, `buyer-${order.id}`, {
      to: order.email, replyTo: SHOP_EMAIL(),
      subject: print ? `Your printing order ${order.number}` : `Your house plans: order ${order.number}`,
      html: page(`Thank you, ${esc(order.name)}`, esc(note), `<p style="margin:0">Your payment came through. ${esc(note)}</p>${table}<p style="margin:0 0 18px"><a href="${link}" style="display:inline-block;background:#ffb400;color:#21143f;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:10px">Open your order</a></p><p style="margin:0;font-size:15px;color:#5b4f78">Keep this email. The button opens your order again at any time. Anyone with the link can open it, so share it only with people you trust.</p>`),
      text: `Thank you, ${order.name}\n\nYour payment came through. ${note}\n\n${lines}\nTotal paid: ${ksh(order.total)}\n\nOpen your order: ${link}\n\nKeep this email. The link opens your order again at any time.\n\nAspax House Plans\nWhatsApp +254 799 482 906`,
    }),
    send(key, `shop-${order.id}`, {
      to: SHOP_EMAIL(), replyTo: order.email,
      subject: `${print ? "Print: " : waiting.length ? "Send files: " : ""}order ${order.number} paid, ${ksh(order.total)}`,
      html: page(`Order ${order.number} is paid`, `${esc(order.name)}, ${ksh(order.total)}`, `<p style="margin:0">${esc(order.name)}<br><a href="mailto:${esc(order.email)}" style="color:#6f2bdc">${esc(order.email)}</a><br>${esc(order.phone)}</p>${table}<p style="margin:0">${esc(todo)}</p>`),
      text: `Order ${order.number} is paid\n${order.name}\n${order.email}\n${order.phone}\n\n${lines}\nTotal: ${ksh(order.total)}\n\n${todo}`,
    }),
  ]);
}
