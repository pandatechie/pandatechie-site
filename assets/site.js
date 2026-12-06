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
