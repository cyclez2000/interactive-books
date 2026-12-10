/* ============================================================
   《财富的代数》· 财富工坊 — 公共脚本
   课程总表 / 主题 / 进度 / 财富手记 / 小测 / 标签页 / 揭示 / 手记归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-daishu.html", num: "01", part: "PART I · 认知", title: "财富的代数：为什么收入不等于财富", en: "THE ALGEBRA OF WEALTH", tool: "财富代数计算器", blurb: "财富不是收入，而是收入减去支出、再被时间放大的结果。" },
    { id: "ch02", file: "ch02-siduoge.html", num: "02", part: "PART II · 四个变量", title: "斯多葛：管住欲望，才守得住钱", en: "STOICISM", tool: "欲望通胀仪", blurb: "你控制不了市场，但能控制欲望与反应——它决定你守不守得住本金。" },
    { id: "ch03", file: "ch03-zhuanzhu.html", num: "03", part: "PART II · 四个变量", title: "专注：把时间押在天赋上", en: "FOCUS", tool: "天赋罗盘", blurb: "职业是你最大的资产：追随天赋，而不是追随热情。" },
    { id: "ch04", file: "ch04-shijian.html", num: "04", part: "PART II · 四个变量", title: "时间：复利只奖励早开始的人", en: "TIME", tool: "复利时间机", blurb: "时间是唯一补不回来的变量，复利只认年限，不认聪明。" },
    { id: "ch05", file: "ch05-duoyuanhua.html", num: "05", part: "PART II · 四个变量", title: "多元化：别把人生押在一个篮子里", en: "DIVERSIFICATION", tool: "配置拼图", blurb: "分散不是为了赚得更多，而是为了活得更久、睡得着。" },
    { id: "ch06", file: "ch06-zhichu.html", num: "06", part: "PART III · 执行", title: "支出：生活方式通胀是最大的敌人", en: "SPENDING", tool: "支出审计台", blurb: "储蓄率比收益率更可控：你留下的每一块钱，都是未来的本金。" },
    { id: "ch07", file: "ch07-touzi.html", num: "07", part: "PART III · 执行", title: "投资：把复杂的事做简单", en: "INVESTING", tool: "费用行为台", blurb: "低成本、指数化、长期持有：赢过市场的第一步是不被费用与情绪赢走。" },
    { id: "ch08", file: "ch08-ziyou.html", num: "08", part: "PART IV · 自由", title: "风险与自由：为人生买选择权", en: "RISK & FREEDOM", tool: "人生压力测试", blurb: "财富的终点不是数字，是选择权：能说不，能等，能照顾想照顾的人。" }
  ];

  const STORE = "algebra";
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

  /* ---------- 主题 ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "paper" && t !== "night") t = "paper";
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
          if (q.dataset.answeredEvent) {
            try { q.dispatchEvent(new CustomEvent("quizanswered", { detail: { picked: picked, answer: answer } })); } catch (e) {}
          }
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

  /* ---------- 财富手记：自动保存 ---------- */
  function initNotes() {
    const fields = document.querySelectorAll("[data-note]");
    if (!fields.length) return;
    const status = document.querySelector("[data-note-status]");
    let timer = null;

    fields.forEach(function (el) {
      const key = el.dataset.note;
      const saved = getNotes()[key];
      if (saved && !el.value) el.value = saved;
      el.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          const n = getNotes();
          if (el.value.trim()) n[key] = el.value;
          else delete n[key];
          setNotes(n);
          if (status) {
            status.textContent = el.value.trim() ? "✓ 已存入财富手记" : "已清空该条记录";
            status.classList.add("good-text");
            setTimeout(function () { status.classList.remove("good-text"); }, 1600);
          }
        }, 450);
      });
    });

    document.querySelectorAll("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.dataset.noteClear;
        const n = getNotes();
        delete n[key];
        setNotes(n);
        fields.forEach(function (el) { if (el.dataset.note === key) el.value = ""; });
        if (status) status.textContent = "已清空该条记录";
      });
    });
  }

  /* ---------- 标签页 ---------- */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
      const tabs = wrap.querySelectorAll(".tab");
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

  /* ---------- 首页目录 ---------- */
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
      pc.textContent = count ? "财富手记里已有 " + count + " 条记录" : "财富手记还是空的";
    }
  }

  /* ---------- 工具 ---------- */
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
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a) {
    const m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / Math.max(1, a.length - 1));
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng, mu, sigma) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function correlation(xs, ys) {
    const mx = mean(xs), my = mean(ys);
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < xs.length; i++) {
      const a = xs[i] - mx, b = ys[i] - my;
      num += a * b; dx += a * a; dy += b * b;
    }
    return num / Math.sqrt(dx * dy);
  }

  window.ALGEBRA = {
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
    chapterById: function (id) { for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i]; return null; },
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    fmt: fmt,
    mean: mean,
    sd: sd,
    mulberry32: mulberry32,
    gaussian: gaussian,
    correlation: correlation,
    reduced: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  };

  /* ---------- 术语馆 · 财富手记归档 ---------- */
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
        out.push({ key: k, chapter: m ? m[1] : "", chapterTitle: m ? chapterTitle(m[1]) : "其他记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : 1; });
      return out;
    }
    function render() {
      const list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small">财富手记还是空的。先去任意一课动手，写下一句：你的储蓄率、你写下的「足够」数字、一笔准备砍掉的支出，或一条投资纪律——它们会在这里汇总成一份可导出的记录。</p>';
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
      let md = "# 《财富的代数》· 财富工坊 — 财富手记\n\n> 由《财富的代数》交互式教程导出。记录的是读者的判断与练习，不是标准答案；原书信息与使用边界见首页免责声明。\n\n";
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
        navigator.clipboard.writeText(text).then(function () { if (status) status.textContent = "✓ 已复制到剪贴板"; }, function () { fallbackCopy(text); });
      } else { fallbackCopy(text); }
      function fallbackCopy(t) {
        const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); if (status) status.textContent = "✓ 已复制到剪贴板"; } catch (e) { if (status) status.textContent = "复制失败，请手动选择文本"; }
        document.body.removeChild(ta);
      }
    });
    if (dlBtn) dlBtn.addEventListener("click", function () {
      const blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "财富的代数-财富手记.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部财富手记？此操作不可撤销。")) return;
      setNotes({});
      render();
    });
    render();
  }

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
