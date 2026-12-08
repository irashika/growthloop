TheGrowthLoop website
=====================

Files
  index.html        the page
  css/style.css     all styles
  js/main.js        menu, pricing, reviews, FAQ, contact form
  assets/           logo

To go live: upload the whole folder (keep the css, js and assets folders next to index.html).

Adding client reviews
---------------------
Open js/main.js and find "CLIENT REVIEWS". Add one line per review inside the [ ]:

  {q:'Exact words from your client', n:'Client name', b:'Business, Tamil Nadu', lang:'Tanglish'},

- Use your clients' real words (e.g. copied from their WhatsApp message), with their permission.
- lang can be 'Tanglish' or 'English'. It shows as a small tag on the card.
- Until you add a review, the section shows 6 SAMPLE reviews, each tagged "Sample review".
  As soon as you add one real review, all samples disappear automatically.

Changing contact details
------------------------
WhatsApp number and email are at the top of js/main.js (WA and EMAIL), and in index.html (search for 9791996349 and connect@thegrowthloop.live).
