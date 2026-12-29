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

/** Optional: sends the order link by email when RESEND_API_KEY and MAIL_FROM are set. */
async function emailOrder(order: Record<string, any>) {
  const key = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("MAIL_FROM");
  if (!key || !from) return;
  const site = extra()[0] ?? LIVE;
  const link = `${site}/order/?t=${order.token}`;
  const { data: items } = await db.from("order_items").select("name, price").eq("order_id", order.id);
  const list = (items ?? []).map((i) => `<li>${esc(i.name)}: KSh ${i.price.toLocaleString("en-KE")}</li>`).join("");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `order-${order.id}` },
    body: JSON.stringify({
      from,
      to: [order.email],
      subject: `Your house plans, order ${order.number}`,
      html: `<p>Hello ${esc(order.name)},</p><p>Your payment came through. Here is what you bought:</p><ul>${list}</ul><p><a href="${link}">Open your order and download your plans</a></p><p>Keep this email. The link works whenever you need the files again.</p><p>Aspax House Plans</p>`,
    }),
  });
  if (!res.ok) console.error("resend", res.status);
}
