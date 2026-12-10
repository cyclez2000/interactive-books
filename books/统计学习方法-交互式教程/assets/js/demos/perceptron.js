/* LAB 02 · 感知机：误分类驱动的梯度下降 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('perceptron', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <div class="seg" id="pc-form">
          <button class="seg-btn is-active" data-value="primal">原始形式</button>
          <button class="seg-btn" data-value="dual">对偶形式</button>
        </div>
        <div class="spacer"></div>
        <div class="btn-row">
          <button class="btn btn--small" id="pc-new">换一组数据</button>
          <button class="btn btn--small" id="pc-reset">重置</button>
          <button class="btn btn--accent btn--small" id="pc-auto"><span class="play"></span>自动训练</button>
          <button class="btn btn--primary btn--small" id="pc-step">单步更新</button>
        </div>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="pc-canvas" style="cursor:default"></canvas>
        <div class="canvas-legend" id="pc-legend"></div>
        <div class="canvas-hint">虚线 = 历史超平面</div>
      </div>

      <div class="demo-split">
        <div class="controls controls--tight">
          <div class="control">
            <div class="control-head">
              <span class="control-label">学习率 η</span>
              <span class="control-value" id="pc-eta-val">1.0</span>
            </div>
            <input type="range" id="pc-eta" min="0.1" max="2" step="0.1" value="1">
          </div>
          <div class="control">
            <div class="control-head">
              <span class="control-label">数据间隔</span>
              <span class="control-value">线性可分</span>
            </div>
            <div class="note-line">两类样本被一条直线完全分开，感知机保证在有限步内收敛。</div>
          </div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">迭代</span><span class="readout-value" id="pc-iter">0</span></div>
            <div class="readout readout--accent"><span class="readout-label">误分类</span><span class="readout-value" id="pc-bad">0</span></div>
          </div>
          <div class="status-pill" id="pc-status">等待开始</div>
          <div class="note-line"><strong>w</strong> = <span id="pc-w" style="font-family:var(--mono)">(0, 0)</span>，b = <span id="pc-b" style="font-family:var(--mono)">0</span></div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#pc-canvas', stage);
    const etaSlider = SL.qs('#pc-eta', stage);
    const etaVal = SL.qs('#pc-eta-val', stage);
    const iterOut = SL.qs('#pc-iter', stage);
    const badOut = SL.qs('#pc-bad', stage);
    const statusEl = SL.qs('#pc-status', stage);
    const wOut = SL.qs('#pc-w', stage);
    const bOut = SL.qs('#pc-b', stage);
    const legendHost = SL.qs('#pc-legend', stage);
    const autoBtn = SL.qs('#pc-auto', stage);
    const stepBtn = SL.qs('#pc-step', stage);

    const VIEW = { x0: -2.05, x1: 2.05, y0: -2.05, y1: 2.05 };

    let form = 'primal';
    let points = [];
    let w = [0, 0];
    let b = 0;
    let alpha = [];
    let iter = 0;
    let ptr = 0;
    let history = [];
    let timer = null;
    let view = null;

    function generate() {
      const rng = Math.random;
      const ang = (rng() - 0.5) * 1.4;
      const nx = Math.cos(ang), ny = Math.sin(ang);
      const bias = (rng() - 0.5) * 0.6;
      const margin = 0.5;
      points = [];
      let guard = 0;
      while (points.length < 34 && guard++ < 4000) {
        const x = -1.75 + rng() * 3.5;
        const y = -1.75 + rng() * 3.5;
        const val = nx * x + ny * y + bias;
        if (Math.abs(val) < margin) continue;
        const label = val > 0 ? 1 : -1;
        points.push({ x, y, label });
      }
      // 类别数量均衡
      const pos = points.filter((p) => p.label === 1);
      const neg = points.filter((p) => p.label === -1);
      const n = Math.min(pos.length, neg.length, 17);
      points = pos.slice(0, n).concat(neg.slice(0, n));
    }

    function reset(regenerate) {
      stopAuto();
      if (regenerate) generate();
      w = [0, 0];
      b = 0;
      alpha = points.map(() => 0);
      iter = 0;
      ptr = 0;
      history = [];
      render();
    }

    function updateW() {
      if (form === 'dual') {
        let wx = 0, wy = 0;
        points.forEach((pt, i) => {
          wx += alpha[i] * pt.label * pt.x;
          wy += alpha[i] * pt.label * pt.y;
        });
        w = [wx, wy];
      }
    }

    function predict(pt) {
      return pt.label * (w[0] * pt.x + w[1] * pt.y + b);
    }

    function misclassified() {
      const out = [];
      for (let i = 0; i < points.length; i++) {
        if (predict(points[i]) <= 1e-9) out.push(i);
      }
      return out;
    }

    function step() {
      const bad = misclassified();
      if (!bad.length) {
        stopAuto();
        render();
        return false;
      }
      const i = bad[ptr % bad.length];
      ptr += 1;
      const pt = points[i];
      const eta = Number(etaSlider.value);
      if (form === 'primal') {
        w[0] += eta * pt.label * pt.x;
        w[1] += eta * pt.label * pt.y;
        b += eta * pt.label;
      } else {
        alpha[i] += eta;
        b += eta * pt.label;
        updateW();
      }
      iter += 1;
      history.push({ w: w.slice(), b });
      if (history.length > 8) history.shift();
      render();
      return true;
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
      autoBtn.classList.remove('is-running');
      autoBtn.innerHTML = '<span class="play"></span>自动训练';
    }

    autoBtn.addEventListener('click', () => {
      if (timer) { stopAuto(); return; }
      if (!misclassified().length) return;
      autoBtn.innerHTML = '<span class="pause"></span>暂停';
      timer = setInterval(() => {
        if (!step()) stopAuto();
      }, 230);
    });
    stepBtn.addEventListener('click', () => { stopAuto(); step(); });
    SL.qs('#pc-reset', stage).addEventListener('click', () => reset(false));
    SL.qs('#pc-new', stage).addEventListener('click', () => reset(true));
    etaSlider.addEventListener('input', () => {
      etaVal.textContent = Number(etaSlider.value).toFixed(1);
    });
    SL.segment(SL.qs('#pc-form', stage), (value) => {
      form = value;
      reset(false);
    });

    function drawBoundary(v, params, color, width, dash, p) {
      const [a, c] = params.w;
      const d = params.b;
      const norm = Math.hypot(a, c);
      if (norm < 1e-9) return;
      const px = -d * a / (norm * norm);
      const py = -d * c / (norm * norm);
      const dx = -c / norm;
      const dy = a / norm;
      v.line(px - dx * 12, py - dy * 12, px + dx * 12, py + dy * 12, color, width, dash || []);
    }

    function render() {
      const p = SL.palette();
      view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      // 背景分类区域
      const norm = Math.hypot(w[0], w[1]);
      if (norm > 1e-9) {
        const cell = 9;
        for (let px = 0; px < W; px += cell) {
          for (let py = 0; py < H; py += cell) {
            const val = w[0] * view.invX(px + cell / 2) + w[1] * view.invY(py + cell / 2) + b;
            ctx.fillStyle = val > 0
              ? SL.rgba(p.red, 0.07)
              : SL.rgba(p.teal, 0.07);
            ctx.fillRect(px, py, cell, cell);
          }
        }
      }

      // 历史超平面
      history.slice(0, -1).forEach((hst, idx) => {
        drawBoundary(view, hst, p.line, 1, [4, 4], p);
      });

      // 当前超平面
      drawBoundary(view, { w, b }, p.ink, 2.2, [], p);

      // 样本
      const bad = new Set(misclassified());
      points.forEach((pt, i) => {
        const color = pt.label === 1 ? p.red : p.teal;
        if (bad.has(i)) {
          view.point(pt.x, pt.y, 8.5, 'transparent', color, 1.3);
          ctx.save();
          ctx.setLineDash([2.5, 2.5]);
          ctx.beginPath();
          ctx.arc(view.X(pt.x), view.Y(pt.y), 8.5, 0, Math.PI * 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }
        view.point(pt.x, pt.y, 4.6, color, p.bg, 1.4);
        if (form === 'dual' && alpha[i] > 1e-9) {
          ctx.fillStyle = p.ink;
          ctx.font = '600 9px Consolas, monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`α=${SL.fmt(alpha[i], 1)}`, view.X(pt.x) + 8, view.Y(pt.y) - 8);
        }
      });

      SL.legend(legendHost, [
        { color: p.red, label: 'y = +1' },
        { color: p.teal, label: 'y = −1' },
        { color: p.ink, label: '当前超平面' },
        { color: p.line, label: '历史位置', line: true }
      ]);

      const badList = bad.size;
      iterOut.textContent = String(iter);
      badOut.textContent = String(badList);
      wOut.textContent = `(${SL.fmt(w[0], 2)}, ${SL.fmt(w[1], 2)})`;
      bOut.textContent = SL.fmt(b, 2);
      if (badList === 0 && iter > 0) {
        statusEl.textContent = `已收敛 · 共 ${iter} 次更新`;
        statusEl.className = 'status-pill';
      } else if (iter === 0) {
        statusEl.textContent = '等待开始';
        statusEl.className = 'status-pill';
      } else {
        statusEl.textContent = `训练中 · 还有 ${badList} 个误分类点`;
        statusEl.className = 'status-pill is-warn';
      }
    }

    generate();
    reset(false);
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { stopAuto(); offResize(); offTheme(); };
  });
})();
