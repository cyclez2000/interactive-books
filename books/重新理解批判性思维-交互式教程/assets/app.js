/* ============================================================
   《重新理解批判性思维》交互式训练场 — 公共脚本
   - 章节总表 / 首页目录 / 进度
   - 主题切换 / 小测判分 / 完成标记 / 思维档案
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-awake.html",      num: "01", part: "PART I · 看见思维",     title: "思维觉醒",        en: "THE MIND CAN DISCOVER ITSELF",        tool: "思维—情绪—欲望三角", blurb: "方案发进群里半小时没人回：同一条沉默，怎样牵出你的情绪与动作？" },
    { id: "ch02", file: "ch02-elements.html",   num: "02", part: "PART II · 拆解与评估", title: "拆解论证",        en: "THE PARTS OF THINKING",                tool: "论证解剖台",         blurb: "18% 的违纪下降，凭什么能推出“学生更专注”？把一段评论拆成八个零件。" },
    { id: "ch03", file: "ch03-standards.html",  num: "03", part: "PART II · 拆解与评估", title: "评估质量",        en: "UNIVERSAL INTELLECTUAL STANDARDS",     tool: "标准探针",           blurb: "找不到样本、定义和“显著”的大小？九根探针，先扎最要命的那一根。" },
    { id: "ch04", file: "ch04-learning.html",   num: "04", part: "PART III · 提问与学习", title: "重新定义学习",    en: "LEVELS OF THINKING AND LEARNING",      tool: "评分员眼镜",         blurb: "写满两页只得 C、五行却拿 A：分数到底在奖励哪一种思维？" },
    { id: "ch05", file: "ch05-questions.html",  num: "05", part: "PART III · 提问与学习", title: "提问",            en: "ASK QUESTIONS THAT LEAD TO GOOD THINKING", tool: "问题分类器 + 追问梯", blurb: "谈工资的和谈潮流的吵了半小时：先分清事实、偏好与判断，再往下追问。" },
    { id: "ch06", file: "ch06-disciplines.html",num: "06", part: "PART III · 提问与学习", title: "学科逻辑",        en: "THINK WITHIN THE LOGIC OF A DISCIPLINE", tool: "学科逻辑地图",      blurb: "心理学的实验，历史学的档案：同一句“有证据吗”，问的不是同一种东西。" },
    { id: "ch07", file: "ch07-reading.html",    num: "07", part: "PART III · 提问与学习", title: "精读与写作",      en: "CLOSE READING & SUBSTANTIVE WRITING",  tool: "精读工作台",         blurb: "合上书说不清作者凭什么：把主张、理由、假设、让步重建一遍。" },
    { id: "ch08", file: "ch08-fair.html",       num: "08", part: "PART IV · 公正与整合", title: "公正",            en: "BECOME A FAIRMINDED THINKER",          tool: "立场交换器",         blurb: "先选边，再替对方写出最强论证：你反对的是论证，还是稻草人？" },
    { id: "ch09", file: "ch09-irrational.html", num: "09", part: "PART IV · 公正与整合", title: "非理性",          en: "DEAL WITH YOUR IRRATIONAL MIND",       tool: "回音室模拟",         blurb: "六次点击就能把信息流推歪：你看到的世界，有多少是自己的回声？" },
    { id: "ch10", file: "ch10-stages.html",     num: "10", part: "PART IV · 公正与整合", title: "阶段与毕业",      en: "STAGES OF CRITICAL THINKING",          tool: "阶段自评 + 决策备忘录", blurb: "辩手也会在自己学院的事上失明：定个阶段，再交一份经得起检查的备忘录。" }
  ];

  const KEY_PROGRESS = "ct-tour-progress";
  const KEY_THEME = "ct-tour-theme";
  const KEY_PORTFOLIO = "ct-tour-portfolio";

  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 隐私模式等，静默降级 */ }
  }

  const getProgress = function () { return lsGet(KEY_PROGRESS, {}); };
  const setProgress = function (p) { lsSet(KEY_PROGRESS, p); };
  const getPortfolio = function () { return lsGet(KEY_PORTFOLIO, {}); };
  const setPortfolio = function (p) { lsSet(KEY_PORTFOLIO, p); };

  /* ---------- 主题：默认纸面，可切夜读 ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "paper" && t !== "night") t = "paper";
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const night = root.dataset.theme === "night";
        btn.textContent = night ? "☀ 纸面" : "☾ 夜读";
        btn.setAttribute("aria-label", night ? "切换到纸面模式" : "切换到夜读模式");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "paper" : "night";
        lsSet(KEY_THEME, root.dataset.theme);
        paint();
      });
      paint();
    });
  }

  /* ---------- 小测判分 ---------- */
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
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 看看解析";
        });
      });
    });
  }

  /* ---------- 完成标记 ---------- */
  function initMarkDone() {
    const btn = document.querySelector("[data-markdone]");
    if (!btn) return;
    const id = document.body.dataset.chapter;
    if (!id) return;
    let p = getProgress();
    function paint() {
      const done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本训练站（点击取消）" : "标记本训练站完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 思维档案：自动保存文本 ---------- */
  function initPortfolio() {
    const fields = document.querySelectorAll("[data-portfolio]");
    if (!fields.length) return;
    const status = document.querySelector("[data-portfolio-status]");
    let timer = null;

    fields.forEach(function (el) {
      const key = el.dataset.portfolio;
      const saved = getPortfolio()[key];
      if (saved && !el.value) el.value = saved;
      el.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          const p = getPortfolio();
          if (el.value.trim()) p[key] = el.value;
          else delete p[key];
          setPortfolio(p);
          if (status) {
            status.textContent = el.value.trim() ? "✓ 已存入思维档案" : "已清空该条记录";
            status.classList.add("good-text");
            setTimeout(function () { status.classList.remove("good-text"); }, 1600);
          }
        }, 450);
      });
    });

    document.querySelectorAll("[data-portfolio-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.dataset.portfolioClear;
        const p = getPortfolio();
        delete p[key];
        setPortfolio(p);
        fields.forEach(function (el) { if (el.dataset.portfolio === key) el.value = ""; });
        if (status) status.textContent = "已清空该条记录";
      });
    });
  }

  /* ---------- 首页：目录 + 进度 + 档案计数 ---------- */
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
        '<p class="d"><span class="demo">▸ ' + ch.tool + '</span>' + ch.blurb + '</p></div>' +
        '<span class="st">' + (done ? "✓ 已练" : "待练") + '</span>';
      mount.appendChild(a);
    });

    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    const pct = document.querySelector("[data-progress-pct]");
    const r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 站已完成";
    if (pct) pct.textContent = r + "%";

    const pc = document.querySelector("[data-portfolio-count]");
    if (pc) {
      const count = Object.keys(getPortfolio()).filter(function (k) { return !!getPortfolio()[k]; }).length;
      pc.textContent = count ? "思维档案里已有 " + count + " 条记录" : "思维档案还是空的";
    }
  }

  /* ---------- 小工具 ---------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(v, d) { return Number(v).toFixed(d === undefined ? 2 : d); }

  window.CT = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getPortfolio: getPortfolio,
    savePortfolio: function (key, value) {
      const p = getPortfolio();
      if (value && String(value).trim()) p[key] = String(value).trim();
      else delete p[key];
      setPortfolio(p);
    },
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    fmt: fmt,
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };

  initTheme();
  initQuizzes();
  initMarkDone();
  initPortfolio();
  initIndex();
})();
