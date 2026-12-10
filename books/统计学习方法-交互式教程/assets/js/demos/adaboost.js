/* LAB 08 · AdaBoost：把弱分类器串成强分类器 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('adaboost', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <div class="btn-row">
          <button class="btn btn--primary btn--small" id="ab-step">训练一轮</button>
          <button class="btn btn--accent btn--small" id="ab-five">连续 5 轮</button>
          <button class="btn btn--small" id="ab-reset">重置</button>
          <button class="btn btn--ghost btn--small" id="ab-new">换一组数据</button>
        </div>
        <div class="spacer"></div>
        <span class="demo-toolbar-label">弱分类器：深度为 1 的决策树桩</span>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="ab-canvas" style="cursor:default"></canvas>
        <div class="canvas-hint">圆点越大 = 样本权重越高</div>
        <div class="canvas-legend" id="ab-legend"></div>
      </div>

      <div class="demo-split">
        <div>
          <div class="chart-label"><span>每一轮的加权误差 ε 与集成误差</span><span id="ab-round-note"></span></div>
          <div class="chart-box" style="height:104px"><canvas id="ab-chart"></canvas></div>
          <div class="chart-label" style="margin-top:8px"><span>本轮弱分类器</span></div>
          <div class="path-list" id="ab-list"></div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">轮数 m</span><span class="readout-value" id="ab-m">0</span></div>
            <div class="readout readout--accent"><span class="readout-label">加权误差 ε</span><span class="readout-value" id="ab-eps">—</span></div>
            <div class="readout"><span class="readout-label">系数 α</span><span class="readout-value" id="ab-alpha">—</span></div>
            <div class="readout readout--teal"><span class="readout-label">集成误差</span><span class="readout-value" id="ab-err">—</span></div>
          </div>
          <div class="status-pill" id="ab-status">等待训练</div>
          <div class="note-line">每轮结束后，被分错的样本权重按 <strong>e^α</strong> 放大，下一个分类器被迫关注它们。</div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#ab-canvas', stage);
    const chartCanvas = SL.qs('#ab-chart', stage);
    const legendHost = SL.qs('#ab-legend', stage);
    const listHost = SL.qs('#ab-list', stage);
    const mOut = SL.qs('#ab-m', stage);
    const epsOut = SL.qs('#ab-eps', stage);
    const alphaOut = SL.qs('#ab-alpha', stage);
    const errOut = SL.qs('#ab-err', stage);
    const statusEl = SL.qs('#ab-status', stage);
    const roundNote = SL.qs('#ab-round-note', stage);

    const VIEW = { x0: -1.7, x1: 1.7, y0: -1.7, y1: 1.7 };
    let data = [];
    let weights = [];
    let stumps = [];
    let history = [];
    let maxRounds = 40;

    function generate() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      data = [];
      const n = 16;
      for (let i = 0; i < n; i++) {
        const t = (i / (n - 1)) * Math.PI;
        data.push({
          x: 0.95 * Math.cos(t) + SL.gauss(rng) * 0.09,
          y: 0.95 * Math.sin(t) + SL.gauss(rng) * 0.09,
          label: 1
        });
      }
      for (let i = 0; i < n; i++) {
        const t = (i / (n - 1)) * Math.PI;
        data.push({
          x: 0.475 - 0.95 * Math.cos(t) + SL.gauss(rng) * 0.09,
          y: 0.475 - 0.95 * Math.sin(t) + SL.gauss(rng) * 0.09,
          label: -1
        });
      }
      weights = data.map(() => 1 / data.length);
      stumps = [];
      history = [];
    }

    function stumpPredict(s, pt) {
      const v = s.feature === 0 ? pt.x : pt.y;
      return (v > s.threshold ? 1 : -1) * s.polarity;
    }

    function bestStump() {
      let best = null;
      for (const feature of [0, 1]) {
        const values = data.map((p) => (feature === 0 ? p.x : p.y));
        const sorted = values.slice().sort((a, b) => a - b);
        const thresholds = [];
        for (let i = 0; i < sorted.length - 1; i++) {
          if (sorted[i + 1] - sorted[i] > 1e-9) thresholds.push((sorted[i] + sorted[i + 1]) / 2);
        }
        for (const threshold of thresholds) {
          for (const polarity of [1, -1]) {
            const s = { feature, threshold, polarity };
            let err = 0;
            for (let i = 0; i < data.length; i++) {
              if (stumpPredict(s, data[i]) !== data[i].label) err += weights[i];
            }
            if (!best || err < best.err) best = { ...s, err };
          }
        }
      }
      return best;
    }

    function ensemble(x, y) {
      let s = 0;
      for (const st of stumps) s += st.alpha * stumpPredict(st, { x, y });
      return s;
    }

    function ensembleError() {
      if (!stumps.length) return 0.5;
      let wrong = 0;
      for (const pt of data) {
        if (Math.sign(ensemble(pt.x, pt.y)) !== pt.label) wrong += 1;
      }
      return wrong / data.length;
    }

    function trainRound() {
      if (stumps.length >= maxRounds) return;
      const s = bestStump();
      if (!s) return;
      const eps = SL.clamp(s.err, 1e-6, 1 - 1e-6);
      const alpha = 0.5 * Math.log((1 - eps) / eps);
      s.alpha = alpha;
      s.eps = s.err;
      s.weightedErr = s.err;
      s.round = stumps.length + 1;
      stumps.push(s);
      history.push({ eps, err: 0 });
      // 更新权重
      let z = 0;
      for (let i = 0; i < data.length; i++) {
        const pred = stumpPredict(s, data[i]);
        weights[i] *= Math.exp(-alpha * data[i].label * pred);
        z += weights[i];
      }
      for (let i = 0; i < weights.length; i++) weights[i] /= z;
      // 记录集成误差
      history[history.length - 1].err = ensembleError();
    }

    function reset(regenerate) {
      if (regenerate) generate();
      else {
        weights = data.map(() => 1 / data.length);
        stumps = [];
        history = [];
      }
      render();
    }

    function render() {
      const p = SL.palette();
      const view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      // 集成决策区域
      if (stumps.length) {
        const cell = 7;
        for (let gx = 0; gx < W; gx += cell) {
          for (let gy = 0; gy < H; gy += cell) {
            const v = ensemble(view.invX(gx + cell / 2), view.invY(gy + cell / 2));
            const a = 0.04 + 0.1 * Math.min(1, Math.abs(v));
            ctx.fillStyle = v > 0 ? SL.rgba(p.red, a) : SL.rgba(p.teal, a);
            ctx.fillRect(gx, gy, cell, cell);
          }
        }
      }

      // 历史弱分类器
      stumps.slice(0, -1).forEach((s) => drawStump(view, s, p.line, 1, [3, 4], p));
      if (stumps.length) drawStump(view, stumps[stumps.length - 1], p.ink, 2.2, [], p);

      // 样本
      const maxW = Math.max(...weights, 1e-9);
      data.forEach((pt, i) => {
        const r = 4 + 13 * Math.pow(weights[i] / maxW, 0.65);
        const color = pt.label === 1 ? p.red : p.teal;
        const missed = stumps.length ? Math.sign(ensemble(pt.x, pt.y)) !== pt.label : false;
        ctx.save();
        if (missed) {
          ctx.setLineDash([2.5, 2.5]);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(view.X(pt.x), view.Y(pt.y), r + 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        view.point(pt.x, pt.y, r, SL.rgba(color, .82), p.bg, 1.3);
      });

      SL.legend(legendHost, [
        { color: p.red, label: 'y = +1' },
        { color: p.teal, label: 'y = −1' },
        { color: p.ink, label: '最新树桩' }
      ]);

      mOut.textContent = String(stumps.length);
      if (stumps.length) {
        const last = stumps[stumps.length - 1];
        epsOut.textContent = last.eps.toFixed(3);
        alphaOut.textContent = last.alpha.toFixed(3);
        errOut.textContent = SL.pct(ensembleError(), 1);
        const dir = last.polarity === 1 ? '大于阈值判 +1' : '大于阈值判 −1';
        statusEl.textContent = `第 ${last.round} 轮 · 沿 ${last.feature === 0 ? 'x₁' : 'x₂'} 在 ${last.threshold.toFixed(2)} 处切分（${dir}）`;
        statusEl.className = last.eps < 0.5 ? 'status-pill' : 'status-pill is-warn';
        roundNote.textContent = `ε 越小，α 越大：本轮 α = ${last.alpha.toFixed(3)}`;
      } else {
        epsOut.textContent = '—';
        alphaOut.textContent = '—';
        errOut.textContent = SL.pct(0.5, 1);
        statusEl.textContent = '等待训练';
        statusEl.className = 'status-pill';
        roundNote.textContent = '';
      }

      // 列表（最近 6 轮，倒序）
      const recent = stumps.slice(-6).reverse();
      listHost.innerHTML = recent.map((s) => `
        <div class="path-row">
          <span class="path-rank">m=${s.round}</span>
          <span class="path-tags"><span>${s.feature === 0 ? 'x₁' : 'x₂'} ${s.polarity === 1 ? '>' : '<'} ${s.threshold.toFixed(2)}</span></span>
          <span class="path-score">α=${s.alpha.toFixed(2)}</span>
        </div>`).join('') || '<div class="path-row"><span class="path-rank">—</span><span class="path-tags"><span>还没有弱分类器</span></span></div>';

      drawChart(p);
    }

    function drawStump(view, s, color, width, dash, p) {
      if (s.feature === 0) {
        view.line(s.threshold, -1.7, s.threshold, 1.7, color, width, dash);
      } else {
        view.line(-1.7, s.threshold, 1.7, s.threshold, color, width, dash);
      }
    }

    function drawChart(p) {
      const fit = SL.fitCanvas(chartCanvas);
      const { ctx, w: W, h: H } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      const padL = 28, padR = 10, padT = 10, padB = 16;
      ctx.strokeStyle = p.grid;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, H - padB);
      ctx.lineTo(W - padR, H - padB);
      ctx.stroke();

      const n = Math.max(12, history.length);
      const bw = (W - padL - padR) / n;
      history.forEach((h, i) => {
        const x = padL + i * bw;
        const bh = (h.eps) * (H - padT - padB);
        ctx.fillStyle = SL.rgba(p.gold, .55);
        ctx.fillRect(x + 1, H - padB - bh, Math.max(2, bw - 2), bh);
      });
      // 集成误差折线
      if (history.length) {
        ctx.strokeStyle = p.red;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        history.forEach((h, i) => {
          const x = padL + (i + 0.5) * bw;
          const y = H - padB - h.err * (H - padT - padB);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.fillStyle = p.muted;
      ctx.font = '9px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('1.0', 4, padT + 8);
      ctx.fillText('0', 4, H - padB);
      ctx.textAlign = 'right';
      ctx.fillText(`m=${history.length}`, W - padR, padT + 8);
    }

    SL.qs('#ab-step', stage).addEventListener('click', () => { trainRound(); render(); });
    SL.qs('#ab-five', stage).addEventListener('click', () => {
      for (let i = 0; i < 5; i++) trainRound();
      render();
    });
    SL.qs('#ab-reset', stage).addEventListener('click', () => reset(false));
    SL.qs('#ab-new', stage).addEventListener('click', () => reset(true));

    generate();
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { offResize(); offTheme(); };
  });
})();
