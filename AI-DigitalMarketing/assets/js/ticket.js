/* TheGrowthLoop – enrolment ticket on the thank-you page (print animation, confetti, download as image) */
(function () {
  function $(id) { return document.getElementById(id); }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function bars(seed) {
    var box = $("tk-bars"); if (!box) return;
    box.innerHTML = "";
    var s = String(seed || "TGL");
    for (var i = 0; i < 46; i++) {
      var c = s.charCodeAt(i % s.length) + i * 7;
      var b = document.createElement("i");
      b.style.width = (1 + (c % 3)) + "px";
      if (c % 5 === 0) b.style.opacity = ".0";
      box.appendChild(b);
    }
  }

  function confetti(host) {
    if (reduce || !host) return;
    var cv = document.createElement("canvas"); cv.className = "tk-confetti"; host.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.offsetWidth, H = cv.offsetHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    var accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#2f6bff";
    var cols = [accent, "#ffd54a", "#ff6b8b", "#4fd1c5", "#ffffff", "#8b7bff"];
    var parts = [];
    for (var i = 0; i < 140; i++) {
      var left = i % 2 === 0;
      parts.push({ x: left ? 30 : W - 30, y: 40, vx: (left ? 1 : -1) * (2 + Math.random() * 5), vy: -3 - Math.random() * 6,
        r: 3 + Math.random() * 4, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - .5) * .3, sq: Math.random() > .5 });
    }
    var t0 = performance.now();
    (function frame(t) {
      var k = (t - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.vy += .18; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k / 3); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        if (p.sq) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 1.4, 0, 6.3); ctx.fill(); }
        ctx.restore();
      });
      if (k < 3.2) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  /* Draw the ticket on a canvas and save it as a PNG (no external libraries) */
  function download(d) {
    var W = 1080, H = 1720, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var x = cv.getContext("2d");
    var accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#2f6bff";
    var font = function (w, s) { return w + " " + s + "px Inter, Arial, sans-serif"; };
    x.fillStyle = document.body.classList.contains("theme-mc") ? "#06120c" : "#070b18"; x.fillRect(0, 0, W, H);
    var px = 90, py = 90, pw = W - 180, ph = H - 180;
    x.fillStyle = "#fffdf8"; x.beginPath();
    if (x.roundRect) x.roundRect(px, py, pw, ph, 28); else x.rect(px, py, pw, ph);
    x.fill();
    function draw(logo) {
      var y = py + 80;
      if (logo) { var lh = 46, lw = logo.width * lh / logo.height; x.drawImage(logo, px + 70, y - 40, lw, lh); }
      x.textAlign = "right"; x.fillStyle = "#6b748a"; x.font = font(800, 24); x.fillText("ENROLMENT TICKET", px + pw - 70, y);
      x.textAlign = "center";
      y += 120; x.fillStyle = accent; x.beginPath(); x.arc(W / 2, y, 52, 0, 6.3); x.fill();
      x.strokeStyle = "#fff"; x.lineWidth = 10; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(W / 2 - 22, y + 2); x.lineTo(W / 2 - 4, y + 20); x.lineTo(W / 2 + 26, y - 16); x.stroke();
      y += 130; x.fillStyle = "#0b1020"; x.font = font(800, 64); x.fillText("Thank you" + (d.first ? ", " + d.first : "") + "!", W / 2, y);
      y += 60; x.fillStyle = "#56627a"; x.font = font(500, 34); x.fillText("Your seat is confirmed.", W / 2, y);
      y += 70; x.setLineDash([14, 12]); x.strokeStyle = "#d6dbe6"; x.lineWidth = 4; x.beginPath(); x.moveTo(px, y); x.lineTo(px + pw, y); x.stroke(); x.setLineDash([]);
      x.textAlign = "left";
      var row = function (label, value, yy, size) { x.fillStyle = "#8a93a8"; x.font = font(700, 24); x.fillText(label.toUpperCase(), px + 70, yy); x.fillStyle = "#0b1020"; x.font = font(800, size || 40); x.fillText(value, px + 70, yy + 52); };
      y += 90; row("Course", d.course, y, 46);
      x.fillStyle = "#56627a"; x.font = font(500, 30); x.fillText(d.sub, px + 70, y + 98);
      y += 190; row("Amount paid", d.amount + " (incl. GST)", y);
      y += 140; row("Payment ID", d.id, y, 36);
      if (d.when) { y += 140; row("Paid on", d.when, y, 36); }
      y += 150; x.fillStyle = "#e3f7ec"; x.beginPath(); if (x.roundRect) x.roundRect(px + 70, y - 46, 290, 70, 35); else x.rect(px + 70, y - 46, 290, 70); x.fill();
      x.fillStyle = "#0b7a47"; x.font = font(800, 32); x.fillText("●  CONFIRMED", px + 100, y);
      y += 90; var s = String(d.id || "TGL"), bx = px + 120;
      for (var i = 0; i < 60 && bx < px + pw - 120; i++) { var c = s.charCodeAt(i % s.length) + i * 7, w = 3 + (c % 3) * 3; if (c % 5) { x.fillStyle = "#0b1020"; x.fillRect(bx, y, w, 90); } bx += w + 5; }
      x.textAlign = "center"; x.fillStyle = "#8a93a8"; x.font = font(600, 26); x.fillText("thegrowthloop.live", W / 2, y + 140);
      cv.toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
        a.download = "TGL-receipt-" + (d.id || "enrolment") + ".png"; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      }, "image/png");
    }
    var img = new Image(); img.onload = function () { draw(img); }; img.onerror = function () { draw(null); }; img.src = "/assets/logo.webp";
  }


  /* ---------- Printing sound (generated in the browser, no audio files) ----------
     Browsers only allow sound after the person has tapped/clicked. If sound is blocked,
     the receipt simply prints silently. If they touch the screen while it prints,
     the "ding" at the end still plays. */
  var AC = window.AudioContext || window.webkitAudioContext, ac = null;
  function audio() {
    if (!AC) return null;
    if (!ac) { try { ac = new AC(); } catch (e) { return null; } }
    if (ac.state === "suspended") { try { ac.resume(); } catch (e) { /* ignore */ } }
    return ac;
  }
  ["pointerdown", "touchstart", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () { audio(); }, { passive: true, once: true });
  });
  function canPlay() { return ac && ac.state === "running" && !document.hidden; }

  /* Real printer sound (assets/sounds/printer.mp3), loaded as soon as the page knows the payment is confirmed */
  var printerBuf = null;
  function loadPrinter() {
    var c = audio(); if (!c || printerBuf || !window.fetch) return;
    fetch("/assets/sounds/printer.mp3").then(function (r) { return r.arrayBuffer(); }).then(function (data) {
      return new Promise(function (ok, bad) { c.decodeAudioData(data, ok, bad); });
    }).then(function (buf) { printerBuf = buf; }).catch(function () { /* no sound, receipt still prints */ });
  }
  function printSound(tries) {
    tries = tries || 0;
    if (!printerBuf && tries < 6) { setTimeout(function () { printSound(tries + 1); }, 100); return; }  /* still loading */
    if (!canPlay() || !printerBuf) return;
    var src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = printerBuf; g.gain.value = 0.8; src.connect(g); g.connect(ac.destination); src.start();
  }
  function ding() {                                /* bright "cling" with the confetti */
    if (!canPlay()) return;
    var c = ac, t = c.currentTime + .01, out = c.createGain(); out.gain.value = .32; out.connect(c.destination);
    [[2093, 1, 1.4], [3136, .55, 1.1], [4186, .3, .8], [5274, .18, .5]].forEach(function (p, i) {
      var o = c.createOscillator(); o.type = "sine"; o.frequency.value = p[0];
      var g = c.createGain(), st = t + i * .012;
      g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(p[1], st + .004);
      g.gain.exponentialRampToValueAtTime(.0001, st + p[2]); o.connect(g); g.connect(out); o.start(st); o.stop(st + p[2] + .05);
    });
    /* second, softer "cling" a moment later, like a bell ringing out */
    var o2 = c.createOscillator(), g2 = c.createGain(), t2 = t + .14; o2.type = "sine"; o2.frequency.value = 2637;
    g2.gain.setValueAtTime(.0001, t2); g2.gain.exponentialRampToValueAtTime(.5, t2 + .004); g2.gain.exponentialRampToValueAtTime(.0001, t2 + 1.2);
    o2.connect(g2); g2.connect(out); o2.start(t2); o2.stop(t2 + 1.3);
  }


  /* Course page: called inside the "Pay" tap. That tap is what lets phones (incl. iPhone) play sound later on this page. */
  window.TGL_SOUND_PREP = function () {
    var c = audio(); if (!c) return;
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { /* ignore */ }
    loadPrinter();
  };

  /* Called once the payment is verified: on the course page (prints with sound),
     or on the thank-you page (d.quiet = already printed on the course page, so just show it) */
  window.TGL_TICKET = function (d) {
    var tk = $("tk"); if (!tk) return;
    var btn0 = $("tk-dl");
    if (d.quiet) {
      bars(d.id); tk.classList.add("done", "static");
      $("tk-cap").textContent = "Your receipt";
      if (btn0) btn0.addEventListener("click", function () { download(d); });
      setTimeout(function () {
        var next = $("ty-next"); if (!next) return;
        var r = next.getBoundingClientRect(); if (r.top < window.innerHeight * 0.6) return;
        var y = Math.max(0, (window.pageYOffset || document.documentElement.scrollTop) + r.top - 16);
        try { window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); } catch (e) { window.scrollTo(0, y); }
      }, 900);
      return;
    }
    loadPrinter();
    if (window.AudioContext || window.webkitAudioContext) { try { audio(); } catch (e) { /* ignore */ } }
    bars(d.id);
    var finish = function () {
      tk.classList.add("done");
      ding();
      $("tk-cap").textContent = "Your receipt is ready 🎉";
      confetti(tk);
      if (typeof d.onDone === "function") d.onDone();
    };
    /* After the receipt has printed, bring the next steps (WhatsApp group & classroom) into view.
       On phones the receipt fills the screen, so people would otherwise miss them. */
    var goNext = function () {
      var next = $("ty-next"); if (!next) return;
      var r = next.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.6) return;        /* the message is already on screen: don't move */
      var y = Math.max(0, (window.pageYOffset || document.documentElement.scrollTop) + r.top - 16);
      try { window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }
      catch (e) { window.scrollTo(0, y); }                 /* older phones */
    };
    if (reduce) { finish(); setTimeout(goNext, 1200); }
    else { setTimeout(printSound, 350); setTimeout(finish, 3000); setTimeout(goNext, 4600); }
    var btn = $("tk-dl");
    if (btn) btn.addEventListener("click", function () { download(d); });
  };
})();
