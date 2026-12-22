/* results: the paper's Fig. 6 bar values (20 trials per bar). The bars are the paper's numbers (yellow);
 * the p-values under them are recomputed here with a two-sided Fisher exact test from the bar heights (k = % / 5).
 * Where the paper's figure shows a different star than the recomputed p gives, a small red tag says so. */
DD.register('results', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;

  /*STATS-BEGIN*/
  function ddStats() {
    var LF = [0];
    function lf(n) { while (LF.length <= n) LF.push(LF[LF.length - 1] + Math.log(LF.length)); return LF[n]; }
    function lch(n, k) { return lf(n) - lf(k) - lf(n - k); }
    /* two-sided Fisher exact test, a/n1 vs b/n2 successes: sum of the hypergeometric probabilities
       that are <= the observed one (relative tolerance 1e-7, as scipy does) */
    function fisher(a, n1, b, n2) {
      var K = a + b, lo = Math.max(0, K - n2), hi = Math.min(n1, K), den = lch(n1 + n2, K);
      var pobs = Math.exp(lch(n1, a) + lch(n2, b) - den) * (1 + 1e-7), p = 0, x, q;
      for (x = lo; x <= hi; x++) { q = Math.exp(lch(n1, x) + lch(n2, K - x) - den); if (q <= pobs) p += q; }
      return Math.min(1, p);
    }
    /* Binomial(n, pr) pmf as an array 0..n */
    function binom(n, pr) {
      var out = new Float64Array(n + 1), k;
      if (pr <= 0) { out[0] = 1; return out; }
      if (pr >= 1) { out[n] = 1; return out; }
      var la = Math.log(pr), lb = Math.log(1 - pr);
      for (k = 0; k <= n; k++) out[k] = Math.exp(lch(n, k) + k * la + (n - k) * lb);
      return out;
    }
    /* p-value matrix for n vs n trials: M[y * (n + 1) + x] = Fisher p of y/n vs x/n.
       One hypergeometric pmf per column total K serves every cell on that anti-diagonal. */
    function pmatrix(n) {
      var m = n + 1, M = new Float64Array(m * m), K, lo, hi, den, q, y, z, p, th;
      for (K = 0; K <= 2 * n; K++) {
        lo = Math.max(0, K - n); hi = Math.min(n, K); den = lch(2 * n, K); q = [];
        for (y = lo; y <= hi; y++) q.push(Math.exp(lch(n, y) + lch(n, K - y) - den));
        for (y = lo; y <= hi; y++) {
          th = q[y - lo] * (1 + 1e-7); p = 0;
          for (z = 0; z < q.length; z++) if (q[z] <= th) p += q[z];
          M[y * m + (K - y)] = Math.min(1, p);
        }
      }
      return M;
    }
    /* probability that the test says p < alpha when the true rates are A (rows, y) and B (columns, x) */
    function power(n, A, B, M, alpha) {
      var m = n + 1, pa = binom(n, A), pb = binom(n, B), s = 0, y, x;
      alpha = alpha || 0.05; M = M || pmatrix(n);
      for (y = 0; y <= n; y++) for (x = 0; x <= n; x++) if (M[y * m + x] < alpha) s += pa[y] * pb[x];
      return s;
    }
    function stars(p) { return p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : 'ns'; }
    function fmtP(p) {
      if (p >= 0.9999) return 'p = 1';
      if (p < 0.001) return 'p < 0.001';
      return 'p = ' + p.toPrecision(2);
    }
    return { fisher: fisher, binom: binom, pmatrix: pmatrix, power: power, stars: stars, fmtP: fmtP };
  }
  /*STATS-END*/
  var S = ddStats();

  /* ---------- data (paper Fig. 6, % of 20 trials) ---------- */
  var METHODS = [
    { name: '人工擺最佳位置', sub: '每個任務由人重選', col: '#f2b8c0' },
    { name: 'SensorPerch', sub: '', col: C.red },
    { name: '停用雲台', sub: '（鏡頭垂直吸附面）', col: C.orange },
    { name: '隨機可吸位置', sub: '', col: '#e3bd4f' },
    { name: '只用手腕相機', sub: '', col: '#efe6b4' },
    { name: '固定第三人稱相機', sub: '（看整個環境）', col: '#a9a3c9' }
  ];
  var TASKS = [
    { key: 'pot', name: '鍋子溢出', grp: 0, v: [85, 80, 30, 10, 0, 0], fig: { 2: '*', 3: '**' } },
    { key: 'fall', name: '有人跌倒', grp: 0, v: [90, 90, 80, 20, 0, 25] },
    { key: 'micro', name: '微波爐火災風險', grp: 0, v: [75, 70, 45, 30, 0, 0] },
    { key: 'cup', name: '杯子掉落', grp: 0, v: [100, 100, 60, 20, 0, 10] },
    { key: 'leak', name: '漏水', grp: 0, v: [90, 80, 30, 25, 0, 0], fig: { 3: '***' } },
    { key: 'peel', name: '削皮', grp: 1, v: [85, 85, 40, 10, 0, 20], say: '停用雲台掉到 40%（p = 0.008）。' },
    { key: 'cut', name: '切', grp: 1, v: [70, 60, 20, 0, 0, 10], fig: { 5: '***' }, say: '停用雲台掉到 20%（p = 0.022）。' },
    { key: 'pour', name: '倒', grp: 1, v: [80, 80, 65, 10, 0, 0], say: '停用雲台是 65%，和 80% 的差異未達顯著。' }
  ];
  var N = 20, OURS = 1;
  var SAY = [
    '每個方法每個任務試 20 次。SensorPerch 和人工最佳位置相差 0～10 個百分點，都未達顯著——但這不足以說兩者等效（見第 9 節）。隨機位置、只用手腕相機、固定第三人稱相機都顯著較差。底下的 p 值是本站用 Fisher 精確檢定從長條高度重算的。',
    '策略任務：每個任務用 300 次示範微調 π0.5，訓練時有手腕相機和一台第三人稱相機；測試時拿掉第三人稱相機、保留手腕相機，讓 SensorPerch 自己把相機放回「像訓練時」的位置。'
  ];

  /* ---------- layout ---------- */
  var BASE = 306, TOP = 72, PX = (BASE - TOP) / 100, SLOT = 132, X0 = 114, BW = 64;
  function cx(i) { return X0 + i * SLOT + SLOT / 2; }

  var title = T(svg, 20, 28, '', 'hd');
  T(svg, 880, 28, '論文圖 6：每個方法 20 次', 'sm', 'end');
  /* axis */
  [0, 25, 50, 75, 100].forEach(function (v) {
    var y = BASE - v * PX;
    DD.line(svg, X0 - 8, y, 886, y, C.line, 1, v ? '3 5' : null);
    T(svg, X0 - 14, y + 4, v + '%', 'tk', 'end');
  });
  T(svg, X0 - 14, TOP - 20, '成功率', 'sm', 'end');

  var bars = METHODS.map(function (m, i) {
    var x = cx(i);
    var rect = s('rect', { x: x - BW / 2, y: BASE, width: BW, height: 0, rx: 3, fill: m.col }, svg);
    var val = T(svg, x, BASE - 8, '', 'num', 'middle');
    var name = T(svg, x, BASE + 22, m.name, i === OURS ? 'hd' : 'lab', 'middle');
    if (i === OURS) name.style.fill = C.red;
    if (m.sub) T(svg, x, BASE + 39, m.sub, 'sm', 'middle');
    var cnt = T(svg, x, BASE + 56, '', 'tk', 'middle');
    var pv = T(svg, x, BASE + 78, '', 'lab', 'middle');
    var stx = T(svg, x, BASE + 99, '', 'lab', 'middle');
    var tag = s('g', {}, svg);
    var tagR = s('rect', { x: x - 50, y: BASE + 107, width: 100, height: 21, rx: 5, fill: 'rgba(252,98,85,0.12)', stroke: C.red, 'stroke-width': 1.2 }, tag);
    var tagT = T(tag, x, BASE + 122, '', 'sm', 'middle');
    tagT.style.fill = C.red;
    return { rect: rect, val: val, cnt: cnt, pv: pv, stx: stx, tag: tag, tagR: tagR, tagT: tagT, h: 0 };
  });
  T(svg, cx(OURS), BASE + 78, '（比較基準）', 'sm', 'middle');
  var note = T(svg, 20, 451, '紅框：論文圖上標的星號和本站重算不同（哪條括號對哪根長條，由括號長度判斷）', 'sm');
  note.style.fill = C.red;
  T(svg, 20, 470, 'n = 20／格；*** p<0.001、** p<0.01、* p<0.05（雙尾 Fisher 精確檢定，本站重算；各比較分開計算，未做多重比較校正）', 'sm');

  function setText(task) {
    title.textContent = task.name + (task.grp ? '（配合策略）' : '（盯物體）');
    var ours = task.v[OURS] / 5, nTag = 0;
    bars.forEach(function (b, i) {
      var k = task.v[i] / 5;
      b.cnt.textContent = k + '/20';
      if (i === OURS) { b.pv.textContent = ''; b.stx.textContent = ''; b.tag.setAttribute('display', 'none'); return; }
      var p = S.fisher(ours, N, k, N), star = S.stars(p);
      b.pv.textContent = S.fmtP(p);
      b.stx.textContent = star;
      b.stx.setAttribute('class', star === 'ns' ? 'sm' : 'num');
      b.stx.style.fill = star === 'ns' ? C.mute : C.ink;
      var fig = task.fig && task.fig[i];
      if (fig && fig !== star) {
        b.tagT.textContent = '論文圖標 ' + fig;
        b.tag.removeAttribute('display'); nTag++;
        var w = b.tagT.getComputedTextLength ? b.tagT.getComputedTextLength() : 80;
        DD.set(b.tagR, { x: (cx(i) - w / 2 - 8).toFixed(1), width: (w + 16).toFixed(1) });
      } else b.tag.setAttribute('display', 'none');
    });
    if (nTag) note.removeAttribute('display'); else note.setAttribute('display', 'none');
  }
  function drawBars(from, to, t) {
    bars.forEach(function (b, i) {
      var v = DD.lerp(from[i], to[i], t), h = Math.max(v * PX, 1.5);
      DD.set(b.rect, { y: (BASE - h).toFixed(1), height: h.toFixed(1) });
      b.val.setAttribute('y', (BASE - h - 8).toFixed(1));
      b.val.textContent = to[i] + '%';   /* numbers jump to the target; only the bar height moves */
      b.h = v;
    });
  }

  function show(ti) {
    var task = TASKS[ti], from = bars.map(function (b) { return b.h; });
    st.stopAll();
    st.say(SAY[task.grp] + (task.say || ''));
    setText(task);
    st.anim(700, function (t) { drawBars(from, task.v, t); });
  }

  /* two choice groups above the picture; picking in one clears the other */
  var groups = [], wrap = DD.h('div', '', null);
  wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 22px;margin:0 4px 10px';
  [0, 1].forEach(function (g) {
    var items = [];
    TASKS.forEach(function (t, i) { if (t.grp === g) items.push({ label: t.name, value: i }); });
    var ch = st.choice({ label: g ? '配合策略' : '盯物體', items: items, initial: 0,
      onpick: function (v) { groups[1 - g].pick(-1, true); show(v); } });
    groups.push(ch);
  });
  Array.prototype.forEach.call(st.bar.querySelectorAll('.dd-choice'), function (el) { wrap.appendChild(el); });
  st.root.insertBefore(wrap, st.svg.parentNode);
  groups[1].pick(-1, true);
  show(0);
});
