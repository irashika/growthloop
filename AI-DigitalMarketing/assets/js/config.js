/* ==========================================================
   TheGrowthLoop – AI + Digital Marketing funnel configuration
   Edit ONLY this file to change price, links and tracking.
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

  /* Meta Pixel ID from Events Manager (leave "" to disable) */
  metaPixelId: "2584104475297817",

  /* Google Analytics 4 Measurement ID (starts with G-). Leave "" until you have it. */
  gaId: "G-QG8WB2614N",

  /* Google Apps Script Web app URL (ends with /exec). Saves leads to the Google Sheet and runs the payment popup.
     The same URL goes on all four pages. Leave "" to use the old payment-link flow. Not a secret. */
  leadWebhookUrl: "https://script.google.com/macros/s/AKfycbwnbyZG_sSGyycIj_Jed5a1NDMcF8zphu9oaWC9tQTAXxyvx8_IVqSB5OMhAlh1wQozdw/exec",

  /* "link" = learners pay on your razorpay.me page (no popup, no auto Paid/receipt).
     "popup" = Razorpay Checkout on the page (auto Paid + receipt email). */
  paymentMode: "popup",

  courses: {
    dm: {
      id: "dm",
      name: "AI + Digital Marketing",
      fullName: "AI + Digital Marketing — 50 Days Challenge (in Tamil)",
      price: 1999,          // all-inclusive price (GST included)
      regularPrice: null,   // e.g. 4999 to show a strike-through price; null hides it
      razorpay: "https://razorpay.me/@thegrowthloop?amount=UQXm6JwtQ1bplHyCJN9ubQ%3D%3D" /* the payment page learners are sent to */
    }
  }
};
