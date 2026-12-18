/* ============================================================
   《随他们去》交互式教程 — 公共脚本
   - 章节总表 / 首页目录 / 进度
   - 主题切换 / 小测判分 / 完成标记 / 个人练习档案
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    {
      id: "ch01", file: "ch01-control.html", num: "01",
      part: "PART I · 先松开手",
      title: "别把生命浪费在无法掌控的事上",
      en: "STOP WASTING YOUR LIFE ON THINGS YOU CAN'T CONTROL",
      tool: "控制审计 + 能量账本",
      blurb: "同事的脸色、朋友的邀请、伴侣的选择：哪些真的归你管？先做一次注意力盘点。"
    },
    {
      id: "ch02", file: "ch02-letme.html", num: "02",
      part: "PART I · 先松开手",
      title: "随他们去 + 由我来",
      en: "LET THEM + LET ME",
      tool: "双句生成器 + 跷跷板",
      blurb: "只说“随他们去”会变成冷漠或优越；补上“由我来”，才是完整动作。"
    },
    {
      id: "ch03", file: "ch03-stress.html", num: "03",
      part: "PART II · 你与自己",
      title: "压力会来，别让它住下",
      en: "LET THEM STRESS YOU OUT",
      tool: "压力分流器 + 呼吸节拍",
      blurb: "压力会先劫持身体。堵车不会因为你的焦虑变绿；你能决定的是，这口气占用你多少分钟。"
    },
    {
      id: "ch04", file: "ch04-opinions.html", num: "04",
      part: "PART II · 你与自己",
      title: "随他们去想坏事",
      en: "LET THEM THINK BAD THOUGHTS ABOUT YOU",
      tool: "评价拆弹 + 参照系切换",
      blurb: "别人脑子里的一天有七万个念头，你管不过来。你能管的是：哪些评价值得拆开看。"
    },
    {
      id: "ch05", file: "ch05-tantrums.html", num: "05",
      part: "PART II · 你与自己",
      title: "当成年人发脾气",
      en: "WHEN GROWN-UPS THROW TANTRUMS",
      tool: "情绪对话模拟器",
      blurb: "成年人也会冷战、阴阳、摔门。你不必接管对方的情绪，但可以选择怎么回应。"
    },
    {
      id: "ch06", file: "ch06-decisions.html", num: "06",
      part: "PART II · 你与自己",
      title: "对的决定，常常感觉不对",
      en: "THE RIGHT DECISION OFTEN FEELS WRONG",
      tool: "决定解剖台 + 不公平手牌",
      blurb: "短期的不舒服，不是判决书。学会分辨“我现在难受”和“这条路不对”。"
    },
    {
      id: "ch07", file: "ch07-comparison.html", num: "07",
      part: "PART II · 你与自己",
      title: "让比较成为老师",
      en: "HOW TO MAKE COMPARISON YOUR TEACHER",
      tool: "比较分类器 + 嫉妒翻译器",
      blurb: "比较不全是毒。有些比较是酷刑，有些比较是一张课程表。"
    },
    {
      id: "ch08", file: "ch08-friendship.html", num: "08",
      part: "PART III · 你与别人",
      title: "靠近、时机、能量",
      en: "THE TRUTH ABOUT ADULT FRIENDSHIP",
      tool: "友谊三支柱仪表盘",
      blurb: "成年友谊不是自动续费。三根支柱一松动，关系就会自然淡去。"
    },
    {
      id: "ch09", file: "ch09-influence.html", num: "09",
      part: "PART III · 你与别人",
      title: "不推、不救、只支持",
      en: "INFLUENCE WITHOUT CONTROL",
      tool: "推力表 + 拯救 / 支持分诊台",
      blurb: "你叫不醒一个不想醒的人，但可以停止加码，改成示范、提问和留出空间。"
    },
    {
      id: "ch10", file: "ch10-love.html", num: "10",
      part: "PART III · 你与别人",
      title: "让他们展现真实的自己",
      en: "LET THEM SHOW YOU WHO THEY ARE",
      tool: "行为翻译器 + 由我来宣言",
      blurb: "爱情、承诺与结束：看行为，不看潜力；最后把这套方法写成你自己的行动宣言。"
    }
  ];

  const STORE = "let-them-tour";
  const KEY_PROGRESS = STORE + "-progress";
  const KEY_THEME = STORE + "-theme";
  const KEY_PORTFOLIO = STORE + "-portfolio";

  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 或隐私模式，静默降级 */ }
  }

  const getProgress = function () { return lsGet(KEY_PROGRESS, {}); };
  const setProgress = function (p) { lsSet(KEY_PROGRESS, p); };
  const getPortfolio = function () { return lsGet(KEY_PORTFOLIO, {}); };
  const setPortfolio = function (p) { lsSet(KEY_PORTFOLIO, p); };

  /* ---------- 主题：纸面 / 夜读 ---------- */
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

  /* ---------- 小测 ---------- */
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
      btn.textContent = done ? "✓ 已完成本站（点击取消）" : "标记本站完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 个人练习档案 ---------- */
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
            status.textContent = el.value.trim() ? "✓ 已存入练习档案" : "已清空该条记录";
            status.classList.add("good-text");
            setTimeout(function () { status.classList.remove("good-text"); }, 1600);
          }
        }, 420);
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

  /* ---------- 首页目录 / 进度 ---------- */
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
      pc.textContent = count ? "练习档案里已有 " + count + " 条记录" : "练习档案还是空的";
    }
  }

  /* ---------- 小工具 ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  window.LTM = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getPortfolio: getPortfolio,
    savePortfolio: function (key, value) {
      const p = getPortfolio();
      if (value && String(value).trim()) p[key] = String(value).trim();
      else delete p[key];
      setPortfolio(p);
    },
    clamp: clamp,
    esc: esc,
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };

  initTheme();
  initQuizzes();
  initMarkDone();
  initPortfolio();
  initIndex();
})();
