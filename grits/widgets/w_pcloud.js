/* pcloud: what the spillage predictor sees (a synthesised point cloud) and how it is built.
 * Oblique view of 3D dots: bowl = paraboloid z = −0.6(1 − r²) sampled on rings, food = a seeded heap on the
 * food surface, spoon = a dish plus a handle rising to the upper right. Raw camera cloud = the same points with
 * seeded noise, holes (front-left rim, part of the spoon) and a few stray outliers; CAD cloud = the clean points.
 * Drawn dot counts are far below 3,000; the 0.73 / 0.27 output is illustrative (示意). */
DD.register('pcloud', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var BOX = '#1c2330', S = 150, CX = 430, CY = 178, CE = Math.cos(21 * Math.PI / 180), SE = Math.sin(21 * Math.PI / 180);
  var DEPTH = 0.8, ZF = -0.3, RF = Math.sqrt(1 + ZF / DEPTH);

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c1, c2, t) { var a = hex(c1), b = hex(c2); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(DD.lerp(a[i], b[i], t)); }).join(',') + ')'; }
  function proj(p) { return [CX + S * p[0], CY - S * (p[2] * CE + p[1] * SE)]; }
  function box(parent, x, y, w, h, stroke, fill, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx == null ? 8 : rx, fill: fill, stroke: stroke, 'stroke-width': 1.6 }, parent); }

  /* ---------- 3D points ---------- */
  var r = rng(11), PI = Math.PI;
  function jit(a) { return (r() - 0.5) * 2 * a; }
  var BOWL = [], SPOON = [], FOODP = [], OUT = [];
  [0, 1, 2, 3, 4, 5, 6].forEach(function (lev) {   /* rings evenly spaced in height, so the side view reads as a bowl */
    var z = -DEPTH * lev / 6.4, rr = Math.sqrt(1 + z / DEPTH);
    var n = Math.max(1, Math.round(2 * PI * rr / 0.075)), j, ph, p, raw, vis;
    for (j = 0; j < n; j++) {
      ph = 2 * PI * j / n + (rr * 7) % 1;
      p = [rr * Math.cos(ph), rr * Math.sin(ph), z];
      var deg = ((ph * 180 / PI) % 360 + 360) % 360;
      vis = rr >= RF - 0.02 || p[1] < -0.25;                                   /* below the food only the near wall is seen */
      if (rr >= 0.85 && deg > 192 && deg < 256) vis = false;                    /* hole in the front-left rim */
      var warp = (rr >= 0.85 && (deg < 50 || deg > 310)) ? Math.pow(Math.cos(ph), 4) : 0;   /* right edge bends outward and sags */
      raw = [p[0] * (1 + 0.09 * warp) + jit(0.014), p[1] * (1 + 0.09 * warp) + jit(0.014), p[2] - 0.09 * warp + jit(0.014)];
      BOWL.push({ c: p, raw: raw, vis: vis, under: rr < RF - 0.02 && p[1] >= -0.25, back: p[1] > 0.05 });
    }
  });
  /* spoon: head centre, half axes, head plane (E1 along the handle, E2 tilted toward the camera), handle direction */
  var HC = [0.42, -0.15, 0.3], HA = 0.27, HB = 0.16, E1 = [0.98, -0.19, 0], E2 = [0.1, -0.6, 0.79], U = [0.76, -0.15, 0.63];
  [[1, 40], [0.55, 18], [0, 1]].forEach(function (q) {
    for (var j = 0; j < q[1]; j++) {
      var ph = 2 * PI * j / q[1], ca = q[0] * HA * Math.cos(ph), cb = q[0] * HB * Math.sin(ph);
      var p = [HC[0] + ca * E1[0] + cb * E2[0], HC[1] + ca * E1[1] + cb * E2[1], HC[2] + ca * E1[2] + cb * E2[2]];
      var deg = ph * 180 / PI;
      SPOON.push({ c: p, raw: [p[0] + 0.025 + jit(0.012), p[1] + jit(0.012), p[2] - 0.015 + jit(0.012)], vis: !(q[0] === 1 && deg > 125 && deg < 190) && !(q[0] === 0.55 && deg > 135 && deg < 180) });
    }
  });
  var HS = [HC[0] + HA * E1[0], HC[1] + HA * E1[1], HC[2]], NH = 18, HL = 0.85, j2;
  for (j2 = 0; j2 <= NH; j2++) {
    var tt = j2 / NH, hp = [HS[0] + U[0] * HL * tt, HS[1] + U[1] * HL * tt, HS[2] + U[2] * HL * tt];
    [[0, 0, 0], [0, 0, 0.03]].forEach(function (o, m) {
      if (m === 1 && j2 % 2) return;
      var p = [hp[0] + o[0], hp[1] + o[1], hp[2] + o[2]];
      SPOON.push({ c: p, raw: [p[0] + 0.025 + jit(0.012), p[1] + jit(0.012), p[2] - 0.015 + jit(0.012)], vis: tt < 0.36 || tt > 0.6 });
    });
  }
  for (var f = 0; f < 210; f++) {
    var fr = RF * 0.95 * Math.sqrt(r()), fph = 2 * PI * r();
    var fz = ZF + 0.22 * (1 - (fr / RF) * (fr / RF)) + jit(0.02);
    FOODP.push([fr * Math.cos(fph), fr * Math.sin(fph), fz]);
  }
  [[1.12, -0.05, -0.2], [1.17, 0.02, -0.3], [1.22, -0.1, -0.24], [1.15, 0.08, -0.4], [1.27, -0.02, -0.33], [1.2, -0.15, -0.38], [1.31, 0.05, -0.27],
   [-1.25, 0.3, 0.25], [-1.18, 0.36, 0.34], [-1.33, 0.25, 0.37]].forEach(function (p) { OUT.push(p); });

  /* ---------- the cloud (moves to the left in step 4) ---------- */
  var gCloud = s('g', {}, svg);
  var gGlow = s('g', {}, svg);
  function dot(parent, p, rad) { var q = proj(p); return s('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: rad }, parent); }
  BOWL.forEach(function (b) { b.el = dot(gCloud, b.raw, 2); });
  var foodEls = FOODP.map(function (p) { var e = dot(gCloud, p, 2.4); e.setAttribute('fill', C.blue); return e; });
  SPOON.forEach(function (b) { b.el = dot(gCloud, b.raw, 2); });
  var outEls = OUT.map(function (p) { var e = dot(gCloud, p, 2.2); e.setAttribute('fill', C.blue); return e; });
  void foodEls;

  /* t = 0: raw camera cloud (blue, holes, noise); t = 1: CAD points for spoon and bowl (soft white, complete) */
  function cad(t) {
    [BOWL, SPOON].forEach(function (L) {
      L.forEach(function (b) {
        var p = [DD.lerp(b.raw[0], b.c[0], t), DD.lerp(b.raw[1], b.c[1], t), DD.lerp(b.raw[2], b.c[2], t)], q = proj(p);
        b.el.setAttribute('cx', q[0].toFixed(1)); b.el.setAttribute('cy', q[1].toFixed(1));
        b.el.setAttribute('fill', mix(C.blue, C.soft, t));
        var o = b.vis ? 1 : t;
        if (b.under) o *= DD.lerp(1, 0.32, t);
        if (b.back) o *= 0.6;
        op(b.el, o.toFixed(2));
      });
    });
    outEls.forEach(function (e) { op(e, (1 - t).toFixed(2)); });
  }
  function pulse(L, k) { L.forEach(function (b) { b.el.setAttribute('r', (2 + 1.2 * k).toFixed(2)); }); }

  /* ---------- labels on the cloud ---------- */
  function leader(parent, x1, y1, p, col) { var q = proj(p); return DD.line(parent, x1, y1, q[0], q[1], col || C.mute, 1.3, '3 3'); }
  var gTag1 = s('g', {}, svg);
  box(gTag1, 14, 12, 196, 30, C.blue, 'rgba(88,196,221,0.12)', 7);
  tint(T(gTag1, 112, 32, '深度相機的原始點雲', 'lab', 'middle'), C.ink);
  var gTag2 = s('g', {}, svg);
  box(gTag2, 14, 12, 150, 30, C.line, BOX, 7);
  tint(T(gTag2, 89, 32, 'SAM2 分割之後', 'lab', 'middle'), C.ink);

  var HE = proj([HS[0] + U[0] * HL, HS[1] + U[1] * HL, HS[2] + U[2] * HL]);   /* handle end on screen */
  var gFlaw = s('g', {}, svg);
  leader(gFlaw, 236, 296, [Math.cos(224 * PI / 180) * 1.0, Math.sin(224 * PI / 180) * 1.0, 0]);
  T(gFlaw, 230, 312, '破洞', 'lab', 'end');
  leader(gFlaw, 676, 150, [HS[0] + U[0] * 0.5, HS[1] + U[1] * 0.5, HS[2] + U[2] * 0.5]);
  T(gFlaw, 682, 155, '破洞', 'lab', 'start');
  leader(gFlaw, 690, 262, [1.2, -0.05, -0.28]);
  T(gFlaw, 696, 276, '雜點', 'lab', 'start');
  leader(gFlaw, 214, 104, [-1.25, 0.3, 0.3]);
  T(gFlaw, 210, 100, '雜點', 'lab', 'end');

  /* object names (steps 1-3) and what each is made of (steps 2-3) */
  var gNames = s('g', {}, svg);
  T(gNames, 266, 192, '碗', 'hd', 'end');
  T(gNames, HE[0] + 14, HE[1] + 4, '湯匙', 'hd', 'start');
  var foodTip = [-0.3, 0.05, ZF + 0.16];
  leader(gNames, 386, 52, foodTip, C.mute);
  tint(T(gNames, 380, 56, '食物', 'hd', 'end'), C.blue);
  var gObj = s('g', {}, svg);
  T(gObj, 266, 212, 'CAD＋校正位置', 'sm', 'end');
  T(gObj, HE[0] + 14, HE[1] + 24, 'CAD＋正向運動學', 'sm', 'start');
  T(gObj, 380, 76, '相機量到的點', 'sm', 'end');
  var gN = [T(svg, 266, 232, '3,000 點', 'tk', 'end'), T(svg, HE[0] + 14, HE[1] + 44, '3,000 點', 'tk', 'start'), T(svg, 380, 96, '3,000 點', 'tk', 'end')];
  gN.forEach(function (e) { e.style.fill = C.ink; });
  var gBr = s('g', {}, svg);
  s('path', { d: 'M282,318 v10 H436 l9,9 l9,-9 H608 v-10', fill: 'none', stroke: C.soft, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, gBr);
  T(gBr, 445, 362, '合成點雲', 'hd', 'middle');
  T(gBr, 445, 384, '各 3,000 點', 'sm', 'middle');

  /* ---------- step 4-5: the predictor ---------- */
  var gNet = s('g', {}, svg), TEAL_F = 'rgba(92,208,179,0.10)';
  var gInCloud = s('g', {}, gNet);
  T(gInCloud, 115, 210, '合成點雲', 'lab', 'middle');
  DD.arrow(svg, gInCloud, 212, 127, 244, 127, C.blue, 2);
  var gInTraj = s('g', {}, gNet), TR = [];
  for (var ti = 0; ti < 10; ti++) TR.push([45 + ti * 15.5, 290 + 48 * Math.sin(PI * ti / 9)]);
  s('polyline', { points: TR.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '), fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, gInTraj);
  TR.forEach(function (q) { s('circle', { cx: q[0], cy: q[1], r: 3.2, fill: C.yellow }, gInTraj); });
  tint(T(gInTraj, 115, 370, '候選軌跡', 'lab', 'middle'), C.yellow);
  DD.arrow(svg, gInTraj, 196, 315, 244, 315, C.yellow, 2);

  var gPred = s('g', {}, gNet);
  s('rect', { x: 230, y: 44, width: 544, height: 352, rx: 14, fill: 'none', stroke: C.teal, 'stroke-width': 1.5, 'stroke-dasharray': '7 6' }, gPred);
  tint(T(gPred, 248, 70, '灑出預測器', 'hd', 'start'), C.teal);
  var gDP3 = s('g', {}, gPred);
  box(gDP3, 250, 86, 200, 84, C.teal, BOX, 10);
  T(gDP3, 350, 120, 'DP3 編碼器', 'hd', 'middle');
  T(gDP3, 350, 146, 'DP3 的輕量點雲編碼器', 'sm', 'middle');
  var gMLP1 = s('g', {}, gPred);
  box(gMLP1, 250, 290, 200, 50, C.teal, BOX, 10);
  T(gMLP1, 350, 321, 'MLP', 'hd', 'middle');
  var gCat = s('g', {}, gPred);
  DD.arrow(svg, gCat, 454, 128, 494, 178, C.blue, 2);
  DD.arrow(svg, gCat, 454, 315, 494, 274, C.yellow, 2);
  for (var ci = 0; ci < 10; ci++) s('rect', { x: 500, y: 162 + ci * 13, width: 26, height: 11, rx: 2, fill: ci < 6 ? C.blue : C.yellow, opacity: 0.85 }, gCat);
  T(gCat, 513, 150, '接起來', 'lab', 'middle');
  var gHead = s('g', {}, gPred);
  DD.arrow(svg, gHead, 530, 225, 566, 225, C.soft, 2);
  box(gHead, 570, 200, 64, 50, C.teal, BOX, 10);
  T(gHead, 602, 231, 'MLP', 'hd', 'middle');
  DD.arrow(svg, gHead, 638, 225, 662, 225, C.soft, 2);
  box(gHead, 666, 200, 92, 50, C.teal, BOX, 10);
  T(gHead, 712, 231, 'softmax', 'lab', 'middle');
  var gOut = s('g', {}, gNet), BASE = 290, BH = 140;
  DD.arrow(svg, gOut, 762, 225, 794, 225, C.teal, 2);
  DD.line(gOut, 796, BASE, 888, BASE, C.mute, 1.4);
  var barR = s('rect', { x: 801, y: BASE - 0.73 * BH, width: 32, height: 0.73 * BH, rx: 3, fill: C.red }, gOut);
  var barG = s('rect', { x: 849, y: BASE - 0.27 * BH, width: 32, height: 0.27 * BH, rx: 3, fill: C.green }, gOut);
  void barR; void barG;
  tint(T(gOut, 817, BASE - 0.73 * BH - 8, '0.73', 'tk', 'middle'), C.red);
  tint(T(gOut, 865, BASE - 0.27 * BH - 8, '0.27', 'tk', 'middle'), C.green);
  tint(T(gOut, 817, BASE + 22, '灑出', 'lab', 'middle'), C.red);
  tint(T(gOut, 865, BASE + 22, '沒灑', 'lab', 'middle'), C.green);
  T(gOut, 841, BASE + 46, '（示意）', 'sm', 'middle');

  /* step 5: the point-cloud input glows */
  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var flt = s('filter', { id: 'pcloud-glow', x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
  s('feGaussianBlur', { stdDeviation: 6 }, flt);
  s('rect', { x: 18, y: 58, width: 194, height: 132, rx: 12, fill: 'none', stroke: C.blue, 'stroke-width': 7, filter: 'url(#pcloud-glow)' }, gGlow);
  s('rect', { x: 18, y: 58, width: 194, height: 132, rx: 12, fill: 'none', stroke: C.blue, 'stroke-width': 2 }, gGlow);
  var tNote = tint(T(gGlow, 115, 240, '模擬訓練 → 真實使用', 'lab', 'middle'), C.blue);
  void tNote;

  /* cloud placement: 0 = big in the middle, 1 = small input at the left */
  function place(t) {
    var sc = DD.lerp(1, 0.5, t), tx = DD.lerp(0, 115 - 452 * 0.5, t), ty = DD.lerp(0, 124 - 197 * 0.5, t);
    gCloud.setAttribute('transform', 'translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
  }

  /* ---------- steps ---------- */
  function base(k) {
    place(k >= 3 ? 1 : 0);
    cad(k >= 1 ? 1 : 0);
    pulse(BOWL, 0); pulse(SPOON, 0);
    foodEls.forEach(function (e) { e.setAttribute('r', 2.4); });
    show(gTag1, k === 0); show(gTag2, k === 1 || k === 2);
    show(gFlaw, k === 0); op(gFlaw, 1);
    show(gNames, k <= 2); show(gObj, k === 1 || k === 2); op(gObj, 1);
    gN.forEach(function (e) { show(e, k === 2); op(e, 1); });
    show(gBr, k === 2); op(gBr, 1);
    show(gNet, k >= 3); [gInCloud, gInTraj, gDP3, gMLP1, gCat, gHead, gOut, gPred].forEach(function (g) { op(g, 1); });
    show(gGlow, k === 4); op(gGlow, 1);
  }
  st.stepper([
    { say: '直接從深度相機拿到的點雲，湯匙和碗常有破洞、邊緣也會歪。', enter: function () {
      base(0);
      st.anim(1200, function (t) { op(gFlaw, seg(t, 0.2, 1)); });
    } },
    { say: 'GRITS 先用 SAM2 把湯匙、碗、食物分開。食物保留相機量到的點，湯匙和碗換成 CAD 模型的點：湯匙的位置由正向運動學算出，碗放在校正好的固定位置。', enter: function () {
      base(1); cad(0); op(gObj, 0);
      st.anim(2600, function (t) { cad(seg(t, 0.15, 0.75)); op(gObj, seg(t, 0.55, 0.9)); });
    } },
    { say: '每個物體各取樣 3,000 個點，合成一張點雲。', enter: function () {
      base(2);
      var L = [BOWL, SPOON, foodEls];
      gN.forEach(function (e) { op(e, 0); }); op(gBr, 0);
      st.anim(2800, function (t) {
        L.forEach(function (g, m) {
          var a = seg(t, m * 0.22, m * 0.22 + 0.22), k = Math.sin(PI * a);
          if (m === 2) g.forEach(function (e) { e.setAttribute('r', (2.4 + 1.2 * k).toFixed(2)); }); else pulse(g, k);
          op(gN[m], seg(t, m * 0.22 + 0.08, m * 0.22 + 0.2));
        });
        op(gBr, seg(t, 0.72, 0.95));
      });
    } },
    { say: '預測器有兩個入口：點雲經過 DP3 編碼器，候選軌跡經過 MLP。兩個特徵接起來，再經過 MLP，最後用 softmax 輸出灑出與沒灑的機率。', enter: function () {
      base(3); place(0);
      var seq = [gInCloud, gDP3, gInTraj, gMLP1, gCat, gHead, gOut];
      seq.forEach(function (g) { op(g, 0); }); op(gPred, 0);
      st.anim(3600, function (t) {
        place(seg(t, 0, 0.2)); op(gPred, seg(t, 0.15, 0.25));
        seq.forEach(function (g, m) { op(g, seg(t, 0.2 + m * 0.11, 0.3 + m * 0.11)); });
      });
    } },
    { say: '點雲只描述形狀和位置，不靠顏色和材質。論文說這樣在模擬和真實之間差距比較小。', enter: function () {
      base(4); op(gGlow, 0);
      st.anim(1200, function (t) { op(gGlow, t); });
    } }
  ]);
});
