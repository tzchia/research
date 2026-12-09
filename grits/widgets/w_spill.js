/* spill: why a plain diffusion policy spills (shared bowl scene, toy numbers marked 示意).
 * Particles: square grid, spacing 15, seeded jitter ≤ 2 px, inside the bowl and below the food surface y_f.
 * The grid phase and seed were picked so that the half bowl puts exactly 14 particles (the spoon capacity) on the spoon.
 * A particle is picked up when the spoon passes its x and its centre lies in [path − 26, path]. The first 14 ride
 * in the spoon; the rest pile on top and slide off over the right rim once the spoon has left the food, turning red. */
DD.register('spill', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FOOD = '#d9a066', CAP = 14, CX = 450, CY = 170, RB = 230, TABLE = 405;

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function halo(el) { DD.set(el, { stroke: '#0d1117', 'stroke-width': 5, 'stroke-linejoin': 'round' }); el.style.paintOrder = 'stroke'; return el; }
  function tint(el, col) { el.style.fill = col; return el; }
  /* linear-time tween (st.anim is eased); cancelled with the step like any other */
  function run(dur, fn) {
    if (DD.reduce) { fn(1); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) stop(); });
  }

  /* ---------- toy model ---------- */
  function wp(d) { var p = [], i; for (i = 0; i < 10; i++) p.push([260 + 40 * i, 150 + d * Math.sin(Math.PI * i / 9)]); return p; }
  var PATH = wp(200);
  function load(yf) { var L = 0; PATH.forEach(function (p) { L += Math.max(0, p[1] - yf); }); return L; }
  function pSpill(yf) { return 1 / (1 + Math.exp(-(load(yf) - 450) / 130)); }
  function pathY(x) { var i = DD.clamp(Math.floor((x - 260) / 40), 0, 8), t = (x - PATH[i][0]) / 40; return DD.lerp(PATH[i][1], PATH[i + 1][1], t); }
  /* arc length along the polyline */
  var SEG = [0], LEN, i;
  for (i = 1; i < 10; i++) SEG.push(SEG[i - 1] + Math.sqrt(Math.pow(PATH[i][0] - PATH[i - 1][0], 2) + Math.pow(PATH[i][1] - PATH[i - 1][1], 2)));
  LEN = SEG[9];
  function along(u) {
    var d = DD.clamp(u, 0, 1) * LEN, k = 0;
    while (k < 8 && SEG[k + 1] < d) k++;
    var t = (d - SEG[k]) / (SEG[k + 1] - SEG[k]);
    return [DD.lerp(PATH[k][0], PATH[k + 1][0], t), DD.lerp(PATH[k][1], PATH[k + 1][1], t)];
  }
  function uAtX(x) { var k = DD.clamp(Math.floor((x - 260) / 40), 0, 8), t = (x - PATH[k][0]) / 40; return (SEG[k] + t * (SEG[k + 1] - SEG[k])) / LEN; }

  /* particles (full bowl set; a lower surface just hides the top ones) */
  var P = [];
  (function () {
    var r = rng(3), R = RB - 3 - 7, x, y;
    for (y = 379; y >= 207; y -= 15) for (x = CX - R + 9; x <= CX + R; x += 15) {
      var px = x + (r() - 0.5) * 4, py = y + (r() - 0.5) * 4;
      if ((px - CX) * (px - CX) + (py - CY) * (py - CY) <= R * R && py >= 207) P.push({ x: px, y: py });
    }
  })();
  /* spoon slots, relative to the path point (= bottom of the spoon bowl) */
  var SLOT = [], OVER = [], LAND = [];
  [[5, -8], [4, -19], [3, -30], [2, -41]].forEach(function (row) { for (var c = 0; c < row[0]; c++) SLOT.push([(c - (row[0] - 1) / 2) * 12, row[1]]); });
  (function () { var r = rng(11), j; for (j = 0; j < 40; j++) OVER.push([(r() - 0.5) * 76, -52 - r() * 26]); })();
  (function () { var row = 0, c = 0, j; for (j = 0; j < 40; j++) { LAND.push([708 + c * 14 + (row % 2) * 7, TABLE - 8 - row * 12]); c++; if (c >= 11 - row) { c = 0; row++; } } })();

  /* everything about one scoop in a bowl filled to yf */
  var SP = 0.72;   /* the spoon travels during t ∈ [0, SP] */
  function scenario(yf) {
    var vis = [], band = [], k;
    P.forEach(function (p, j) {
      if (p.y < yf + 7) return;
      vis.push(j);
      var y = pathY(p.x);
      if (p.x >= 260 && p.x <= 620 && p.y <= y && p.y >= y - 26) band.push(j);
    });
    band.sort(function (a, b) { return P[a].x - P[b].x; });
    var role = {}, nOver = Math.max(0, band.length - CAP);
    /* the spoon is out of the food (and past x 540) from tExit on */
    var xExit = 540;
    while (xExit < 620 && pathY(xExit) > yf - 10) xExit += 2;
    var tExit = uAtX(xExit) * SP;
    for (k = 0; k < band.length; k++) {
      var j = band[k], o = { k: k, tp: uAtX(P[j].x) * SP };
      if (k >= CAP) o.tf = tExit + (nOver > 1 ? (k - CAP) / (nOver - 1) : 0) * (0.86 - tExit);
      role[j] = o;
    }
    return { yf: yf, vis: vis, role: role, nBand: band.length, nSpill: nOver };
  }

  /* ---------- scene ---------- */
  DD.line(svg, 40, TABLE, 870, TABLE, C.line, 2);
  var bowlD = 'M' + (CX - RB) + ',' + CY + ' A' + RB + ' ' + RB + ' 0 0 0 ' + (CX + RB) + ',' + CY;
  s('path', { d: bowlD + ' Z', fill: '#0d1117' }, svg);
  var gPart = s('g', {}, svg);
  P.forEach(function (p) { p.el = s('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 7, fill: FOOD }, gPart); });
  s('path', { d: bowlD, fill: 'none', stroke: C.soft, 'stroke-width': 6, 'stroke-linecap': 'round' }, svg);
  T(svg, 248, 306, '碗', 'lab', 'end');

  function poly(parent, pts, col, w, dash, op) {
    var g = s('g', { opacity: op == null ? 1 : op }, parent);
    var a = { points: pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    if (dash) a['stroke-dasharray'] = dash;
    g.line = s('polyline', a, g);
    g.dots = pts.map(function (p) { return s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 4, fill: col }, g); });
    return g;
  }
  var gSafe = poly(svg, wp(110), C.yellow, 3, '8 6', 0.85);
  var labSafe = halo(tint(T(svg, 450, 238, '更安全的舀法', 'lab', 'middle'), C.yellow));
  var gPath = poly(svg, PATH, C.green, 3, '9 7');
  var labPath = T(svg, 246, 156, '', 'lab', 'end');

  /* spoon: the path point is the bottom of the spoon bowl */
  var gSpoon = s('g', {}, svg);
  s('line', { x1: 27, y1: -13, x2: 66, y2: -66, stroke: C.soft, 'stroke-width': 7, 'stroke-linecap': 'round' }, gSpoon);
  s('path', { d: 'M-31,-14 A31 14 0 0 0 31,-14', fill: 'rgba(201,209,217,0.10)', stroke: C.soft, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gSpoon);
  function placeSpoon(p) { gSpoon.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')'); }

  /* labels */
  var labCap = T(svg, 212, 190, '湯匙最多裝 14 顆（示意）', 'sm', 'end');
  var labSpill = halo(tint(T(svg, 785, 350, '', 'lab', 'middle'), C.red));
  var labP = tint(T(svg, 785, 320, '', 'lab', 'middle'), C.teal);
  var gPred = s('g', {}, svg);
  s('rect', { x: 624, y: 12, width: 264, height: 40, rx: 8, fill: 'rgba(92,208,179,0.12)', stroke: C.teal, 'stroke-width': 1.6 }, gPred);
  var labPred = tint(T(gPred, 756, 37, '', 'lab', 'middle'), C.teal);
  DD.arrow(svg, gPred, 618, 40, 458, 330, C.red, 3);

  /* ---------- draw one scoop at time t ∈ [0, 1] (t = 1 is the final picture) ---------- */
  var scen = null;
  function render(sc, t) {
    var sp = along(t / SP);
    placeSpoon(sp);
    var visSet = {};
    sc.vis.forEach(function (j) { visSet[j] = 1; });
    P.forEach(function (p, j) {
      if (!visSet[j]) { show(p.el, false); return; }
      show(p.el, true);
      var o = sc.role[j], x = p.x, y = p.y, col = FOOD;
      if (o && t >= o.tp) {
        var e = DD.ease(DD.clamp((t - o.tp) / 0.04, 0, 1)), sl = o.k < CAP ? SLOT[o.k] : OVER[o.k - CAP];
        x = DD.lerp(p.x, sp[0] + sl[0], e); y = DD.lerp(p.y, sp[1] + sl[1], e);
        if (o.k >= CAP && t >= o.tf) {
          var tau = DD.clamp((t - o.tf) / 0.14, 0, 1), s0 = along(o.tf / SP), L = LAND[o.k - CAP];
          var x0 = s0[0] + sl[0], y0 = s0[1] + sl[1];
          x = DD.lerp(x0, L[0], tau); y = DD.lerp(y0, L[1], tau) - 180 * 4 * tau * (1 - tau);
          col = mix(FOOD, C.red, DD.clamp(tau * 1.6, 0, 1));
        }
      }
      DD.set(p.el, { cx: x.toFixed(1), cy: y.toFixed(1), fill: col });
    });
  }
  function spillText(sc) { return '灑出 ' + sc.nSpill + ' 顆（示意）'; }

  function setup(o) {
    gPath.line.setAttribute('stroke', o.col); gPath.dots.forEach(function (d) { d.setAttribute('fill', o.col); });
    if (o.dash) gPath.line.setAttribute('stroke-dasharray', '9 7'); else gPath.line.removeAttribute('stroke-dasharray');
    labPath.textContent = o.lab; tint(labPath, o.col);
    show(labCap, !!o.cap);
    show(labSpill, false); show(labP, !!o.p);
    show(gPred, !!o.pred); show(gSafe, !!o.pred); show(labSafe, !!o.pred);
    if (sl) sl.el.parentNode.style.display = o.slider ? '' : 'none';
  }

  var sl = null, cur = -1, level = 0;
  function drawLevel(v) {
    var yf = 290 - 10 * v;
    scen = scenario(yf); render(scen, 1);
    labSpill.textContent = spillText(scen); show(labSpill, true);
    labP.textContent = 'P(灑出) = ' + pSpill(yf).toFixed(2) + '（示意）';
  }
  st.stepper([
    { say: 'Diffusion policy 從示範學會一種舀法：從碗邊插進去、沿著食物裡面刮過、再往上抬。', enter: function () {
      cur = 0; setup({ col: C.green, dash: true, lab: '示範的舀法' });
      scen = scenario(290); render(scen, 0);
      run(3200, function (t) { render(scen, t); });
    } },
    { say: '假設示範都是普通份量。碗很滿時，模型照樣走那條路，插得太深，湯匙裝不下的食物就灑出來。', enter: function () {
      cur = 1; setup({ col: C.yellow, lab: '模型產生的軌跡', cap: true });
      scen = scenario(200); render(scen, 0);
      labSpill.textContent = spillText(scen);
      run(4200, function (t) { render(scen, t); show(labSpill, t > 0.8); });
    } },
    { say: '問題不在模型不會舀，而在它沒看過這種狀態，也不知道「灑出」這件事。GRITS 的做法是另外訓練一個會預測灑出的模型，在產生軌跡時把它往安全的方向推。', enter: function () {
      cur = 2; setup({ col: C.yellow, lab: '模型產生的軌跡', cap: true, pred: true });
      scen = scenario(200); render(scen, 1);
      labSpill.textContent = spillText(scen); show(labSpill, true);
      labPred.textContent = '灑出預測器：P(灑出) = ' + pSpill(200).toFixed(2) + '（示意）';
      st.anim(700, function (t) { gPred.setAttribute('opacity', t); gSafe.setAttribute('opacity', 0.85 * t); labSafe.setAttribute('opacity', t); });
    } },
    { say: '拖動份量，看同一條軌跡在不同份量下的結果。', enter: function () {
      cur = 3; setup({ col: C.yellow, lab: '模型產生的軌跡', cap: true, p: true, slider: true });
      drawLevel(level);
    } }
  ]);
  sl = st.slider({ label: '份量', min: 0, max: 9, step: 1, value: level,
    fmt: function (v) { return v === 0 ? '半碗' : v === 9 ? '滿碗' : '半碗→滿碗 ' + v + '/9'; },
    oninput: function (v) { level = v; if (cur === 3) drawLevel(v); } });
  sl.fire();
  sl.el.parentNode.style.display = 'none';
});
