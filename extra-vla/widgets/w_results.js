/* results: the paper's Table 1 (successes out of 20 per cell). Bars and counts are the paper's; the whiskers
 * (Clopper–Pearson 95 % CI) and the p-values (two-sided Fisher exact, no multiple-comparison correction) are
 * recomputed here — tools/test_widget_stats.mjs checks this code against scipy. */
DD.register('results', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }

  /*STATS-BEGIN*/
  function ddStats() {
    var LF = [0];
    function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
    function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
    /* two-sided Fisher exact test of a/n1 vs b/n2: sum of hypergeometric probabilities <= the observed one */
    function fisher(a, n1, b, n2) {
      var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
      var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
      for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
      return Math.min(1, p);
    }
    function cdf(k, n, p) {   /* P(X <= k), X ~ Bin(n, p) */
      if (k < 0) return 0; if (k >= n) return 1;
      if (p <= 0) return 1; if (p >= 1) return 0;
      var s = 0, i, la = Math.log(p), lb = Math.log(1 - p);
      for (i = 0; i <= k; i++) s += Math.exp(lch(n, i) + i * la + (n - i) * lb);
      return Math.min(1, s);
    }
    /* p in [0,1] where f(p) = 0.025; f monotone (inc = increasing) */
    function root25(f, inc) {
      var a = 0, b = 1, i, m;
      for (i = 0; i < 60; i++) { m = (a + b) / 2; if ((f(m) < 0.025) === inc) a = m; else b = m; }
      return (a + b) / 2;
    }
    /* Clopper–Pearson exact 95 % interval for k successes in n trials */
    function cp(k, n) {
      var lo = k === 0 ? 0 : root25(function (p) { return 1 - cdf(k - 1, n, p); }, true);   /* P(X >= k) */
      var hi = k === n ? 1 : root25(function (p) { return cdf(k, n, p); }, false);          /* P(X <= k) */
      return [lo, hi];
    }
    function fmtP(p) {
      if (p >= 0.9995) return 'p = 1';
      if (p < 0.001) return 'p < 0.001';
      if (p < 0.01) return 'p = ' + p.toFixed(4);
      return 'p = ' + p.toFixed(3);
    }
    return { fisher: fisher, cp: cp, fmtP: fmtP };
  }
  /*STATS-END*/
  var S = ddStats();

  var DATA = {
    kuka: { name: 'KUKA iiwa', tasks: ['插頭', 'USB', '按鈕', '拔插頭（雙臂）'],
      pi05: { b: [7, 7, 12, 6], e: [15, 20, 15, 18] }, ta: { b: [12, 18, 6, 16], e: [15, 20, 13, 20] },
      fj: { b: [13, 10, 9, 9], e: [18, 17, 14, 15] }, fw: { b: [11, 10, 8, 9], e: [16, 19, 13, 15] },
      shared: { b: [8, 8, 9, 11], e: [16, 18, 12, 15], e2: [15, 17, 12, 18] } },
    ur5e: { name: 'UR5e', tasks: ['插頭', '按鈕'],
      pi05: { b: [9, 8], e: [16, 17] }, ta: { b: [12, 13], e: [18, 15] }, fw: { b: [15, 16], e: [18, 18] } }
  };
  var VLA = [
    { v: 'pi05', label: 'π0.5', note: { kuka: 'π0.5 本身不讀力矩；加 ExTra 後，估計外力矩只進殘差。', ur5e: 'π0.5 本身不讀力矩；加 ExTra 後，估計外力矩只進殘差。' } },
    { v: 'ta', label: 'TA-VLA', note: { kuka: 'TA-VLA 由論文重新實作（保留原作釋出的 π0 骨幹）。指令訓練基線讀 iiwa 關節力矩感測器算出的外部關節力矩；加 ExTra 後，它自己的力矩輸入也換成估計外力矩。',
                                        ur5e: 'TA-VLA 由論文重新實作（保留原作釋出的 π0 骨幹）。在 UR5e 上，指令訓練基線讀的是馬達電流（和原作相同，不是專用感測器）；加 ExTra 後改讀估計外力矩。' } },
    { v: 'fj', label: 'FACT (Joint)', note: { kuka: 'FACT 由論文重新實作。Joint 版的指令訓練基線讀感測器量到的外部關節力矩；加 ExTra 後改讀估計外力矩。' } },
    { v: 'fw', label: 'FACT (Wrench)', note: { kuka: 'Wrench 版讀末端力與力矩（wrench）。iiwa 上，指令訓練基線由感測器外部關節力矩換算；加 ExTra 後改由估計外力矩換算。',
                                               ur5e: 'Wrench 版讀末端力與力矩（wrench）。UR5e 上，指令訓練基線直接讀腕上力／力矩感測器（和原作相同）；加 ExTra 後改由估計外力矩換算。它是 UR5e 上最強的指令訓練基線。' } },
    { v: 'shared', label: '共用 π0.5', note: { kuka: '一個 π0.5 同時完整微調四個 KUKA 任務（從語言指令分辨任務），不讀力矩；基線是指令版，ExTra 用同樣做法訓練的到達版。共用殘差「稍好」其實只多 1 次（62 對 61）。' } }
  ];
  var state = { robot: 'kuka', vla: 0 };

  var BASE = 300, TOP = 78, PX = (BASE - TOP) / 100, X0 = 96, X1 = 884;
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function yv(p) { return BASE - p * PX; }
  var COL = { b: '#9a7b5c', e: C.green, e2: C.teal };

  function draw() {
    clear();
    var R = DATA[state.robot], V = VLA[state.vla], d = R[V.v];
    /* legend */
    var series = V.v === 'shared' ? [['b', '共用 π0.5（指令版）'], ['e', '共用 π0.5（到達版）＋各任務殘差'], ['e2', '共用 π0.5（到達版）＋共用殘差']] : [['b', '指令訓練（原本的做法）'], ['e', '＋ExTra']];
    var lx = 20;
    series.forEach(function (sr) {
      s('rect', { x: lx, y: 18, width: 14, height: 14, rx: 3, fill: COL[sr[0]] }, root);
      var t = tint(T(root, lx + 20, 30, sr[1], 'sm'), C.soft); lx += 20 + t.getComputedTextLength() + 22;
    });
    DD.line(root, lx, 25, lx + 18, 25, C.ink, 1.5); DD.line(root, lx + 9, 18, lx + 9, 32, C.ink, 1.5);
    T(root, lx + 26, 30, '＝95% 信賴區間（本站）', 'sm');
    T(root, 880, 52, R.name + '・每格 20 次', 'sm', 'end');
    [0, 25, 50, 75, 100].forEach(function (v) { DD.line(root, X0 - 6, yv(v), X1, yv(v), C.line, 1, v ? '3 5' : null); T(root, X0 - 12, yv(v) + 4, v + '%', 'tk', 'end'); });
    if (!d) {
      T(root, (X0 + X1) / 2, 190, 'UR5e 上沒有評估這個組合（論文表 1 標「–」）', 'lab', 'middle');
      st.say(V.label + '：UR5e 上沒有評估。UR5e 只測了插頭和按鈕兩個任務，比較了 π0.5、TA-VLA、FACT (Wrench)。');
      return;
    }
    var keys = V.v === 'shared' ? ['b', 'e', 'e2'] : ['b', 'e'];
    var groups = R.tasks.map(function (t, i) { var o = { name: t, n: 20 }; keys.forEach(function (k) { o[k] = d[k][i]; }); return o; });
    var tot = { name: '合計', n: 20 * R.tasks.length }; keys.forEach(function (k) { tot[k] = sum(d[k]); });
    groups.push(tot);
    var GW = (X1 - X0) / groups.length, BW = keys.length === 3 ? 34 : 46, GAP = 8;
    var bars = [];
    groups.forEach(function (g, gi) {
      var cx = X0 + GW * (gi + 0.5), last = gi === groups.length - 1;
      if (last) DD.line(root, X0 + GW * gi, TOP - 10, X0 + GW * gi, BASE + 70, C.line, 1, '2 4');
      keys.forEach(function (k, j) {
        var x = cx + (j - (keys.length - 1) / 2) * (BW + GAP), p = 100 * g[k] / g.n, ci = S.cp(g[k], g.n);
        var r = s('rect', { x: x - BW / 2, y: BASE, width: BW, height: 0, rx: 3, fill: COL[k] }, root);
        var w = s('g', { opacity: 0 }, root);
        DD.line(w, x, yv(100 * ci[0]), x, yv(100 * ci[1]), C.ink, 1.4);
        DD.line(w, x - 6, yv(100 * ci[0]), x + 6, yv(100 * ci[0]), C.ink, 1.4);
        DD.line(w, x - 6, yv(100 * ci[1]), x + 6, yv(100 * ci[1]), C.ink, 1.4);
        T(w, x, yv(100 * ci[1]) - 6, (p % 1 ? p.toFixed(1) : String(p)) + '%', 'tk', 'middle').style.fill = C.yellow;
        bars.push({ r: r, w: w, p: p });
      });
      tint(T(root, cx, BASE + 20, g.name, last ? 'hd' : 'lab', 'middle'), C.soft);
      var cnt = g.b + ' → ' + g.e + '（/' + g.n + '）';
      if (keys.length === 3) cnt = g.b + ' → ' + g.e + '｜' + g.e2 + '（/' + g.n + '）';
      T(root, cx, BASE + 38, cnt, 'tk', 'middle').style.fill = C.yellow;
      keys.slice(1).forEach(function (k, j) {
        var p = S.fisher(g[k], g.n, g.b, g.n), sig = p < 0.05;
        var t = T(root, cx, BASE + 56 + j * 17, (keys.length === 3 ? (k === 'e' ? '各：' : '共：') : '') + S.fmtP(p), 'sm', 'middle');
        t.style.fill = sig ? C.green : C.mute;
      });
    });
    T(root, 20, 404, '綠色 p：和指令訓練相比 p < 0.05；灰色：未達。雙尾 Fisher，本站用表 1 次數重算，未校正多重比較。', 'sm');
    T(root, 20, 424, '區間：Clopper–Pearson（本站）。合計欄把各任務次數加總，區間假設各任務成功率相同，只是簡化參考。', 'sm');
    var a = sum(d.b), b = sum(d.e), n = 20 * R.tasks.length, pT = S.fisher(b, n, a, n);
    var head = V.label + ' 在 ' + R.name + '：指令訓練 ' + a + '/' + n + '（' + (100 * a / n).toFixed(1) + '%）→ ';
    if (V.v === 'shared') head += '各任務殘差 ' + b + '/' + n + '（' + (100 * b / n).toFixed(1) + '%）、共用殘差 ' + sum(d.e2) + '/' + n + '（' + (100 * sum(d.e2) / n).toFixed(1) + '%）。';
    else head += '加 ExTra ' + b + '/' + n + '（' + (100 * b / n).toFixed(1) + '%），合計 ' + S.fmtP(pT) + '（本站重算）。';
    st.say(head + V.note[state.robot]);
    st.anim(700, function (t) {
      bars.forEach(function (o) { var h = Math.max(o.p * PX * t, 1.5); DD.set(o.r, { y: (BASE - h).toFixed(1), height: h.toFixed(1) }); o.w.setAttribute('opacity', t >= 1 ? 1 : 0); });
    });
  }

  var wrap = DD.h('div', '', null);
  wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 22px;margin:0 4px 10px';
  var chR = st.choice({ label: '機器人', items: [{ label: 'KUKA iiwa（4 任務）', value: 'kuka' }, { label: 'UR5e（2 任務）', value: 'ur5e' }], onpick: function (v) { state.robot = v; st.stopAll(); draw(); } });
  var chV = st.choice({ label: 'VLA', items: VLA.map(function (o, i) { return { label: o.label, value: i }; }), onpick: function (v) { state.vla = v; st.stopAll(); draw(); } });
  Array.prototype.forEach.call(st.bar.querySelectorAll('.dd-choice'), function (el) { wrap.appendChild(el); });
  st.root.insertBefore(wrap, st.svg.parentNode);
  draw();
});
