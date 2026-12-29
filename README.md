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
| Plans, posts and pages: add, edit, delete | the `/admin/` page. The first versions are in `src/data/products.json` and `src/data/content.json`; changes are kept in Supabase and win over them |
| Orders, printing jobs, customers, prices, PDFs, printing and delivery fees, team | the `/admin/` page (saved in Supabase) |
| Payment code | `supabase/functions/shop/` |
| Database | `supabase/migrations/` |

## Going live

1. **Host.** The site is plain files, so any web host works (GitHub Pages does not allow shops). Pick one way:
   - **Git deployment:** point the host at this repository, branch `live`, folder `public_html`. GitHub builds that branch after each change and every hour.
   - **Host builds it:** branch `main`, build command `npm run build`, output folder `dist`, Node 22.
   - **Upload:** run `npm run build`, then upload everything inside `dist/`, including the hidden `.htaccess` file, to `public_html`.
2. **Supabase secrets** (Edge Functions > Secrets):
   - `PAYSTACK_SECRET_KEY`: from Paystack > Settings > API Keys. Use the test key first.
   - `RESEND_API_KEY`: from the Resend account that owns aspaxhouseplans.com. Buyers get their download link by email, and the shop gets a notice of each paid order.
   - Optional: `MAIL_FROM` (default `Aspax House Plans <orders@aspaxhouseplans.com>`), `SHOP_EMAIL` (default `sales@aspaxhouseplans.com`).
   - `SITE_URL`: only while testing on another address, such as `https://test.example.com`. Separate several with commas.
3. **Paystack webhook** (Settings > API Keys & Webhooks): `https://aerjhnqhwpgfpzppkwtm.supabase.co/functions/v1/shop/webhook`
4. **Logging in.** `aspaxhouseplans@gmail.com` is the super admin. Everyone uses `/login/`: with an email or username and a password, or with a code sent by email. New people use `/register/`. Staff are taken to `/admin/` and customers to `/account/`. The super admin adds staff under Team.
5. **PDFs.** In `/admin/` > Plan files, choose all the PDFs at once. They are matched to plans by file name, and a blurred preview of page 1 is made for each plan page.
6. Make a test purchase with the Paystack test key, then switch to the live key.
7. Point the domain at the new host.

## Printing

Customers upload PDFs at `/blueprint-printing-services-in-kenya/`. The server counts the pages itself and charges pages × copies × the price per sheet, plus delivery. Prices and fees are in `/admin/` > Printing and delivery. Print files are in the private `prints` storage bucket.

## Editing

Pictures are under Media in the admin. New ones go to the public `media` storage bucket in two sizes; the site's first pictures are in `public/images/` and can only be removed here in the repository.

Edits to posts and pages show at once: the page asks Supabase for a newer version. A new post opens at its address at once too. New or changed plans, and anything removed, appear after the hourly build reaches the host, so point the host at the `live` branch with automatic deployment.

## Redirects

The current host ignores `.htaccess` and `_redirects`, sends the bare domain to `www`, and shows the home page for unknown addresses. So `scripts/forward.mjs` makes a forwarding page for each old address, and the home page sends unknown addresses to `404.html`.

## Google

Every page has its own title, description and structured data (`src/lib/schema.ts`). The build also makes `sitemap-index.xml`, `image-sitemap.xml`, `rss.xml` and `llms.txt`. To prove ownership in Google Search Console, paste the code into `googleVerification` in `src/config.ts`, then submit `https://www.aspaxhouseplans.com/sitemap-index.xml`.

## WhatsApp

The people in the WhatsApp chooser are listed under `team` in `src/config.ts`.

## Icons

Tabler icons (MIT) and coloured-icons brand logos (MIT, see `public/brands/LICENSE.txt`).

## How payment stays safe

- The server charges the price in the database, never the price sent by the browser.
- An order is marked paid only after Paystack confirms the reference, amount and currency.
- Downloads are links that stop working after an hour. The buyer's order page makes new ones.
