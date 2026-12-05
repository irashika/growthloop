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
  metaPixelId: "",

  /* Google Apps Script Web App URL (see google-sheets-lead-capture.gs). Leave "" to skip. */
  leadWebhookUrl: "",

  courses: {
    dm: {
      id: "dm",
      name: "AI + Digital Marketing",
      fullName: "AI + Digital Marketing — 50-Day Earning Program",
      price: 1999,          // all-inclusive price (GST included)
      regularPrice: null,   // e.g. 4999 to show a strike-through price; null hides it
      razorpay: "https://razorpay.me/@thegrowthloop?amount=UQXm6JwtQ1bplHyCJN9ubQ%3D%3D"
    }
  }
};
