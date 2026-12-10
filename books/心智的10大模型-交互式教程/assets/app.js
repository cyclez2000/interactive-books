/* ============================================================
   《心智的10大模型》· 心智模型实验室 — 共享脚本
   模型总表 / 主题 / 进度 / 实验记录 / 小测 / 标签页 / 揭示 / 归档 / 工具函数
   ============================================================ */
(function () {
  "use strict";

  var CHAPTERS = [
    { id: "ch01", file: "ch01-spike.html", num: "01", part: "PART I · 单神经元与脉冲计算", title: "火树银花：神经元如何发放脉冲", en: "LIF & HODGKIN-HUXLEY", tool: "电生理示波台", blurb: "从离子通道到漏电电容：为什么神经元只有「放」与「不放」。" },
    { id: "ch02", file: "ch02-logic.html", num: "02", part: "PART I · 单神经元与脉冲计算", title: "粉色逻辑机：麦卡洛克-皮茨与感知机", en: "MCCULLOCH-PITTS & PERCEPTRON", tool: "感知机决策线台", blurb: "一条直线能切出逻辑门，却切不开最简单的异或（XOR）。" },
    { id: "ch03", file: "ch03-memory.html", num: "03", part: "PART II · 记忆、平衡与层级视觉", title: "相处与记忆：赫布学习、霍普菲尔德与环形网络", en: "HOPFIELD & RING ATTRACTOR", tool: "霍普菲尔德联想恢复台", blurb: "共同激发的神经元连在一起，把片段拉回完整记忆的能量谷。" },
    { id: "ch04", file: "ch04-balance.html", num: "04", part: "PART II · 记忆、平衡与层级视觉", title: "神经元制衡战：E/I 平衡与神经振荡", en: "BALANCED NETWORKS & OSCILLATIONS", tool: "E/I 天平与振荡台", blurb: "兴奋踩油门，抑制踩刹车：大脑在稳态、节律与失控边缘走钢丝。" },
    { id: "ch05", file: "ch05-vision.html", num: "05", part: "PART II · 记忆、平衡与层级视觉", title: "层层堆叠的视野：新认知机与卷积神经网络", en: "NEOCOGNITRON & CNN", tool: "视觉卷积滤波台", blurb: "从边缘线条到物体轮廓，层级感受野如何造就稳健视觉。" },
    { id: "ch06", file: "ch06-coding.html", num: "06", part: "PART III · 编码、流形与连接组", title: "降本增效的信号：神经编码与信息论", en: "NEURAL CODING & INFORMATION THEORY", tool: "神经信道与高效编码台", blurb: "用有限的脉冲带宽传递最多信息：调谐曲线如何匹配环境统计。" },
    { id: "ch07", file: "ch07-dynamics.html", num: "07", part: "PART III · 编码、流形与连接组", title: "在乱糟糟中合并同类项：动力学与低维流形", en: "DYNAMICS & DIMENSIONALITY REDUCTION", tool: "神经群体降维台", blurb: "上亿神经元看似杂乱，合奏时却沿着低维几何轨道平稳旋转。" },
    { id: "ch08", file: "ch08-connectome.html", num: "08", part: "PART III · 编码、流形与连接组", title: "简单线条的秘密：图论与网络神经科学", en: "GRAPH THEORY & CONNECTOME", tool: "小世界重构实验台", blurb: "既要局部扎堆又要全局速通：大脑如何在布线成本下折中出小世界。" },
    { id: "ch09", file: "ch09-bayes.html", num: "09", part: "PART IV · 推断、奖励与决策", title: "所知所见定策略：概率论与贝叶斯大脑", en: "BAYESIAN BRAIN", tool: "贝叶斯感知融合台", blurb: "感知不是照相机，而是用先验经验对嘈杂感官证据做加权推断。" },
    { id: "ch10", file: "ch10-rl.html", num: "10", part: "PART IV · 推断、奖励与决策", title: "用当下的惊喜修正预期：时间差分与强化学习", en: "TEMPORAL DIFFERENCE & RL", tool: "多巴胺 TD 误差实验台", blurb: "多巴胺编码的不是奖励本身，而是「比预期好多少」的预测误差。" }
  ];

  var STORE = "mm";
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
        btn.textContent = night ? "☀ 日间" : "☾ 夜读";
        btn.setAttribute("aria-label", night ? "切换到日间实验纸主题" : "切换到夜间示波器主题");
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
      btn.textContent = done ? "✓ 已完成本模型实验（点击取消）" : "标记本模型实验完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 实验笔记：自动保存 ---------- */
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
            status.textContent = el.value.trim() ? "✓ 已存入实验日志" : "已清空该条记录";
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
          ? (btn.dataset.hideText || "收起解析")
          : (btn.dataset.showText || "展开解析");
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
        '<span class="st">' + (done ? "✓ 已读" : "待读") + '</span>';
      mount.appendChild(a);
    });

    var n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    var bar = document.querySelector("[data-progress-bar]");
    var label = document.querySelector("[data-progress-label]");
    var pct = document.querySelector("[data-progress-pct]");
    var r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 个模型已完成";
    if (pct) pct.textContent = r + "%";

    var pc = document.querySelector("[data-notes-count]");
    if (pc) {
      var notes = getNotes();
      var count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
      pc.textContent = count ? "实验日志里已有 " + count + " 条" : "实验日志还是空的";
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

  window.MIND = {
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

  /* ---------- 词典 · 实验日志归档 ---------- */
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
        mount.innerHTML = '<p class="small">实验日志还是空的。带着问题去各章动手：写下你对脉冲阈值、线性边界、平衡振荡、贝叶斯先验与 TD 误差的判断，它们会在这里汇总成可导出的实验记录。</p>';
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
      var md = "# 《心智的10大模型》实验日志\n\n> 由心智模型实验室导出。记录的是读者的推演判断与练习笔记，页面里的模拟数值均为教学示意模型。\n\n";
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
      a.download = "心智的10大模型-实验日志.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部实验日志？此操作不可撤销。")) return;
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
