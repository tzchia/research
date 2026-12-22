/* pred: tactile prediction accuracy (W7): paper Tab. I (EgoTouch seen / unseen), Tab. II (EgoTactile), Tab. III (sim Shadow hand).
 * Each metric row has its own scale (bars start at 0). Values are the paper's (checked by tools/check_widgets.mjs). */
DD.register('pred', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  /*DATA-BEGIN*/
  var DATA = {
    "seen":   { "methods": ["TA", "pose", "E2C"], "rows": [["C.IoU", 1, [0.5064, 0.5657, 0.5735]], ["V.IoU", 1, [0.4260, 0.4899, 0.4961]], ["T.Acc", 1, [0.8899, 0.9014, 0.9018]], ["MAE", -1, [0.0485, 0.0385, 0.0383]]] },
    "unseen": { "methods": ["TA", "pose", "E2C"], "rows": [["C.IoU", 1, [0.4720, 0.4441, 0.4812]], ["V.IoU", 1, [0.3457, 0.3183, 0.3417]], ["T.Acc", 1, [0.8382, 0.8122, 0.8544]], ["MAE", -1, [0.0641, 0.0596, 0.0590]]] },
    "egotactile": { "methods": ["pose", "E2C"], "rows": [["C.IoU", 1, [0.6414, 0.6988]], ["V.IoU", 1, [0.4557, 0.5453]], ["T.Acc", 1, [0.8520, 0.9209]], ["MAE", -1, [0.0352, 0.0304]]] },
    "sim": { "methods": ["TA", "E2C"], "rows": [["C.IoU", 1, [0.4154, 0.4756]], ["V.IoU", 1, [0.3843, 0.4403]], ["MAE", -1, [0.0025, 0.0025]], ["T.Acc", 1, [0.9923, 0.9907]], ["Link C.IoU", 1, [0.5200, 0.5709]], ["Link CoP", -1, [0.2999, 0.2242]]] }
  };
  /*DATA-END*/
  var MNAME = { TA: 'TouchAnything（作者重跑）', pose: 'Ego2Contact（姿態版）', E2C: 'Ego2Contact' };
  var MCOL = { TA: '#a9a3c9', pose: C.orange, E2C: C.blue };
  var RNAME = { 'C.IoU': ['接觸 IoU', '接觸區重疊'], 'V.IoU': ['體積 IoU', '壓力量的重疊'], 'T.Acc': ['時間準確率', '每張「有沒有接觸」'], 'MAE': ['平均絕對誤差', '正規化壓力'],
    'Link C.IoU': ['連桿接觸 IoU', '每連桿取最大值後'], 'Link CoP': ['連桿層級的壓力中心誤差', '論文沒給完整算式'] };
  var SCALE = { seen: { MAE: 0.07 }, unseen: { MAE: 0.07 }, egotactile: { MAE: 0.07 }, sim: { MAE: 0.005, 'Link CoP': 0.35 } };
  var TITLE = { seen: '人手 · EgoTouch · 見過的物體（179 段）', unseen: '人手 · EgoTouch · 沒見過的物體（85 段）', egotactile: '人手 · EgoTactile · 沒見過的物體（55 段，只有右手）', sim: '模擬 Shadow 手 · 249 段保留測試 · 兩者都從人手模型微調' };
  function rect(p, x, y, w, h, fill, stroke, sw, rx) { return s('rect', { x: x, y: y, width: w, height: h, rx: rx || 0, fill: fill, stroke: stroke || 'none', 'stroke-width': sw || 1.5 }, p); }
  function tint(el, col) { el.style.fill = col; return el; }
  var dyn = s('g', {}, svg);
  var BX = 230, BW = 520;

  function draw(key) {
    dyn.textContent = '';
    var d = DATA[key], nm = d.methods.length, bh = 15, gap = 3, rowH = nm * (bh + gap) + (key === 'sim' ? 14 : 20);
    T(dyn, 20, 30, TITLE[key], 'hd');
    var lx = 20;
    d.methods.forEach(function (m) {
      rect(dyn, lx, 46, 14, 14, MCOL[m], 'none', 0, 3);
      var t = T(dyn, lx + 20, 58, MNAME[m], 'lab'); lx += 34 + t.getComputedTextLength();
    });
    d.rows.forEach(function (row, i) {
      var y = 84 + i * rowH, nameK = row[0], dir = row[1], vals = row[2], mx = (SCALE[key] && SCALE[key][nameK]) || 1;
      var best = dir > 0 ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
      var nBest = vals.filter(function (v) { return v === best; }).length;
      T(dyn, 20, y + 14, RNAME[nameK][0] + (dir > 0 ? ' ↑' : ' ↓'), 'lab');
      T(dyn, 20, y + 32, RNAME[nameK][1] + '，滿格 ' + mx, 'sm');
      DD.line(dyn, BX, y - 2, BX, y + nm * (bh + gap), C.line, 1);
      vals.forEach(function (v, j) {
        var yy = y + j * (bh + gap), w = Math.max(v / mx * BW, 1);
        rect(dyn, BX, yy, w, bh, MCOL[d.methods[j]], 'none', 0, 3);
        var t = tint(T(dyn, BX + w + 8, yy + 13, v.toFixed(4), 'num'), C.yellow);
        if (v === best) {
          var tag = T(dyn, BX + w + 80, yy + 13, nBest > 1 ? '並列' : (dir > 0 ? '最高' : '最低'), 'sm');
          tint(tag, C.green);
        }
        void t;
      });
    });
  }
  st.stepper([
    { say: '人手、見過的物體（EgoTouch 測試集，179 段）。三個方法：TouchAnything（論文作者重跑的版本）、把手部影像特徵換成 3D 手部姿態的版本，以及完整的 Ego2Contact。完整版四項都最好。', enter: function () { draw('seen'); } },
    { say: '沒見過的物體（85 段）。姿態版的接觸 IoU 反而比 TouchAnything 低（0.4441 對 0.4720），換回手部影像特徵才補回來。EgoTouch 的 8 項指標中，Ego2Contact 唯一沒贏的是這裡的 V.IoU（0.3417 對 0.3457）。', enter: function () { draw('unseen'); } },
    { say: '換一個資料集 EgoTactile（只有右手，測試的 55 段都是沒見過的物體），從人手模型接著微調：完整版四項都贏姿態版，接觸 IoU 從 0.6414 到 0.6988。', enter: function () { draw('egotactile'); } },
    { say: '模擬 Shadow 手（249 段保留測試），兩個方法都從人手模型微調。Ego2Contact 主要贏在「接觸在哪裡」：接觸 IoU 和連桿接觸 IoU 較高，壓力中心誤差從 0.2999 降到 0.2242；MAE 相同，T.Acc 略低。', enter: function () { draw('sim'); } }
  ]);
});
