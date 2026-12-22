/* torque: how external torque is estimated without a torque sensor (paper Sec. 3.4). ALL curves are a toy (示意):
 * one joint, 10 s, sampled at 100 Hz like the paper's estimator. Motor effort = gravity + inertia + friction + contact
 * + noise; an identified model (slightly wrong on purpose) predicts the non-contact part; the observer is the
 * idealised first-order response r' = K_O (tau_ext - r) that Eq. (11) reduces to when the model is exact, applied to
 * (effort - model). Paper convention: Phi*theta = K_u u + tau_ext, so the extra motor effort in contact is -tau_ext;
 * the red curve and the bottom plot therefore show -tau_ext (positive here). */
DD.register('torque', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }

  /* ---------- toy signals ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = rng(7), N = 1000, DT = 0.01, sig = { g: [], in: [], fr: [], c: [], u: [], m: [] }, i;
  function sm(x) { x = DD.clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function q5(x) { x = DD.clamp(x, 0, 1); return x * x * x * (10 - 15 * x + 6 * x * x); }
  function gauss() { var u1 = Math.max(R(), 1e-9), u2 = R(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); }
  var pos = [];
  for (i = 0; i <= N; i++) { var t = i * DT; pos.push(0.6 * q5(t / 2.5) + 0.5 * q5((t - 3) / 2.6)); }
  for (i = 0; i <= N; i++) {
    var tt = i * DT, a = i > 0 && i < N ? (pos[i + 1] - 2 * pos[i] + pos[i - 1]) / (DT * DT) : 0, v = i > 0 ? (pos[i] - pos[i - 1]) / DT : 0;
    var gr = 16 + 5 * Math.cos(1.1 * pos[i] + 0.4), inr = 9 * a, fr = 1.6 * Math.tanh(v / 0.03);
    var c = 6 * sm((tt - 6.0) / 0.6) * (1 - sm((tt - 8.2) / 0.4));
    sig.g.push(gr); sig.in.push(inr); sig.fr.push(fr); sig.c.push(c);
    sig.u.push(gr + inr + fr + c + 0.9 * gauss());
    sig.m.push(0.99 * gr + 1.05 * inr + 0.9 * fr + 0.1);   /* identified model: close, not perfect */
  }
  function observer(K) { var r = [0], n; for (n = 1; n <= N; n++) r.push(r[n - 1] + (1 - Math.exp(-K * DT)) * ((sig.u[n] - sig.m[n]) - r[n - 1])); return r; }

  /* ---------- layout ---------- */
  var X0 = 70, X1 = 630, TOPY0 = 50, TOPY1 = 210, BOTY0 = 262, BOTY1 = 404;
  function xs(n) { return X0 + (X1 - X0) * n / N; }
  function path(arr, lo, hi, y0, y1) {
    var d = '', n; for (n = 0; n <= N; n += 2) { var y = y1 - (y1 - y0) * (DD.clamp(arr[n], lo, hi) - lo) / (hi - lo); d += (n ? 'L' : 'M') + xs(n).toFixed(1) + ' ' + y.toFixed(1); }
    return d;
  }
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  var sl = st.slider({ label: '觀測器增益 K_O', min: 2, max: 60, step: 1, value: 20, fmt: function (v) { return v + ' /s'; }, oninput: function (v) { if (live) live(v); } });
  var slEl = sl.el.parentNode; slEl.style.display = 'none';
  var live = null;

  function axes(y0, y1, lo, hi, ticks, title) {
    DD.line(root, X0, y1, X1, y1, C.mute, 1);
    ticks.forEach(function (v) { var y = y1 - (y1 - y0) * (v - lo) / (hi - lo); DD.line(root, X0, y, X1, y, C.line, 1, '3 5'); T(root, X0 - 8, y + 4, String(v), 'tk', 'end'); });
    T(root, X0, y0 - 10, title, 'sm');
  }
  function contactShade(y0, y1) { s('rect', { x: xs(600), y: y0, width: xs(860) - xs(600), height: y1 - y0, fill: 'rgba(252,98,85,0.08)' }, root); }
  function top(showModel) {
    contactShade(TOPY0, TOPY1);
    axes(TOPY0, TOPY1, -5, 30, [0, 10, 20, 30], '馬達出力換算成的關節力矩（Nm，示意）');
    s('path', { d: path(sig.g, -5, 30, TOPY0, TOPY1), fill: 'none', stroke: C.purple, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, root);
    var inf = sig.in.map(function (v, n) { return v + sig.fr[n]; });
    s('path', { d: path(inf, -5, 30, TOPY0, TOPY1), fill: 'none', stroke: C.blue, 'stroke-width': 1.4 }, root);
    s('path', { d: path(sig.c, -5, 30, TOPY0, TOPY1), fill: 'none', stroke: C.red, 'stroke-width': 2.4 }, root);
    s('path', { d: path(sig.u, -5, 30, TOPY0, TOPY1), fill: 'none', stroke: C.ink, 'stroke-width': 1.3, opacity: 0.85 }, root);
    if (showModel) s('path', { d: path(sig.m, -5, 30, TOPY0, TOPY1), fill: 'none', stroke: C.yellow, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, root);
    T(root, (xs(600) + xs(860)) / 2, TOPY0 + 14, '接觸中', 'sm', 'middle').style.fill = C.red;
    [0, 2, 4, 6, 8, 10].forEach(function (sec) { T(root, xs(sec * 100), TOPY1 + 16, sec + ' s', 'tk', 'middle'); });
  }
  function legend(items, y) {
    items.forEach(function (it, k) {
      var yy = y + k * 24;
      DD.line(root, 660, yy - 4, 690, yy - 4, it[1], it[2] || 2.2, it[3] || null);
      tint(T(root, 698, yy, it[0], 'sm'), C.soft);
    });
  }

  st.stepper([
    { say: '馬達出的力，大部分不是拿來壓東西的：要撐住手臂自己的重量、讓它加速減速、克服關節摩擦。直接看關節力矩，讀數大小主要反映姿勢和動作：在這個示意裡，空中某些時刻的讀數比按壓時還大。',
      enter: function () {
        slEl.style.display = 'none'; live = null; clear(); top(false);
        legend([['馬達總出力（量得到）', C.ink, 1.3], ['其中：撐住重量', C.purple, 1.6, '6 4'], ['其中：加減速＋摩擦', C.blue, 1.4], ['其中：抵抗接觸多出的（−τ_ext）', C.red, 2.4]], 66);
        T(root, 660, 180, '一個關節、按一次的示意曲線', 'sm');
      } },
    { say: '所以先讓手臂在空中、不碰任何東西地動一段時間（iiwa 12.5 分鐘、UR5e 10.3 分鐘），用最小平方法擬合它的動力學：質量分布、轉子慣量、摩擦（包括快停下時的遲滯）、驅動增益。擬合好的模型（黃色虛線）可以算出「手臂自己動要花多少力」。這一步先看分解的直覺：總出力和黃線的差距裡，有接觸，也有模型誤差和雜訊。',
      enter: function () {
        slEl.style.display = 'none'; live = null; clear(); top(true);
        legend([['馬達總出力', C.ink, 1.3], ['模型算的「自己動要花的力」', C.yellow, 2, '7 5']], 66);
        T(root, 660, 130, '模型只在「沒接觸」的資料上擬合', 'sm');
        T(root, 660, 150, '所以它不會解釋接觸那一段', 'sm');
        T(root, 660, 180, '兩線的差距＝接觸', 'sm');
        T(root, 660, 200, '＋模型誤差＋雜訊', 'sm');
      } },
    { say: '論文不是直接相減，而是用廣義動量觀測器（式 11）：比較量到的動量 p 和「用模型與馬達出力預測的動量 p̂」，估計值 r = K_O(p − p̂)，而且 r 會回授進 p̂ 的計算，不需要量關節加速度。模型準確時，r 以一階的速度追向外力矩。下圖只模擬這個理想的一階響應（示意）：增益大，跟得快，但雜訊和模型誤差也一起進來。',
      enter: function () {
        slEl.style.display = ''; clear(); top(true);
        contactShade(BOTY0, BOTY1);
        axes(BOTY0, BOTY1, -2, 8, [0, 4, 8], '−τ_ext（Nm，示意）：紅＝真實　橘＝估計 −r（理想一階響應示意）');
        s('path', { d: path(sig.c, -2, 8, BOTY0, BOTY1), fill: 'none', stroke: C.red, 'stroke-width': 2.4 }, root);
        var est = s('path', { d: '', fill: 'none', stroke: C.orange, 'stroke-width': 1.8 }, root);
        legend([['馬達總出力', C.ink, 1.3], ['模型（自己動要花的力）', C.yellow, 2, '7 5'], ['真實 −τ_ext', C.red, 2.4], ['估計 −r（一階響應示意）', C.orange, 1.8]], 66);
        T(root, 660, 178, '觀測器（式 11）', 'lab');
        tint(T(root, 660, 200, 'r = K_O (p − p̂)', 'num'), C.yellow).style.fontSize = '13px';
        T(root, 660, 222, 'p̂ 由模型＋馬達出力＋r 積分', 'sm');
        T(root, 660, 242, '模型準確時：dr/dt = K_O(τ_ext − r)', 'sm');
        T(root, 660, 290, '時間常數 1/K_O', 'sm');
        var lag = T(root, 660, 312, '', 'lab');
        T(root, 660, 340, '空中（0.5–5 s）的雜訊', 'sm');
        var nz = T(root, 660, 362, '', 'lab');
        T(root, 660, 392, '數字都只是這個示意', 'sm');
        live = function (K) {
          var r = observer(K), ss = 0, n;
          est.setAttribute('d', path(r, -2, 8, BOTY0, BOTY1));
          for (n = 50; n < 500; n++) ss += r[n] * r[n];
          lag.textContent = Math.round(1000 / K) + ' ms';
          nz.textContent = 'RMS ≈ ' + Math.sqrt(ss / 450).toFixed(2) + ' Nm';
        };
        sl.set(20);
      } }
  ]);
  st.bar.appendChild(slEl);
});
