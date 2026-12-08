/* snowball: 模仿學習的誤差會滾雪球；人為介入（HG-DAgger）和強化學習（EXPO-FT）兩種修法。
 * 第 1–5 步的地圖是示意（簡化的誤差模型，固定種子）；第 6 步才是 EXPO-FT 論文的數字。 */
DD.register('snowball', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*MODEL-BEGIN  pure functions, no DOM (the seed list below was vetted by evaluating this block in node) */
  var M = (function () {
    var N = 40, X0 = 90, X1 = 810, YC = 204, TOP = 14, BOT = 384, GOALR = 18, NR = 10, HC = 4;
    function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function bump(s) { return Math.max(0, Math.sin(Math.PI * s)); }
    function cy(s) { return YC + 16 * Math.sin(2 * Math.PI * s); }           /* centre line of the demonstrations */
    function hw(s) { return 16 + 24 * Math.pow(bump(s), 0.5); }              /* half-width of the demo band */
    function hwW(s) { return hw(s) + 42 * Math.pow(bump(s), 0.35); }         /* after adding the human corrections */
    /* one policy step k → k+1. d = offset from the centre line (px), n = unit normal noise.
     * inside the demo band: small error, partly corrected. inside the correction fringe (wide only): weaker correction.
     * anywhere else the policy has no data: the error grows. */
    function step(d, k, n, wide) {
      var s0 = k / N, a = Math.abs(d), h = hw(s0);
      if (a <= h) return (0.86 * d / h + 0.26 * n) * hw((k + 1) / N);
      if (wide && a <= hwW(s0)) { var u = d / h, sg = u < 0 ? -1 : 1; return (u - 0.3 * (Math.abs(u) - 0.5) * sg + 0.5 * n) * hw((k + 1) / N); }
      return 1.13 * d + 3 * n;
    }
    function rollout(seed, idx, wide) {
      var r = rng(seed * 9973 + idx * 131 + 7), d = 0, k, s1, a1, y, ro = { d: [0], out: [false], end: N, ok: false, take: -1 };
      for (k = 0; k < N; k++) {
        d = step(d, k, gauss(r), wide);
        s1 = (k + 1) / N; a1 = Math.abs(d);
        ro.d.push(d);
        ro.out.push(a1 > (wide ? hwW(s1) : hw(s1)) && !(k + 1 === N && a1 <= GOALR));
        if (ro.take < 0 && a1 > hw(s1) + 0.5 * (hwW(s1) - hw(s1))) ro.take = k + 1;   /* where a human would take over */
        y = cy(s1) + d;
        if (y < TOP || y > BOT) { ro.end = k + 1; break; }                              /* left the map */
      }
      ro.ok = ro.end === N && Math.abs(d) <= GOALR;
      return ro;
    }
    /* the human steers back into the band: list of [k, d] */
    function correction(ro) {
      var k = ro.take, d = ro.d[k], pts = [[k, d]];
      while (k < N && Math.abs(d) > 0.45 * hw(k / N)) { k++; d *= 0.72; pts.push([k, d]); }
      return pts;
    }
    /* RL: from the first clearly drifted state of a failed rollout, at every decision draw 8 chunks from the base
     * policy and 8 edited ones (pulled toward the centre), and execute the chunk the scorer likes best.
     * Toy scorer: Q = −|offset at the end of the chunk|. */
    function rl(seed, base) {
      var k0 = -1, k, i, j;
      for (k = 1; k <= base.end; k++) if (Math.abs(base.d[k]) > hwW(k / N) + 12) { k0 = k; break; }
      if (k0 < 0) return null;
      var r = rng(seed * 9973 + 4242), d = base.d[k0], kk = k0, first = null, path = [d];
      while (kk < N) {
        var L = Math.min(HC, N - kk), cands = [], best = 0;
        for (i = 0; i < 16; i++) {
          var dd = d, pts = [d], bias = 5 * gauss(r), pull = 0.1 + 0.22 * r();
          for (j = 0; j < L; j++) {
            dd = step(dd, kk + j, 0, true) + bias;
            if (i >= 8) dd -= pull * dd;
            pts.push(dd);
          }
          cands.push(pts);
          if (Math.abs(pts[L]) < Math.abs(cands[best][L])) best = i;
        }
        if (!first) first = { k: kk, L: L, cands: cands, best: best };
        for (j = 1; j <= L; j++) path.push(cands[best][j]);
        d = cands[best][L]; kk += L;
      }
      return { k0: k0, first: first, path: path, ok: Math.abs(d) <= GOALR };
    }
    return { N: N, X0: X0, X1: X1, TOP: TOP, BOT: BOT, GOALR: GOALR, NR: NR, cy: cy, hw: hw, hwW: hwW, rollout: rollout, correction: correction, rl: rl };
  })();
  /*MODEL-END*/

  /* seeds vetted offline: step 2 has 4–6 of 10 successes, step 4 has 8–9, every step-2 failure has a takeover point
   * inside the widened band, and the first step-4 failure drifts mid-map and is rescued by the RL rule. */
  var SEEDS = [380, 372, 438, 337, 406, 474, 528, 577];
  var N = M.N, seedIdx = 0, narrow = [], wide = [], failIdx = 0, R = null;
  function compute() {
    var seed = SEEDS[seedIdx], i;
    narrow = []; wide = []; failIdx = -1;
    for (i = 0; i < M.NR; i++) { narrow.push(M.rollout(seed, i, false)); wide.push(M.rollout(seed, i, true)); if (failIdx < 0 && !wide[i].ok) failIdx = i; }
    R = failIdx < 0 ? null : M.rl(seed, wide[failIdx]);
  }
  function X(k) { return M.X0 + (M.X1 - M.X0) * k / N; }
  function Y(k, d) { return DD.clamp(M.cy(k / N) + d, M.TOP, M.BOT); }
  function P(k, d) { return X(k).toFixed(1) + ',' + Y(k, d).toFixed(1); }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }

  /* ---------- the map ---------- */
  var gMap = s('g', {}, svg);
  s('rect', { x: 24, y: M.TOP, width: 852, height: M.BOT - M.TOP, rx: 8, fill: '#10151c', stroke: C.line }, gMap);
  function bandD(f) {
    var a = [], b = [], i, n = 60, ss, x, c, w;
    for (i = 0; i <= n; i++) { ss = i / n; x = (M.X0 + (M.X1 - M.X0) * ss).toFixed(1); c = M.cy(ss); w = f(ss); a.push(x + ',' + (c - w).toFixed(1)); b.unshift(x + ',' + (c + w).toFixed(1)); }
    return 'M' + a.join(' L') + ' L' + b.join(' L') + ' Z';
  }
  var fringe = s('path', { fill: C.yellow, 'fill-opacity': 0.13, stroke: C.yellow, 'stroke-opacity': 0.75, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, gMap);
  function setFringe(t) { fringe.setAttribute('d', bandD(function (ss) { return DD.lerp(M.hw(ss), M.hwW(ss), t); })); show(fringe, t > 0.001); }
  var band = s('path', { d: bandD(M.hw), fill: C.blue, 'fill-opacity': 0.2, stroke: C.blue, 'stroke-opacity': 0.55, 'stroke-width': 1 }, gMap);
  var DEMO_U = [-0.78, -0.47, -0.16, 0.14, 0.45, 0.76], demos = [];
  DEMO_U.forEach(function (u, j) {
    var pts = [], i, ss;
    for (i = 0; i <= 60; i++) { ss = i / 60; pts.push(P(ss * N, M.hw(ss) * (u + 0.13 * Math.sin(2 * Math.PI * (1.4 * ss + j * 0.37))))); }
    demos.push({ el: s('path', { fill: 'none', stroke: C.blue, 'stroke-width': 1.4, 'stroke-opacity': 0.8 }, gMap), pts: pts });
  });
  function setDemos(t) { demos.forEach(function (d) { d.el.setAttribute('d', 'M' + d.pts.slice(0, Math.max(2, Math.round(t * 60) + 1)).join(' L')); }); }
  s('circle', { cx: M.X1, cy: M.cy(1), r: M.GOALR, fill: C.green, 'fill-opacity': 0.16, stroke: C.green, 'stroke-width': 2.5 }, gMap);
  s('circle', { cx: M.X0, cy: M.cy(0), r: 7, fill: C.ink }, gMap);
  T(gMap, M.X0, M.cy(0) + 42, '起點', 'lab', 'middle');
  tint(T(gMap, M.X1, M.cy(1) + 44, '目標', 'lab', 'middle'), C.green);
  T(gMap, 38, 36, '示意（簡化的誤差模型，不是論文資料）', 'sm');
  tint(T(gMap, 112, 104, '示範走過的地方（藍色帶）', 'lab'), C.blue);
  DD.line(gMap, 190, 112, 214, 176, C.blue, 1.2);
  T(gMap, 60, 364, '帶子以外：沒看過的狀態', 'lab');
  var gFr = s('g', {}, gMap);
  tint(T(gFr, 60, 330, '黃色：人為介入補上的資料', 'lab'), C.yellow);
  DD.line(gFr, 150, 314, 226, 282, C.yellow, 1.2);

  /* rollouts */
  var rolls = [], i;
  for (i = 0; i < M.NR; i++) {
    var g = s('g', {}, gMap);
    rolls.push({ g: g, pin: s('path', { fill: 'none', stroke: C.ink, 'stroke-width': 1.7, 'stroke-opacity': 0.9, 'stroke-linejoin': 'round' }, g),
      pout: s('path', { fill: 'none', stroke: C.red, 'stroke-width': 2.3, 'stroke-linecap': 'round' }, g),
      mark: s('path', { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g) });
  }
  function setMark(el, x, y, ok) {
    if (ok === null) { show(el, false); return; }
    show(el, true);
    el.setAttribute('stroke', ok ? C.green : C.red);
    el.setAttribute('d', ok ? 'M' + (x - 7) + ',' + y + ' L' + (x - 2) + ',' + (y + 6) + ' L' + (x + 8) + ',' + (y - 7)
      : 'M' + (x - 6) + ',' + (y - 6) + ' L' + (x + 6) + ',' + (y + 6) + ' M' + (x - 6) + ',' + (y + 6) + ' L' + (x + 6) + ',' + (y - 6));
  }
  /* draw rollout ro into slot i up to the (fractional) step index "last"; returns the tip [x, y] */
  function drawRoll(i, ro, last) {
    var e = rolls[i];
    if (!ro) { show(e.g, false); return null; }
    show(e.g, true);
    var kf = Math.floor(last), f = last - kf, k, kk, dd, a = P(0, ro.d[0]), b, din = 'M' + a, dout = '';
    for (k = 1; k <= kf + (f > 0 ? 1 : 0); k++) {
      if (k <= kf) { kk = k; dd = ro.d[k]; } else { kk = kf + f; dd = DD.lerp(ro.d[kf], ro.d[k], f); }
      b = P(kk, dd);
      din += ' L' + b;
      if (ro.out[k]) dout += 'M' + a + ' L' + b + ' ';
      a = b;
    }
    e.pin.setAttribute('d', din); e.pout.setAttribute('d', dout || 'M0,0');
    return a.split(',').map(Number);
  }
  /* all rollouts of a set at progress p (0..1). trunc: stop at the human takeover point. returns [successes, finished] */
  function drawSet(set, p, trunc) {
    var ok = 0, done = 0;
    set.forEach(function (ro, i) {
      var taken = trunc && ro.take > 0, lim = taken ? ro.take : ro.end, tip = drawRoll(i, ro, Math.min(p * N, lim));
      if (p * N >= lim && !taken) { setMark(rolls[i].mark, tip[0], DD.clamp(tip[1], M.TOP + 9, M.BOT - 9), ro.ok); done++; if (ro.ok) ok++; } else setMark(rolls[i].mark, 0, 0, null);
    });
    return [ok, done];
  }
  function hideRolls() { rolls.forEach(function (e) { show(e.g, false); }); }

  /* human corrections (yellow arrows) */
  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var mkY = s('marker', { id: 'dd-snowball-ah', viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto' }, defs);
  s('path', { d: 'M0,0 L10,5 L0,10 z', fill: C.yellow }, mkY);
  var gYel = s('g', {}, gMap), yel = [];
  for (i = 0; i < M.NR; i++) {
    yel.push({ line: s('path', { fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'marker-end': 'url(#dd-snowball-ah)' }, gYel),
      dot: s('circle', { r: 4.5, fill: C.yellow }, gYel) });
  }
  function drawYel(t) {
    narrow.forEach(function (ro, i) {
      var e = yel[i];
      if (ro.take < 0 || t <= 0) { show(e.line, false); show(e.dot, false); return; }
      var pts = M.correction(ro), last = t * (pts.length - 1), kf = Math.floor(last), f = last - kf, d = 'M' + P(pts[0][0], pts[0][1]), k;
      for (k = 1; k <= kf; k++) d += ' L' + P(pts[k][0], pts[k][1]);
      if (f > 0) d += ' L' + P(pts[kf][0] + f, DD.lerp(pts[kf][1], pts[kf + 1][1], f));
      show(e.line, last > 0.2); show(e.dot, true);
      e.line.setAttribute('d', d);
      DD.set(e.dot, { cx: X(pts[0][0]), cy: Y(pts[0][0], pts[0][1]) });
    });
  }

  /* RL fan */
  var gRL = s('g', {}, gMap), cand = [];
  for (i = 0; i < 16; i++) cand.push(s('path', { fill: 'none', stroke: i < 8 ? C.blue : C.purple, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL));
  var cont = s('path', { fill: 'none', stroke: C.ink, 'stroke-width': 1.7, 'stroke-opacity': 0.9, 'stroke-linejoin': 'round' }, gRL);
  var chosen = s('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL);
  var ring = s('circle', { r: 8, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, gRL);
  var rlMark = s('path', { fill: 'none', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gRL);
  var labBase = tint(T(gRL, 0, 0, '基礎策略 8 個', 'lab'), C.blue), labEdit = tint(T(gRL, 0, 0, '修正後 8 個', 'lab'), C.purple);
  function chunkD(k0, pts, t) {
    var last = t * (pts.length - 1), kf = Math.floor(last), f = last - kf, d = 'M' + P(k0, pts[0]), k;
    for (k = 1; k <= kf; k++) d += ' L' + P(k0 + k, pts[k]);
    if (f > 0) d += ' L' + P(k0 + kf + f, DD.lerp(pts[kf], pts[kf + 1], f));
    return d;
  }
  function drawRL(t) {
    var F = R.first, a = seg(t, 0, 0.22), b = seg(t, 0.24, 0.5), c = seg(t, 0.52, 0.64), e = seg(t, 0.66, 1), k, yb = 0, ye = 0, xe = X(F.k + F.L) + 18;
    hideRolls();
    drawRoll(0, wide[failIdx], a * R.k0); setMark(rolls[0].mark, 0, 0, null);
    show(gRL, a >= 1);
    DD.set(ring, { cx: X(R.k0), cy: Y(R.k0, R.path[0]) });
    for (k = 0; k < 16; k++) {
      cand[k].setAttribute('d', chunkD(F.k, F.cands[k], Math.max(b, 0.001)));
      op(cand[k], k === F.best ? 1 : DD.lerp(1, 0.7, c));
      if (k < 8) yb += Y(F.k + F.L, F.cands[k][F.L]) / 8; else ye += Y(F.k + F.L, F.cands[k][F.L]) / 8;
    }
    if (Math.abs(yb - ye) < 22) { k = (yb + ye) / 2; if (yb < ye) { yb = k - 11; ye = k + 11; } else { yb = k + 11; ye = k - 11; } }
    DD.set(labBase, { x: xe, y: DD.clamp(yb + 5, M.TOP + 22, M.BOT - 10) }); op(labBase, b);
    DD.set(labEdit, { x: xe, y: DD.clamp(ye + 5, M.TOP + 22, M.BOT - 10) }); op(labEdit, b);
    chosen.setAttribute('d', chunkD(F.k, F.cands[F.best], 1)); op(chosen, c);
    show(cont, e > 0);
    if (e > 0) cont.setAttribute('d', chunkD(R.k0 + F.L, R.path.slice(F.L), Math.max(e, 0.001)));
    setMark(rlMark, X(N), Y(N, R.path[R.path.length - 1]), e >= 1 ? R.ok : null);
  }

  /* status strip under the map */
  var cntLab = T(gMap, 30, 424, '成功', 'lab'), cntNum = T(gMap, 72, 427, '', 'big'), cntNote = T(gMap, 190, 424, '', 'sm');
  function counter(okDone, note) {
    show(cntLab, !!okDone); show(cntNum, !!okDone);
    if (okDone) cntNum.textContent = okDone[0] + ' / ' + M.NR;
    cntNote.textContent = note || ''; cntNote.setAttribute('x', okDone ? 190 : 30);
    cntNote.setAttribute('class', okDone ? 'sm' : 'lab');
  }
  function okCount(set) { return set.filter(function (r) { return r.ok; }).length; }

  /* ---------- step 6: the paper's numbers ---------- */
  var gBar = s('g', {}, svg), BX = 196, BW = 17;
  T(gBar, 30, 36, '論文數字 · EXPO-FT（arXiv 2605.25477）', 'hd');
  T(gBar, 30, 60, '舀糖果（Candy Scoop）任務：30 次試驗裡成功幾次。每個圓點是一次試驗。', 'sm');
  var ROWS = [{ name: '只模仿', sub: '監督式微調', v: 22, avg: '20.5', col: C.blue }, { name: '加人為介入', sub: 'HG-DAgger', v: 28, avg: '22.1', col: C.yellow }, { name: '再加強化學習', sub: 'EXPO-FT', v: 30, avg: '30', col: C.purple }];
  ROWS.forEach(function (r, j) {
    var y = 100 + j * 52, k;
    tint(T(gBar, 30, y + 1, r.name, 'lab'), r.col); T(gBar, 30, y + 19, r.sub, 'sm');
    r.dots = [];
    for (k = 0; k < 30; k++) r.dots.push(s('circle', { cx: BX + 8 + k * BW, cy: y + 2, r: 6, fill: r.col, stroke: C.dim, 'stroke-width': 1.2 }, gBar));
    T(gBar, 730, y + 11, r.v + ' / 30', 'big');
  });
  DD.line(gBar, 30, 250, 870, 250, C.line, 1);
  T(gBar, 30, 276, '8 個任務平均（每個任務 30 次）', 'sm');
  ROWS.forEach(function (r, j) {
    var y = 300 + j * 28;
    T(gBar, 30, y + 5, r.name, 'sm');
    s('rect', { x: BX, y: y - 5, width: 30 * BW, height: 10, rx: 3, fill: 'none', stroke: C.line }, gBar);
    r.bar = s('rect', { x: BX, y: y - 5, width: 0, height: 10, rx: 3, fill: r.col }, gBar);
    tint(T(gBar, 730, y + 5, r.avg + ' / 30', 'num'), C.ink);
  });
  T(gBar, 30, 404, '線上機器人資料：舀糖果 20 分鐘；8 個任務平均 19.1 分鐘。', 'sm');
  T(gBar, 30, 424, '起點是預訓練的 π0.5，先用 10–40 筆遙操作示範微調。', 'sm');
  function drawBars(t) {
    ROWS.forEach(function (r) {
      r.dots.forEach(function (d, k) { d.setAttribute('fill-opacity', k < Math.round(t * r.v) ? 1 : 0); d.setAttribute('stroke', k < Math.round(t * r.v) ? r.col : C.dim); });
      r.bar.setAttribute('width', (t * parseFloat(r.avg) * BW).toFixed(1));
    });
  }

  /* ---------- steps ---------- */
  var btn = null;
  function base(o) {     /* everything that is not animated in the step */
    show(gMap, !o.bars); show(gBar, !!o.bars);
    show(gFr, !!o.fringe); show(gYel, !!o.yel); show(gRL, false);
    if (!o.bars) setDemos(1);
    if (btn) btn.disabled = !o.rerun;
  }
  compute();
  var stp = st.stepper([
    { say: '模仿學習只看過示範走過的地方：這條藍色帶。', enter: function () {
      base({}); setFringe(0); hideRolls(); counter(null, '');
      st.anim(900, function (t) { setDemos(t); });
    } },
    { say: '上場時每一步都有一點誤差。走出藍色帶，就是沒看過的狀態，誤差越滾越大。', enter: function () {
      base({ rerun: true }); setFringe(0);
      st.anim(2400, function (t) { counter(drawSet(narrow, t, false), '10 次嘗試。紅色＝走到藍色帶以外的那幾段'); });
    } },
    { say: '辦法一，人為介入：快失敗時人接手拉回來，這段「偏掉時該怎麼做」的資料加回訓練。', enter: function () {
      base({ rerun: true, yel: true, fringe: true }); counter(null, '黃色箭頭：人接手後怎麼拉回來。這些片段變成新的訓練資料');
      drawSet(narrow, 1, true);
      st.anim(2200, function (t) { drawYel(seg(t, 0, 0.5)); setFringe(seg(t, 0.5, 1)); op(gFr, seg(t, 0.6, 1)); });
    } },
    { say: '用更寬的資料再訓練：偏掉也拉得回來，成功的變多。', enter: function () {
      base({ rerun: true, fringe: true }); setFringe(1); op(gFr, 1);
      st.anim(2400, function (t) { counter(drawSet(wide, t, false), '只用示範時是 ' + okCount(narrow) + ' / ' + M.NR + '（同一批誤差）'); });
    } },
    { say: '辦法二，強化學習：每一步先想 16 個候選動作，讓學出來的評分器挑分數最高的那個。', enter: function () {
      base({ rerun: true }); setFringe(1);
      counter(null, '粗白線：評分最高的候選，機器人照它走，下一步再重選');
      st.anim(3200, function (t) { drawRL(t); });
    } },
    { say: '論文數字：EXPO-FT 的舀糖果任務，30 次裡成功 22（只模仿）→ 28（加人為介入）→ 30（再加強化學習）。', enter: function () {
      base({ bars: true });
      st.anim(1400, function (t) { drawBars(t); });
    } }
  ]);
  btn = st.button('再跑一次', function () { seedIdx = (seedIdx + 1) % SEEDS.length; compute(); stp.go(stp.current()); });
  btn.disabled = true;
});
