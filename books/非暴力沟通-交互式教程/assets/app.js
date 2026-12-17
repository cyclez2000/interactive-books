/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 应用主控（状态 / 路由 / 首页 / 练习站）
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.NVC_DATA;
  var ICONS = window.NVC_ICONS;
  var LABS = window.NVC_LABS || {};
  var THEATER = window.NVC_THEATER || [];

  var STATE_KEY = "nvc-v2-state";
  var PROGRESS_KEY = "nvc-v2-progress";
  var THEME_KEY = "nvc-v2-theme";
  var LAB_COUNT = DATA.labs.length;

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function icon(name, size) { return ICONS.svg(name, size || 18); }

  function defaultState() {
    return {
      version: 2,
      labs: {},
      cards: [],
      scenes: {},
      warmup: {},
      plan: {},
      note: "",
      lastLab: 0,
      visitedLabs: []
    };
  }

  function normalizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== "object") return base;
    if (raw.version !== 2) return base;
    base.labs = raw.labs && typeof raw.labs === "object" ? raw.labs : {};
    base.cards = Array.isArray(raw.cards) ? raw.cards.filter(function (c) { return c && c.id && c.text; }) : [];
    base.scenes = raw.scenes && typeof raw.scenes === "object" ? raw.scenes : {};
    base.warmup = raw.warmup && typeof raw.warmup === "object" ? raw.warmup : {};
    base.plan = raw.plan && typeof raw.plan === "object" ? raw.plan : {};
    base.note = typeof raw.note === "string" ? raw.note : "";
    base.lastLab = Number(raw.lastLab) || 0;
    base.visitedLabs = Array.isArray(raw.visitedLabs) ? raw.visitedLabs.map(Number).filter(Boolean) : [];
    return base;
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STATE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (_) {
      return defaultState();
    }
  }

  var state = loadState();
  var currentRoute = { view: "home", labId: 0, sceneId: null, tab: "quick" };

  function isDone(id) {
    return !!(state.labs[String(id)] && state.labs[String(id)].done);
  }

  function doneIds() {
    return DATA.labs.filter(function (l) { return isDone(l.id); }).map(function (l) { return l.id; });
  }

  function doneCount() { return doneIds().length; }

  function saveState() {
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (_) {}
    saveProgressKey();
  }

  function saveProgressKey() {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ done: doneIds(), updatedAt: new Date().toISOString() }));
    } catch (_) {}
  }

  function addCard(card) {
    if (!card || !card.id) return;
    state.cards = (state.cards || []).filter(function (c) { return c.id !== card.id; });
    state.cards.unshift({
      id: card.id,
      tag: card.tag || "练习",
      title: card.title || "未命名卡片",
      text: card.text || "",
      source: card.source || "",
      createdAt: new Date().toISOString()
    });
    saveState();
  }

  function toast(msg) {
    var el = qs("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove("is-show"); }, 2600);
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function downloadText(filename, text) {
    try {
      var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ----------------------------------------------------------------------
     Theme
     ---------------------------------------------------------------------- */
  function readTheme() {
    var t = null;
    try {
      t = window.localStorage.getItem(THEME_KEY) || window.localStorage.getItem("ib-theme");
    } catch (_) {}
    if (t !== "dark" && t !== "light") {
      t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return t;
  }

  var theme = readTheme();

  function applyTheme(next) {
    theme = next === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
      window.localStorage.setItem("ib-theme", theme);
    } catch (_) {}
    var btn = qs("#themeToggle");
    if (btn) {
      btn.innerHTML = icon(theme === "dark" ? "sun" : "moon", 17) + ' <span class="theme-label">' + (theme === "dark" ? "日读" : "夜读") + '</span>';
      btn.setAttribute("aria-label", theme === "dark" ? "切换到浅色阅读" : "切换到夜间阅读");
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
  }

  /* ----------------------------------------------------------------------
     Confirm dialog
     ---------------------------------------------------------------------- */
  function confirmDialog(opts) {
    var dialog = qs("#confirmDialog");
    var options = opts || {};
    if (!dialog || typeof dialog.showModal !== "function") {
      return Promise.resolve(window.confirm((options.title || "确认") + "\n\n" + (options.body || "")));
    }
    qs("#confirmTitle").textContent = options.title || "确认操作？";
    qs("#confirmBody").textContent = options.body || "";
    var okBtn = qs("#confirmOk");
    okBtn.textContent = options.confirmLabel || "确认";
    okBtn.classList.toggle("danger", !!options.danger);
    return new Promise(function (resolve) {
      function onClose() {
        resolve(dialog.returnValue === "confirm");
      }
      dialog.addEventListener("close", onClose, { once: true });
      dialog.returnValue = "";
      dialog.showModal();
    });
  }

  /* ----------------------------------------------------------------------
     Progress & resume
     ---------------------------------------------------------------------- */
  function resumeLab() {
    var last = Number(state.lastLab) || 0;
    if (last && !isDone(last)) return last;
    for (var i = 1; i <= LAB_COUNT; i++) {
      if (!isDone(i)) return i;
    }
    return last || LAB_COUNT;
  }

  function updateHeaderProgress() {
    var n = doneCount();
    var pillText = qs("#progressPillText");
    if (pillText) pillText.textContent = n + " / " + LAB_COUNT;
    var pillFill = qs("#progressPillFill");
    if (pillFill) pillFill.style.width = Math.round(n / LAB_COUNT * 100) + "%";
    qsa("[data-lab-link]").forEach(function (a) {
      a.setAttribute("href", "#lab/" + resumeLab());
    });
  }

  function updateHomeProgress() {
    var n = doneCount();
    var programText = qs("#programProgressText");
    if (programText) programText.textContent = "已完成 " + n + " / " + LAB_COUNT + " 站";
    var programBar = qs("#programBar");
    if (programBar) programBar.style.width = Math.round(n / LAB_COUNT * 100) + "%";
    var heroProgress = qs("#heroProgressText");
    if (heroProgress) heroProgress.textContent = n ? "已走完 " + n + " / " + LAB_COUNT + " 站" : "约 100 分钟";
    updateStartLinks();
    renderProgram();
  }

  function updateStartLinks() {
    var n = doneCount();
    var id = resumeLab();
    var lab = DATA.labs.filter(function (l) { return l.id === id; })[0] || DATA.labs[0];
    var allDone = n === LAB_COUNT;
    var text = allDone ? "回看我的练习册" : n === 0 ? "从第 01 站开始" : "继续第 " + lab.no + " 站 · " + lab.title;
    var href = allDone && n === LAB_COUNT ? "#notebook" : "#lab/" + lab.id;
    var start = qs("#heroStart");
    if (start) {
      start.setAttribute("href", href);
      var startText = qs("#heroStartText");
      if (startText) startText.textContent = text;
    }
    var finalStart = qs("#finalStart");
    if (finalStart) {
      finalStart.setAttribute("href", href);
      var finalText = qs("#finalStartText");
      if (finalText) finalText.textContent = allDone ? "收好你的练习册" : n === 0 ? "从第一站开始调频" : "继续第 " + lab.no + " 站";
    }
  }

  /* ----------------------------------------------------------------------
     Warm-up
     ---------------------------------------------------------------------- */
  var warmupSig = "";

  function warmupAllDone() {
    return DATA.warmup.every(function (q) { return state.warmup[q.id]; });
  }

  function updateWarmupMeta() {
    var answered = DATA.warmup.filter(function (q) { return state.warmup[q.id]; }).length;
    var count = qs("#warmupCount");
    if (count) count.textContent = answered + " / " + DATA.warmup.length + " 已校准";
    var bar = qs("#warmupBar");
    if (bar) bar.style.width = Math.round(answered / DATA.warmup.length * 100) + "%";
    var foot = qs("#warmupFoot");
    if (foot) {
      if (answered === DATA.warmup.length) {
        foot.hidden = false;
        foot.innerHTML = '<span class="warmup-done">' + icon("ear", 16) + ' 耳朵已热好。不必等做完全部热身，随时可以往下走。</span><button class="link-btn" type="button" id="warmupReset">重新校准</button>';
        var reset = qs("#warmupReset", foot);
        if (reset) {
          reset.addEventListener("click", function () {
            state.warmup = {};
            saveState();
            renderWarmup();
            toast("热身已重置");
          });
        }
      } else {
        foot.hidden = true;
        foot.innerHTML = "";
      }
    }
  }

  function paintWarmupItem(item, q) {
    var picked = state.warmup[q.id] || null;
    item.classList.toggle("is-answered", !!picked);
    qsa(".warmup-opt", item).forEach(function (btn) {
      var k = btn.getAttribute("data-opt");
      var on = picked === k;
      btn.classList.remove("is-correct", "is-wrong", "is-picked");
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (picked) {
        if (k === q.correct) btn.classList.add("is-correct");
        if (on) btn.classList.add("is-picked");
        if (on && k !== q.correct) btn.classList.add("is-wrong");
      }
    });
    var fb = qs(".warmup-fb", item);
    if (!picked) {
      fb.hidden = true;
      fb.innerHTML = "";
      return;
    }
    var right = picked === q.correct;
    fb.hidden = false;
    fb.className = "warmup-fb " + (right ? "fb-correct" : "fb-wrong");
    fb.innerHTML = '<span class="verdict ' + (right ? "good" : "bad") + '">' + (right ? "对上了" : "再看一眼") + '</span><p>' + esc(q.explain) + '</p>';
  }

  function renderWarmup() {
    var wrap = qs("#warmupList");
    if (!wrap) return;
    wrap.innerHTML = DATA.warmup.map(function (q, qi) {
      var opts = q.options.map(function (o) {
        return '<button class="warmup-opt" type="button" data-opt="' + o.k + '" aria-pressed="false"><span class="warmup-opt-k">' + o.k.toUpperCase() + '</span><span>' + esc(o.label) + '</span></button>';
      }).join("");
      return (
        '<article class="warmup-item" data-warmup="' + q.id + '">' +
          '<div class="warmup-no">' + String(qi + 1).padStart(2, "0") + '</div>' +
          '<div class="warmup-body">' +
            '<p class="warmup-q">' + esc(q.q) + '</p>' +
            '<div class="warmup-opts" role="group" aria-label="第 ' + (qi + 1) + ' 题">' + opts + '</div>' +
            '<div class="warmup-fb" hidden aria-live="polite"></div>' +
          '</div>' +
        '</article>'
      );
    }).join("");
    qsa(".warmup-item", wrap).forEach(function (item) {
      var id = item.getAttribute("data-warmup");
      var q = DATA.warmup.filter(function (w) { return w.id === id; })[0];
      paintWarmupItem(item, q);
      qsa(".warmup-opt", item).forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.warmup[id] = btn.getAttribute("data-opt");
          saveState();
          paintWarmupItem(item, q);
          updateWarmupMeta();
        });
      });
    });
    updateWarmupMeta();
  }

  /* ----------------------------------------------------------------------
     Hero tuner
     ---------------------------------------------------------------------- */
  var tunerPreset = 0;
  var tunerStage = 0;
  var TUNER_STAGE_KICKER = ["原始信号 · 表面的话", "第 1 调 · 观察", "第 2 调 · 感受", "第 3 调 · 需要", "第 4 调 · 请求"];
  var TUNER_FREQ = ["FM 88.4", "FM 92.6", "FM 97.2", "FM 102.8", "FM 108.0"];
  var TUNER_SCALE = ["指责", "观察", "感受", "需要", "请求"];
  var TUNER_LONG = ["刺耳 · 指责", "事实 · 摄像机", "感受 · 天气", "需要 · 根", "请求 · 下一步"];

  function buildWave(stage) {
    var W = 480, H = 100, mid = 50, n = 96, pts = [];
    var noiseAmp = (1 - stage / 4) * 25;
    var smoothAmp = 6.5 + stage * 1.7;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var env = Math.pow(Math.sin(t * Math.PI), 0.55);
      var smooth = Math.sin(t * Math.PI * 4 + 0.4) * smoothAmp;
      var noise = (Math.sin(i * 2.31 + 0.7) * 0.58 + Math.sin(i * 0.73 + 2.1) * 0.42) * noiseAmp;
      var y = mid - env * (smooth + noise * Math.sin(t * Math.PI));
      pts.push((t * W).toFixed(1) + "," + y.toFixed(1));
    }
    return "M" + pts.join(" L");
  }

  function buildDial() {
    var el = qs("#tunerDial");
    if (!el) return;
    var tickHtml = "";
    for (var i = 0; i <= 20; i++) {
      var angle = -120 + i * 12;
      var major = i % 5 === 0;
      tickHtml += '<line x1="50" y1="' + (major ? "9" : "13") + '" x2="50" y2="' + (major ? "17" : "15") + '" transform="rotate(' + angle + ' 50 50)" class="' + (major ? "dial-tick major" : "dial-tick") + '"/>';
    }
    el.innerHTML =
      '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
        '<circle cx="50" cy="50" r="43" class="dial-ring"/>' +
        '<path d="M 17.5 69 A 39 39 0 1 1 82.5 69" class="dial-arc"/>' +
        tickHtml +
        '<g id="tunerNeedle" transform="rotate(-120 50 50)">' +
          '<line x1="50" y1="50" x2="50" y2="20" class="dial-needle"/>' +
        '</g>' +
        '<circle cx="50" cy="50" r="5.5" class="dial-hub"/>' +
        '<circle cx="50" cy="50" r="2" class="dial-hub-dot"/>' +
      '</svg>' +
      '<span class="dial-caption">TUNE</span>';
  }

  function updateTuner() {
    var preset = DATA.tunerPresets[tunerPreset];
    var tuner = qs("#tuner");
    if (!preset || !tuner) return;
    tuner.setAttribute("data-stage", String(tunerStage));
    qsa("#tunerTabs [data-tuner-preset]").forEach(function (btn) {
      var on = Number(btn.getAttribute("data-tuner-preset")) === tunerPreset;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    qsa("#tunerScale [data-tune]").forEach(function (btn) {
      var v = Number(btn.getAttribute("data-tune"));
      btn.classList.toggle("is-current", v === tunerStage);
      btn.classList.toggle("is-reached", v <= tunerStage);
      btn.setAttribute("aria-pressed", v === tunerStage ? "true" : "false");
    });
    var rawEl = qs("#tunerRaw");
    rawEl.textContent = preset.raw;
    rawEl.parentElement.classList.toggle("is-dim", tunerStage > 0);
    var wave = qs("#tunerWave");
    wave.setAttribute("d", buildWave(tunerStage));
    var utterance = qs("#tunerUtterance");
    var lines = qs("#tunerLines");
    if (tunerStage === 0) {
      utterance.textContent = preset.raw;
      utterance.classList.add("is-raw");
      lines.innerHTML = "";
      lines.hidden = true;
    } else {
      var layer = preset.layers[tunerStage - 1];
      utterance.textContent = layer.text;
      utterance.classList.remove("is-raw");
      lines.hidden = false;
      lines.innerHTML = preset.layers.slice(0, tunerStage).map(function (l, i) {
        var current = i === tunerStage - 1;
        return '<div class="tuner-line' + (current ? " is-current" : "") + '"><span class="tuner-line-ch">' + esc(l.ch) + '</span><p>' + esc(l.text) + '</p></div>';
      }).join("");
    }
    qs("#tunerStageKicker").textContent = TUNER_STAGE_KICKER[tunerStage];
    qs("#tunerReadout").textContent = TUNER_FREQ[tunerStage];
    qs("#tunerCount").textContent = tunerStage + " / 4";
    var range = qs("#tunerRange");
    range.value = String(tunerStage);
    range.style.setProperty("--range-p", (tunerStage / 4 * 100) + "%");
    range.setAttribute("aria-valuetext", TUNER_LONG[tunerStage]);
    var needle = qs("#tunerNeedle");
    if (needle) needle.setAttribute("transform", "rotate(" + (-120 + tunerStage * 60) + " 50 50)");
    var prev = qs("#tunerPrev");
    var next = qs("#tunerNext");
    if (prev) prev.disabled = tunerStage === 0;
    if (next) next.disabled = tunerStage === 4;
  }

  function setTunerStage(value, focus) {
    tunerStage = Math.max(0, Math.min(4, Number(value) || 0));
    updateTuner();
    if (focus) {
      var btn = qs('#tunerScale [data-tune="' + tunerStage + '"]');
      if (btn) try { btn.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function initTuner() {
    var tabs = qs("#tunerTabs");
    var scale = qs("#tunerScale");
    if (!tabs || !scale) return;
    tabs.innerHTML = DATA.tunerPresets.map(function (p, i) {
      return '<button class="tuner-tab" type="button" role="tab" data-tuner-preset="' + i + '" aria-selected="false"><span class="tuner-tab-icon">' + icon(p.icon, 15) + '</span>' + esc(p.tab) + '</button>';
    }).join("");
    scale.innerHTML = TUNER_SCALE.map(function (label, i) {
      return '<button class="tuner-scale-btn" type="button" data-tune="' + i + '" aria-pressed="false"><span class="tuner-scale-no">0' + i + '</span><span>' + label + '</span></button>';
    }).join("");
    buildDial();
    qs("#tunerRange").addEventListener("input", function () {
      tunerStage = Number(this.value);
      updateTuner();
    });
    qsa("#tunerTabs [data-tuner-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        tunerPreset = Number(btn.getAttribute("data-tuner-preset"));
        updateTuner();
      });
    });
    qsa("#tunerScale [data-tune]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTunerStage(Number(btn.getAttribute("data-tune")));
      });
    });
    qs("#tunerPrev").addEventListener("click", function () {
      setTunerStage(tunerStage - 1);
    });
    qs("#tunerNext").addEventListener("click", function () {
      setTunerStage(tunerStage + 1);
    });
    updateTuner();
  }

  /* ----------------------------------------------------------------------
     Home program
     ---------------------------------------------------------------------- */
  function renderProgram() {
    var wrap = qs("#programActs");
    if (!wrap) return;
    wrap.innerHTML = DATA.acts.map(function (act) {
      var labs = DATA.labs.filter(function (l) { return l.act === act.id; });
      var rows = labs.map(function (lab) {
        var done = isDone(lab.id);
        return (
          '<a class="program-row' + (done ? " is-done" : "") + '" href="#lab/' + lab.id + '" data-program-lab="' + lab.id + '" aria-label="第 ' + lab.no + ' 站，' + esc(lab.title) + '：' + esc(lab.subtitle) + (done ? '，已完成' : '') + '">' +
            '<span class="program-row-no">' + lab.no + '</span>' +
            '<span class="program-row-main">' +
              '<span class="program-row-title">' + esc(lab.title) + '<span class="program-row-sub">' + esc(lab.subtitle) + '</span></span>' +
              '<span class="program-row-desc">' + esc(lab.desc) + '</span>' +
            '</span>' +
            '<span class="program-row-side">' +
              '<span class="program-row-min">' + esc(lab.minutes.replace("约 ", "")) + '</span>' +
              '<span class="program-row-status">' + (done ? "已完成 " + icon("check", 14) : "进入 " + icon("arrow-right", 14)) + '</span>' +
            '</span>' +
          '</a>'
        );
      }).join("");
      return (
        '<section class="program-act" aria-label="' + esc(act.title) + '">' +
          '<div class="program-act-head">' +
            '<p class="act-label">' + esc(act.label) + ' <span>/</span> ' + esc(act.en) + '</p>' +
            '<h3 class="act-title">' + esc(act.title) + '</h3>' +
            '<p class="act-desc">' + esc(act.desc) + '</p>' +
            '<p class="act-meta">' + esc(act.meta) + '</p>' +
          '</div>' +
          '<div class="program-rows">' + rows + '</div>' +
        '</section>'
      );
    }).join("");
  }

  /* ----------------------------------------------------------------------
     Lab view
     ---------------------------------------------------------------------- */
  var currentLabId = 0;

  function renderLabRail(activeId) {
    var rail = qs("#labRail");
    if (!rail) return;
    rail.innerHTML = DATA.labs.map(function (lab) {
      var done = isDone(lab.id);
      var active = lab.id === activeId;
      return (
        '<a class="lab-tab' + (active ? " is-active" : "") + (done ? " is-done" : "") + '" href="#lab/' + lab.id + '"' + (active ? ' aria-current="step"' : "") + ' data-rail-lab="' + lab.id + '">' +
          '<span class="lab-tab-no">' + lab.no + '</span>' +
          '<span class="lab-tab-name">' + esc(lab.title) + '</span>' +
          '<span class="lab-tab-mark" aria-hidden="true">' + (done ? icon("check", 12) : "·") + '</span>' +
        '</a>'
      );
    }).join("");
  }

  function updateLabChrome() {
    var id = currentLabId;
    if (!id) return;
    var lab = DATA.labs.filter(function (l) { return l.id === id; })[0];
    if (!lab) return;
    var done = isDone(id);
    renderLabRail(id);
    var chip = qs("#labStatusChip");
    if (chip) {
      chip.classList.toggle("is-done", done);
      chip.innerHTML = done ? icon("check", 14) + ' 本台已完成' : '尚未完成';
    }
    var doneBtn = qs("#labDoneBtn");
    if (doneBtn) {
      doneBtn.classList.toggle("is-done", done);
      doneBtn.setAttribute("aria-pressed", done ? "true" : "false");
      doneBtn.innerHTML = done ? icon("check", 16) + ' <span>已完成 · 点击取消</span>' : '<span>标记本台完成</span>';
    }
    var next = qs("#labNextLink");
    if (next) {
      if (lab.id < LAB_COUNT) {
        next.innerHTML = '<span>下一站 · ' + esc(DATA.labs[lab.id].title) + '</span> ' + icon("arrow-right", 16);
      } else {
        next.innerHTML = '<span>八站走完，进剧场</span> ' + icon("arrow-right", 16);
      }
    }
  }

  function markDone(id, done) {
    var key = String(id);
    var prev = state.labs[key] || {};
    state.labs[key] = Object.assign({}, prev, { done: !!done, doneAt: done ? new Date().toISOString() : prev.doneAt });
    if (done) {
      var lab = DATA.labs.filter(function (l) { return l.id === id; })[0];
      if (lab) {
        var visited = state.visitedLabs || [];
        if (visited.indexOf(id) === -1) visited.push(id);
        state.visitedLabs = visited;
      }
    }
    saveState();
    updateHeaderProgress();
    updateHomeProgress();
    if (currentRoute.view === "lab") updateLabChrome();
    if (done && doneCount() === LAB_COUNT) {
      toast("八站全部走完。去对话剧场，把耳朵用起来。");
    } else if (done) {
      toast("第 " + String(id).padStart(2, "0") + " 站已完成");
    } else {
      toast("已取消完成标记");
    }
  }

  function renderLabHtml(id) {
    var lab = DATA.labs.filter(function (l) { return l.id === id; })[0];
    if (!lab) return;
    var idx = DATA.labs.indexOf(lab);
    var prev = idx > 0 ? DATA.labs[idx - 1] : null;
    var nextLab = idx < DATA.labs.length - 1 ? DATA.labs[idx + 1] : null;
    currentLabId = id;

    renderLabRail(id);

    var head = qs("#labHead");
    head.innerHTML =
      '<div class="lab-head-copy">' +
        '<p class="eyebrow"><span class="eyebrow-dash"></span>ACT ' + lab.act + ' · STATION ' + lab.no + ' · ' + esc(lab.en) + '</p>' +
        '<h1 class="lab-h1"><span class="lab-h1-no">' + lab.no + '</span><span>' + esc(lab.title) + '</span><span class="lab-h1-sep">/</span><em>' + esc(lab.subtitle) + '</em></h1>' +
        '<p class="lab-question">' + esc(lab.question) + '</p>' +
        '<p class="lab-lede">' + esc(lab.desc) + '</p>' +
        '<div class="lab-meta-row">' +
          '<span>' + icon("book", 15) + ' ' + esc(lab.chapter) + '</span>' +
          '<span>' + icon("compass", 15) + ' ' + esc(lab.minutes) + '</span>' +
          '<span>' + icon("ear", 15) + ' 会留下：' + esc(lab.deliverable) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="lab-sigil" aria-hidden="true">' +
        '<span class="lab-sigil-icon">' + icon(lab.icon, 74) + '</span>' +
        '<span class="lab-sigil-no">ST.' + lab.no + '</span>' +
        '<span class="lab-sigil-chip eyebrow">' + esc(lab.en) + '</span>' +
      '</div>' +
      '<span class="lab-status-chip" id="labStatusChip"></span>';

    var root = qs("#labContent");
    root.innerHTML = "";
    if (typeof LABS[id] === "function") {
      LABS[id](root, api);
    } else {
      root.innerHTML = '<section class="workbench"><p>这一站正在调频，请稍后再来。</p></section>';
    }

    var pager = qs("#labPager");
    pager.innerHTML =
      '<div class="pager-inner">' +
        (prev
          ? '<a class="pager-link pager-prev" href="#lab/' + prev.id + '">' + icon("arrow-left", 16) + ' <span>上一站 · ' + esc(prev.title) + '</span></a>'
          : '<span class="pager-link pager-prev is-disabled">' + icon("arrow-left", 16) + ' <span>已是第一站</span></span>') +
        '<button class="btn done-btn" id="labDoneBtn" type="button" aria-pressed="false">标记本台完成</button>' +
        (nextLab
          ? '<a class="btn solid pager-next" id="labNextLink" href="#lab/' + nextLab.id + '"><span>下一站 · ' + esc(nextLab.title) + '</span> ' + icon("arrow-right", 16) + '</a>'
          : '<a class="btn solid pager-next" id="labNextLink" href="#theater"><span>八站走完，进剧场</span> ' + icon("arrow-right", 16) + '</a>') +
      '</div>';

    var doneBtn = qs("#labDoneBtn");
    doneBtn.addEventListener("click", function () {
      markDone(id, !isDone(id));
      updateLabChrome();
    });
    var nextLink = qs("#labNextLink");
    nextLink.addEventListener("click", function () {
      if (!isDone(id)) markDone(id, true);
    });

    updateLabChrome();
    updateHeaderProgress();
    document.title = "第 " + lab.no + " 站 · " + lab.title + " — 《非暴力沟通》· 四耳调频室";
  }

  function openLab(id) {
    var lab = DATA.labs.filter(function (l) { return l.id === id; })[0];
    if (!lab) { location.hash = "#lab/1"; return; }
    state.lastLab = id;
    if (!Array.isArray(state.visitedLabs)) state.visitedLabs = [];
    if (state.visitedLabs.indexOf(id) === -1) state.visitedLabs.push(id);
    saveState();
    renderLabHtml(id);
  }

  /* ----------------------------------------------------------------------
     Routing
     ---------------------------------------------------------------------- */
  function parseHash() {
    var raw = (location.hash || "").replace(/^#\/?/, "");
    var parts = raw.split("/").filter(Boolean);
    if (!parts.length) return { view: "home" };
    var head = parts[0];
    if (head === "home") return { view: "home" };
    if (head === "lab") {
      var id = parseInt(parts[1], 10);
      if (!id || id < 1 || id > LAB_COUNT) id = 1;
      return { view: "lab", labId: id };
    }
    if (head === "theater") {
      var sid = parts[1] || null;
      if (sid && !THEATER.some(function (s) { return s.id === sid; })) sid = null;
      return { view: "theater", sceneId: sid };
    }
    if (head === "handbook") {
      var tab = parts[1] || "quick";
      if (["quick", "words", "boundary", "glossary"].indexOf(tab) === -1) tab = "quick";
      return { view: "handbook", tab: tab };
    }
    if (head === "notebook") return { view: "notebook" };
    return { view: "home" };
  }

  function setView(name) {
    qsa(".view").forEach(function (v) {
      var on = v.getAttribute("data-view") === name;
      v.hidden = !on;
      v.classList.toggle("is-active", on);
    });
  }

  function updateNavActive(view) {
    qsa("[data-nav]").forEach(function (a) {
      var nav = a.getAttribute("data-nav");
      var active = view === "home" ? nav === "home"
        : view === "lab" ? nav === "lab"
        : view === "theater" ? nav === "theater"
        : view === "handbook" ? nav === "handbook"
        : view === "notebook" ? nav === "notebook" : false;
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function closeMobileNav() {
    var nav = qs("#mobileNav");
    var btn = qs("#menuToggle");
    if (nav) nav.hidden = true;
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.classList.remove("is-open");
      btn.innerHTML = icon("menu", 22);
    }
  }

  function route(keepScroll) {
    var routeData = parseHash();
    currentRoute = routeData;
    closeMobileNav();
    setView(routeData.view);
    updateNavActive(routeData.view);
    updateHeaderProgress();
    var title = "《非暴力沟通》· 四耳调频室 — 把刺耳的话，调回人的频率";
    if (routeData.view === "home") {
      updateHomeProgress();
      updateWarmupMeta();
    } else if (routeData.view === "lab") {
      openLab(routeData.labId);
      title = document.title;
    } else if (routeData.view === "theater") {
      window.NVC_THEATER_UI.render(qs("#theaterContent"), routeData.sceneId, api);
      title = routeData.sceneId ? "对话剧场 · " + (THEATER.filter(function (s) { return s.id === routeData.sceneId; })[0] || {}).title : "对话剧场 — 《非暴力沟通》· 四耳调频室";
    } else if (routeData.view === "handbook") {
      window.NVC_HANDBOOK.render(qs("#handbookContent"), routeData.tab, api);
      title = "随身手册 — 《非暴力沟通》· 四耳调频室";
    } else if (routeData.view === "notebook") {
      window.NVC_NOTEBOOK.render(qs("#notebookContent"), api);
      title = "我的练习册 — 《非暴力沟通》· 四耳调频室";
    }
    document.title = title;
    if (!keepScroll) {
      try { window.scrollTo(0, 0); } catch (_) {}
    }
  }

  /* ----------------------------------------------------------------------
     API object
     ---------------------------------------------------------------------- */
  var api = {
    state: state,
    data: DATA,
    icons: ICONS,
    esc: esc,
    icon: icon,
    save: saveState,
    addCard: addCard,
    toast: toast,
    copy: copyText,
    download: downloadText,
    confirm: confirmDialog,
    go: function (hash) {
      if (location.hash === hash) route();
      else location.hash = hash;
    },
    refresh: function () {
      updateHeaderProgress();
      updateHomeProgress();
    },
    resetAll: function () {
      state = defaultState();
      api.state = state;
      try {
        window.localStorage.removeItem(STATE_KEY);
        window.localStorage.removeItem(PROGRESS_KEY);
      } catch (_) {}
      saveState();
      updateHeaderProgress();
      updateHomeProgress();
      if (location.hash === "#home" || !location.hash) route();
      else location.hash = "#home";
      toast("练习册已清空");
    },
    replaceHash: function (hash) {
      try {
        window.history.replaceState(null, "", hash);
      } catch (_) { location.hash = hash; }
    }
  };

  /* ----------------------------------------------------------------------
     Init
     ---------------------------------------------------------------------- */
  function initMobileNav() {
    var btn = qs("#menuToggle");
    var nav = qs("#mobileNav");
    if (!btn || !nav) return;
    btn.innerHTML = icon("menu", 22);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = nav.hidden;
      nav.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.classList.toggle("is-open", open);
      btn.innerHTML = icon(open ? "close" : "menu", 22);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMobileNav();
    });
    document.addEventListener("click", function (e) {
      if (nav.hidden) return;
      if (e.target.closest("#mobileNav") || e.target.closest("#menuToggle")) return;
      closeMobileNav();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobileNav();
    });
  }

  function initChrome() {
    var tt = qs("#themeToggle");
    if (tt) {
      tt.addEventListener("click", function () {
        applyTheme(theme === "dark" ? "light" : "dark");
      });
    }
    applyTheme(theme);
    initMobileNav();
    document.addEventListener("keydown", function (e) {
      if (["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End"].indexOf(e.key) === -1) return;
      var tab = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab) return;
      var list = tab.closest('[role="tablist"]');
      if (!list) return;
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]')).filter(function (t) { return !t.disabled; });
      var idx = tabs.indexOf(tab);
      if (idx === -1) return;
      var next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(idx + 1) % tabs.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      next.focus();
      next.click();
    });
    qsa("[data-nav]").forEach(function (a) {
      a.addEventListener("click", function () { closeMobileNav(); });
    });
    updateHeaderProgress();
    updateHomeProgress();
    updateWarmupMeta();
  }

  function init() {
    window.addEventListener("hashchange", function () { route(); });
    initChrome();
    renderWarmup();
    initTuner();
    if (!location.hash) {
      try { window.history.replaceState(null, "", "#home"); } catch (_) { location.hash = "#home"; }
    }
    route();
    saveProgressKey();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Small public handle for debugging & reproducible QA.
  window.NVC_APP = { getState: function () { return state; }, api: api };
})();
