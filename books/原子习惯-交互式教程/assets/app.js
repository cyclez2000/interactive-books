/* ============================================================
   《原子习惯》· 习惯实验室 — 共享脚本
   提供：课程表 / 主题 / 进度 / 实验记录 / 小测 / 标签页 / 展开 /
        复制 / 清单 / 归档
   页面私有交互写在各自页面底部，不修改本文件。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 常量 ---------- */
  var THEME_KEY = "atom-theme";
  var PROGRESS_KEY = "atom-progress";
  var NOTES_KEY = "atom-notes";
  var CHECK_PREFIX = "atom-check-";

  var CHAPTERS = [
    {
      id: "ch01", no: "01", file: "chapters/ch01-fuli.html",
      title: "复利：1% 的数学", short: "复利", en: "COMPOUND",
      station: "复利实验台", law: 0,
      desc: "每天 1%，一年 37 倍；那前面 20 天为什么看不出变化？"
    },
    {
      id: "ch02", no: "02", file: "chapters/ch02-xitong.html",
      title: "系统：别只盯着目标", short: "系统", en: "SYSTEMS",
      station: "系统翻译机", law: 0,
      desc: "你不是没有目标，你是没有系统。目标定方向，系统给动力。"
    },
    {
      id: "ch03", no: "03", file: "chapters/ch03-shenfen.html",
      title: "身份：每一次投票", short: "身份", en: "IDENTITY",
      station: "身份投票台", law: 0,
      desc: "你想成为谁？每个行动都是在为那个身份投一票。"
    },
    {
      id: "ch04", no: "04", file: "chapters/ch04-tishi.html",
      title: "提示：让它显而易见", short: "提示", en: "CUE",
      station: "提示设计台", law: 1,
      desc: "好习惯要显眼，坏习惯要消失。把提示装进你的环境。"
    },
    {
      id: "ch05", no: "05", file: "chapters/ch05-kewang.html",
      title: "渴望：让它有吸引力", short: "渴望", en: "CRAVING",
      station: "渴望调谐台", law: 2,
      desc: "渴望不可消灭，只能重新引导。把必须做的和想做的绑在一起。"
    },
    {
      id: "ch06", no: "06", file: "chapters/ch06-fanying.html",
      title: "反应：让它简便易行", short: "反应", en: "RESPONSE",
      station: "阻力试验台", law: 3,
      desc: "两分钟就能开始的版本，才叫计划。给坏习惯加摩擦。"
    },
    {
      id: "ch07", no: "07", file: "chapters/ch07-jiangli.html",
      title: "奖励：让它令人愉悦", short: "奖励", en: "REWARD",
      station: "奖励接线台", law: 4,
      desc: "好习惯的好处总在未来。给它接上一个看得见的即时奖励。"
    },
    {
      id: "ch08", no: "08", file: "chapters/ch08-changjiu.html",
      title: "长期：把习惯用成杠杆", short: "长期", en: "MASTERY",
      station: "实验设计台", law: 0,
      desc: "习惯会把你送上去，也会把你锁死。用难度与复盘保持长期。"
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
  /* 复利：daily 为每日变化率（0.01 = +1%），days 为天数 */
  function compound(daily, days) {
    return Math.pow(1 + daily, days);
  }
  function rounder(v, digits) {
    var d = Math.pow(10, digits == null ? 0 : digits);
    return Math.round(v * d) / d;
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
    var box = document.getElementById("habit-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "habit-toast";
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
        ? "还没开始：八张实验台都在这儿，随时可以回来。"
        : (done >= total ? "八课全部完成。接下来是跑一场真实的 30 天实验。" : "已完成 " + done + " / " + total + " 课。");
    }
    var count = document.querySelector("[data-progress-count]");
    if (count) count.textContent = String(done);
  }

  /* ---------- 实验记录 ---------- */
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

  /* ---------- 可勾选清单（地图页 21 天路线等） ----------
     结构：<div class="checklist" data-checklist="map-21">
             <label class="check-item"><input type="checkbox" data-check-key="d01">
               <span class="ci-k">01</span><span class="ci-t">……</span></label>
           </div>
     可选：<span data-check-count></span> 显示已勾选数量。
     状态存 localStorage，键 atom-check-<清单 id>。 */
  function bindChecklists() {
    var lists = document.querySelectorAll("[data-checklist]");
    for (var i = 0; i < lists.length; i++) {
      (function (list) {
        var id = list.getAttribute("data-checklist") || "default";
        var key = CHECK_PREFIX + id;
        var state = readJSON(key, {});
        if (!state || typeof state !== "object") state = {};
        var boxes = list.querySelectorAll("input[data-check-key]");
        function paint() {
          var total = boxes.length;
          var done = 0;
          for (var j = 0; j < boxes.length; j++) {
            var box = boxes[j];
            var k = box.getAttribute("data-check-key");
            box.checked = !!state[k];
            var item = box.closest(".check-item");
            if (item) item.classList.toggle("done", box.checked);
            if (box.checked) done++;
          }
          var counter = document.querySelector('[data-check-count="' + id + '"]') ||
            document.querySelector("[data-check-count]");
          if (counter) counter.textContent = done + " / " + total;
        }
        for (var j = 0; j < boxes.length; j++) {
          boxes[j].addEventListener("change", function () {
            var k = this.getAttribute("data-check-key");
            if (this.checked) state[k] = 1;
            else delete state[k];
            writeJSON(key, state);
            paint();
          });
        }
        paint();
      })(lists[i]);
    }
  }

  /* ---------- 实验记录归档 ---------- */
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
    lines.push("# 《原子习惯》· 习惯实验室 — 实验记录");
    lines.push("");
    lines.push("导出时间：" + formatDate());
    lines.push("进度：" + done + " / " + CHAPTERS.length + " 课");
    lines.push("");
    if (!entries.length) {
      lines.push("（还没有写下任何实验记录。回到任意一课，在工作台下面的文本框里写两句，再回来导出。）");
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
      empty.textContent = "还没有实验记录。八课的工作台下面各有一个文本框，写下你的记录后，这里会自动收齐。";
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
        download("原子习惯-实验记录.md", archiveMarkdown());
      });
    }
    if (clearBtn) {
      var armed = false;
      var timer = null;
      var original = clearBtn.textContent;
      clearBtn.addEventListener("click", function () {
        if (!armed) {
          armed = true;
          clearBtn.textContent = "再点一次：清空全部实验记录";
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
        toast("已清空全部实验记录（进度保留）");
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
    bindChecklists();
    bindArchive();
    refreshProgressMarks();
  }

  /* ---------- 公开 API ---------- */
  window.HABIT = {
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
    compound: compound,
    rounder: rounder,
    reduced: reduced
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
