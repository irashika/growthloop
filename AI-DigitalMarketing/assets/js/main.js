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
  if (course) track("ViewContent", { content_name: course.name, content_ids: [course.id], value: course.price, currency: "INR" });

  /* ---------- Enrol modal ---------- */
  var modal = $("#enrol-modal");
  var form = $("#enrol-form");
  var lastFocus = null;

  function openModal(e) {
    if (e) e.preventDefault();
    if (!modal) return;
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

  function thankYouUrl(extra) {
    var base = document.body.getAttribute("data-thankyou") || "thank-you/";
    return base + "?c=" + encodeURIComponent(course.id) + (extra || "");
  }
  function leadPayload(lead) {
    var p = {
      action: "create_order", source: course.id,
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
        return pLib.then(function () { openCheckout(o, lead); });
      }
      var code = o && o.code;
      if (code === "ALREADY_PAID") { setIdle(); showPayMessage("This number and email are already enrolled in this course. Need help? WhatsApp us."); return; }
      if (code === "TOO_MANY") { setIdle(); showPayMessage("Too many attempts. Please try again in a little while or WhatsApp us."); return; }
      if (code === "INVALID") { setIdle(); showPayMessage("Please check your details and try again."); return; }
      throw new Error(code || "order failed");
    }).catch(function (err) {
      console.warn("[TGL] checkout unavailable, using payment link", err);
      legacyPay(lead, false);
    });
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
          function () { window.location.href = thankYouUrl(ref); },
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
        course: course.name, price: course.price,
        page: window.location.pathname, ts: new Date().toISOString()
      };
      ATTR_KEYS.forEach(function (k) { lead[k] = attribution[k] || ""; });

      if (local) { try { local.setItem("tgl_lead", JSON.stringify(lead)); } catch (err) { /* ignore */ } }
      track("Lead", { content_name: course.name, value: course.price, currency: "INR" });
      track("InitiateCheckout", { content_name: course.name, content_ids: [course.id], value: course.price, currency: "INR" });

      payBtn = $("button[type=submit]", form);
      if (payBtn && !payBtnHtml) payBtnHtml = payBtn.innerHTML;

      if (API && !LINK_ONLY) startPayment(lead);
      else {
        if (API) saveLeadQuietly(lead);   /* link mode: still record the lead as "Lead" in the sheet */
        legacyPay(lead, true);            /* open the razorpay.me link inside this click */
      }    /* no Apps Script URL yet: the original payment-link flow */
    });
  }

  /* Re-enable the button if the user comes back with the browser Back button (bfcache) */
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted || !form) return;
    var btn = $("button[type=submit]", form);
    submitting = false;
    if (btn && btn.disabled) { btn.disabled = false; btn.innerHTML = "Proceed to pay " + (course ? inr(course.price) : ""); }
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
