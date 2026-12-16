/* ==========================================================================
   《国家的视角》· 清晰性测绘室  —  公共脚本
   课程总表 / 主题（兼容总书架 ib-theme）/ 阅读进度 / 小测 / 外业记录 /
   目录渲染 / 翻页 / 标签页 / 展开揭示 / 阅读进度线
   ========================================================================== */
(function () {
  "use strict";

  var CHAPTERS = [
    {
      id: "ch01", file: "ch01-tudi.html", num: "01",
      part: "PART I · 可读的世界", partEn: "STATE PROJECTS OF LEGIBILITY",
      title: "自然与空间：把土地画薄", short: "自然与空间",
      en: "NATURE AND SPACE",
      lab: "测绘取景框",
      blurb: "同一片土地，国家看见税基，村民看见柴火、牧道与交情。一次拖动，看清「清晰」删掉了什么。",
      minutes: 28
    },
    {
      id: "ch02", file: "ch02-renkou.html", num: "02",
      part: "PART I · 可读的世界", partEn: "STATE PROJECTS OF LEGIBILITY",
      title: "城市、人与语言：把公民编进表格", short: "城市、人与语言",
      en: "CITIES, PEOPLE, AND LANGUAGE",
      lab: "一户口普查表",
      blurb: "当一户人家的生计、亲缘与迁移被压进几格选项，谁被看见，谁成了「其他」？",
      minutes: 26
    },
    {
      id: "ch03", file: "ch03-gaodu.html", num: "03",
      part: "PART II · 改造的愿景", partEn: "TRANSFORMING VISIONS",
      title: "威权的高度现代主义：一份失败配方", short: "威权的高度现代主义",
      en: "AUTHORITARIAN HIGH MODERNISM",
      lab: "四条件叠图台",
      blurb: "清晰化、技术自信、强制能力与失语的公民社会，四层叠在一起会发生什么？",
      minutes: 30
    },
    {
      id: "ch04", file: "ch04-chengshi.html", num: "04",
      part: "PART II · 改造的愿景", partEn: "TRANSFORMING VISIONS",
      title: "高度现代主义的城市：从空中看，还是从街上看", short: "高度现代主义的城市",
      en: "THE HIGH-MODERNIST CITY",
      lab: "高度之眼",
      blurb: "把视角从街面拉到五百米高空，一座城的秩序与生活如何互换位置？",
      minutes: 30
    },
    {
      id: "ch05", file: "ch05-zhengdang.html", num: "05",
      part: "PART II · 改造的愿景", partEn: "TRANSFORMING VISIONS",
      title: "革命政党：计划与诊断", short: "革命政党",
      en: "THE REVOLUTIONARY PARTY",
      lab: "两份诊断书",
      blurb: "先锋队党相信它掌握了社会的科学诊断。诊断一旦封闭，计划还听得见地方的声音吗？",
      minutes: 26
    },
    {
      id: "ch06", file: "ch06-sulian.html", num: "06",
      part: "PART III · 乡野的重组", partEn: "RURAL SETTLEMENT AND PRODUCTION",
      title: "苏联集体化：把收成变成指标", short: "苏联集体化",
      en: "SOVIET COLLECTIVIZATION",
      lab: "征购与留粮",
      blurb: "国家按报表定征购，农民按经验留口粮。一张报表，如何决定一季收成的去向？",
      minutes: 32
    },
    {
      id: "ch07", file: "ch07-tansangniya.html", num: "07",
      part: "PART III · 乡野的重组", partEn: "RURAL SETTLEMENT AND PRODUCTION",
      title: "坦桑尼亚强制村庄化：秩序的美学", short: "坦桑尼亚强制村庄化",
      en: "COMPULSORY VILLAGIZATION",
      lab: "村址选择台",
      blurb: "把散居的农舍排成整齐的村，规划图变好看了，取水、走路与烧柴的账却变了。",
      minutes: 28
    },
    {
      id: "ch08", file: "ch08-nongye.html", num: "08",
      part: "PART III · 乡野的重组", partEn: "RURAL SETTLEMENT AND PRODUCTION",
      title: "驯服自然：可读的单一农业", short: "驯服自然",
      en: "TAMING NATURE",
      lab: "田块试验",
      blurb: "整齐、好算、好收的田，为什么在虫害与旱年里更脆弱？把多样性种回去试试。",
      minutes: 28
    },
    {
      id: "ch09", file: "ch09-mitisi.html", num: "09",
      part: "PART IV · 被删掉的一环", partEn: "THE MISSING LINK",
      title: "薄简化与米提斯：被手册删掉的知识", short: "薄简化与米提斯",
      en: "THIN SIMPLIFICATIONS AND MĒTIS",
      lab: "手册压力测试",
      blurb: "把老师傅的手艺写进手册，哪些写得下，哪些一遇到意外就失灵？",
      minutes: 28
    },
    {
      id: "ch10", file: "ch10-jielun.html", num: "10",
      part: "PART IV · 被删掉的一环", partEn: "THE MISSING LINK",
      title: "结论：把米提斯放回方案", short: "把米提斯放回方案",
      en: "THE CASE FOR MĒTIS",
      lab: "方案清晰性审计",
      blurb: "拿一份真实或虚构的方案，过一遍十二道审计题，看它是在「看见」，还是在「压平」。",
      minutes: 30
    }
  ];

  var STORE = "legibility";
  var KEY_PROGRESS = STORE + "-progress";
  var KEY_THEME = STORE + "-theme";
  var KEY_NOTES = STORE + "-notes";

  function lsGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 等环境静默降级 */ }
  }
  function getProgress() {
    var p = lsGet(KEY_PROGRESS, {});
    return (p && typeof p === "object" && !Array.isArray(p)) ? p : {};
  }
  function setProgress(p) { lsSet(KEY_PROGRESS, p || {}); }
  function getNotes() {
    var n = lsGet(KEY_NOTES, {});
    return (n && typeof n === "object" && !Array.isArray(n)) ? n : {};
  }
  function setNotes(n) { lsSet(KEY_NOTES, n || {}); }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function escapeHTML(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function chapterById(id) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i];
    return null;
  }
  function chapterIndex(id) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return i;
    return -1;
  }
  function chapterByFile(file) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].file === file) return CHAPTERS[i];
    return null;
  }

  /* ---------- 主题：默认日间「测图纸」，可切夜测，兼容总书架 ib-theme ---------- */
  function resolveTheme() {
    var t = lsGet(KEY_THEME, null);
    if (t !== "field" && t !== "night") {
      try {
        var g = localStorage.getItem("ib-theme");
        if (g === "dark") t = "night";
        else if (g === "light") t = "field";
      } catch (e) {}
    }
    if (t !== "field" && t !== "night") {
      t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "field";
    }
    return t;
  }
  function initTheme() {
    var root = document.documentElement;
    root.dataset.theme = resolveTheme();
    $all("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        var night = root.dataset.theme === "night";
        btn.textContent = night ? "日测" : "夜测";
        btn.setAttribute("aria-label", night ? "切换到日间测图纸主题" : "切换到夜间测绘主题");
        btn.setAttribute("title", night ? "切换到日间测图纸主题" : "切换到夜间测绘主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "field" : "night";
        lsSet(KEY_THEME, root.dataset.theme);
        try { localStorage.setItem("ib-theme", root.dataset.theme === "night" ? "dark" : "light"); } catch (e) {}
        paint();
      });
      paint();
    });
  }

  /* ---------- 阅读进度线 ---------- */
  function initScrollLine() {
    if (document.body.dataset.page === "home") return;
    var line = $(".scroll-line");
    if (!line) {
      line = document.createElement("div");
      line.className = "scroll-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    var ticking = false;
    function update() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      line.style.width = (p * 100).toFixed(1) + "%";
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------- 小测 ---------- */
  function initQuizzes() {
    $all(".quiz").forEach(function (q) {
      var answer = q.dataset.answer;
      $all(".opt", q).forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (q.classList.contains("answered")) return;
          q.classList.add("answered");
          var picked = btn.dataset.k;
          $all(".opt", q).forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          var mark = $(".mark", q);
          if (mark) mark.textContent = picked === answer ? "✓ 答对" : "× 看解析";
          var explain = $(".explain", q);
          if (explain) explain.setAttribute("tabindex", "-1");
        });
      });
    });
  }

  /* ---------- 完成标记 ---------- */
  function initMarkDone() {
    var btn = $("[data-markdone]");
    if (!btn) return;
    var id = document.body.dataset.chapter;
    if (!id) return;
    function paint() {
      var p = getProgress();
      var done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本图幅（点击取消）" : "标记本图幅完成";
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    }
    btn.addEventListener("click", function () {
      var p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
      updateProgressSummary();
    });
    paint();
  }

  /* ---------- 外业记录：自动保存 ---------- */
  function initNotes() {
    var fields = $all("[data-note]");
    if (!fields.length) return;
    fields.forEach(function (el) {
      var key = el.dataset.note;
      var input = (el.tagName === "TEXTAREA" || el.tagName === "INPUT") ? el : $("textarea, input", el);
      if (!key || !input) return;
      var status = $("[data-note-status]", el);
      var saved = getNotes()[key];
      if (saved && !input.value) input.value = saved;
      var timer = null;
      function save() {
        var n = getNotes();
        if (input.value.trim()) n[key] = input.value;
        else delete n[key];
        setNotes(n);
        if (status) status.textContent = input.value.trim() ? "✓ 已存入外业记录" : "已清空这条记录";
        updateProgressSummary();
      }
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(save, 450);
        if (status) status.textContent = "正在写入…";
      });
      input.addEventListener("blur", save);
      el.dataset.noteReady = "1";
    });
    $all("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.dataset.noteClear;
        var n = getNotes();
        delete n[key];
        setNotes(n);
        fields.forEach(function (el) {
          if (el.dataset.note !== key) return;
          var input = (el.tagName === "TEXTAREA" || el.tagName === "INPUT") ? el : $("textarea, input", el);
          if (input) input.value = "";
          var status = $("[data-note-status]", el);
          if (status) status.textContent = "已清空这条记录";
        });
        updateProgressSummary();
      });
    });
  }

  /* ---------- 展开揭示 ---------- */
  function initReveals() {
    $all("[data-reveal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = document.getElementById(btn.dataset.reveal);
        if (!target) return;
        var show = !target.classList.contains("show");
        target.classList.toggle("show", show);
        btn.setAttribute("aria-expanded", show ? "true" : "false");
        btn.textContent = show
          ? (btn.dataset.hideText || "收起")
          : (btn.dataset.showText || "展开");
      });
    });
  }

  /* ---------- 标签页 ---------- */
  function initTabs() {
    $all("[data-tabs]").forEach(function (wrap) {
      var tabs = $all("[data-tab]", wrap);
      var panels = $all(".tab-panel", wrap);
      function activate(tab) {
        var target = tab.dataset.tab;
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (p) {
          var on = p.id === target;
          p.classList.toggle("show", on);
          if (on) p.removeAttribute("hidden"); else p.setAttribute("hidden", "");
        });
      }
      tabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () { activate(tab); });
        tab.addEventListener("keydown", function (e) {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          var next = e.key === "ArrowRight" ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
          tabs[next].focus();
          activate(tabs[next]);
        });
      });
    });
  }

  /* ---------- 进度摘要（首页、工具箱、术语馆可用） ---------- */
  function updateProgressSummary() {
    var p = getProgress();
    var done = 0;
    CHAPTERS.forEach(function (c) { if (p[c.id]) done++; });
    var pct = Math.round((done / CHAPTERS.length) * 100);
    $all("[data-progress-pct]").forEach(function (el) { el.textContent = pct + "%"; });
    $all("[data-progress-bar]").forEach(function (el) { el.style.width = pct + "%"; });
    $all("[data-progress-label]").forEach(function (el) { el.textContent = done + " / " + CHAPTERS.length + " 张图幅已勘测"; });
    var notes = getNotes();
    var count = Object.keys(notes).filter(function (k) { return String(notes[k]).trim(); }).length;
    $all("[data-notes-count]").forEach(function (el) {
      el.textContent = count ? "已写下 " + count + " 条外业记录" : "外业记录还是空的";
    });
  }

  /* ---------- 首页目录渲染 ---------- */
  function initToc() {
    var mount = $("[data-toc]");
    if (!mount) return;
    var p = getProgress();
    var part = "";
    CHAPTERS.forEach(function (ch) {
      if (ch.part !== part) {
        part = ch.part;
        var group = document.createElement("div");
        group.className = "toc-group";
        group.innerHTML = '<span>' + escapeHTML(ch.part) + '</span><span class="parts">' + escapeHTML(ch.partEn) + '</span>';
        mount.appendChild(group);
      }
      var done = !!p[ch.id];
      var a = document.createElement("a");
      a.className = "toc-row";
      a.href = "chapters/" + ch.file;
      a.dataset.chapter = ch.id;
      a.innerHTML =
        '<span class="toc-num" aria-hidden="true">' + escapeHTML(ch.num) + '</span>' +
        '<span class="toc-main">' +
          '<span class="toc-title">' + escapeHTML(ch.title) + '</span>' +
          '<span class="toc-en">' + escapeHTML(ch.en) + ' · 约 ' + ch.minutes + ' 分钟</span>' +
          '<span class="toc-lab">现场实验：<b>' + escapeHTML(ch.lab) + '</b>。' + escapeHTML(ch.blurb) + '</span>' +
        '</span>' +
        '<span class="toc-side">' +
          '<span class="toc-status' + (done ? ' done' : '') + '">' + (done ? '已勘测' : '未勘测') + '</span>' +
          '<span class="toc-go">' + (done ? '回看 →' : '进入 →') + '</span>' +
        '</span>';
      // 用 span 作为块级元素，避免在 <a> 中嵌块级标题的语义问题
      mount.appendChild(a);
    });
    updateProgressSummary();
  }

  /* ---------- 章节翻页 ---------- */
  function initPager() {
    var mount = $("[data-pager]");
    if (!mount) return;
    var id = document.body.dataset.chapter;
    var idx = chapterIndex(id);
    if (idx < 0) return;
    var prev = idx > 0 ? CHAPTERS[idx - 1] : null;
    var next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
    var html = "";
    if (prev) {
      html += '<a class="prev" href="' + escapeHTML(prev.file) + '"><span class="dir">← 上一张图幅 · ' + escapeHTML(prev.num) + '</span><span class="t">' + escapeHTML(prev.title) + '</span></a>';
    } else {
      html += '<a class="prev" href="../index.html"><span class="dir">← 回到总图</span><span class="t">清晰性测绘室 · 首页</span></a>';
    }
    if (next) {
      html += '<a class="next" href="' + escapeHTML(next.file) + '"><span class="dir">下一张图幅 · ' + escapeHTML(next.num) + ' →</span><span class="t">' + escapeHTML(next.title) + '</span></a>';
    } else {
      html += '<a class="next" href="../map.html"><span class="dir">勘测完成 →</span><span class="t">回到全书论证图</span></a>';
    }
    mount.innerHTML = html;
  }

  /* ---------- 启动 ---------- */
  function init() {
    initTheme();
    initScrollLine();
    initQuizzes();
    initMarkDone();
    initNotes();
    initReveals();
    initTabs();
    initToc();
    initPager();
    updateProgressSummary();
    // 兼容旧式小测按钮的 aria 状态
    document.documentElement.dataset.js = "on";
  }

  window.SURVEY = {
    CHAPTERS: CHAPTERS,
    STORE: STORE,
    KEY_PROGRESS: KEY_PROGRESS,
    KEY_THEME: KEY_THEME,
    KEY_NOTES: KEY_NOTES,
    lsGet: lsGet,
    lsSet: lsSet,
    getProgress: getProgress,
    setProgress: setProgress,
    getNotes: getNotes,
    setNotes: setNotes,
    chapterById: chapterById,
    chapterIndex: chapterIndex,
    chapterByFile: chapterByFile,
    escapeHTML: escapeHTML,
    updateProgressSummary: updateProgressSummary
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
