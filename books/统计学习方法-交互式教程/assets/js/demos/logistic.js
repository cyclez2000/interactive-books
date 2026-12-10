/* LAB 06 · 逻辑斯谛回归 与 最大熵：从对数似然到指数族 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('logistic', function (stage) {
    stage.innerHTML = `
      <div class="tabs">
        <button class="tab-btn is-active" data-tab="lr">逻辑斯谛回归</button>
        <button class="tab-btn" data-tab="me">最大熵：约束下的骰子</button>
      </div>

      <div class="tab-panel" data-panel="lr">
        <div class="demo" style="margin-top:14px">
          <div class="demo-toolbar">
            <div class="btn-row">
              <button class="btn btn--primary btn--small" id="lr-step">单步梯度下降</button>
              <button class="btn btn--accent btn--small" id="lr-auto"><span class="play"></span>自动训练</button>
              <button class="btn btn--small" id="lr-run">直接训练至收敛</button>
              <button class="btn btn--ghost btn--small" id="lr-reset">重置参数</button>
              <button class="btn btn--ghost btn--small" id="lr-new">换一组数据</button>
            </div>
          </div>
          <div class="canvas-wrap ratio-169">
            <canvas id="lr-canvas"></canvas>
            <div class="canvas-hint">背景 = 预测为 +1 的概率</div>
            <div class="canvas-legend" id="lr-legend"></div>
          </div>
          <div class="demo-split">
            <div class="controls controls--tight">
              <div class="control">
                <div class="control-head">
                  <span class="control-label">学习率</span>
                  <span class="control-value" id="lr-lr-val">0.60</span>
                </div>
                <input type="range" id="lr-lr" min="0.05" max="2" step="0.05" value="0.6">
              </div>
              <div class="control">
                <div class="control-head">
                  <span class="control-label">L2 正则 λ</span>
                  <span class="control-value" id="lr-lam-val">0.010</span>
                </div>
                <input type="range" id="lr-lam" min="0" max="0.1" step="0.005" value="0.01">
              </div>
            </div>
            <div class="demo-side">
              <div class="readout-grid">
                <div class="readout"><span class="readout-label">交叉熵损失</span><span class="readout-value" id="lr-loss">—</span></div>
                <div class="readout readout--teal"><span class="readout-label">训练准确率</span><span class="readout-value" id="lr-acc">—</span></div>
                <div class="readout"><span class="readout-label">迭代</span><span class="readout-value" id="lr-iter">0</span></div>
                <div class="readout"><span class="readout-label">参数</span><span class="readout-value" id="lr-params" style="font-size:10px">—</span></div>
              </div>
              <div class="chart-label"><span>损失曲线</span><span id="lr-loss-min"></span></div>
              <div class="chart-box" style="height:76px"><canvas id="lr-chart"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="tab-panel" data-panel="me" hidden>
        <div class="demo" style="margin-top:14px">
          <p class="note-line" style="font-size:12px">在“期望值等于给定约束”的所有分布中，最大熵分布形如 \\(p_i \\propto e^{\\lambda i}\\)。拖动滑块改变约束 \\(E[X]=\\mu\\)，看看分布如何从均匀分布倾斜成指数族。</p>
          <div class="canvas-wrap ratio-21" style="max-width:640px;margin:0 auto">
            <canvas id="me-canvas"></canvas>
            <div class="canvas-legend" id="me-legend" style="top:9px;bottom:auto"></div>
          </div>
          <div class="controls controls--tight" style="grid-template-columns:minmax(0,1fr)">
            <div class="control">
              <div class="control-head">
                <span class="control-label">约束：骰子点数的期望 E[X]</span>
                <span class="control-value" id="me-mu-val">3.50</span>
              </div>
              <input type="range" id="me-mu" min="1.2" max="5.8" step="0.05" value="3.5">
            </div>
          </div>
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">参数 λ</span><span class="readout-value" id="me-lambda">0.000</span></div>
            <div class="readout readout--teal"><span class="readout-label">熵 H(p)</span><span class="readout-value" id="me-entropy">—</span></div>
            <div class="readout"><span class="readout-label">均匀分布熵 ln 6</span><span class="readout-value">1.792</span></div>
          </div>
          <div class="status-pill" id="me-status">μ = 3.5 时约束对均匀分布自然成立</div>
        </div>
      </div>
    `;

    /* ---------------- tabs ---------------- */
    const tabButtons = SL.qsa('.tab-btn', stage);
    const panels = SL.qsa('.tab-panel', stage);
    let activeTab = 'lr';
    function switchTab(name) {
      activeTab = name;
      tabButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === name));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== name; });
      if (name === 'lr') { lrRender(); } else { meRender(); }
    }
    tabButtons.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    /* ---------------- LR ---------------- */
    const canvas = SL.qs('#lr-canvas', stage);
    const chartCanvas = SL.qs('#lr-chart', stage);
    const legendHost = SL.qs('#lr-legend', stage);
    const lrSlider = SL.qs('#lr-lr', stage);
    const lamSlider = SL.qs('#lr-lam', stage);
    const lrVal = SL.qs('#lr-lr-val', stage);
    const lamVal = SL.qs('#lr-lam-val', stage);
    const lossOut = SL.qs('#lr-loss', stage);
    const accOut = SL.qs('#lr-acc', stage);
    const iterOut = SL.qs('#lr-iter', stage);
    const paramsOut = SL.qs('#lr-params', stage);
    const lossMinLabel = SL.qs('#lr-loss-min', stage);

    const VIEW = { x0: -2.5, x1: 2.5, y0: -2.5, y1: 2.5 };
    let data = [];
    let w = [0, 0], b = 0;
    let iter = 0;
    let lossHistory = [0];
    let timer = null;
    let view = null;
    let hoverPos = null;

    const sigmoid = (z) => 1 / (1 + Math.exp(-z));

    function generate() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      data = [];
      for (let i = 0; i < 42; i++) {
        data.push({ x: -0.7 + SL.gauss(rng) * 0.85, y: -0.55 + SL.gauss(rng) * 0.85, label: 0 });
      }
      for (let i = 0; i < 42; i++) {
        data.push({ x: 0.75 + SL.gauss(rng) * 0.85, y: 0.6 + SL.gauss(rng) * 0.85, label: 1 });
      }
      const keep = data.filter((p) => Math.abs(p.x) < 2.4 && Math.abs(p.y) < 2.4);
      data = keep;
    }

    function loss() {
      const lam = Number(lamSlider.value);
      let s = 0;
      for (const pt of data) {
        const p = sigmoid(w[0] * pt.x + w[1] * pt.y + b);
        s += -(pt.label * Math.log(p + 1e-12) + (1 - pt.label) * Math.log(1 - p + 1e-12));
      }
      return s / data.length + lam * (w[0] * w[0] + w[1] * w[1]) / 2;
    }

    function gradStep() {
      const lam = Number(lamSlider.value);
      const lr = Number(lrSlider.value);
      let gw0 = 0, gw1 = 0, gb = 0;
      for (const pt of data) {
        const p = sigmoid(w[0] * pt.x + w[1] * pt.y + b);
        const e = p - pt.label;
        gw0 += e * pt.x; gw1 += e * pt.y; gb += e;
      }
      const n = data.length;
      w[0] -= lr * (gw0 / n + lam * w[0]);
      w[1] -= lr * (gw1 / n + lam * w[1]);
      b -= lr * (gb / n);
      iter += 1;
      const l = loss();
      lossHistory.push(l);
      if (lossHistory.length > 400) lossHistory.shift();
    }

    function accuracy() {
      let c = 0;
      for (const pt of data) {
        const pred = sigmoid(w[0] * pt.x + w[1] * pt.y + b) > 0.5 ? 1 : 0;
        if (pred === pt.label) c += 1;
      }
      return c / data.length;
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
      const btn = SL.qs('#lr-auto', stage);
      btn.innerHTML = '<span class="play"></span>自动训练';
    }

    function lrRender() {
      const p = SL.palette();
      if (!view) view = null;
      view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      const cell = 8;
      for (let px = 0; px < W; px += cell) {
        for (let py = 0; py < H; py += cell) {
          const pr = sigmoid(w[0] * view.invX(px + cell / 2) + w[1] * view.invY(py + cell / 2) + b);
          ctx.fillStyle = pr >= 0.5
            ? SL.rgba(p.red, 0.16 * (pr - 0.5) * 2)
            : SL.rgba(p.teal, 0.16 * (0.5 - pr) * 2);
          ctx.fillRect(px, py, cell, cell);
        }
      }

      data.forEach((pt) => {
        const color = pt.label === 1 ? p.red : p.teal;
        view.point(pt.x, pt.y, 4.3, color, p.bg, 1.4);
      });

      // 决策边界 p = 0.5
      const norm = Math.hypot(w[0], w[1]);
      if (norm > 1e-9) {
        const px = -b * w[0] / (norm * norm);
        const py = -b * w[1] / (norm * norm);
        const dx = -w[1] / norm, dy = w[0] / norm;
        view.line(px - dx * 12, py - dy * 12, px + dx * 12, py + dy * 12, p.ink, 2.2);
      }

      if (hoverPos) {
        const pr = sigmoid(w[0] * hoverPos.x + w[1] * hoverPos.y + b);
        view.point(hoverPos.x, hoverPos.y, 5.5, pr > 0.5 ? p.red : p.teal, p.bg, 1.8);
        ctx.fillStyle = p.ink;
        ctx.font = '10px Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`P(y=1)=${pr.toFixed(3)}`, view.X(hoverPos.x) + 8, view.Y(hoverPos.y) - 9);
      }

      SL.legend(legendHost, [
        { color: p.red, label: 'y = +1' },
        { color: p.teal, label: 'y = −1' },
        { color: p.ink, label: 'P = 0.5' }
      ]);

      lossOut.textContent = loss().toFixed(4);
      accOut.textContent = SL.pct(accuracy(), 1);
      iterOut.textContent = String(iter);
      paramsOut.textContent = `w=(${w[0].toFixed(2)}, ${w[1].toFixed(2)})`;
      drawLossChart(p);
    }

    function drawLossChart(p) {
      const fit = SL.fitCanvas(chartCanvas);
      const { ctx, w: W, h: H } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      const pts = lossHistory;
      if (pts.length < 2) return;
      const max = Math.max(...pts), min = Math.min(...pts);
      const pad = 8;
      ctx.strokeStyle = p.red;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach((v, i) => {
        const x = pad + (i / (pts.length - 1)) * (W - pad * 2);
        const y = H - pad - ((v - min) / Math.max(1e-9, max - min)) * (H - pad * 2);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.font = '9px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(min.toFixed(3), pad, H - 3);
      lossMinLabel.textContent = `当前 ${pts[pts.length - 1].toFixed(4)}`;
    }

    function resetLR(newData) {
      stopAuto();
      if (newData) generate();
      w = [0, 0]; b = 0; iter = 0; lossHistory = [loss()];
      lrRender();
    }

    SL.qs('#lr-step', stage).addEventListener('click', () => { stopAuto(); gradStep(); lrRender(); });
    SL.qs('#lr-auto', stage).addEventListener('click', () => {
      if (timer) { stopAuto(); return; }
      const btn = SL.qs('#lr-auto', stage);
      btn.innerHTML = '<span class="pause"></span>暂停';
      timer = setInterval(() => {
        const before = lossHistory[lossHistory.length - 1];
        gradStep();
        lrRender();
        const now = lossHistory[lossHistory.length - 1];
        if (Math.abs(before - now) < 1e-7 || iter > 3000) stopAuto();
      }, 70);
    });
    SL.qs('#lr-run', stage).addEventListener('click', () => {
      stopAuto();
      for (let i = 0; i < 600; i++) {
        const before = lossHistory[lossHistory.length - 1];
        gradStep();
        if (Math.abs(before - lossHistory[lossHistory.length - 1]) < 1e-9) break;
      }
      lrRender();
    });
    SL.qs('#lr-reset', stage).addEventListener('click', () => resetLR(false));
    SL.qs('#lr-new', stage).addEventListener('click', () => resetLR(true));
    lrSlider.addEventListener('input', () => { lrVal.textContent = Number(lrSlider.value).toFixed(2); });
    lamSlider.addEventListener('input', () => { lamVal.textContent = Number(lamSlider.value).toFixed(3); lrRender(); });

    const viewProxy = { invX: (px) => (view ? view.invX(px) : 0), invY: (py) => (view ? view.invY(py) : 0) };
    SL.pointer(canvas, viewProxy, {
      move(d) { hoverPos = { x: d.x, y: d.y }; lrRender(); },
      leave() { hoverPos = null; lrRender(); }
    });

    /* ---------------- MaxEnt dice ---------------- */
    const meCanvas = SL.qs('#me-canvas', stage);
    const meSlider = SL.qs('#me-mu', stage);
    const meMuVal = SL.qs('#me-mu-val', stage);
    const meLambda = SL.qs('#me-lambda', stage);
    const meEntropy = SL.qs('#me-entropy', stage);
    const meStatus = SL.qs('#me-status', stage);
    const meLegend = SL.qs('#me-legend', stage);

    function solveLambda(mu) {
      let lo = -6, hi = 6;
      for (let it = 0; it < 80; it++) {
        const mid = (lo + hi) / 2;
        let z = 0, mean = 0;
        for (let i = 1; i <= 6; i++) { const e = Math.exp(mid * i); z += e; mean += i * e; }
        mean /= z;
        if (mean < mu) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    }

    function meRender() {
      const p = SL.palette();
      const mu = Number(meSlider.value);
      meMuVal.textContent = mu.toFixed(2);
      meSlider.style.setProperty('--fill', `${((mu - 1.2) / 4.6) * 100}%`);
      const lambda = solveLambda(mu);
      const probs = [];
      let z = 0;
      for (let i = 1; i <= 6; i++) { const v = Math.exp(lambda * i); probs.push(v); z += v; }
      for (let i = 0; i < 6; i++) probs[i] /= z;
      let H = 0;
      probs.forEach((pr) => { if (pr > 0) H -= pr * Math.log(pr); });

      meLambda.textContent = lambda.toFixed(3);
      meEntropy.textContent = `${H.toFixed(3)} / ${(H / Math.log(6) * 100).toFixed(1)}%`;
      meStatus.textContent = Math.abs(mu - 3.5) < 0.03
        ? 'μ = 3.5 时约束对均匀分布自然成立，最大熵分布就是均匀分布'
        : mu > 3.5
          ? '约束把概率质量推向大点数：分布向右侧指数倾斜'
          : '约束把概率质量推向小点数：分布向左侧指数倾斜';
      meStatus.className = 'status-pill';

      const fit = SL.fitCanvas(meCanvas);
      const { ctx, w: W, h: Hgt } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, Hgt);
      const padL = 30, padR = 16, padT = 16, padB = 26;
      const groupW = (W - padL - padR) / 6;
      const maxP = Math.max(0.35, ...probs);
      const yBase = Hgt - padB;
      const yFor = (v) => yBase - (v / maxP) * (Hgt - padT - padB);

      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, yBase);
      ctx.lineTo(W - padR, yBase);
      ctx.stroke();

      ctx.font = '9px Consolas, monospace';
      for (let i = 0; i < 6; i++) {
        const cx = padL + groupW * (i + 0.5);
        const barW = Math.min(26, groupW * 0.32);
        // 均匀分布（虚线轮廓）
        const yu = yFor(1 / 6);
        ctx.strokeStyle = p.line;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(cx - barW - 2, yu, barW, yBase - yu);
        ctx.setLineDash([]);
        // 最大熵分布
        const yv = yFor(probs[i]);
        ctx.fillStyle = SL.rgba(p.red, 0.82);
        ctx.fillRect(cx + 2, yv, barW, yBase - yv);
        ctx.fillStyle = p.ink;
        ctx.textAlign = 'center';
        ctx.fillText(probs[i].toFixed(3), cx + 2 + barW / 2, yv - 4);
        ctx.fillStyle = p.muted;
        ctx.fillText(String(i + 1), cx, yBase + 13);
      }
      SL.legend(meLegend, [
        { color: p.red, label: '最大熵分布 pᵢ ∝ e^(λi)' },
        { color: p.line, label: '均匀分布 1/6' }
      ]);
    }

    meSlider.addEventListener('input', meRender);

    generate();
    resetLR(false);
    const offResize = SL.observe(canvas.parentElement, lrRender);
    const offTheme = SL.onTheme(() => { lrRender(); meRender(); });
    meRender();

    return () => { stopAuto(); offResize(); offTheme(); };
  });
})();
