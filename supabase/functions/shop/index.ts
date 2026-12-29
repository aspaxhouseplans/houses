// One function, three addresses: /shop/checkout, /shop/order and /shop/webhook.
// It checks its own callers, so it is deployed with verify_jwt off.
import checkout from "./checkout.ts";
import order from "./order.ts";
import webhook from "./webhook.ts";

Deno.serve((req) => {
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  if (path.endsWith("/checkout")) return checkout(req);
  if (path.endsWith("/order")) return order(req);
  if (path.endsWith("/webhook")) return webhook(req);
  return new Response("Not found", { status: 404 });
});
