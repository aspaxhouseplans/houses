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
}

/** When an order is paid: the buyer gets their download link, and the shop gets a notice. Needs RESEND_API_KEY. */
async function emailOrder(order: Record<string, any>) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  const site = extra()[0] ?? LIVE;
  const link = `${site}/order/?t=${order.token}`;
  const { data } = await db.from("order_items").select("product_id, name, price, products(file_ready)").eq("order_id", order.id).order("id");
  const items = (data ?? []) as any[];
  const waiting = items.filter((i) => !i.products?.file_ready);
  const note = waiting.length
    ? `We will send ${waiting.length === items.length ? "your files" : "the rest of your files"} to this address during working hours, Monday to Friday, 8am to 5pm.`
    : "Your plans are ready to download now.";
  const rows = items.map((i) => `<tr><td style="padding:10px 0;border-bottom:1px solid #d9d0ec">${esc(i.name)}</td><td align="right" style="padding:10px 0 10px 16px;border-bottom:1px solid #d9d0ec;white-space:nowrap">${ksh(i.price)}</td></tr>`).join("");
  const lines = items.map((i) => `- ${i.name}: ${ksh(i.price)}`).join("\n");

  const page = (title: string, preview: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head><body style="margin:0;background:#f7f5fc;color:#21143f;font:16px/1.55 Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${preview}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px"><tr><td style="background:#6f2bdc;color:#ffffff;padding:18px 28px;border-radius:14px 14px 0 0;font-size:18px;font-weight:bold">Aspax House Plans</td></tr><tr><td style="padding:28px"><h1 style="font-size:23px;line-height:1.25;margin:0 0 14px">${title}</h1>${body}</td></tr></table><p style="font-size:14px;color:#5b4f78;margin:16px 0">Aspax House Plans, Bihi Towers, Moi Avenue, Nairobi<br>WhatsApp +254 702 318 589</p></td></tr></table></body></html>`;
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0">${rows}<tr><td style="padding:12px 0;font-weight:bold">Total paid</td><td align="right" style="padding:12px 0;font-weight:bold;white-space:nowrap">${ksh(order.total)}</td></tr></table>`;

  await Promise.allSettled([
    send(key, `buyer-${order.id}`, {
      to: order.email, replyTo: SHOP_EMAIL(),
      subject: `Your house plans: order ${order.number}`,
      html: page(`Thank you, ${esc(order.name)}`, esc(note), `<p style="margin:0">Your payment came through. ${esc(note)}</p>${table}<p style="margin:0 0 18px"><a href="${link}" style="display:inline-block;background:#ffb400;color:#21143f;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:10px">Open your order</a></p><p style="margin:0;font-size:15px;color:#5b4f78">Keep this email. The button opens your order again whenever you need the files. Anyone with the link can open it, so share it only with people you trust.</p>`),
      text: `Thank you, ${order.name}\n\nYour payment came through. ${note}\n\n${lines}\nTotal paid: ${ksh(order.total)}\n\nOpen your order: ${link}\n\nKeep this email. The link opens your order again whenever you need the files.\n\nAspax House Plans\nWhatsApp +254 702 318 589`,
    }),
    send(key, `shop-${order.id}`, {
      to: SHOP_EMAIL(), replyTo: order.email,
      subject: `${waiting.length ? "Send files: " : ""}order ${order.number} paid, ${ksh(order.total)}`,
      html: page(`Order ${order.number} is paid`, `${esc(order.name)}, ${ksh(order.total)}`, `<p style="margin:0">${esc(order.name)}<br><a href="mailto:${esc(order.email)}" style="color:#6f2bdc">${esc(order.email)}</a><br>${esc(order.phone)}</p>${table}<p style="margin:0">${waiting.length ? `<b>Send these files yourself:</b> ${waiting.map((i) => `${i.product_id} ${esc(i.name)}`).join("; ")}. Then mark the order as sent on the admin page.` : "The buyer can download everything. There is nothing for you to send."}</p>`),
      text: `Order ${order.number} is paid\n${order.name}\n${order.email}\n${order.phone}\n\n${lines}\nTotal: ${ksh(order.total)}\n\n${waiting.length ? "Send these files yourself: " + waiting.map((i) => `${i.product_id} ${i.name}`).join("; ") : "Nothing to send: the buyer can download everything."}`,
    }),
  ]);
}
