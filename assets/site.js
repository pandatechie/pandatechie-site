/* pandatechie v2 — menu, rolling figures, struck-out workflow. No scroll reveals. */
(function(){
  document.documentElement.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // mobile menu
  var btn = document.querySelector('.menu-btn'), links = document.querySelector('.nav-links');
  if (btn && links) {
    btn.addEventListener('click', function(){
      var open = links.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
  }

  // rolling figures: strips rest on the real number, then roll once on view
  var figs = document.querySelectorAll('.fig[data-val]');
  figs.forEach(function(f){
    var val = f.getAttribute('data-val'), digits = [];
    f.textContent = '';
    f.setAttribute('aria-label', val);
    for (var i = 0; i < val.length; i++) {
      var c = val[i];
      if (/\d/.test(c)) {
        var d = +c, dg = document.createElement('span'), st = document.createElement('span');
        dg.className = 'dg'; dg.setAttribute('aria-hidden', 'true'); st.className = 'strip';
        for (var k = 0; k < 20; k++) { var n = document.createElement('i'); n.textContent = k % 10; st.appendChild(n); }
        st.style.transform = 'translateY(' + (-(d + 10)) + 'em)';
        dg.appendChild(st); f.appendChild(dg);
        digits.push({st: st, d: d, idx: digits.length});
      } else {
        var ch = document.createElement('span'); ch.className = 'ch'; ch.textContent = c; ch.setAttribute('aria-hidden', 'true'); f.appendChild(ch);
      }
    }
    f._digits = digits;
  });
  function roll(f){
    var ds = f._digits, last = ds.length - 1;
    ds.forEach(function(o){
      o.st.style.transition = 'none';
      o.st.style.transform = 'translateY(' + (-o.d) + 'em)';
      void o.st.offsetHeight;
      var dur = 0.9 + (o.idx / Math.max(last, 1)) * 0.9; // right-most turns longest
      o.st.style.transition = 'transform ' + dur + 's cubic-bezier(.2,.7,.2,1)';
      o.st.style.transform = 'translateY(' + (-(o.d + 10)) + 'em)';
    });
  }

  // struck-out workflow
  var flow = document.querySelector('.flow');
  if (flow) {
    flow.querySelectorAll('.before li').forEach(function(li, i){ li.querySelector('.t').style.setProperty('--d', (0.3 + i * 0.55) + 's'); });
    flow.querySelectorAll('.after li').forEach(function(li, i){ li.style.setProperty('--d2', (0.55 + i * 0.55) + 's'); });
  }

  if (reduce || !('IntersectionObserver' in window)) {
    if (flow) flow.classList.add('run');
    return;
  }
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){
      if (!e.isIntersecting) return;
      var t = e.target;
      if (t.classList.contains('flow')) t.classList.add('run');
      if (t.classList.contains('ledger')) t.querySelectorAll('.fig[data-val]').forEach(roll);
      io.unobserve(t);
    });
  }, {threshold: 0.35});
  if (flow) io.observe(flow);
  var ledger = document.querySelector('.ledger');
  if (ledger) io.observe(ledger);
})();

/* v2.1 — background field: a grid of machines with humans creeping back in.
   The cursor automates them. Quiet by default, alive when you touch it. */
