# Exposure

Use this to get paid for your work. Write the message, send the link, chase it, get the PDF.

Use it at [exposure.money](https://exposure.money) and press **Get the app** to keep it on your phone or computer.

## Run it yourself

Press **Code**, then **Download ZIP**, and unzip it. With [Node.js](https://nodejs.org) 24 or newer there is nothing else to install.

    npm run try     # open http://localhost:8788, emails land in /__out and are never sent
    npm test

The files here are the site itself, served by GitHub Pages from `master`. `server/` is one small Cloudflare Worker for the automatic email reminders. It is not running yet, so that button stays hidden.

## What is kept where

- **In the browser:** your details, clients, invoices and numbers. The backup is one JSON file.
- **In the link:** the whole message, after the `#`, which browsers do not send to a server. Anyone with the link can read it.
- **On the server, only with reminders on:** the message, both email addresses and the due date. Deleted when it is paid, stopped or finished, and after two days if never confirmed. If a client stops the emails, a scrambled form of their address stays so they are never emailed again.

## Switch on the email reminders

The site is on GitHub Pages and the domain already uses Cloudflare for DNS. Steps 1 to 5 change nothing on the live site.

1. **Email.** Make a Resend account, add `exposure.money` and copy the DNS records it shows into Cloudflare. Wait until it says verified.
2. **Database.** `npx wrangler d1 create exposure`, then put the id it prints into `wrangler.jsonc`.
3. **Tables.** `npx wrangler d1 execute exposure --remote --file server/schema.sql`
4. **Secrets.** `npx wrangler secret put RESEND_KEY` (from Resend) and `npx wrangler secret put SECRET` (any long random text; changing it later forgets who opted out).
5. **Upload.** `npx wrangler deploy` gives a workers.dev address. Try it there first with your own two email addresses. Links in emails use `SITE` in `wrangler.jsonc`, so set that to the workers.dev address while testing.
6. **Switch the domain.** Set `SITE` back, deploy, then in Cloudflare remove the four A records that point to GitHub (185.199.108 to 111.153) and add `exposure.money` as a custom domain of this Worker. To undo it, put the A records back.

Links from 2017 to 2026 (`/pay/abc`) keep working.

## Before strangers use it

- A privacy notice is needed. With reminders on, client email addresses are processed by Cloudflare and Resend. Have someone check the wording and the legal basis for emailing clients.
- Have a tax adviser look at one German PDF. It carries ZUGFeRD data (EN 16931). Ten sample invoices passed the KoSIT validator 1.6.3 and Mustang 2.27.0 on 22 December 2026.
- Free plans have daily limits on emails, and Cloudflare limits how much one daily run can do. Watch both once more than about 20 reminders go out on the same day.
- Prices include VAT. One line per invoice, one currency per invoice, no bookkeeping.
