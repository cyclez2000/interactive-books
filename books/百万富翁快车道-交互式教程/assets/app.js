/* ============================================================
   《百万富翁快车道》· 快车道驾驶舱 — 公共脚本
   课程总表 / 主题（兼容全局 ib-theme） / 进度 / 驾驶日志 /
   小测 / 标签页 / 揭示 / 日志归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-sandaolu.html", num: "01", part: "PART I · 路线图", title: "三条路线图：人行道、慢车道与快车道", en: "THREE ROADMAPS", tool: "路线图诊断仪", blurb: "财务结局由你手里的地图决定，而不是油门的力度。" },
    { id: "ch02", file: "ch02-zaofu.html", num: "02", part: "PART I · 路线图", title: "财富不是事件，是过程：3F 与「看起来有钱」", en: "PROCESS, NOT EVENT", tool: "3F 财富仪表盘", blurb: "一夜暴富是事件，可复用的自由是过程：家庭、健康、自由缺一不可。" },
    { id: "ch03", file: "ch03-manchedao.html", num: "03", part: "PART II · 方程", title: "慢车道算术：为什么「上班四十年」是一条慢路", en: "THE SLOWLANE MATH", tool: "慢车道极限模拟器", blurb: "工资加市场回报不是骗局，但它把自由排在了四十年之后。" },
    { id: "ch04", file: "ch04-kuaichedao.html", num: "04", part: "PART II · 方程", title: "快车道方程：净利润 × 倍数 = 可出售的资产", en: "THE FASTLANE EQUATION", tool: "快车道方程推演台", blurb: "财富 = 净利润 + 资产估值：一份能被卖掉的生意，才是资产。" },
    { id: "ch05", file: "ch05-shengchanzhe.html", num: "05", part: "PART III · 戒律", title: "生产者视角：把抱怨翻译成需求", en: "THE PRODUCER MINDSET", tool: "抱怨翻译机", blurb: "钱在问题里：先站到生产者那一侧，再谈热情。" },
    { id: "ch06", file: "ch06-cencs.html", num: "06", part: "PART III · 戒律", title: "CENTS 五戒律：给点子做一次硬体检", en: "THE FIVE COMMANDMENTS", tool: "CENTS 五维体检台", blurb: "控制、门槛、需求、时间、规模：五条里少一条，快车道就会变成打工陷阱。" },
    { id: "ch07", file: "ch07-yaoqianshu.html", num: "07", part: "PART IV · 落地", title: "五大摇钱树：让系统替你转动", en: "FIVE MONEY TREES", tool: "摇钱树匹配器", blurb: "租赁、软件、内容、分销、人力：五棵树各有代价，没有白拿的被动收入。" },
    { id: "ch08", file: "ch08-zhixing.html", num: "08", part: "PART IV · 落地", title: "从点子到资产：验证、决策与 90 天启动", en: "FROM IDEA TO ASSET", tool: "WADM 矩阵与启动卡", blurb: "点子是免费的，执行才稀缺：用加权矩阵淘汰伪机会，写一张能执行的卡。" }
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
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 等环境静默降级 */ }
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
        try { localStorage.setItem("ib-theme", root.dataset.theme === "night" ? "dark" : "light"); } catch (e) {}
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

  /* ---------- 驾驶日志：自动保存（支持 textarea 或容器两种写法） ---------- */
  function initNotes() {
    const fields = document.querySelectorAll("[data-note]");
    if (!fields.length) return;
    fields.forEach(function (el) {
      const key = el.dataset.note;
      const input = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el : el.querySelector("textarea, input");
      if (!key || !input) return;
      const status = el.querySelector ? el.querySelector("[data-note-status]") : null;
      const saved = getNotes()[key];
      if (saved && !input.value) input.value = saved;
      let timer = null;
      function save() {
        const n = getNotes();
        if (input.value.trim()) n[key] = input.value;
        else delete n[key];
        setNotes(n);
        if (status) status.textContent = input.value.trim() ? "✓ 已存入驾驶日志" : "已清空该条记录";
      }
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(save, 450);
      });
      input.addEventListener("blur", save);
      el.dataset.noteReady = "1";
    });

    document.querySelectorAll("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.dataset.noteClear;
        const n = getNotes();
        delete n[key];
        setNotes(n);
        fields.forEach(function (el) {
          if (el.dataset.note !== key) return;
          const input = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el : el.querySelector("textarea, input");
          if (input) input.value = "";
        });
      });
    });
  }

  /* ---------- 标签页 ---------- */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
      const tabs = Array.prototype.slice.call(wrap.querySelectorAll(".tab"));
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          const target = tab.dataset.tab;
          tabs.forEach(function (t) {
            const on = t === tab;
            t.classList.toggle("active", on);
            t.setAttribute("aria-selected", on ? "true" : "false");
          });
          wrap.querySelectorAll(".tab-panel").forEach(function (p) {
            p.classList.toggle("show", p.id === target);
          });
        });
      });
    });
  }

  /* ---------- 揭示 ---------- */
  function initReveals() {
    document.querySelectorAll("[data-reveal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = document.getElementById(btn.dataset.reveal);
        if (!target) return;
        target.classList.toggle("show");
        btn.textContent = target.classList.contains("show")
          ? (btn.dataset.hideText || "收起分析")
          : (btn.dataset.showText || "展开分析");
      });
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
        '<span class="no">' + ch.num + "</span>" +
        "<div><h3>" + ch.title + "</h3>" +
        '<p class="d"><span class="demo">▸ ' + ch.tool + "</span> · " + ch.blurb + "</p></div>" +
        '<span class="st">' + (done ? "✓ 已练" : "待练") + "</span>";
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

    const notes = getNotes();
    const count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
    document.querySelectorAll("[data-notes-count]").forEach(function (el) {
      el.textContent = count ? "驾驶日志里已有 " + count + " 条记录" : "驾驶日志还是空的";
    });
  }

  /* ---------- 驾驶日志归档（术语馆） ---------- */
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
        out.push({ key: k, chapter: m ? m[1] : "zz", chapterTitle: m ? chapterTitle(m[1]) : "工具舱与全景图记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : (a.chapter > b.chapter ? 1 : 0); });
      return out;
    }
    function render() {
      const list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small">驾驶日志还是空的。去各课工作台写下你的路线图诊断、3F 读数、CENTS 体检与 90 天启动卡，它们会在这里汇总成一份可导出的 Markdown 记录。</p>';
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
      let md = "# 《百万富翁快车道》驾驶日志\n\n> 由《百万富翁快车道》· 快车道驾驶舱导出。记录的是你自己的判断与练习，不是标准答案。\n\n";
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
      function fallbackCopy(t) {
        const ta = document.createElement("textarea");
        ta.value = t;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); if (status) status.textContent = "✓ 已复制到剪贴板"; }
        catch (e) { if (status) status.textContent = "复制失败，请手动选择文本"; }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (status) status.textContent = "✓ 已复制到剪贴板";
        }, function () { fallbackCopy(text); });
      } else { fallbackCopy(text); }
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

  /* ---------- 工具函数 ---------- */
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
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  /* 金额：小于 1 万显示元，1 万以上显示万元，1 亿以上显示亿元 */
  function money(v) {
    const a = Math.abs(v);
    if (a >= 1e8) return (v / 1e8).toFixed(2).replace(/\.?0+$/, "") + " 亿";
    if (a >= 1e4) return (v / 1e4).toFixed(1).replace(/\.0$/, "") + " 万";
    return Math.round(v).toLocaleString("zh-CN");
  }
  function pct(v, d) { return Number(v).toFixed(d === undefined ? 0 : d) + "%"; }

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
    /* 用一个带标记的块替换日志里的同标记块，避免重复追加 */
    saveBlock: function (key, marker, text) {
      let base = "";
      document.querySelectorAll('[data-note="' + key + '"]').forEach(function (el) {
        const input = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el : el.querySelector("textarea, input");
        if (input && input.value) base = input.value;
      });
      if (!base) base = getNotes()[key] || "";
      const blocks = String(base).split(/\n{2,}/).filter(function (b) { return b && b.indexOf(marker) !== 0; });
      blocks.push(text);
      const joined = blocks.join("\n\n");
      const n = getNotes();
      if (joined) n[key] = joined; else delete n[key];
      setNotes(n);
      document.querySelectorAll('[data-note="' + key + '"]').forEach(function (el) {
        const input = el.tagName === "TEXTAREA" || el.tagName === "INPUT" ? el : el.querySelector("textarea, input");
        if (input) input.value = joined;
      });
      return joined;
    },
    clearAllNotes: function () { setNotes({}); },
    chapterById: function (id) { for (let i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i]; return null; },
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    mulberry32: mulberry32,
    money: money,
    esc: esc,
    pct: pct,
    reduced: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  };

  initTheme();
  initScrollLine();
  initQuizzes();
  initMarkDone();
  initNotes();
  initTabs();
  initReveals();
  initIndex();
  initArchive();
})();
