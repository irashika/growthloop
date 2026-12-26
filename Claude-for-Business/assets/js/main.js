/* ==========================================================
   TheGrowthLoop – Funnel logic (shared by both landing pages)
   - Fills price / contact details from config.js
   - Captures UTM + fbclid for ad attribution
   - Meta Pixel events: PageView, ViewContent, Lead, InitiateCheckout
   - Enrol modal → validates lead → opens Razorpay → thank-you page
   ========================================================== */
(function () {
  "use strict";

  var CFG = window.TGL_CONFIG;
  if (!CFG) { console.error("[TGL] config.js missing"); return; }

  var courseId = document.body.getAttribute("data-course");
  var course = CFG.courses[courseId] || null;

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function inr(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  /* Coupon typed in the payment form. Apps Script checks it and applies the discount; the page only shows it. */
  var COUPON = { code: "", off: 0 };
  function eff(c) { return Math.max(1, Number(c.price) - (COUPON.off || 0)); }
  function safeStore(type) {
    try { var s = window[type]; s.setItem("__t", "1"); s.removeItem("__t"); return s; } catch (e) { return null; }
  }
  var local = safeStore("localStorage");
  var session = safeStore("sessionStorage");

  /* ---------- fill dynamic content ---------- */
  if (course) {
    $$("[data-price]").forEach(function (el) { el.textContent = inr(course.price); });
    $$("[data-regular]").forEach(function (el) {
      if (course.regularPrice) el.textContent = inr(course.regularPrice);
      else el.remove();
    });
    $$("[data-course-name]").forEach(function (el) { el.textContent = course.fullName; });
  }
  /* Fixed prices for a named pass, e.g. <span data-price-of="cwr"> (workshop page with two passes) */
  $$("[data-price-of]").forEach(function (el) {
    var c = CFG.courses[el.getAttribute("data-price-of")];
    if (c) el.textContent = inr(c.price);
  });
  /* Switch the pass the enrol form pays for (data-enrol="cwl" / "cwr") */
  function setPass(id) {
    var c = CFG.courses[id];
    if (!c) return;
    var changed = !!(course && course.id !== id);
    course = c;
    $$("#enrol-modal [data-course-name]").forEach(function (el) { el.textContent = c.fullName; });
    if (typeof couponPrices === "function") couponPrices(); else $$("#enrol-modal [data-price]").forEach(function (el) { el.textContent = inr(c.price); });
    if (changed && typeof recheckCoupon === "function") recheckCoupon();   /* a coupon may work on one plan only */
  }
  /* Registration closes automatically at CFG.closesAt (the server checks this too) */
  var closed = !!(CFG.closesAt && Date.now() >= Date.parse(CFG.closesAt));
  if (closed) {
    document.body.classList.add("is-closed");
    $$("[data-enrol]").forEach(function (btn) {
      btn.disabled = true;
      btn.setAttribute("aria-disabled", "true");
      btn.textContent = "Registrations closed";
    });
  }
  $$("[data-email]").forEach(function (el) { el.textContent = CFG.email; el.href = "mailto:" + CFG.email; });
  $$("[data-phone]").forEach(function (el) { el.textContent = CFG.phoneDisplay; el.href = "tel:" + CFG.phone; });
  $$("[data-insta]").forEach(function (el) { el.href = CFG.instagram; });
  $$("[data-fb]").forEach(function (el) { el.href = CFG.facebook; });
  $$("[data-wa]").forEach(function (el) {
    var msg = el.getAttribute("data-wa") || ("Hi TGL, I have a question about the " + (course ? course.name : "course") + ".");
    el.href = "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(msg);
    el.target = "_blank"; el.rel = "noopener";
  });
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- UTM / attribution capture ---------- */
  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var params = new URLSearchParams(window.location.search);
  var attribution = {};
  try { attribution = JSON.parse((session && session.getItem("tgl_attr")) || "{}"); } catch (e) { attribution = {}; }
  ATTR_KEYS.forEach(function (k) { if (params.get(k)) attribution[k] = params.get(k).slice(0, 200); });
  if (session) session.setItem("tgl_attr", JSON.stringify(attribution));

  /* ---------- Analytics: Meta Pixel + Google Analytics 4 ---------- */
  var GA_ID = CFG.gaId || "";
  var GA_EVENTS = { ViewContent: "view_item", Lead: "generate_lead", InitiateCheckout: "begin_checkout", Purchase: "purchase" };
  function track(event, data) {
    data = data || {};
    try {
      if (typeof window.fbq === "function") {
        var m = {}; Object.keys(data).forEach(function (k) { if (k !== "transaction_id") m[k] = data[k]; });
        window.fbq("track", event, m);
      }
      if (typeof window.gtag === "function" && GA_EVENTS[event]) {
        var g = { currency: data.currency || "INR", value: data.value || 0,
          items: [{ item_id: (data.content_ids && data.content_ids[0]) || "", item_name: data.content_name || "", price: data.value || 0, quantity: 1 }] };
        if (data.transaction_id) g.transaction_id = data.transaction_id;
        window.gtag("event", GA_EVENTS[event], g);
      }
    } catch (err) { /* analytics must never break the page */ }
  }
  if (CFG.metaPixelId) {
    /* Standard Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CFG.metaPixelId);
    window.fbq("track", "PageView");
  }
  if (GA_ID) {
    /* Google Tag Manager (in <head>) already loads GA4 and counts page views.
       Then we only queue our own events for it; otherwise load GA4 directly. */
    var viaGtm = (window.dataLayer || []).some(function (e) { return e && e["gtm.start"]; });
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (!viaGtm) {
      var gs = document.createElement("script"); gs.async = true; gs.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_ID);
      document.head.appendChild(gs);
      window.gtag("js", new Date()); window.gtag("config", GA_ID);
    }
  }
  /* Count a lead (GA4 generate_lead + Meta Lead) only ONCE per visitor for this form:
     remembered in the browser for 30 days, so retries, double taps and re-sends don't add up. */
  function leadOnce(key, fire) {
    var k = "tgl_lead_counted_" + key, now = Date.now(), store = null;
    try { store = window.localStorage; store.setItem("tgl_t", "1"); store.removeItem("tgl_t"); } catch (e) { store = null; }
    var mem = window.__tglLeads = window.__tglLeads || {};
    var last = Number((store && store.getItem(k)) || mem[k] || 0);
    if (last && now - last < 30 * 24 * 3600 * 1000) return false;
    mem[k] = now; if (store) { try { store.setItem(k, String(now)); } catch (e) { /* ignore */ } }
    fire(); return true;
  }
  function countLead() {
    leadOnce(CFG.leadKey || course.id, function () { track("Lead", { content_name: course.name, value: course.price, currency: "INR" }); });
  }
  if (course) track("ViewContent", { content_name: course.name, content_ids: [course.id], value: course.price, currency: "INR" });

  /* ---------- Enrol modal ---------- */
  var modal = $("#enrol-modal");
  var form = $("#enrol-form");
  var lastFocus = null;

  function openModal(e) {
    if (e) e.preventDefault();
    if (!modal || closed) return;
    var pass = e && e.currentTarget && e.currentTarget.getAttribute && e.currentTarget.getAttribute("data-enrol");
    if (pass) setPass(pass);
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add("no-scroll");
    requestAnimationFrame(function () { modal.classList.add("is-open"); });
    var first = $("input", modal); if (first) setTimeout(function () { first.focus(); }, 60);
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    document.documentElement.classList.remove("no-scroll");
    setTimeout(function () { modal.hidden = true; }, 200);
    if (lastFocus) lastFocus.focus();
  }
  $$("[data-enrol]").forEach(function (btn) { btn.addEventListener("click", openModal); });
  $$("[data-close]").forEach(function (btn) { btn.addEventListener("click", closeModal); });
  document.addEventListener("keydown", function (e) {
    if (!modal || modal.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") { /* simple focus trap */
      var f = $$("button, input, select, a[href]", modal).filter(function (x) { return !x.disabled; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Form validation + submit ---------- */
  function setError(input, msg) {
    var field = input.closest(".field");
    var err = field && $(".field-error", field);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) err.textContent = msg || "";
  }
  function cleanPhone(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }

  /* Common email domain typos → suggestion */
  var DOMAIN_FIX = {
    "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmail.co": "gmail.com",
    "gmail.con": "gmail.com", "gmail.cm": "gmail.com", "gnail.com": "gmail.com", "gmal.com": "gmail.com",
    "yahoo.co": "yahoo.com", "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com",
    "hotmail.co": "hotmail.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com", "outlook.co": "outlook.com"
  };

  /* Each validator returns "" when valid, or an error message */
  var VALIDATORS = {
    name: function (v) {
      v = v.trim().replace(/\s+/g, " ");
      if (!v) return "Please enter your name.";
      /* letters (English + Tamil), spaces, dot, apostrophe, hyphen */
      if (!/^[A-Za-z஀-௿][A-Za-z஀-௿ .'-]*$/.test(v)) return "Use letters only (no numbers or symbols).";
      if (v.replace(/[^A-Za-z஀-௿]/g, "").length < 2) return "Please enter your full name.";
      return "";
    },
    phone: function (v) {
      var d = cleanPhone(v);
      if (!d) return "Please enter your WhatsApp number.";
      if (d.length !== 10) return "Enter all 10 digits of your mobile number.";
      if (!/^[6-9]/.test(d)) return "Indian mobile numbers start with 6, 7, 8 or 9.";
      if (/^(\d)\1{9}$/.test(d) || d === "9876543210" || d === "1234567890") return "Please enter your real WhatsApp number.";
      return "";
    },
    email: function (v) {
      v = v.trim().toLowerCase();
      if (!v) return "Please enter your email.";
      if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v) || v.indexOf("..") > -1) return "Enter a valid email, e.g. name@gmail.com";
      var dom = v.split("@")[1];
      if (DOMAIN_FIX[dom]) return "Did you mean " + v.split("@")[0] + "@" + DOMAIN_FIX[dom] + "?";
      return "";
    },
    profile: function (v) { return v ? "" : "Please choose one option."; },
    wa_ok: function (checked) { return checked ? "" : "Please tick to confirm this number is on WhatsApp. We use it to add you to your class group."; }
  };

  function validateField(el) {
    var fn = VALIDATORS[el.name];
    if (!fn) return true;
    var msg = fn(el.type === "checkbox" ? el.checked : el.value);
    setError(el, msg);
    return !msg;
  }

  /* ---------- Server (Google Apps Script) + Razorpay Checkout ---------- */
  var API = CFG.leadWebhookUrl || "";

  /* POST to the Apps Script. text/plain avoids a CORS preflight; the reply is readable. */
  function api(payload, timeoutMs) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, timeoutMs || 25000) : null;
    return fetch(API, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(
      function (j) { clearTimeout(timer); return j; },
      function (e) { clearTimeout(timer); throw e; }
    );
  }
  window.TGL_API = API ? api : null;      /* used by the thank-you page */
  window.TGL_TRACK = track;

  var checkoutLoading = null;
  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    if (checkoutLoading) return checkoutLoading;
    checkoutLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.async = true;
      s.onload = resolve;
      s.onerror = function () { checkoutLoading = null; reject(new Error("checkout.js blocked")); };
      document.head.appendChild(s);
    });
    return checkoutLoading;
  }
  var LINK_ONLY = CFG.paymentMode === "link";   /* "link" = pay on the razorpay.me page, no popup */
  if (API && course && !LINK_ONLY) { /* warm up in the background so the popup opens instantly */
    window.addEventListener("load", function () { loadCheckout().catch(function () {}); });
  }

  /* ---------- Coupon box (payment form) ---------- */
  var cIn = $("#f-coupon"), cBtn = $("#coupon-apply"), cMsg = $("#c-msg");
  function couponMsg(text, kind) { if (!cMsg) return; cMsg.textContent = text || ""; cMsg.className = "coupon-msg" + (kind ? " " + kind : ""); }
  function couponPrices() {
    if (!course) return;
    $$("#enrol-modal [data-price]").forEach(function (el) { el.textContent = inr(eff(course)); });
    var sumB = $("#enrol-modal .m-summary [data-price]"), was = $("#enrol-modal .m-was");
    if (COUPON.off) {
      if (!was && sumB) { was = document.createElement("s"); was.className = "m-was"; sumB.parentNode.insertBefore(was, sumB); }
      if (was) was.textContent = inr(course.price);
    } else if (was) was.remove();
  }
  function clearCoupon(msg, isError) {
    COUPON = { code: "", off: 0 };
    if (cIn) { cIn.readOnly = false; if (!isError) cIn.value = ""; }
    if (cBtn) { cBtn.textContent = "Apply"; cBtn.disabled = false; cBtn.classList.remove("is-remove"); }
    couponPrices();
    couponMsg(msg || "", isError ? "err" : "");
  }
  function applyCoupon() {
    if (!cIn || !course) return;
    var code = String(cIn.value || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);
    if (!code) { couponMsg("Enter a coupon code.", "err"); cIn.focus(); return; }
    if (!API) { couponMsg("Coupons can't be checked right now. Please WhatsApp us.", "err"); return; }
    cBtn.disabled = true; cBtn.textContent = "Checking…"; couponMsg("");
    api({ action: "coupon", source: course.id, code: code }, 15000).then(function (r) {
      cBtn.disabled = false;
      if (r && r.ok && Number(r.off) > 0) {
        COUPON = { code: String(r.coupon || code), off: Number(r.off) };
        cIn.value = COUPON.code; cIn.readOnly = true;
        cBtn.textContent = "Remove"; cBtn.classList.add("is-remove");
        couponPrices();
        couponMsg("🎉 Coupon " + COUPON.code + " applied! You save " + inr(COUPON.off) + ".", "ok");
        celebrate();
      } else {
        cBtn.textContent = "Apply";
        couponMsg(r && r.code === "COUPON_ENDED" ? "Sorry, this coupon has reached its limit." : "Invalid coupon code. Please check and try again.", "err");
      }
    }).catch(function () {
      cBtn.disabled = false; cBtn.textContent = "Apply";
      couponMsg("Couldn't check the code. Please check your internet and try again.", "err");
    });
  }
  /* Plan changed while a coupon was applied: ask the server again for the new plan */
  function recheckCoupon() {
    if (!COUPON.code || !course || !API) return;
    var code = COUPON.code, src = course.id;
    COUPON = { code: code, off: 0 };
    couponPrices();
    if (cBtn) cBtn.disabled = true;
    couponMsg("Checking the coupon for this plan…");
    api({ action: "coupon", source: src, code: code }, 15000).then(function (r) {
      if (!course || course.id !== src) return;
      if (cBtn) cBtn.disabled = false;
      if (r && r.ok && Number(r.off) > 0) {
        COUPON = { code: String(r.coupon || code), off: Number(r.off) };
        couponPrices();
        couponMsg("🎉 Coupon " + COUPON.code + " applied! You save " + inr(COUPON.off) + ".", "ok");
      } else {
        clearCoupon(r && r.code === "COUPON_ENDED" ? "Sorry, this coupon has reached its limit." : "Coupon " + code + " doesn't work on this plan, so it was removed.", true);
      }
    }).catch(function () {
      if (!course || course.id !== src) return;
      clearCoupon("Couldn't check the coupon for this plan. Please apply it again.", true);
    });
  }
  function celebrate() {
    var sum = $("#enrol-modal .m-summary");
    if (sum) { sum.classList.remove("pop"); void sum.offsetWidth; sum.classList.add("pop"); }
    if (window.TGL_CONFETTI) {
      var host = document.createElement("div"); host.className = "cb-confetti-host"; document.body.appendChild(host);
      try { window.TGL_CONFETTI(host); } catch (e) { /* ignore */ }
      setTimeout(function () { host.remove(); }, 3600);
    }
  }
  if (cBtn) cBtn.addEventListener("click", function () { if (COUPON.code) clearCoupon("Coupon removed."); else applyCoupon(); });
  if (cIn) {
    cIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); if (!COUPON.code) applyCoupon(); } });
    cIn.addEventListener("input", function () { if (cMsg && cMsg.classList.contains("err")) couponMsg(""); });
  }

  function thankYouUrl(extra) {
    var base = document.body.getAttribute("data-thankyou") || "thank-you/";
    return base + "?c=" + encodeURIComponent(course.id) + (COUPON.off ? "&off=" + COUPON.off : "") + (extra || "");
  }
  function leadPayload(lead) {
    var p = {
      action: "create_order", source: course.id, coupon: COUPON.code || "",
      name: lead.name, phone: lead.phone, email: lead.email, profile: lead.profile,
      waConfirmed: lead.waConfirmed ? "Yes" : "No", page: lead.page, website: form.elements.tgl_hp && form.elements.tgl_hp.checked ? "1" : ""
    };
    ATTR_KEYS.forEach(function (k) { p[k] = lead[k] || ""; });
    return p;
  }

  var payBtn = null, payBtnHtml = "";
  function setBusy(text) { if (payBtn) { payBtn.disabled = true; payBtn.textContent = text; } }
  function setIdle() {
    submitting = false;
    if (payBtn) { payBtn.disabled = false; payBtn.innerHTML = payBtnHtml; }
  }
  function showPayMessage(msg) {
    var box = $("#pay-alert", form);
    if (!box) {
      box = document.createElement("div"); box.id = "pay-alert"; box.className = "alert"; box.setAttribute("role", "alert");
      payBtn.parentNode.insertBefore(box, payBtn);
    }
    box.textContent = msg || ""; box.hidden = !msg; box.style.display = msg ? "" : "none";
  }

  /* Plan B: the old flow (payment link in a new tab, then screenshot on WhatsApp).
     tryPopup=true  -> open the link now (only works inside the click, so it is used when there is no Apps Script URL)
     tryPopup=false -> used after a failure: the thank-you page shows a "Pay now" button instead */
  function legacyPay(lead, tryPopup) {
    var payWin = null;
    if (tryPopup) {
      payWin = window.open(course.razorpay, "_blank");
      if (payWin) { try { payWin.opener = null; } catch (err) { /* ignore */ } }
    }
    setBusy("Opening secure payment…");
    var flag = "&fb=1" + (tryPopup ? (payWin ? "" : "&blocked=1") : "&np=1");
    setTimeout(function () { window.location.href = thankYouUrl(flag); }, 600);
  }

  /* Link mode: save the row without waiting (the page is about to move on, so keepalive) */
  function saveLeadQuietly(lead) {
    try {
      fetch(API, { method: "POST", mode: "no-cors", keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(leadPayload(lead)) }).catch(function () {});
    } catch (err) { /* ignore */ }
  }

  /* Plan A: Razorpay Checkout popup on this page */
  function startPayment(lead) {
    setBusy("Starting secure payment…");
    showPayMessage("");
    var pLib = loadCheckout();
    api(leadPayload(lead)).then(function (o) {
      if (o && o.ok) {
        countLead();                         /* enrolment accepted and saved: the one "lead" for this visitor */
        return pLib.then(function () { openCheckout(o, lead); });
      }
      var code = o && o.code;
      if (code === "ORDER_FAILED") countLead();   /* details were saved even though the payment popup can't open */
      if (code === "ALREADY_PAID") { setIdle(); showPayMessage("This number and email are already enrolled in this course. Need help? WhatsApp us."); return; }
      if (code === "COUPON_ENDED" || code === "COUPON_INVALID") {
        setIdle();           /* restore the button first, then put the full price on it */
        clearCoupon(code === "COUPON_ENDED" ? "Sorry, this coupon has just reached its limit." : "This coupon code isn't valid.", true);
        if (payBtn) payBtnHtml = payBtn.innerHTML;
        showPayMessage("The coupon could not be applied, so the full price applies: " + inr(course.price) + ". Tap pay again to continue.");
        return;
      }
      if (code === "CLOSED") { setIdle(); showPayMessage("Registrations for this workshop are closed. WhatsApp us to join the next batch."); return; }
      if (code === "TOO_MANY") { setIdle(); showPayMessage("Too many attempts. Please try again in a little while or WhatsApp us."); return; }
      if (code === "INVALID") { setIdle(); showPayMessage("Please check your details and try again."); return; }
      throw new Error(code || "order failed");
    }).catch(function (err) {
      console.warn("[TGL] checkout unavailable, using payment link", err);
      legacyPay(lead, false);
    });
  }

  /* Payment verified: print the receipt right here (the "Pay" tap unlocked sound on this page),
     then continue to the thank-you page for the next steps. */
  function showReceipt(lead, v, payId, next) {
    if (!window.TGL_TICKET) return false;
    var first = v.firstName || (lead.name || "").split(" ")[0];
    var esc = function (t) { var e = document.createElement("span"); e.textContent = t; return e.innerHTML; };
    var now = new Date(), when = v.paidAt ? v.paidAt + " IST" : now.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }) + " IST";
    var amount = "₹" + Number(v.amount || course.price).toLocaleString("en-IN");
    var wrap = document.createElement("div");
    wrap.className = "tko"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", "Payment confirmed");
    wrap.innerHTML =
      '<div class="tko-card">' +
        '<span class="pill">✓ Payment confirmed</span>' +
        '<div class="tk" id="tk">' +
          '<div class="tk-printer" aria-hidden="true"><span class="tk-led"></span></div>' +
          '<div class="tk-clip"><div class="tk-ticket" role="group" aria-label="Your enrolment ticket">' +
            '<div class="tk-head"><img src="/assets/logo.webp" alt="TheGrowthLoop" width="133" height="18"><span class="tk-admit">Enrolment ticket</span></div>' +
            '<div class="tk-hero"><span class="tk-ok" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
              '<h1>Thank you' + (first ? ", " + esc(first) : "") + '!</h1><p>Your enrolment is confirmed.</p></div>' +
            '<div class="tk-perf" aria-hidden="true"></div>' +
            '<div class="tk-course"><small>Course</small><b>' + esc(course.name) + '</b>' + (CFG.ticketSub ? '<span>' + esc(CFG.ticketSub) + '</span>' : '') + '</div>' +
            '<div class="tk-grid">' +
              '<div><small>Amount paid</small><b>' + amount + ' <em>incl. GST</em></b></div>' +
              '<div><small>Status</small><span class="tk-tag">Confirmed</span></div>' +
              '<div class="span2"><small>Payment ID</small><b class="mono">' + esc(v.paymentId || payId || "") + '</b></div>' +
              '<div class="span2"><small>Paid on</small><b>' + esc(when) + '</b></div>' +
            '</div>' +
            '<div class="tk-bars" id="tk-bars" aria-hidden="true"></div><p class="tk-foot">THEGROWTHLOOP.LIVE</p>' +
          '</div></div>' +
          '<p class="tk-cap" id="tk-cap" aria-live="polite">Printing your receipt…</p>' +
          '<div class="tk-actions"><button class="btn btn-primary" type="button" id="tko-go">See next steps →</button></div>' +
        '</div>' +
        '<span class="tko-next" id="tko-next"></span>' +
      '</div>';
    document.body.appendChild(wrap);
    var gone = false, go = function () { if (gone) return; gone = true; next(); };
    $("#tko-go", wrap).addEventListener("click", go);
    window.TGL_TICKET({ first: first, course: course.name, sub: CFG.ticketSub || "", amount: amount, id: payId || "", when: when,
      onDone: function () {
        var n = 3, lab = $("#tko-next", wrap);
        (function tick() { if (gone) return; if (n <= 0) return go(); lab.textContent = "Taking you to your next steps in " + n + "…"; n--; setTimeout(tick, 1000); })();
      } });
    return true;
  }

  function openCheckout(o, lead) {
    var done = false, watching = false;

    function goThankYou() {
      done = true;
      setBusy("Payment received…");
      window.location.href = thankYouUrl("&ref=" + encodeURIComponent(o.leadId));
    }
    /* Payment may have gone through even if the browser never called us back (UPI app switch, tab restored) */
    function checkPaid(tries) {
      if (done || !tries) return;
      api({ action: "status", source: course.id, leadId: o.leadId }, 15000).then(function (r) {
        if (r && r.status === "Paid") goThankYou();
        else setTimeout(function () { checkPaid(tries - 1); }, 3000);
      }).catch(function () { setTimeout(function () { checkPaid(tries - 1); }, 3000); });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && !done && !watching) {
        watching = true; checkPaid(5); setTimeout(function () { watching = false; }, 16000);
      }
    });

    var rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency || "INR",
      name: "TheGrowthLoop", description: course.fullName,
      image: (CFG.website || "https://thegrowthloop.live") + "/assets/favicon.png",
      prefill: { name: lead.name, email: lead.email, contact: lead.phone },
      notes: { lead_id: o.leadId },
      theme: { color: "#3F69EE" },
      retry: { enabled: true },
      modal: {
        escape: false, confirm_close: true,
        ondismiss: function () {
          if (done) return;
          setIdle();
          showPayMessage("Payment not completed. Your details are saved, so you can try again.");
          checkPaid(1);
        }
      },
      handler: function (resp) {
        done = true;
        setBusy("Confirming your payment…");
        var ref = "&ref=" + encodeURIComponent(o.leadId);
        api({
          action: "verify", source: course.id, leadId: o.leadId,
          razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id,
          razorpay_signature: resp.razorpay_signature
        }, 30000).then(
          function (v) {
            if (v && v.ok && v.status === "Paid" && showReceipt(lead, v, resp.razorpay_payment_id, function () {
              window.location.href = thankYouUrl(ref + "&printed=1");
            })) return;
            window.location.href = thankYouUrl(ref);
          },
          function () { window.location.href = thankYouUrl(ref); }   /* the thank-you page keeps checking */
        );
      }
    });
    rzp.on("payment.failed", function () { /* Checkout shows its own retry screen */ });
    setBusy("Complete payment in the popup…");
    rzp.open();
  }

  var submitting = false;
  if (form && course) {
    var fields = ["name", "phone", "email", "profile", "wa_ok"].map(function (n) { return form.elements[n]; }).filter(Boolean);

    /* Phone: while typing allow only digits, spaces, "+" and "-";
       normalise (+91 / leading 0 removed) and format as "98765 43210" when leaving the field */
    var phoneEl = form.elements.phone;
    phoneEl.addEventListener("input", function () {
      var v = phoneEl.value.replace(/[^\d+\s-]/g, "");
      if (v !== phoneEl.value) phoneEl.value = v;
    });
    phoneEl.addEventListener("blur", function () {
      var d = cleanPhone(phoneEl.value);
      if (d.length === 10) phoneEl.value = d.slice(0, 5) + " " + d.slice(5);
    });
    /* Email: no spaces */
    form.elements.email.addEventListener("input", function (e) {
      var el = e.target; if (/\s/.test(el.value)) el.value = el.value.replace(/\s/g, "");
    });

    fields.forEach(function (el) {
      /* validate when leaving a field (once the user has typed something) */
      if (el.type !== "checkbox") el.addEventListener("blur", function () { if (el.value.trim() || el.getAttribute("aria-invalid")) validateField(el); });
      /* re-check live once a field has shown an error */
      el.addEventListener(el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input", function () {
        if (el.getAttribute("aria-invalid") === "true") validateField(el);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;

      /* hidden tick-box ticked → a bot; ignore (a checkbox is never auto-filled by browsers, unlike a text field) */
      if (form.elements.tgl_hp && form.elements.tgl_hp.checked) return;

      var ok = true;
      fields.forEach(function (el) { if (!validateField(el)) ok = false; });
      if (!ok) {
        var bad = $("[aria-invalid='true']", form);
        if (bad) { bad.focus(); bad.scrollIntoView({ block: "center", behavior: "smooth" }); }
        return;
      }
      submitting = true;

      var lead = {
        name: form.elements.name.value.trim().replace(/\s+/g, " ").slice(0, 60),
        phone: "+91" + cleanPhone(phoneEl.value),
        email: form.elements.email.value.trim().toLowerCase().slice(0, 120),
        profile: form.elements.profile.value,
        waConfirmed: !!(form.elements.wa_ok && form.elements.wa_ok.checked),
        course: course.name, price: eff(course),
        page: window.location.pathname, ts: new Date().toISOString()
      };
      ATTR_KEYS.forEach(function (k) { lead[k] = attribution[k] || ""; });

      if (local) { try { local.setItem("tgl_lead", JSON.stringify(lead)); } catch (err) { /* ignore */ } }
      track("InitiateCheckout", { content_name: course.name, content_ids: [course.id], value: eff(course), currency: "INR" });

      if (window.TGL_SOUND_PREP) { try { window.TGL_SOUND_PREP(); } catch (err) { /* ignore */ } }
      payBtn = $("button[type=submit]", form);
      if (payBtn) payBtnHtml = payBtn.innerHTML;   /* re-read each time: the price on the button can change (plan switch, coupon) */

      if (API && !LINK_ONLY) startPayment(lead);
      else {
        if (API) saveLeadQuietly(lead);   /* link mode: still record the lead as "Lead" in the sheet */
        countLead();
        legacyPay(lead, true);            /* open the razorpay.me link inside this click */
      }    /* no Apps Script URL yet: the original payment-link flow */
    });
  }

  /* Re-enable the button if the user comes back with the browser Back button (bfcache) */
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted || !form) return;
    var btn = $("button[type=submit]", form);
    submitting = false;
    if (btn && btn.disabled) { btn.disabled = false; btn.innerHTML = "Proceed to pay " + (course ? inr(eff(course)) : ""); }
  });

  /* ---------- Sticky mobile CTA ---------- */
  var sticky = $(".sticky-cta");
  var hero = $(".hero");
  if (sticky && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      sticky.classList.toggle("is-visible", !entries[0].isIntersecting);
    }, { threshold: 0 }).observe(hero);
  }

  /* ---------- Reveal on scroll ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }
})();

/* Testimonials: dots for the mobile swipe carousel */
(function () {
  var grid = document.getElementById("t-grid"), dots = document.querySelector(".t-dots");
  if (!grid || !dots) return;
  var cards = grid.querySelectorAll(".t-card");
  cards.forEach(function (card, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", "Testimonial " + (i + 1));
    b.addEventListener("click", function () { grid.scrollTo({ left: card.offsetLeft - grid.offsetLeft - 20, behavior: "smooth" }); });
    dots.appendChild(b);
  });
  var btns = dots.querySelectorAll("button");
  function mark() {
    var best = 0, d = Infinity;
    cards.forEach(function (c, i) { var x = Math.abs(c.getBoundingClientRect().left - grid.getBoundingClientRect().left - 20); if (x < d) { d = x; best = i; } });
    btns.forEach(function (b, i) { b.setAttribute("aria-current", i === best ? "true" : "false"); });
  }
  var t; grid.addEventListener("scroll", function () { clearTimeout(t); t = setTimeout(mark, 60); }, { passive: true });
  mark();
})();
