/* act: action chunk（一次預測一段）與 temporal ensembling（重疊的預測加權平均）。 */
DD.register('act', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text, FILL = '#10151c';

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { if (v < 0.03) el.setAttribute('display', 'none'); else { el.removeAttribute('display'); el.setAttribute('opacity', v.toFixed(3)); } }
  function tint(el, col) { el.style.fill = col; return el; }
  function rgb(hex) { return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; }
  function hx(v) { return ('0' + Math.round(v).toString(16)).slice(-2); }
  function mix(a, b, t) { var p = rgb(a), q = rgb(b); return '#' + hx(DD.lerp(p[0], q[0], t)) + hx(DD.lerp(p[1], q[1], t)) + hx(DD.lerp(p[2], q[2], t)); }

  /* ---------- time axis: 12 cells ---------- */
  var N = 12, X0 = 90, CW = 60, AY = 356, AH = 30, LEN = 6;
  function cx(k) { return X0 + CW * (k + 0.5); }
  var gAxis = s('g', {}, svg), k;
  for (k = 0; k < N; k++) {
    s('rect', { x: X0 + CW * k, y: AY, width: CW, height: AH, fill: FILL, stroke: C.line, 'stroke-width': 1.5 }, gAxis);
    T(gAxis, cx(k), AY + AH + 19, String(k), 'tk', 'middle');
  }
  T(gAxis, X0 - 12, AY + 20, '時間步', 'sm', 'end');

  /* ---------- step 1: one action per step ---------- */
  var gCurve = s('g', {}, svg), r = rng(20261208), gy = [], yy = [], d;
  function demo(q) { return 190 - 60 * Math.sin(q / 11 * 1.5 * Math.PI); }
  for (k = 0; k < N; k++) {
    gy.push(demo(k));
    yy.push(k === 0 ? demo(0) : demo(k) - 75 * Math.pow(k / 11, 1.5) + (k % 2 ? 1 : -1) * (5 + 8 * r()));
  }
  DD.line(gCurve, X0, 80, X0, 300, C.line, 1.5);
  T(gCurve, X0 - 12, 92, '動作值', 'sm', 'end');
  d = ''; for (k = 0; k <= 110; k++) d += (k ? ' L' : 'M') + (cx(0) + CW * k / 10).toFixed(1) + ',' + demo(k / 10).toFixed(1);
  s('path', { d: d, fill: 'none', stroke: C.green, 'stroke-width': 3, 'stroke-linecap': 'round' }, gCurve);
  var guide = DD.line(gCurve, 0, 0, 0, AY, C.dim, 1.2, '3 4');
  var errBar = DD.line(gCurve, 0, 0, 0, 0, C.red, 3);
  d = ''; for (k = 0; k < N; k++) d += (k ? ' L' : 'M') + cx(k) + ',' + yy[k].toFixed(1);
  s('path', { d: d, fill: 'none', stroke: C.yellow, 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gCurve);
  for (k = 0; k < N; k++) s('circle', { cx: cx(k), cy: yy[k].toFixed(1), r: 3, fill: C.yellow }, gCurve);
  var curDot = s('circle', { r: 6.5, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 2 }, gCurve);
  var curCell = s('rect', { y: AY, width: CW, height: AH, fill: C.yellow, 'fill-opacity': 0.4, stroke: C.yellow, 'stroke-width': 2 }, gCurve);
  tint(T(gCurve, cx(11) + 14, gy[11] + 5, '示範', 'hd'), C.green);
  tint(T(gCurve, cx(11) + 26, 138, '一次預測一步（示意）', 'lab', 'end'), C.yellow);
  function stepAt(j) {
    DD.set(curDot, { cx: cx(j), cy: yy[j].toFixed(1) });
    curCell.setAttribute('x', X0 + CW * j);
    DD.set(guide, { x1: cx(j), x2: cx(j), y1: Math.max(yy[j], gy[j]).toFixed(1) });
    DD.set(errBar, { x1: cx(j), x2: cx(j), y1: yy[j].toFixed(1), y2: gy[j].toFixed(1) });
  }

  /* ---------- steps 2–4: chunks ---------- */
  var gChunk = s('g', {}, svg), RY = 84, RP = 44, RH = 28, BT = 3;
  function rowY(j) { return RY + RP * j; }
  var band = s('rect', { x: X0 + CW * BT, y: RY - 6, width: CW, height: AY + AH - RY + 6, fill: C.ink, 'fill-opacity': 0.07, stroke: C.soft, 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, gChunk);
  var bars = [];
  for (k = 0; k < 4; k++) (function (j) {
    var g = s('g', {}, gChunk), x = X0 + CW * j, y = rowY(j), seps = [], q;
    var rect = s('rect', { x: x, y: y, width: CW * LEN, height: RH, rx: 8, fill: mix(FILL, C.yellow, 0.24), stroke: C.yellow, 'stroke-width': 1.8 }, g);
    for (q = 1; q < LEN; q++) seps.push(DD.line(g, x + CW * q, y + 4, x + CW * q, y + RH - 4, mix(FILL, C.yellow, 0.6), 1.2));
    var lab = j === 0 ? tint(T(g, x, y - 10, '在 t=0 預測的一段', 'lab'), C.yellow) : tint(T(g, x - 10, y + 19, 't=' + j, 'lab', 'end'), C.yellow);
    bars.push({ g: g, grow: function (f) {
      show(g, f > 0.01);
      rect.setAttribute('width', (CW * LEN * f).toFixed(1));
      seps.forEach(function (l, i) { show(l, CW * (i + 1) < CW * LEN * f - 6); });
      lab.setAttribute('opacity', seg(f, 0, 0.3).toFixed(2));
    } });
  })(k);
  var lenLab = T(gChunk, X0 + CW * LEN + 12, RY + 19, '一段 6 步（示意）', 'sm');

  /* step 4: the four predictions for t = 3, their weights, and the weighted mean */
  var gEns = s('g', {}, svg), BX = cx(BT), MY = 300, SPREAD = 4;
  var OFF = (function () {       /* seeded, kept apart so the four dots are told apart */
    var q = rng(31), a, i, j, ok;
    for (;;) {
      a = []; for (i = 0; i < 4; i++) a.push(Math.round(q() * 16 - 8));
      ok = true; for (i = 0; i < 4; i++) for (j = i + 1; j < 4; j++) if (Math.abs(a[i] - a[j]) < 3) ok = false;
      if (ok) return a;
    }
  })();
  var WT = [0.40, 0.28, 0.19, 0.13], mean = 0;
  for (k = 0; k < 4; k++) mean += WT[k] * OFF[k];
  var gW = s('g', {}, gEns), inDots = [], mv = [];
  T(gW, X0 + CW * (BT + 1) + 10, RY - 12, '權重（示意）', 'sm');
  for (k = 0; k < 4; k++) {
    T(gW, cx(BT + 1), rowY(k) + 19, WT[k].toFixed(2), 'tk', 'middle').style.fill = C.ink;
    inDots.push(s('circle', { cx: BX, cy: rowY(k) + RH / 2 + OFF[k], r: 4.5, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.5 }, gEns));
  }
  for (k = 0; k < 4; k++) mv.push(s('circle', { cx: BX, r: 4.5, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.5 }, gEns));
  var bigDot = s('circle', { cx: BX, cy: (MY + SPREAD * mean).toFixed(1), r: 9, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 2 }, gEns);
  var execLab = tint(T(gEns, X0 + CW * (BT + 1) + 12, MY + 5, '實際執行的動作', 'hd'), C.yellow);
  function ens(t) {
    var a = seg(t, 0, 0.14), down = seg(t, 0.3, 0.58), join = seg(t, 0.68, 0.88), j, y0, y1, y2;
    inDots.forEach(function (c) { op(c, a); });
    op(gW, seg(t, 0.1, 0.28));
    for (j = 0; j < 4; j++) {
      y0 = rowY(j) + RH / 2 + OFF[j]; y1 = MY + SPREAD * OFF[j]; y2 = MY + SPREAD * mean;
      mv[j].setAttribute('cy', DD.lerp(DD.lerp(y0, y1, down), y2, join).toFixed(1));
      op(mv[j], down > 0 && join < 1 ? 1 : 0);
    }
    op(bigDot, join >= 1 ? 1 : seg(join, 0.6, 1)); bigDot.setAttribute('r', (4.5 + 4.5 * seg(join, 0.6, 1)).toFixed(1));
    op(execLab, seg(t, 0.88, 1));
  }

  /* ---------- step 5: the latent z ---------- */
  var gZ = s('g', {}, svg);
  function nbox(g, x0, x1, yc, label, col, h) {
    h = h || 44;
    s('rect', { x: x0, y: yc - h / 2, width: x1 - x0, height: h, rx: 9, fill: col ? mix(FILL, col, 0.14) : FILL, stroke: col || C.soft, 'stroke-width': 2 }, g);
    var t = T(g, (x0 + x1) / 2, yc + 5, label, 'hd', 'middle'); if (col) tint(t, col);
  }
  function chunkBox(g, x0, yc) {
    var q;
    s('rect', { x: x0, y: yc - 14, width: 150, height: 28, rx: 8, fill: mix(FILL, C.yellow, 0.24), stroke: C.yellow, 'stroke-width': 1.8 }, g);
    for (q = 1; q < LEN; q++) DD.line(g, x0 + 25 * q, yc - 10, x0 + 25 * q, yc + 10, mix(FILL, C.yellow, 0.6), 1.2);
    tint(T(g, x0 + 75, yc + 36, 'action chunk', 'lab', 'middle'), C.yellow);
  }
  function zrow(yc, train) {
    var g = s('g', {}, gZ);
    T(g, 28, yc + 5, train ? '訓練' : '執行', 'hd');
    if (train) {
      nbox(g, 96, 206, yc, '示範動作', C.green);
      DD.arrow(svg, g, 208, yc, 263, yc, C.green, 2);
      nbox(g, 266, 356, yc, '編碼器');
      DD.arrow(svg, g, 358, yc, 401, yc, C.soft, 2);
      s('circle', { cx: 426, cy: yc, r: 22, fill: FILL, stroke: C.soft, 'stroke-width': 2 }, g);
      T(g, 426, yc + 5, 'z', 'hd', 'middle');
      DD.arrow(svg, g, 450, yc, 505, yc, C.soft, 2);
    } else {
      s('rect', { x: 388, y: yc - 20, width: 76, height: 40, rx: 20, fill: FILL, stroke: C.soft, 'stroke-width': 2 }, g);
      T(g, 426, yc + 5, 'z = 0', 'hd', 'middle');
      DD.arrow(svg, g, 466, yc, 505, yc, C.soft, 2);
    }
    nbox(g, 508, 608, yc, '解碼器');
    DD.arrow(svg, g, 610, yc, 665, yc, C.yellow, 2);
    chunkBox(g, 668, yc);
    nbox(g, 516, 600, yc + 78, '觀測', C.blue, 36);
    DD.arrow(svg, g, 558, yc + 58, 558, yc + 25, C.blue, 2);
    return g;
  }
  var zTrain = zrow(112, true);
  var zSep = DD.line(gZ, 28, 232, 872, 232, C.line, 1.2, '4 6');
  var zRun = zrow(292, false);

  /* ---------- steps ---------- */
  function base(o) {
    show(gAxis, !o.z); show(gCurve, !!o.curve); show(gChunk, !!o.chunk); show(gEns, !!o.ens); show(gZ, !!o.z);
    bars.forEach(function (b, j) { b.grow(j < (o.nbars || 0) ? 1 : 0); });
    op(band, o.band ? 1 : 0);
  }
  st.stepper([
    { say: '一次只預測一步的 policy，每一步的小誤差會累積，動作也容易抖。', enter: function () {
      base({ curve: true });
      /* one cell per 0.45 s, a short rest at the end, then again; with reduced motion it rests on the last step */
      st.loop(function (sec) { stepAt(DD.reduce ? N - 1 : Math.min(N - 1, Math.floor(sec / 0.45) % (N + 4))); });
    } },
    { say: 'ACT 一次預測一整段未來動作，叫 action chunk。', enter: function () {
      base({ chunk: true, nbars: 0 }); op(lenLab, 0);
      st.anim(1100, function (t) { bars[0].grow(t); op(lenLab, seg(t, 0.75, 1)); });
    } },
    { say: '每走一步就再預測一段。於是同一個時刻，會被好幾段預測重疊覆蓋。', enter: function () {
      base({ chunk: true, nbars: 1 }); op(lenLab, 1);
      st.anim(2600, function (t) {
        bars[1].grow(seg(t, 0, 0.26)); bars[2].grow(seg(t, 0.26, 0.52)); bars[3].grow(seg(t, 0.52, 0.78));
        op(band, seg(t, 0.8, 1));
      });
    } },
    { say: '把重疊的幾個預測加權平均後再執行，動作就平滑了。這叫 temporal ensembling。', enter: function () {
      base({ chunk: true, nbars: 4, band: true, ens: true }); op(lenLab, 1);
      ens(0);
      st.anim(3400, ens);
    } },
    { say: '訓練時另有一個隱變數 z 記下示範的風格；執行時 z 固定為 0，所以同一個畫面只會有一種輸出。', enter: function () {
      base({ z: true });
      op(zTrain, 0); op(zSep, 0); op(zRun, 0);
      st.anim(1600, function (t) { op(zTrain, seg(t, 0, 0.45)); op(zSep, seg(t, 0.4, 0.6)); op(zRun, seg(t, 0.55, 1)); });
    } }
  ]);
});
