/* ============================================================
   《漫步华尔街》· 漫步者手册 — 公共脚本
   站点总表 / 主题 / 进度 / 路书 / 小测 / 标签页 / 揭示 / 归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  var CHAPTERS = [
    { id: "ch01", file: "ch01-random.html", num: "01", part: "PART I · 价格与故事", title: "随机漫步：明天的价格，今天知道吗", en: "THE RANDOM WALK", tool: "漫步发生器", blurb: "如果短期涨跌近似随机，为什么我们总能看见趋势、听见消息、找到理由？" },
    { id: "ch02", file: "ch02-bubble.html", num: "02", part: "PART I · 价格与故事", title: "空中楼阁：故事如何长成价格", en: "CASTLES IN THE AIR", tool: "泡沫压力舱", blurb: "郁金香、南海、互联网、房地产：泡沫换了四次面孔，骨架几乎是同一副。" },
    { id: "ch03", file: "ch03-chart.html", num: "03", part: "PART II · 预测与证据", title: "技术分析：图表会说话吗", en: "THE CHART SPEAKS", tool: "均线回测台", blurb: "同一套均线规则，在一条序列上像圣杯，在另一条上像 noise。先别急着相信图。" },
    { id: "ch04", file: "ch04-value.html", num: "04", part: "PART II · 预测与证据", title: "基本面：算得出来的与算不出来的", en: "FIRM FOUNDATIONS", tool: "估值敏感度台", blurb: "一个估值模型可以非常精确，同时完全错误。问题不在算术，在假设。" },
    { id: "ch05", file: "ch05-efficient.html", num: "05", part: "PART II · 预测与证据", title: "有效市场：价格已经知道了吗", en: "EFFICIENT MARKETS", tool: "消息扩散台", blurb: "消息从一个人传到整个市场，价格在哪一天动？谁拿走了那段超额收益？" },
    { id: "ch06", file: "ch06-behavior.html", num: "06", part: "PART II · 预测与证据", title: "行为金融：你才是最大的对手", en: "BEHAVIORAL FINANCE", tool: "决策体检", blurb: "知道偏差存在，不等于能躲开偏差。先做六道题，看看你的默认设置。" },
    { id: "ch07", file: "ch07-diversify.html", num: "07", part: "PART III · 组合与成本", title: "分散：唯一的免费午餐", en: "THE ONLY FREE LUNCH", tool: "组合搅拌机", blurb: "把相关性不同的资产放在一起，风险可以下降，而不必牺牲全部收益。" },
    { id: "ch08", file: "ch08-cost.html", num: "08", part: "PART III · 组合与成本", title: "成本：唯一确定的敌人", en: "THE CERTAIN ENEMY", tool: "成本复利台", blurb: "费率差 1%，四十年后差多少？这是整本书里最容易算清、也最容易被忽略的一件事。" },
    { id: "ch09", file: "ch09-lifecycle.html", num: "09", part: "PART IV · 一生", title: "生命周期：把随机走成一条路", en: "THE LIFE-CYCLE GUIDE", tool: "人生滑轨", blurb: "年龄、储蓄、风险承受力：把前八站合成一张可以执行的配置表。" }
  ];

  var STORE = "rw";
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

  var getProgress = function () { return lsGet(KEY_PROGRESS, {}); };
  var setProgress = function (p) { lsSet(KEY_PROGRESS, p); };
  var getNotes = function () { return lsGet(KEY_NOTES, {}); };
  var setNotes = function (n) { lsSet(KEY_NOTES, n); };

  /* ---------- 主题 ---------- */
  function initTheme() {
    var root = document.documentElement;
    var t = lsGet(KEY_THEME, null);
    if (t !== "paper" && t !== "night") t = "paper";
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        var night = root.dataset.theme === "night";
        btn.textContent = night ? "☀ 日间" : "☾ 夜航";
        btn.setAttribute("aria-label", night ? "切换到日间街图主题" : "切换到夜航主题");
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
    var line = document.querySelector(".scroll-line");
    if (!line) {
      line = document.createElement("div");
      line.className = "scroll-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    function update() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
      line.style.width = (p * 100).toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- 小测 ---------- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (q) {
      var answer = q.dataset.answer;
      var mark = q.querySelector(".mark");
      if (mark) mark.setAttribute("aria-live", "polite");
      var explain = q.querySelector(".explain");
      if (explain) explain.setAttribute("tabindex", "-1");
      q.querySelectorAll(".opt").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (q.classList.contains("answered")) return;
          q.classList.add("answered");
          var picked = btn.dataset.k;
          q.querySelectorAll(".opt").forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 看看解析";
          if (explain) explain.focus();
        });
      });
    });
  }

  /* ---------- 完成标记 ---------- */
  function initMarkDone() {
    var btn = document.querySelector("[data-markdone]");
    if (!btn) return;
    var id = document.body.dataset.chapter;
    if (!id) return;
    var p = getProgress();
    function paint() {
      var done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 本段已走完（点击取消）" : "标记本段已走完";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 路书：自动保存 ---------- */
  function initNotes() {
    var fields = document.querySelectorAll("[data-note]");
    if (!fields.length) return;
    var status = document.querySelector("[data-note-status]");
    if (status) status.setAttribute("aria-live", "polite");
    var timer = null;

    fields.forEach(function (el) {
      var key = el.dataset.note;
      var saved = getNotes()[key];
      if (saved && !el.value) el.value = saved;
      el.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          var n = getNotes();
          if (el.value.trim()) n[key] = el.value;
          else delete n[key];
          setNotes(n);
          if (status) {
            status.textContent = el.value.trim() ? "✓ 已存入路书" : "已清空该条记录";
            status.classList.add("good-text");
            setTimeout(function () { status.classList.remove("good-text"); }, 1600);
          }
        }, 450);
      });
    });

    document.querySelectorAll("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.dataset.noteClear;
        var n = getNotes();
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
      var tabs = wrap.querySelectorAll(".tab");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var target = tab.dataset.tab;
          tabs.forEach(function (t) {
            var on = t === tab;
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
        var target = document.getElementById(btn.dataset.reveal);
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
    var mount = document.querySelector("[data-toc]");
    if (!mount) return;
    var p = getProgress();
    var lastPart = "";
    CHAPTERS.forEach(function (ch) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        var h = document.createElement("div");
        h.className = "toc-part";
        h.textContent = ch.part;
        mount.appendChild(h);
      }
      var done = !!p[ch.id];
      var a = document.createElement("a");
      a.className = "trow" + (done ? " done" : "");
      a.href = "chapters/" + ch.file;
      a.innerHTML =
        '<span class="no">' + ch.num + '</span>' +
        '<div><h3>' + ch.title + '</h3>' +
        '<p class="d"><span class="demo">▸ ' + ch.tool + '</span> · ' + ch.blurb + '</p></div>' +
        '<span class="st">' + (done ? "✓ 已走" : "待走") + '</span>';
      mount.appendChild(a);
    });

    var n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    var bar = document.querySelector("[data-progress-bar]");
    var label = document.querySelector("[data-progress-label]");
    var pct = document.querySelector("[data-progress-pct]");
    var r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 段已走完";
    if (pct) pct.textContent = r + "%";

    var pc = document.querySelector("[data-notes-count]");
    if (pc) {
      var notes = getNotes();
      var count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
      pc.textContent = count ? "路书里已有 " + count + " 条记录" : "路书还是空的";
    }
  }

  /* ---------- 工具 ---------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(v, d) { return Number(v).toFixed(d === undefined ? 2 : d); }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a) {
    var m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / Math.max(1, a.length - 1));
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng, mu, sigma) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  window.RW = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getNotes: getNotes,
    saveNote: function (key, value) {
      var n = getNotes();
      if (value && String(value).trim()) n[key] = String(value).trim();
      else delete n[key];
      setNotes(n);
    },
    clearAllNotes: function () { setNotes({}); },
    chapterById: function (id) {
      for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i];
      return null;
    },
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    fmt: fmt,
    mean: mean,
    sd: sd,
    mulberry32: mulberry32,
    gaussian: gaussian,
    reduced: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  };

  /* ---------- 索引 · 路书归档 ---------- */
  function initArchive() {
    var mount = document.querySelector("[data-archive]");
    if (!mount) return;
    var status = document.querySelector("[data-archive-status]");

    function chapterTitle(id) {
      for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i].num + " · " + CHAPTERS[i].title;
      return id;
    }
    function entries() {
      var notes = getNotes();
      var out = [];
      Object.keys(notes).forEach(function (k) {
        var v = notes[k];
        if (!v || typeof v !== "string") return;
        var m = /^(ch\d{2})/.exec(k);
        out.push({ key: k, chapter: m ? m[1] : "", chapterTitle: m ? chapterTitle(m[1]) : "其他记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : 1; });
      return out;
    }
    function render() {
      var list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small">路书还是空的。带着问题去每一站动手：写下你对价格、故事、证据、成本与配置的判断，它们会在这里汇总成一份可以导出的路书。</p>';
      } else {
        var html = "";
        var last = "";
        list.forEach(function (e) {
          if (e.chapterTitle !== last) { last = e.chapterTitle; html += '<h4 class="arc-h">' + last + "</h4>"; }
          html += '<div class="arc-item"><p class="arc-key">' + e.key + '</p><p class="arc-text">' + e.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>") + "</p></div>";
        });
        mount.innerHTML = html;
      }
      var count = list.length;
      if (status) status.textContent = count ? "已归档 " + count + " 条记录" : "暂无归档";
      document.querySelectorAll("[data-archive-count]").forEach(function (el) { el.textContent = count; });
    }
    function markdown() {
      var list = entries();
      var md = "# 《漫步华尔街》路书\n\n> 由《漫步华尔街》漫步者手册导出。记录的是读者的判断与练习，不是标准答案；原书观点以「大意 / 教学概括」转述，具体版本信息见首页免责声明。\n\n";
      var last = "";
      list.forEach(function (e) {
        if (e.chapterTitle !== last) { last = e.chapterTitle; md += "## " + last + "\n\n"; }
        md += "- **" + e.key + "**\n\n" + e.text + "\n\n";
      });
      return md;
    }
    var copyBtn = document.querySelector("[data-archive-copy]");
    var dlBtn = document.querySelector("[data-archive-download]");
    var clearBtn = document.querySelector("[data-archive-clear]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var text = markdown();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { if (status) status.textContent = "✓ 已复制到剪贴板"; }, function () { fallbackCopy(text); });
      } else { fallbackCopy(text); }
      function fallbackCopy(t) {
        var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); if (status) status.textContent = "✓ 已复制到剪贴板（兼容模式）"; } catch (e) { if (status) status.textContent = "复制失败，请手动选择文本"; }
        document.body.removeChild(ta);
      }
    });
    if (dlBtn) dlBtn.addEventListener("click", function () {
      var blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "漫步华尔街-路书.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部路书记录？此操作不可撤销。")) return;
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
