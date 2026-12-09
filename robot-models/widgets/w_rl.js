/* rl: what reinforcement learning adds, a scorer. Shared obstacle scene (start, goal, round obstacle).
 * All paths are quadratic Béziers from start to goal; a path is described by its control point (cx, cy),
 * or by h = how far its middle rises above the straight line (h > 0 goes over the obstacle, h < 0 under).
 * Step 3: the score shown next to a path is a function of that path's clearance from the obstacle, and the
 * highlighted path is the one whose displayed score is the highest (sets with a tie at the top are rejected). */
DD.register('rl', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SX = 120, SY = 230, GX = 780, GY = 230, OX = 450, OY = 230, OR = 70, BG = '#161b22';
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------- geometry ---------- */
  function qpt(cx, h, t) {
    var u = 1 - t, cy = SY - 2 * h;
    return [u * u * SX + 2 * u * t * cx + t * t * GX, u * u * SY + 2 * u * t * cy + t * t * GY];
  }
  function qd(cx, h) { return 'M' + SX + ',' + SY + ' Q' + cx.toFixed(1) + ',' + (SY - 2 * h).toFixed(1) + ' ' + GX + ',' + GY; }
  function dObs(p) { return Math.sqrt((p[0] - OX) * (p[0] - OX) + (p[1] - OY) * (p[1] - OY)); }
  function clearance(cx, h) { var m = 1e9, i; for (i = 0; i <= 200; i++) m = Math.min(m, dObs(qpt(cx, h, i / 200))); return m - OR; }
  function polyD(pts) { var d = '', i; for (i = 0; i < pts.length; i++) d += (i ? ' L' : 'M') + pts[i][0].toFixed(1) + ',' + pts[i][1].toFixed(1); return d; }
  /* a path element that can be drawn progressively with reveal(el, t) */
  function pathEl(parent, d, col, w) {
    return s('path', { d: d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 0 }, parent);
  }
  function reveal(el, t) { el.setAttribute('stroke-dashoffset', (1 - t).toFixed(3)); show(el, t > 0.002); }
  function mark(parent, x, y, ok, r) {
    var g = s('g', { transform: 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')' }, parent), col = ok ? C.teal : C.red, k = (r || 10) / 10;
    s('circle', { r: 10 * k, fill: BG, stroke: col, 'stroke-width': 1.6 }, g);
    if (ok) s('path', { d: 'M' + (-4.6 * k) + ',' + (0.4 * k) + ' L' + (-1.4 * k) + ',' + (3.8 * k) + ' L' + (4.8 * k) + ',' + (-3.6 * k), fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    else { DD.line(g, -3.8 * k, -3.8 * k, 3.8 * k, 3.8 * k, col, 2.2); DD.line(g, -3.8 * k, 3.8 * k, 3.8 * k, -3.8 * k, col, 2.2); }
    return g;
  }
  function swatch(parent, x, y, col, label, w) {
    DD.line(parent, x, y - 5, x + 24, y - 5, col, w || 3);
    return tint(T(parent, x + 32, y, label, 'lab'), col);
  }

  /* ---------- the shared scene ---------- */
  s('circle', { cx: OX, cy: OY, r: OR, fill: '#0d1117', stroke: C.line, 'stroke-width': 2 }, svg);
  T(svg, OX, OY + 5, '障礙物', 'lab', 'middle');
  var gLayer = s('g', {}, svg);                        /* every path goes here, under the start and goal dots */
  s('circle', { cx: SX, cy: SY, r: 7, fill: C.soft }, svg);
  s('circle', { cx: GX, cy: GY, r: 8, fill: C.green }, svg);
  T(svg, SX - 14, SY + 5, '起點', 'lab', 'end');
  tint(T(svg, GX + 15, GY + 5, '目標', 'lab'), C.green);

  /* ---------- step 1: imitation copies the demonstrations ---------- */
  var g1 = s('g', {}, gLayer);
  var demos = [[420, 111], [480, 100], [450, 84]].map(function (p) { return pathEl(g1, qd(p[0], p[1]), C.green, 2.4); });
  var copy = pathEl(g1, qd(450, 98), C.yellow, 3.6);
  var lab1a = s('g', {}, g1), lab1b = s('g', {}, g1);
  swatch(lab1a, 296, 104, C.green, '示範', 2.4);
  swatch(lab1b, 532, 104, C.yellow, '學示範', 3.6);

  /* ---------- the scorer box (steps 2 and 3) ---------- */
  var gQ = s('g', {}, svg);
  s('rect', { x: 700, y: 22, width: 150, height: 48, rx: 9, fill: 'rgba(92,208,179,0.14)', stroke: C.teal, 'stroke-width': 1.8 }, gQ);
  tint(T(gQ, 775, 51, '評分器 Q', 'hd', 'middle'), C.ink);

  /* ---------- step 2: the robot's own attempts ---------- */
  var g2 = s('g', {}, gLayer), gFeed = s('g', {}, svg);
  var ATT = [{ cx: 440, h: 108 }, { cx: 470, h: 46 }, { cx: 450, h: 10 }, { cx: 460, h: -112 }, { cx: 430, h: -50 }];
  ATT.forEach(function (a, n) {
    var pts = [], i, p, hit = null;
    for (i = 0; i <= 200; i++) { p = qpt(a.cx, a.h, i / 200); pts.push(p); if (dObs(p) <= OR) { hit = p; break; } }
    a.ok = !hit;
    a.el = pathEl(g2, polyD(pts), C.mute, 2.4);
    p = hit || qpt(a.cx, a.h, 0.87);
    a.mk = mark(g2, p[0], p[1], a.ok);
    a.badge = mark(gFeed, 468 + n * 27, 46, a.ok, 9);
  });
  var feedArrow = s('g', {}, gFeed);
  DD.arrow(svg, feedArrow, 592, 46, 693, 46, C.teal, 2);
  tint(T(feedArrow, 642, 34, '試過的結果', 'lab', 'middle'), C.teal);

  /* ---------- step 3: sample candidates, score each, run the best ---------- */
  var g3 = s('g', {}, gLayer), gS = s('g', {}, svg), N = 5;
  var qCap = tint(T(svg, 775, 92, 'Q 分數（示意）', 'lab', 'middle'), C.teal);
  var cand = [], scoreT = [], bestTag = tint(T(gS, 0, 0, '最高分', 'lab'), C.teal), i;
  for (i = 0; i < N; i++) cand.push(pathEl(g3, '', C.yellow, 2.6));
  for (i = 0; i < N; i++) scoreT.push(tint(T(gS, 0, 0, '', 'num', 'middle'), C.teal));
  /* six lanes; a set uses five of them. [lowest h, highest h, where the score goes] */
  var LANES = [[134, 150, 'above'], [92, 104, 'above'], [42, 58, 'left-below'], [-58, -42, 'left-above'], [-104, -92, 'below'], [-150, -136, 'below']];
  function qScore(c) { return 1 / (1 + Math.exp(-(c - 12) / 18)); }     /* illustrative: lower when nearer the obstacle */
  function makeSet(n) {
    var tryN, r, drop, out, j, L, h, cx, c, sc, sorted, best;
    for (tryN = 0; tryN < 200; tryN++) {
      r = rng(20261208 + n * 7919 + tryN * 104729); drop = Math.floor(r() * 6); out = [];
      for (j = 0; j < 6; j++) {
        L = LANES[j]; h = DD.lerp(L[0], L[1], r()); cx = 450 + (r() - 0.5) * 50;
        if (j === drop) continue;
        c = clearance(cx, h); sc = qScore(c);
        out.push({ cx: cx, h: h, where: L[2], clear: c, txt: sc.toFixed(2), shown: parseFloat(sc.toFixed(2)) });
      }
      sorted = out.map(function (o) { return o.shown; }).sort(function (a, b) { return b - a; });
      if (sorted[0] - sorted[1] < 0.02) continue;                        /* the top displayed score must be unique */
      best = 0; for (j = 1; j < out.length; j++) if (out[j].shown > out[best].shown) best = j;
      return { c: out, best: best };
    }
    return null;
  }
  var setNo = 0, cur = null;
  function loadSet(n) {
    cur = makeSet(n);
    cur.c.forEach(function (o, j) {
      var p, x, y;
      cand[j].setAttribute('d', qd(o.cx, o.h));
      if (o.where === 'above') { p = qpt(o.cx, o.h, 0.5); x = p[0]; y = p[1] - 8; }
      else if (o.where === 'below') { p = qpt(o.cx, o.h, 0.5); x = p[0]; y = p[1] + 20; }
      else if (o.where === 'left-below') { p = qpt(o.cx, o.h, 0.33); x = p[0]; y = p[1] + 22; }   /* paths that cross the obstacle: label them left of it, */
      else { p = qpt(o.cx, o.h, 0.33); x = p[0]; y = p[1] - 11; }                                 /* on the side facing the centre line, where there is room */
      scoreT[j].textContent = o.txt; DD.set(scoreT[j], { x: x.toFixed(1), y: y.toFixed(1) });
      if (j === cur.best) DD.set(bestTag, { x: (x + 24).toFixed(1), y: (y - 0.5).toFixed(1) });
    });
  }
  /* a: paths drawn (0..1), b: scores shown, c: best picked */
  function drawSet(a, b, c) {
    cur.c.forEach(function (o, j) {
      var isBest = j === cur.best;
      reveal(cand[j], a);
      cand[j].setAttribute('stroke-width', isBest ? DD.lerp(2.6, 5.5, c) : 2.6);
      op(cand[j], isBest ? 1 : DD.lerp(0.9, 0.42, c));
      op(scoreT[j], seg(b, j * 0.14, j * 0.14 + 0.3) * (isBest ? 1 : DD.lerp(1, 0.7, c)));
    });
    op(bestTag, c);
  }
  function playSet(dur) { st.anim(dur, function (t) { drawSet(seg(t, 0, 0.3), seg(t, 0.3, 0.72), seg(t, 0.78, 1)); }); }

  /* ---------- step 4: residual RL ---------- */
  var g4 = s('g', {}, gLayer), BH = 60, AMP = 46, M = 80, basePts = [], redPts = [], kk, p;
  function bump(t) { return AMP * Math.exp(-Math.pow((t - 0.5) / 0.2, 2)); }
  for (kk = 0; kk <= M; kk++) { p = qpt(450, BH, kk / M); basePts.push(p); if (dObs(p) < OR) redPts.push(p); }
  var baseEl = pathEl(g4, polyD(basePts), C.dim, 6);
  var redEl = s('path', { d: polyD(redPts), fill: 'none', stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, g4);
  var fixEl = s('path', { fill: 'none', stroke: C.yellow, 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g4);
  var push = [0.36, 0.43, 0.5, 0.57, 0.64].map(function (t) { var q = qpt(450, BH, t); return { x: q[0], y: q[1], d: bump(t), el: DD.arrow(svg, g4, q[0], q[1], q[0], q[1] - 1, C.teal, 2) }; });
  var lab4a = T(g4, 290, 217, '原本的做法', 'lab', 'middle');
  var lab4b = tint(T(g4, 562, 136, '學到的修正', 'lab'), C.teal);
  var lab4c = tint(T(g4, 450, 108, '實際執行', 'lab', 'middle'), C.yellow);
  /* a: base path drawn, b: correction applied (0..1) */
  function drawRes(a, b) {
    reveal(baseEl, a); op(redEl, seg(a, 0.9, 1)); op(lab4a, seg(a, 0.6, 1));
    fixEl.setAttribute('d', polyD(basePts.map(function (q, n) { return [q[0], q[1] - b * bump(n / M)]; })));
    show(fixEl, a >= 1); op(fixEl, seg(b, 0, 0.15));
    push.forEach(function (u) { u.el.setAttribute('y2', (u.y - Math.max(1, b * u.d - 6)).toFixed(1)); show(u.el, b * u.d > 14); });
    op(lab4b, seg(b, 0.5, 0.8)); op(lab4c, seg(b, 0.8, 1));
  }

  /* ---------- steps ---------- */
  var btn = null;
  function base(k) {
    show(g1, k === 0); show(g2, k === 1); show(gFeed, k === 1); show(gQ, k === 1 || k === 2);
    show(g3, k === 2); show(gS, k === 2); show(qCap, k === 2); show(g4, k === 3);
    if (btn) btn.style.display = k === 2 ? '' : 'none';
  }
  st.stepper([
    { say: '模仿學習從示範學規律，但訓練時沒有用到「做得好不好」的訊號，遇到和示範差很多的情況容易失準。', enter: function () {
      base(0);
      st.anim(2200, function (t) {
        demos.forEach(function (d, n) { reveal(d, seg(t, n * 0.12, n * 0.12 + 0.3)); });
        op(lab1a, seg(t, 0.3, 0.5)); reveal(copy, seg(t, 0.55, 0.95)); op(lab1b, seg(t, 0.85, 1));
      });
    } },
    { say: '強化學習用成功與失敗來改進 policy。常見做法是多學一個評分器 Q：給它畫面和一段動作，它估計最後成功的機會。', enter: function () {
      base(1);
      st.anim(3600, function (t) {
        ATT.forEach(function (a, n) {
          var u = seg(t, n * 0.16, n * 0.16 + 0.14);
          reveal(a.el, u); op(a.mk, u >= 1 ? 1 : 0); op(a.badge, seg(t, n * 0.16 + 0.14, n * 0.16 + 0.18));
        });
        op(feedArrow, seg(t, 0.86, 1)); op(gQ, DD.lerp(0.35, 1, seg(t, 0.86, 1)));
      });
    } },
    { say: '用法一：讓 policy 取樣好幾段候選動作，Q 替每一段打分數，只執行最高分的那一段。', enter: function () {
      base(2); op(gQ, 1); setNo = 0; loadSet(setNo); playSet(2600);
    } },
    { say: '用法二：保留原本的做法，只學一個小修正量加上去。這叫 residual RL。', enter: function () {
      base(3);
      st.anim(3000, function (t) { drawRes(seg(t, 0, 0.35), DD.ease(seg(t, 0.45, 0.9))); });
    } }
  ]);
  btn = st.button('再取樣', function () { st.stopAll(); setNo += 1; loadSet(setNo); playSet(1800); });
  btn.style.display = 'none';
});
