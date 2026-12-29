# Aspax House Plans

The shop at aspaxhouseplans.com. A static [Astro](https://astro.build) site, with Supabase for prices, orders and plan PDFs, and Paystack for payment.

> This repository is public. Never add plan PDFs, passwords or secret keys to it. PDFs belong in the private `plans` bucket in Supabase.

## Run it

```
npm install
npm run dev
npm run build
```

`npm run build` first copies current prices from Supabase, then writes the site to `dist/`.

## Where things are

| What | Where |
| --- | --- |
| Phone, email, address, plot sizes, building cost rates | `src/config.ts` |
| Plan descriptions, sizes, pictures | `src/data/products.json` |
| Articles and landing pages | `src/data/content.json` |
| Prices, on/off sale, PDFs, orders | the `/admin/` page (saved in Supabase) |
| Payment code | `supabase/functions/shop/` |
| Database | `supabase/migrations/` |

## Going live

1. **Host.** Connect this repository to Netlify or Cloudflare Pages. Build command `npm run build`, output folder `dist`. GitHub Pages does not allow online shops.
2. **Supabase secrets** (Edge Functions > Secrets):
   - `PAYSTACK_SECRET_KEY`: from Paystack > Settings > API Keys. Use the test key first.
   - `SITE_URL`: any address other than aspaxhouseplans.com where checkout should work, such as `https://your-site.netlify.app`. Separate several with commas.
   - Optional, to email download links: `RESEND_API_KEY` and `MAIL_FROM`.
3. **Paystack webhook** (Settings > API Keys & Webhooks): `https://aerjhnqhwpgfpzppkwtm.supabase.co/functions/v1/shop/webhook`
4. **Admin sign-in.** In Supabase > Authentication > Users, add a user with the email `aspaxhouseplans@gmail.com` and a password. Then sign in at `/admin/`.
5. **PDFs.** In `/admin/` > Plan files, choose all the PDFs at once. They are matched to plans by file name, and a blurred preview of page 1 is made for each plan page.
6. Make a test purchase with the Paystack test key, then switch to the live key.
7. Point the domain at the new host.

## How payment stays safe

- The server charges the price in the database, never the price sent by the browser.
- An order is marked paid only after Paystack confirms the reference, amount and currency.
- Downloads are links that stop working after an hour. The buyer's order page makes new ones.
