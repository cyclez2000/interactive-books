/* 统计学习方法 · 交互式教程
 * 通用工具：画布、数学、颜色、随机数、事件
 */
(function () {
  'use strict';

  const SL = (window.SL = window.SL || {});

  SL.qs = (sel, root = document) => root.querySelector(sel);
  SL.qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  SL.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  SL.lerp = (a, b, t) => a + (b - a) * t;
  SL.map = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);
  SL.fmt = (v, digits = 2) => {
    if (!Number.isFinite(v)) return v > 0 ? '∞' : (v < 0 ? '−∞' : '—');
    if (Math.abs(v) >= 1000) return v.toExponential(1);
    return Number(v.toFixed(digits)).toString();
  };
  SL.pct = (v, digits = 0) => `${(v * 100).toFixed(digits)}%`;
  SL.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  SL.rgba = function (color, alpha) {
    let hex = String(color).trim();
    if (hex.startsWith('rgb')) {
      const nums = hex.match(/[\d.]+/g) || [0, 0, 0];
      return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${alpha})`;
    }
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const num = parseInt(hex, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  SL.toRgb = function (color) {
    let hex = String(color).trim().replace('#', '');
    if (hex.startsWith('rgb')) {
      const nums = hex.match(/[\d.]+/g) || ['0', '0', '0'];
      return nums.slice(0, 3).map(Number);
    }
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const num = parseInt(hex, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };

  SL.palette = function () {
    const cs = getComputedStyle(document.documentElement);
    const read = (name) => cs.getPropertyValue(name).trim();
    return {
      bg: read('--canvas-bg'),
      grid: read('--canvas-grid'),
      ink: read('--canvas-ink'),
      muted: read('--canvas-muted'),
      line: read('--canvas-line'),
      red: read('--chart-red'),
      teal: read('--chart-teal'),
      gold: read('--chart-gold'),
      blue: read('--chart-blue'),
      purple: read('--chart-purple'),
      paper: read('--canvas-paper'),
      dark: read('--lab-bg')
    };
  };

  SL.themeListeners = new Set();
  SL.onTheme = function (fn) {
    SL.themeListeners.add(fn);
    return () => SL.themeListeners.delete(fn);
  };
  SL.emitTheme = function () {
    SL.themeListeners.forEach((fn) => {
      try { fn(); } catch (err) { console.error(err); }
    });
  };

  /* ---------- 画布 ---------- */
  SL.fitCanvas = function (canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(40, rect.width);
    const h = Math.max(40, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h, dpr };
  };

  SL.observe = function (el, cb) {
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(cb);
    };
    const ro = new ResizeObserver(run);
    ro.observe(el);
    window.addEventListener('resize', run);
    run();
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', run);
      cancelAnimationFrame(raf);
    };
  };

  SL.roundRect = function (ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };

  SL.drawGrid = function (ctx, w, h, p, step = 28) {
    ctx.save();
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0.5; x < w; x += step) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, h);
    }
    for (let y = 0.5; y < h; y += step) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(w, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  };

  SL.makeView = function (canvas, bounds, pad = 26) {
    const fit = SL.fitCanvas(canvas);
    const { ctx, w, h } = fit;
    const x0 = bounds.x0, x1 = bounds.x1, y0 = bounds.y0, y1 = bounds.y1;
    const scale = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (y1 - y0));
    const ox = (w - (x1 - x0) * scale) / 2;
    const oy = (h - (y1 - y0) * scale) / 2;
    const X = (v) => ox + (v - x0) * scale;
    const Y = (v) => h - oy - (v - y0) * scale;
    const invX = (px) => x0 + (px - ox) / scale;
    const invY = (py) => y0 + (h - oy - py) / scale;
    return { ctx, w, h, scale, X, Y, invX, invY, ox, oy,
      sx: (v) => v * scale,
      point: (x, y, r, fill, stroke, lw = 1.5) => {
        ctx.beginPath();
        ctx.arc(X(x), Y(y), r, 0, Math.PI * 2);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      },
      line: (x1v, y1v, x2v, y2v, color, width = 2, dash = []) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(X(x1v), Y(y1v));
        ctx.lineTo(X(x2v), Y(y2v));
        ctx.stroke();
        ctx.restore();
      }
    };
  };

  SL.pointer = function (canvas, view, handlers) {
    const toData = (ev) => {
      const r = canvas.getBoundingClientRect();
      const px = ev.clientX - r.left;
      const py = ev.clientY - r.top;
      return { x: view.invX(px), y: view.invY(py), px, py };
    };
    const move = (ev) => handlers.move && handlers.move(toData(ev), ev);
    const leave = (ev) => handlers.leave && handlers.leave(ev);
    const click = (ev) => handlers.click && handlers.click(toData(ev), ev);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('click', click);
    return () => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('click', click);
    };
  };

  SL.legend = function (host, items) {
    host.innerHTML = items.map((it) =>
      `<span class="legend-item"><i style="background:${it.color}"></i>${it.label}</span>`
    ).join('');
  };

  /* ---------- 数学 ---------- */
  SL.logSumExp = function (arr) {
    const m = Math.max(...arr);
    if (!Number.isFinite(m)) return m;
    let s = 0;
    for (const v of arr) s += Math.exp(v - m);
    return m + Math.log(s);
  };

  SL.solveLinear = function (A, b) {
    const n = b.length;
    const M = A.map((row, i) => row.concat([b[i]]));
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      }
      if (Math.abs(M[pivot][col]) < 1e-12) return null;
      [M[col], M[pivot]] = [M[pivot], M[col]];
      const pv = M[col][col];
      for (let c = col; c <= n; c++) M[col][c] /= pv;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = M[r][col];
        if (!f) continue;
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    return M.map((row) => row[n]);
  };

  SL.normalPdf2 = function (x, y, mu, cov) {
    const det = cov[0][0] * cov[1][1] - cov[0][1] * cov[1][0];
    if (det <= 1e-12) return 0;
    const dx = x - mu[0], dy = y - mu[1];
    const inv00 = cov[1][1] / det, inv01 = -cov[0][1] / det, inv11 = cov[0][0] / det;
    const q = inv00 * dx * dx + 2 * inv01 * dx * dy + inv11 * dy * dy;
    return Math.exp(-0.5 * q) / (2 * Math.PI * Math.sqrt(det));
  };

  SL.inv2 = function (cov) {
    const det = cov[0][0] * cov[1][1] - cov[0][1] * cov[1][0];
    if (Math.abs(det) < 1e-12) return null;
    return [
      [cov[1][1] / det, -cov[0][1] / det],
      [-cov[1][0] / det, cov[0][0] / det]
    ];
  };

  SL.eig2 = function (cov) {
    const a = cov[0][0], b = cov[0][1], d = cov[1][1];
    const tr = a + d;
    const diff = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * b * b));
    const l1 = (tr + diff) / 2, l2 = (tr - diff) / 2;
    let angle = 0.5 * Math.atan2(2 * b, a - d);
    return { l1, l2, angle };
  };

  SL.gauss = function (rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  SL.seeded = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  SL.shuffle = function (arr, rng = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  SL.debounce = function (fn, wait = 120) {
    let t = 0;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  };

  SL.renderMath = function (el) {
    if (!window.renderMathInElement) return;
    try {
      renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false,
        strict: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option']
      });
    } catch (err) {
      console.warn('KaTeX render failed', err);
    }
  };

  SL.tex = function (el, tex, display = false) {
    if (!window.katex) { el.textContent = tex; return; }
    try {
      katex.render(tex, el, { displayMode: display, throwOnError: false, strict: false });
    } catch (err) {
      el.textContent = tex;
    }
  };

  /* ---------- 控件 ---------- */
  SL.segment = function (root, onChange) {
    const buttons = SL.qsa('.seg-btn', root);
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        onChange(btn.dataset.value, btn);
      });
    });
    return {
      set(value) {
        buttons.forEach((b) => {
          const on = b.dataset.value === String(value);
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      }
    };
  };

  SL.chipGroup = function (root, onChange) {
    const chips = SL.qsa('.chip[data-value]', root);
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('is-on');
        onChange(chips.filter((c) => c.classList.contains('is-on')).map((c) => c.dataset.value));
      });
    });
    return {
      values: () => chips.filter((c) => c.classList.contains('is-on')).map((c) => c.dataset.value),
      clear() { chips.forEach((c) => c.classList.remove('is-on')); onChange([]); }
    };
  };

  SL.downloadText = function (filename, text) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /* ---------- demo 注册 ---------- */
  SL.registry = {};
  SL.demo = function (name, fn) { SL.registry[name] = fn; };
})();
