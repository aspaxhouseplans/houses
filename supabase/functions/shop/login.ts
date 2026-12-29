// Emails a sign-in code. The same reply is given whether or not the address is known.
import { allowedOrigin, db, emailCode, ipHash, isEmail, reply, text, tooMany } from "./shared.ts";

export default async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") return reply(req, null, 204);
  if (req.method !== "POST") return reply(req, { error: "Not allowed." }, 405);
  if (!allowedOrigin(req)) return reply(req, { error: "Please sign in from aspaxhouseplans.com." }, 403);
  try {
    const email = text((await req.json().catch(() => ({}))).email, 200).toLowerCase();
    if (!isEmail(email)) return reply(req, { error: "Check your email address." }, 400);
    if (!Deno.env.get("RESEND_API_KEY")) return reply(req, { error: "Email sign-in is not switched on yet. Open the link from your order, or message us on WhatsApp." }, 503);
    if (await tooMany(email, await ipHash(req), 5, 20)) return reply(req, { error: "Too many codes. Wait an hour, then try again." }, 429);
    const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (error) throw error;
    await emailCode(email, data.properties.email_otp);
    return reply(req, { sent: true });
  } catch (e) {
    console.error("login", String(e));
    return reply(req, { error: "We could not send the code. Please try again." }, 500);
  }
};
