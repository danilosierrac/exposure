# Exposure

Use this to get paid for your work. Write the message, send the link, chase it, get the PDF.

There is no server and no account. Everything happens in the browser.

Use it at [exposure.money](https://exposure.money) and press **Get the app** to keep it on your phone or computer.

## Run it yourself

Press **Code**, then **Download ZIP**, and unzip it. With [Node.js](https://nodejs.org) 24 or newer there is nothing else to install.

    npm run try     # open http://localhost:8788
    npm test

The files here are the site itself, served by GitHub Pages from `master`.
    npm run stamp   # after every change, before publishing

## What is kept where

- **In the browser:** your details, clients, invoices and numbers. The backup is one JSON file.
- **In the link:** the whole message, after the `#`, which browsers do not send to a server. Anyone with the link can read it.
- **Reminders:** Exposure writes the email and you send it from your own mailbox. If you like, it also gives you a calendar file with the days to ask again.
- **Outside:** GitHub Pages serves the files, YouTube loads if you play the music and PayPal opens if someone presses Pay me.

Links from 2017 to 2026 (`/pay/abc`) keep working.

## Good to know

- The PDF carries ZUGFeRD data (EN 16931). Ten sample invoices passed the KoSIT validator 1.6.3 and Mustang 2.27.0 on 22 December 2026. Ask your tax adviser if you are unsure.
- One line per invoice, one currency per invoice, no bookkeeping.
