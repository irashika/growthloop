/* TheGrowthLoop website script */
{
  const WA = '919791996349', EMAIL = 'connect@thegrowthloop.live';
  /* Paste your Google Apps Script Web app URL here (ends with /exec). It saves every enquiry to the Google Sheet.
     Leave '' to switch saving off. The URL is not a secret. */
  const LEAD_URL = 'https://script.google.com/macros/s/AKfycbwnbyZG_sSGyycIj_Jed5a1NDMcF8zphu9oaWC9tQTAXxyvx8_IVqSB5OMhAlh1wQozdw/exec';
  /* Analytics: Meta Pixel + Google Analytics 4. Paste the GA4 Measurement ID (starts with G-) in GA_ID when you have it. */
  const PIXEL_ID = '2584104475297817', GA_ID = 'G-QG8WB2614N';
  const TRK = (() => {
    if (PIXEL_ID) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', PIXEL_ID); window.fbq('track', 'PageView');
    }
    if (GA_ID) {
      /* Google Tag Manager (in <head>) already loads GA4 and counts page views.
         Then we only queue our own events for it; otherwise load GA4 directly. */
      const viaGtm = (window.dataLayer || []).some(function (e) { return e && e['gtm.start']; });
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      if (!viaGtm) {
        const gs = document.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
        document.head.appendChild(gs);
        window.gtag('js', new Date()); window.gtag('config', GA_ID);
      }
    }
    return (metaEvent, gaEvent, params) => {
      try {
        if (PIXEL_ID && typeof window.fbq === 'function') window.fbq('track', metaEvent, params || {});
        if (GA_ID && typeof window.gtag === 'function') window.gtag('event', gaEvent, params || {});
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

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* Menu */
  const menu = $('menu'), burger = $('burger');
  burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));

  /* Ribbons */
  const r1 = ['Reel editing','Poster design','Meta ads','Social media management','Lead generation'];
  const r2 = ['Boutiques','Textile showrooms','Saree stores','Small businesses','Tamil Nadu'];
  const run = a => { const s = a.map(w => `<span>${w}</span>`).join(''); return s + s + s + s; };
  $('rt1').innerHTML = run(r1); $('rt2').innerHTML = run(r2);

  /* Services */
  const ic = {
    v:'<rect x="2.5" y="4.5" width="19" height="15" rx="4" stroke="currentColor" stroke-width="2.2"/><path d="M10 9v6l5-3z" fill="currentColor"/>',
    p:'<rect x="4" y="2.5" width="16" height="19" rx="3" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="10" r="3" stroke="currentColor" stroke-width="2"/><path d="M8 17h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    s:'<rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2.2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/>',
    a:'<path d="M3 17l5-5 4 4 8-8M14 8h6v6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const svcs = [
    ['s1','v','Reel & video editing','You shoot on your phone, we turn clips into reels people stop for.',['Collection & new-stock reels','Offer & festival reels','Trending audio, captions']],
    ['s2','p','Poster design','Eye-catching posters for offers, launches and festivals.',['Sale & offer posters','Festival greetings','Story & WhatsApp sizes']],
    ['s3','s','Social media management','Your Instagram and Facebook, posted on time with a steady, pro look.',['Monthly content calendar','Instagram + Facebook','Captions & hashtags']],
    ['s4','a','Meta ads & leads','Targeted ads that send real customer enquiries to your WhatsApp.',['Audience targeting','Ad budget planning','Direct enquiries']]
  ];
  $('sgrid').innerHTML = svcs.map(([c,k,t,d,l]) => `<article class="sv ${c}"><div class="ic"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">${ic[k]}</svg></div><h3>${t}</h3><p>${d}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('');

  /* Count-up for 23+ */
  const cEl = $('count');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { es.forEach(e => { if (!e.isIntersecting) return; io.disconnect(); let n = 0; cEl.textContent = '0'; const t = setInterval(() => { n++; cEl.textContent = n; if (n >= 23) clearInterval(t); }, 45); }); }, {threshold:.4});
    io.observe(cEl);
  }

  /* Pricing */
  const yes = (bg, fg) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${bg}"/><path d="M7.5 12.5l3 3 6-6.5" stroke="${fg}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const no = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><path d="M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const plans = [
    {c:'basic', n:'Content Editing', d:'Great content for shops that post themselves.', a:'₹5,000', s:'20 reels × ₹250', f:[['20 reel edits every month',1],['10 post designs every month, free',1],['Posting on Instagram & Facebook',0],['Meta ads for leads',0],['Business study & targeting',0]], b:'Choose Content Editing'},
    {c:'pro', n:'Complete Digital Marketing', d:'We handle everything, you get the customers.', a:'₹8,500', s:'+ ad budget paid directly to Meta (e.g. ₹100/day ≈ ₹3,000/month)', badge:'Best value', f:[['20 reel edits every month',1],['10 post designs every month',1],['Posting on Instagram & Facebook',1],['Meta ads for direct customer enquiries',1],['Business study, targeting & ad budget plan',1]], b:'Choose Complete Marketing'}
  ];
  $('pg').innerHTML = plans.map(p => `<div class="pc ${p.c}"><div class="ptop"><h3>${p.n}</h3>${p.badge?`<span class="badge">${p.badge}</span>`:''}</div><p class="d">${p.d}</p><div class="amt"><b>${p.a}</b><span>/ month</span></div><p class="note">${p.s}</p><ul>${p.f.map(([t,y]) => `<li class="${y?'':'x'}">${y?(p.c==='pro'?yes('#fff','#2b5bf0'):yes('#2b5bf0','#fff')):no}<span>${t}</span></li>`).join('')}</ul><a class="btn" href="#contact" data-plan="${p.n} plan">${p.b} →</a></div>`).join('');

  /* ============================================================
     CLIENT REVIEWS: paste your clients' real words here.
     Tanglish or English both work. Copy one line per review:
       {q:'Exact words from the client', n:'Client name', b:'Business, place', lang:'Tanglish'},
     lang can be 'Tanglish' or 'English' (shows a small tag).
     Until at least one review is added, the section shows a
     "23+ clients" card instead of empty placeholders.
     ============================================================ */
  const reviews = [
    {q:'Reels romba neat-a irundhuchu. New collection post panna udane DM-la enquiries vara aarambichiduchu.', n:'Anjali', b:'Boutique owner', lang:'Tanglish'},
    {q:'The free sample reel convinced us. Clear pricing, quick replies on WhatsApp, and good quality work.', n:'Ashok', b:'Small business owner', lang:'English'},
    {q:'Posters and reels always arrive on time, and our Instagram finally looks professional and consistent.', n:'Vaanathi', b:'Textile showroom', lang:'English'},
    {q:'Festival offer poster semma-a vandhuchu. Customers shop-ku vandhu andha post-a kaati kettaanga.', n:'Karthika', b:'Fashion boutique', lang:'Tanglish'},
    {q:'Naanga phone-la shoot panni anuppinaa podhum, meedhi ellam avangale paathukuraanga. Super easy!', n:'Ashwini', b:'Saree store', lang:'Tanglish'},
    {q:'They understood our customers and planned the ads around our budget. Very easy to work with.', n:'Murugan', b:'Textile business', lang:'English'}
  ];
  /* Sample reviews: shown, tagged "Sample review", only while the list above is empty.
     They are design placeholders, not real client words. Replace them by adding real reviews above. */
  const samples = [
    {q:'Reels romba neat-a irundhuchu. New collection post panna udane DM-la enquiries vara aarambichiduchu.', b:'Boutique owner', lang:'Tanglish'},
    {q:'Posters and reels always arrive on time, and our Instagram finally looks professional and consistent.', b:'Textile showroom', lang:'English'},
    {q:'Naanga phone-la shoot panni anuppinaa podhum, meedhi ellam avangale paathukuraanga. Super easy!', b:'Saree store', lang:'Tanglish'},
    {q:'The free sample reel convinced us. Clear pricing, quick replies on WhatsApp, and good quality work.', b:'Small business owner', lang:'English'},
    {q:'Festival offer poster semma-a vandhuchu. Customers shop-ku vandhu andha post-a kaati kettaanga.', b:'Fashion boutique', lang:'Tanglish'},
    {q:'They understood our customers and planned the ads around our budget. Very easy to work with.', b:'Textile business', lang:'English'}
  ];
  const real = reviews.filter(r => r.q && r.q.trim());
  const list = real.length ? real : samples.map(s => ({...s, sample:true}));
  $('rg').innerHTML = list.map(r => `<article class="rc"><div class="rtop"><div class="qm" aria-hidden="true">“</div><div class="tags2">${r.sample?'<span class="lang smp">Sample review</span>':''}</div></div><div class="stars" aria-label="5 stars">★★★★★</div><blockquote>${esc(r.q)}</blockquote><div class="who"><i>${esc(((r.n||r.b||'★').trim())[0])}</i><div><b>${esc(r.n || (r.sample ? 'Sample client' : ''))}</b><span>${esc(r.b||'')}</span></div></div></article>`).join('');
  if (!real.length) $('rg').insertAdjacentHTML('afterend', '<p class="rnote">Sample reviews shown for layout. Real client reviews coming soon.</p>');

  /* FAQ */
  const faq = [
    ['Do you do social media marketing for boutiques and textile showrooms?','Yes, that is our main focus. We make reels and posters for boutiques and textile showrooms across Tamil Nadu, post them on your Instagram and Facebook, and run Meta ads that bring local customers to your shop and your DMs.'],
    ['Do I need to shoot the videos myself?','Yes, your phone is enough. We tell you exactly what to shoot (close-ups, a quick try-on, your shop front) and handle all the editing.'],
    ['Is the ad budget included in ₹8,500?','No. The ad budget is paid directly to Meta from your own account, so you stay in control. For example, ₹100 a day is about ₹3,000 a month. We plan it with you.'],
    ['How soon will I get enquiries?','Once ads are live, messages usually start within the first couple of weeks. Results depend on your products, offer and budget, so we review and adjust every month.'],
    ['Can you make content in Tamil?','Yes. Captions, reel text and posters can be in Tamil, English, or both.'],
    ['Is there a contract?','No long contracts. Plans are month to month, and you can switch or stop anytime.'],
    ['Is the sample reel really free?','Yes. Send 3–4 clips, get one finished reel. No payment, no commitment.']
  ];
  $('fq').innerHTML = faq.map(([q,a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

  /* Contact form → WhatsApp or email */
  const v = id => $(id).value.trim();
  const body = () => {
    const l = [`Hi TheGrowthLoop! I'm ${v('fName') || '(name)'}` + (v('fBiz') ? ` from ${v('fBiz')}` : '') + '.', `Business type: ${v('fType')}`, `Interested in: ${v('fPlan')}`];
    if (v('fPhone')) l.push(`Phone: ${v('fPhone')}`);
    if (v('fMsg')) l.push(v('fMsg'));
    return l.join('\n');
  };
  const build = () => {
    $('sendWa').href = `https://wa.me/${WA}?text=${encodeURIComponent(body())}`;
    const su = encodeURIComponent('Enquiry: ' + v('fPlan')), bd = encodeURIComponent(body());
    /* Phones open their mail app. Computers often have no mail app set up, so mailto: does nothing there:
       open Gmail's compose window in a new tab instead. */
    const mobile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const em = $('sendEm');
    if (mobile) { em.href = `mailto:${EMAIL}?subject=${su}&body=${bd}`; em.removeAttribute('target'); }
    else { em.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${su}&body=${bd}`; em.target = '_blank'; em.rel = 'noopener'; }
  };
  /* Save the enquiry to the Google Sheet (tab "MarketingAgency") */
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign'];
  let utm = {};
  try {
    utm = JSON.parse(sessionStorage.getItem('tgl_utm') || '{}');
    const qs = new URLSearchParams(location.search);
    UTM.forEach(k => { if (qs.get(k)) utm[k] = qs.get(k).slice(0, 150); });
    sessionStorage.setItem('tgl_utm', JSON.stringify(utm));
  } catch (e) { utm = {}; }
  const sendLead = () => {
    if (!LEAD_URL) return;
    try {
      const f = { action: 'lead', source: 'agency', name: v('fName'), phone: v('fPhone'), biz: v('fBiz'), type: v('fType'), plan: v('fPlan'), msg: v('fMsg'), page: location.pathname, website: $('fHp').checked ? '1' : '' };
      UTM.forEach(k => { f[k] = utm[k] || ''; });
      fetch(LEAD_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(f) }).catch(() => {});
    } catch (e) { /* never block the visitor */ }
  };
  const guard = e => { if (!v('fName')) { e.preventDefault(); $('err').textContent = 'Please add your name so we know who to reply to.'; $('fName').focus(); return; } $('err').textContent = ''; build(); sendLead(); leadOnce('agency', () => TRK('Lead', 'generate_lead', { content_name: 'Agency enquiry' })); const ok = $('fOk'); if (ok) ok.textContent = `Thanks ${v('fName')}! We have your details and will reply soon. You can also email us at ${EMAIL}.`; };
  $('form').addEventListener('input', build); $('form').addEventListener('change', build);
  $('form').addEventListener('submit', e => e.preventDefault());
  build();
  $('sendWa').addEventListener('click', guard); $('sendEm').addEventListener('click', guard);
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-plan]'); if (!a) return;
    const o = [...$('fPlan').options].find(x => x.text === a.dataset.plan); if (o) { $('fPlan').value = o.value; build(); }
  });
  $('yr').textContent = new Date().getFullYear();
  build();
}
