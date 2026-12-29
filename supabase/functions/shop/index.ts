// One function, several addresses under /shop/.
// It checks its own callers, so it is deployed with verify_jwt off.
import checkout from "./checkout.ts";
import login, { signin } from "./login.ts";
import order from "./order.ts";
import { printCheckout, printUpload } from "./print.ts";
import webhook from "./webhook.ts";

const routes: Record<string, (req: Request) => Promise<Response>> = {
  checkout, login, signin, order, webhook, "print-upload": printUpload, "print-checkout": printCheckout,
};
Deno.serve((req) => {
  const name = new URL(req.url).pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  return Object.hasOwn(routes, name) ? routes[name](req) : new Response("Not found", { status: 404 });
});
