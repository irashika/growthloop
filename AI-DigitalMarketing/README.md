# TheGrowthLoop — AI + Digital Marketing ad funnel

Plain HTML / CSS / JS. No build step needed: upload the contents of this folder as they are.

```
index.html              landing page (the ad URL)
thank-you/index.html    after the form: pay on Razorpay → send screenshot on WhatsApp
assets/js/config.js     EDIT: price, Razorpay link, Meta Pixel ID, Google Sheets URL, contacts
assets/js/main.js       form validation, UTM capture, Pixel events, Razorpay redirect
assets/css/style.css    styles (mobile-first)
google-sheets-lead-capture.gs   optional lead capture to Google Sheets
```

## Flow
Meta ad → `index.html` → "Enrol now" → form (name, WhatsApp, email, profile) → Razorpay opens in a new tab (₹1,999, GST included)
→ the same tab moves to `thank-you/` → "Send screenshot on WhatsApp" (message is pre-filled) → team confirms the seat.

Meta Pixel events: PageView, ViewContent (landing), Lead and InitiateCheckout (form submit).

## Form validation
- Name: letters only (English or Tamil), at least 2 letters
- WhatsApp: digits only (auto-formatted, +91 / leading 0 stripped), 10 digits starting 6–9; dummy numbers are rejected
- Email: format check, lowercase, no spaces; common typos are caught ("gmial.com → did you mean gmail.com?")
- "I am a…": required
- A hidden honeypot field blocks spam bots; double submits are prevented
- Errors appear when the person leaves a field and clear live as they fix it; on submit, focus jumps to the first error

## Setup
1. `assets/js/config.js` → add `metaPixelId` (optional) and `leadWebhookUrl` (optional, see the .gs file).
2. Upload to a folder on your site, e.g. `thegrowthloop.live/ai-digital-marketing/` (keep `thank-you/` and `assets/` next to `index.html`).
3. Ad URL: `https://thegrowthloop.live/ai-digital-marketing/?utm_source=meta&utm_medium=paid&utm_campaign=dm_50day&utm_content={{ad.name}}`
4. Test on a phone: submit the form → Razorpay opens → thank-you page → WhatsApp message is pre-filled.

Open the pages over http(s). Opening them by double-clicking the file can break the buttons.

## Razorpay note
A `razorpay.me` link can't send buyers back to your site, so payment is confirmed by WhatsApp screenshot and no "Purchase" Pixel event fires.
To automate this, create a Razorpay **Payment Page** and set its success redirect to `https://thegrowthloop.live/ai-digital-marketing/thank-you/?c=dm&paid=1`,
then paste the new link into `config.js`.

## Before going live
- Replace the "TG" text logo with your real logo (`index.html` header and footer).
- Add refund, terms and privacy policy pages (Meta and Razorpay expect them) and link them in the footer.
- The 50-day curriculum is a draft: edit it in `index.html`.
