// Paystack calls this after each payment, so an order is recorded even if the buyer closes the page.
import { paystackKey, settle } from "./shared.ts";

const hex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST" || !paystackKey()) return new Response("Not available", { status: 404 });
  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature") ?? "";
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(paystackKey()), { name: "HMAC", hash: "SHA-512" }, false, ["verify"]);
  const genuine = /^[0-9a-f]{128}$/i.test(signature) &&
    await crypto.subtle.verify("HMAC", key, hex(signature), new TextEncoder().encode(raw));
  if (!genuine) return new Response("Bad signature", { status: 401 });

  try {
    const event = JSON.parse(raw);
    const reference = event?.data?.reference;
    if (event.event === "charge.success" && typeof reference === "string" && reference.startsWith("AHP-")) {
      const order = await settle(reference);
      // Ask Paystack to send this again if we could not confirm it yet.
      if (order && order.status !== "paid") return new Response("Not settled", { status: 500 });
    }
    return new Response("ok");
  } catch (e) {
    console.error("webhook", String(e));
    return new Response("Error", { status: 500 });
  }
};