(function(){
  var cv = document.getElementById('field');
  if (!cv) return;
  if (!document.querySelector('.hero, .page-head, .nf')) { cv.remove(); return; }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  var GAP = 28, cols, rows, cells, W, H;
  var mx = -9999, my = -9999, last = 0, t = 0, count = 0, running = true;
  var tally = document.querySelector('.tally');
  var C = {m: [90,185,252], h: [255,122,89]};

  function size(){
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / GAP) + 1; rows = Math.ceil(H / GAP) + 1;
    cells = new Array(cols * rows);
    for (var i = 0; i < cells.length; i++) cells[i] = {h: Math.random() < 0.025 ? 1 : 0, f: 0};
    if (reduce) draw();
  }
  function rgba(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function draw(){
    ctx.clearRect(0, 0, W, H);
    var off = GAP / 2;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var cell = cells[r * cols + c], x = c * GAP + off - GAP / 2 + 14, y = r * GAP + 14;
      var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy);
      var near = d < 180 ? 1 - d / 180 : 0;
      if (cell.h) {
        if (d < 72 && !reduce) { cell.h = 0; cell.f = 1; bump(); }
        else {
          ctx.fillStyle = rgba(C.h, 0.85);
          ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 6.283); ctx.fill();
          continue;
        }
      }
      var wave = reduce ? 0 : Math.sin(t * 0.0012 + c * 0.35 + r * 0.22) * 0.04;
      var a = 0.3 + wave + near * 0.5, rad = 1.3 + near * 0.8;
      ctx.fillStyle = rgba(C.m, a);
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
      if (cell.f > 0) {
        ctx.strokeStyle = rgba(C.m, cell.f * 0.8);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, 2 + (1 - cell.f) * 8, 0, 6.283); ctx.stroke();
        cell.f = Math.max(0, cell.f - 0.035);
      }
    }
  }
  function bump(){
    count++;
    if (!tally) return;
    tally.innerHTML = '<b>' + count + '</b> human' + (count === 1 ? '' : 's') + ' automated this visit';
    tally.hidden = false;
  }
  function spawn(){
    var humans = 0;
    for (var i = 0; i < cells.length; i++) humans += cells[i].h;
    if (humans < cells.length * 0.04) {
      var k = (Math.random() * cells.length) | 0;
      if (!cells[k].h) cells[k].h = 1;
    }
  }
  function loop(now){
    if (!running) return;
    requestAnimationFrame(loop);
    if (now - last < 33) return;   // ~30fps is plenty for dots
    t = now; last = now;
    if (Math.random() < 0.12) spawn();
    draw();
  }

  window.addEventListener('resize', size);
  window.addEventListener('pointermove', function(e){ mx = e.clientX; my = e.clientY; }, {passive: true});
  window.addEventListener('pointerdown', function(e){ mx = e.clientX; my = e.clientY; }, {passive: true});
  document.addEventListener('pointerleave', function(){ mx = my = -9999; });
  document.addEventListener('visibilitychange', function(){
    running = !document.hidden && !reduce;
    if (running) requestAnimationFrame(loop);
  });
  size();
  if (!reduce) requestAnimationFrame(loop);
})();

/* answers: posted in place, delivered to Raghav's inbox via FormSubmit */
(function(){
  var ENDPOINT = 'https://formsubmit.co/ajax/dudejaraghav@gmail.com';
  document.querySelectorAll('.open-reply').forEach(function(b){
    b.addEventListener('click', function(){
      var q = b.closest('.q'); q.classList.add('open');
      var ta = q.querySelector('textarea'); if (ta) ta.focus();
    });
  });
  document.querySelectorAll('.reply-form').forEach(function(f){
    f.addEventListener('submit', function(e){
      e.preventDefault();
      if (f.querySelector('.hp').value) return;
      var answer = f.answer.value.trim(); if (!answer) return;
      var st = f.querySelector('.status'), btn = f.querySelector('button[type=submit]');
      var q = f.getAttribute('data-question');
      btn.disabled = true; st.className = 'status tag'; st.textContent = 'Sending…';
      fetch(ENDPOINT, {method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify({_subject: 'pandatechie: ' + q.slice(0, 80), _template: 'table', _captcha: 'false',
          question: q, answer: answer, email: f.email.value.trim() || '(not given)', page: location.href})})
      .then(function(r){ return r.json().then(function(d){ var m = String(d.message || ''); if (String(d.success) === 'true' || /activat/i.test(m)) return; console.warn('form:', r.status, m); throw 0; }); })
      .then(function(){
        st.className = 'status tag ok'; st.textContent = 'Received. A human will read it, eventually.';
        f.answer.value = ''; f.email.value = ''; f.classList.add('sent');
      })
      .catch(function(){
        st.className = 'status tag err';
        st.innerHTML = 'Didn\'t go through. <a href="mailto:dudejaraghav@gmail.com?subject=' + encodeURIComponent('Re: ' + q) + '&body=' + encodeURIComponent(answer) + '">Email it instead</a>';
      })
      .finally(function(){ btn.disabled = false; });
    });
  });
})();

/* v2.5 — the portrait dissolves. Left of the line, pixels fly off like the old
   Windows flag; on the line, the face keeps flickering between skin and machine. */
