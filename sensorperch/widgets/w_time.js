/* time: the paper's Fig. 8 latencies (mean ± sd). Scene reconstruction (once per environment) sits on its own
 * broken axis; the per-decision steps share a 0–30 s axis. Each row starts at 0 — the rows are not summed,
 * because the paper does not say whether scoring runs once per round or once in total. */
DD.register('time', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, col) { el.style.fill = col; return el; }

  var LX = 20, AX = 262, AW = 560, SMAX = 30, PX = AW / SMAX;
  function xs(t) { return AX + t * PX; }

  T(svg, LX, 24, '論文圖 8：每一步要花多久（平均 ± 標準差）', 'sm');

  /* ---------- scene reconstruction: broken axis ---------- */
  var RY = 52, BH = 16;
  T(svg, LX, RY + 4, '場景重建', 'lab');
  T(svg, LX, RY + 21, '每個環境只做一次', 'sm');
  var BRK = xs(17), BRK2 = xs(19.5), REND = xs(24);
  s('rect', { x: AX, y: RY - BH / 2 + 2, width: BRK - AX, height: BH, rx: 3, fill: C.purple }, svg);
  s('rect', { x: BRK2, y: RY - BH / 2 + 2, width: REND - BRK2, height: BH, rx: 3, fill: C.purple }, svg);
  function zig(x, y0, y1) {
    var d = 'M' + x + ' ' + y0, k, n = 4, h = (y1 - y0) / n;
    for (k = 1; k <= n; k++) d += ' L' + (x + (k % 2 ? 5 : 0)) + ' ' + (y0 + k * h);
    return d;
  }
  [BRK, BRK2].forEach(function (x) { s('path', { d: zig(x - 2, RY - BH / 2 - 2, RY + BH / 2 + 6), fill: 'none', stroke: C.soft, 'stroke-width': 1.6 }, svg); });
  /* whisker ± 2.31 s on the far side of the break (same px/s scale) */
  var rw = 2.31 * PX;
  DD.line(svg, REND - rw, RY + 2, REND + rw, RY + 2, C.ink, 1.5);
  DD.line(svg, REND - rw, RY - 4, REND - rw, RY + 8, C.ink, 1.5);
  DD.line(svg, REND + rw, RY - 4, REND + rw, RY + 8, C.ink, 1.5);
  T(svg, REND + rw + 10, RY + 7, '369.2 ± 2.3 s', 'num');
  T(svg, REND + rw + 10, RY + 26, '≈ 6 分鐘', 'sm');
  T(svg, (BRK + BRK2) / 2 + 2, RY + 30, '軸截斷', 'sm', 'middle');

  /* ---------- per-decision steps on a 0–30 s axis ---------- */
  var HY = 108;
  T(svg, LX, HY, '每次決定換位置', 'hd');
  T(svg, AX, HY, '0–30 秒軸；每一列各自從 0 起算，不相加', 'sm');
  var ROWS = [
    { name: '① 抽樣', sub: '圖 8 分項', m: 0.02, sd: 0.01, col: C.blue, val: '0.02 ± 0.01 s' },
    { name: '② 合成畫面', sub: '圖 8 分項', m: 0.91, sd: 0.06, col: C.blue, val: '0.91 ± 0.06 s' },
    { name: '③ 打分數', sub: '', m: 7.95, sd: 0.94, col: C.teal, val: '' },
    { name: '④ 拔下再裝上', sub: '機器人實際動手', m: 12.53, sd: 3.40, col: C.orange, val: '12.53 ± 3.40 s' }
  ];
  var Y0 = 136, ROWY = [Y0, Y0 + 34, Y0 + 88, Y0 + 124];
  var rowEls = ROWS.map(function (r, i) {
    var y = ROWY[i];
    var nm = T(svg, LX, y + 5, r.name, 'lab');
    var sub = T(svg, LX + nm.getComputedTextLength() + 8, y + 5, r.sub, 'sm');
    var rect = s('rect', { x: AX, y: y - BH / 2, width: 0, height: BH, rx: 3, fill: r.col }, svg);
    var wl = DD.line(svg, 0, y, 0, y, C.ink, 1.5), w0 = DD.line(svg, 0, y - 6, 0, y + 6, C.ink, 1.5), w1 = DD.line(svg, 0, y - 6, 0, y + 6, C.ink, 1.5);
    var val = T(svg, 0, y + 5, r.val, 'num');
    return { rect: rect, wl: wl, w0: w0, w1: w1, val: val, sub: sub, y: y, m: r.m, sd: r.sd };
  });
  function place(e, m, sd) {
    var w = Math.max(m * PX, 2), a = xs(Math.max(m - sd, 0)), b = xs(m + sd);
    e.rect.setAttribute('width', w.toFixed(1));
    DD.set(e.wl, { x1: a, x2: b }); DD.set(e.w0, { x1: a, x2: a }); DD.set(e.w1, { x1: b, x2: b });
    var showW = sd * PX > 1.5;
    [e.wl, e.w0, e.w1].forEach(function (l) { l.setAttribute('display', showW ? 'inline' : 'none'); });
    e.val.setAttribute('x', (Math.max(b, xs(m) + 2) + 10).toFixed(1));
  }
  ROWS.forEach(function (r, i) { place(rowEls[i], r.m, r.sd); });

  /* dashed bracket: three rounds of sampling + synthesis (site's extrapolation) */
  var BY = Y0 + 64, B3 = xs(3 * 0.93);
  s('path', { d: 'M' + AX + ' ' + (BY - 8) + ' V' + BY + ' H' + B3 + ' V' + (BY - 8), fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, svg);
  T(svg, B3 + 10, BY + 4, '若兩項皆為每輪，三輪約 2.79 s（本站推算；正文寫每輪合計 0.91 s）', 'sm');

  /* axis */
  var AY = ROWY[3] + 24;
  DD.line(svg, AX, AY, xs(SMAX), AY, C.mute, 1.2);
  for (var t = 0; t <= SMAX; t += 5) {
    DD.line(svg, xs(t), AY, xs(t), AY + 5, C.mute, 1);
    DD.line(svg, xs(t), Y0 - 12, xs(t), AY, C.line, 1, '2 5');
    T(svg, xs(t), AY + 19, t + ' s', 'tk', 'middle');
  }

  /* ---------- Wi-Fi panel ---------- */
  var WY = AY + 50;
  DD.line(svg, LX, WY - 22, 880, WY - 22, C.line, 1);
  T(svg, LX, WY + 4, 'Wi-Fi 串流延遲', 'hd');
  var chips = ['D435i 平均約 180 ms', '弱訊號（−65 dBm，離路由器約 15 m）下平均仍低於 250 ms；個別測量可能更高', '三台同時串流，延遲沒有明顯增加'];
  var cxp = 168, cyp = WY - 13;
  chips.forEach(function (c) {
    var g = s('g', {}, svg), r = s('rect', { x: 0, y: cyp, width: 10, height: 24, rx: 12, fill: 'rgba(88,196,221,0.08)', stroke: '#2b5b68', 'stroke-width': 1 }, g);
    var tx = T(g, 0, cyp + 17, c, 'sm');
    tint(tx, C.soft);
    var w = tx.getComputedTextLength() + 24;
    if (cxp + w > 885) { cxp = 168; cyp += 32; DD.set(r, { y: cyp }); tx.setAttribute('y', cyp + 17); }
    DD.set(r, { x: cxp, width: w.toFixed(1) }); tx.setAttribute('x', cxp + 12);
    cxp += w + 10;
  });

  /* ---------- choice: object vs policy scoring ---------- */
  var SCORE = [
    { m: 7.95, sd: 0.94, val: '7.95 ± 0.94 s', sub: '平行問視覺語言模型',
      say: '排除每個環境只做一次的場景重建，圖 8 所列單項中，最久的是機器人實際拔下再裝上，約 12.5 秒；盯物體的打分數要平行問視覺語言模型，約 8 秒。打分數是每輪還是整個選位的時間，論文沒寫清楚，所以這裡不加總。場景重建約 6 分鐘，但每個環境只做一次。' },
    { m: 1.10, sd: 0.03, val: '1.10 ± 0.03 s', sub: '算向量相似度',
      say: '配合策略的打分數，是用候選畫面的特徵和預先算好的訓練特徵比對，約 1.1 秒。排除場景重建，最久的仍是實際拔裝，約 12.5 秒。' }
  ];
  var sc = rowEls[2], curM = SCORE[0].m, curSd = SCORE[0].sd;
  function pick(i) {
    var o = SCORE[i], m0 = curM, s0 = curSd;
    st.stopAll();
    st.say(o.say);
    sc.val.textContent = o.val; sc.sub.textContent = o.sub;
    st.anim(600, function (t) { curM = DD.lerp(m0, o.m, t); curSd = DD.lerp(s0, o.sd, t); place(sc, curM, curSd); });
  }
  st.choice({ items: [{ label: '盯物體', value: 0 }, { label: '配合策略', value: 1 }], onpick: function (v) { pick(v); } });
  var chEl = st.bar.querySelector('.dd-choice');
  chEl.style.margin = '0 4px 10px';
  st.root.insertBefore(chEl, st.svg.parentNode);
  pick(0);
});
