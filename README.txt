TheGrowthLoop parent website (thegrowthloop.live) - version 6
=================================================
Static HTML/CSS/JS. No build step. Open over http(s) once hosted.

How the sites fit together (one GitHub repo, one folder per page):
  /                      this parent site (index.html, css, js, assets, 404.html)
  /MarketingAgency/      digital marketing agency page
  /AI-DigitalMarketing/  AI + Digital Marketing funnel
  /AI-Masterclass/       AI Masterclass funnel
URLs are case-sensitive on GitHub Pages. 404.html redirects lowercase or old
links (/ai-masterclass, /agency, ...) to the right folder.
Keep the CNAME file (thegrowthloop.live) in the repo root.

Edit
  js/config.js   WhatsApp number and the WhatsApp messages
  index.html     all text. Search for "connect@thegrowthloop.live" to change the email.
  js/config.js  also holds the three page links (CONFIG.links). Change them there if a folder is renamed.
Please confirm before going live
  - Course details (50 days, hybrid, Rs 1,999 incl. GST) come from your funnel folders.
  - "23+ local businesses" and "3,000+ students" are taken from your existing sites.
  - Privacy / Terms / Refund pages are not included yet; add links in the footer.
