/* ============================================================
   《非暴力沟通》· 对话练习室 — 共享脚本
   提供：课程表 / 主题 / 进度 / 观察记 / 小测 / 标签页 / 展开 / 归档
   页面私有交互写在各自页面底部，不修改本文件。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 常量 ---------- */
  var THEME_KEY = "nvc-theme";
  var PROGRESS_KEY = "nvc-progress";
  var NOTES_KEY = "nvc-notes";

  var CHAPTERS = [
    {
      id: "ch01", no: "01", file: "chapters/ch01-guancha.html",
      title: "观察：先说能拍到的", short: "观察", en: "OBSERVATION",
      station: "事实摄像机", desc: "把「摄像机拍得到的」和「我下的结论」分开。"
    },
    {
      id: "ch02", no: "02", file: "chapters/ch02-ganshou.html",
      title: "感受：说出身体里的事", short: "感受", en: "FEELING",
      station: "感受校准台", desc: "把「我觉得被忽视」翻译成真正的感受词。"
    },
    {
      id: "ch03", no: "03", file: "chapters/ch03-xuyao.html",
      title: "需要：感受的根", short: "需要", en: "NEEDS",
      station: "批评翻译机", desc: "每一种指责背后，都有一条没被说出的需要。"
    },
    {
      id: "ch04", no: "04", file: "chapters/ch04-qingqiu.html",
      title: "请求：让对方知道怎么做", short: "请求", en: "REQUEST",
      station: "请求检验所", desc: "让请求具体、可执行，也允许对方说不。"
    },
    {
      id: "ch05", no: "05", file: "chapters/ch05-yihua.html",
      title: "异化：爱是怎么被说没的", short: "异化", en: "ALIENATION",
      station: "面具诊断台", desc: "认出四种让连接失灵的说话习惯。"
    },
    {
      id: "ch06", no: "06", file: "chapters/ch06-qingting.html",
      title: "倾听：把建议咽回去", short: "倾听", en: "EMPATHY",
      station: "倾听回应台", desc: "先听懂对方在要什么，再决定回什么。"
    },
    {
      id: "ch07", no: "07", file: "chapters/ch07-ziji.html",
      title: "自我：愤怒是一张地图", short: "自我", en: "SELF",
      station: "愤怒拆弹台", desc: "愤怒不是敌人，它指着一条没被满足的需要。"
    },
    {
      id: "ch08", no: "08", file: "chapters/ch08-ganji.html",
      title: "感激：把谢谢说得具体", short: "感激", en: "APPRECIATION",
      station: "感激撰写台", desc: "庆祝生命，而不是评价对方。"
    }
  ];

  /* ---------- 存储 ---------- */
  function readJSON(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getProgress() {
    var p = readJSON(PROGRESS_KEY, {});
    return (p && typeof p === "object") ? p : {};
  }
  function isDone(id) {
    var p = getProgress();
    return !!(p[id] && p[id].done);
  }
  function setDone(id, done) {
    var p = getProgress();
    if (done) {
      p[id] = { done: true, at: new Date().toISOString() };
    } else {
      delete p[id];
    }
    writeJSON(PROGRESS_KEY, p);
    return done;
  }
  function getNotes() {
    var n = readJSON(NOTES_KEY, {});
    return (n && typeof n === "object") ? n : {};
  }
  function saveNote(key, value) {
    var n = getNotes();
    if (value && String(value).trim()) {
      n[key] = String(value);
    } else {
      delete n[key];
    }
    writeJSON(NOTES_KEY, n);
  }
  function clearAllNotes() {
    writeJSON(NOTES_KEY, {});
  }
  function clearAllProgress() {
    writeJSON(PROGRESS_KEY, {});
  }

  /* ---------- 数学 / 随机 ---------- */
  function mulberry32(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var r = typeof rng === "function" ? rng : Math.random;
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }
  function pick(arr, rng) {
    if (!arr || !arr.length) return undefined;
    var r = typeof rng === "function" ? rng : Math.random;
    return arr[Math.floor(r() * arr.length)];
  }
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }
  function fmt(v, digits) {
    var d = digits == null ? 1 : digits;
    if (typeof v !== "number" || !isFinite(v)) return "—";
    return v.toFixed(d);
  }
  function mean(arr) {
    if (!arr.length) return 0;
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }
  function sd(arr) {
    if (arr.length < 2) return 0;
    var m = mean(arr);
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += (arr[i] - m) * (arr[i] - m);
    return Math.sqrt(s / (arr.length - 1));
  }

  var reduced = false;
  try {
    reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) { reduced = false; }

  /* ---------- 小工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function formatDate(d) {
    var dt = d || new Date();
    function pad(n) { return n < 10 ? "0" + n : String(n); }
    return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" + pad(dt.getDate()) +
      " " + pad(dt.getHours()) + ":" + pad(dt.getMinutes());
  }
  function toast(message) {
    var box = document.getElementById("nvc-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "nvc-toast";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      box.style.cssText = [
        "position:fixed", "left:50%", "bottom:28px", "transform:translateX(-50%)",
        "z-index:999", "max-width:min(86vw,520px)", "padding:10px 18px",
        "border-radius:999px", "background:var(--panel)", "color:var(--panel-ink)",
        "font-size:13px", "line-height:1.6", "box-shadow:var(--shadow)",
        "opacity:0", "pointer-events:none", "transition:opacity .2s ease"
      ].join(";");
      document.body.appendChild(box);
    }
    box.textContent = message;
    box.style.opacity = "1";
    window.clearTimeout(box._timer);
    box._timer = window.setTimeout(function () {
      box.style.opacity = "0";
    }, 2400);
  }
  function copyText(text) {
    var p;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        p = navigator.clipboard.writeText(text);
      } else {
        p = Promise.reject(new Error("no clipboard"));
      }
    } catch (e) {
      p = Promise.reject(e);
    }
    return p.then(function () {
      toast("已复制到剪贴板");
      return true;
    }).catch(function () {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? "已复制到剪贴板" : "复制失败，请手动选择文本");
      return ok;
    });
  }
  function download(filename, text) {
    try {
      var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      toast("已生成下载：" + filename);
      return true;
    } catch (e) {
      toast("下载失败，可改用复制");
      return false;
    }
  }

  /* ---------- 主题 ---------- */
  function currentTheme() {
    var t = readJSON(THEME_KEY, "paper");
    return t === "night" ? "night" : "paper";
  }
  function applyTheme(theme, persist) {
    var t = theme === "night" ? "night" : "paper";
    document.documentElement.setAttribute("data-theme", t);
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      b.textContent = t === "night" ? "☀ 纸面" : "☾ 夜读";
      b.setAttribute("aria-label", t === "night" ? "切换到纸面主题" : "切换到夜读主题");
    }
    if (persist !== false) writeJSON(THEME_KEY, t);
    return t;
  }
  applyTheme(currentTheme(), false);

  function bindTheme() {
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function () {
        applyTheme(document.documentElement.getAttribute("data-theme") === "night" ? "paper" : "night", true);
      });
    }
  }

  /* ---------- 进度 ---------- */
  function bindMarkDone() {
    var chapter = document.body ? document.body.getAttribute("data-chapter") : null;
    var buttons = document.querySelectorAll("[data-markdone]");
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        var id = chapter;
        if (!id) return;
        var meta = chapterById(id);
        function render() {
          var done = isDone(id);
          btn.classList.toggle("done", done);
          btn.setAttribute("aria-pressed", done ? "true" : "false");
          btn.textContent = done ? "✓ 已完成 · 点击取消" : "标记本课完成";
        }
        btn.addEventListener("click", function () {
          var next = !isDone(id);
          setDone(id, next);
          render();
          toast(next ? "已记下：第 " + (meta ? meta.no : "") + " 课完成" : "已取消完成标记");
          refreshProgressMarks();
        });
        render();
      })(buttons[i]);
    }
  }
  function refreshProgressMarks() {
    var cards = document.querySelectorAll("[data-lesson]");
    var done = 0;
    for (var i = 0; i < cards.length; i++) {
      var id = cards[i].getAttribute("data-lesson");
      var ok = isDone(id);
      cards[i].classList.toggle("done", ok);
      if (ok) done++;
    }
    var total = CHAPTERS.length;
    var pct = total ? Math.round((done / total) * 100) : 0;
    var fill = document.querySelector("[data-progress-fill]");
    if (fill) fill.style.width = pct + "%";
    var text = document.querySelector("[data-progress-text]");
    if (text) {
      text.textContent = done === 0
        ? "还没开始：八课都在这儿，随时可以回来。"
        : (done >= total ? "八课全部完成。接下来是把它用进一次真实对话。" : "已完成 " + done + " / " + total + " 课。");
    }
    var count = document.querySelector("[data-progress-count]");
    if (count) count.textContent = String(done);
  }

  /* ---------- 观察记 ---------- */
  function bindNotes() {
    var areas = document.querySelectorAll("[data-note]");
    for (var i = 0; i < areas.length; i++) {
      (function (area) {
        var key = area.getAttribute("data-note");
        if (!key) return;
        var saved = getNotes()[key];
        if (typeof saved === "string") area.value = saved;
        var status = document.querySelector("[data-note-status]");
        var timer = null;
        function setStatus(txt) {
          if (status) status.textContent = txt;
        }
        setStatus(saved ? "已载入上次的记录" : "自动保存在本机");
        area.addEventListener("input", function () {
          setStatus("正在保存…");
          window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            saveNote(key, area.value);
            setStatus("已保存 · 本机");
          }, 450);
        });
        area.addEventListener("blur", function () {
          window.clearTimeout(timer);
          saveNote(key, area.value);
          setStatus("已保存 · 本机");
        });
      })(areas[i]);
    }
  }

  /* ---------- 小测 ---------- */
  function bindQuiz() {
    var quizzes = document.querySelectorAll(".quiz");
    for (var i = 0; i < quizzes.length; i++) {
      (function (quiz) {
        var answer = quiz.getAttribute("data-answer");
        if (!answer) return;
        var opts = quiz.querySelectorAll(".opt");
        function onClick(ev) {
          var opt = ev.currentTarget;
          if (quiz.classList.contains("done")) return;
          var chosen = opt.getAttribute("data-k");
          for (var j = 0; j < opts.length; j++) {
            var o = opts[j];
            if (o.getAttribute("data-k") === answer) o.classList.add("right");
          }
          if (chosen !== answer) opt.classList.add("wrong");
          quiz.classList.add("done");
          var explain = quiz.querySelector(".explain");
          if (explain) explain.setAttribute("role", "note");
        }
        for (var j = 0; j < opts.length; j++) {
          opts[j].addEventListener("click", onClick);
        }
      })(quizzes[i]);
    }
  }

  /* ---------- 标签页 ---------- */
  function bindTabs() {
    var containers = document.querySelectorAll("[data-tabs]");
    for (var i = 0; i < containers.length; i++) {
      (function (box) {
        var tabs = box.querySelectorAll("[data-tab]");
        if (!tabs.length) return;
        /* 面板通常和按钮放在同一个 data-tabs 容器里；也兼容「按钮在 .tabs 内、
           面板在容器外层兄弟节点」的写法：向上找一层再查面板。 */
        var panels = box.querySelectorAll(".tab-panel[data-panel]");
        var scope = box;
        if (!panels.length && box.parentElement) {
          scope = box.parentElement;
          panels = scope.querySelectorAll(".tab-panel[data-panel]");
        }
        if (!panels.length) return;
        function activate(name) {
          for (var j = 0; j < tabs.length; j++) {
            var on = tabs[j].getAttribute("data-tab") === name;
            tabs[j].classList.toggle("active", on);
            tabs[j].setAttribute("aria-selected", on ? "true" : "false");
          }
          for (var k = 0; k < panels.length; k++) {
            var show = panels[k].getAttribute("data-panel") === name;
            panels[k].classList.toggle("show", show);
            if (show) panels[k].removeAttribute("hidden");
            else panels[k].setAttribute("hidden", "");
          }
        }
        for (var j = 0; j < tabs.length; j++) {
          (function (tab) {
            tab.setAttribute("role", "tab");
            tab.addEventListener("click", function () {
              activate(tab.getAttribute("data-tab"));
            });
          })(tabs[j]);
        }
        var current = box.querySelector("[data-tab].active") || scope.querySelector("[data-tab].active");
        activate(current ? current.getAttribute("data-tab") : tabs[0].getAttribute("data-tab"));
      })(containers[i]);
    }
  }

  /* ---------- 展开 / 收起 ---------- */
  function bindReveal() {
    var buttons = document.querySelectorAll("[data-reveal]");
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var targetSel = btn.getAttribute("aria-controls") || btn.getAttribute("data-reveal");
          if (!targetSel) return;
          var targets = document.querySelectorAll(targetSel);
          if (!targets.length) return;
          var willShow = !targets[0].classList.contains("show");
          for (var j = 0; j < targets.length; j++) {
            targets[j].classList.toggle("show", willShow);
          }
          btn.setAttribute("aria-expanded", willShow ? "true" : "false");
          var openLabel = btn.getAttribute("data-label-open");
          var closeLabel = btn.getAttribute("data-label-close");
          var labelEl = btn.querySelector("[data-label]") || btn;
          if (openLabel && closeLabel) {
            labelEl.textContent = willShow ? closeLabel : openLabel;
          }
        });
        btn.setAttribute("aria-expanded", "false");
      })(buttons[i]);
    }
  }

  /* ---------- 通用复制 ---------- */
  function bindCopy() {
    var buttons = document.querySelectorAll("[data-copy]");
    for (var i = 0; i < buttons.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var sel = btn.getAttribute("data-copy");
          var text = "";
          if (sel && sel !== "self") {
            var el = sel.charAt(0) === "#" || sel.charAt(0) === "." ? document.querySelector(sel) : document.getElementById(sel);
            if (el) text = (el.innerText || el.textContent || "").trim();
          }
          if (!text) text = btn.getAttribute("data-text") || "";
          if (!text) {
            toast("没有可复制的内容");
            return;
          }
          copyText(text);
        });
      })(buttons[i]);
    }
  }

  /* ---------- 观察记归档 ---------- */
  function noteEntries() {
    var notes = getNotes();
    var entries = [];
    for (var i = 0; i < CHAPTERS.length; i++) {
      var ch = CHAPTERS[i];
      var key = ch.id + "-note";
      if (typeof notes[key] === "string" && notes[key].trim()) {
        entries.push({ chapter: ch, text: notes[key] });
      }
    }
    return entries;
  }
  function archiveMarkdown() {
    var entries = noteEntries();
    var progress = getProgress();
    var done = 0;
    for (var i = 0; i < CHAPTERS.length; i++) if (progress[CHAPTERS[i].id] && progress[CHAPTERS[i].id].done) done++;
    var lines = [];
    lines.push("# 《非暴力沟通》· 对话练习室 — 观察记");
    lines.push("");
    lines.push("导出时间：" + formatDate());
    lines.push("进度：" + done + " / " + CHAPTERS.length + " 课");
    lines.push("");
    if (!entries.length) {
      lines.push("（还没有写下任何观察记。回到任意一课，在工作台下面的文本框里写两句，再回来导出。）");
    } else {
      for (var j = 0; j < entries.length; j++) {
        lines.push("## 第 " + entries[j].chapter.no + " 课 · " + entries[j].chapter.short);
        lines.push("");
        lines.push(entries[j].text);
        lines.push("");
      }
    }
    return lines.join("\n");
  }
  function renderArchive() {
    var mount = document.querySelector("[data-archive]");
    if (!mount) return;
    var entries = noteEntries();
    var countEl = document.querySelector("[data-archive-count]");
    if (countEl) countEl.textContent = String(entries.length);
    while (mount.firstChild) mount.removeChild(mount.firstChild);
    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "archive-empty";
      empty.textContent = "还没有观察记。八课的工作台下面各有一个文本框，写下你的观察记后，这里会自动收齐。";
      mount.appendChild(empty);
      return;
    }
    for (var i = 0; i < entries.length; i++) {
      var item = document.createElement("div");
      item.className = "archive-item";
      var meta = document.createElement("div");
      meta.className = "archive-meta";
      meta.textContent = "第 " + entries[i].chapter.no + " 课 · " + entries[i].chapter.short;
      var body = document.createElement("p");
      body.textContent = entries[i].text;
      item.appendChild(meta);
      item.appendChild(body);
      mount.appendChild(item);
    }
  }
  function bindArchive() {
    var mount = document.querySelector("[data-archive]");
    var copyBtn = document.querySelector("[data-archive-copy]");
    var dlBtn = document.querySelector("[data-archive-download]");
    var clearBtn = document.querySelector("[data-archive-clear]");
    if (!mount && !copyBtn && !dlBtn && !clearBtn) return;
    renderArchive();
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyText(archiveMarkdown());
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        download("非暴力沟通-观察记.md", archiveMarkdown());
      });
    }
    if (clearBtn) {
      var armed = false;
      var timer = null;
      var original = clearBtn.textContent;
      clearBtn.addEventListener("click", function () {
        if (!armed) {
          armed = true;
          clearBtn.textContent = "再点一次：清空全部观察记";
          clearBtn.classList.add("primary");
          window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            armed = false;
            clearBtn.textContent = original;
            clearBtn.classList.remove("primary");
          }, 4000);
          return;
        }
        armed = false;
        window.clearTimeout(timer);
        clearBtn.textContent = original;
        clearBtn.classList.remove("primary");
        clearAllNotes();
        renderArchive();
        toast("已清空全部观察记（进度保留）");
      });
    }
  }

  /* ---------- 初始化 ---------- */
  function chapterById(id) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i];
    return null;
  }

  function init() {
    bindTheme();
    bindMarkDone();
    bindNotes();
    bindQuiz();
    bindTabs();
    bindReveal();
    bindCopy();
    bindArchive();
    refreshProgressMarks();
  }

  /* ---------- 公开 API ---------- */
  window.NVC = {
    CHAPTERS: CHAPTERS,
    chapterById: chapterById,
    getProgress: getProgress,
    isDone: isDone,
    setDone: setDone,
    getNotes: getNotes,
    saveNote: saveNote,
    clearAllNotes: clearAllNotes,
    clearAllProgress: clearAllProgress,
    applyTheme: applyTheme,
    refreshProgressMarks: refreshProgressMarks,
    archiveMarkdown: archiveMarkdown,
    toast: toast,
    copyText: copyText,
    download: download,
    esc: esc,
    formatDate: formatDate,
    mulberry32: mulberry32,
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    fmt: fmt,
    mean: mean,
    sd: sd,
    reduced: reduced
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
