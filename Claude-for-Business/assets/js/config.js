/* ==========================================================
   TheGrowthLoop – Claude for Business Owners configuration
   Edit ONLY this file to change prices and links.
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

  /* Live 1:1 session booking (the separate "TGL Booking" Apps Script Web app). Not a secret.
     Leave "" and the booking page asks students to WhatsApp you instead. */
  bookingUrl: "https://script.google.com/macros/s/AKfycbxKqh40NoMivMYo0LyG-LuSnvYgzfrOwVJ1GKx4RYy_pSDP2xsoCn6odWCb2LucnoI0/exec",

  /* Extra line under the course name on the receipt; "" = none */
  ticketSub: "",

  /* Both passes count as one lead for GA4 / Meta. */
  leadKey: "cb",

  courses: {
    cbr: {
      id: "cbr",
      name: "Claude for Business – Recorded",
      fullName: "Claude for Business Owners (in Tamil) – Recorded",
      price: 2999,
      regularPrice: null,
      razorpay: "https://razorpay.me/@thegrowthloop" /* backup page if the popup can't open: learner enters ₹2,999. Replace with a fixed ₹2,999 link. */
    },
    cbl: {
      id: "cbl",
      name: "Claude for Business – Live 1:1",
      fullName: "Claude for Business Owners (in Tamil) – Live One-to-One",
      price: 5999,
      regularPrice: null,
      razorpay: "https://razorpay.me/@thegrowthloop" /* backup page: learner enters ₹5,999. Replace with a fixed ₹5,999 link. */
    }
  }
};
