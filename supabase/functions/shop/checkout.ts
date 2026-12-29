// Creates an order for house plans at the prices in the database, then starts a Paystack payment.
import { allowedOrigin, db, paystackKey, readBuyer, reply, startPayment } from "./shared.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  if (!allowedOrigin(req)) return reply(req, { error: "Please check out from aspaxhouseplans.com." }, 403);

  try {
    const body = await req.json().catch(() => ({}));
    const checked = readBuyer(body);
    if ("error" in checked) return reply(req, checked, 400);
    const raw: unknown[] = Array.isArray(body.items) ? body.items : [];
    const ids = [...new Set(raw.map(Number))].filter((n) => Number.isInteger(n) && n > 0 && n < 2147483647);
    if (!ids.length || ids.length > 20) return reply(req, { error: "Your cart is empty." }, 400);

    const { data: products, error } = await db.from("products")
      .select("id, name, price").in("id", ids).eq("active", true).neq("kind", "service");
    if (error) throw error;
    if (products.length !== ids.length) {
      return reply(req, { error: "A plan in your cart is no longer on sale. We have taken it out.", available: products }, 409);
    }
    const total = products.reduce((sum, p) => sum + p.price, 0);
    if (total !== Number(body.expectedTotal)) {
      return reply(req, { error: "A price has changed since you added it. Check the new total, then pay.", available: products }, 409);
    }
    if (!paystackKey()) {
      return reply(req, { error: "Online payment is not switched on yet. Order on WhatsApp instead.", offline: true }, 503);
    }
    return await startPayment(req, checked.buyer, total, { kind: "plans" }, "order_items",
      products.map((p) => ({ product_id: p.id, name: p.name, price: p.price })), "/checkout/");
  } catch (e) {
    console.error("checkout", String(e));
    return reply(req, { error: "Something went wrong and nothing was charged. Please try again." }, 500);
  }
};
