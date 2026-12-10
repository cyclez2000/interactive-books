/* LAB 09 · EM 算法：高斯混合模型的 E 步与 M 步 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('em', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">混合成分数 K</span>
        <div class="seg" id="em-k">
          <button class="seg-btn" data-value="2">K = 2</button>
          <button class="seg-btn is-active" data-value="3">K = 3</button>
          <button class="seg-btn" data-value="4">K = 4</button>
        </div>
        <div class="spacer"></div>
        <div class="btn-row">
          <button class="btn btn--primary btn--small" id="em-step">一次迭代（E → M）</button>
          <button class="btn btn--accent btn--small" id="em-auto"><span class="play"></span>自动迭代</button>
          <button class="btn btn--small" id="em-reinit">重新初始化</button>
          <button class="btn btn--ghost btn--small" id="em-new">换数据</button>
        </div>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="em-canvas" style="cursor:default"></canvas>
        <div class="canvas-hint">椭圆 = 各成分的 1σ 与 2σ 等高线</div>
        <div class="canvas-legend" id="em-legend"></div>
      </div>

      <div class="demo-split">
        <div>
          <div class="chart-label"><span>对数似然 log P(X | θ)</span><span id="em-ll-note"></span></div>
          <div class="chart-box" style="height:96px"><canvas id="em-chart"></canvas></div>
          <div class="note-line" style="margin-top:9px">E 步固定参数求隐变量后验（责任度），M 步固定责任度求使似然最大的参数。两次更新都保证对数似然不下降。</div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">迭代</span><span class="readout-value" id="em-iter">0</span></div>
            <div class="readout readout--teal"><span class="readout-label">对数似然</span><span class="readout-value" id="em-ll">—</span></div>
          </div>
          <div class="status-pill" id="em-status">等待初始化</div>
          <div class="bar-list" id="em-weights"></div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#em-canvas', stage);
    const chartCanvas = SL.qs('#em-chart', stage);
    const legendHost = SL.qs('#em-legend', stage);
    const weightsHost = SL.qs('#em-weights', stage);
    const iterOut = SL.qs('#em-iter', stage);
    const llOut = SL.qs('#em-ll', stage);
    const llNote = SL.qs('#em-ll-note', stage);
    const statusEl = SL.qs('#em-status', stage);
    const autoBtn = SL.qs('#em-auto', stage);

    const VIEW = { x0: -2.3, x1: 2.3, y0: -2.3, y1: 2.3 };
    let data = [];
    let K = 3;
    let means = [];
    let covs = [];
    let pis = [];
    let resp = [];
    let logLik = -Infinity;
    let iter = 0;
    let llHistory = [];
    let timer = null;
    let converged = false;

    const REG = 1e-3;

    function generate() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      data = [];
      const specs = [
        { mu: [-0.95, -0.55], cov: [[0.18, 0.06], [0.06, 0.12]], n: 32 },
        { mu: [0.95, -0.45], cov: [[0.14, -0.05], [-0.05, 0.16]], n: 32 },
        { mu: [0.05, 0.95], cov: [[0.1, 0], [0, 0.2]], n: 30 }
      ];
      specs.forEach((sp) => {
        const L = Math.sqrt(sp.cov[0][0]);
        for (let i = 0; i < sp.n; i++) {
          const z1 = SL.gauss(rng), z2 = SL.gauss(rng);
          data.push({
            x: sp.mu[0] + Math.sqrt(sp.cov[0][0]) * z1,
            y: sp.mu[1] + (sp.cov[0][1] / Math.max(1e-9, L)) * z1 + Math.sqrt(Math.max(1e-9, sp.cov[1][1] - sp.cov[0][1] * sp.cov[0][1] / sp.cov[0][0])) * z2
          });
        }
      });
      data = data.filter((p) => Math.abs(p.x) < 2.2 && Math.abs(p.y) < 2.2);
    }

    function initParams() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      const picks = SL.shuffle(data.map((_, i) => i), rng).slice(0, K);
      means = picks.map((i) => [data[i].x, data[i].y]);
      let gx = 0, gy = 0;
      data.forEach((p) => { gx += p.x; gy += p.y; });
      gx /= data.length; gy /= data.length;
      let vx = 0, vy = 0;
      data.forEach((p) => { vx += (p.x - gx) ** 2; vy += (p.y - gy) ** 2; });
      vx = vx / data.length * 0.35 + REG; vy = vy / data.length * 0.35 + REG;
      covs = means.map(() => [[vx, 0], [0, vy]]);
      pis = means.map(() => 1 / K);
      resp = [];
      logLik = -Infinity;
      iter = 0;
      llHistory = [];
      converged = false;
    }

    function logGauss(x, y, mu, cov) {
      const det = Math.max(1e-12, cov[0][0] * cov[1][1] - cov[0][1] * cov[1][0]);
      const inv = SL.inv2(cov);
      const dx = x - mu[0], dy = y - mu[1];
      const q = inv[0][0] * dx * dx + 2 * inv[0][1] * dx * dy + inv[1][1] * dy * dy;
      return -Math.log(2 * Math.PI) - 0.5 * Math.log(det) - 0.5 * q;
    }

    function eStep() {
      resp = [];
      let ll = 0;
      for (const pt of data) {
        const logs = [];
        for (let k = 0; k < K; k++) {
          logs.push(Math.log(Math.max(1e-12, pis[k])) + logGauss(pt.x, pt.y, means[k], covs[k]));
        }
        const norm = SL.logSumExp(logs);
        ll += norm;
        resp.push(logs.map((v) => Math.exp(v - norm)));
      }
      logLik = ll;
    }

    function mStep() {
      const N = data.length;
      const Nk = new Array(K).fill(0);
      const sumX = means.map(() => [0, 0]);
      for (let i = 0; i < N; i++) {
        for (let k = 0; k < K; k++) {
          const r = resp[i][k];
          Nk[k] += r;
          sumX[k][0] += r * data[i].x;
          sumX[k][1] += r * data[i].y;
        }
      }
      for (let k = 0; k < K; k++) {
        const nk = Math.max(1e-9, Nk[k]);
        means[k] = [sumX[k][0] / nk, sumX[k][1] / nk];
        let cxx = 0, cxy = 0, cyy = 0;
        for (let i = 0; i < N; i++) {
          const r = resp[i][k];
          const dx = data[i].x - means[k][0], dy = data[i].y - means[k][1];
          cxx += r * dx * dx;
          cxy += r * dx * dy;
          cyy += r * dy * dy;
        }
        covs[k] = [[cxx / nk + REG, cxy / nk], [cxy / nk, cyy / nk + REG]];
        pis[k] = nk / N;
      }
    }

    function iterate() {
      const before = logLik;
      eStep();
      mStep();
      eStep();
      iter += 1;
      llHistory.push(logLik);
      if (llHistory.length > 300) llHistory.shift();
      if (Number.isFinite(before) && Math.abs(logLik - before) < 1e-5) converged = true;
      render();
      if (converged) {
        stopAuto();
        statusEl.textContent = `已收敛 · 第 ${iter} 次迭代后对数似然几乎不再上升`;
        statusEl.className = 'status-pill';
      }
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
      autoBtn.innerHTML = '<span class="play"></span>自动迭代';
    }

    function componentColors(p) {
      const base = [p.red, p.teal, p.gold, p.purple];
      return base.slice(0, K);
    }

    function render() {
      const p = SL.palette();
      const colors = componentColors(p);
      const view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      // 背景：按最大责任度着色
      if (resp.length) {
        const cell = 9;
        for (let gx = 0; gx < W; gx += cell) {
          for (let gy = 0; gy < H; gy += cell) {
            const x = view.invX(gx + cell / 2), y = view.invY(gy + cell / 2);
            let bestK = 0, bestV = -Infinity;
            for (let k = 0; k < K; k++) {
              const v = Math.log(Math.max(1e-12, pis[k])) + logGauss(x, y, means[k], covs[k]);
              if (v > bestV) { bestV = v; bestK = k; }
            }
            ctx.fillStyle = SL.rgba(colors[bestK], 0.09);
            ctx.fillRect(gx, gy, cell, cell);
          }
        }
      }

      // 成分等高线
      for (let k = 0; k < K; k++) {
        const { l1, l2, angle } = SL.eig2(covs[k]);
        const cx = view.X(means[k][0]), cy = view.Y(means[k][1]);
        const r1 = Math.sqrt(Math.max(1e-9, l1)) * view.scale;
        const r2 = Math.sqrt(Math.max(1e-9, l2)) * view.scale;
        [1, 2].forEach((scale) => {
          ctx.save();
          ctx.strokeStyle = SL.rgba(colors[k], scale === 1 ? .95 : .4);
          ctx.lineWidth = scale === 1 ? 1.8 : 1.2;
          ctx.setLineDash(scale === 1 ? [] : [4, 4]);
          ctx.beginPath();
          ctx.ellipse(cx, cy, r1 * scale, r2 * scale, -angle, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        });
        // 中心
        ctx.save();
        ctx.strokeStyle = p.bg;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
        ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
        ctx.stroke();
        ctx.strokeStyle = colors[k];
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy);
        ctx.moveTo(cx, cy - 6); ctx.lineTo(cx, cy + 6);
        ctx.stroke();
        ctx.restore();
      }

      // 样本：按责任度混色
      data.forEach((pt, i) => {
        if (!resp.length) {
          view.point(pt.x, pt.y, 3.6, p.muted, p.bg, 1.2);
          return;
        }
        const rgb = [0, 0, 0];
        for (let k = 0; k < K; k++) {
          const c = SL.toRgb(colors[k]);
          const r = resp[i][k];
          rgb[0] += c[0] * r; rgb[1] += c[1] * r; rgb[2] += c[2] * r;
        }
        view.point(pt.x, pt.y, 4.4, `rgb(${rgb.map((v) => Math.round(v)).join(',')})`, p.bg, 1.3);
      });

      SL.legend(legendHost, colors.map((c, k) => ({ color: c, label: `成分 ${k + 1}（π = ${(pis[k] * 100).toFixed(0)}%）` })));

      iterOut.textContent = String(iter);
      llOut.textContent = Number.isFinite(logLik) ? logLik.toFixed(2) : '—';
      llNote.textContent = Number.isFinite(logLik) ? `当前 ${logLik.toFixed(2)}` : '';
      if (!timer && !converged && iter === 0) {
        statusEl.textContent = '等待初始化 · 点击「一次迭代」开始';
        statusEl.className = 'status-pill';
      } else if (!converged) {
        statusEl.textContent = `第 ${iter} 次迭代 · 对数似然 ${Number.isFinite(logLik) ? logLik.toFixed(2) : '—'}`;
        statusEl.className = 'status-pill';
      }

      weightsHost.innerHTML = pis.map((v, k) => `
        <div class="bar-row">
          <span class="bar-name">成分 ${k + 1}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.max(2, v * 100)}%;background:${colors[k]}"></div></div>
          <span class="bar-value">${(v * 100).toFixed(0)}%</span>
        </div>`).join('');

      drawChart(p);
    }

    function drawChart(p) {
      const fit = SL.fitCanvas(chartCanvas);
      const { ctx, w: W, h: H } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      if (llHistory.length < 2) {
        ctx.fillStyle = p.muted;
        ctx.font = '10px "Inter", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('迭代后显示对数似然曲线', W / 2, H / 2 + 3);
        return;
      }
      const min = Math.min(...llHistory), max = Math.max(...llHistory);
      const pad = 8;
      ctx.strokeStyle = p.teal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      llHistory.forEach((v, i) => {
        const x = pad + (i / (llHistory.length - 1)) * (W - pad * 2);
        const y = H - pad - ((v - min) / Math.max(1e-9, max - min)) * (H - pad * 2);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = p.muted;
      ctx.font = '9px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(min.toFixed(1), pad, H - 2);
      ctx.textAlign = 'right';
      ctx.fillText(max.toFixed(1), W - pad, 10);
    }

    SL.qs('#em-step', stage).addEventListener('click', () => { stopAuto(); iterate(); });
    autoBtn.addEventListener('click', () => {
      if (timer) { stopAuto(); return; }
      if (converged) return;
      autoBtn.innerHTML = '<span class="pause"></span>暂停';
      timer = setInterval(() => iterate(), 340);
    });
    SL.segment(SL.qs('#em-k', stage), (v) => {
      K = Number(v);
      stopAuto();
      initParams();
      eStep();
      render();
    });
    SL.qs('#em-reinit', stage).addEventListener('click', () => {
      stopAuto();
      initParams();
      eStep();
      render();
    });
    SL.qs('#em-new', stage).addEventListener('click', () => {
      stopAuto();
      generate();
      initParams();
      eStep();
      render();
    });

    generate();
    initParams();
    eStep();
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { stopAuto(); offResize(); offTheme(); };
  });
})();
