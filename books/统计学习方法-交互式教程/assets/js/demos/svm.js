/* LAB 07 · 支持向量机：最大间隔、软间隔与核技巧 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('svm', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">数据集</span>
        <div class="seg" id="svm-data">
          <button class="seg-btn is-active" data-value="linear">线性可分</button>
          <button class="seg-btn" data-value="moons">月亮</button>
          <button class="seg-btn" data-value="circles">圆环</button>
        </div>
        <div class="spacer"></div>
        <div class="seg" id="svm-kernel">
          <button class="seg-btn is-active" data-value="linear">线性核</button>
          <button class="seg-btn" data-value="rbf">RBF 核</button>
        </div>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="svm-canvas" style="cursor:default"></canvas>
        <div class="canvas-hint">实线 = 决策边界，虚线 = 间隔边界</div>
        <div class="canvas-legend" id="svm-legend"></div>
      </div>

      <div class="demo-split">
        <div class="controls controls--tight">
          <div class="control">
            <div class="control-head">
              <span class="control-label">惩罚参数 C（越大越接近硬间隔）</span>
              <span class="control-value" id="svm-c-val">1.0</span>
            </div>
            <input type="range" id="svm-c" min="-2" max="2" step="0.05" value="0">
          </div>
          <div class="control" id="svm-gamma-control">
            <div class="control-head">
              <span class="control-label">RBF 带宽 γ</span>
              <span class="control-value" id="svm-gamma-val">3.0</span>
            </div>
            <input type="range" id="svm-gamma" min="0.2" max="8" step="0.05" value="3">
          </div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">支持向量</span><span class="readout-value" id="svm-sv">—</span></div>
            <div class="readout readout--teal"><span class="readout-label">训练准确率</span><span class="readout-value" id="svm-acc">—</span></div>
            <div class="readout"><span class="readout-label">间隔宽度</span><span class="readout-value" id="svm-margin">—</span></div>
            <div class="readout"><span class="readout-label">对偶目标</span><span class="readout-value" id="svm-obj" style="font-size:11px">—</span></div>
          </div>
          <div class="status-pill" id="svm-status">正在训练…</div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#svm-canvas', stage);
    const cSlider = SL.qs('#svm-c', stage);
    const gSlider = SL.qs('#svm-gamma', stage);
    const cVal = SL.qs('#svm-c-val', stage);
    const gVal = SL.qs('#svm-gamma-val', stage);
    const gammaControl = SL.qs('#svm-gamma-control', stage);
    const legendHost = SL.qs('#svm-legend', stage);
    const svOut = SL.qs('#svm-sv', stage);
    const accOut = SL.qs('#svm-acc', stage);
    const marginOut = SL.qs('#svm-margin', stage);
    const objOut = SL.qs('#svm-obj', stage);
    const statusEl = SL.qs('#svm-status', stage);

    const VIEW = { x0: -1.95, x1: 1.95, y0: -1.95, y1: 1.95 };
    let data = [];
    let kernel = 'linear';
    let preset = 'linear';
    let alpha = [];
    let b = 0;
    let K = [];
    let w = [0, 0];
    let svList = [];
    let objective = 0;
    let accuracy = 0;

    function generate(kind) {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      data = [];
      if (kind === 'linear') {
        for (let i = 0; i < 15; i++) {
          const x = -0.85 + SL.gauss(rng) * 0.34;
          const y = -0.6 + SL.gauss(rng) * 0.34;
          data.push({ x, y, label: -1 });
        }
        for (let i = 0; i < 15; i++) {
          const x = 0.9 + SL.gauss(rng) * 0.34;
          const y = 0.65 + SL.gauss(rng) * 0.34;
          data.push({ x, y, label: 1 });
        }
      } else if (kind === 'moons') {
        const n = 15;
        for (let i = 0; i < n; i++) {
          const t = (i / (n - 1)) * Math.PI;
          const x = 0.95 * Math.cos(t) + SL.gauss(rng) * 0.07;
          const y = 0.95 * Math.sin(t) + SL.gauss(rng) * 0.07;
          data.push({ x, y, label: 1 });
        }
        for (let i = 0; i < n; i++) {
          const t = (i / (n - 1)) * Math.PI;
          const x = 0.475 - 0.95 * Math.cos(t) + SL.gauss(rng) * 0.07;
          const y = 0.475 - 0.95 * Math.sin(t) + SL.gauss(rng) * 0.07;
          data.push({ x, y, label: -1 });
        }
      } else {
        for (let i = 0; i < 13; i++) {
          const ang = rng() * Math.PI * 2;
          const r = 0.48 + SL.gauss(rng) * 0.1;
          data.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, label: -1 });
        }
        for (let i = 0; i < 17; i++) {
          const ang = rng() * Math.PI * 2;
          const r = 1.28 + SL.gauss(rng) * 0.1;
          data.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, label: 1 });
        }
      }
      data = data.filter((p) => Math.abs(p.x) < 1.8 && Math.abs(p.y) < 1.8);
    }

    function kernelFn(a, c) {
      if (kernel === 'linear') return a.x * c.x + a.y * c.y;
      const d2 = (a.x - c.x) * (a.x - c.x) + (a.y - c.y) * (a.y - c.y);
      return Math.exp(-Number(gSlider.value) * d2);
    }

    function decision(x, y) {
      if (kernel === 'linear') return w[0] * x + w[1] * y + b;
      let s = b;
      for (let i = 0; i < data.length; i++) {
        if (alpha[i] < 1e-6) continue;
        s += alpha[i] * data[i].label * kernelFn(data[i], { x, y });
      }
      return s;
    }

    function buildKernel() {
      const m = data.length;
      K = Array.from({ length: m }, () => new Float64Array(m));
      for (let i = 0; i < m; i++) {
        for (let j = i; j < m; j++) {
          const v = kernelFn(data[i], data[j]);
          K[i][j] = v; K[j][i] = v;
        }
      }
    }

    function train() {
      const m = data.length;
      if (!m) return;
      const C = Math.pow(10, Number(cSlider.value));
      alpha = new Float64Array(m);
      b = 0;
      buildKernel();

      const maxPasses = 40, maxIters = 6000;
      const tol = 1e-3;
      let passes = 0, iters = 0;

      const fAt = (i) => {
        let s = b;
        for (let j = 0; j < m; j++) {
          if (alpha[j] !== 0) s += alpha[j] * data[j].label * K[i][j];
        }
        return s;
      };
      const order = new Int32Array(m - 1);
      const errors = new Float64Array(m);

      while (passes < maxPasses && iters < maxIters) {
        let changed = 0;
        for (let i = 0; i < m; i++) {
          const Ei = fAt(i) - data[i].label;
          const yi = data[i].label;
          if (!((yi * Ei < -tol && alpha[i] < C - 1e-9) || (yi * Ei > tol && alpha[i] > 1e-9))) continue;

          // 候选 j 按 |Ei - Ej| 从大到小排序；逐个尝试直到找到可行步长
          let oc = 0;
          for (let k = 0; k < m; k++) {
            errors[k] = fAt(k) - data[k].label;
            if (k !== i) order[oc++] = k;
          }
          const sorted = Array.from(order.slice(0, oc)).sort((a, c) => Math.abs(Ei - errors[c]) - Math.abs(Ei - errors[a]));

          for (const j of sorted) {
            const Ej = errors[j];
            const yj = data[j].label;
            const aiOld = alpha[i], ajOld = alpha[j];
            let L, H;
            if (yi !== yj) {
              L = Math.max(0, ajOld - aiOld);
              H = Math.min(C, C + ajOld - aiOld);
            } else {
              L = Math.max(0, aiOld + ajOld - C);
              H = Math.min(C, aiOld + ajOld);
            }
            if (L >= H) continue;
            const eta = 2 * K[i][j] - K[i][i] - K[j][j];
            if (eta >= -1e-12) continue;
            let ajNew = ajOld - yj * (Ei - Ej) / eta;
            ajNew = SL.clamp(ajNew, L, H);
            if (Math.abs(ajNew - ajOld) < 1e-7) continue;
            const aiNew = aiOld + yi * yj * (ajOld - ajNew);
            const b1 = b - Ei - yi * (aiNew - aiOld) * K[i][i] - yj * (ajNew - ajOld) * K[i][j];
            const b2 = b - Ej - yi * (aiNew - aiOld) * K[i][j] - yj * (ajNew - ajOld) * K[j][j];
            if (aiNew > 1e-9 && aiNew < C - 1e-9) b = b1;
            else if (ajNew > 1e-9 && ajNew < C - 1e-9) b = b2;
            else b = (b1 + b2) / 2;
            alpha[i] = aiNew;
            alpha[j] = ajNew;
            changed += 1;
            break;
          }
        }
        iters += 1;
        if (changed === 0) passes += 1; else passes = 0;
      }

      // 统计结果
      w = [0, 0];
      svList = [];
      let correct = 0;
      for (let i = 0; i < m; i++) {
        if (alpha[i] > 1e-4) {
          svList.push(i);
          w[0] += alpha[i] * data[i].label * data[i].x;
          w[1] += alpha[i] * data[i].label * data[i].y;
        }
      }
      for (const pt of data) {
        if (Math.sign(decision(pt.x, pt.y)) === pt.label) correct += 1;
      }
      accuracy = correct / m;

      objective = 0;
      for (let i = 0; i < m; i++) objective += alpha[i];
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m; j++) {
          objective -= 0.5 * alpha[i] * alpha[j] * data[i].label * data[j].label * K[i][j];
        }
      }

      svOut.textContent = String(svList.length);
      accOut.textContent = SL.pct(accuracy, 1);
      marginOut.textContent = kernel === 'linear'
        ? (Math.hypot(w[0], w[1]) > 1e-6 ? (2 / Math.hypot(w[0], w[1])).toFixed(3) : '—')
        : '核空间';
      objOut.textContent = objective.toFixed(3);
      statusEl.textContent = `SMO 完成 · ${svList.length} 个支持向量 · ${iters} 次遍历`;
      statusEl.className = 'status-pill';
    }

    function contourSegments(field, nx, ny, level, px, py) {
      const segs = [];
      const at = (ix, iy) => field[iy * (nx + 1) + ix];
      const lerp = (v1, v2) => (level - v1) / (v2 - v1);
      for (let iy = 0; iy < ny; iy++) {
        for (let ix = 0; ix < nx; ix++) {
          const v00 = at(ix, iy), v10 = at(ix + 1, iy), v11 = at(ix + 1, iy + 1), v01 = at(ix, iy + 1);
          const pts = [];
          if ((v00 - level) * (v10 - level) < 0) pts.push([px(ix + lerp(v00, v10)), py(iy)]);
          if ((v10 - level) * (v11 - level) < 0) pts.push([px(ix + 1), py(iy + lerp(v10, v11))]);
          if ((v11 - level) * (v01 - level) < 0) pts.push([px(ix + 1 - lerp(v01, v11)), py(iy + 1)]);
          if ((v01 - level) * (v00 - level) < 0) pts.push([px(ix), py(iy + 1 - lerp(v00, v01))]);
          if (pts.length >= 2) {
            segs.push([pts[0], pts[1]]);
            if (pts.length === 4) segs.push([pts[2], pts[3]]);
          }
        }
      }
      return segs;
    }

    function render() {
      const p = SL.palette();
      const view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w: W, h: H } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      SL.drawGrid(ctx, W, H, p, 30);

      // 决策函数场
      const nx = 90, ny = 54;
      const field = new Float64Array((nx + 1) * (ny + 1));
      for (let iy = 0; iy <= ny; iy++) {
        for (let ix = 0; ix <= nx; ix++) {
          const x = view.invX((ix / nx) * W);
          const y = view.invY((iy / ny) * H);
          field[iy * (nx + 1) + ix] = decision(x, y);
        }
      }
      const px = (ix) => (ix / nx) * W;
      const py = (iy) => (iy / ny) * H;

      // 背景置信度
      const cell = 7;
      for (let gx = 0; gx < W; gx += cell) {
        for (let gy = 0; gy < H; gy += cell) {
          const iy = Math.round((gy / H) * ny);
          const ix = Math.round((gx / W) * nx);
          const v = field[Math.min(ny, iy) * (nx + 1) + Math.min(nx, ix)];
          const a = 0.03 + 0.13 * Math.min(1, Math.abs(v));
          ctx.fillStyle = v > 0 ? SL.rgba(p.red, a) : SL.rgba(p.teal, a);
          ctx.fillRect(gx, gy, cell, cell);
        }
      }

      // 间隔区域 |f| < 1
      ctx.save();
      ctx.fillStyle = SL.rgba(p.gold, 0.1);
      for (let gx = 0; gx < W; gx += cell) {
        for (let gy = 0; gy < H; gy += cell) {
          const iy = Math.round((gy / H) * ny);
          const ix = Math.round((gx / W) * nx);
          const v = field[Math.min(ny, iy) * (nx + 1) + Math.min(nx, ix)];
          if (Math.abs(v) < 1) ctx.fillRect(gx, gy, cell, cell);
        }
      }
      ctx.restore();

      // 等值线：±1 与 0
      const drawSegs = (segs, color, width, dash) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        segs.forEach(([a, c]) => { ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); });
        ctx.stroke();
        ctx.restore();
      };
      drawSegs(contourSegments(field, nx, ny, -1, px, py), SL.rgba(p.gold, .85), 1.2, [4, 3]);
      drawSegs(contourSegments(field, nx, ny, 1, px, py), SL.rgba(p.gold, .85), 1.2, [4, 3]);
      drawSegs(contourSegments(field, nx, ny, 0, px, py), p.ink, 2.4, []);

      // 样本与支持向量
      data.forEach((pt) => {
        const color = pt.label === 1 ? p.red : p.teal;
        view.point(pt.x, pt.y, 4.2, color, p.bg, 1.4);
      });
      svList.forEach((i) => {
        const pt = data[i];
        const color = pt.label === 1 ? p.red : p.teal;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(view.X(pt.x), view.Y(pt.y), 8.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      SL.legend(legendHost, [
        { color: p.red, label: 'y = +1' },
        { color: p.teal, label: 'y = −1' },
        { color: p.gold, label: '间隔边界 |f| = 1' },
        { color: p.ink, label: 'f = 0' }
      ]);
    }

    const retrain = SL.debounce(() => {
      train();
      render();
    }, 60);

    cSlider.addEventListener('input', () => {
      cVal.textContent = Math.pow(10, Number(cSlider.value)).toFixed(2);
      retrain();
    });
    gSlider.addEventListener('input', () => {
      gVal.textContent = Number(gSlider.value).toFixed(2);
      retrain();
    });
    SL.segment(SL.qs('#svm-kernel', stage), (v) => {
      kernel = v;
      gammaControl.style.opacity = v === 'rbf' ? '1' : '.35';
      retrain();
    });
    SL.segment(SL.qs('#svm-data', stage), (v) => {
      preset = v;
      generate(v);
      retrain();
    });

    generate(preset);
    train();
    render();
    gammaControl.style.opacity = kernel === 'rbf' ? '1' : '.35';
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { offResize(); offTheme(); };
  });
})();
