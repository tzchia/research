/* token: one action = 7 numbers; each number → one of 256 bins → one token, written out one at a time.
 * The values and the −1 … +1 range are illustrative; every bin index is computed from them, not typed in. */
DD.register('token', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var NAMES = ['Δx', 'Δy', 'Δz', '轉x', '轉y', '轉z', '夾爪'], VALS = [0.12, -0.05, 0.31, -0.20, 0.04, 0.66, -0.90];
  var VMIN = -1, VMAX = 1, NB = 256, NA = 7;
  function bin(v) { return DD.clamp(Math.floor((v - VMIN) / (VMAX - VMIN) * NB), 0, NB - 1); }
  function fmt(v) { return (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2); }
  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function run(dur, fn) {
    if (DD.reduce) { fn(1); return; }
    var stop = st.loop(function (sec) { var t = Math.min(1, sec * 1000 / dur); fn(t); if (t >= 1) stop(); });
  }
  var BINS = VALS.map(bin);

  /* ---------- the action: a row of 7 cells (the whole row slides down a little in step 1) ---------- */
  var CW = 96, CH = 52, GAP = 14, X0 = 72, CY = 62, IDXY = 160, ROW1 = 92;
  function ccx(i) { return X0 + i * (CW + GAP) + CW / 2; }
  var gRow = s('g', {}, svg), cells = [], idx = [], gIdx = s('g', {}, gRow), gGrp = s('g', {}, gRow), i;
  T(gRow, X0 + NA * CW + (NA - 1) * GAP, 24, '數值為示意', 'sm', 'end');
  for (i = 0; i < NA; i++) {
    T(gRow, ccx(i), CY - 10, NAMES[i], 'lab', 'middle');
    cells.push(s('rect', { x: ccx(i) - CW / 2, y: CY, width: CW, height: CH, rx: 8, fill: '#1c2330', stroke: C.yellow, 'stroke-width': 1.5 }, gRow));
    T(gRow, ccx(i), CY + CH / 2 + 5, fmt(VALS[i]), 'num', 'middle');
    idx.push(s('g', {}, gIdx));
    DD.arrow(svg, idx[i], ccx(i), CY + CH + 6, ccx(i), CY + CH + 24, C.mute, 1.5);
    T(idx[i], ccx(i), IDXY, String(BINS[i]), 'num', 'middle');
  }
  /* step 1 only: which cells say what */
  [[0, 2, '手往哪裡移'], [3, 5, '怎麼轉'], [6, 6, '開或合']].forEach(function (g) {
    var x0 = ccx(g[0]) - CW / 2 + 4, x1 = ccx(g[1]) + CW / 2 - 4, y = CY + CH + 10;
    s('path', { d: 'M' + x0 + ',' + y + ' v8 H' + x1 + ' v-8', fill: 'none', stroke: C.mute, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gGrp);
    T(gGrp, (x0 + x1) / 2, y + 32, g[2], 'lab', 'middle');
  });

  /* ---------- step 2: the ruler for the first cell ---------- */
  var RX0 = X0, RX1 = X0 + NA * CW + (NA - 1) * GAP, RY = 262, RH = 14, BW = (RX1 - RX0) / NB;
  var gRul = s('g', {}, svg), d = '', dM = '';
  for (i = 0; i <= NB; i++) {
    if (i % 32 === 0) dM += 'M' + (RX0 + i * BW).toFixed(2) + ',' + (RY - 4) + ' v' + (RH + 8);
    else d += 'M' + (RX0 + i * BW).toFixed(2) + ',' + RY + ' v' + RH;
  }
  T(gRul, RX0, 214, 'Δx 的範圍', 'lab');
  s('path', { d: d, stroke: C.dim, 'stroke-width': 0.7, fill: 'none' }, gRul);
  s('path', { d: dM, stroke: C.mute, 'stroke-width': 1.2, fill: 'none' }, gRul);
  T(gRul, RX0, RY - 14, '最小 ' + fmt(VMIN), 'sm');
  T(gRul, RX1, RY - 14, '最大 ' + fmt(VMAX), 'sm', 'end');
  T(gRul, RX0, RY + RH + 30, '0', 'tk');
  T(gRul, RX1, RY + RH + 30, String(NB - 1), 'tk', 'end');
  var gMark = s('g', {}, gRul);
  var mBin = s('rect', { y: RY - 5, width: Math.max(BW, 3), height: RH + 10, fill: C.yellow }, gMark);
  var mTri = s('path', { fill: C.yellow }, gMark);
  var mVal = T(gMark, 0, RY - 14, '', 'num', 'middle'), mIdx = T(gMark, 0, RY + RH + 31, '', 'num', 'middle');
  T(gRul, 450, 356, 'RT-2、OpenVLA 的做法：每個維度 256 格', 'sm', 'middle');
  function setMark(b) {          /* b: bin position, may be fractional while it slides */
    var x = RX0 + (b + 0.5) * BW, bi = Math.round(b), v = VMIN + (bi + 0.5) / NB * (VMAX - VMIN), a = DD.clamp((x - RX0 - 90) / 40, 0, 1);
    mBin.setAttribute('x', (x - Math.max(BW, 3) / 2).toFixed(2));
    mTri.setAttribute('d', 'M' + x.toFixed(2) + ',' + (RY + RH + 7) + ' l-6,9 h12 z');
    DD.set(mVal, { x: x.toFixed(2), opacity: a }); DD.set(mIdx, { x: x.toFixed(2), opacity: a });
    mVal.textContent = bi === BINS[0] ? fmt(VALS[0]) : fmt(v); mIdx.textContent = String(bi);
  }

  /* ---------- steps 3 and 4: the token strip ---------- */
  var SY = 232, SH = 48, SG = 8, IN = [['影像', 66], ['把', 46], ['杯子', 58], ['拿起來', 74]], TW = 56;
  var gStrip = s('g', {}, svg), x = 88, toks = [], tx = [];
  var labIn = T(gStrip, x, SY - 12, '輸入', 'lab'); labIn.style.fill = C.blue;
  IN.forEach(function (it) {
    s('rect', { x: x, y: SY, width: it[1], height: SH, rx: 7, fill: '#12303c', stroke: C.blue, 'stroke-width': 1.5 }, gStrip);
    T(gStrip, x + it[1] / 2, SY + SH / 2 + 5, it[0], 'lab', 'middle');
    x += it[1] + SG;
  });
  x += 10;
  var OX = x, labOut = T(gStrip, OX, SY - 12, '輸出：動作 token', 'lab'); labOut.style.fill = C.yellow;
  for (i = 0; i < NA; i++) {
    toks.push(s('g', {}, gStrip)); tx.push(x + TW / 2);
    s('rect', { x: x, y: SY, width: TW, height: SH, rx: 7, fill: '#3a3413', stroke: C.yellow, 'stroke-width': 1.5 }, toks[i]);
    T(toks[i], x + TW / 2, SY + SH / 2 + 5, String(BINS[i]), 'num', 'middle');
    x += TW + SG;
  }
  var caret = DD.line(gStrip, 0, SY - 4, 0, SY + SH + 4, C.yellow, 3);
  var ghost = T(svg, 0, 0, '', 'num', 'middle');
  var gCnt = s('g', {}, svg), CNY = 346;
  T(gCnt, OX, CNY, '模型計算次數', 'lab');
  var cntN = T(gCnt, OX + 128, CNY + 2, '', 'big', 'end'), cntS = T(gCnt, OX + 138, CNY, '', 'hd');
  cntS.style.fill = C.yellow;
  function setTokens(n) {        /* n tokens written so far */
    for (var k = 0; k < NA; k++) show(toks[k], k < n);
    var cx = n === 0 ? OX - SG / 2 - 5 : tx[n - 1] + TW / 2 + SG / 2;
    DD.set(caret, { x1: cx, x2: cx });
  }

  /* ---------- steps ---------- */
  var rowY = null;
  function slideRow(to) {
    var from = rowY === null ? to : rowY;
    st.anim(from === to ? 0 : 500, function (t) { rowY = DD.lerp(from, to, t); gRow.setAttribute('transform', 'translate(0,' + rowY.toFixed(1) + ')'); });
  }
  function setup(o) {
    show(gGrp, !!o.groups); show(gIdx, !!o.idx); show(gRul, !!o.ruler); show(gStrip, !!o.strip); show(gCnt, !!o.count);
    show(ghost, false); op(gRul, 1);
    cells[0].setAttribute('stroke-width', o.ruler ? 3 : 1.5);
    for (var k = 0; k < NA; k++) op(idx[k], 1);
    slideRow(o.groups ? ROW1 : 0);
  }

  st.stepper([
    { say: '一個動作其實是幾個數字：手往哪裡移、怎麼轉、夾爪開或合。', enter: function () {
      setup({ groups: true });
    } },
    { say: '把每個數字的範圍切成 256 格，數字就變成一個格子編號。', enter: function () {
      setup({ idx: true, ruler: true });
      st.anim(450, function (t) { op(gRul, t); });
      run(2700, function (t) {
        var ms = t * 2700, k;
        setMark(BINS[0] * DD.ease(DD.clamp((ms - 300) / 1000, 0, 1)));
        for (k = 0; k < NA; k++) op(idx[k], DD.clamp((ms - 1400 - k * 170) / 220, 0, 1));
      });
    } },
    { say: '每個編號當成一個「字」。語言模型就能像寫句子一樣，把動作一個字一個字寫出來。', enter: function () {
      setup({ idx: true, strip: true });
      setTokens(0);
      run(NA * 340 + 300, function (t) {
        var e = Math.max(0, t * (NA * 340 + 300) - 300) / 340, k = Math.min(NA - 1, Math.floor(e)), u = DD.ease(DD.clamp((e - k) / 0.8, 0, 1));
        if (t >= 1) { setTokens(NA); show(ghost, false); return; }
        setTokens(k);            /* token k is in flight: its number travels from under its cell into the strip */
        show(ghost, true); ghost.textContent = String(BINS[k]);
        DD.set(ghost, { x: DD.lerp(ccx(k), tx[k], u).toFixed(1), y: DD.lerp(IDXY, SY + SH / 2 + 5, u).toFixed(1) });
        if (u >= 1) { setTokens(k + 1); show(ghost, false); }
      });
    } },
    { say: '缺點是慢：這個動作有 7 個數字，模型就要算 7 次。需要高頻控制時，常改用壓縮過的 token 或 flow matching 動作頭。', enter: function () {
      setup({ idx: true, strip: true, count: true });
      run(NA * 380 + 400, function (t) {
        var n = t >= 1 ? NA : Math.min(NA, Math.floor((t * (NA * 380 + 400) - 150) / 380 + 0.5));
        n = Math.max(0, n);
        setTokens(n);
        cntN.textContent = n > 0 ? String(n) : '';
        cntS.textContent = t >= 1 ? '次 → 1 個動作' : (n > 0 ? '次' : '');
      });
    } }
  ]);
});
