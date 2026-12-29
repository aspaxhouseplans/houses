// Creates an order at the prices in the database, then starts a Paystack payment.
import { allowedOrigin, db, paystack, paystackKey, reply } from "./shared.ts";

const text = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";

export default async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  const origin = allowedOrigin(req);
  if (!origin) return reply(req, { error: "Please check out from aspaxhouseplans.com." }, 403);

  try {
    const body = await req.json().catch(() => ({}));
    const email = text(body.email, 200).toLowerCase();
    const name = text(body.name, 100);
    let phone = text(body.phone, 30).replace(/[\s()-]/g, "");
    if (/^0[17]\d{8}$/.test(phone)) phone = "+254" + phone.slice(1);
    else if (/^254[17]\d{8}$/.test(phone)) phone = "+" + phone;
    const raw: unknown[] = Array.isArray(body.items) ? body.items : [];
    const ids = [...new Set(raw.map(Number))].filter((n) => Number.isInteger(n) && n > 0 && n < 2147483647);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply(req, { error: "Check your email address.", field: "email" }, 400);
    if (name.length < 2) return reply(req, { error: "Enter your name.", field: "name" }, 400);
    if (!/^\+\d{9,15}$/.test(phone)) return reply(req, { error: "Enter a phone number like 0712 345 678. Outside Kenya, start with + and the country code.", field: "phone" }, 400);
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

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")));
    const ip_hash = [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { count } = await db.from("orders").select("id", { count: "exact", head: true })
      .eq("ip_hash", ip_hash).gte("created_at", new Date(Date.now() - 600000).toISOString());
    if ((count ?? 0) >= 15) return reply(req, { error: "Too many attempts. Wait ten minutes, then try again." }, 429);

    const reference = "AHP-" + crypto.randomUUID();
    const { data: order, error: orderError } = await db.from("orders")
      .insert({ reference, email, name, phone, total, ip_hash }).select("id, token, number").single();
    if (orderError) throw orderError;
    const { error: itemError } = await db.from("order_items")
      .insert(products.map((p) => ({ order_id: order.id, product_id: p.id, name: p.name, price: p.price })));
    if (itemError) throw itemError;

    const tx = await paystack("/transaction/initialize", {
      email,
      amount: total * 100,
      currency: "KES",
      reference,
      channels: ["mobile_money", "card"],
      callback_url: `${origin}/order/?t=${order.token}`,
      metadata: {
        cancel_action: `${origin}/checkout/`,
        custom_fields: [
          { display_name: "Order", variable_name: "order", value: String(order.number) },
          { display_name: "Phone", variable_name: "phone", value: phone },
        ],
      },
    });
    if (!tx?.authorization_url) {
      await db.from("orders").update({ status: "failed" }).eq("id", order.id);
      return reply(req, { error: "We could not reach Paystack. Nothing was charged. Try again, or order on WhatsApp." }, 502);
    }
    return reply(req, { url: tx.authorization_url });
  } catch (e) {
    console.error("checkout", String(e));
    return reply(req, { error: "Something went wrong and nothing was charged. Please try again." }, 500);
  }
};
