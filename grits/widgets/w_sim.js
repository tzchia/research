/* sim: the spillage predictor's training data is made in simulation (Isaac Lab).
 * Shared bowl scene (centre 450,170, r 230), food surface y_f 230, mean demo path d 170.
 * 14 seeded copies shifted by up to ±70 px in x (前後 ±7 cm) and ±50 px in y (上下 ±5 cm), 10 px = 1 cm.
 * Spill label from the toy rule: load = Σ max(0, y_i − y_f) ≥ 450 → 灑出. Seed 126 gives 7 / 7 and keeps
 * every copy inside the bowl wall. Counts of copies and spill/no-spill split are illustrative (示意). */
DD.register('sim', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var FOOD = '#d9a066', YF = 230, D = 170, NCOPY = 14, SEED = 126;
  var RED_F = 'rgba(252,98,85,0.14)', GRN_F = 'rgba(131,193,103,0.14)';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function run(dur, fn, done) {   /* linear-time tween, cancelled with the step */
    if (DD.reduce) { fn(1); if (done) done(); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) { stop(); if (done) done(); } });
  }

  /* ---------- geometry ---------- */
  var B = [], i, k;
  for (i = 0; i < 10; i++) B.push(Math.sin(Math.PI * i / 9));
  function pathPts(dx, dy) { var p = []; for (var j = 0; j < 10; j++) p.push([260 + 40 * j + dx, 150 + D * B[j] + dy]); return p; }
  function load(p) { var l = 0; p.forEach(function (q) { l += Math.max(0, q[1] - YF); }); return l; }
  function ptsStr(p) { return p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }
  var MEAN = pathPts(0, 0);
  var COPIES = [], r = rng(SEED);
  for (k = 0; k < NCOPY; k++) {
    var dx = (2 * r() - 1) * 70, dy = (2 * r() - 1) * 50, pp = pathPts(dx, dy);
    COPIES.push({ dx: dx, dy: dy, pts: pp, spill: load(pp) >= 450 });
  }

  /* particle shapes: 0 球 circle, 1 立方體 square, 2 圓錐 triangle, 3 圓柱 rectangle */
  function rot(cx, cy, pts, a) {
    var c = Math.cos(a), sn = Math.sin(a);
    return 'M' + pts.map(function (q) { return (cx + q[0] * c - q[1] * sn).toFixed(1) + ',' + (cy + q[0] * sn + q[1] * c).toFixed(1); }).join(' L') + ' Z';
  }
  function shapeD(kind, cx, cy, rr, a) {
    if (kind === 0) return 'M' + (cx - rr).toFixed(1) + ',' + cy.toFixed(1) + ' a' + rr + ',' + rr + ' 0 1,0 ' + (2 * rr) + ',0 a' + rr + ',' + rr + ' 0 1,0 ' + (-2 * rr) + ',0 Z';
    if (kind === 1) return rot(cx, cy, [[-rr, -rr], [rr, -rr], [rr, rr], [-rr, rr]], a);
    if (kind === 2) return rot(cx, cy, [[0, -rr * 1.1], [rr, rr * 0.75], [-rr, rr * 0.75]], a);
    return rot(cx, cy, [[-rr * 0.6, -rr * 1.15], [rr * 0.6, -rr * 1.15], [rr * 0.6, rr * 1.15], [-rr * 0.6, rr * 1.15]], a);
  }

  /* ---------- scene group (shrinks to the left in step 5) ---------- */
  var gScene = s('g', {}, svg);
  s('path', { d: 'M220,170 A230,230 0 0,0 680,170 Z', fill: '#0d1117' }, gScene);
  var gPart = s('g', {}, gScene);
  s('path', { d: 'M220,170 A230,230 0 0,0 680,170', fill: 'none', stroke: C.soft, 'stroke-width': 6, 'stroke-linecap': 'round' }, gScene);
  var tBowl = T(gScene, 248, 318, '碗', 'lab', 'end');
  var tFood = tint(T(gScene, 652, 352, '食物顆粒', 'lab', 'start'), FOOD);

  /* particles packed on a hex grid below y_f (seeded jitter ≤ 2 px), each with a seeded tilt */
  var PARTS = [], rp = rng(7), row = 0, y, x;
  for (y = 388; y >= YF + 7; y -= 13, row++) {
    for (x = 450 - 240 + (row % 2) * 7.5; x <= 690; x += 15) {
      var jx = x + (rp() - 0.5) * 4, jy = y + (rp() - 0.5) * 4, a = rp() * Math.PI;
      if (Math.sqrt((jx - 450) * (jx - 450) + (jy - 170) * (jy - 170)) > 216) continue;
      PARTS.push({ x: jx, y: jy, a: a, el: s('path', { fill: FOOD }, gPart) });
    }
  }
  /* per shape kind: [kind, size, top of the food (quantity)]; the cycle in step 4 ends on cubes at the full level */
  var PH = [[0, 7, YF], [1, 6, YF], [2, 8.5, 262], [3, 6, 246]];
  var curPh = -1;
  function particles(kind) {
    if (kind === curPh) return;
    curPh = kind;
    var p = PH[kind];
    PARTS.forEach(function (q) { q.el.setAttribute('d', shapeD(p[0], q.x, q.y, p[1], q.a)); show(q.el, q.y >= p[2] + 6); });
  }

  /* trajectories */
  var gCopies = s('g', {}, gScene), PL = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  COPIES.forEach(function (c) {
    c.g = s('g', {}, gCopies);
    c.line = DD.set(s('polyline', PL, c.g), { points: ptsStr(MEAN), 'stroke-width': 1.8 });
  });
  function placeCopy(c, t) { c.g.setAttribute('transform', 'translate(' + (c.dx * t).toFixed(1) + ',' + (c.dy * t).toFixed(1) + ')'); }
  function colourCopy(c, col, o) { c.line.setAttribute('stroke', col); op(c.g, o); }
  var gMean = s('g', {}, gScene);
  DD.set(s('polyline', PL, gMean), { points: ptsStr(MEAN), stroke: C.green, 'stroke-width': 3.5, 'stroke-dasharray': '9 6' });
  MEAN.forEach(function (q) { s('circle', { cx: q[0], cy: q[1], r: 4, fill: C.green }, gMean); });
  var gMeanLab = s('g', {}, gScene);
  DD.line(gMeanLab, 632, 150, 694, 150, C.green, 1.4, '3 4');
  tint(T(gMeanLab, 702, 155, '示範的平均軌跡', 'lab', 'start'), C.green);

  /* spoon glyph: bowl end sits on the waypoint, handle points up to the right (toward the arm) */
  var spoon = s('g', {}, gScene);
  DD.line(spoon, 8, -4, 40, -36, C.soft, 4);
  s('ellipse', { cx: 0, cy: 0, rx: 12, ry: 5.5, fill: C.soft, stroke: '#0d1117', 'stroke-width': 1.2 }, spoon);
  function spoonAt(p, t) {   /* t in 0..1 along polyline p */
    var u = DD.clamp(t, 0, 1) * (p.length - 1), j = Math.min(p.length - 2, Math.floor(u)), f = u - j;
    spoon.setAttribute('transform', 'translate(' + DD.lerp(p[j][0], p[j + 1][0], f).toFixed(1) + ',' + DD.lerp(p[j][1], p[j + 1][1], f).toFixed(1) + ')');
  }

  /* ---------- left column: where, and the shift ranges (10 px = 1 cm) ---------- */
  var gTag = s('g', {}, svg);
  s('rect', { x: 14, y: 12, width: 156, height: 30, rx: 7, fill: '#1c2330', stroke: C.line, 'stroke-width': 1.4 }, gTag);
  tint(T(gTag, 92, 32, '模擬：Isaac Lab', 'lab', 'middle'), C.ink);
  var gScale = s('g', {}, svg);
  T(gScale, 14, 70, '這張側視圖只畫得出前後與上下', 'sm');
  var ah1 = DD.arrow(svg, gScale, 92, 98, 26, 98, C.yellow, 2), ah2 = DD.arrow(svg, gScale, 92, 98, 158, 98, C.yellow, 2);
  tint(T(gScale, 92, 124, '前後 ±7 公分', 'lab', 'middle'), C.yellow);
  DD.arrow(svg, gScale, 34, 192, 34, 146, C.yellow, 2); DD.arrow(svg, gScale, 34, 192, 34, 238, C.yellow, 2);
  tint(T(gScale, 50, 197, '上下 ±5 公分', 'lab', 'start'), C.yellow);
  void ah1; void ah2;

  /* ---------- right column: copies label, then the counters ---------- */
  var gCopyLab = s('g', {}, svg);
  tint(T(gCopyLab, 702, 236, '隨機平移的軌跡', 'lab', 'start'), C.yellow);
  T(gCopyLab, 702, 258, '（示意：14 條）', 'sm', 'start');
  var gCount = s('g', {}, svg);
  var tCount = s('text', { x: 702, y: 236, 'class': 'lab' }, gCount);
  var tsR = s('tspan', {}, tCount), tsSep = s('tspan', {}, tCount), tsG = s('tspan', {}, tCount);
  tsR.style.fill = C.red; tsG.style.fill = C.green; tsSep.textContent = ' ／ ';
  T(gCount, 702, 258, '（示意）', 'sm', 'start');
  function counts(nR, nG) { tsR.textContent = '灑出 ' + nR; tsG.textContent = '沒灑 ' + nG; }

  /* ---------- step 4: shape icons (they move into the table header in step 5) ---------- */
  var SH = [{ n: '球', k: 0 }, { n: '立方體', k: 1 }, { n: '圓錐', k: 2 }, { n: '圓柱', k: 3 }];
  var PANEL_X = [586, 664, 742, 820], PANEL_Y = 40, GRID_X = [384, 482, 580, 678], GRID_Y = 190;
  SH.forEach(function (o) {
    o.g = s('g', {}, svg);
    o.hl = s('rect', { x: -34, y: -24, width: 68, height: 72, rx: 8, fill: 'rgba(217,160,102,0.12)', stroke: FOOD, 'stroke-width': 1.5 }, o.g);
    s('path', { d: shapeD(o.k, 0, 0, 11, 0), fill: FOOD }, o.g);
    T(o.g, 0, 39, o.n, 'lab', 'middle');
  });
  function iconsAt(xs, yy, xs1, yy1, t) {
    SH.forEach(function (o, j) {
      var xx = xs1 ? DD.lerp(xs[j], xs1[j], t) : xs[j], y2 = xs1 ? DD.lerp(yy, yy1, t) : yy;
      o.g.setAttribute('transform', 'translate(' + xx.toFixed(1) + ',' + y2.toFixed(1) + ')');
    });
  }
  function highlight(j) { SH.forEach(function (o, m) { show(o.hl, m === j); op(o.g, j < 0 || m === j ? 1 : 0.45); }); }
  var tRand = tint(T(svg, 888, 114, '隨機：大小、質量、摩擦力、數量', 'lab', 'end'), C.ink);

  /* ---------- step 5: the dataset totals (the paper gives only these totals, no per-shape split) ---------- */
  var gGrid = s('g', {}, svg);
  T(gGrid, 590, 40, '預測器的訓練資料：模擬 4,000 次', 'hd', 'middle');
  var gTally = s('g', {}, gGrid);
  var barR = s('rect', { x: 330, y: 76, width: 258, height: 44, rx: 6, fill: RED_F, stroke: C.red, 'stroke-width': 1.4 }, gTally);
  var barG = s('rect', { x: 592, y: 76, width: 258, height: 44, rx: 6, fill: GRN_F, stroke: C.green, 'stroke-width': 1.4 }, gTally);
  void barR; void barG;
  tint(T(gTally, 459, 104, '灑出 2,000', 'hd', 'middle'), C.red);
  tint(T(gTally, 721, 104, '沒灑 2,000', 'hd', 'middle'), C.green);
  var gShapeN = s('g', {}, gGrid);
  GRID_X.forEach(function (cx) { tint(T(gShapeN, cx, GRID_Y + 66, '1,000', 'num', 'middle'), C.ink); });
  var gGrand = s('g', {}, gGrid);
  s('rect', { x: 762, y: 168, width: 100, height: 104, rx: 10, fill: '#1c2330', stroke: C.soft, 'stroke-width': 1.5 }, gGrand);
  T(gGrand, 812, 200, '合計', 'lab', 'middle');
  T(gGrand, 812, 244, '4,000', 'big', 'middle');
  var gLink = s('g', {}, svg);
  DD.arrow(svg, gLink, 236, 228, 300, 228, C.mute, 2);
  T(gLink, 128, 330, '每次模擬＝一筆資料', 'sm', 'middle');

  function shrink(t) {   /* 0 = full bowl scene, 1 = small at the left */
    var sc = DD.lerp(1, 0.4, t), tx = DD.lerp(0, -54, t), ty = DD.lerp(0, 136, t);
    gScene.setAttribute('transform', 'translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
    op(gScene, DD.lerp(1, 0.75, t));
  }

  /* ---------- steps ---------- */
  function base(o) {
    shrink(0);
    particles(o.ph || 0); op(gPart, o.faint ? 0.45 : 1);
    show(gMean, !!o.mean); show(gMeanLab, !!o.mean);
    show(gCopies, !!o.copies); show(spoon, !!o.spoon);
    show(tBowl, true); show(tFood, true);
    show(gTag, !o.grid); show(gScale, !!o.scale);
    show(gCopyLab, !!o.copyLab); show(gCount, !!o.count);
    SH.forEach(function (c) { show(c.g, !!o.icons); });
    show(tRand, !!o.rand); show(gGrid, !!o.grid); show(gLink, !!o.grid);
    COPIES.forEach(function (c) { placeCopy(c, 1); colourCopy(c, C.yellow, 0.9); });
  }

  st.stepper([
    { say: '在真實世界故意把食物灑出來很麻煩，還要清理。所以灑出的資料全在模擬裡做（Isaac Lab）。', enter: function () {
      base({ mean: true, spoon: true });
      spoonAt(MEAN, 0);
      run(2600, function (t) { spoonAt(MEAN, DD.ease(t)); });
    } },
    { say: '從真實示範取一條平均軌跡，隨機平移：前後最多 ±7 公分，左右與上下最多 ±5 公分。', enter: function () {
      base({ mean: true, copies: true, scale: true, copyLab: true, faint: true });
      COPIES.forEach(function (c) { placeCopy(c, 0); op(c.g, 0); });
      run(3000, function (t) {   /* one by one: each copy leaves the mean path and slides to its shift */
        COPIES.forEach(function (c, j) {
          var u = seg(t, j * 0.06, j * 0.06 + 0.16);
          op(c.g, u > 0 ? 0.9 : 0); placeCopy(c, DD.ease(u));
        });
      });
    } },
    { say: '每條軌跡在模擬裡實際舀一次，有灑出的標成紅色，沒灑出的標成綠色。', enter: function () {
      base({ copies: true, scale: true, count: true, spoon: true, faint: true });
      counts(0, 0);
      var per = 1 / NCOPY;
      run(4200, function (t) {
        var nR = 0, nG = 0, cur = Math.min(NCOPY - 1, Math.floor(t / per));
        COPIES.forEach(function (c, j) {
          var done = t >= (j + 1) * per - 1e-9;
          if (done) { colourCopy(c, c.spill ? C.red : C.green, 0.95); if (c.spill) nR++; else nG++; }
          else colourCopy(c, C.yellow, j === cur ? 0.95 : 0.5);
        });
        counts(nR, nG);
        if (t >= 1) show(spoon, false); else spoonAt(COPIES[cur].pts, (t - cur * per) / per);
      });
    } },
    { say: '食物用四種基本形狀組成，顆粒大小、質量、摩擦力、數量都隨機改變。', enter: function () {
      base({ icons: true, rand: true });
      iconsAt(PANEL_X, PANEL_Y);
      var order = [0, 2, 3, 1];   /* 球 → 圓錐 → 圓柱 → 立方體 (ends on cubes) */
      function phase(t) { var j = Math.min(3, Math.floor(t * 4)); particles(order[j]); highlight(order[j]); }
      phase(0);
      run(2600, phase);
    } },
    { say: '總共 4,000 次：灑出與沒灑各 2,000 次，四種形狀各 1,000 次。這就是預測器的訓練資料。', enter: function () {
      base({ copies: true, icons: true, grid: true, faint: true });
      COPIES.forEach(function (c) { colourCopy(c, c.spill ? C.red : C.green, 0.95); });
      show(tBowl, false); show(tFood, false);
      highlight(-1); SH.forEach(function (o) { show(o.hl, false); });
      iconsAt(PANEL_X, PANEL_Y);
      op(gTally, 0); op(gShapeN, 0); op(gGrand, 0); op(gLink, 0);
      st.anim(2600, function (t) {
        var a = seg(t, 0, 0.3);
        shrink(a); op(gLink, seg(t, 0.2, 0.35));
        iconsAt(PANEL_X, PANEL_Y, GRID_X, GRID_Y, seg(t, 0.05, 0.35));
        op(gTally, seg(t, 0.35, 0.5)); op(gShapeN, seg(t, 0.55, 0.7)); op(gGrand, seg(t, 0.8, 0.95));
      });
    } }
  ]);
});
