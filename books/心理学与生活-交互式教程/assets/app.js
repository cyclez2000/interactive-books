/* ============================================================
   《心理学与生活》交互式教程 — 公共脚本
   - 章节总表（首页目录 / 进度统计）
   - 明暗主题 · 小测判分 · 完成标记（localStorage，失败时静默降级）
   - 画布工具：高分屏适配 / 坐标轴 / 图例 / 调色板
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的章节数据源（对齐第 20 版四册结构）—— */
  const CHAPTERS = [
    { id: "ch01", file: "ch01-psy-life.html",      num: "01", part: "第 1 册 · 行为的生物学基础与感知觉", title: "生活中的心理学",        en: "PSYCHOLOGY AND LIFE",                    demo: "六视角棱镜（3D）",                 blurb: "同一段行为，为什么可以有好几种解释？先戴上心理学的六副眼镜。" },
    { id: "ch02", file: "ch02-methods.html",       num: "02", part: "第 1 册 · 行为的生物学基础与感知觉", title: "心理学的研究方法",      en: "RESEARCH METHODS IN PSYCHOLOGY",          demo: "抽样机 · 研究设计沙盘",       blurb: "样本、噪声与混淆变量：亲手拆一次「相关不等于因果」。" },
    { id: "ch03", file: "ch03-bio.html",           num: "03", part: "第 1 册 · 行为的生物学基础与感知觉", title: "行为的生物学和进化基础", en: "THE BIOLOGICAL AND EVOLUTIONARY BASES",   demo: "神经元电报台（3D）· 突触池（3D）· 脑区导览（3D）", blurb: "从动作电位到神经递质，再到脑区地图，把「心里」落回「身体」。" },
    { id: "ch04", file: "ch04-sensation.html",     num: "04", part: "第 1 册 · 行为的生物学基础与感知觉", title: "感觉与知觉",            en: "SENSATION AND PERCEPTION",                demo: "信号侦探所 · 错觉检定室（3D 透视房间）",     blurb: "在噪声里做一次判断，然后被自己的眼睛骗一次。" },
    { id: "ch05", file: "ch05-consciousness.html", num: "05", part: "第 1 册 · 行为的生物学基础与感知觉", title: "心理、意识和其他状态",  en: "MIND, CONSCIOUSNESS, ALTERNATE STATES",   demo: "睡眠夜班车 · 变化盲视",       blurb: "跟一夜的睡眠走一圈，再测一次注意力有多容易漏东西。" },
    { id: "ch06", file: "ch06-learning.html",      num: "06", part: "第 2 册 · 学习、记忆与认知过程",     title: "学习与行为分析",        en: "LEARNING AND BEHAVIOR ANALYSIS",          demo: "巴甫洛夫训练台 · 斯金纳箱（3D）",   blurb: "亲手造一次条件反射，然后自己当那只按杠杆的小鼠。" },
    { id: "ch07", file: "ch07-memory.html",        num: "07", part: "第 2 册 · 学习、记忆与认知过程",     title: "记忆",                  en: "MEMORY",                                  demo: "词表记忆实验室 · 数字广度",   blurb: "用你自己的回忆数据，画出首因效应与近因效应。" },
    { id: "ch08", file: "ch08-cognition.html",     num: "08", part: "第 2 册 · 学习、记忆与认知过程",     title: "认知过程",              en: "COGNITIVE PROCESSES",                     demo: "心像旋转台（3D）· 锚定转盘",       blurb: "在脑海里旋转图形，再被一个转盘数字悄悄带偏。" },
    { id: "ch09", file: "ch09-intelligence.html",  num: "09", part: "第 2 册 · 学习、记忆与认知过程",     title: "智力与智力测验",        en: "INTELLIGENCE AND ASSESSMENT",             demo: "测量初探 · 信度车间",         blurb: "做一组小测，再看一个分数如何被噪声与人群差异左右。" },
    { id: "ch10", file: "ch10-development.html",   num: "10", part: "第 3 册 · 动机、人格与毕生发展",    title: "人的毕生发展",          en: "HUMAN DEVELOPMENT ACROSS THE LIFE SPAN",  demo: "毕生时间轴 · 猜猜孩子怎么想", blurb: "从 0 岁滑到 80 岁，顺便潜入一个前运算期孩子的头脑。" },
    { id: "ch11", file: "ch11-motivation.html",    num: "11", part: "第 3 册 · 动机、人格与毕生发展",    title: "动机",                  en: "MOTIVATION",                              demo: "内在动机危机 · 需求配方",     blurb: "奖励怎么会挤走兴趣？调配自主、胜任与归属试试。" },
    { id: "ch12", file: "ch12-emotion-stress.html",num: "12", part: "第 3 册 · 动机、人格与毕生发展",    title: "情绪、压力和健康",      en: "EMOTIONS, STRESS, AND HEALTH",            demo: "压力生理时钟 · 情绪评估机",   blurb: "看应激反应的三幕曲，再用「评估」拼出一份情绪。" },
    { id: "ch13", file: "ch13-personality.html",   num: "13", part: "第 3 册 · 动机、人格与毕生发展",    title: "理解人类人格",          en: "UNDERSTANDING HUMAN PERSONALITY",         demo: "大五速测 · 理论匹配",         blurb: "给自己量一次五项特质，再考考各家理论的地图。" },
    { id: "ch14", file: "ch14-disorders.html",     num: "14", part: "第 4 册 · 心理障碍、治疗与社会心理学", title: "心理障碍",              en: "PSYCHOLOGICAL DISORDERS",                 demo: "边界光谱 · 迷思粉碎机",       blurb: "正常与异常之间是一条光谱；顺便粉碎几条顽固迷思。" },
    { id: "ch15", file: "ch15-therapy.html",       num: "15", part: "第 4 册 · 心理障碍、治疗与社会心理学", title: "心理治疗",              en: "THERAPIES FOR PSYCHOLOGICAL DISORDERS",   demo: "治疗导航仪 · 认知重构台",     blurb: "为问题匹配疗法，然后亲手改写一条自动思维。" },
    { id: "ch16", file: "ch16-social.html",        num: "16", part: "第 4 册 · 心理障碍、治疗与社会心理学", title: "社会心理学",            en: "SOCIAL PSYCHOLOGY",                       demo: "从众实验室 · 旁观者一瞬", blurb: "在虚拟同伴面前做判断，看看你会不会从众。" },
  ];

  const KEY_PROGRESS = "psych-tour-progress";
  const KEY_THEME = "psych-tour-theme";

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

  /* —— 主题：v2「舱内」为默认，可切换「日光」—— */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "dark" && t !== "light") {
      t = "dark";
    }
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const dark = root.dataset.theme === "dark";
        btn.textContent = dark ? "☀ 日光" : "☾ 舱内";
        btn.setAttribute("aria-label", dark ? "切换到日光模式" : "切换到舱内模式");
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
          q.dataset.result = picked === answer ? "ok" : "no";
          q.querySelectorAll(".opt").forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          const mark = q.querySelector(".mark");
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 不对，看看解析";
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
    let lastPart = "";
    CHAPTERS.forEach(function (ch) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        const h = document.createElement("div");
        h.className = "toc-part";
        h.textContent = ch.part;
        mount.appendChild(h);
      }
      const done = !!p[ch.id];
      const a = document.createElement("a");
      a.className = "trow" + (done ? " done" : "");
      a.href = "chapters/" + ch.file;
      a.innerHTML =
        '<span class="no">' + ch.num + '</span>' +
        '<div><h3>' + ch.title + '</h3>' +
        '<p class="d"><span class="demo">▸ ' + ch.demo + '</span>' + ch.blurb + '</p></div>' +
        '<span class="st">' + (done ? "✓ 已读" : "待读") + '</span>';
      mount.appendChild(a);
    });
    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    const pct = document.querySelector("[data-progress-pct]");
    const r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 章已完成";
    if (pct) pct.textContent = r + "%";
  }

  /* ============================================================
     画布工具（各章实验共用）
     ============================================================ */

  /* 画布适配：以逻辑坐标绘制，自动适配容器宽度与高分屏。
     返回 { ctx, fit, toLocal }，逻辑坐标固定为 lw × lh。 */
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
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* 颜色：把 #rrggbb 变成带透明度的 rgba 字符串 */
  function alpha(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }

  /* 暂停态安全页签：标签页隐藏时停表 */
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

  /* 画布字体 */
  function fnt(size, weight) {
    return (weight || 400) + " " + size + "px " + PT.fonts.mono;
  }

  /* 坐标轴：绘制网格 + 边框 + 刻度 + 轴标签，
     数据域 [xmin,xmax] × [ymin,ymax]，返回 X(v) / Y(v) 映射。
     o = { x, y, w, h, xmin, xmax, ymin, ymax,
           xticks: [], yticks: [], xfmt, yfmt, xlabel, ylabel } */
  function axis(ctx, o) {
    const X = function (v) { return o.x + (v - o.xmin) / (o.xmax - o.xmin) * o.w; };
    const Y = function (v) { return o.y + o.h - (v - o.ymin) / (o.ymax - o.ymin) * o.h; };
    ctx.save();
    // 网格
    ctx.strokeStyle = PT.colors.grid;
    ctx.lineWidth = 1;
    (o.xticks || []).forEach(function (t) {
      const px = X(t);
      ctx.beginPath(); ctx.moveTo(px, o.y); ctx.lineTo(px, o.y + o.h); ctx.stroke();
    });
    (o.yticks || []).forEach(function (t) {
      const py = Y(t);
      ctx.beginPath(); ctx.moveTo(o.x, py); ctx.lineTo(o.x + o.w, py); ctx.stroke();
    });
    // 边框
    ctx.strokeStyle = PT.colors.axis;
    ctx.strokeRect(o.x, o.y, o.w, o.h);
    // 刻度文字
    ctx.fillStyle = PT.colors.muted;
    ctx.font = fnt(10.5);
    ctx.textBaseline = "middle";
    (o.yticks || []).forEach(function (t) {
      ctx.textAlign = "right";
      ctx.fillText(o.yfmt ? o.yfmt(t) : String(t), o.x - 8, Y(t));
    });
    ctx.textBaseline = "top";
    (o.xticks || []).forEach(function (t) {
      ctx.textAlign = "center";
      ctx.fillText(o.xfmt ? o.xfmt(t) : String(t), X(t), o.y + o.h + 7);
    });
    // 轴标题
    ctx.fillStyle = PT.colors.muted;
    ctx.font = fnt(10.5);
    if (o.xlabel) { ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(o.xlabel, o.x + o.w / 2, o.y + o.h + 26); }
    if (o.ylabel) {
      ctx.save();
      ctx.translate(o.x - 34, o.y + o.h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(o.ylabel, 0, 0);
      ctx.restore();
    }
    ctx.restore();
    return { X: X, Y: Y };
  }

  /* 图例：items = [{label, color, type: "line"|"box"|"dash"}]，纵向排列 */
  function legend(ctx, x, y, items) {
    ctx.save();
    ctx.font = fnt(10.5);
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    items.forEach(function (it, i) {
      const yy = y + i * 17;
      ctx.strokeStyle = it.color; ctx.fillStyle = it.color;
      if (it.type === "box") { ctx.fillRect(x, yy - 5, 11, 11); }
      else if (it.type === "dash") {
        ctx.setLineDash([4, 3]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 17, yy); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 17, yy); ctx.stroke();
      }
      ctx.fillStyle = PT.colors.ink2;
      ctx.fillText(it.label, x + 23, yy + .5);    });
    ctx.restore();
  }

  /* 正态分布密度 */
  function gauss(x, mu, sd) {
    return Math.exp(-0.5 * Math.pow((x - mu) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI));
  }

  const PT = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    screen: screen,
    range: range,
    fmt: fmt,
    clamp: clamp,
    alpha: alpha,
    ticker: ticker,
    fnt: fnt,
    axis: axis,
    legend: legend,
    gauss: gauss,
    fonts: {
      mono: '"JetBrains Mono", "Cascadia Mono", Consolas, "SF Mono", Menlo, monospace',
      sans: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif',
    },
    /* 画布调色板（v2「舱内」屏幕配色）：所有实验的图形都应取自这里 */
    colors: {
      paper: "#0a0f1b",          // 仪器屏幕底色（两种主题下都保持深色）
      ink: "#e7ecfa",
      ink2: "#a7b1c9",
      muted: "#77839d",
      axis: "rgba(151,171,255,0.28)",
      grid: "rgba(151,171,255,0.09)",
      indigo: "#45e3f7",         // 主数据色（青）
      coral: "#ff5ca8",          // 次数据色（品红）
      amber: "#ffc24b",
      mint: "#3be8a4",
      violet: "#b08cff",
      sky: "#6fa8ff",
      onAccent: "#051018",       // 亮色块上的深色字
    },
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    },
  };

  window.PT = PT;

  initTheme();
  initQuizzes();
  initMarkDone();
  initIndex();
})();
