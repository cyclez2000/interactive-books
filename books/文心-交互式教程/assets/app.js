/* ============================================================
   《文心》· 国文教室 — 公共脚本
   课程总表 / 主题 / 进度 / 札记 / 小测 / 标签页 / 揭示 / 札记归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-chufa.html", num: "01", part: "PART I · 读与感", title: "触发：从生活到书", en: "THE ART OF TRIGGERING", tool: "触发分拣台", blurb: "读书贵有新得，作文贵有新味。真正的触发，是书里的一句话撞上了你生活里的一件事。" },
    { id: "ch02", file: "ch02-yugan.html", num: "02", part: "PART I · 读与感", title: "语感：词句的分寸", en: "THE SENSE OF LANGUAGE", tool: "词语诊断台", blurb: "近义词并不相等。轻重、褒贬、搭配、声音差一点，意思就偏了。" },
    { id: "ch03", file: "ch03-timu.html", num: "03", part: "PART II · 写与构", title: "题目与内容：写什么", en: "TOPIC AND CONTENT", tool: "题目配对台", blurb: "先有内容，后有题目。作文是生活的一部分，不是生活的点缀。" },
    { id: "ch04", file: "ch04-zuzhi.html", num: "04", part: "PART II · 写与构", title: "文章的组织：骨架与接榫", en: "ORGANIZING THE ESSAY", tool: "段落排序台", blurb: "材料排对了顺序才有意义；段落之间要有接榫，让读者的脚一路踩得实。" },
    { id: "ch05", file: "ch05-bingyuan.html", num: "05", part: "PART III · 改与声", title: "文章病院：诊断与修改", en: "THE ESSAY HOSPITAL", tool: "病文诊断台", blurb: "成分残缺、搭配不当、重复啰嗦、逻辑跳跃——好文章是改出来的。" },
    { id: "ch06", file: "ch06-yudiao.html", num: "06", part: "PART III · 改与声", title: "语调与诗：声音的意义", en: "TONE AND VERSE", tool: "语调实验室", blurb: "同一句话，语气不同，意思就不同。诗要读出声，声音也是意思。" },
    { id: "ch07", file: "ch07-biji.html", num: "07", part: "PART IV · 读与品", title: "读书笔记：读法决定收获", en: "READING NOTES", tool: "笔记归档台", blurb: "笔记不是抄书。带着问题读、按目的记，书才真正变成你的。" },
    { id: "ch08", file: "ch08-jianshang.html", num: "08", part: "PART IV · 读与品", title: "鉴赏与风格：品出自己的话", en: "APPRECIATION AND STYLE", tool: "鉴赏座谈会", blurb: "说得出「哪里好、怎么好」，才算真的读懂。最后，写一份自己的读写计划。" }
  ];

  const STORE = "wenxin";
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
        btn.setAttribute("aria-label", night ? "切换到纸面日间主题" : "切换到油灯夜读主题");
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

  /* ---------- 档案笔记：自动保存 ---------- */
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
            status.textContent = el.value.trim() ? "✓ 已存入札记" : "已清空该条记录";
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
          tabs.forEach(function (t) { t.classList.toggle("active", t === tab); });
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
        '<span class="st">' + (done ? "✓ 已修习" : "待修习") + '</span>';
      mount.appendChild(a);
    });

    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    const pct = document.querySelector("[data-progress-pct]");
    const r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 课已修习";
    if (pct) pct.textContent = r + "%";

    const pc = document.querySelector("[data-notes-count]");
    if (pc) {
      const notes = getNotes();
      const count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
      pc.textContent = count ? "札记里已有 " + count + " 条记录" : "札记还是空的";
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

  window.WENXIN = {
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


  /* ---------- 术语页 · 档案归档 ---------- */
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
        if (!v) return;
        const m = /^(ch\d{2})/.exec(k);
        out.push({ key: k, chapter: m ? m[1] : "", chapterTitle: m ? chapterTitle(m[1]) : "其他记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : 1; });
      return out;
    }
    function render() {
      const list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small">札记还是空的。带着问题去各课动手，写下你的触发、语感与修改，它们会在这里汇总成一份可导出的读写札记。</p>';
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
      let md = "# 《文心》读写札记\n\n> 由《文心》国文教室教程导出。记录的是读者的练习与判断，不是标准答案。\n\n";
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
      a.download = "文心-读写札记.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部札记？此操作不可撤销。")) return;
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
