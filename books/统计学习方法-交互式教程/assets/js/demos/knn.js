/* LAB 03 · k 近邻：决策区域、k 与距离度量 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('knn', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">画布点击 = 新增</span>
        <div class="seg" id="kn-class">
          <button class="seg-btn is-active" data-value="0">● A 类</button>
          <button class="seg-btn" data-value="1">● B 类</button>
          <button class="seg-btn" data-value="2">● C 类</button>
        </div>
        <div class="spacer"></div>
        <button class="btn btn--small" id="kn-new">清空重来</button>
      </div>

      <div class="canvas-wrap ratio-169">
        <canvas id="kn-canvas"></canvas>
        <div class="canvas-hint">悬停查看最近邻</div>
        <div class="canvas-legend" id="kn-legend"></div>
      </div>

      <div class="demo-split">
        <div class="controls controls--tight">
          <div class="control">
            <div class="control-head">
              <span class="control-label">邻居数 k</span>
              <span class="control-value" id="kn-k-val">3</span>
            </div>
            <input type="range" id="kn-k" min="1" max="15" step="1" value="3">
          </div>
          <div class="control">
            <div class="control-head"><span class="control-label">距离度量</span></div>
            <div class="seg" id="kn-metric">
              <button class="seg-btn is-active" data-value="euclid">欧氏距离</button>
              <button class="seg-btn" data-value="manhattan">曼哈顿距离</button>
            </div>
          </div>
          <div class="control">
            <div class="control-head"><span class="control-label">投票方式</span></div>
            <div class="seg" id="kn-weight">
              <button class="seg-btn is-active" data-value="uniform">等权投票</button>
              <button class="seg-btn" data-value="distance">1 / 距离 加权</button>
            </div>
          </div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">训练样本</span><span class="readout-value" id="kn-n">—</span></div>
            <div class="readout readout--teal"><span class="readout-label">留一法误差</span><span class="readout-value" id="kn-loo">—</span></div>
          </div>
          <div class="status-pill" id="kn-status">悬停画布试试</div>
        </div>
      </div>
    `;

    const canvas = SL.qs('#kn-canvas', stage);
    const kSlider = SL.qs('#kn-k', stage);
    const kVal = SL.qs('#kn-k-val', stage);
    const nOut = SL.qs('#kn-n', stage);
    const looOut = SL.qs('#kn-loo', stage);
    const statusEl = SL.qs('#kn-status', stage);
    const legendHost = SL.qs('#kn-legend', stage);

    const VIEW = { x0: -1.85, x1: 1.85, y0: -1.85, y1: 1.85 };
    let metric = 'euclid';
    let weightMode = 'uniform';
    let addClass = 0;
    let hover = null;
    let points = [];
    let view = null;
    let needBg = true;
    let bgCache = null;

    function generate() {
      const rng = SL.seeded(Math.floor(Math.random() * 1e9));
      const centers = [[-1.0, 0.62], [1.08, 0.72], [-0.05, -1.12]];
      points = [];
      centers.forEach((c, cls) => {
        for (let i = 0; i < 9; i++) {
          points.push({
            x: c[0] + SL.gauss(rng) * 0.4,
            y: c[1] + SL.gauss(rng) * 0.4,
            cls
          });
        }
      });
      needBg = true;
    }

    function dist(a, b) {
      const dx = a.x - b.x, dy = a.y - b.y;
      return metric === 'euclid' ? Math.hypot(dx, dy) : Math.abs(dx) + Math.abs(dy);
    }

    function neighborsOf(sample, k, exclude) {
      const list = [];
      for (let i = 0; i < points.length; i++) {
        if (i === exclude) continue;
        list.push({ i, d: dist(sample, points[i]) });
      }
      list.sort((a, b) => a.d - b.d);
      return list.slice(0, Math.min(k, list.length));
    }

    function voteFor(sample, k, exclude) {
      const near = neighborsOf(sample, k, exclude);
      if (!near.length) return { cls: -1, conf: 0, near };
      const scores = [0, 0, 0];
      let total = 0;
      for (const nb of near) {
        const cls = points[nb.i].cls;
        const wgt = weightMode === 'distance' ? 1 / (nb.d + 0.08) : 1;
        scores[cls] += wgt;
        total += wgt;
      }
      let best = 0;
      for (let c = 1; c < 3; c++) if (scores[c] > scores[best]) best = c;
      return { cls: best, conf: total ? scores[best] / total : 0, near, scores };
    }

    function looError() {
      if (!points.length) return null;
      let wrong = 0;
      const k = Number(kSlider.value);
      for (let i = 0; i < points.length; i++) {
        const res = voteFor(points[i], k, i);
        if (res.cls !== points[i].cls) wrong += 1;
      }
      return wrong / points.length;
    }

    function buildBackground(p) {
      const cell = 7;
      const cols = Math.ceil(view.w / cell);
      const rows = Math.ceil(view.h / cell);
      const buf = document.createElement('canvas');
      buf.width = cols;
      buf.height = rows;
      const bctx = buf.getContext('2d');
      const colors = [p.red, p.teal, p.gold];
      const k = Number(kSlider.value);
      for (let cx = 0; cx < cols; cx++) {
        for (let cy = 0; cy < rows; cy++) {
          const wx = view.invX(cx * cell + cell / 2);
          const wy = view.invY(cy * cell + cell / 2);
          const res = voteFor({ x: wx, y: wy }, k, -1);
          if (res.cls < 0) continue;
          bctx.fillStyle = SL.rgba(colors[res.cls], 0.16 + 0.1 * res.conf);
          bctx.fillRect(cx, cy, 1, 1);
        }
      }
      bgCache = { buf, cell };
      needBg = false;
    }

    function render() {
      const p = SL.palette();
      view = SL.makeView(canvas, VIEW, 18);
      const { ctx, w, h } = view;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, w, h);
      SL.drawGrid(ctx, w, h, p, 30);
      if (points.length) {
        if (needBg || !bgCache) buildBackground(p);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bgCache.buf, 0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
      } else {
        ctx.fillStyle = p.muted;
        ctx.font = '12px "Inter", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('点击画布添加样本，或点「清空重来」生成数据', w / 2, h / 2);
      }

      const colors = [p.red, p.teal, p.gold];
      const labels = ['A', 'B', 'C'];
      points.forEach((pt) => {
        view.point(pt.x, pt.y, 4.8, colors[pt.cls], p.bg, 1.5);
      });

      if (hover && points.length) {
        const k = Number(kSlider.value);
        const res = voteFor(hover, k, -1);
        res.near.forEach((nb, rank) => {
          const target = points[nb.i];
          ctx.save();
          ctx.strokeStyle = rank === 0 ? SL.rgba(colors[res.cls], .85) : SL.rgba(colors[res.cls], .3);
          ctx.lineWidth = rank === 0 ? 1.6 : 1;
          ctx.setLineDash(rank === 0 ? [] : [3, 3]);
          ctx.beginPath();
          ctx.moveTo(view.X(hover.x), view.Y(hover.y));
          ctx.lineTo(view.X(target.x), view.Y(target.y));
          ctx.stroke();
          ctx.restore();
        });
        view.point(hover.x, hover.y, 6, colors[res.cls], p.bg, 2);
        view.point(hover.x, hover.y, 1.6, p.bg, null);
        statusEl.textContent = `预测 ${labels[res.cls]} 类 · 置信度 ${SL.pct(res.conf)} · 最近邻距离 ${SL.fmt(res.near[0] ? res.near[0].d : NaN, 2)}`;
        statusEl.className = 'status-pill';
      } else {
        statusEl.textContent = points.length ? '悬停画布试试' : '画布为空';
        statusEl.className = 'status-pill';
      }

      SL.legend(legendHost, [
        { color: p.red, label: 'A 类' },
        { color: p.teal, label: 'B 类' },
        { color: p.gold, label: 'C 类' }
      ]);
      nOut.textContent = String(points.length);
      const loo = looError();
      looOut.textContent = loo === null ? '—' : SL.pct(loo, 1);
    }

    kSlider.addEventListener('input', () => {
      kVal.textContent = kSlider.value;
      kSlider.style.setProperty('--fill', `${((kSlider.value - 1) / 14) * 100}%`);
      needBg = true;
      render();
    });
    SL.segment(SL.qs('#kn-metric', stage), (v) => { metric = v; needBg = true; render(); });
    SL.segment(SL.qs('#kn-weight', stage), (v) => { weightMode = v; needBg = true; render(); });
    SL.segment(SL.qs('#kn-class', stage), (v) => { addClass = Number(v); });
    SL.qs('#kn-new', stage).addEventListener('click', () => { generate(); hover = null; render(); });

    const viewProxy = {
      invX: (px) => (view ? view.invX(px) : 0),
      invY: (py) => (view ? view.invY(py) : 0)
    };
    SL.pointer(canvas, viewProxy, {
      move(d) {
        if (!view) return;
        hover = { x: d.x, y: d.y };
        render();
      },
      leave() { hover = null; render(); },
      click(d) {
        if (!view) return;
        if (d.x < VIEW.x0 || d.x > VIEW.x1 || d.y < VIEW.y0 || d.y > VIEW.y1) return;
        points.push({ x: d.x, y: d.y, cls: addClass });
        needBg = true;
        render();
      }
    });

    generate();
    kSlider.style.setProperty('--fill', `${((kSlider.value - 1) / 14) * 100}%`);
    const offResize = SL.observe(canvas.parentElement, () => { needBg = true; render(); });
    const offTheme = SL.onTheme(() => { needBg = true; render(); });

    return () => { offResize(); offTheme(); };
  });
})();
