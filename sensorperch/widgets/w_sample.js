/* sample: coarse-to-fine viewpoint sampling over a flattened mountable area (W5, all scores 示意).
 * Map 560 × 340 px = 2.8 m wide → 200 px/m, 20 cm = 40 px. Toy utility = broad bump (0.6, σ 105 px) + narrow tall
 * bump (1.0, σ 20 px); shown scores are divided by the field maximum, so the top is 1.00. Procedure as in the paper: round 1 = 100 uniform candidates; rounds 2, 3 = 50 new candidates,
 * 5 within 20 cm of each of the 10 best candidates OF THE PREVIOUS ROUND; final = best of all 200.
 * Default seed 3 misses the narrow peak; seeds 1..20 → see the report (miss = best point sits on the broad bump). */
DD.register('sample', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  var MX = 30, MY = 56, MW = 560, MH = 340, RAD = 40, SEED0 = 3;

  function show(el, on) { if (on) el.removeAttribute('display'); else el.setAttribute('display', 'none'); }
  function op(el, v) { el.setAttribute('opacity', v); }
  function tint(el, col) { el.style.fill = col; return el; }
  function seg(t, a, b) { return DD.clamp((t - a) / (b - a), 0, 1); }
  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  var STOPS = [[0, '#34405e'], [0.4, '#2f8aa3'], [0.7, '#83c167'], [1, '#f4d345']];
  function cmapRGB(t) {
    t = DD.clamp(t, 0, 1);
    for (var i = 1; i < STOPS.length; i++) if (t <= STOPS[i][0]) {
      var a = hex(STOPS[i - 1][1]), b = hex(STOPS[i][1]), k = (t - STOPS[i - 1][0]) / (STOPS[i][0] - STOPS[i - 1][0]);
      return [0, 1, 2].map(function (j) { return Math.round(DD.lerp(a[j], b[j], k)); });
    }
    return hex(STOPS[STOPS.length - 1][1]);
  }
  function cmap(t) { return 'rgb(' + cmapRGB(t).join(',') + ')'; }

  /*SIM-BEGIN*/
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var B1 = { x: MX + 0.30 * MW, y: MY + 0.62 * MH, a: 0.6, s: 105 }, B2 = { x: MX + 0.80 * MW, y: MY + 0.24 * MH, a: 1.0, s: 20 };
  function g1(x, y) { var d = (x - B1.x) * (x - B1.x) + (y - B1.y) * (y - B1.y); return B1.a * Math.exp(-d / (2 * B1.s * B1.s)); }
  function g2(x, y) { var d = (x - B2.x) * (x - B2.x) + (y - B2.y) * (y - B2.y); return B2.a * Math.exp(-d / (2 * B2.s * B2.s)); }
  function U(x, y) { return g1(x, y) + g2(x, y); }
  var TOP = { x: B2.x, y: B2.y, u: 0 };
  (function () { for (var x = B2.x - 6; x <= B2.x + 6; x += 0.25) for (var y = B2.y - 6; y <= B2.y + 6; y += 0.25) { var u = U(x, y); if (u > TOP.u) TOP = { x: x, y: y, u: u }; } })();
  function inMap(q) { return q.x >= MX && q.x <= MX + MW && q.y >= MY && q.y <= MY + MH; }
  function best10(L) { return L.slice().sort(function (a, b) { return b.u - a.u; }).slice(0, 10); }
  function run(seed) {
    var r = rng(seed), R = [[], [], []], tops = [], i, j, k;
    for (i = 0; i < 100; i++) { var p = { x: MX + r() * MW, y: MY + r() * MH, k: 0 }; p.u = U(p.x, p.y); R[0].push(p); }
    for (k = 1; k < 3; k++) {
      tops[k - 1] = best10(R[k - 1]);
      tops[k - 1].forEach(function (c) {
        for (j = 0; j < 5; j++) {
          var q, n = 0;
          do { var a = 2 * Math.PI * r(), d = RAD * Math.sqrt(r()); q = { x: c.x + d * Math.cos(a), y: c.y + d * Math.sin(a), k: k }; n++; } while (!inMap(q) && n < 200);
          q.x = DD.clamp(q.x, MX, MX + MW); q.y = DD.clamp(q.y, MY, MY + MH);
          q.u = U(q.x, q.y); R[k].push(q);
        }
      });
    }
    var all = R[0].concat(R[1], R[2]), b = all[0];
    all.forEach(function (q) { if (q.u > b.u) b = q; });
    return { R: R, tops: tops, best: b, ratio: b.u / TOP.u, miss: g2(b.x, b.y) < g1(b.x, b.y) };
  }
  /*SIM-END*/

  /* ---------- static layer: frame, heat field (hidden until step 5), labels ---------- */
  T(svg, MX, MY - 14, '可吸區（攤平成一張平面圖，示意）', 'sm', 'start');
  var gHeat = s('g', {}, svg);
  (function () {
    var cw = 280, ch = 170, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(cw, ch), x, y;
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) {
      var c = cmapRGB(U(MX + (x + 0.5) * MW / cw, MY + (y + 0.5) * MH / ch) / TOP.u), o = (y * cw + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    s('image', { x: MX, y: MY, width: MW, height: MH, href: cv.toDataURL('image/png'), preserveAspectRatio: 'none' }, gHeat);
  })();
  var frame = s('rect', { x: MX, y: MY, width: MW, height: MH, rx: 4, fill: 'rgba(131,193,103,0.06)', stroke: C.green, 'stroke-width': 1.5 }, svg);
  void frame;
  /* scale bar */
  DD.line(svg, MX, MY + MH + 20, MX + RAD, MY + MH + 20, C.soft, 2);
  DD.line(svg, MX, MY + MH + 15, MX, MY + MH + 25, C.soft, 1.5); DD.line(svg, MX + RAD, MY + MH + 15, MX + RAD, MY + MH + 25, C.soft, 1.5);
  T(svg, MX + RAD + 8, MY + MH + 25, '20 公分', 'sm', 'start');
  T(svg, MX + MW, MY + MH + 25, '寬 2.8 公尺（示意）', 'sm', 'end');

  var gCirc = s('g', {}, svg), gDots = s('g', {}, svg), gRing = s('g', {}, svg), gMark = s('g', {}, svg);

  /* ---------- right column ---------- */
  var RX = 625;
  var tRound = T(svg, RX, 78, '', 'hd', 'start');
  var tDesc = T(svg, RX, 100, '', 'sm', 'start');
  T(svg, RX, 146, '已渲染', 'lab', 'start');
  var tCount = tint(T(svg, RX + 56, 150, '0', 'big', 'start'), C.yellow);
  T(svg, RX + 112, 146, '張', 'lab', 'start');
  T(svg, RX + 136, 146, '（本站加總）', 'sm', 'start');
  var tally = [['第 1 輪', '100'], ['第 2 輪', '50'], ['第 3 輪', '50']].map(function (row, i) {
    var g = s('g', {}, svg), y = 186 + i * 24;
    T(g, RX, y, row[0], 'sm', 'start');
    T(g, RX + 64, y, row[1], 'num', 'start');
    T(g, RX + 104, y, i === 0 ? '均勻撒（示意）' : '前一輪前 10 名附近', 'sm', 'start');
    return g;
  });
  var gRes = s('g', {}, svg);
  s('rect', { x: RX - 8, y: 252, width: 270, height: 118, rx: 8, fill: '#1c2330', stroke: C.line, 'stroke-width': 1.2 }, gRes);
  T(gRes, RX + 4, 276, '找到的分數', 'sm', 'start');
  var tFound = tint(T(gRes, RX + 250, 276, '', 'tk', 'end'), C.ink);
  T(gRes, RX + 4, 298, '地形最高分', 'sm', 'start');
  var tTop = tint(T(gRes, RX + 250, 298, '', 'tk', 'end'), C.ink);
  var tRatio = tint(T(gRes, RX + 4, 334, '', 'big', 'start'), C.ink);
  var tVerdict = T(gRes, RX + 250, 332, '', 'hd', 'end');
  T(gRes, RX + 250, 360, '≥ 90% 才算到頂（示意門檻）', 'sm', 'end');
  /* colour legend */
  var defs = svg.querySelector('defs') || s('defs', {}, svg);
  var lg = s('linearGradient', { id: 'w5-cmap', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  STOPS.forEach(function (p) { s('stop', { offset: p[0], 'stop-color': p[1] }, lg); });
  s('rect', { x: RX, y: 392, width: 180, height: 10, rx: 3, fill: 'url(#w5-cmap)' }, svg);
  T(svg, RX, 420, '低', 'sm', 'start'); T(svg, RX + 180, 420, '高', 'sm', 'end');
  T(svg, RX + 190, 402, '分數', 'sm', 'start');
  T(svg, RX, 446, '分數地形為示意', 'sm', 'start');
  T(svg, MX, 446, '本站模擬設定：每個中心撒 5 個，保留三輪中最高分', 'sm', 'start');
  var tSeed = T(svg, RX + 255, 446, '', 'tk', 'end');

  /* ---------- drawing helpers ---------- */
  function star(parent, x, y, r, fill, stroke) {
    var pts = [];
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push((x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1)); }
    return s('polygon', { points: pts.join(' '), fill: fill, stroke: stroke, 'stroke-width': 2, 'stroke-linejoin': 'round' }, parent);
  }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  var seed = SEED0, sim = run(seed), cur = 0;

  function drawDots(L, rad) {
    return L.map(function (p) { return s('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: rad, fill: cmap(p.u / TOP.u), stroke: '#0d1117', 'stroke-width': 1.2 }, gDots); });
  }
  function rings(L) { return L.map(function (p) { return s('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: 9, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 }, gRing); }); }
  function discs(L) { return L.map(function (p) { return s('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: RAD, fill: 'rgba(88,196,221,0.07)', stroke: C.blue, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }, gCirc); }); }
  function labelAt(x, y, str, below, col) {
    var yy = below ? y + 30 : y - 20;
    var t = tint(T(gMark, DD.clamp(x, MX + 40, MX + MW - 40), yy, str, 'hd', 'middle'), col);
    t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', C.bg); t.setAttribute('stroke-width', 4); t.setAttribute('stroke-linejoin', 'round');
    return t;
  }
  function header(k, n) {
    tRound.textContent = ['第 1 輪', '第 1 輪：挑前 10 名', '第 2 輪', '第 3 輪', '打開分數地形'][k];
    tDesc.textContent = ['在可吸區裡均勻撒 100 個', '白圈 = 分數最高的 10 個', '每個白圈附近撒 5 個，共 50 個', '再從第 2 輪前 10 名附近撒 50 個', '底下的顏色 = 每個位置的分數'][k];
    tCount.textContent = String(n);
    tally.forEach(function (g, i) { op(g, i < [1, 1, 2, 3, 3][k] ? 1 : 0.3); });
    tSeed.textContent = '隨機組 #' + seed;
  }

  /* ---------- steps ---------- */
  function base(k) {
    [gCirc, gDots, gRing, gMark].forEach(clear);
    show(gHeat, k === 4); op(gHeat, 1);
    show(gRes, k === 4); op(gRes, 1);
  }
  function stagger(els, dur, from) {
    els.forEach(function (e) { op(e, 0); });
    st.anim(dur, function (t) { els.forEach(function (e, i) { op(e, seg(t, from + (1 - from) * i / els.length * 0.8, from + (1 - from) * (i / els.length * 0.8 + 0.2))); }); });
  }
  var R = function () { return sim.R; };
  function finalMarks(k) {
    var b = sim.best, near = Math.abs(b.x - TOP.x) < 90 && Math.abs(b.y - TOP.y) < 70;
    star(gMark, b.x, b.y, 15, C.yellow, '#0d1117');
    if (k === 4) {
      star(gMark, TOP.x, TOP.y, 13, 'none', '#ffffff');
      if (near) {
        var bUp = b.y <= TOP.y;
        labelAt(b.x, b.y, '選這裡', !bUp, C.yellow);
        labelAt(TOP.x, TOP.y, '最高點', bUp, C.ink);
      } else {
        labelAt(b.x, b.y, '選這裡', b.y < MY + 50, C.yellow);
        labelAt(TOP.x, TOP.y, '最高點', TOP.y < MY + 50, C.ink);
      }
    } else labelAt(b.x, b.y, '選這裡', b.y < MY + 50, C.yellow);
  }
  var enters = [
    function (k, instant) {
      base(k); header(0, 100);
      var d = drawDots(R()[0], 5);
      if (!instant) {
        tCount.textContent = '0';
        stagger(d, 2600, 0);
        st.anim(2600, function (t) { tCount.textContent = String(Math.round(100 * seg(t, 0, 0.95))); });
      }
    },
    function (k, instant) {
      base(k); header(1, 100);
      var d = drawDots(R()[0], 5), top = sim.tops[0], isTop = R()[0].map(function (p) { return top.indexOf(p) >= 0; });
      var rg = rings(top);
      if (instant) { d.forEach(function (e, i) { op(e, isTop[i] ? 1 : 0.3); }); return; }
      rg.forEach(function (e) { op(e, 0); });
      st.anim(1400, function (t) { d.forEach(function (e, i) { op(e, isTop[i] ? 1 : 1 - 0.7 * t); }); rg.forEach(function (e) { op(e, t); }); });
    },
    function (k, instant) {
      base(k); header(2, 150);
      var d0 = drawDots(R()[0], 5), top = sim.tops[0];
      d0.forEach(function (e, i) { op(e, top.indexOf(R()[0][i]) >= 0 ? 1 : 0.22); });
      rings(top); var dc = discs(top), d1 = drawDots(R()[1], 4.5);
      if (instant) return;
      tCount.textContent = '100';
      dc.forEach(function (e) { op(e, 0); });
      st.anim(600, function (t) { dc.forEach(function (e) { op(e, t); }); });
      stagger(d1, 2600, 0.25);
      st.anim(2600, function (t) { tCount.textContent = String(100 + Math.round(50 * seg(t, 0.25, 0.95))); });
    },
    function (k, instant) {
      base(k); header(3, 200);
      var d0 = drawDots(R()[0], 5), d1 = drawDots(R()[1], 4.5), top = sim.tops[1];
      d0.forEach(function (e) { op(e, 0.15); });
      d1.forEach(function (e, i) { op(e, top.indexOf(R()[1][i]) >= 0 ? 1 : 0.3); });
      rings(top); var dc = discs(top), d2 = drawDots(R()[2], 4.5);
      if (instant) { finalMarks(k); return; }
      tCount.textContent = '150';
      dc.forEach(function (e) { op(e, 0); });
      st.anim(600, function (t) { dc.forEach(function (e) { op(e, t); }); });
      stagger(d2, 2400, 0.25);
      st.anim(2400, function (t) { tCount.textContent = String(150 + Math.round(50 * seg(t, 0.25, 0.95))); }, function () {
        finalMarks(k);
        var m = Array.prototype.slice.call(gMark.childNodes);
        m.forEach(function (e) { op(e, 0); });
        st.anim(500, function (t) { m.forEach(function (e) { op(e, t); }); });
      });
    },
    function (k, instant) {
      base(k); header(4, 200);
      var d = drawDots(R()[0], 4.5).concat(drawDots(R()[1], 4), drawDots(R()[2], 4));
      d.forEach(function (e) { op(e, 0.9); });
      finalMarks(k);
      tFound.textContent = (sim.best.u / TOP.u).toFixed(2);
      tTop.textContent = '1.00';
      tRatio.textContent = (sim.ratio < 0.9 && Math.round(100 * sim.ratio) >= 90) ? '< 90%' : Math.round(100 * sim.ratio) + '%';
      tVerdict.textContent = sim.miss ? '錯過窄峰' : sim.ratio >= 0.9 ? '找到窄峰' : '在窄峰上，沒到頂';
      tint(tVerdict, sim.miss ? C.red : sim.ratio >= 0.9 ? C.green : C.orange);
      if (instant) return;
      op(gHeat, 0); op(gRes, 0);
      var m = Array.prototype.slice.call(gMark.childNodes);
      m.forEach(function (e) { op(e, 0); });
      st.anim(1600, function (t) { op(gHeat, seg(t, 0, 0.6)); op(gRes, seg(t, 0.5, 1)); m.forEach(function (e) { op(e, seg(t, 0.4, 0.9)); }); });
    }
  ];
  var SAY = [
    '第一輪：在可吸區裡撒 100 個候選位置（論文會偏向任務相關物體附近撒；這裡為了看清楚，改成均勻撒），每個都用輻射場渲染一張「從這裡看會看到什麼」，再打分數。',
    '挑出分數最高的 10 個。',
    '第二輪：在這 10 個附近（20 公分、30° 以內）再撒 50 個。這裡只畫位置，朝向的 30° 沒有畫。',
    '第三輪再做一次：從第二輪最好的 10 個附近再撒 50 個。三輪一共 200 個候選（本站加總），選分數最高的那一個。',
    '打開底下的分數地形看看：如果窄高峰附近一直沒有候選擠進前 10 名，後面兩輪只在前 10 名附近找，就可能錯過它（換幾組隨機試試，有時找得到）。這是本站用示意地形演示的粗到細抽樣弱點，不是論文的實驗結果。'
  ];
  var stepper = st.stepper(SAY.map(function (say, k) { return { say: say, enter: function () { cur = k; enters[k](k, false); } }; }));
  st.button('換一組隨機', function () {
    seed += 1; sim = run(seed);
    st.stopAll();
    cur = stepper.current();
    enters[cur](cur, true);
  });
});
