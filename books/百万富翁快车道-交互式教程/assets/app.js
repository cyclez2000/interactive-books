/* ============================================================
   《百万富翁快车道》· 快车道驾驶舱 — 公共脚本
   课程总表 / 主题（兼容全局 ib-theme） / 进度 / 驾驶日志 / 小测 / 标签页 / 揭示 / 归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-sandaolu.html", num: "01", part: "PART I · 路线图", title: "三条财富路线图：人行道、慢车道与快车道", en: "THREE ROADMAPS", tool: "路线图诊断仪", blurb: "决定你十年后位置的，不是努力程度，而是你正开在哪张财务地图上。" },
    { id: "ch02", file: "ch02-zaofu.html", num: "02", part: "PART I · 路线图", title: "事件 vs 过程：别被「一夜暴富」骗了", en: "EVENT VS PROCESS", tool: "3F 财富体检台", blurb: "财富不是买跑车的瞬间，而是健康、关系与时间自由（3F）共同撑起的过程。" },
    { id: "ch03", file: "ch03-manchedao.html", num: "03", part: "PART II · 财富方程", title: "慢车道方程：为什么靠工资很难变富", en: "THE SLOWLANE EQUATION", tool: "慢车道极限模拟器", blurb: "用时间换钱加上受限复利（ULL），让你把最年轻的 40 年押在不可控变量上。" },
    { id: "ch04", file: "ch04-kuaichedao.html", num: "04", part: "PART II · 财富方程", title: "快车道方程：净利润 + 资产估值", en: "THE FASTLANE EQUATION", tool: "快车道杠杆推演台", blurb: "把收入从工时解耦：放大规模与影响面，并用可出售的资产倍数实现跃迁。" },
    { id: "ch05", file: "ch05-shengchanzhe.html", num: "05", part: "PART III · 五大戒律", title: "从消费者到生产者：切换视角", en: "PRODUCER MINDSET", tool: "痛点转换工作台", blurb: "别追随「热情」，去追踪市场正在抱怨的痛点——少数生产者赚走多数消费者的钱。" },
    { id: "ch06", file: "ch06-cencs.html", num: "06", part: "PART III · 五大戒律", title: "CENTS 五大戒律：给商业点子做体检", en: "THE FIVE COMMANDMENTS", tool: "CENTS 五维评分台", blurb: "控制、门槛、需求、时间、规模：五条戒律里少任何一条，快车道都会变成打工陷阱。" },
    { id: "ch07", file: "ch07-yaoqianshu.html", num: "07", part: "PART IV · 落地与系统", title: "五大摇钱树：让系统替你工作", en: "FIVE MONEY TREES", tool: "摇钱树架构台", blurb: "租赁、软件、内容、分销、人力——搭建能脱离你本人时间运转的现金流系统。" },
    { id: "ch08", file: "ch08-zhixing.html", num: "08", part: "PART IV · 落地与系统", title: "执行与决策：把点子变成资产", en: "EXECUTION & WADM", tool: "WADM 决策矩阵台", blurb: "点子不值钱，执行才值钱：用加权决策矩阵淘汰伪机会，写下你的 90 天启动卡。" }
  ];

  const STORE = "fastlane";
  const KEY_PROGRESS = STORE + "-progress";
  const KEY_THEME = STORE + "-theme";
  const KEY_NOTES = STORE + "-notes";

  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  const getProgress = function () { return lsGet(KEY_PROGRESS, {}); };
  const setProgress = function (p) { lsSet(KEY_PROGRESS, p); };
  const getNotes = function () { return lsGet(KEY_NOTES, {}); };
  const setNotes = function (n) { lsSet(KEY_NOTES, n); };

  /* ---------- 主题（兼容总书架 ib-theme） ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "paper" && t !== "night") {
      try {
        const globalTheme = localStorage.getItem("ib-theme");
        if (globalTheme === "dark") t = "night";
        else if (globalTheme === "light") t = "paper";
      } catch (e) {}
    }
    if (t !== "paper" && t !== "night") {
      t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "paper";
    }
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const night = root.dataset.theme === "night";
        btn.textContent = night ? "☀ 纸面" : "☾ 夜读";
        btn.setAttribute("aria-label", night ? "切换到纸面日间主题" : "切换到夜读主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "paper" : "night";
        lsSet(KEY_THEME, root.dataset.theme);
        paint();
      });
      paint();
    });
  }

  /* ---------- 阅读进度线 ---------- */
  function initScrollLine() {
    let line = document.querySelector(".scroll-line");
    if (!line) {
      line = document.createElement("div");
      line.className = "scroll-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    function update() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
      line.style.width = (p * 100).toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- 小测 ---------- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (q) {
      const answer = q.dataset.answer;
      const mark = q.querySelector(".mark");
      if (mark) mark.setAttribute("aria-live", "polite");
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
      btn.textContent = done ? "✓ 已完成本课（点击取消）" : "标记本课完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 驾驶日志（章内笔记） ---------- */
  function initNotes() {
    document.querySelectorAll("[data-note]").forEach(function (box) {
      const key = box.dataset.note;
      const ta = box.querySelector("textarea");
      const status = box.querySelector("[data-note-status]");
      if (!ta || !key) return;
      const notes = getNotes();
      if (notes[key]) ta.value = notes[key];
      let timer = null;
      function save() {
        const n = getNotes();
        const v = ta.value.trim();
        if (v) n[key] = v; else delete n[key];
        setNotes(n);
        if (status) status.textContent = v ? "✓ 已自动保存到本机驾驶日志" : "已清空";
      }
      ta.addEventListener("input", function () {
        if (status) status.textContent = "保存中…";
        clearTimeout(timer);
        timer = setTimeout(save, 350);
      });
      ta.addEventListener("blur", save);
    });
  }

  /* ---------- 首页目录与进度 ---------- */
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
        '<p class="d"><span class="demo">▸ ' + ch.tool + '</span> · ' + ch.blurb + '</p></div>' +
        '<span class="st">' + (done ? "✓ 已练" : "待练") + '</span>';
      mount.appendChild(a);
    });

    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    const pct = document.querySelector("[data-progress-pct]");
    const r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 课已练";
    if (pct) pct.textContent = r + "%";

    const pc = document.querySelector("[data-notes-count]");
    if (pc) {
      const notes = getNotes();
      const count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
      pc.textContent = count ? "驾驶日志里已有 " + count + " 条记录" : "驾驶日志还是空的";
    }
  }

  /* ---------- 词典 · 驾驶日志归档 ---------- */
  function initArchive() {
    const mount = document.querySelector("[data-archive]");
    if (!mount) return;
    const status = document.querySelector("[data-archive-status]");

    function chapterTitle(id) {
      for (let i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i].num + " · " + CHAPTERS[i].title;
      return id;
    }
    function entries() {
      const notes = getNotes();
      const out = [];
      Object.keys(notes).forEach(function (k) {
        const v = notes[k];
        if (!v || typeof v !== "string") return;
        const m = /^(ch\d{2})/.exec(k);
        out.push({ key: k, chapter: m ? m[1] : "zz", chapterTitle: m ? chapterTitle(m[1]) : "工具舱记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : (a.chapter > b.chapter ? 1 : 0); });
      return out;
    }
    function render() {
      const list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small">驾驶日志还是空的。去各课工作台写下你的路线图诊断、CENTS 体检与 90 天启动卡，它们会在这里汇总成一份可导出的 Markdown 记录。</p>';
      } else {
        let html = "";
        let last = "";
        list.forEach(function (e) {
          if (e.chapterTitle !== last) { last = e.chapterTitle; html += '<h4 class="arc-h">' + last + "</h4>"; }
          html += '<div class="arc-item"><p class="arc-key">' + e.key + '</p><p class="arc-text">' + e.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>") + "</p></div>";
        });
        mount.innerHTML = html;
      }
      const count = list.length;
      if (status) status.textContent = count ? "已归档 " + count + " 条记录" : "暂无归档";
      document.querySelectorAll("[data-archive-count]").forEach(function (el) { el.textContent = count; });
    }
    function markdown() {
      const list = entries();
      let md = "# 《百万富翁快车道》驾驶日志\n\n> 由《百万富翁快车道》· 快车道驾驶舱导出。\n\n";
      let last = "";
      list.forEach(function (e) {
        if (e.chapterTitle !== last) { last = e.chapterTitle; md += "## " + last + "\n\n"; }
        md += "- **" + e.key + "**\n\n" + e.text + "\n\n";
      });
      return md;
    }
    const copyBtn = document.querySelector("[data-archive-copy]");
    const dlBtn = document.querySelector("[data-archive-download]");
    const clearBtn = document.querySelector("[data-archive-clear]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      const text = markdown();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { if (status) status.textContent = "✓ 已复制到剪贴板"; });
      }
    });
    if (dlBtn) dlBtn.addEventListener("click", function () {
      const blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "百万富翁快车道-驾驶日志.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部驾驶日志？此操作不可撤销。")) return;
      setNotes({});
      render();
    });
    render();
  }

  window.FASTLANE = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getNotes: getNotes,
    saveNote: function (key, value) {
      const n = getNotes();
      if (value && String(value).trim()) n[key] = String(value).trim();
      else delete n[key];
      setNotes(n);
    },
    clearAllNotes: function () { setNotes({}); },
    clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); },
    fmtMoney: function (v) {
      if (Math.abs(v) >= 1e8) return (v / 1e8).toFixed(2) + " 亿";
      if (Math.abs(v) >= 1e4) return (v / 1e4).toFixed(1) + " 万";
      return Math.round(v).toLocaleString("zh-CN") + " 元";
    }
  };

  initTheme();
  initScrollLine();
  initQuizzes();
  initMarkDone();
  initNotes();
  initIndex();
  initArchive();
})();
