/* ==========================================================================
   《百万富翁快车道》· 快车道试验场 · 公共脚本
   课程总表 / 主题 / 阅读进度线 / 小测 / 路试记录 /
   目录渲染 / 翻页 / 标签页 / 展开揭示 / 路试档案导出
   ========================================================================== */
(function () {
  "use strict";

  var CHAPTERS = [
    {
      id: "ch01", file: "ch01-sandaolu.html", num: "01",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "三条路线图：人行道、慢车道与快车道", short: "三条路线图",
      en: "THREE ROADMAPS",
      lab: "三岔路口",
      blurb: "同一个收入，三种去向：当下花掉、存起来等复利，或者造一台能脱离出勤的机器。先看你实际站在哪条路上。",
      minutes: 28
    },
    {
      id: "ch02", file: "ch02-caifu.html", num: "02",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "财富方程：净利润与资产估值", short: "财富方程",
      en: "THE WEALTH EQUATION",
      lab: "资产双引擎",
      blurb: "同一笔利润会进两次：一次是今年的现金流，一次是别人愿意为未来利润付的价。",
      minutes: 30
    },
    {
      id: "ch03", file: "ch03-manchedao.html", num: "03",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "慢车道算术：四十年与三个变量", short: "慢车道算术",
      en: "THE SLOWLANE MATH",
      lab: "四十年模拟器",
      blurb: "工资、回报、时间。慢车道不是骗局，但它把自由押在三个你控制不了多少的变量上。",
      minutes: 32
    },
    {
      id: "ch04", file: "ch04-shijian.html", num: "04",
      part: "PART II · 心智与杠杆", partEn: "MIND AND LEVERAGE",
      title: "事件与过程：把概率放回自己手里", short: "事件与过程",
      en: "EVENT OR PROCESS",
      lab: "概率发射台",
      blurb: "暴富是一个事件，财富是一个过程。多试几次、控制单次成本、把影响放大，才有资格谈概率。",
      minutes: 30
    },
    {
      id: "ch05", file: "ch05-gangling.html", num: "05",
      part: "PART II · 心智与杠杆", partEn: "MIND AND LEVERAGE",
      title: "时间杠杆：把一份时间卖很多次", short: "时间杠杆",
      en: "TIME LEVERAGE",
      lab: "时间杠杆台",
      blurb: "时薪有一个物理上限：你只有那么多小时。换一种交付方式，收入才可能不再跟着出勤走。",
      minutes: 28
    },
    {
      id: "ch06", file: "ch06-xuqiu.html", num: "06",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "需求证据：先找到付钱的人", short: "需求证据",
      en: "PAID EVIDENCE",
      lab: "付费证据台",
      blurb: "朋友说「不错」不值钱。有人愿意留下联系方式、付定金、续费，才是市场在说话。",
      minutes: 28
    },
    {
      id: "ch07", file: "ch07-kongzhi.html", num: "07",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "控制与门槛：规则与城墙", short: "控制与门槛",
      en: "CONTROL AND ENTRY",
      lab: "控制权压力测试",
      blurb: "谁拥有规则，谁就能改你的生意；别人复制你要多久，决定你的利润能留多久。",
      minutes: 30
    },
    {
      id: "ch08", file: "ch08-cents.html", num: "08",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "CENTS 体检：最弱的一环", short: "CENTS 体检",
      en: "THE CENTS SCREEN",
      lab: "五维体检台",
      blurb: "控制、门槛、需求、时间、规模：五项的平均分很好看，最弱的那项却会决定你能不能上路。",
      minutes: 30
    },
    {
      id: "ch09", file: "ch09-yaoqianshu.html", num: "09",
      part: "PART IV · 载体与行动", partEn: "VEHICLE AND EXECUTION",
      title: "五棵摇钱树：选一台能积累的机器", short: "五棵摇钱树",
      en: "FIVE MONEY TREES",
      lab: "摇钱树选型台",
      blurb: "租赁、软件、内容、分销、人力，五种系统各有启动成本、现金节奏与维护代价。",
      minutes: 32
    },
    {
      id: "ch10", file: "ch10-xingdong.html", num: "10",
      part: "PART IV · 载体与行动", partEn: "VEHICLE AND EXECUTION",
      title: "决策与启动：下注、止损与边界", short: "决策与启动",
      en: "DECISION AND START",
      lab: "决策下注台",
      blurb: "用 WADM 排优先级，用 WCCA 看最坏后果，再把 90 天写成可验证、可停止的动作。也把这本书的边界写进去。",
      minutes: 34
    }
  ];

  var STORE = "fastlane-v2";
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

  /* ---------- 主题：默认日间路试纸，可切夜间沥青，兼容总书架 ib-theme ---------- */
  function resolveTheme() {
    var t = lsGet(KEY_THEME, null);
    if (t !== "road" && t !== "night") {
      try {
        var g = localStorage.getItem("ib-theme");
        if (g === "dark") t = "night";
        else if (g === "light") t = "road";
      } catch (e) {}
    }
    if (t !== "road" && t !== "night") {
      t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "road";
    }
    return t;
  }
  function initTheme() {
    var root = document.documentElement;
    root.dataset.theme = resolveTheme();
    $all("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        var night = root.dataset.theme === "night";
        btn.textContent = night ? "日间" : "夜间";
        btn.setAttribute("aria-label", night ? "切换到日间路试纸主题" : "切换到夜间沥青主题");
        btn.setAttribute("title", night ? "切换到日间路试纸主题" : "切换到夜间沥青主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "road" : "night";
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
      btn.textContent = done ? "✓ 已完成本课（点击取消）" : "标记本课完成";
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

  /* ---------- 路试记录：自动保存 ---------- */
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
        if (status) status.textContent = input.value.trim() ? "✓ 已存入路试记录" : "已清空这条记录";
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
    $all("[data-progress-label]").forEach(function (el) { el.textContent = done + " / " + CHAPTERS.length + " 课已测"; });
    var notes = getNotes();
    var count = Object.keys(notes).filter(function (k) { return String(notes[k]).trim(); }).length;
    $all("[data-notes-count]").forEach(function (el) {
      el.textContent = count ? "路试记录里已有 " + count + " 条记录" : "路试记录还是空的";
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
          '<span class="toc-lab">测试台：<b>' + escapeHTML(ch.lab) + '</b>。' + escapeHTML(ch.blurb) + '</span>' +
        '</span>' +
        '<span class="toc-side">' +
          '<span class="toc-status' + (done ? ' done' : '') + '">' + (done ? '已测' : '未测') + '</span>' +
          '<span class="toc-go">' + (done ? '回看 →' : '进入 →') + '</span>' +
        '</span>';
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
      html += '<a class="prev" href="' + escapeHTML(prev.file) + '"><span class="dir">← 上一课 · ' + escapeHTML(prev.num) + '</span><span class="t">' + escapeHTML(prev.title) + '</span></a>';
    } else {
      html += '<a class="prev" href="../index.html"><span class="dir">← 回到总控台</span><span class="t">快车道试验场 · 首页</span></a>';
    }
    if (next) {
      html += '<a class="next" href="' + escapeHTML(next.file) + '"><span class="dir">下一课 · ' + escapeHTML(next.num) + ' →</span><span class="t">' + escapeHTML(next.title) + '</span></a>';
    } else {
      html += '<a class="next" href="../map.html"><span class="dir">十课测完 →</span><span class="t">回到全书线路图</span></a>';
    }
    mount.innerHTML = html;
  }

  /* ---------- 路试档案与导出（术语馆） ---------- */
  function initArchive() {
    var mount = $("[data-archive]");
    if (!mount) return;
    var status = $("[data-archive-status]");
    function chapterTitle(id) {
      for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i].num + " · " + CHAPTERS[i].short;
      return id;
    }
    function entries() {
      var notes = getNotes();
      var out = [];
      Object.keys(notes).forEach(function (k) {
        var v = notes[k];
        if (!v || typeof v !== "string") return;
        var m = /^(ch\d{2})/.exec(k);
        out.push({ key: k, chapter: m ? m[1] : "zz", chapterTitle: m ? chapterTitle(m[1]) : "工具与全景记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : (a.chapter > b.chapter ? 1 : 0); });
      return out;
    }
    function render() {
      var list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small muted">路试记录还是空的。去各课写下路线判断、证据、体检与启动卡，它们会在这里汇总成一份可导出的 Markdown 记录。</p>';
      } else {
        var html = "";
        var last = "";
        list.forEach(function (e) {
          if (e.chapterTitle !== last) { last = e.chapterTitle; html += '<h4 class="arc-h">' + escapeHTML(last) + "</h4>"; }
          html += '<div class="arc-item"><p class="arc-key">' + escapeHTML(e.key) + '</p><p class="arc-text">' + escapeHTML(e.text).replace(/\n/g, "<br>") + "</p></div>";
        });
        mount.innerHTML = html;
      }
      if (status) status.textContent = list.length ? "已归档 " + list.length + " 条记录" : "暂无归档";
      $all("[data-archive-count]").forEach(function (el) { el.textContent = String(list.length); });
    }
    function markdown() {
      var list = entries();
      var md = "# 《百万富翁快车道》路试记录\n\n> 由《百万富翁快车道》· 快车道试验场导出。记录的是你自己的判断与练习，不是标准答案，也不构成投资建议。\n\n";
      var last = "";
      list.forEach(function (e) {
        if (e.chapterTitle !== last) { last = e.chapterTitle; md += "## " + last + "\n\n"; }
        md += "- **" + e.key + "**\n\n" + e.text + "\n\n";
      });
      return md;
    }
    function copyText(text) {
      function fallback(t) {
        var ta = document.createElement("textarea");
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
        }, function () { fallback(text); });
      } else fallback(text);
    }
    var copyBtn = $("[data-archive-copy]");
    var dlBtn = $("[data-archive-download]");
    var clearBtn = $("[data-archive-clear]");
    if (copyBtn) copyBtn.addEventListener("click", function () { copyText(markdown()); });
    if (dlBtn) dlBtn.addEventListener("click", function () {
      var blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "百万富翁快车道-路试记录.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部路试记录？此操作不可撤销。")) return;
      setNotes({});
      render();
      updateProgressSummary();
    });
    render();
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
    initArchive();
    updateProgressSummary();
    document.documentElement.dataset.js = "on";
  }

  window.FASTLANE = {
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
    saveNote: function (key, value) {
      var n = getNotes();
      if (value && String(value).trim()) n[key] = String(value).trim();
      else delete n[key];
      setNotes(n);
      updateProgressSummary();
    },
    chapterById: chapterById,
    chapterIndex: chapterIndex,
    chapterByFile: chapterByFile,
    escapeHTML: escapeHTML,
    updateProgressSummary: updateProgressSummary
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
