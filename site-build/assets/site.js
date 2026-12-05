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
