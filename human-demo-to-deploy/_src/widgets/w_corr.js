/* corr: a simulator's success rates can be far off and still rank policies correctly.
 * Scatter (real vs sim success) + live Pearson r + MMRV (SimFoundry appendix Eq. 2) + two rank lists. */
DD.register('corr', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, lerp = DD.lerp, clamp = DD.clamp;
  var PX = 64, PY = 404, PS = 360;                       // plot: data (0,0) at (PX,PY), 100 % = PS px
  var LET = ['A', 'B', 'C', 'D'], N = 4;
  var DIAG = [[20, 20], [45, 45], [70, 70], [90, 90]];   // illustrative
  var SF = [[100, 34], [100, 64], [40, 0]];              // SimFoundry, Stack Dishware: real / sim success (%)
  var REV = [[90, 20], [60, 50], [30, 70]];              // illustrative
  var SETS = [DIAG, SF, REV];
  var CAP_SF = 'SimFoundry，Stack Dishware', CAP_ILL = '示意，不是論文數據';
  var LABPOS = [[-18, 22, 'end'], [-18, 5, 'end'], [-18, -5, 'end']];   // side labels for the SF points
  function sx(v) { return PX + v / 100 * PS; }
  function sy(v) { return PY - v / 100 * PS; }
  function rowY(slot) { return 136 + 36 * slot; }
  function fmt(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d); }

  /* ── statistics over the active points (x = real, y = sim, both as fractions) ── */
  function stats(px, py, act) {
    var id = [], i, j, n, mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0, o = { r: null, fit: null, cost: [], viol: [], mmrv: 0, anyViol: false };
    for (i = 0; i < N; i++) if (act[i]) id.push(i);
    n = id.length;
    for (i = 0; i < n; i++) { mx += px[id[i]] / n; my += py[id[i]] / n; }
    for (i = 0; i < n; i++) { var dx = px[id[i]] - mx, dy = py[id[i]] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    if (sxx > 1e-9 && syy > 1e-9) o.r = sxy / Math.sqrt(sxx * syy);
    if (sxx > 1e-9) o.fit = { b: sxy / sxx, a: my - sxy / sxx * mx };
    for (i = 0; i < N; i++) { o.cost[i] = 0; o.viol[i] = false; }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var a = id[i], b = id[j];
      if (a === b) continue;
      if ((py[a] < py[b]) !== (px[a] < px[b])) {          // order of the pair differs between sim and real
        o.cost[a] = Math.max(o.cost[a], Math.abs(px[a] - px[b]) / 100);
        o.viol[a] = true; o.viol[b] = true; o.anyViol = true;
      }
    }
    for (i = 0; i < n; i++) o.mmrv += o.cost[id[i]] / n;
    return o;
  }
  function rank(v, act, i) { var k = 1, j; for (j = 0; j < N; j++) if (act[j] && v[j] > v[i]) k++; return k; }
  function slots(v, act, sorted) {                        // row slot of each policy; hidden ones go last
    var id = [], out = [], i;
    for (i = 0; i < N; i++) if (act[i]) id.push(i);
    if (sorted) id.sort(function (a, b) { return v[b] - v[a] || a - b; });
    for (i = 0; i < N; i++) if (!act[i]) id.push(i);
    for (i = 0; i < N; i++) out[id[i]] = i;
    return out;
  }

  /* ── static picture ── */
  DD.s('rect', { x: PX, y: PY - PS, width: PS, height: PS, fill: '#0d1117', stroke: C.line }, svg);
  DD.line(svg, sx(50), PY, sx(50), PY - PS, C.line, 1);
  DD.line(svg, PX, sy(50), PX + PS, sy(50), C.line, 1);
  [0, 50, 100].forEach(function (v) {
    DD.text(svg, sx(v), PY + 20, String(v), 'tk', 'middle');
    DD.text(svg, PX - 8, sy(v) + 4, String(v), 'tk', 'end');
  });
  DD.text(svg, PX + PS / 2, PY + 44, '實機成功率（%）', 'lab', 'middle');
  DD.text(svg, 16, 28, '模擬成功率（%）', 'lab');
  var capT = DD.text(svg, PX + PS, 28, CAP_ILL, 'sm', 'end');
  DD.line(svg, PX, PY, PX + PS, PY - PS, C.mute, 1.5, '6 6');
  var dl = DD.text(svg, sx(32.5) - 11, sy(32.5) - 11, '模擬 = 實機', 'sm', 'middle');
  dl.setAttribute('transform', 'rotate(-45 ' + (sx(32.5) - 11) + ' ' + (sy(32.5) - 11) + ')');
  var clip = DD.s('clipPath', { id: 'dd-corr-clip' }, svg.querySelector('defs') || DD.s('defs', {}, svg));
  DD.s('rect', { x: PX, y: PY - PS, width: PS, height: PS }, clip);
  var fitL = DD.s('line', { stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round', 'clip-path': 'url(#dd-corr-clip)' }, svg);

  /* right panel */
  var X1 = 470, X2 = 694;
  var introH = DD.text(svg, X1, 46, '一個點 = 一個策略', 'hd');
  var introS = DD.text(svg, X1, 68, '右邊列出它在實機和模擬裡的成功率', 'sm');
  var rT = DD.text(svg, X1, 46, '', 'big'); rT.style.fill = C.yellow;
  var rS = DD.text(svg, X1, 68, '相關係數（由圖上的點算出）', 'sm');
  var mT = DD.text(svg, 668, 46, '', 'big'); mT.style.fill = C.red;
  var mS = DD.text(svg, 668, 68, '依 SimFoundry 附錄式 2 算出', 'sm');
  var hL = DD.text(svg, X1, 106, '', 'hd'), hR = DD.text(svg, X2, 106, '', 'hd');
  var costS = DD.text(svg, X1, 292, '每個策略排錯的代價（那一對在實機差多少，0–1）', 'sm');
  var costT = DD.text(svg, X1, 316, '', 'num'); costT.style.fill = C.red;
  var costR = DD.text(svg, X1, 340, '', 'sm');
  var note1 = DD.text(svg, X1, 396, 'SimFoundry 的 7 個任務平均：Pearson 0.911，MMRV 0.018', 'sm');
  var note2 = DD.text(svg, X1, 416, '每個任務 25 次 rollout；每個任務的 r 只用 3 或 5 個策略', 'sm');

  function chip(parent, letter) {
    var g = DD.s('g', {}, parent);
    DD.s('circle', { r: 12, fill: C.blue, stroke: '#0d1117', 'stroke-width': 2 }, g);
    var t = DD.text(g, 0, 5, letter, 'hd', 'middle'); t.style.fill = '#0d1117'; t.style.pointerEvents = 'none';
    return g;
  }
  var conn = [], rowsL = [], rowsR = [], pts = [], labs = [], gaps = [], halo = [];
  LET.forEach(function (_, i) { gaps[i] = DD.line(svg, 0, 0, 0, 0, C.orange, 2, '2 5'); });   // how far sim falls below real
  LET.forEach(function (_, i) { conn[i] = DD.line(svg, 578, 0, 686, 0, C.mute, 2); });
  function mkRow(x, letter) {
    var g = DD.s('g', {}, svg), o = { g: g };
    o.rk = DD.text(g, x + 8, 5, '', 'lab', 'middle');
    chip(g, letter).setAttribute('transform', 'translate(' + (x + 40) + ' 0)');
    o.val = DD.text(g, x + 60, 5, '', 'lab');
    return o;
  }
  LET.forEach(function (l, i) { rowsL[i] = mkRow(X1, l); rowsR[i] = mkRow(X2, l); });
  LET.forEach(function (l, i) { labs[i] = DD.text(svg, 0, 0, '策略 ' + l, 'sm'); });
  var gapT = DD.text(svg, 0, 0, '差距', 'sm', 'end'); gapT.style.fill = C.orange;
  LET.forEach(function (l, i) {
    pts[i] = chip(svg, l);
    halo[i] = DD.s('circle', { r: 17, fill: 'none', stroke: C.blue, 'stroke-width': 1.5, 'stroke-dasharray': '3 4', opacity: 0.8 }, pts[i]);   // "draggable" ring
  });

  /* ── display state D, tweened towards a target T ── */
  var KEYS = ['fitG', 'rA', 'mA', 'sA', 'introA', 'labA', 'noteA'], ARR = ['px', 'py', 'pa', 'rowL', 'rowR'];
  var D = { px: [20, 45, 70, 90], py: [20, 45, 70, 90], pa: [1, 1, 1, 1], rowL: [0, 1, 2, 3], rowR: [0, 1, 2, 3], fitG: 0, rA: 0, mA: 0, sA: 0, introA: 1, labA: 0, noteA: 0 };
  var T = null, act = [true, true, true, true], sorted = false, free = false, presets = null, pending = -1;

  function vis(el, a) { if (a < 0.05) el.style.display = 'none'; else { el.style.display = ''; el.setAttribute('opacity', a); } }
  function render() {
    var s = stats(D.px, D.py, act), i;
    for (i = 0; i < N; i++) {
      pts[i].setAttribute('transform', 'translate(' + sx(D.px[i]) + ' ' + sy(D.py[i]) + ')');
      vis(pts[i], D.pa[i]);
      var lp = LABPOS[i];
      if (lp) { DD.set(labs[i], { x: sx(D.px[i]) + lp[0], y: sy(D.py[i]) + lp[1], 'text-anchor': lp[2] }); vis(labs[i], D.labA * D.pa[i]); } else vis(labs[i], 0);
      DD.set(gaps[i], { x1: sx(D.px[i]), y1: sy(D.px[i]), x2: sx(D.px[i]), y2: sy(D.py[i]) }); vis(gaps[i], D.labA * D.pa[i]);
      rowsL[i].g.setAttribute('transform', 'translate(0 ' + rowY(D.rowL[i]) + ')');
      rowsR[i].g.setAttribute('transform', 'translate(0 ' + rowY(D.rowR[i]) + ')');
      vis(rowsL[i].g, D.pa[i]); vis(rowsR[i].g, D.pa[i]);
      rowsL[i].val.textContent = Math.round(D.px[i]) + '%';
      rowsR[i].val.textContent = Math.round(D.py[i]) + '%';
      rowsL[i].rk.textContent = String(rank(D.px, act, i)); rowsR[i].rk.textContent = String(rank(D.py, act, i));
      vis(rowsL[i].rk, D.sA); vis(rowsR[i].rk, D.sA);
      var bad = sorted && s.viol[i];
      DD.set(conn[i], { y1: rowY(D.rowL[i]), y2: rowY(D.rowR[i]), stroke: bad ? C.red : C.mute, 'stroke-width': bad ? 3 : 2 });
      vis(conn[i], D.pa[i]);
    }
    DD.set(gapT, { x: sx(D.px[2]) - 8, y: (sy(D.px[2]) + sy(D.py[2])) / 2 + 4 }); vis(gapT, D.labA);
    /* least-squares line, clipped to the plot, drawn from left to right as fitG grows */
    if (s.fit && D.fitG > 0.01) {
      DD.set(fitL, { x1: sx(-5), y1: sy(s.fit.a - 5 * s.fit.b), x2: sx(lerp(-5, 105, D.fitG)), y2: sy(s.fit.a + lerp(-5, 105, D.fitG) * s.fit.b) });
      fitL.style.display = '';
    } else fitL.style.display = 'none';
    rT.textContent = 'r = ' + (s.r === null ? '—' : fmt(s.r, 3));
    mT.textContent = 'MMRV = ' + s.mmrv.toFixed(3);
    vis(rT, D.rA); vis(rS, D.rA); vis(mT, D.mA); vis(mS, D.mA);
    vis(introH, D.introA); vis(introS, D.introA);
    var parts = [];
    for (i = 0; i < N; i++) if (act[i]) parts.push(LET[i] + ' ' + s.cost[i].toFixed(2));
    costT.textContent = parts.join('　') + '　→ 平均 = MMRV';
    costR.textContent = !s.anyViol ? '兩邊名次一致，沒有排錯。' : s.mmrv === 0 ? '名次不同的那幾個策略在實機同分，所以代價是 0。' : '紅線：模擬和實機對這個策略的先後，說法不同。';
    vis(costS, D.mA); vis(costT, D.mA); vis(costR, D.mA);
    vis(note1, D.noteA); vis(note2, D.noteA);
  }
  function setRows() { var a = slots(D.px, act, sorted), b = slots(D.py, act, sorted), i; for (i = 0; i < N; i++) { D.rowL[i] = a[i]; D.rowR[i] = b[i]; } }
  function copyT() { KEYS.forEach(function (k) { D[k] = T[k]; }); ARR.forEach(function (k) { D[k] = T[k].slice(); }); }

  /* go to a full state: data set + which parts are visible. Works from any previous state. */
  function show(set, o, dur) {
    var i, t = { px: [], py: [], pa: [], fitG: o.fit ? 1 : 0, rA: o.r ? 1 : 0, mA: o.mmrv ? 1 : 0, sA: o.sorted ? 1 : 0, introA: o.intro ? 1 : 0, labA: o.labels ? 1 : 0, noteA: o.note ? 1 : 0 };
    for (i = 0; i < N; i++) { act[i] = i < set.length; t.px[i] = act[i] ? set[i][0] : D.px[i]; t.py[i] = act[i] ? set[i][1] : D.py[i]; t.pa[i] = act[i] ? 1 : 0; }
    sorted = !!o.sorted; free = !!o.free;
    t.rowL = slots(t.px, act, sorted); t.rowR = slots(t.py, act, sorted);
    T = t;
    capT.textContent = set === SF ? CAP_SF : CAP_ILL;
    hL.textContent = sorted ? '實機排名' : '實機成功率'; hR.textContent = sorted ? '模擬排名' : '模擬成功率';
    pts.forEach(function (p, j) { p.style.cursor = free ? 'grab' : 'default'; p.style.touchAction = free ? 'none' : 'auto'; halo[j].style.display = free ? '' : 'none'; });
    var S0 = {};
    KEYS.forEach(function (k) { S0[k] = D[k]; }); ARR.forEach(function (k) { S0[k] = D[k].slice(); });
    st.anim(dur, function (u) {
      if (u >= 1) copyT();
      else {
        KEYS.forEach(function (k) { D[k] = lerp(S0[k], t[k], u); });
        D.labA = t.labA > S0.labA ? lerp(S0.labA, t.labA, clamp((u - 0.7) / 0.3, 0, 1)) : lerp(S0.labA, t.labA, clamp(u / 0.3, 0, 1));   // side labels: leave early, arrive late
        ARR.forEach(function (k) { for (var j = 0; j < N; j++) D[k][j] = lerp(S0[k][j], t[k][j], u); });
      }
      render();
    });
  }
  function pick(i) { if (presets) presets.pick(i, true); }

  var steps = st.stepper([
    { say: '理想的模擬：每個策略在模擬和實機的成功率一樣，點都在對角線上。',
      enter: function () { pick(0); show(DIAG, { intro: 1 }, 700); } },
    { say: '實際上常常差很多。SimFoundry 的一個任務：三個策略實機 100／100／40%，模擬只有 34／64／0%。',
      enter: function () { pick(1); show(SF, { intro: 1, labels: 1 }, 1100); } },
    { say: '可是相關係數 r = 0.883。它不問數字準不準，只問：實機好的，模擬裡也比較好嗎？',
      enter: function () { pick(1); show(SF, { labels: 1, fit: 1, r: 1 }, 900); } },
    { say: '所以模擬拿來排名次。MMRV 量的是：名次排錯時，那兩個策略在實機上差多少。',
      enter: function () { pick(1); show(SF, { labels: 1, fit: 1, r: 1, mmrv: 1, sorted: 1 }, 900); } },
    { say: '換一組：實機最好的策略，在模擬裡排最後。r 變成負的，MMRV 跳高，這種模擬不能用來挑模型。',
      enter: function () { pick(2); show(REV, { fit: 1, r: 1, mmrv: 1, sorted: 1 }, 1100); } },
    { say: '自己拖拖看。只有 3 個點時，動一個點 r 就大變，所以論文的每個 r 要看它用了幾個策略。',
      enter: function () { var p = pending < 0 ? 1 : pending; pending = -1; pick(p); show(SETS[p], { fit: 1, r: 1, mmrv: 1, sorted: 1, note: 1, free: 1 }, 800); } }
  ]);
  presets = st.choice({ label: '換一組點', items: [{ label: '對角線', value: 0 }, { label: 'SimFoundry 一例', value: 1 }, { label: '名次顛倒', value: 2 }],
    onpick: function (v) { pending = v; steps.go(5); } });

  pts.forEach(function (p, i) {
    st.drag(p, function (x, y) {
      if (!free || !act[i]) return;
      st.stopAll(); copyT();                              // finish any running tween first
      D.px[i] = T.px[i] = clamp(Math.round((x - PX) / PS * 100), 0, 100);
      D.py[i] = T.py[i] = clamp(Math.round((PY - y) / PS * 100), 0, 100);
      setRows(); T.rowL = D.rowL.slice(); T.rowR = D.rowR.slice();
      capT.textContent = CAP_ILL; pick(-1);
      render();
    });
    p.style.cursor = free ? 'grab' : 'default'; p.style.touchAction = free ? 'none' : 'auto';
  });
});
