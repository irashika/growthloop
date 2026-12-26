/* Claude for Business: TGL2026 offer line + free syllabus form.
   Needs main.js first (window.TGL_API, window.TGL_TRACK). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Offer line: shown until its end time (IST), tap to copy the code ---------- */
  $$("[data-offer-ends]").forEach(function (el) {
    var ends = Date.parse(el.getAttribute("data-offer-ends"));
    if (isNaN(ends) || Date.now() >= ends) { el.hidden = true; return; }
    el.hidden = false;
    var btn = el.matches("button") ? el : $("[data-copy-code]", el);
    if (!btn || btn.__wired) return;
    btn.__wired = true;
    btn.addEventListener("click", function () {
      var code = btn.getAttribute("data-copy-code") || "";
      var hint = $(".cb-offer-hint", btn);
      var done = function () {
        if (!hint) return;
        var old = hint.getAttribute("data-text") || hint.textContent;
        hint.setAttribute("data-text", old);
        hint.textContent = "Copied ✓";
        setTimeout(function () { hint.textContent = old; }, 1800);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, done);
        else done();
      } catch (e) { done(); }
    });
  });

  /* ---------- Free syllabus form ---------- */
  var form = $("#syl-form");
  if (!form) return;

  /* Hero "Get free syllabus" button: scroll to the form and put the cursor in the Name box */
  $$("[data-syl-cta]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var target = form.hidden ? ($("#syl-done") || form) : form;
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      if (history.replaceState) history.replaceState(null, "", "#syllabus");
      if (!form.hidden) setTimeout(function () { try { $("#s-name", form).focus({ preventScroll: true }); } catch (err) { $("#s-name", form).focus(); } }, reduce ? 0 : 650);
    });
  });
  var PDF = "/free-syllabus.pdf", PDF_NAME = "TheGrowthLoop-Claude-for-Business-Syllabus.pdf";
  var nameEl = $("#s-name", form), phoneEl = $("#s-phone", form), btn = $("button[type=submit]", form);
  var msg = $("#s-msg", form), done = $("#syl-done");
  var btnHtml = btn.innerHTML;

  function cleanPhone(v) {
    var d = String(v).replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }
  var CHECK = {
    name: function (v) {
      v = v.trim().replace(/\s+/g, " ");
      if (!v) return "Please enter your name.";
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
    }
  };
  function check(el) {
    var m = CHECK[el.name](el.value), err = $("#" + el.getAttribute("data-err"));
    if (err) err.textContent = m;
    el.setAttribute("aria-invalid", m ? "true" : "false");
    return !m;
  }
  [nameEl, phoneEl].forEach(function (el) {
    el.addEventListener("blur", function () { if (el.value) check(el); });
    el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
  });

  function attribution() {
    try { return JSON.parse(sessionStorage.getItem("tgl_attr") || "{}"); } catch (e) { return {}; }
  }
  function download() {
    var a = document.createElement("a");
    a.href = PDF; a.download = PDF_NAME; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  }
  function trackOnce() {
    var key = "tgl_syllabus_sent";
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, String(Date.now())); } catch (e) { /* ignore */ }
    try { if (typeof window.fbq === "function") window.fbq("trackCustom", "SyllabusDownload", { content_name: "Claude for Business Owners syllabus" }); } catch (e) { /* ignore */ }
    try { if (typeof window.gtag === "function") window.gtag("event", "syllabus_download", { course: "Claude for Business Owners" }); } catch (e) { /* ignore */ }
  }
  function finish(saved) {
    form.hidden = true;
    if (done) { done.hidden = false; var f = $("a", done); if (f) f.focus({ preventScroll: true }); }
    if (saved) trackOnce();
    download();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    msg.textContent = "";
    var okName = check(nameEl), okPhone = check(phoneEl);
    if (!okName || !okPhone) { (okName ? phoneEl : nameEl).focus(); return; }
    if (form.__busy) return;
    form.__busy = true;
    btn.disabled = true; btn.innerHTML = "Preparing your PDF…";
    var a = attribution();
    var payload = {
      action: "lead", source: "syllabus",
      name: nameEl.value.trim().replace(/\s+/g, " "), phone: "+91" + cleanPhone(phoneEl.value),
      interest: "Claude for Business Owners – free syllabus",
      page: location.pathname,
      utm_source: a.utm_source || "", utm_medium: a.utm_medium || "", utm_campaign: a.utm_campaign || "",
      website: ($("#s-website", form) || {}).value || ""
    };
    var api = window.TGL_API;
    var reset = function () { form.__busy = false; btn.disabled = false; btn.innerHTML = btnHtml; };
    if (!api) { reset(); finish(false); return; }
    api(payload, 15000).then(function (r) {
      reset();
      if (r && r.ok) return finish(true);
      if (r && r.code === "INVALID") {
        var el = r.field === "name" ? nameEl : phoneEl;
        $("#" + el.getAttribute("data-err")).textContent = r.field === "name" ? "Please enter your full name." : "Please check your WhatsApp number.";
        el.setAttribute("aria-invalid", "true"); el.focus();
        return;
      }
      finish(false);   /* too many tries or a server error: never stop someone getting the PDF */
    }, function () { reset(); finish(false); });
  });
})();
