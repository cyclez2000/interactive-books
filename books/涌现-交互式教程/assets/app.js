/* ============================================================
   《涌现：从混沌到秩序》交互式教程 — 公共脚本
   - 章节数据（首页目录 / 进度）  - 明暗主题
   - 小测判分  - 完成标记（localStorage，失败时静默降级）
   - 画布高分屏适配 / 滑杆绑定等小工具
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的章节数据源 —— */
  const CHAPTERS = [
    { id: "ch01", file: "ch01-before.html",     num: "01", part: "PART I · 从一到多",   title: "出发之前：涌现是什么",     demo: "涌现探测器",         blurb: "整体比零件多出的那一点怎么量？拧噪声，看大同盟占比与描述长度此消彼长。" },
    { id: "ch02", file: "ch02-games.html",      num: "02", part: "PART I · 从一到多",   title: "游戏与数字：一代表多",     demo: "组合爆炸计算器",      blurb: "数字和棋子都把无数情形压成一个记号；局面数却按 b 的 d 次方爆炸。" },
    { id: "ch03", file: "ch03-maps.html",       num: "03", part: "PART I · 从一到多",   title: "地图与模型：约束生成世界", demo: "约束生成台",          blurb: "每加一道约束，4,096 个候选世界就掉一截；省略与筛选本就是建模的手艺。" },
    { id: "ch04", file: "ch04-checkers.html",   num: "04", part: "PART II · 实验室",   title: "跳棋：会自己变强的机器",   demo: "自举学习机",          blurb: "塞缪尔让跳棋机拿自己的对局结果改权重；关掉学习，两条曲线立刻躺平。" },
    { id: "ch05", file: "ch05-neuralnets.html", num: "05", part: "PART II · 实验室",   title: "神经网络：从噪声里长出的记忆", demo: "霍普菲尔德记忆网",   blurb: "霍普菲尔德网络的权重里存着几张图；噪声之下，它会滚回最近的那个谷底。" },
    { id: "ch06", file: "ch06-cgp.html",        num: "06", part: "PART II · 实验室",   title: "约束生成程序：涌现的骨架",  demo: "cgp 构造台",         blurb: "状态机接成环、接成加法器，再让接线本身进入状态空间：cgp 与 cgp-v。" },
    { id: "ch07", file: "ch07-life.html",       num: "07", part: "PART III · 层次",     title: "生命游戏：滑翔机与持久模式", demo: "生命游戏 · 滑翔机",   blurb: "5 个活细胞每 4 代斜挪一格；给它一个框，滑翔机才成为上层对象。" },
    { id: "ch08", file: "ch08-levels.html",     num: "08", part: "PART III · 层次",     title: "层次：为什么更多是不同的",  demo: "层次电梯",           blurb: "同一块 110 图案，微观、模式、约简三层各写一句，长度能差两个数量级。" },
    { id: "ch09", file: "ch09-models.html",     num: "09", part: "PART III · 层次",     title: "什么样的模型才算好",       demo: "模型评分台",         blurb: "训练误差一路降，测试误差先降后升；好模型住在两个坏极端之间的窄带里。" },
    { id: "ch10", file: "ch10-conclusion.html", num: "10", part: "PART IV · 结语",      title: "结语：几乎必要、几乎充分",  demo: "涌现条件清单",       blurb: "五个开关逐条点亮，再看扰动如何把它们拆散；涌现的清单只承诺「几乎」。" },
  ];

  const KEY_PROGRESS = "emergence-tour-progress";
  const KEY_THEME = "emergence-tour-theme";

  /* —— 安全存取 —— */
  function lsGet(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 隐私模式等情形，静默降级 */ }
  }
  const getProgress = () => lsGet(KEY_PROGRESS, {});
  const setProgress = (p) => lsSet(KEY_PROGRESS, p);

  /* —— 主题 —— */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null) || localStorage.getItem(KEY_THEME); // 兼容旧格式
    if (t !== "dark" && t !== "light") {
      t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const dark = root.dataset.theme === "dark";
        btn.textContent = dark ? "☀ 纸面" : "☾ 夜读";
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
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* —— 首页：渲染目录 + 进度 —— */
  function initIndex() {
    const mount = document.querySelector("[data-toc]");
    if (!mount) return;
    const p = getProgress();
    CHAPTERS.forEach(function (ch) {
      const done = !!p[ch.id];
      const a = document.createElement("a");
      a.className = "toc-card" + (done ? " done" : "");
      a.href = "chapters/" + ch.file;
      a.innerHTML =
        '<span class="check" aria-hidden="true">✓ 已完成</span>' +
        '<span class="top"><span class="num">' + ch.num + '</span><span class="part">' + ch.part + '</span></span>' +
        '<h3>' + ch.title + '</h3>' +
        '<p class="d">' + ch.blurb + '</p>' +
        '<span class="meta"><span class="demo">▸ 互动：' + ch.demo + '</span><span>' + (done ? "已读" : "待读") + '</span></span>';
      mount.appendChild(a);
    });
    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    if (bar) bar.style.width = Math.round(n / CHAPTERS.length * 100) + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 章已完成";
  }

  /* ============================================================
     小工具（各章互动实验共用）
     ============================================================ */

  /* 画布适配：以逻辑坐标绘制，自动适配容器宽度与高分屏。
     返回 { ctx, fit, toLocal }，其中逻辑坐标固定为 lw × lh。 */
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

  /* 滑杆绑定：fn(v) 内更新模拟，返回显示文本（可省） */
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

  /* 数值格式化 */
  function fmt(v, d) { return Number(v).toFixed(d === undefined ? 2 : d); }

  /* 暂停态安全页签：标签页隐藏时停表 */
  function ticker(step, fps) {
    let last = 0, acc = 0, running = true, raf = 0;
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

  window.CT = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    screen: screen,
    range: range,
    fmt: fmt,
    ticker: ticker,
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    },
  };

  initTheme();
  initQuizzes();
  initMarkDone();
  initIndex();
})();
