/* post: why push during denoising, not after (shared bowl scene, full bowl y_f 200).
 * Toy model and seed copied from w_guide.js (SPECS §5): noise seed 155, d̂ = clamp(0.5 d_proj + 100, 40, 240),
 * 16 DDIM-like steps, guidance at j ≤ 6 in Algorithm 1 order (D(A_k) − ρ G ∇_{A_k} P(A0|k)), display gain G = 14000, ρ = 2.5.
 * Post-hoc (SPECS §6, reworked): from the finished unguided path, small gradient steps, up to 300 of them,
 *   y_i ← y_i − η ∂P/∂y_i,  ∂P/∂y_i = P(1−P)/130 · 1(y_i > y_f),  η = 2000 (≤ 3.85 px per iteration),  until P < 0.2.
 * It stops after 27 iterations at load 259, P 0.19 (安全舀到 by the toy measure). What differs is the shape:
 * 和示範形狀的差距 = RMS over the 10 waypoints of y − its projection on the demo family 150 + d b (d = Σ b (y − 150) / Σ b²):
 * post-hoc 10.5, GRITS 0.0 (the last step returns A0, and the toy gradient through A0|k is ∝ b, so the push stays in the family). All toy numbers 示意;
 * the bars in step 4 are the paper's real-robot numbers. Checked by shots/guide_math.js. */
