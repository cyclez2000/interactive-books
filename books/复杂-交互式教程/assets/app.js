/* ============================================================
   《复杂》交互式教程 — 公共脚本
   - 章节数据（首页目录 / 进度）  - 明暗主题
   - 小测判分  - 完成标记（localStorage，失败时静默降级）
   - 画布高分屏适配 / 滑杆绑定等小工具
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的章节数据源 —— */
  const CHAPTERS = [
    { id: "ch01", file: "ch01-intro.html",      num: "01", part: "PART I · 背景",     title: "什么是复杂系统？",        demo: "鸟群模拟",            blurb: "先放一群鸟，再谈涌现、自组织与复杂系统共享的特征。" },
    { id: "ch02", file: "ch02-chaos.html",      num: "02", part: "PART I · 背景",     title: "混沌：确定却不可预测",    demo: "逻辑斯谛映射",        blurb: "一条最简单的迭代规则，如何长出倍周期、分岔与蝴蝶效应。" },
    { id: "ch03", file: "ch03-info.html",       num: "03", part: "PART I · 背景",     title: "信息与计算",              demo: "熵 · 图灵机",         blurb: "香农用熵度量不确定性，图灵用一条纸带定义计算。" },
    { id: "ch04", file: "ch04-ca.html",         num: "04", part: "PART II · 计算",    title: "元胞自动机",              demo: "初等 CA 探索器",      blurb: "256 条简单规则，四种行为世界，其中一条能通用计算。" },
    { id: "ch05", file: "ch05-life.html",       num: "05", part: "PART II · 计算",    title: "生命游戏与人工生命",      demo: "生命游戏",            blurb: "滑翔机、造枪者与图灵完备：零玩家的世界能长出什么？" },
    { id: "ch06", file: "ch06-evolution.html",  num: "06", part: "PART II · 计算",    title: "进化与遗传算法",          demo: "数字进化实验室",      blurb: "让一句话在几十代内“进化”出来，顺便理解自然选择的算法。" },
    { id: "ch07", file: "ch07-networks.html",   num: "07", part: "PART III · 网络",   title: "网络：六度与枢纽",        demo: "网络探索器",          blurb: "随机、小世界、无标度：三种网络模型，三种命运。" },
    { id: "ch08", file: "ch08-scaling.html",    num: "08", part: "PART III · 网络",   title: "幂律与标度",              demo: "幂律 · Kleiber 定律", blurb: "从城市规模到大象与老鼠的代谢率，同一条直线跨过生命尺度。" },
    { id: "ch09", file: "ch09-ants.html",       num: "09", part: "PART III · 网络",   title: "蚁群与群体智能",          demo: "蚁群觅食",            blurb: "没有指挥的蚂蚁，如何用信息素找到更快的路。" },
    { id: "ch10", file: "ch10-realworld.html",  num: "10", part: "PART IV · 应用",    title: "复杂系统的现实应用",      demo: "网络疫情模拟",        blurb: "超级传播者、群体免疫与精准接种，一次跑给你看。" },
    { id: "ch11", file: "ch11-future.html",     num: "11", part: "PART IV · 应用",    title: "尾声：复杂性的边界",      demo: "术语表 · 总测验",     blurb: "开放问题、术语表、延伸阅读，以及全教程的最后一考。" },
  ];

  const KEY_PROGRESS = "complexity-tour-progress";
  const KEY_THEME = "complexity-tour-theme";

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
