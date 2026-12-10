/* LAB 01 · 过拟合观察台：多项式阶数、正则化与泛化误差 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('overview', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">模型复杂度</span>
        <div class="seg" id="quick-degree">
          <button class="seg-btn" data-value="1">d = 1</button>
          <button class="seg-btn" data-value="3">d = 3</button>
          <button class="seg-btn is-active" data-value="5">d = 5</button>
          <button class="seg-btn" data-value="11">d = 11</button>
        </div>
        <div class="spacer"></div>
        <button class="btn btn--small" id="resample">重新采样噪声</button>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="ov-main"></canvas>
        <div class="canvas-hint">红色曲线 = 当前模型</div>
        <div class="canvas-legend" id="ov-legend"></div>
      </div>

      <div class="controls controls--two">
        <div class="control">
          <div class="control-head">
            <span class="control-label">多项式阶数 d（模型复杂度）</span>
            <span class="control-value" id="ov-d-val">5</span>
          </div>
          <input type="range" id="ov-d" min="1" max="12" step="1" value="5">
        </div>
        <div class="control">
          <div class="control-head">
            <span class="control-label">L2 正则化强度 λ</span>
            <span class="control-value" id="ov-lam-val">0.001</span>
          </div>
          <input type="range" id="ov-lam" min="-6" max="-1" step="0.1" value="-3">
        </div>
      </div>

      <div class="readout-grid">
        <div class="readout"><span class="readout-label">训练误差</span><span class="readout-value" id="ov-train">—</span></div>
        <div class="readout readout--accent"><span class="readout-label">测试误差</span><span class="readout-value" id="ov-test">—</span></div>
        <div class="readout"><span class="readout-label">泛化差距</span><span class="readout-value" id="ov-gap">—</span></div>
        <div class="readout readout--teal"><span class="readout-label">诊断</span><span class="readout-value" id="ov-diag" style="font-size:11px">—</span></div>
      </div>

      <div>
        <div class="chart-label"><span>测试误差 · 随复杂度变化</span><span id="ov-min-label"></span></div>
        <div class="chart-box" style="height:104px"><canvas id="ov-chart"></canvas></div>
      </div>
    `;

    const mainCanvas = SL.qs('#ov-main', stage);
    const chartCanvas = SL.qs('#ov-chart', stage);
    const dSlider = SL.qs('#ov-d', stage);
    const lamSlider = SL.qs('#ov-lam', stage);
    const dVal = SL.qs('#ov-d-val', stage);
    const lamVal = SL.qs('#ov-lam-val', stage);
    const trainOut = SL.qs('#ov-train', stage);
    const testOut = SL.qs('#ov-test', stage);
    const gapOut = SL.qs('#ov-gap', stage);
    const diagOut = SL.qs('#ov-diag', stage);
    const minLabel = SL.qs('#ov-min-label', stage);
    const legendHost = SL.qs('#ov-legend', stage);

    let rng = SL.seeded(20240501);
    let train = [];
    let test = [];

    const TRUE_FN = (x) => 0.6 * Math.sin(Math.PI * 1.6 * x) + 0.25 * x - 0.05;
    const Y_MIN = -1.5, Y_MAX = 1.6;

    function sampleData(seed) {
      rng = SL.seeded(seed);
      train = [];
      test = [];
      for (let i = 0; i < 20; i++) {
        const x = -1 + 2 * (i / 19) + (rng() - 0.5) * 0.05;
        train.push({ x, y: TRUE_FN(x) + SL.gauss(rng) * 0.16 });
      }
      for (let i = 0; i < 160; i++) {
        const x = -1 + 2 * (i / 159);
        test.push({ x, y: TRUE_FN(x) + SL.gauss(rng) * 0.16 });
      }
    }

    function designRow(x, d) {
      const row = [];
      for (let p = 0; p <= d; p++) row.push(Math.pow(x, p));
      return row;
    }

    function ridgeFit(d, lam) {
      const n = d + 1;
      const XtX = Array.from({ length: n }, () => new Array(n).fill(0));
      const Xty = new Array(n).fill(0);
      for (const pt of train) {
        const row = designRow(pt.x, d);
        for (let i = 0; i < n; i++) {
          Xty[i] += row[i] * pt.y;
          for (let j = 0; j < n; j++) XtX[i][j] += row[i] * row[j];
        }
      }
      for (let i = 1; i < n; i++) XtX[i][i] += lam;
      XtX[0][0] += 1e-9;
      return SL.solveLinear(XtX, Xty);
    }

    function evalFit(coef, x) {
      let y = 0;
      for (let p = 0; p < coef.length; p++) y += coef[p] * Math.pow(x, p);
      return y;
    }

    function mse(coef, data) {
      let s = 0;
      for (const pt of data) {
        const e = evalFit(coef, pt.x) - pt.y;
        s += e * e;
      }
      return s / data.length;
    }

    let cache = null;

    function computeAll() {
      const lam = Math.pow(10, Number(lamSlider.value));
      const fits = [];
      for (let d = 1; d <= 12; d++) {
        const coef = ridgeFit(d, lam);
        fits.push({ d, coef, train: coef ? mse(coef, train) : NaN, test: coef ? mse(coef, test) : NaN });
      }
      cache = fits;
      return fits;
    }

    function updateFill(input) {
      const min = Number(input.min), max = Number(input.max);
      const v = Number(input.value);
      input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
    }

    function drawMain(fit, p) {
      const view = SL.makeView(mainCanvas, { x0: -1.15, x1: 1.15, y0: Y_MIN, y1: Y_MAX }, 22);
      const { ctx, w, h, X, Y } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);
      SL.drawGrid(ctx, w, h, p, 30);

      // 零轴
      view.line(-1.15, 0, 1.15, 0, p.line, 1);

      // 真实函数
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.strokeStyle = p.muted;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let px = 0; px <= w; px += 2) {
        const x = view.invX(px);
        const y = TRUE_FN(x);
        if (px === 0) ctx.moveTo(px, Y(y)); else ctx.lineTo(px, Y(y));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // 拟合曲线
      if (fit && fit.coef) {
        ctx.strokeStyle = p.red;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let px = 0; px <= w; px += 1.5) {
          const x = view.invX(px);
          const y = evalFit(fit.coef, x);
          if (px === 0) ctx.moveTo(px, Y(y)); else ctx.lineTo(px, Y(y));
        }
        ctx.stroke();
      }
      ctx.restore();

      // 训练样本
      for (const pt of train) {
        view.point(pt.x, pt.y, 3.6, p.teal, p.bg, 1.4);
      }

      // 图例条
      SL.legend(legendHost, [
        { color: p.teal, label: '训练样本' },
        { color: p.red, label: '拟合曲线' },
        { color: p.muted, label: '真实函数' }
      ]);
    }

    function drawChart(fits, current, p) {
      const box = chartCanvas.parentElement;
      const fit = SL.fitCanvas(chartCanvas);
      const { ctx, w, h } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);
      const padL = 34, padR = 12, padT = 12, padB = 20;
      const vals = fits.map((f) => f.test).filter(Number.isFinite);
      const yMax = Math.min(Math.max(...vals) * 1.12, 2.2) || 1;
      const x = (d) => padL + ((d - 1) / 11) * (w - padL - padR);
      const y = (v) => h - padB - (Math.min(v, yMax) / yMax) * (h - padT - padB);

      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, h - padB);
      ctx.lineTo(w - padR, h - padB);
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '9px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(yMax.toFixed(2), padL - 5, padT + 8);
      ctx.fillText('0', padL - 5, h - padB + 2);
      ctx.textAlign = 'center';
      for (const d of [1, 4, 8, 12]) ctx.fillText(String(d), x(d), h - 6);
      ctx.textAlign = 'left';
      ctx.fillText('阶数 d →', padL + 2, padT + 9);

      // 曲线
      ctx.strokeStyle = p.red;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      fits.forEach((f, i) => {
        const px = x(f.d), py = y(f.test);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();

      // 最小点
      let best = fits[0];
      for (const f of fits) if (f.test < best.test) best = f;
      ctx.strokeStyle = p.line;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x(best.d), padT);
      ctx.lineTo(x(best.d), h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.muted;
      ctx.textAlign = 'center';
      ctx.fillText('最优', x(best.d), padT + 9);
      minLabel.textContent = `最优阶数 d = ${best.d} · 测试误差 ${SL.fmt(best.test, 3)}`;

      // 当前点
      const cur = fits[current - 1];
      ctx.fillStyle = p.red;
      ctx.beginPath();
      ctx.arc(x(cur.d), y(cur.test), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.bg;
      ctx.beginPath();
      ctx.arc(x(cur.d), y(cur.test), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    function render() {
      const p = SL.palette();
      const d = Number(dSlider.value);
      const lam = Number(lamSlider.value);
      dVal.textContent = String(d);
      lamVal.textContent = Math.pow(10, lam).toFixed(lam > -1.5 ? 2 : 4).replace(/0+$/, '').replace(/\.$/, '');
      updateFill(dSlider);
      updateFill(lamSlider);
      const fits = computeAll();
      const fit = fits[d - 1];
      drawMain(fit, p);
      drawChart(fits, d, p);

      trainOut.textContent = SL.fmt(fit.train, 3);
      testOut.textContent = SL.fmt(fit.test, 3);
      gapOut.textContent = SL.fmt(fit.test - fit.train, 3);
      let diag = '复杂度适中';
      let cls = 'var(--teal)';
      if (fit.train > 0.05) { diag = '高偏差 · 欠拟合'; cls = 'var(--gold)'; }
      else if (fit.test - fit.train > 0.045) { diag = '高方差 · 过拟合'; cls = 'var(--accent)'; }
      diagOut.textContent = diag;
      diagOut.style.color = cls;
    }

    dSlider.addEventListener('input', render);
    lamSlider.addEventListener('input', SL.debounce(render, 80));
    SL.qs('#resample', stage).addEventListener('click', () => {
      sampleData(Math.floor(Math.random() * 1e9));
      render();
    });
    SL.segment(SL.qs('#quick-degree', stage), (value) => {
      dSlider.value = value;
      render();
    });

    // 滑块与快捷段保持同步
    dSlider.addEventListener('input', () => {
      SL.qsa('#quick-degree .seg-btn', stage).forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.value) === Number(dSlider.value));
      });
    });

    sampleData(20240501);
    const offResize = SL.observe(stage.querySelector('.canvas-wrap'), render);
    const offChart = SL.observe(chartCanvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { offResize(); offChart(); offTheme(); };
  });
})();
