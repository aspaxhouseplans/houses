// Shows an order to whoever holds its private link, with one-hour download links once paid.
import { db, deliveryText, paystackKey, printLine, reply, settle } from "./shared.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  try {
    const { token } = await req.json().catch(() => ({}));
    if (typeof token !== "string" || !/^[0-9a-f-]{36}$/i.test(token)) return reply(req, { error: "We could not find that order." }, 404);
    let { data: order } = await db.from("orders").select("*").eq("token", token).maybeSingle();
    if (!order) return reply(req, { error: "We could not find that order." }, 404);
    if (order.status !== "paid" && paystackKey()) order = await settle(order.reference) ?? order;

    if (order.kind === "print") {
      const { data: prints } = await db.from("print_items").select("*").eq("order_id", order.id).order("id");
      return reply(req, {
        number: order.number, status: order.status, total: order.total, email: order.email, kind: "print", stage: order.stage,
        delivery: deliveryText(order), fee: order.delivery_fee,
        items: (prints ?? []).map((i) => ({ name: printLine(i), price: i.price })),
      });
    }

    const { data: items, error } = await db.from("order_items")
      .select("product_id, name, price, products(slug, file_ready)").eq("order_id", order.id).order("id");
    if (error) throw error;

    const files: Record<number, { label: string; url: string; size: number | null }[]> = {};
    if (order.status === "paid") {
      const { data: rows } = await db.from("product_files").select("product_id, label, filename, storage_path, size_bytes")
        .in("product_id", items.map((i) => i.product_id)).not("storage_path", "is", null).order("id");
      for (const f of rows ?? []) {
        const { data: signed } = await db.storage.from("plans")
          .createSignedUrl(f.storage_path, 3600, { download: f.filename ?? true });
        if (signed) (files[f.product_id] ??= []).push({ label: f.label, url: signed.signedUrl, size: f.size_bytes });
      }
    }
    return reply(req, {
      kind: "plans",
      number: order.number,
      status: order.status,
      total: order.total,
      email: order.email,
      items: items.map((i: any) => ({
        id: i.product_id, name: i.name, price: i.price, slug: i.products?.slug,
        complete: Boolean(i.products?.file_ready), files: files[i.product_id] ?? [],
      })),
    });
  } catch (e) {
    console.error("order", String(e));
    return reply(req, { error: "We could not load your order. Please refresh the page." }, 500);
  }
};
