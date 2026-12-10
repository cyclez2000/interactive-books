/* WARM UP · 预备课：模型、参数与损失的最小实验 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('warmup', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <div class="btn-row">
          <button class="btn btn--accent btn--small" id="wu-auto"><span class="play"></span>让机器自己调</button>
          <button class="btn btn--small" id="wu-best">直接给出最优直线</button>
          <button class="btn btn--ghost btn--small" id="wu-reset">重置</button>
          <button class="btn btn--ghost btn--small" id="wu-new">换一批点</button>
        </div>
        <div class="spacer"></div>
        <span class="demo-toolbar-label">模型：y = w · x + b</span>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="wu-canvas"></canvas>
        <div class="canvas-hint">虚线 = 每个点的误差</div>
        <div class="canvas-legend" id="wu-legend"></div>
      </div>

      <div class="demo-split">
        <div class="controls controls--tight">
          <div class="control">
            <div class="control-head">
              <span class="control-label">旋钮 w（直线倾斜程度）</span>
              <span class="control-value" id="wu-w-val">0.00</span>
            </div>
            <input type="range" id="wu-w" min="-2" max="2" step="0.01" value="0">
          </div>
          <div class="control">
            <div class="control-head">
              <span class="control-label">旋钮 b（直线上下位置）</span>
              <span class="control-value" id="wu-b-val">0.00</span>
            </div>
            <input type="range" id="wu-b" min="-1.5" max="1.5" step="0.01" value="0">
          </div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout readout--accent"><span class="readout-label">损失（平均误差²）</span><span class="readout-value" id="wu-loss">—</span></div>
            <div class="readout"><span class="readout-label">调整次数</span><span class="readout-value" id="wu-iter">0</span></div>
          </div>
          <div class="status-pill" id="wu-status">先随便定一条线，再让它变小</div>
          <div class="note-line">机器“学习”的过程，就是不断微调 w 和 b，让所有点的竖直误差平方的平均值变小。</div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#wu-canvas', stage);
    const wSlider = SL.qs('#wu-w', stage);
    const bSlider = SL.qs('#wu-b', stage);
    const wVal = SL.qs('#wu-w-val', stage);
    const bVal = SL.qs('#wu-b-val', stage);
    const lossOut = SL.qs('#wu-loss', stage);
    const iterOut = SL.qs('#wu-iter', stage);
    const statusEl = SL.qs('#wu-status', stage);
    const legendHost = SL.qs('#wu-legend', stage);
    const autoBtn = SL.qs('#wu-auto', stage);

    const VIEW = { x0: -1.9, x1: 1.9, y0: -1.9, y1: 1.9 };
    let data = [];
    let w = 0, b = 0;
    let iter = 0;
    let timer = null;
    let view = null;

    function noise(rng) {
      return SL.gauss(rng) * 0.34;
    }

    function generate() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      data = [];
      for (let i = 0; i < 18; i++) {
        const x = -1.5 + 3 * (i / 17) + (rng() - 0.5) * 0.12;
        data.push({ x, y: 1.05 * x + 0.35 + noise(rng) });
      }
    }

    function mse(wv, bv) {
      let s = 0;
      for (const pt of data) {
        const e = wv * pt.x + bv - pt.y;
        s += e * e;
      }
      return s / data.length;
    }

    function bestFit() {
      const n = data.length;
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const pt of data) {
        sx += pt.x; sy += pt.y; sxx += pt.x * pt.x; sxy += pt.x * pt.y;
      }
      const denom = n * sxx - sx * sx;
      if (Math.abs(denom) < 1e-9) return { w: 0, b: sy / n };
      const wv = (n * sxy - sx * sy) / denom;
      return { w: wv, b: (sy - wv * sx) / n };
    }

    function gradientStep() {
      let gw = 0, gb = 0;
      const n = data.length;
      for (const pt of data) {
        const e = w * pt.x + b - pt.y;
        gw += 2 * e * pt.x / n;
        gb += 2 * e / n;
      }
      const lr = 0.22;
      w -= lr * gw;
      b -= lr * gb;
      w = SL.clamp(w, -4, 4);
      b = SL.clamp(b, -4, 4);
      iter += 1;
      return Math.hypot(gw, gb);
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
      autoBtn.innerHTML = '<span class="play"></span>让机器自己调';
    }

    function updateFill(el) {
      const min = Number(el.min), max = Number(el.max);
      el.style.setProperty('--fill', `${((Number(el.value) - min) / (max - min)) * 100}%`);
    }

    function render() {
      const p = SL.palette();
      view = SL.makeView(canvas, VIEW, 20);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      // 坐标轴
      view.line(-1.9, 0, 1.9, 0, p.line, 1.2);
      view.line(0, -1.9, 0, 1.9, p.line, 1.2);

      // 误差线
      for (const pt of data) {
        const pred = w * pt.x + b;
        ctx.save();
        ctx.strokeStyle = SL.rgba(p.gold, .75);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(view.X(pt.x), view.Y(pt.y));
        ctx.lineTo(view.X(pt.x), view.Y(pred));
        ctx.stroke();
        ctx.restore();
      }

      // 直线
      view.line(-1.9, w * -1.9 + b, 1.9, w * 1.9 + b, p.red, 2.6);

      // 样本
      for (const pt of data) {
        view.point(pt.x, pt.y, 4.6, p.teal, p.bg, 1.5);
      }

      SL.legend(legendHost, [
        { color: p.teal, label: '训练样本' },
        { color: p.red, label: '模型 y = w·x + b' },
        { color: p.gold, label: '误差' }
      ]);

      wVal.textContent = w.toFixed(2);
      bVal.textContent = b.toFixed(2);
      lossOut.textContent = mse(w, b).toFixed(4);
      iterOut.textContent = String(iter);
      if (!timer) {
        statusEl.textContent = iter === 0
          ? '先随便定一条线，再让它变小'
          : `损失 ${mse(w, b).toFixed(4)} · 越小说明直线越贴合`;
        statusEl.className = 'status-pill';
      }
    }

    function syncSliders() {
      wSlider.value = SL.clamp(w, Number(wSlider.min), Number(wSlider.max));
      bSlider.value = SL.clamp(b, Number(bSlider.min), Number(bSlider.max));
      updateFill(wSlider);
      updateFill(bSlider);
    }

    autoBtn.addEventListener('click', () => {
      if (timer) { stopAuto(); render(); return; }
      autoBtn.innerHTML = '<span class="pause"></span>暂停';
      timer = setInterval(() => {
        const g = gradientStep();
        syncSliders();
        render();
        if (g < 1e-4 || iter > 2000) {
          stopAuto();
          statusEl.textContent = `训练完成 · 损失降到 ${mse(w, b).toFixed(4)}`;
          statusEl.className = 'status-pill is-stop';
          render();
        } else {
          statusEl.textContent = `正在调整 · 第 ${iter} 次 · 损失 ${mse(w, b).toFixed(4)}`;
          statusEl.className = 'status-pill is-warn';
        }
      }, 90);
    });

    SL.qs('#wu-best', stage).addEventListener('click', () => {
      stopAuto();
      const fit = bestFit();
      w = fit.w; b = fit.b; iter += 1;
      syncSliders();
      render();
      statusEl.textContent = `这是让损失最小的那条线 · 损失 ${mse(w, b).toFixed(4)}`;
      statusEl.className = 'status-pill is-stop';
    });

    SL.qs('#wu-reset', stage).addEventListener('click', () => {
      stopAuto();
      w = 0; b = 0; iter = 0;
      syncSliders();
      render();
    });

    SL.qs('#wu-new', stage).addEventListener('click', () => {
      stopAuto();
      generate();
      w = 0; b = 0; iter = 0;
      syncSliders();
      render();
    });

    wSlider.addEventListener('input', () => {
      stopAuto();
      w = Number(wSlider.value);
      updateFill(wSlider);
      render();
    });
    bSlider.addEventListener('input', () => {
      stopAuto();
      b = Number(bSlider.value);
      updateFill(bSlider);
      render();
    });

    generate();
    syncSliders();
    render();
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { stopAuto(); offResize(); offTheme(); };
  });
})();
