// "login" emails a sign-in code. "signin" signs in with a username and password.
import { createClient } from "npm:@supabase/supabase-js@2";
import { allowedOrigin, db, emailCode, ipHash, isEmail, reply, text, tooMany } from "./shared.ts";

const guard = (req: Request) =>
  req.method === "OPTIONS" ? reply(req, null, 204)
    : req.method !== "POST" ? reply(req, { error: "Not allowed." }, 405)
    : !allowedOrigin(req) ? reply(req, { error: "Please sign in from aspaxhouseplans.com." }, 403) : null;

/** The same reply is given whether or not the address is known. */
export default async (req: Request): Promise<Response> => {
  const stop = guard(req);
  if (stop) return stop;
  try {
    const body = await req.json().catch(() => ({}));
    const email = text(body.email, 200).toLowerCase();
    const username = text(body.username, 30).toLowerCase();
    if (!isEmail(email)) return reply(req, { error: "Check your email address.", field: "email" }, 400);
    if (!Deno.env.get("RESEND_API_KEY")) return reply(req, { error: "Email codes are not switched on yet. Message us on WhatsApp and we will help you." }, 503);
    if (await tooMany(email, await ipHash(req), 5, 20)) return reply(req, { error: "Too many codes. Wait an hour, then try again." }, 429);
    if (username) {
      const { data: taken } = await db.from("profiles").select("id").eq("username", username).maybeSingle();
      if (taken) return reply(req, { error: "That username is taken. Try another.", field: "username" }, 409);
    }
    const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (error) throw error;
    if (!await emailCode(email, data.properties.email_otp)) return reply(req, { error: "The email could not be sent. Message us on WhatsApp and we will help you." }, 502);
    return reply(req, { sent: true });
  } catch (e) {
    console.error("login", String(e));
    return reply(req, { error: "We could not send the code. Please try again." }, 500);
  }
};

/** Finds the email behind a username without ever sending it to the browser. */
export async function signin(req: Request): Promise<Response> {
  const stop = guard(req);
  if (stop) return stop;
  try {
    const body = await req.json().catch(() => ({}));
    const username = text(body.username, 30).toLowerCase();
    const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
    const wrong = () => reply(req, { error: "That username and password do not match." }, 400);
    if (!/^[a-z0-9_]{3,20}$/.test(username) || !password) return wrong();
    if (await tooMany("user:" + username, await ipHash(req), 10, 40)) return reply(req, { error: "Too many tries. Wait an hour, or sign in with a code from your email." }, 429);
    const { data: who } = await db.from("profiles").select("id").eq("username", username).maybeSingle();
    const { data: user } = who ? await db.auth.admin.getUserById(who.id) : { data: null };
    // A made-up address keeps the timing about the same when the username does not exist.
    const visitor = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await visitor.auth.signInWithPassword({ email: user?.user?.email ?? "nobody@example.invalid", password });
    if (error || !data.session) return wrong();
    return reply(req, { access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  } catch (e) {
    console.error("signin", String(e));
    return reply(req, { error: "We could not sign you in. Please try again." }, 500);
  }
}