(function(){
  var por = document.querySelector('.hero .portrait');
  if (!por || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var img = por.querySelector('img');
  var cv, ctx, off, W, H, EXT, S, blocks = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
  var running = true, visible = true, t0 = performance.now(), last = 0;
  var L = 0.385, R = 0.43;              // dissolve line and machine band, as a share of photo width
  var CY = [90,185,252], CO = [255,122,89];

  function mix(a, b, k){ return Math.round(a + (b - a) * k); }

  function layout(){
    W = por.clientWidth; H = Math.round(W * 1.25);
    if (!W) return false;
    EXT = Math.round(W * 0.95);
    cv.style.width = (W + EXT) + 'px'; cv.style.height = H + 'px'; cv.style.left = (-EXT) + 'px';
    cv.width = (W + EXT) * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    off = document.createElement('canvas'); off.width = W; off.height = H;
    var o = off.getContext('2d'); o.drawImage(img, 0, 0, W, H);
    var d = o.getImageData(0, 0, W, H).data;
    S = Math.max(6, Math.round(W / 60));
    blocks = [];
    var xmax = W * (R + 0.04);
    for (var y = 0; y < H * 0.86; y += S) for (var x = 0; x < xmax; x += S) {
      var r = 0, g = 0, b = 0, a = 0, n = 0;
      for (var sy = 1; sy < S; sy += Math.ceil(S / 3)) for (var sx = 1; sx < S; sx += Math.ceil(S / 3)) {
        var px = Math.min(W - 1, x + sx), py = Math.min(H - 1, y + sy), i = (py * W + px) * 4;
        r += d[i]; g += d[i + 1]; b += d[i + 2]; a += d[i + 3]; n++;
      }
      a /= n; if (a < 90) continue;
      blocks.push({x: x, y: y, r: r / n | 0, g: g / n | 0, b: b / n | 0,
        ph: Math.random(), sp: 0.6 + Math.random() * 1.4, dur: 2.6 + Math.random() * 3.4,
        drift: Math.random() - 0.5, tint: Math.random()});
    }
    return true;
  }

  function edge(y, t){ return Math.sin(y * 0.016 + t * 0.0007) * W * 0.014 + Math.sin(y * 0.047 - t * 0.0011) * W * 0.006; }

  function frame(now){
    if (!running) return;
    requestAnimationFrame(frame);
    if (!visible || now - last < 30) return;
    last = now;
    var t = now - t0;
    ctx.clearRect(0, 0, W + EXT, H);

    // intact photo, right of the wavy machine band
    ctx.save(); ctx.beginPath(); ctx.moveTo(EXT + W, 0); ctx.lineTo(EXT + W, H);
    for (var y = H; y >= 0; y -= 8) ctx.lineTo(EXT + W * R + edge(y, t), y);
    ctx.closePath(); ctx.clip(); ctx.drawImage(off, EXT, 0); ctx.restore();

    var band = W * (R - L), gap = S > 7 ? 1.5 : 1;
    for (var k = 0; k < blocks.length; k++) {
      var b = blocks[k], e = edge(b.y, t), lx = W * L + e, rx = W * R + e;
      if (b.x >= rx) continue;
      var x = EXT + b.x, s = S - gap;
      if (b.x >= lx) {
        // machine band: pixelated skin that keeps flipping to machine
        var p = 1 - (b.x - lx) / band;
        var m = Math.sin(t * 0.0035 * b.sp + b.ph * 6.283) * 0.5 + 0.5;
        if (m < 0.15 + p * 0.5) {
          var k2 = b.tint > 0.85 ? 0.95 : 0.65;
          ctx.fillStyle = 'rgb(' + mix(b.r, CY[0], k2) + ',' + mix(b.g, CY[1], k2) + ',' + mix(b.b, CY[2], k2) + ')';
        } else ctx.fillStyle = 'rgb(' + b.r + ',' + b.g + ',' + b.b + ')';
        ctx.fillRect(x, b.y, s, s);
        continue;
      }
      // dissolve: sit a moment, then fly left on a wavy wind
      var depth = Math.min(1, (lx - b.x) / (W * L));
      var u = ((t / 1000) / b.dur + b.ph) % 1, home = 0.42 * (1 - depth);
      if (u < home) {
        ctx.fillStyle = 'rgb(' + mix(b.r, CY[0], 0.22) + ',' + mix(b.g, CY[1], 0.22) + ',' + mix(b.b, CY[2], 0.22) + ')';
        ctx.fillRect(x, b.y, s, s);
        continue;
      }
      var f = (u - home) / (1 - home), f2 = f * f;
      var dx = -f2 * (EXT * 0.62 + b.x * 0.5) - f * S * 3;
      var dy = Math.sin(f * 2.6 + b.y * 0.012 + t * 0.0009) * S * 2.2 * f + b.drift * S * 5 * f;
      var sz = s * (1 - 0.45 * f), a = Math.pow(1 - f, 1.4);
      var col = b.tint < 0.3 ? CO : b.tint < 0.5 ? CY : null, ck = Math.min(1, f * 1.6);
      var rr = col ? mix(b.r, col[0], ck) : b.r, gg = col ? mix(b.g, col[1], ck) : b.g, bb = col ? mix(b.b, col[2], ck) : b.b;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
      ctx.fillRect(x + dx, b.y + dy, sz, sz * 0.86);
      ctx.globalAlpha = 1;
    }
  }

  function start(){
    cv = document.createElement('canvas'); cv.className = 'pix'; cv.setAttribute('aria-hidden', 'true');
    ctx = cv.getContext('2d');
    por.appendChild(cv);
    if (!layout()) return;
    por.classList.add('live');
    var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(layout, 150); });
    document.addEventListener('visibilitychange', function(){ running = !document.hidden; if (running) requestAnimationFrame(frame); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }).observe(por);
    requestAnimationFrame(frame);
  }
  if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);
})();
