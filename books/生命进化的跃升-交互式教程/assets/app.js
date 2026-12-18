/* ============================================================
   《生命进化的跃升》交互式教程 — 公共脚本
   - 十章数据（目录 / 岩芯导航 / 阅读位置）
   - 明暗主题、小测判分、章节完成标记
   - 阅读位置（默认停在第 6 章，可在首页修改）
   - 画布高分屏适配、滑杆、动画循环与绘图小工具
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的数据源 —— */
  const CHAPTERS = [
    {
      id: "ch01", file: "ch01-origin.html", num: "01",
      title: "生命的起源", sub: "来自旋转的地球", era: "约 40 亿年前",
      band: "#8a3a1f", demo: "热泉电池",
      blurb: "把一锅汤变成一块电池：pH 梯度、矿物隔膜，以及最早的能量货币。",
    },
    {
      id: "ch02", file: "ch02-dna.html", num: "02",
      title: "DNA", sub: "生命密码", era: "约 40–35 亿年前",
      band: "#a24a24", demo: "错误阈值",
      blurb: "一个字母抄错不要紧，十亿个字母抄错就是灾难。DNA 的发明，是一场关于保真度的军备竞赛。",
    },
    {
      id: "ch03", file: "ch03-photosynthesis.html", num: "03",
      title: "光合作用", sub: "太阳的召唤", era: "约 30 亿年前",
      band: "#a87124", demo: "水的裂解",
      blurb: "把水拆开，把氧气当成废料丢掉——生命第一次拥有了近乎无限的电子来源。",
    },
    {
      id: "ch04", file: "ch04-complex-cell.html", num: "04",
      title: "复杂细胞", sub: "命运的邂逅", era: "约 18 亿年前",
      band: "#8b7d2a", demo: "内共生账本",
      blurb: "一个古菌吞下了一个细菌，从此有了线粒体，也有了复杂生命才付得起的能量预算。",
    },
    {
      id: "ch05", file: "ch05-sex.html", num: "05",
      title: "性", sub: "地球上最伟大的彩票", era: "约 12 亿年前",
      band: "#5d7c3a", demo: "红皇后轮盘",
      blurb: "克隆明明更划算，为什么性没有消失？把寄生虫放进赌局，答案开始出现。",
    },
    {
      id: "ch06", file: "ch06-movement.html", num: "06",
      title: "运动", sub: "力量与荣耀", era: "约 6 亿年前",
      band: "#357c58", demo: "肌肉功率台",
      blurb: "每一次心跳、每一次振翅，都是肌球蛋白在燃烧 ATP，沿着肌动蛋白划桨。",
    },
    {
      id: "ch07", file: "ch07-vision.html", num: "07",
      title: "视觉", sub: "来自盲目之地", era: "约 5.4 亿年前",
      band: "#257a70", demo: "眼睛演化台",
      blurb: "从一块感光斑到一台相机：每代只改一点点，每一步都得当场看得见东西。",
    },
    {
      id: "ch08", file: "ch08-hot-blood.html", num: "08",
      title: "热血", sub: "冲破能量的藩篱", era: "约 2 亿年前",
      band: "#2c6a7a", demo: "体温账本",
      blurb: "热血是一笔持续的开销：用食物换一个稳定的 37°C，用代谢换寒冷里的自由。",
    },
    {
      id: "ch09", file: "ch09-consciousness.html", num: "09",
      title: "意识", sub: "人类心智的根源", era: "时间未知",
      band: "#4a5a86", demo: "全局点火",
      blurb: "几十亿个神经元如何合成一个「我」？先看一台会点火、也会熄灭的网络。",
    },
    {
      id: "ch10", file: "ch10-death.html", num: "10",
      title: "死亡", sub: "不朽的代价", era: "与生命同龄",
      band: "#6a4a6e", demo: "修复—繁殖账本",
      blurb: "细胞可以不死，身体却会。死亡是修复与繁殖争同一份预算的结果，寿命写在这本账上。",
    },
  ];

  const KEY_PROGRESS = "life-ascending-tour-progress";
  const KEY_THEME = "life-ascending-theme";
  const KEY_READER = "life-ascending-reader";
  const DEFAULT_READER = 6; // 按读者当前进度：原书第 6 章《运动》

  /* —— 安全存取 —— */
  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 隐私模式等，静默降级 */ }
  }
  const getProgress = () => lsGet(KEY_PROGRESS, {});
  const setProgress = (p) => lsSet(KEY_PROGRESS, p);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function getReader() {
    const v = parseInt(lsGet(KEY_READER, DEFAULT_READER), 10);
    return (v >= 1 && v <= 10) ? v : DEFAULT_READER;
  }
  function setReader(n) {
    const v = clamp(parseInt(n, 10) || DEFAULT_READER, 1, 10);
    lsSet(KEY_READER, v);
    document.dispatchEvent(new CustomEvent("readerchange", { detail: v }));
  }
  function chapterByNum(n) { return CHAPTERS[n - 1]; }

  /* —— 主题 —— */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "dark" && t !== "light") {
      try { t = localStorage.getItem(KEY_THEME); } catch (e) { t = null; }
    }
    if (t !== "dark" && t !== "light") {
      t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const dark = root.dataset.theme === "dark";
        btn.textContent = dark ? "☀ 日光" : "☾ 夜潜";
        btn.setAttribute("aria-label", dark ? "切换到浅色主题" : "切换到深色主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        lsSet(KEY_THEME, root.dataset.theme);
        paint();
      });
      paint();
    });
  }

  /* —— 小测判分 —— */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (q) {
      const answer = q.dataset.answer;
      q.querySelectorAll(".opt").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (q.classList.contains("answered")) return;
          q.classList.add("answered");
          const picked = btn.dataset.k;
          q.querySelectorAll(".opt").forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          const mark = q.querySelector(".mark");
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 不对，看解析";
        });
      });
    });
  }

  /* —— 完成标记 —— */
  function initMarkDone() {
    const btn = document.querySelector("[data-markdone]");
    if (!btn) return;
    const id = document.body.dataset.chapter;
    if (!id) return;
    let p = getProgress();
    function paint() {
      const done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本章（点击取消）" : "标记本章完成";
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* —— 章节页的岩芯迷你导航 —— */
  function initCoreStrip() {
    const mount = document.querySelector("[data-corestrip]");
    if (!mount) return;
    const curId = document.body.dataset.chapter;
    const inChapters = !!curId;
    const base = inChapters ? "" : "chapters/";
    CHAPTERS.forEach(function (ch, i) {
      const a = document.createElement("a");
      a.className = "core-seg" + (ch.id === curId ? " current" : "");
      a.href = base + ch.file;
      a.style.setProperty("--band", ch.band);
      a.title = "第 " + ch.num + " 章 · " + ch.title + "——" + ch.sub;
      if (ch.id === curId) a.setAttribute("aria-current", "page");
      a.innerHTML = "<span>" + ch.num + "</span>";
      mount.appendChild(a);
    });
  }

  /* —— 首页：目录 / 阅读位置 / 进度 —— */
  function initIndex() {
    const toc = document.querySelector("[data-toc]");
    const strip = document.querySelector("[data-reader-strip]");
    if (!toc && !strip) return;

    function paintReaderStrip(pos) {
      if (!strip) return;
      strip.querySelectorAll(".reader-tick").forEach(function (btn) {
        const n = parseInt(btn.dataset.pos, 10);
        btn.classList.toggle("read", n < pos);
        btn.classList.toggle("current", n === pos);
        btn.setAttribute("aria-pressed", n === pos ? "true" : "false");
      });
      const now = document.querySelector("[data-reader-now]");
      if (now) {
        const ch = chapterByNum(pos);
        now.innerHTML = "第 <b>" + ch.num + "</b> 章 · <b>" + ch.title + "</b>——" + ch.sub;
      }
      const cta = document.querySelector("[data-reader-cta]");
      if (cta) {
        const ch = chapterByNum(pos);
        cta.href = "chapters/" + ch.file;
        cta.innerHTML = "从第 " + ch.num + " 章继续 <span class=\"arrow\">→</span>";
      }
    }

    function paintToc(pos) {
      if (!toc) return;
      const p = getProgress();
      toc.innerHTML = "";
      CHAPTERS.forEach(function (ch, i) {
        const n = i + 1;
        const done = !!p[ch.id];
        const isCurrent = n === pos;
        const a = document.createElement("a");
        a.className = "toc-card" + (isCurrent ? " current" : "") + (done ? " donecard" : "");
        a.href = "chapters/" + ch.file;
        a.style.setProperty("--band", ch.band);
        let flag;
        if (done) flag = '<span class="flag done">✓ 教程已完成</span>';
        else if (isCurrent) flag = '<span class="flag here">从这里继续</span>';
        else if (n < pos) flag = '<span class="flag read">原书已读</span>';
        else flag = '<span class="flag">待读</span>';
        a.innerHTML =
          '<span class="top"><span class="num">' + ch.num + '</span><span class="era">' + ch.era + '</span></span>' +
          '<h3>' + ch.title + '<small>' + ch.sub + '</small></h3>' +
          '<p class="d">' + ch.blurb + '</p>' +
          '<span class="meta"><span class="demo">▸ 互动：' + ch.demo + '</span>' + flag + '</span>';
        toc.appendChild(a);
      });
      const doneN = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
      const bar = document.querySelector("[data-progress-bar]");
      const label = document.querySelector("[data-progress-label]");
      if (bar) bar.style.width = Math.round(doneN / CHAPTERS.length * 100) + "%";
      if (label) label.textContent = doneN + " / " + CHAPTERS.length + " 章已完成";
    }

    if (strip && !strip.children.length) {
      CHAPTERS.forEach(function (ch, i) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "reader-tick";
        b.dataset.pos = String(i + 1);
        b.innerHTML = '<span class="n">' + ch.num + '</span><span class="t">' + ch.title + '</span>';
        b.setAttribute("aria-label", "把阅读位置设为第 " + ch.num + " 章：" + ch.title + ch.sub);
        b.addEventListener("click", function () { setReader(i + 1); });
        strip.appendChild(b);
      });
    }

    function paintAll() {
      const pos = getReader();
      paintReaderStrip(pos);
      paintToc(pos);
    }
    paintAll();
    document.addEventListener("readerchange", paintAll);
    window.addEventListener("storage", function (e) { if (e.key === KEY_PROGRESS || e.key === KEY_READER) paintAll(); });
  }

  /* ============================================================
     画布与绘图小工具（各章共用）
     ============================================================ */

  function screen(canvas, lw, lh) {
    const ctx = canvas.getContext("2d");
    let dpr = 1;
    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = Math.max(240, canvas.clientWidth || (canvas.parentElement ? canvas.parentElement.clientWidth : lw));
      const cssH = cssW * lh / lw;
      canvas.style.height = cssH + "px";
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(canvas.width / lw, 0, 0, canvas.height / lh, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return {
      ctx: ctx,
      fit: fit,
      toLocal: function (e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width * lw, y: (e.clientY - r.top) / r.height * lh };
      },
    };
  }

  function range(id, fn) {
    const el = document.getElementById(id);
    if (!el) return null;
    const out = el.closest(".ctl") ? el.closest(".ctl").querySelector("output") : null;
    function upd() {
      const v = parseFloat(el.value);
      const label = fn ? fn(v) : v;
      if (out && label !== undefined && label !== null) out.textContent = label;
    }
    el.addEventListener("input", upd);
    upd();
    return el;
  }

  function ticker(step, fps) {
    let last = 0, acc = 0, raf = 0;
    const dt = 1000 / (fps || 60);
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!last) last = t;
      let el = t - last; last = t;
      if (el > 250) el = 250;
      acc += el;
      while (acc >= dt) { step(dt / 1000); acc -= dt; }
    }
    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () { last = 0; });
    return { stop: function () { cancelAnimationFrame(raf); } };
  }

  /* 深色仪器背景 + 淡网格 */
  function bg(ctx, w, h, grid) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#081512");
    g.addColorStop(1, "#040b09");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (grid !== false) {
      ctx.strokeStyle = "rgba(126, 190, 165, .055)";
      ctx.lineWidth = 1;
      const step = 40;
      for (let x = step; x < w; x += step) {
        ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); ctx.stroke();
      }
    }
  }

  /* 带描边的标签，保证在深色底上可读 */
  function label(ctx, text, x, y, opt) {
    opt = opt || {};
    ctx.save();
    ctx.font = opt.font || "11px " + "'Cascadia Mono', Consolas, monospace";
    ctx.textAlign = opt.align || "left";
    ctx.textBaseline = opt.baseline || "alphabetic";
    if (opt.stroke !== false) {
      ctx.lineWidth = opt.strokeW || 3;
      ctx.strokeStyle = opt.strokeColor || "#040b09";
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = opt.color || "#cfdad2";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function arrow(ctx, x1, y1, x2, y2, color, width) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const head = 7;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - .38), y2 - head * Math.sin(a - .38));
    ctx.lineTo(x2 - head * Math.cos(a + .38), y2 - head * Math.sin(a + .38));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* —— 暴露 —— */
  window.CT = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getReader: getReader,
    setReader: setReader,
    clamp: clamp,
    lerp: function (a, b, t) { return a + (b - a) * t; },
    ease: function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    screen: screen,
    range: range,
    ticker: ticker,
    bg: bg,
    label: label,
    rr: rr,
    arrow: arrow,
    fmt: function (v, d) { return Number(v).toFixed(d === undefined ? 2 : d); },
    reduced: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  };

  initTheme();
  initQuizzes();
  initMarkDone();
  initCoreStrip();
  initIndex();
})();
