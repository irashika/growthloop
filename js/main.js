(function () {
  'use strict';
  var C = (typeof CONFIG !== 'undefined' && CONFIG) || {};
  var M = C.messages || {};
  /* ---- analytics: Meta Pixel + Google Analytics 4 (IDs live in js/config.js) ---- */
  var TRK = (function () {
    var px = String(C.metaPixelId || ''), ga = String(C.gaId || '');
    if (px) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', px); window.fbq('track', 'PageView');
    }
    if (ga) {
      /* Google Tag Manager (in <head>) already loads GA4 and counts page views.
         Then we only queue our own events for it; otherwise load GA4 directly. */
      var viaGtm = (window.dataLayer || []).some(function (e) { return e && e['gtm.start']; });
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      if (!viaGtm) {
        var gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga);
        document.head.appendChild(gs);
        window.gtag('js', new Date()); window.gtag('config', ga);
      }
    }
    return function (metaEvent, gaEvent, params) {
      try {
        if (px && typeof window.fbq === 'function') window.fbq('track', metaEvent, params || {});
        if (ga && typeof window.gtag === 'function') window.gtag('event', gaEvent, params || {});
      } catch (e) { /* analytics must never break the page */ }
    };
  })();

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

  function waLink(t) { return 'https://wa.me/' + String(C.whatsappNumber || '').replace(/\D/g, '') + (t ? '?text=' + encodeURIComponent(t) : ''); }

  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = waLink(M[a.getAttribute('data-wa')] || M.general); a.target = '_blank'; a.rel = 'noopener';
    a.addEventListener('click', function () { TRK('Contact', 'click_whatsapp', { content_name: a.getAttribute('data-wa') || 'general' }); });
  });
  document.querySelectorAll('[data-link]').forEach(function (a) { var l = (C.links || {})[a.getAttribute('data-link')]; if (l) a.href = l; });
  /* ---- save enquiries to the Google Sheet (tab "Home") ---- */
  var LEAD_URL = String(C.leadUrl || '');
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'];
  var utm = {};
  try {
    utm = JSON.parse(sessionStorage.getItem('tgl_utm') || '{}');
    var qs = new URLSearchParams(location.search);
    UTM_KEYS.forEach(function (k) { if (qs.get(k)) utm[k] = qs.get(k).slice(0, 150); });
    sessionStorage.setItem('tgl_utm', JSON.stringify(utm));
  } catch (e) { utm = {}; }
  function sendLead(source, fields) {
    if (!LEAD_URL) return;
    try {
      fields.action = 'lead'; fields.source = source; fields.page = location.pathname;
      UTM_KEYS.forEach(function (k) { fields[k] = utm[k] || ''; });
      /* text/plain avoids a CORS preflight; keepalive lets it finish even while WhatsApp opens */
      fetch(LEAD_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(fields) }).catch(function () {});
    } catch (e) { /* never block the visitor */ }
  }

  var yr = document.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* header shadow + mobile menu */
  var top = document.getElementById('top');
  window.addEventListener('scroll', function () { top.classList.toggle('sc', window.scrollY > 8); }, { passive: true });
  var b = document.getElementById('burger'), d = document.getElementById('drawer');
  function menu(open) { d.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); b.classList.toggle('x', open); }
  b.addEventListener('click', function () { menu(d.hidden); });
  d.addEventListener('click', function (e) { if (e.target.tagName === 'A') menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* reveal on scroll */
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .12 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* enquiry form -> WhatsApp, with validation */
  var form = document.getElementById('enq'), note = document.getElementById('fnote');
  function show(input, msg) {
    var err = document.getElementById(input.id + '-err');
    input.classList.toggle('bad', !!msg); input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    err.textContent = msg || ''; err.classList.toggle('show', !!msg);
  }
  function vName(v) {
    v = v.replace(/\s+/g, ' ').trim();
    if (!v) return { m: 'Please enter your name.' };
    if (v.length < 2) return { m: 'Your name is too short.' };
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(v)) return { m: 'Use letters only in your name.' };
    return { v: v };
  }
  function vPhone(v) {
    var d = v.replace(/[\s\-()]/g, '');
    if (!d) return { m: 'Please enter your WhatsApp number.' };
    if (!/^\+?\d+$/.test(d)) return { m: 'Use digits only. You can start with +91.' };
    d = d.replace(/^\+/, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2); else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
    if (d.length !== 10) return { m: 'Enter a 10-digit mobile number (you entered ' + d.length + ').' };
    if (!/^[6-9]/.test(d)) return { m: 'Indian mobile numbers start with 6, 7, 8 or 9.' };
    return { v: '+91 ' + d.slice(0, 5) + ' ' + d.slice(5) };
  }
  function bind(input, fn) {
    var touched = false;
    function run() { var r = fn(input.value); show(input, r.m); return r; }
    input.addEventListener('blur', function () { if (input.value || touched) { touched = true; run(); } });
    input.addEventListener('input', function () { if (touched) run(); });
    return function () { touched = true; return run(); };
  }
  var fn = form.elements.name, fp = form.elements.phone;
  fp.addEventListener('input', function () { fp.value = fp.value.replace(/[^\d+\s]/g, ''); });
  var cN = bind(fn, vName), cP = bind(fp, vPhone);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var rn = cN(), rp = cP();
    if (rn.m || rp.m) { note.textContent = 'Please fix the highlighted fields.'; (rn.m ? fn : fp).focus(); return; }
    var lines = ['Hi TheGrowthLoop!', '', 'Name: ' + rn.v, 'WhatsApp: ' + rp.v, 'Interested in: ' + form.elements.interest.value];
    var m = form.elements.msg.value.trim(); if (m) lines.push('Message: ' + m);
    sendLead('home', { name: rn.v, phone: rp.v, interest: form.elements.interest.value, msg: m, website: form.elements.tgl_hp && form.elements.tgl_hp.checked ? '1' : '' });
    leadOnce('home', function () { TRK('Lead', 'generate_lead', { content_name: 'Home enquiry' }); });
    var url = waLink(lines.join('\n')), win = window.open(url, '_blank', 'noopener');
    note.innerHTML = '';
    if (win) note.textContent = 'WhatsApp is opening. Press Send there to reach us.';
    else { var a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Tap here to open WhatsApp'; note.appendChild(a); }
  });
})();
