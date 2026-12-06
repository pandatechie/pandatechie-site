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
  var C = {m: [90,185,252], h: [255,122,89]}, LIGHT = false;
  function theme(){ LIGHT = document.documentElement.getAttribute('data-theme') === 'light';
    C = LIGHT ? {m: [26,115,184], h: [212,81,47]} : {m: [90,185,252], h: [255,122,89]}; if (reduce && cells) draw(); }
  document.addEventListener('themechange', theme); theme();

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

/* v2.6 — the portrait converts. Skin peels off in pixels and flies away on the
   wind, revealing the machine underneath. Holds, then the skin flies back. Loops. */
(function(){
  var por = document.querySelector('.hero .portrait');
  if (!por) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var img = por.querySelector('img');
  var mimg = new Image();
  var cv, ctx, off, mach, W, H, EXT, S, blocks = [], parts = [], eye = null;
  var dpr = Math.min(window.devicePixelRatio || 1, 2), running = true, visible = true, t0 = 0, last = 0;
  var A = 1400, B = 5200, C = 4200, D = 1500, T = A + B + C + D;
  var CY = [90,185,252], CO = [255,122,89];

  function ease(x){ return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function progress(t){
    var u = t % T;
    if (u < A) return {p: 0, ph: 'a'};
    if (u < A + B) return {p: ease((u - A) / B), ph: 'b'};
    if (u < A + B + C) return {p: 1, ph: 'c'};
    return {p: 1 - ease((u - A - B - C) / D), ph: 'd'};
  }
  function rgb(c, a){ return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }

  function layout(){
    W = por.clientWidth; H = Math.round(W * 1.25);
    if (!W) return false;
    EXT = Math.round(W * 0.9);
    cv.style.width = (W + EXT) + 'px'; cv.style.height = H + 'px'; cv.style.left = (-EXT) + 'px';
    cv.width = (W + EXT) * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    off = document.createElement('canvas'); off.width = W; off.height = H;
    var o = off.getContext('2d'); o.drawImage(img, 0, 0, W, H);
    mach = document.createElement('canvas'); mach.width = W; mach.height = H;
    var m = mach.getContext('2d'); m.drawImage(mimg, 0, 0, W, H);
    var hd = o.getImageData(0, 0, W, H).data, md = m.getImageData(0, 0, W, H).data;
    S = Math.max(6, Math.round(W / 56));
    blocks = [];
    var x0 = W, x1 = 0, ex = 0, ey = 0, ew = 0;
    for (var py = 0; py < H; py += 2) for (var px = 0; px < W * 0.6; px += 2) {
      var q = (py * W + px) * 4;
      if (md[q + 3] > 120) { if (px < x0) x0 = px; if (px > x1) x1 = px; }
      var bl = md[q + 2], gr = md[q + 1], rd = md[q];
      if (md[q + 3] > 200 && bl > 200 && bl - rd > 90) { var wgt = bl - rd; ex += px * wgt; ey += py * wgt; ew += wgt; }
    }
    if (ew) eye = {x: ex / ew, y: ey / ew};
    for (var y = 0; y < H; y += S) for (var x = 0; x < W * 0.6; x += S) {
      var cx = Math.min(W - 1, x + (S >> 1)), cy = Math.min(H - 1, y + (S >> 1)), i = (cy * W + cx) * 4;
      if (md[i + 3] < 110) continue;
      blocks.push({x: x, y: y, r: hd[i], g: hd[i + 1], b: hd[i + 2],
        o: ((x - x0) / Math.max(1, x1 - x0)) * 0.72 + Math.random() * 0.26,
        c: false, tc: -1e9, tr: -1e9, tint: Math.random(), drift: Math.random() - 0.5, ph: Math.random() * 6.283,
        fl: 1300 + Math.random() * 900});
    }
    return true;
  }

  function flight(b, f){
    var f2 = f * f;
    return {dx: -f2 * (EXT * 0.75 + b.x * 0.4) - f * S * 2.5,
            dy: Math.sin(f * 2.4 + b.y * 0.013) * S * 2 * f + b.drift * S * 6 * f};
  }
  function patch(b, x, y, sz, a){
    ctx.globalAlpha = a;
    if (b.tint < 0.22) { ctx.fillStyle = rgb(CO); ctx.fillRect(x, y, sz, sz * 0.86); }
    else if (b.tint < 0.32) { ctx.fillStyle = rgb(CY); ctx.fillRect(x, y, sz, sz * 0.86); }
    else ctx.drawImage(off, b.x, b.y, S, S, x, y, sz, sz * 0.86);
    ctx.globalAlpha = 1;
  }

  function draw(now, P, ph){
    ctx.clearRect(0, 0, W + EXT, H);
    ctx.drawImage(off, EXT, 0);
    var gap = 1;
    for (var k = 0; k < blocks.length; k++) {
      var b = blocks[k], conv = P >= b.o;
      if (conv && !b.c) { b.c = true; b.tc = now; }
      else if (!conv && b.c) { b.c = false; b.tr = now; }
      var hx = EXT + b.x;
      if (b.c) {
        ctx.drawImage(mach, b.x, b.y, S, S, hx, b.y, S, S);
      } else {
        var back = now - b.tr;
        if (back < 900) {
          // skin flying back in: home shows machine until it lands
          var f = 1 - back / 900;
          ctx.drawImage(mach, b.x, b.y, S, S, hx, b.y, S, S);
          var fl = flight(b, f);
          patch(b, hx + fl.dx, b.y + fl.dy, (S - gap) * (1 - 0.4 * f), 1 - f * 0.7);
        } else if (ph === 'b' && b.o - P < 0.07 && b.o - P > 0) {
          // transition front: glitching between skin and machine
          if (Math.sin(now * 0.02 + b.ph) > 0.2) ctx.drawImage(mach, b.x, b.y, S, S, hx, b.y, S, S);
          else { ctx.fillStyle = rgb([Math.round(b.r * 0.5 + CY[0] * 0.5), Math.round(b.g * 0.5 + CY[1] * 0.5), Math.round(b.b * 0.5 + CY[2] * 0.5)]); ctx.fillRect(hx, b.y, S - gap, S - gap); }
        }
      }
      var age = now - b.tc;
      if (b.c && age < b.fl) {
        var f = age / b.fl, fl = flight(b, f);
        patch(b, hx + fl.dx, b.y + fl.dy, (S - gap) * (1 - 0.45 * f), Math.pow(1 - f, 1.3));
      }
    }
    // a thin trail keeps blowing off the machine side while it holds
    if (ph === 'c' && Math.random() < 0.5 && blocks.length) {
      var src = blocks[(Math.random() * blocks.length) | 0];
      if (src.x < W * 0.33) parts.push({b: src, t: now, fl: 1400 + Math.random() * 800});
    }
    for (var n = parts.length - 1; n >= 0; n--) {
      var pt = parts[n], f = (now - pt.t) / pt.fl;
      if (f >= 1) { parts.splice(n, 1); continue; }
      var fl = flight(pt.b, f);
      ctx.globalAlpha = Math.pow(1 - f, 1.5) * 0.8;
      ctx.fillStyle = pt.b.tint < 0.4 ? rgb(CO) : pt.b.tint < 0.6 ? rgb(CY) : rgb([pt.b.r, pt.b.g, pt.b.b]);
      var sz = (S - 1) * (0.7 - 0.4 * f);
      ctx.fillRect(EXT + pt.b.x + fl.dx, pt.b.y + fl.dy, sz, sz * 0.86);
      ctx.globalAlpha = 1;
    }
    // the eye comes on once it is mostly machine
    if (eye && P > 0.55) {
      var k3 = Math.min(1, (P - 0.55) / 0.3) * (0.75 + 0.25 * Math.sin(now * 0.004));
      var gx = EXT + eye.x, gy = eye.y, rad = S * 3.2;
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
      g.addColorStop(0, rgb(CY, 0.55 * k3)); g.addColorStop(1, rgb(CY, 0));
      ctx.fillStyle = g; ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function frame(now){
    if (!running) return;
    requestAnimationFrame(frame);
    if (!visible || now - last < 30) return;
    last = now;
    var pr = progress(now - t0);
    draw(now, pr.p, pr.ph);
  }

  function start(){
    cv = document.createElement('canvas'); cv.className = 'pix'; cv.setAttribute('aria-hidden', 'true');
    ctx = cv.getContext('2d');
    por.appendChild(cv);
    if (!layout()) return;
    por.classList.add('live');
    var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(layout, 150); });
    if (reduce) { blocks.forEach(function(b){ b.c = true; b.tc = -1e9; }); draw(performance.now(), 1, 'c'); return; }
    document.addEventListener('visibilitychange', function(){ running = !document.hidden; if (running) requestAnimationFrame(frame); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ visible = es[0].isIntersecting; }).observe(por);
    t0 = performance.now();
    requestAnimationFrame(frame);
  }
  var pending = 2;
  function ready(){ if (--pending === 0) start(); }
  mimg.onload = ready;
  mimg.onerror = function(){ if (mimg.src.indexOf('.png') < 0) mimg.src = '/assets/raghav-machine.png'; };
  mimg.src = '/assets/raghav-machine.webp';
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready);
})();

/* theme switch: dark by default, remembered per browser */
(function(){
  var btn = document.querySelector('.theme-btn'), root = document.documentElement;
  if (!btn) return;
  function sync(){
    var light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    var meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = light ? '#f4f5f2' : '#0a0d14';
    var fr = document.querySelector('.utterances-frame');
    if (fr) fr.contentWindow.postMessage({type: 'set-theme', theme: light ? 'github-light' : 'github-dark'}, 'https://utteranc.es');
  }
  btn.addEventListener('click', function(){
    var light = root.getAttribute('data-theme') !== 'light';
    if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch(e) {}
    sync(); document.dispatchEvent(new Event('themechange'));
  });
  sync();
  // utterances loads late: set its theme once it is there
  var s = document.querySelector('.comments script');
  if (s && root.getAttribute('data-theme') === 'light') s.setAttribute('theme', 'github-light');
  window.addEventListener('message', function(e){ if (e.origin === 'https://utteranc.es') sync(); });
})();
