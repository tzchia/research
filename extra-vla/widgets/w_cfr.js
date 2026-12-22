/* cfr: contact-force recovery (paper App. D, Eq. D.1) and Table C.1 values (one residual seed, offline, teacher forcing).
 * Steps 1-2 use a 2-joint toy (示意; the paper pools A1-A4 over contact steps). Steps 3-4 bars are the paper's numbers. */
DD.register('cfr', function (st) {
  'use strict';
  var C = DD.C, svg = st.svg, s = DD.s, T = DD.text;
  function tint(el, c) { el.style.fill = c; return el; }
  var root = s('g', {}, svg);
  function clear() { while (root.firstChild) root.removeChild(root.firstChild); }

  /* ---------- toy ---------- */
  var O = { x: 120, y: 300 }, D = { x: 210, y: -120 }, DD2 = D.x * D.x + D.y * D.y;
  function toy() {
    clear();
    var g = {};
    T(root, 20, 30, '兩個關節的偏移空間（示意；論文用前四個關節 A1–A4）', 'sm');
    DD.line(root, 40, O.y, 430, O.y, C.line, 1); DD.line(root, O.x, 60, O.x, 400, C.line, 1);
    T(root, 430, O.y + 18, '關節 1', 'sm', 'end'); T(root, O.x + 6, 70, '關節 2', 'sm');
    DD.line(root, O.x - 0.45 * D.x, O.y - 0.45 * D.y, O.x + 1.45 * D.x, O.y + 1.45 * D.y, C.dim, 1, '3 5');
    s('circle', { cx: O.x, cy: O.y, r: 6, fill: C.blue }, root);
    tint(T(root, O.x - 10, O.y + 22, '示範的到達位置', 'sm', 'middle'), C.blue);
    DD.arrow(svg, root, O.x, O.y, O.x + D.x, O.y + D.y, C.orange, 3);
    tint(T(root, O.x + D.x + 10, O.y + D.y - 6, '示範偏移 Δ', 'lab'), C.orange);
    g.proj = DD.line(root, O.x, O.y, O.x, O.y, C.green, 7); g.proj.setAttribute('opacity', 0.45);
    g.drop = DD.line(root, 0, 0, 0, 0, C.mute, 1.2, '4 4');
    g.vec = DD.arrow(svg, root, O.x, O.y, O.x, O.y, C.green, 3);
    g.tip = s('circle', { r: 10, fill: C.green, opacity: 0.9 }, root);
    g.leg = tint(T(root, 20, 50, '綠色箭頭＝模型給的偏移', 'sm'), C.green);
    /* readout */
    var px = 480;
    s('rect', { x: px - 14, y: 52, width: 420, height: 300, rx: 10, fill: '#10151c', stroke: C.line }, root);
    T(root, px, 82, '接觸力恢復率 CFR', 'hd');
    T(root, px, 104, '＝ 綠色箭頭沿 Δ 的有號投影分量 ÷ |Δ|', 'sm');
    g.val = T(root, px, 150, '', 'big'); g.val.style.fill = C.yellow;
    g.perp = T(root, px + 190, 150, '', 'sm');
    var bx = px, bw = 380, by = 182;
    s('rect', { x: bx, y: by, width: bw, height: 14, rx: 4, fill: '#1c2330' }, root);
    function sx(v) { return bx + bw * (v + 0.5) / 2.5; }
    [-0.5, 0, 0.5, 1, 1.5, 2].forEach(function (v) { DD.line(root, sx(v), by - 4, sx(v), by + 18, v === 0 || v === 1 ? C.soft : C.line, 1); T(root, sx(v), by + 34, String(v), 'tk', 'middle'); });
    g.mark = s('rect', { x: sx(0) - 3, y: by - 6, width: 6, height: 26, fill: C.green }, root);
    T(root, sx(0), by + 52, '淨投影為 0', 'sm', 'middle'); T(root, sx(1), by + 52, '沿 Δ 完全恢復', 'sm', 'middle');
    T(root, px, 266, '論文：接觸中的步驟、每次規劃的前 10 步，A1–A4', 'sm');
    T(root, px, 284, '內積加總後相除（附錄式 D.1）；不截斷。', 'sm');
    T(root, px, 302, 'CFR 只看沿 Δ 方向的分量；垂直方向的誤差它看不到，', 'sm');
    T(root, px, 320, '所以論文同時報告接觸中的指令 RMS 誤差。', 'sm');
    T(root, px, 340, '「接觸中」用感測器力矩判定，只用於評估。', 'sm');
    g.set = function (v) {
      var pr = (v.x * D.x + v.y * D.y) / DD2, tipx = O.x + v.x, tipy = O.y + v.y;
      DD.set(g.vec, { x2: tipx, y2: tipy }); DD.set(g.tip, { cx: tipx, cy: tipy });
      DD.set(g.proj, { x2: O.x + pr * D.x, y2: O.y + pr * D.y });
      DD.set(g.drop, { x1: tipx, y1: tipy, x2: O.x + pr * D.x, y2: O.y + pr * D.y });
      var ex = v.x - pr * D.x, ey = v.y - pr * D.y;
      g.val.textContent = 'CFR = ' + pr.toFixed(2);
      g.perp.textContent = '垂直 Δ 的誤差 ≈ ' + Math.round(100 * Math.sqrt((ex * ex + ey * ey) / DD2)) + '% × |Δ|';
      g.mark.setAttribute('x', (sx(DD.clamp(pr, -0.5, 2)) - 3).toFixed(1));
    };
    return g;
  }

  /* ---------- bars ---------- */
  var MODELS = [['到達版 π0.5', C.blue], ['到達版 π0.5＋殘差', C.green], ['指令版 π0.5', C.orange], ['指令版 π0.5＋殘差', C.purple]];
  var VAL = { sets: ['插頭', 'USB', '按鈕'], v: [[0.01, 0.00, 0.03], [0.94, 0.90, 0.87], [0.97, 0.89, 0.95], [1.00, 0.97, 0.98]] };
  var HELD = { ghostIdx: [1, 1, 0], sets: ['①', '②', '③'], v: [[-0.09, 0.00, 0.01], [0.86, 0.81, 1.02], [0.54, 0.58, 0.71], [0.69, 0.67, 0.75]] };
  var LO = -0.2, HI = 1.1, B0 = 330, B1 = 80, X0 = 80, X1 = 880;
  function yv(v) { return B1 + (B0 - B1) * (HI - v) / (HI - LO); }
  function bars(d, ghost, title, sub) {
    clear();
    T(root, 20, 30, title, 'hd'); T(root, 20, 50, sub, 'sm');
    [-0.2, 0, 0.5, 1].forEach(function (v) { DD.line(root, X0 - 6, yv(v), X1, yv(v), v === 0 ? C.mute : C.line, 1, v === 0 ? null : '3 5'); T(root, X0 - 12, yv(v) + 4, String(v), 'tk', 'end'); });
    var GW = (X1 - X0) / 4, BW = 40, GAP = 10, all = [];
    MODELS.forEach(function (m, gi) {
      var cx = X0 + GW * (gi + 0.5);
      tint(T(root, cx, B0 + 50, m[0], 'lab', 'middle'), m[1] === C.green ? C.green : C.soft);
      d.v[gi].forEach(function (v, j) {
        var x = cx + (j - 1) * (BW + GAP);
        if (ghost) {
          var gv = ghost.v[gi][d.ghostIdx[j]], gy = Math.min(yv(gv), yv(0));
          s('rect', { x: x - BW / 2, y: gy, width: BW, height: Math.abs(yv(gv) - yv(0)), fill: 'none', stroke: C.soft, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, root);
        }
        var r = s('rect', { x: x - BW / 2, y: yv(0), width: BW, height: 0, fill: m[1], rx: 2 }, root);
        var lab = T(root, x, 0, v.toFixed(2), 'tk', 'middle'); lab.style.fill = C.yellow; lab.style.cssText += ';paint-order:stroke;stroke:#161b22;stroke-width:4px';
        T(root, x, B0 + 18, d.sets[j], 'tk', 'middle').style.fontSize = '10.5px';
        all.push({ r: r, v: v, lab: lab });
      });
    });
    st.anim(700, function (t) {
      all.forEach(function (o) {
        var y = yv(o.v * t), top = Math.min(y, yv(0)), h = Math.max(Math.abs(y - yv(0)), 1.2);
        DD.set(o.r, { y: top.toFixed(1), height: h.toFixed(1) });
        o.lab.setAttribute('y', (o.v >= 0 ? top - 6 : top + h + 13).toFixed(1));
      });
    });
    return GW;
  }

  st.stepper([
    { say: '怎麼量「學回了多少力」？論文定義接觸力恢復率 CFR：只看接觸中的步驟，把「模型下的指令 − 示範的到達位置」投影到「示範的偏移」上，得到一個投影係數。1 表示沿示範偏移方向的分量完全恢復，0 表示沿這個方向的淨投影是零。拖拖看綠色箭頭：方向偏掉時 CFR 仍可能是 1，所以也要看指令誤差。',
      enter: function () {
        var g = toy(), v = { x: 0.8 * D.x + 30, y: 0.8 * D.y + 40 };
        g.set(v);
        g.leg.textContent = '綠色箭頭＝模型給的偏移（可拖曳綠點）';
        st.drag(g.tip, function (x, y) { v = { x: DD.clamp(x, 40, 420) - O.x, y: DD.clamp(y, 60, 400) - O.y }; g.set(v); });
      } },
    { say: '投影到反方向，CFR 就是負的；超過示範，就大於 1。論文不截斷這個值。這是離線算的：餵示範的畫面和狀態，看模型會下什麼指令。',
      enter: function () {
        var g = toy();
        st.anim(3200, function (t) {
          var a = t < 0.5 ? DD.lerp(1.3, -0.3, t / 0.5) : DD.lerp(-0.3, 1.0, (t - 0.5) / 0.5);
          g.set({ x: a * D.x - 25 * Math.sin(t * 6.28), y: a * D.y - 30 * Math.sin(t * 6.28) });
        });
      } },
    { say: '以下都是 π0.5、一個殘差種子。驗證集（基底訓練時用過；殘差沒拿它做梯度更新，但用它挑檢查點）：到達版幾乎是 0；加上殘差到 0.87～0.94；指令版自己就有 0.89～0.97。',
      enter: function () {
        bars(VAL, null, '驗證集：指令版 VLA 訓練時看過這些示範', '附錄表 C.1 右半；π0.5、一個殘差種子、離線；每組三根＝插頭、USB、按鈕');
        T(root, 20, 420, '驗證集＝基底訓練資料中、不給殘差訓練的 20%：基底訓練時看過（等於考古題）；殘差沒拿它做梯度更新，但用它挑檢查點。', 'sm');
      } },
    { say: '換成所有模型都沒看過的錄製：指令版掉到 0.54～0.71，加了殘差也只有 0.67～0.75；到達版＋殘差（ExTra）維持 0.81～1.02。指令版在留出資料上的 CFR 明顯下降；作者認為殘差是從當下的外力矩讀出偏移，所以較能推廣到新資料。',
      enter: function () {
        bars(HELD, VAL, '留出資料：所有模型都沒看過', '附錄表 C.1 左半；①＝2 段 USB 示範（訓練時排除）②＝另錄 43 段 USB ③＝另錄 46 段插頭');
        T(root, 20, 420, '虛線框＝同一個模型在驗證集上同一任務的值（①② 對 USB、③ 對插頭），方便比較；離線、一個殘差種子。', 'sm');
      } }
  ]);
});
