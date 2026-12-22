/* flow: rectified-flow toy (W4). Everything here is 示意: a "tactile map" with only two cells (index tip, thumb tip) is
 * a point in the plane. Data: "clear" = N((0.8, 0.15), 0.06²); "ambiguous" = 50/50 mix with N((0.15, 0.8), 0.06²).
 * The velocity field is the exact optimum of a SIMPLIFIED objective (本站): unweighted velocity MSE only,
 *   v(x, s) = E[ε − P | P_s = x],  P_s = (1 − s)P + sε   (paper Eq. 1 path).
 * The paper's loss adds contact weighting (×3), 0.5·L1 and a TV term, whose optimum generally differs.
 * Sampling = the paper's recipe: 8 noise samples, 8 Euler steps from s = 1 to s = 0, then the 8 results are averaged. */
DD.register('flow', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var SIG = 0.06, M1 = [0.8, 0.15], M2 = [0.15, 0.8];
  var X0 = 46, Y0 = 24, SZ = 420, R = 2.6, K = SZ / (2 * R);
  function X(u) { return X0 + (u + R) * K; }
  function Y(v) { return Y0 + (R - v) * K; }
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  function rng(seed) { var x = seed >>> 0; return function () { x = (x * 1664525 + 1013904223) >>> 0; return (x + 0.5) / 4294967296; }; }
  function gauss(r) { var a = r(), b = r(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); }

  var mode = 0;   /* 0 clear, 1 ambiguous */
  function comps() { return mode ? [[M1, 0.5], [M2, 0.5]] : [[M1, 1]]; }
  /* exact E[ε − P | P_s = x] (unweighted-MSE optimum) for an isotropic Gaussian mixture */
  function vel(x, y, sv) {
    var cs = comps(), a = 1 - sv, va = a * a * SIG * SIG + sv * sv, lw = [], mx = -1e300, i;
    for (i = 0; i < cs.length; i++) {
      var dx = x - a * cs[i][0][0], dy = y - a * cs[i][0][1];
      lw.push(Math.log(cs[i][1]) - (dx * dx + dy * dy) / (2 * va)); if (lw[i] > mx) mx = lw[i];
    }
    var ws = 0, out = [0, 0];
    for (i = 0; i < cs.length; i++) { lw[i] = Math.exp(lw[i] - mx); ws += lw[i]; }
    for (i = 0; i < cs.length; i++) {
      var m = cs[i][0], ex = x - a * m[0], ey = y - a * m[1], w = lw[i] / ws;
      var eP = [m[0] + a * SIG * SIG / va * ex, m[1] + a * SIG * SIG / va * ey];
      var eE = [sv / va * ex, sv / va * ey];
      out[0] += w * (eE[0] - eP[0]); out[1] += w * (eE[1] - eP[1]);
    }
    return out;
  }
  function paths(seed) {
    var r = rng(seed), all = [], n, k;
    for (n = 0; n < 8; n++) {
      var p = [gauss(r), gauss(r)], path = [p.slice()];
      for (k = 0; k < 8; k++) { var sv = 1 - k / 8, v = vel(p[0], p[1], sv); p = [p[0] - v[0] / 8, p[1] - v[1] / 8]; path.push(p.slice()); }
      all.push(path);
    }
    return all;
  }

  /* ---------- static frame ---------- */
  rect(svg, X0, Y0, SZ, SZ, '#11161d', C.line, 1, 6);
  var k;
  for (k = -2; k <= 2; k++) {
    DD.line(svg, X(k), Y0, X(k), Y0 + SZ, k ? 'rgba(110,118,129,0.25)' : 'rgba(139,148,158,0.7)', 1);
    DD.line(svg, X0, Y(k), X0 + SZ, Y(k), k ? 'rgba(110,118,129,0.25)' : 'rgba(139,148,158,0.7)', 1);
    T(svg, X(k), Y0 + SZ + 15, String(k), 'tk', 'middle'); T(svg, X0 - 6, Y(k) + 4, String(k), 'tk', 'end');
  }
  rect(svg, X(0), Y(1), K, K, 'rgba(131,193,103,0.08)', 'rgba(131,193,103,0.6)', 1.2).setAttribute('stroke-dasharray', '4 3');
  tint(T(svg, X(1) + 4, Y(1) - 6, '觸覺值的範圍 0～1', 'sm'), C.green);
  T(svg, X0 + SZ - 8, Y0 + SZ - 10, '橫軸：食指尖壓力', 'sm', 'end');
  T(svg, X0 + 8, Y0 + 18, '縱軸：拇指尖壓力', 'sm');
  T(svg, X0 + 8, Y0 + SZ - 10, '整節為示意玩具', 'sm');

  var dyn = s('g', {}, svg);
  /* keep the plot's own labels above the drawings, with a dark halo */
  Array.prototype.slice.call(svg.querySelectorAll('text.sm')).forEach(function (t) {
    t.style.paintOrder = 'stroke'; t.style.stroke = '#11161d'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; svg.appendChild(t);
  });
  /* right panel */
  var PX = 500, info = s('g', {}, svg);
  var L1 = T(info, PX, 54, '', 'hd'), L2 = T(info, PX, 84, '', 'lab'), L3 = T(info, PX, 110, '', 'lab'), L4 = T(info, PX, 136, '', 'sm'), L5 = T(info, PX, 160, '', 'sm');
  /* mini hand: two cells */
  var gh = s('g', { transform: 'translate(690,300)' }, svg);
  rect(gh, -40, -10, 80, 70, '#2b2f36', '#8b949e', 1.5, 14);
  [-27, -9, 9, 27].forEach(function (fx, i) { rect(gh, fx - 7, -10 - [62, 70, 66, 52][i], 14, [64, 72, 68, 54][i], '#2b2f36', '#8b949e', 1.5, 7); });
  s('path', { d: 'M-38,30 L-70,2 Q-78,-6 -70,-12 L-40,8', fill: '#2b2f36', stroke: '#8b949e', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gh);
  var cellI = rect(gh, -36, -72, 18, 18, '#000', C.soft, 1.2, 3), cellT = rect(gh, -80, -22, 18, 18, '#000', C.soft, 1.2, 3);
  var vI = T(gh, -27, -86, '', 'num', 'middle'), vT = T(gh, -100, -8, '', 'num', 'end');
  var handCap = T(gh, 0, 88, '', 'sm', 'middle');   /* says which point the two cells show, set per step */
  T(gh, 0, 108, '加噪與生成途中的數值可能超出 0～1', 'sm', 'middle');
  /* trajectories are clipped to the plot; start points outside it are drawn as hollow rings on the border */
  var clipR = s('clipPath', { id: 'flow-plotclip', clipPathUnits: 'userSpaceOnUse' }, svg); rect(clipR, X0, Y0, SZ, SZ, '#fff', 'none', 0, 6);
  function heat(v) { v = DD.clamp(v, 0, 1); return 'rgb(' + Math.round(30 + 225 * v) + ',' + Math.round(40 + 170 * Math.sqrt(v)) + ',' + Math.round(140 * (1 - v) + 30) + ')'; }
  function setHand(p) {
    cellI.setAttribute('fill', heat(p[0])); cellT.setAttribute('fill', heat(p[1]));
    vI.textContent = p[0].toFixed(2); vT.textContent = p[1].toFixed(2);
  }
  function info5(a, b, c, d, e) { L1.textContent = a; L2.textContent = b; L3.textContent = c; L4.textContent = d || ''; L5.textContent = e || ''; }

  function dataCloud(n) {
    var r = rng(5), g = s('g', {}, dyn), i;
    for (i = 0; i < n; i++) {
      var m = mode && r() < 0.5 ? M2 : M1;
      s('circle', { cx: X(m[0] + SIG * gauss(r)), cy: Y(m[1] + SIG * gauss(r)), r: 2.6, fill: 'rgba(244,211,69,0.55)' }, g);
    }
    return g;
  }

  /* ---------- controls ---------- */
  var cur = 0, sv = 0.5, seed = 21;
  var sl = st.slider({ label: '時間 s', min: 0, max: 1, step: 0.01, value: 0.5, fmt: function (v) { return v.toFixed(2); }, oninput: function (v) { sv = v; if (cur === 1) step2(); else if (cur === 2) step3(); } });
  var ch = st.choice({ items: [{ label: '條件清楚：一種答案', value: 0 }, { label: '條件模糊：兩種可能', value: 1 }], initial: 0,
    onpick: function (v) { mode = v; redraw(); } });
  var btn = st.button('重新抽 8 個雜訊', function () { seed = (seed * 7 + 13) % 100003; redraw(); });
  var chEl = st.bar.querySelector('.dd-choice');
  function controls(slOn, chOn, btOn) { sl.el.parentNode.style.display = slOn ? '' : 'none'; chEl.style.display = chOn ? '' : 'none'; btn.style.display = btOn ? '' : 'none'; }
  function redraw() { [step1, step2, step3, step4, step5][cur](); }

  /* ---------- steps ---------- */
  var P = [0.82, 0.13], EPS = [-1.3, 1.55];
  function step1() {
    dyn.textContent = ''; controls(false, false, false);
    dataCloud(40);
    s('circle', { cx: X(P[0]), cy: Y(P[1]), r: 6, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn);
    T(dyn, X(P[0]) + 10, Y(P[1]) + 22, '一張觸覺圖', 'lab');
    info5('觸覺圖 ＝ 平面上的一個點', '玩具：只有 2 格（食指尖、拇指尖）', '黃點雲：本站合成的玩具資料', '真實的觸覺圖每隻手 217 格，', '是 217 維空間裡的一個點（論文數字）');
    setHand(P); handCap.textContent = '這兩格的顏色＝黃色大點 P';
  }
  function step2() {
    dyn.textContent = ''; controls(true, false, false);
    dataCloud(40);
    DD.line(dyn, X(P[0]), Y(P[1]), X(EPS[0]), Y(EPS[1]), C.soft, 1.5, '5 4');
    s('circle', { cx: X(P[0]), cy: Y(P[1]), r: 6, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn);
    s('circle', { cx: X(EPS[0]), cy: Y(EPS[1]), r: 6, fill: C.purple, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn);
    T(dyn, X(P[0]) + 10, Y(P[1]) + 22, 'P：一張觸覺圖', 'lab');
    tint(T(dyn, X(EPS[0]) + 10, Y(EPS[1]) - 10, 'ε：雜訊', 'lab'), C.purple);
    var ps = [(1 - sv) * P[0] + sv * EPS[0], (1 - sv) * P[1] + sv * EPS[1]], u = [EPS[0] - P[0], EPS[1] - P[1]];
    DD.arrow(svg, dyn, X(ps[0]), Y(ps[1]), X(ps[0] + 0.35 * u[0]), Y(ps[1] + 0.35 * u[1]), C.teal, 2.6);
    s('circle', { cx: X(ps[0]), cy: Y(ps[1]), r: 6, fill: C.blue, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn);
    /* near s = 0 the P_s dot sits on P: put its label on the other side so the two labels never collide */
    if (sv < 0.2) T(dyn, X(ps[0]) - 12, Y(ps[1]) + 20, sv < 0.005 ? 'P_s = P' : 'P_s', 'lab', 'end');
    else T(dyn, X(ps[0]) + 12, Y(ps[1]) + 20, 'P_s', 'lab');
    info5('訓練：沿直線學方向', 'P_s = (1 − s)·P + s·ε', 'u = ε − P（綠箭頭，訓練目標）', '目前 s = ' + sv.toFixed(2) + '；s = 0 是觸覺圖，s = 1 是純雜訊', '模型看 P_s、s 和畫面條件 c，猜 u');
    setHand(ps); handCap.textContent = '這兩格的顏色＝藍點 P_s';
  }
  function step3() {
    dyn.textContent = ''; controls(true, true, false);
    dataCloud(40);
    var i, j, g = s('g', {}, dyn);
    for (i = 0; i < 13; i++) for (j = 0; j < 13; j++) {
      var x = -2.4 + i * 0.4, y = -2.4 + j * 0.4, v = vel(x, y, sv), dx = -v[0], dy = -v[1];
      var len = Math.sqrt(dx * dx + dy * dy) * K * 0.18, sc = len > 22 ? 22 / len : 1;
      if (len < 1) continue;
      DD.arrow(svg, g, X(x), Y(y), X(x + dx * 0.18 * sc), Y(y + dy * 0.18 * sc), 'rgba(92,208,179,0.85)', 1.4);
    }
    s('circle', { cx: X(P[0]), cy: Y(P[1]), r: 6, fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.5 }, dyn);
    T(dyn, X(P[0]) + 10, Y(P[1]) + 22, 'P（固定示例）', 'lab');
    info5('解析算出的示意速度場', '每個位置都有一個前進方向', '箭頭＝生成時往哪走（−v）', 's = ' + sv.toFixed(2) + '；本站只取不加權速度 MSE，可直接算', '論文另加接觸加權、L1、TV，用神經網路學');
    setHand(P); handCap.textContent = '這兩格＝固定示例 P（不隨 s 移動）';
  }
  function inPlot(p) { return Math.abs(p[0]) <= R && Math.abs(p[1]) <= R; }
  function trajDraw(ps, upto, track) {
    var g = s('g', {}, dyn), gc = s('g', { 'clip-path': 'url(#flow-plotclip)' }, g);
    ps.forEach(function (path, pi) {
      var d = '', n = Math.floor(upto), f = upto - n, i;
      for (i = 0; i <= Math.min(n, 8); i++) d += (i ? 'L' : 'M') + X(path[i][0]).toFixed(1) + ',' + Y(path[i][1]).toFixed(1);
      var end = path[Math.min(n, 8)];
      if (n < 8) { end = [DD.lerp(path[n][0], path[n + 1][0], f), DD.lerp(path[n][1], path[n + 1][1], f)]; d += 'L' + X(end[0]).toFixed(1) + ',' + Y(end[1]).toFixed(1); }
      var hi = track && pi === 0;   /* the sample whose values the hand panel shows */
      s('path', { d: d, fill: 'none', stroke: hi ? C.yellow : 'rgba(88,196,221,0.8)', 'stroke-width': hi ? 3 : 1.6 }, gc);
      var p0 = path[0];
      if (inPlot(p0)) s('circle', { cx: X(p0[0]), cy: Y(p0[1]), r: 3.5, fill: C.purple }, g);
      else s('circle', { cx: X(DD.clamp(p0[0], -R, R)), cy: Y(DD.clamp(p0[1], -R, R)), r: 4.5, fill: 'none', stroke: C.purple, 'stroke-width': 2 }, g);
      s('circle', { cx: X(end[0]), cy: Y(end[1]), r: hi ? 6 : 4.5, fill: hi ? C.yellow : C.blue, stroke: '#0d1117', 'stroke-width': 1.2 }, gc);
    });
    return g;
  }
  function step4() {
    dyn.textContent = ''; controls(false, true, true);
    dataCloud(40);
    var ps = paths(seed), layer = s('g', {}, dyn); outNote(ps);
    handCap.textContent = '這兩格的顏色＝黃點（追蹤的樣本）';
    info5('生成：從雜訊走回觸覺圖', '紫點 8 個雜訊 → 藍點走到 s = 0', '每步 P ← P − (1/8)·v，共 8 步', '8 個樣本、8 步是論文設定；黃線＝追蹤的樣本', '');
    st.anim(2400, function (t) {
      layer.textContent = '';
      var g = trajDraw(ps, t * 8, true); layer.appendChild(g);
      /* same interpolation as trajDraw, so the readout is exactly the yellow dot */
      var tt = t * 8, n = Math.min(Math.floor(tt), 8), pa = ps[0];
      setHand(n < 8 ? [DD.lerp(pa[n][0], pa[n + 1][0], tt - n), DD.lerp(pa[n][1], pa[n + 1][1], tt - n)] : pa[8]);
      L5.textContent = '右側手指＝黃點（第 1 個樣本），已完成 ' + n + '/8 步，s ≈ ' + (1 - tt / 8).toFixed(2);
    });
  }
  function step5() {
    dyn.textContent = ''; controls(false, true, true);
    dataCloud(40);
    var ps = paths(seed); trajDraw(ps, 8); outNote(ps);
    var avg = [0, 0]; ps.forEach(function (p) { avg[0] += p[8][0] / 8; avg[1] += p[8][1] / 8; });
    var ax = X(avg[0]), ay = Y(avg[1]), star = '', i;
    for (i = 0; i < 10; i++) { var rr = i % 2 ? 5 : 12, an = -Math.PI / 2 + i * Math.PI / 5; star += (i ? 'L' : 'M') + (ax + rr * Math.cos(an)).toFixed(1) + ',' + (ay + rr * Math.sin(an)).toFixed(1); }
    s('path', { d: star + 'Z', fill: C.yellow, stroke: '#0d1117', 'stroke-width': 1.2 }, dyn);
    /* below the star when it sits high, so it never runs into the plot's 0～1 range label */
    tint(T(dyn, ax + 14, avg[1] > 0.6 ? ay + 26 : ay - 12, '8 個的平均', 'lab'), C.yellow);
    var spread = 0; ps.forEach(function (p) { spread = Math.max(spread, Math.hypot(p[8][0] - avg[0], p[8][1] - avg[1])); });
    /* narrate the actual draw: count which cluster each of the 8 samples ended nearest to */
    var nI = 0; ps.forEach(function (p) { var e = p[8]; if (Math.hypot(e[0] - M1[0], e[1] - M1[1]) <= Math.hypot(e[0] - M2[0], e[1] - M2[1])) nI++; });
    var line3 = !mode ? '樣本擠在同一個答案附近，平均也在那裡'
      : (nI === 0 || nI === 8) ? '這次 8 個都落在同一群，平均就在那一群附近'
      : '這次 ' + nI + ' 個在食指群、' + (8 - nI) + ' 個在拇指群，平均落在兩群之間';
    info5('平均 8 個樣本 → 最後的預測', '平均：食指 ' + avg[0].toFixed(2) + '、拇指 ' + avg[1].toFixed(2), line3,
      '樣本離平均最遠 ' + spread.toFixed(2) + '（本玩具算的）', '論文沒有分析平均的影響，這裡只示範數學效果');
    setHand(avg); handCap.textContent = '這兩格的顏色＝星號（8 個的平均）';
  }
  function outNote(ps) {
    var k = ps.filter(function (p) { return !inPlot(p[0]); }).length;
    if (!k) return;
    var t = T(dyn, X0 + SZ - 8, Y0 + 18, '空心圈：' + k + ' 個起點在圖外，畫在邊上', 'sm', 'end');
    t.style.paintOrder = 'stroke'; t.style.stroke = '#11161d'; t.style.strokeWidth = '4px'; t.style.strokeLinejoin = 'round'; tint(t, C.purple);
  }

  st.stepper([
    { say: '先把問題縮小：假設觸覺圖只有兩格（食指尖、拇指尖），每一張觸覺圖就是平面上的一個點。真正的觸覺圖每隻手 217 格，是很高維空間裡的一個點。這一節全部是本站的示意玩具，黃點是本站合成的資料。', enter: function () { cur = 0; step1(); } },
    { say: '訓練：拿一張觸覺圖 P 和一團雜訊 ε，連一條直線。在線上挑一個時間 s 的點 P_s = (1−s)P + sε，要模型猜這裡的速度 u = ε − P，也就是直線的方向。拖動滑桿改變 s。', enter: function () { cur = 1; sl.set(0.5); } },
    { say: '很多組 (P, ε) 一起訓練，目標是學到一整片速度場：平面上每個位置、每個時間 s，都知道該往哪裡走。這裡的箭頭不是訓練出來的，而是本站對「不加權速度 MSE」直接算出的理想解；論文的損失還有接觸加權、L1 和總變異項。', enter: function () { cur = 2; sl.set(0.5); } },
    { say: '生成：從 8 個隨機雜訊點出發，從 s = 1 走到 s = 0，每次沿速度場走一小步，共 8 步（尤拉法）。論文就是 8 個樣本、各走 8 步。黃線是右側手指追蹤的那一個樣本，數值會隨步數更新。', enter: function () { cur = 3; step4(); } },
    { say: '論文把 8 個樣本平均，當作最後的預測。切換下方的選項：畫面清楚時，8 個樣本落在同一個答案附近；畫面模糊、有兩種可能時，樣本可能分成兩群，平均就落在兩群之間，位置看各群抽到幾個；也可能剛好全落在同一群。按「重新抽」看看。論文沒有分析平均的影響，這裡只示範平均的數學效果。', enter: function () { cur = 4; step5(); } }
  ]);
});
