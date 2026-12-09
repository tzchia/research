/* diff: diffusion policy = start from noise, denoise step by step (shared obstacle scene).
 * A trajectory is a polyline of 41 points. Pure noise Z = points on the straight S→G line + seeded, lightly
 * smoothed offsets with both ends pinned. Noise level σ: point = route + σ · (Z − route). Step counts are illustrative. */
DD.register('diff', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SX = 120, SY = 230, GX = 780, GY = 230, N = 40, K = 10;

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }

  function route(cx, cy) {
    var p = [], i, t, a, b, c;
    for (i = 0; i <= N; i++) { t = i / N; a = (1 - t) * (1 - t); b = 2 * t * (1 - t); c = t * t; p.push([a * SX + b * cx + c * GX, a * SY + b * cy + c * GY]); }
    return p;
  }
  function smooth(a) { var b = [], i; for (i = 0; i <= N; i++) b.push(0.25 * a[Math.max(i - 1, 0)] + 0.5 * a[i] + 0.25 * a[Math.min(i + 1, N)]); return b; }
  function unit(a) {
    var m = 0, v = 0, i;
    for (i = 0; i <= N; i++) m += a[i];
    m /= N + 1;
    for (i = 0; i <= N; i++) v += (a[i] - m) * (a[i] - m);
    v = Math.sqrt(v / (N + 1));
    return a.map(function (x) { return (x - m) / v; });
  }
  function squiggle(seed) {
    var r = rng(seed), ox = [], oy = [], p = [], i, t, w;
    for (i = 0; i <= N; i++) { ox.push(gauss(r)); oy.push(gauss(r)); }
    ox = unit(smooth(ox)); oy = unit(smooth(oy));
    for (i = 0; i <= N; i++) {
      t = i / N; w = (i === 0 || i === N) ? 0 : Math.pow(Math.sin(Math.PI * t), 0.4);
      p.push([SX + (GX - SX) * t + w * DD.clamp(12 * ox[i], -24, 24), SY + w * DD.clamp(42 * oy[i], -88, 88)]);
    }
    return p;
  }
  function blend(R, Z, sig) { return R.map(function (p, i) { return [p[0] + sig * (Z[i][0] - p[0]), p[1] + sig * (Z[i][1] - p[1])]; }); }
  function dOf(pts) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L'); }
  /* linear-time tween (st.anim is eased); cancelled with the step like any other */
  function run(dur, fn, done) {
    if (DD.reduce) { fn(1); if (done) done(); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) { stop(); if (done) done(); } });
  }

  /* ---------- scene ---------- */
  s('circle', { cx: 450, cy: 230, r: 70, fill: '#0d1117', stroke: C.line, 'stroke-width': 2 }, svg);
  var gFaint = s('g', {}, svg);
  var PATH = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  var pDemo = DD.set(s('path', PATH, svg), { stroke: C.green, 'stroke-width': 3 });
  var pTrail = [1 / 3, 2 / 3].map(function (sig) { var e = DD.set(s('path', PATH, svg), { stroke: C.orange, 'stroke-width': 2, 'stroke-opacity': 0.4 }); e.sig = sig; return e; });
  var pMain = DD.set(s('path', PATH, svg), { 'stroke-width': 3.5 });
  s('circle', { cx: SX, cy: SY, r: 7, fill: C.soft, stroke: C.bg, 'stroke-width': 2 }, svg);
  s('circle', { cx: GX, cy: GY, r: 7, fill: C.green, stroke: C.bg, 'stroke-width': 2 }, svg);
  T(svg, SX - 16, SY + 5, '起點', 'lab', 'end');
  T(svg, GX + 16, GY + 5, '目標', 'lab', 'start');
  var labOb = T(svg, 450, 235, '障礙物', 'lab', 'middle');
  DD.set(labOb, { stroke: '#0d1117', 'stroke-width': 5, 'stroke-linejoin': 'round' }); labOb.style.paintOrder = 'stroke';
  var labDemo = T(svg, 450, 118, '示範', 'lab', 'middle'); labDemo.style.fill = C.green;
  var labBot = T(svg, 450, 356, '', 'lab', 'middle');

  var R0 = route(450, 40), Z0 = squiggle(81);   /* seed picked so that no denoising step runs over the 障礙物 label */
  pDemo.setAttribute('d', dOf(R0));
  pTrail.forEach(function (e) { e.setAttribute('d', dOf(blend(R0, Z0, e.sig))); });
  function setMain(pts, col) { pMain.setAttribute('d', dOf(pts)); pMain.setAttribute('stroke', col); }

  var sl = null, btn = null, auto = false, cur = -1;
  function setup(o) {
    show(pDemo, !!o.demo); show(labDemo, !!o.demo);
    pTrail.forEach(function (e) { show(e, false); });
    labBot.textContent = o.lab || ''; labBot.style.fill = o.labCol || C.soft;
    while (gFaint.firstChild) gFaint.removeChild(gFaint.firstChild);
    if (sl) sl.el.parentNode.style.display = o.slider ? '' : 'none';
    if (btn) btn.style.display = o.button ? '' : 'none';
  }

  /* step 3: denoise step k of K */
  function renderK(kf) {
    setMain(blend(R0, Z0, 1 - kf / K), mix(C.orange, C.yellow, kf / K));
    labBot.textContent = '去雜訊第 ' + Math.round(kf) + ' / ' + K + ' 步（示意）';
  }
  function setSlider(k) { if (sl && sl.get() !== k) { auto = true; sl.set(k); auto = false; } }

  /* step 4: one sample = new noise → one of the two routes */
  var sample = null, nSample = 0;
  function goesUp(i) { if (i === 0) return false; var a = rng(4242)() < 0.5; if (i === 1) return a; if (i === 2) return !a; return rng(977 + i * 13)() < 0.5; }
  function faint(R) {
    s('path', { d: dOf(R), fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-opacity': 0.3, 'stroke-linecap': 'round' }, gFaint);
    if (gFaint.childNodes.length > 14) gFaint.removeChild(gFaint.firstChild);
  }
  function startSample(i) {
    var r = rng(7000 + i * 31), up = goesUp(i);
    var R = route(450 + (r() - 0.5) * 60, (up ? 35 : 425) + (r() - 0.5) * 40), Z = squiggle(9100 + i * 17);
    sample = R;
    setMain(Z, C.orange);
    run(1750, function (t) { var u = DD.ease(DD.clamp((t - 0.14) / 0.86, 0, 1)); setMain(blend(R, Z, 1 - u), mix(C.orange, C.yellow, u)); });
  }

  st.stepper([
    { say: '訓練：拿一條示範軌跡，一點一點加雜訊，教網路猜出加進去的雜訊。', enter: function () {
      cur = 0; setup({ demo: true, lab: '加了雜訊的版本', labCol: C.orange });
      st.anim(3000, function (t) {
        setMain(blend(R0, Z0, t), mix(C.green, C.orange, DD.clamp(t * 6, 0, 1)));
        pTrail.forEach(function (e) { show(e, t > e.sig + 0.02); });   /* the levels it passed stay as a faint trail */
      });
    } },
    { say: '執行：從一條全是雜訊的軌跡開始。', enter: function () {
      cur = 1; setup({ lab: '純雜訊', labCol: C.orange });
      setMain(Z0, C.orange);
    } },
    { say: '每一步去掉一點雜訊，重複多次，軌跡慢慢成形。', enter: function () {
      cur = 2; setup({ slider: true });
      setSlider(0); renderK(0);
      run(3000, function (t) {
        var p = t * K, k0 = Math.floor(p), kf = Math.min(K, k0 + DD.ease(Math.min(1, (p - k0) / 0.6)));
        renderK(kf); setSlider(Math.round(kf));
      });
    } },
    { say: '換一組雜訊再做一次，可能走出另一條路。所以同一個畫面，它能給出不同的合理答案。', enter: function () {
      cur = 3; setup({ button: true });
      faint(R0); nSample = 0; startSample(0);
    } }
  ]);
  sl = st.slider({ label: '去雜訊步數', min: 0, max: K, step: 1, value: 0, fmt: function (v) { return v + ' / ' + K; }, oninput: function (v) {
    if (auto || cur !== 2) return;
    st.stopAll(); renderK(v);
  } });
  btn = st.button('換一組雜訊', function () {
    if (cur !== 3) return;
    st.stopAll(); if (sample) faint(sample);
    nSample++; startSample(nSample);
  });
  sl.el.parentNode.style.display = 'none'; btn.style.display = 'none';
});