DD.register('post', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FOOD = '#d9a066', CX = 450, CY = 170, RB = 230, TABLE = 405, YF = 200, NW = 10, SEED = 155, G = 14000, RHO = 2.5, ETA = 2000;
  var GREY = '#8b949e';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function halo(el) { DD.set(el, { stroke: '#0d1117', 'stroke-width': 5, 'stroke-linejoin': 'round' }); el.style.paintOrder = 'stroke'; return el; }
  function tint(el, col) { el.style.fill = col; return el; }
  function run(dur, fn, done) {
    if (DD.reduce) { fn(1); if (done) done(); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) { stop(); if (done) done(); } });
  }

  /* ---------- toy model (same as guide) ---------- */
  var B = [], XS = [], SB2 = 0, i;
  for (i = 0; i < NW; i++) { B.push(Math.sin(Math.PI * i / 9)); XS.push(260 + 40 * i); SB2 += B[i] * B[i]; }
  function noise() { var r = rng(SEED), y = [], k; for (k = 0; k < NW; k++) y.push(DD.clamp(285 + 85 * gauss(r), 120, 420)); return y; }
  function est(y) {
    var sum = 0, k; for (k = 0; k < NW; k++) sum += B[k] * (y[k] - 150);
    var d = 0.5 * (sum / SB2) + 100;
    return { d: DD.clamp(d, 40, 240), clamped: d < 40 || d > 240 };
  }
  function pathOf(d) { return B.map(function (b) { return 150 + d * b; }); }
  function loadOf(y) { var L = 0; y.forEach(function (v) { L += Math.max(0, v - YF); }); return L; }
  function pOf(L) { return 1 / (1 + Math.exp(-(L - 450) / 130)); }
  function verdict(L, p) { return p >= 0.5 ? ['會灑', C.red] : L < 80 ? ['舀空', GREY] : ['安全舀到', C.green]; }
  function push(y, rho) {
    var e = est(y), out = [], k;
    for (k = 0; k < NW; k++) out.push(0);
    if (e.clamped || rho === 0) return out;
    var y0 = pathOf(e.d), p = pOf(loadOf(y0)), sIn = 0;
    for (k = 0; k < NW; k++) if (y0[k] > YF) sIn += B[k];
    for (k = 0; k < NW; k++) out[k] = rho * G * p * (1 - p) / 130 * 0.5 * B[k] * sIn / SB2;
    return out;
  }
  function denoise(rho) {
    var y = noise(), j, k;
    for (j = 16; j >= 1; j--) {
      var g = (j <= 6 && rho > 0) ? push(y, rho) : null;
      var A0 = pathOf(est(y).d);
      for (k = 0; k < NW; k++) y[k] = A0[k] + ((j - 1) / j) * (y[k] - A0[k]);
      if (g) y = y.map(function (v, q) { return v - g[q]; });
    }
    return y;
  }
  /* post-hoc: iterations of the direct gradient on the finished path */
  /* post-hoc: small direct-gradient steps on the finished path; its[n] = path after n iterations */
  function postHoc(y0) {
    var y = y0.slice(), its = [y0.slice()], n, k;
    for (n = 0; n < 300; n++) {
      var p = pOf(loadOf(y)); if (p < 0.2) break;
      var step = ETA * p * (1 - p) / 130;
      y = y.map(function (v) { return v > YF ? v - step : v; });
      its.push(y.slice());
    }
    return { its: its, fin: y };
  }
  /* projection on the demo family (no clamp, no blend) and the RMS distance to it */
  function project(y) { var sum = 0, k; for (k = 0; k < NW; k++) sum += B[k] * (y[k] - 150); return pathOf(sum / SB2); }
  function shapeDist(y) { var pr = project(y), e = 0, k; for (k = 0; k < NW; k++) e += (y[k] - pr[k]) * (y[k] - pr[k]); return Math.sqrt(e / NW); }
  var UNG = denoise(0), GUI = denoise(RHO), POST = postHoc(UNG);
  var POSTCOL = mix(GREY, C.red, 0.5);

  /* ---------- scene ---------- */
  DD.line(svg, 40, TABLE, 870, TABLE, C.line, 2);
  var gScene = s('g', {}, svg);
  var bowlD = 'M' + (CX - RB) + ',' + CY + ' A' + RB + ' ' + RB + ' 0 0 0 ' + (CX + RB) + ',' + CY;
  s('path', { d: bowlD + ' Z', fill: '#0d1117' }, gScene);
  var gPart = s('g', {}, gScene);
  (function () {
    var r = rng(3), R = RB - 3 - 7, x, y;
    for (y = 379; y >= 207; y -= 15) for (x = CX - R + 9; x <= CX + R; x += 15) {
      var px = x + (r() - 0.5) * 4, py = y + (r() - 0.5) * 4;
      if ((px - CX) * (px - CX) + (py - CY) * (py - CY) <= R * R && py >= YF + 7) s('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 7, fill: FOOD, 'fill-opacity': 0.35 }, gPart);   /* per-circle, not group opacity (Chrome artefacts) */
    }
  })();
  s('path', { d: bowlD, fill: 'none', stroke: C.soft, 'stroke-width': 6, 'stroke-linecap': 'round' }, gScene);
  T(gScene, 248, 306, '碗', 'lab', 'end');
  var wx = Math.sqrt(RB * RB - (YF - CY) * (YF - CY)) - 4;
  DD.line(gScene, CX - wx, YF, CX + wx, YF, C.mute, 1.2, '4 5');
  T(gScene, 212, YF + 5, '食物表面', 'sm', 'end');

  function chain(col, w, r, dash) {
    var o = { g: s('g', {}, gScene), dots: [] }, k;
    var a = { fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    o.line = s('polyline', a, o.g);
    for (k = 0; k < NW; k++) o.dots.push(s('circle', { r: r, fill: col, stroke: '#0d1117', 'stroke-width': 1.5 }, o.g));
    o.set = function (y) {
      o.line.setAttribute('points', y.map(function (v, q) { return XS[q] + ',' + v.toFixed(1); }).join(' '));
      o.dots.forEach(function (d, q) { DD.set(d, { cx: XS[q], cy: y[q].toFixed(1) }); });
    };
    o.show = function (on) { show(o.g, on); };
    return o;
  }
  var cOrig = chain(GREY, 2.2, 3.5, '6 6'); cOrig.line.setAttribute('stroke-opacity', 0.75); cOrig.dots.forEach(function (d) { d.setAttribute('fill-opacity', 0.75); }); cOrig.set(UNG);
  var cGui = chain(C.yellow, 3.5, 5.5); cGui.set(GUI);
  var cPostD = chain(POSTCOL, 3, 5, '8 6'); cPostD.set(POST.fin);       /* step 3: the post-hoc result, dashed */
  var cProj = chain(C.green, 2.2, 3.5, '6 5');                          /* step 2 end: the closest demo-shaped path */
  var cMain = chain(C.yellow, 3.5, 5.5);

  var gArr = s('g', {}, gScene), arrows = [];
  for (i = 0; i < NW; i++) arrows.push(DD.arrow(svg, gArr, 0, 0, 0, 1, C.red, 2.5));
  arrows.forEach(function (a) { var m = svg.querySelector(a.getAttribute('marker-end').slice(4, -1)); DD.set(m, { markerUnits: 'userSpaceOnUse', markerWidth: 11, markerHeight: 11 }); });
  /* direction-only arrows (every point still in the food gets the same push) */
  function setArrows(y) {
    arrows.forEach(function (a, q) {
      if (!(y[q] > YF)) { show(a, false); return; }
      show(a, true);
      DD.set(a, { x1: XS[q], y1: (y[q] - 6).toFixed(1), x2: XS[q], y2: (y[q] - 30).toFixed(1) });
    });
  }

  var gSpoon = s('g', { transform: 'translate(620,150)' }, gScene);
  s('line', { x1: 27, y1: -13, x2: 66, y2: -66, stroke: C.soft, 'stroke-width': 7, 'stroke-linecap': 'round' }, gSpoon);
  s('path', { d: 'M-31,-14 A31 14 0 0 0 31,-14', fill: 'rgba(201,209,217,0.10)', stroke: C.soft, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gSpoon);

  /* labels on the picture */
  var labCount = T(svg, 24, 40, '', 'hd');
  var labDone = tint(T(gScene, 250, 146, '先產生完', 'lab', 'end'), C.yellow);
  var gKink = s('g', {}, gScene);           /* points at the bend where the shoulder stops at the surface and the middle drops */
  tint(T(gKink, 450, 122, '示範裡沒有這種形狀', 'lab', 'middle'), C.red);
  DD.arrow(svg, gKink, 408, 132, 345, 194, C.red, 1.8);
  DD.arrow(svg, gKink, 492, 132, 555, 194, C.red, 1.8);
  var labProj = tint(T(gScene, 250, 146, '最接近的示範形狀', 'lab', 'end'), C.green);
  var labPostN = tint(T(gScene, 450, 122, '事後修：DP (Post.)', 'lab', 'middle'), POSTCOL);
  var labGuiN = tint(halo(T(gScene, 450, 302, '途中推：GRITS', 'lab', 'middle')), C.yellow);

  /* step 4: a veil dims the toy picture (group opacity left compositing artefacts in Chrome) */
  var veil = s('rect', { x: 0, y: 60, width: 692, height: 350, fill: '#161b22', 'fill-opacity': 0.45 }, svg);

  /* right: toy read-out (steps 1–2) */
  var gRight = s('g', {}, svg);
  var labP = tint(T(gRight, 706, 236, '', 'lab'), C.teal);
  var labL = T(gRight, 706, 262, '', 'lab');
  var gChip = s('g', {}, gRight);
  var chipR = s('rect', { x: 706, y: 278, width: 96, height: 30, rx: 7, 'stroke-width': 1.6 }, gChip);
  var chipT = T(gChip, 754, 298, '', 'lab', 'middle');
  var gShape = s('g', {}, gRight);
  T(gShape, 706, 336, '和示範形狀的差距（示意）', 'sm');
  var shapeR = s('rect', { x: 706, y: 346, width: 72, height: 28, rx: 7, fill: C.soft, 'fill-opacity': 0.1, stroke: C.soft, 'stroke-width': 1.4 }, gShape);
  var shapeT = T(gShape, 742, 365, '', 'num', 'middle');
  function readout(y) {
    shapeT.textContent = shapeDist(y).toFixed(1);
    var L = loadOf(y), p = pOf(L), v = verdict(L, p);
    labP.textContent = 'P(灑出) = ' + p.toFixed(2) + '（示意）';
    labL.textContent = '舀到的量 = ' + Math.round(L) + '（示意）';
    DD.set(chipR, { fill: v[1], 'fill-opacity': 0.16, stroke: v[1] });
    chipT.textContent = v[0]; tint(chipT, v[1]);
  }
  /* right: both toy results (step 3) */
  var gBoth = s('g', {}, svg);
  T(gBoth, 706, 176, '和示範形狀的差距（示意）', 'sm');
  function both(y, name, col, yy) {
    tint(T(gBoth, 706, yy, name, 'lab'), col);
    s('rect', { x: 768, y: yy - 19, width: 72, height: 28, rx: 7, fill: col, 'fill-opacity': 0.12, stroke: col, 'stroke-width': 1.4 }, gBoth);
    tint(T(gBoth, 804, yy, shapeDist(y).toFixed(1), 'num', 'middle'), col);
    T(gBoth, 706, yy + 26, '舀到的量 ' + Math.round(loadOf(y)) + '（示意）', 'sm');
  }
  both(POST.fin, '事後修', POSTCOL, 212);
  both(GUI, '途中推', C.yellow, 280);

  /* right: the paper's real numbers (step 4) */
  var gBars = s('g', {}, svg), bars = [];
  T(gBars, 706, 84, '真實機器人，各 100 次', 'lab');
  function barGroup(name, col, vals, y0, note) {
    tint(T(gBars, 706, y0, name, 'lab'), col);
    [['灑出', C.red], ['舀空', GREY]].forEach(function (r, q) {
      var yy = y0 + 26 + q * (note ? 46 : 26);
      T(gBars, 706, yy, r[0], 'sm');
      var rect = s('rect', { x: 742, y: yy - 12, width: 0, height: 15, rx: 2, fill: r[1] }, gBars);
      var val = T(gBars, 748, yy, vals[q] + '%', 'lab');
      bars.push({ rect: rect, val: val, v: vals[q] });
    });
    if (note) T(gBars, 742, y0 + 47, note, 'sm');
  }
  barGroup('事後修：DP (Post.)', POSTCOL, [17, 40], 118, '圖 6 的值；論文正文寫 8%');
  barGroup('途中推：GRITS', C.yellow, [4, 14], 238);
  function growBars(t) { bars.forEach(function (b) { var w = b.v * 2.6 * t; b.rect.setAttribute('width', w.toFixed(1)); b.val.setAttribute('x', (748 + w).toFixed(1)); }); }

  /* ---------- views ---------- */
  function setup(o) {
    cOrig.show(!!o.orig); cGui.show(!!o.gui); cPostD.show(!!o.postD); cMain.show(!!o.main); cProj.show(!!o.proj);
    show(gArr, false); show(gSpoon, !!o.spoon); show(labCount, !!o.count); show(gShape, !!o.shape);
    show(labDone, !!o.done); show(gKink, !!o.kink); show(labProj, !!o.proj); show(labPostN, !!o.names); show(labGuiN, !!o.names);
    show(gRight, !!o.right); show(gBoth, !!o.both); show(gBars, !!o.bars);
    show(veil, !!o.dim);
  }

  st.stepper([
    { say: '另一種想法：先照常產生軌跡，最後再用預測器修。論文裡的 DP (Post.) 就是這樣。', enter: function () {
      setup({ main: true, spoon: true, done: true, right: true });
      tint(labDone, C.yellow);
      cMain.set(UNG); readout(UNG);
    } },
    { say: '事後修只看「會不會灑」。在這個示意模型裡，梯度只推還在食物裡的點，推到不灑為止，軌跡變成示範裡沒有的折線形狀。', enter: function () {
      setup({ main: true, orig: true, spoon: true, done: true, right: true, count: true, shape: true });
      tint(labDone, GREY);
      cMain.set(UNG); readout(UNG);
      labCount.textContent = '事後修正 第 0 次';
      /* one small gradient step every 110 ms; arrows mark the points that are still in the food */
      var n = POST.its.length - 1, PAUSE = 500, PER = 110, tot = PAUSE + n * PER;
      run(tot, function (t) {
        var ms = t * tot - PAUSE;
        if (ms < 0) return;
        var f = Math.min(n, ms / PER), q = Math.min(n - 1, Math.floor(f)), u = f - q;
        var y = POST.its[q].map(function (v, k) { return DD.lerp(v, POST.its[q + 1][k], u); });
        labCount.textContent = '事後修正 第 ' + Math.min(n, q + 1) + ' 次';
        cMain.set(y); readout(y); show(gArr, t < 1); setArrows(y);
      }, function () {
        setup({ main: true, proj: true, spoon: true, right: true, count: true, shape: true, kink: true });
        cProj.set(project(POST.fin)); cMain.set(POST.fin); readout(POST.fin);
        labCount.textContent = '事後修正 ' + n + ' 次後 P(灑出) < 0.2，停止';
      });
    } },
    { say: 'GRITS 在去雜訊途中推。在這個示意模型裡，推完之後下一步去雜訊又會把軌跡拉回示範裡常見的形狀，所以結果還是一個完整的舀，只是比較淺。', enter: function () {
      setup({ postD: true, gui: true, names: true, both: true });
    } },
    { say: '真實實驗只報告結果，沒有分析軌跡形狀：事後修的灑出率比原本的 DP 低，但舀空率高達 40%；GRITS 灑出 4%、舀空 14%。', enter: function () {
      setup({ postD: true, gui: true, names: true, bars: true, dim: true });
      growBars(0);
      st.anim(900, growBars);
    } }
  ]);
});
