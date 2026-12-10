/* ============================================================
   《随机漫步的傻瓜》交互式教程 — 公共脚本
   - 章节数据（首页目录 / 进度）  - 明暗主题
   - 小测判分  - 完成标记（localStorage，失败时静默降级）
   - 画布高分屏适配 / 滑杆绑定等小工具
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的章节数据源 —— */
  const CHAPTERS = [
    { id: "ch01", file: "ch01-rich.html",               num: "01", part: "第一部 · 梭伦的警告", title: "你那么有钱，为什么不够聪明？",       demo: "基金经理年鉴",   blurb: "把四百位基金经理扔进同一台随机数机器，十年后看看榜首是谁。再数一数，那些没上榜的人去了哪里。" },
    { id: "ch02", file: "ch02-accounting.html",         num: "02", part: "第一部 · 梭伦的警告", title: "奇特的结算方法",                     demo: "俄罗斯轮盘账本", blurb: "同一笔交易，在一百多个平行世界里爆仓，在一个世界里封神。我们只看得见活下来的那一个。" },
    { id: "ch03", file: "ch03-history.html",            num: "03", part: "第一部 · 梭伦的警告", title: "从数学角度看历史",                   demo: "噪声显微镜",     blurb: "同一段行情，按天看是惊涛骇浪，按年看只是一条缓坡。改变观察频率，噪声与信息就换了位置。" },
    { id: "ch04", file: "ch04-nonsense.html",           num: "04", part: "第一部 · 梭伦的警告", title: "随机性、胡言乱语与科学知识分子",     demo: "叙事制造机",     blurb: "一根随机的 K 线，能长出五种互相矛盾的解释。记者越自信，故事越动听。" },
    { id: "ch05", file: "ch05-evolution.html",          num: "05", part: "第一部 · 梭伦的警告", title: "最不适者生存",                       demo: "漂变培养皿",     blurb: "选择压力很弱、种群很小时，运气可以压过适应度。演化也会被随机性愚弄。" },
    { id: "ch06", file: "ch06-skewness.html",           num: "06", part: "第一部 · 梭伦的警告", title: "偏态与不对称",                       demo: "稀有事件收银台", blurb: "期望值很高、中位数很低：一种策略可以在平均上赢，却让大多数人出局。" },
    { id: "ch07", file: "ch07-induction.html",          num: "07", part: "第一部 · 梭伦的警告", title: "归纳法的问题",                       demo: "火鸡日历",       blurb: "一千天的投喂让火鸡成为归纳法大师。第一千零一天，它才发现历史不是承诺。" },
    { id: "ch08", file: "ch08-millionaires.html",       num: "08", part: "第二部 · 打字机前的猴子", title: "隔壁的百万富翁",                     demo: "街区抽奖",       blurb: "把六百个街区扔进随机数发生器，总有一个会中奖。然后我们搬进去，向冠军请教秘诀。" },
    { id: "ch09", file: "ch09-fry-egg.html",            num: "09", part: "第二部 · 打字机前的猴子", title: "买卖比煎蛋容易",                     demo: "换手率税",       blurb: "交易越频繁，噪声越像信息，手续费越像确定性。三个人跑三十年，谁最后还在场上？" },
    { id: "ch10", file: "ch10-loser.html",              num: "10", part: "第二部 · 打字机前的猴子", title: "输家通吃",                           demo: "波动率磨盘",     blurb: "涨 50% 再跌 50%，不是回到原点。大损失是非线性的，它拿走的比你以为的更多。" },
    { id: "ch11", file: "ch11-probability-blind.html",  num: "11", part: "第三部 · 我耳朵里的蜡",   title: "概率盲与笼中鸽子",                   demo: "三扇门",         blurb: "换还是不换？直觉说五五开，概率说不是。鸽子的迷信和人的直觉，共用同一台机器。" },
    { id: "ch12", file: "ch12-bacchus.html",            num: "12", part: "第三部 · 我耳朵里的蜡",   title: "卡涅阿德斯与巴克斯",                 demo: "离场检查表",     blurb: "承认不知道，然后为「不知道」留好退路。最后一张表，问的是：你什么时候离场？" },
  ];

  const KEY_PROGRESS = "fbr-tour-progress";
  const KEY_THEME = "fbr-tour-theme";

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
    let t = lsGet(KEY_THEME, null);
    if (t !== "dark" && t !== "light") {
      try { t = localStorage.getItem(KEY_THEME); } catch (e) { t = null; } // 兼容旧格式 / 隐私模式
    }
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

