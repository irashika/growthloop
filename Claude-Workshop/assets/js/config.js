/* ==========================================================
   TheGrowthLoop – Claude 2-Day Workshop configuration
   Edit ONLY this file to change prices, dates and links.
   The price actually charged always comes from Code.gs.
   ========================================================== */
window.TGL_CONFIG = {
  brand: "TheGrowthLoop",
  email: "connect@thegrowthloop.live",
  phoneDisplay: "+91 97919 96349",
  phone: "+919791996349",
  whatsapp: "919791996349", // country code + number, no "+"
  instagram: "https://www.instagram.com/thegrowthloop.live",
  facebook: "https://www.facebook.com/profile.php?id=61584233935803",
  website: "https://thegrowthloop.live",

  metaPixelId: "2584104475297817",
  gaId: "G-QG8WB2614N",

  /* Same Apps Script Web app URL as the other pages. Not a secret. */
  leadWebhookUrl: "https://script.google.com/macros/s/AKfycbwnbyZG_sSGyycIj_Jed5a1NDMcF8zphu9oaWC9tQTAXxyvx8_IVqSB5OMhAlh1wQozdw/exec",
  paymentMode: "popup",

  /* Workshop start (IST). The countdown runs to this time, and registration closes at this time. */
  startsAt: "2026-12-22T19:00:00+05:30",
  closesAt: "2026-12-22T19:00:00+05:30",

  /* Line under the course name on the printed receipt */
  ticketSub: "",   /* extra line under the course name on the receipt; "" = none */

  /* Both passes count as one lead for GA4 / Meta. */
  leadKey: "cw",

  courses: {
    cwl: {
      id: "cwl",
      name: "Claude Workshop – Live Pass",
      fullName: "Claude 2-Day Workshop (in Tamil) – Live Pass",
      price: 499,
      regularPrice: null,
      razorpay: "https://razorpay.me/@thegrowthloop?amount=n%2FUUsdogj%2F7sarE2WD13qg%3D%3D" /* backup page if the popup can't open (fixed ₹499) */
    },
    cwr: {
      id: "cwr",
      name: "Claude Workshop – Live + Recording Pass",
      fullName: "Claude 2-Day Workshop (in Tamil) – Live + Recording Pass",
      price: 799,
      regularPrice: null,
      razorpay: "https://razorpay.me/@thegrowthloop?amount=ouka7pPo%2Fz198lsjyH%2BoeQ%3D%3D" /* backup page if the popup can't open (fixed ₹799) */
    }
  }
};
