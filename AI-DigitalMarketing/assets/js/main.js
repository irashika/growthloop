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

  /* ---------- Meta Pixel ---------- */
  function track(event, data) {
    if (typeof window.fbq === "function") window.fbq("track", event, data || {});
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
    if (course) track("ViewContent", { content_name: course.name, content_ids: [course.id], value: course.price, currency: "INR" });
  }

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
    profile: function (v) { return v ? "" : "Please choose one option."; }
  };

  function validateField(el) {
    var fn = VALIDATORS[el.name];
    if (!fn) return true;
    var msg = fn(el.value);
    setError(el, msg);
    return !msg;
  }

  function sendLead(lead) {
    if (local) {
      try { local.setItem("tgl_lead", JSON.stringify(lead)); } catch (e) { /* ignore */ }
    }
    if (!CFG.leadWebhookUrl) return;
    try {
      /* text/plain avoids a CORS preflight; Apps Script reads e.postData.contents */
      fetch(CFG.leadWebhookUrl, {
        method: "POST", mode: "no-cors", keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(lead)
      }).catch(function () { /* non-blocking */ });
    } catch (e) { /* ignore */ }
  }

  var submitting = false;
  if (form && course) {
    var fields = ["name", "phone", "email", "profile"].map(function (n) { return form.elements[n]; });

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
      el.addEventListener("blur", function () { if (el.value.trim() || el.getAttribute("aria-invalid")) validateField(el); });
      /* re-check live once a field has shown an error */
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function () {
        if (el.getAttribute("aria-invalid") === "true") validateField(el);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;

      /* honeypot filled → silently ignore (bot) */
      if (form.elements.website && form.elements.website.value) return;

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
        course: course.name, price: course.price,
        page: window.location.pathname, ts: new Date().toISOString()
      };
      ATTR_KEYS.forEach(function (k) { lead[k] = attribution[k] || ""; });

      /* Open Razorpay synchronously (inside the click) so popup blockers allow it.
         ("noopener" in the features string makes window.open return null, so null the opener manually) */
      var payWin = window.open(course.razorpay, "_blank");
      if (payWin) { try { payWin.opener = null; } catch (err) { /* ignore */ } }

      sendLead(lead);
      track("Lead", { content_name: course.name, value: course.price, currency: "INR" });
      track("InitiateCheckout", { content_name: course.name, content_ids: [course.id], value: course.price, currency: "INR" });

      var btn = $("button[type=submit]", form);
      if (btn) { btn.disabled = true; btn.textContent = "Opening secure payment…"; }

      /* If the popup was blocked, the thank-you page shows a "Pay now" button as a fallback */
      var base = document.body.getAttribute("data-thankyou") || "thank-you/";
      var next = base + "?c=" + encodeURIComponent(course.id) + (payWin ? "" : "&blocked=1");
      setTimeout(function () { window.location.href = next; }, 600);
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
