(function () {
  "use strict";
  var data = window.COMMONS_BOOK;
  if (!data) return;
  var docEl = document.documentElement;
  var QUIZ_VERSION = String(data.quizVersion || "0");
  var DIR = String(data.dir || "");
  var answers = {};
  data.chapters.forEach(function (item) { answers[item.id] = item; });

  function learning() { return window.IBLearning || null; }

  function emptyState() {
    return { schema: 4, quizVersion: QUIZ_VERSION, history: {}, answers: {}, done: [] };
  }

  function isObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  var state = emptyState();

  function validChoice(value, id) {
    var n = Number(value);
    var total = answers[id].options.length;
    return isFinite(n) && Math.floor(n) === n && n >= 0 && n < total ? n : null;
  }

  /* done 始终由「当前题版的最近一次已提交答案」推导，历史进度只作存档。 */
  function computeDone() {
    return data.chapters.filter(function (item) {
      var saved = state.answers[item.id];
      return !!(saved && saved.correct === true && saved.choice === item.answer);
    }).map(function (item) { return item.id; });
  }

  function normalizeAnswers(source) {
    var clean = {};
    if (!isObject(source)) return clean;
    data.chapters.forEach(function (item) {
      var saved = source[item.id];
      if (!isObject(saved)) return;
      if (saved.quizVersion != null && String(saved.quizVersion) !== QUIZ_VERSION) return;
      var choice = validChoice(saved.choice, item.id);
      if (choice === null) return;
      var attempts = Number(saved.attempts);
      if (!isFinite(attempts) || attempts < 1) attempts = 1;
      attempts = Math.floor(attempts);
      var firstChoice = validChoice(saved.firstChoice, item.id);
      if (firstChoice === null) firstChoice = choice;
      clean[item.id] = {
        quizVersion: QUIZ_VERSION,
        choice: choice,
        correct: choice === item.answer,
        attempts: attempts,
        firstChoice: firstChoice,
        revealed: saved.revealed === true
      };
    });
    return clean;
  }

  function normalizeHistory(raw) {
    var out = {};
    if (!isObject(raw)) return out;
    Object.keys(raw).forEach(function (key) {
      var entry = raw[key];
      if (!isObject(entry)) return;
      var completed = [];
      if (Array.isArray(entry.completed)) {
        entry.completed.forEach(function (id) {
          if (answers[id] && completed.indexOf(id) === -1) completed.push(id);
        });
      }
      var archived = {};
      if (isObject(entry.answers)) archived = JSON.parse(JSON.stringify(entry.answers));
      out[key] = {
        quizVersion: entry.quizVersion == null ? null : String(entry.quizVersion),
        schema: typeof entry.schema === "number" ? entry.schema : null,
        completed: completed,
        answers: archived
      };
    });
    return out;
  }

  function completedFromLegacy(rawAnswers) {
    var completed = [];
    if (!isObject(rawAnswers)) return completed;
    data.chapters.forEach(function (item) {
      var old = rawAnswers[item.id];
      if (isObject(old) && old.correct === true) completed.push(item.id);
    });
    return completed;
  }

  function archiveInto(history, key, info) {
    var entry = history[key];
    if (!isObject(entry)) {
      entry = { quizVersion: null, schema: null, completed: [], answers: {} };
      history[key] = entry;
    }
    entry.quizVersion = info.quizVersion == null ? null : String(info.quizVersion);
    entry.schema = info.schema;
    info.completed.forEach(function (id) {
      if (answers[id] && entry.completed.indexOf(id) === -1) entry.completed.push(id);
    });
    if (isObject(info.answers)) entry.answers = JSON.parse(JSON.stringify(info.answers));
  }

  function stateFromParsed(parsed) {
    var next = emptyState();
    if (!isObject(parsed)) return next;
    next.history = normalizeHistory(parsed.history);
    if (parsed.schema === 4) {
      var version = parsed.quizVersion == null ? "" : String(parsed.quizVersion);
      if (version === QUIZ_VERSION) {
        next.answers = normalizeAnswers(parsed.answers);
      } else if (isObject(parsed.answers) && Object.keys(parsed.answers).length) {
        archiveInto(next.history, "v-" + (version || "unknown"), {
          quizVersion: version || null,
          schema: 4,
          completed: completedFromLegacy(parsed.answers),
          answers: parsed.answers
        });
      }
    } else if (isObject(parsed.answers)) {
      var oldSchema = typeof parsed.schema === "number" ? parsed.schema : 1;
      var completed = completedFromLegacy(parsed.answers);
      if (Object.keys(parsed.answers).length || completed.length) {
        archiveInto(next.history, "legacy-schema-" + oldSchema, {
          quizVersion: parsed.quizVersion == null ? null : String(parsed.quizVersion),
          schema: oldSchema,
          completed: completed,
          answers: parsed.answers
        });
      }
    }
    return next;
  }

  function historicalCompleted() {
    var ids = [];
    Object.keys(state.history).forEach(function (key) {
      var entry = state.history[key];
      if (!isObject(entry) || !Array.isArray(entry.completed)) return;
      entry.completed.forEach(function (id) {
        if (answers[id] && ids.indexOf(id) === -1) ids.push(id);
      });
    });
    return ids;
  }

  function persistState() {
    var serialized = JSON.stringify(state);
    try {
      localStorage.setItem(data.progressKey, serialized);
      if (localStorage.getItem(data.progressKey) !== serialized) {
        throw new Error("storage_verify_mismatch");
      }
      return { ok: true, mode: "persisted", error: null };
    } catch (e) {
      return { ok: false, mode: "temporary", error: String(e && (e.name || e.message) || "storage_write_failed") };
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(data.progressKey);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      state = stateFromParsed(parsed);
      state.done = computeDone();
      persistState();
    } catch (e) { /* file:// or privacy mode: keep in-memory state */ }
  }

  function readLatestFromStorage() {
    try {
      var raw = localStorage.getItem(data.progressKey);
      if (!raw) return emptyState();
      var parsed = JSON.parse(raw);
      if (!isObject(parsed)) return null;
      var latest = stateFromParsed(parsed);
      latest.done = computeDoneFrom(latest);
      return latest;
    } catch (e) {
      return null;
    }
  }

  function computeDoneFrom(candidate) {
    return data.chapters.filter(function (item) {
      var saved = candidate.answers[item.id];
      return !!(saved && saved.correct === true && saved.choice === item.answer);
    }).map(function (item) { return item.id; });
  }

  /* 每次提交都先从 localStorage 取回最新合并状态，再只改当前章节，避免多标签页互相覆盖。 */
  function commitChapter(id, updater) {
    var latest = readLatestFromStorage();
    if (latest) state = latest;
    var prev = state.answers[id];
    var next = updater(prev);
    if (next) state.answers[id] = next;
    else delete state.answers[id];
    state.done = computeDone();
    var writeRes = persistState();
    renderProgress();
    var form = formFor(id);
    if (form) {
      renderAnswer(form, id);
      if (!writeRes.ok) {
        var fb = form.querySelector(".feedback");
        if (fb) fb.textContent = (fb.textContent ? fb.textContent + " " : "") + "（注意：本机存储写入失败，当前作答仅保存在本页内存中，刷新后会丢失。）";
      }
    }
    return writeRes;
  }

  function formFor(id) {
    return document.querySelector('.quickcheck[data-chapter="' + id + '"]');
  }

  function choicesOf(form) {
    return Array.prototype.slice.call(form.querySelectorAll(".choice"));
  }

  function inputsOf(form) {
    return Array.prototype.slice.call(form.querySelectorAll('input[type="radio"]'));
  }

  function clearChoiceMarks(form) {
    choicesOf(form).forEach(function (label) {
      label.classList.remove("is-picked", "is-right", "is-wrong");
    });
  }

  function setFeedback(form, kind, text) {
    var fb = form.querySelector(".feedback");
    fb.className = "feedback" + (kind ? " " + kind : "");
    fb.textContent = text || "";
  }

  function showExplanationButton(form, show) {
    var btn = form.querySelector(".explain-btn");
    if (btn) btn.hidden = !show;
  }

  function setExplanation(form, text) {
    var box = form.querySelector(".explanation");
    if (!box) return;
    box.textContent = text || "";
    box.hidden = !text;
  }

  function setStageCount(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(value);
  }

  function toggleStageChip(stage, on) {
    var el = document.querySelector('.stage-chip[data-stage="' + stage + '"]');
    if (el) el.classList.toggle("is-on", !!on);
  }

  function renderMastery() {
    var total = data.chapters.length;
    var lib = learning();
    var read = 0;
    var applied = 0;
    var solid = 0;
    if (lib && typeof lib.getChapterStatus === "function") {
      data.chapters.forEach(function (item) {
        var status = lib.getChapterStatus(DIR, item.id, item.cardId) || {};
        if (status.read) read++;
        if (status.applied) applied++;
        if (status.consolidated) solid++;
      });
    }
    var understood = state.done.length;
    setStageCount("stageRead", read);
    setStageCount("stageUnderstood", understood);
    setStageCount("stageApply", applied);
    setStageCount("stageSolid", solid);
    toggleStageChip("read", read > 0);
    toggleStageChip("understood", understood > 0);
    toggleStageChip("apply", applied > 0);
    toggleStageChip("solid", solid > 0);

    var note = document.getElementById("masteryNote");
    if (!note) return;
    var historical = historicalCompleted();
    var pending = historical.filter(function (id) { return state.done.indexOf(id) === -1; });
    var firstTry = data.chapters.filter(function (item) {
      var saved = state.answers[item.id];
      return !!(saved && saved.correct === true && saved.choice === item.answer && saved.firstChoice === item.answer);
    }).length;
    var text = "已阅读 " + read + " / " + total +
      " · 已理解 " + understood + " / " + total +
      " · 已交练习 " + applied + " / " + total +
      " · 已巩固 " + solid + " / " + total + "。";
    text += "理解题以最近一次作答为准。首次提交答对 " + firstTry + " 题。自检并保存后，练习才计入「已交练习」。到了复习时间还能答对，才算「已巩固」。";
    if (historical.length) {
      text += " 题目更新前已完成 " + historical.length + " 章（历史进度已保留）";
      text += pending.length ? "，其中 " + pending.length + " 章待复习。" : "。";
    }
    note.textContent = text;
  }

  function renderProgress() {
    state.done = computeDone();
    var done = state.done.length;
    var total = data.chapters.length;
    var historical = historicalCompleted();
    var pending = historical.filter(function (id) { return state.done.indexOf(id) === -1; });
    var chip = document.getElementById("progressChip");
    if (chip) {
      if (done === total) chip.textContent = "全部理解 ✓";
      else if (done === 0 && pending.length) chip.textContent = "待复习 " + pending.length + " 章";
      else chip.textContent = done + " / " + total + " 已理解" + (pending.length ? " · 待复习 " + pending.length : "");
      chip.classList.toggle("complete", done === total);
    }
    data.chapters.forEach(function (item) {
      var isDone = state.done.indexOf(item.id) !== -1;
      var needsReview = !isDone && pending.indexOf(item.id) !== -1;
      var toc = document.querySelector('.toc a[data-toc="' + item.id + '"]');
      if (toc) {
        toc.classList.toggle("done", isDone);
        toc.classList.toggle("is-review", needsReview);
        var tick = toc.querySelector(".tick");
        if (tick) tick.textContent = isDone ? "✓" : (needsReview ? "↻" : "○");
        toc.setAttribute("aria-label", (isDone ? "已完成：" : (needsReview ? "待复习：" : "未完成：")) + item.title);
      }
      var section = document.getElementById(item.id);
      if (section) {
        section.classList.toggle("is-done", isDone);
        section.classList.toggle("needs-review", needsReview);
      }
    });
    renderMastery();
  }

  function renderCorrect(form, id) {
    var item = answers[id];
    var saved = state.answers[id];
    var inputs = inputsOf(form);
    clearChoiceMarks(form);
    inputs.forEach(function (input) {
      var index = Number(input.value);
      input.disabled = true;
      input.checked = index === item.answer;
      var label = input.closest(".choice");
      if (label) label.classList.toggle("is-right", index === item.answer);
    });
    form.classList.remove("wrong");
    form.classList.add("correct", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = true;
    if (retry) retry.hidden = false;
    showExplanationButton(form, false);
    setExplanation(form, "");
    var lead = saved && saved.attempts > 1 ? "答对了！这是你第 " + saved.attempts + " 次提交。" : "答对了。";
    setFeedback(form, "ok", lead + item.explain);
  }

  function wrongFeedback(id) {
    var item = answers[id];
    var saved = state.answers[id];
    var per = Array.isArray(item.optionFeedback) ? item.optionFeedback[saved.choice] : "";
    var text = per || "这个选项不对。再想想，或换一个选项试试。";
    if (item.hint) text += " 提示：" + item.hint;
    if (saved.attempts >= 2 && !saved.revealed) text += " 可以点“查看解析”对照完整推理。";
    return text;
  }

  function renderWrong(form, id) {
    var inputs = inputsOf(form);
    var saved = state.answers[id];
    clearChoiceMarks(form);
    inputs.forEach(function (input) {
      input.disabled = false;
      input.checked = Number(input.value) === saved.choice;
      var label = input.closest(".choice");
      if (label) label.classList.toggle("is-wrong", Number(input.value) === saved.choice);
    });
    form.classList.remove("correct");
    form.classList.add("wrong", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = false;
    if (retry) retry.hidden = true;
    showExplanationButton(form, saved.attempts >= 2 && !saved.revealed);
    setExplanation(form, saved.revealed ? "解析：" + answers[id].explain : "");
    setFeedback(form, "retry", wrongFeedback(id));
  }

  function clearAnsweredForm(form) {
    clearChoiceMarks(form);
    inputsOf(form).forEach(function (input) {
      input.disabled = false;
      input.checked = false;
    });
    form.classList.remove("correct", "wrong", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = false;
    if (retry) retry.hidden = true;
    showExplanationButton(form, false);
    setExplanation(form, "");
    setFeedback(form, "", "");
  }

  function renderAnswer(form, id) {
    var saved = state.answers[id];
    if (!saved) return;
    if (saved.correct === true && saved.choice === answers[id].answer) renderCorrect(form, id);
    else renderWrong(form, id);
  }

  function resetForm(form) {
    clearAnsweredForm(form);
    var first = inputsOf(form)[0];
    if (first) { try { first.focus(); } catch (e) { /* ignore */ } }
  }

  document.querySelectorAll(".quickcheck").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var id = form.dataset.chapter;
      var picked = form.querySelector('input[type="radio"]:checked');
      if (!picked) {
        setFeedback(form, "hint", "请先选一个答案，再提交。");
        return;
      }
      var choice = Number(picked.value);
      commitChapter(id, function (prev) {
        return {
          quizVersion: QUIZ_VERSION,
          choice: choice,
          correct: choice === answers[id].answer,
          attempts: (prev && prev.attempts ? prev.attempts : 0) + 1,
          firstChoice: prev && typeof prev.firstChoice === "number" ? prev.firstChoice : choice,
          revealed: !!(prev && prev.revealed)
        };
      });
      var lib = learning();
      if (lib && typeof lib.noteInitialAttempt === "function") {
        var initRes = lib.noteInitialAttempt(answers[id].cardId, choice === answers[id].answer);
        if (initRes && initRes.persisted === false) {
          var fb = form.querySelector(".feedback");
          if (fb && fb.textContent.indexOf("本机存储写入失败") === -1) {
            fb.textContent = (fb.textContent ? fb.textContent + " " : "") + "（注意：复习卡写入本机存储失败，刷新后不会保留。）";
          }
        }
      }
      renderMastery();
    });
    form.addEventListener("change", function (event) {
      if (!event.target || event.target.type !== "radio") return;
      clearChoiceMarks(form);
      var label = event.target.closest(".choice");
      if (label) label.classList.add("is-picked");
      form.classList.remove("correct", "wrong", "answered");
      var submit = form.querySelector(".primary-btn");
      var retry = form.querySelector(".retry-btn");
      if (submit) submit.hidden = false;
      if (retry) retry.hidden = true;
      showExplanationButton(form, false);
      setExplanation(form, "");
      setFeedback(form, "", "");
    });
    var retryBtn = form.querySelector(".retry-btn");
    if (retryBtn) retryBtn.addEventListener("click", function () { resetForm(form); });
    var explainBtn = form.querySelector(".explain-btn");
    if (explainBtn) explainBtn.addEventListener("click", function () {
      var id = form.dataset.chapter;
      commitChapter(id, function (prev) {
        if (!prev) return null;
        prev.revealed = true;
        return prev;
      });
    });
  });

  function restore() {
    data.chapters.forEach(function (item) {
      var saved = state.answers[item.id];
      if (!saved) return;
      var form = formFor(item.id);
      if (!form) return;
      renderAnswer(form, item.id);
    });
  }

  function syncFromStorageValue(raw) {
    if (!raw) {
      state = emptyState();
    } else {
      try {
        var parsed = JSON.parse(raw);
        if (!isObject(parsed)) return;
        state = stateFromParsed(parsed);
      } catch (e) {
        return;
      }
    }
    state.done = computeDone();
    renderProgress();
    data.chapters.forEach(function (item) {
      var form = formFor(item.id);
      if (!form) return;
      if (state.answers[item.id]) renderAnswer(form, item.id);
      else clearAnsweredForm(form);
    });
  }

  function syncThemeButton() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var dark = docEl.getAttribute("data-ib-theme") === "dark";
    btn.textContent = dark ? "☀ 日间" : "☾ 夜读";
    btn.setAttribute("aria-label", dark ? "切换到日间主题" : "切换到夜读主题");
    btn.setAttribute("title", dark ? "切换到日间主题" : "切换到夜读主题");
  }

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = docEl.getAttribute("data-ib-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem("ib-theme", next); } catch (e) { /* ignore */ }
      docEl.setAttribute("data-ib-theme", next);
      if (window.IBBridge && typeof window.IBBridge.applyGlobalTheme === "function") {
        window.IBBridge.applyGlobalTheme(next);
      }
      syncThemeButton();
    });
  }
  window.addEventListener("storage", function (event) {
    if (event.key === data.progressKey) {
      syncFromStorageValue(event.newValue);
      return;
    }
    if (event.key === "ib-theme" && (event.newValue === "dark" || event.newValue === "light")) {
      docEl.setAttribute("data-ib-theme", event.newValue);
      syncThemeButton();
    }
  });

  /* ---------- 一次只聚焦一站，目录可随时展开 ---------- */
  var stationOrder = data.chapters.map(function (item) { return item.id; }).concat(["notes"]);
  var currentStation = null;
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[data-toc]"));
  var tocBox = document.getElementById("tocBox");
  var layout = document.querySelector(".layout");

  function validStation(id) {
    return stationOrder.indexOf(id) !== -1;
  }

  function stationFromHash() {
    var id = String(location.hash || "").replace(/^#/, "");
    return validStation(id) ? id : null;
  }

  function setActive(id) {
    tocLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.toc === id); });
  }

  /* 手机（窄屏）默认收起目录，避免目录把正文顶到首屏之外；桌面端保持展开。 */
  function isNarrowViewport() {
    return window.innerWidth <= 900;
  }

  function collapseTocOnNarrow() {
    if (tocBox && isNarrowViewport() && tocBox.open) tocBox.open = false;
  }

  /* 滚动到当前站正文：不再滚到包着目录的 .layout，而是当前站自身；偏移取粘性顶栏真实高度。 */
  function scrollToReading(options) {
    var target = document.getElementById(currentStation) || document.querySelector(".reading") || layout;
    if (!target) return;
    var offset = 72;
    var bar = document.querySelector(".topbar") || document.querySelector(".studio-bar");
    if (bar) {
      var barRect = bar.getBoundingClientRect();
      if (barRect && barRect.height > 0) offset = barRect.height + 12;
    }
    var top = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - offset;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { window.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" }); }
    catch (e) { window.scrollTo(0, Math.max(0, top)); }
    /* 把焦点移到目标章标题（不触发二次滚动），方便键盘与读屏用户接续阅读。 */
    if (options && options.focus) focusStationHeading(currentStation);
  }

  function focusStationHeading(id) {
    var section = id ? document.getElementById(id) : null;
    if (!section) return;
    var heading = section.querySelector("h2");
    if (!heading) return;
    try {
      if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    } catch (e) { /* very old browser: focus without options */ }
  }

  function showStation(id, options) {
    if (!validStation(id)) return;
    var changed = currentStation !== id;
    currentStation = id;
    stationOrder.forEach(function (sid) {
      var section = document.getElementById(sid);
      if (section) section.classList.toggle("is-current", sid === id);
    });
    docEl.classList.add("stations-ready");
    setActive(id);
    if (options && options.hash) {
      try { history.replaceState(null, "", "#" + id); } catch (e) { /* file:// may restrict */ }
      /* 通知桥接层：目录跳转也立即更新“继续阅读”，不等滚动防抖。 */
      try { window.dispatchEvent(new Event("hashchange")); } catch (e) { /* very old browser */ }
    }
    if (options && options.scroll) scrollToReading(options);
  }

  function initStations() {
    /* 预先挂载隐藏的 role="alert" 容器（遵循 ARIA live-region 最佳实践），并绑定重试/关闭事件。 */
    ensureReadSaveAlert();
    var initialHash = stationFromHash();
    if (tocBox && isNarrowViewport()) {
      /* 手机端无论是否带锚点都默认收起目录（可手动展开）；带锚点时直接显示该站并对齐视口。 */
      tocBox.open = false;
    }
    showStation(initialHash || stationOrder[0], { hash: false, scroll: false });
    if (initialHash) scrollToReading({ focus: true });
    tocLinks.forEach(function (a) {
      a.addEventListener("click", function (event) {
        var id = a.dataset.toc;
        if (!validStation(id)) return;
        event.preventDefault();
        collapseTocOnNarrow();
        showStation(id, { hash: true, scroll: true, focus: true });
      });
    });
    Array.prototype.slice.call(document.querySelectorAll("[data-go]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.dataset.go;
        var mark = btn.dataset.markRead;
        var lib = learning();
        if (mark && lib && typeof lib.markRead === "function") {
          var markRes = lib.markRead(DIR, mark);
          showReadSaveAlert(mark, markRes);
          renderMastery();
        }
        if (validStation(target)) {
          collapseTocOnNarrow();
          showStation(target, { hash: true, scroll: true, focus: true });
        }
      });
    });
    window.addEventListener("hashchange", function () {
      var id = stationFromHash();
      if (id && id !== currentStation) {
        collapseTocOnNarrow();
        showStation(id, { hash: false, scroll: true, focus: true });
      }
    });
  }

  /* ---------- 已读保存失败提示：固定在 .reading 顶部、所有 .chapter 之外，翻页后依然可见 ---------- */
  var readSaveAlert = null;

  function stationLabel(id) {
    var order = stationOrder.indexOf(id);
    if (order === -1) return "";
    var item = answers[id];
    if (item && item.title) return "第 " + (order + 1) + " 站「" + item.title + "」";
    if (id === "notes") return "「合上书写三句话」";
    return "第 " + (order + 1) + " 站";
  }

  function attachReadSaveAlert(el) {
    if (!el || el.getAttribute("data-read-save-wired") === "1") return el;
    el.setAttribute("data-read-save-wired", "1");
    /* 事件委托到提示条容器：无论提示条是脚本创建还是模板已输出，重试与关闭按钮都能生效。 */
    el.addEventListener("click", function (event) {
      var node = event.target && event.target.closest ? event.target.closest("[data-retry-read-save], [data-dismiss-read-save]") : null;
      if (!node || !el.contains(node)) return;
      if (node.hasAttribute("data-retry-read-save")) retryReadSave();
      else el.hidden = true;
    });
    return el;
  }

  function ensureReadSaveAlert() {
    if (readSaveAlert && readSaveAlert.parentNode) return readSaveAlert;
    var host = document.querySelector(".reading");
    if (!host) return null;
    var el = host.querySelector(".ib-commons-save-alert");
    if (!el) {
      el = document.createElement("div");
      el.className = "ib-commons-save-alert";
      el.setAttribute("role", "alert");
      el.hidden = true;
      el.innerHTML =
        '<p class="ib-commons-save-alert-text"></p>' +
        '<div class="ib-commons-save-alert-actions">' +
          '<button type="button" class="text-btn" data-retry-read-save>重试保存</button>' +
          '<button type="button" class="text-btn" data-dismiss-read-save aria-label="关闭保存失败提示">关闭</button>' +
        '</div>';
      host.insertBefore(el, host.firstChild);
    }
    readSaveAlert = attachReadSaveAlert(el);
    return readSaveAlert;
  }

  function readSaveFailed(res) {
    /* 同步实现返回 { persisted } 记录；异步实现返回 Promise 时无法判定，按未失败处理避免误报。 */
    if (!res) return true;
    if (typeof res.then === "function") return false;
    return res.persisted === false;
  }

  function showReadSaveAlert(id, res) {
    if (!readSaveFailed(res)) return;
    var el = ensureReadSaveAlert();
    if (!el) return;
    el.dataset.readSaveStation = id || "";
    el.dataset.readSaveState = "failed";
    var label = stationLabel(id);
    var text = el.querySelector(".ib-commons-save-alert-text");
    if (text) text.textContent = (label ? label : "本页") + "「已读」未能写入本机存储（刷新后可能丢失）。";
    var retry = el.querySelector("[data-retry-read-save]");
    if (retry) {
      retry.disabled = false;
      retry.textContent = "重试保存";
    }
    el.hidden = false;
  }

  function retryReadSave() {
    var el = ensureReadSaveAlert();
    if (!el) return;
    var id = el.dataset.readSaveStation || "";
    var text = el.querySelector(".ib-commons-save-alert-text");
    var retry = el.querySelector("[data-retry-read-save]");
    var lib = learning();
    if (!id || !lib || typeof lib.markRead !== "function") return;
    var res = null;
    try { res = lib.markRead(DIR, id); } catch (e) { res = null; }
    renderMastery();
    if (readSaveFailed(res)) {
      el.dataset.readSaveState = "failed";
      if (text) text.textContent = stationLabel(id) + "「已读」未能写入本机存储（刷新后可能丢失）。";
      if (retry) retry.textContent = "仍失败，再试一次";
      el.hidden = false;
      return;
    }
    el.dataset.readSaveState = "saved";
    if (text) text.textContent = stationLabel(id) + "「已读」已重新写入本机存储。";
    if (retry) retry.disabled = true;
  }

  /* ---------- 先猜：不判对错，只让原有经验露出来 ---------- */
  function initOpenings() {
    Array.prototype.slice.call(document.querySelectorAll(".opening")).forEach(function (box) {
      var choices = Array.prototype.slice.call(box.querySelectorAll(".opening-choice"));
      var reveal = box.querySelector(".opening-reveal");
      var peek = box.querySelector(".opening-peek");
      var continueBtn = box.querySelector(".opening-continue");
      function openReveal() {
        if (reveal) reveal.hidden = false;
        box.classList.add("is-revealed");
        if (peek) peek.hidden = true;
      }
      choices.forEach(function (btn) {
        btn.addEventListener("click", function () {
          choices.forEach(function (other) {
            other.classList.remove("is-picked");
            other.setAttribute("aria-pressed", "false");
          });
          btn.classList.add("is-picked");
          btn.setAttribute("aria-pressed", "true");
          openReveal();
        });
      });
      if (peek) peek.addEventListener("click", openReveal);
      if (continueBtn) continueBtn.addEventListener("click", function () {
        var chapter = box.closest(".chapter");
        var layer = chapter ? chapter.querySelector(".layer-first") : null;
        if (!layer) return;
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        try { layer.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
        catch (e) { layer.scrollIntoView(); }
      });
    });
  }

  function initCompare() {
    Array.prototype.slice.call(document.querySelectorAll(".compare-reveal")).forEach(function (btn) {
      var answer = document.getElementById(btn.getAttribute("aria-controls"));
      if (!answer) return;
      btn.addEventListener("click", function () {
        var show = answer.hidden;
        answer.hidden = !show;
        btn.setAttribute("aria-expanded", show ? "true" : "false");
        btn.textContent = show ? "收起对比说明" : "看看两者差在哪儿";
      });
    });
  }

  function formatSavedAt(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "已保存";
      return "已保存 · " + d.toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" });
    } catch (e) { return "已保存"; }
  }

  /* 应用练习：保存成功后的复习排期提示动态读取复习卡 due，不写死固定间隔文案。 */
  var REVIEW_DAY = 24 * 60 * 60 * 1000;

  function dueRelativeText(dueAt) {
    var diff = Number(dueAt) - Date.now();
    if (!isFinite(diff)) return "";
    if (diff <= 0) return "现在到期";
    if (diff < 60 * 60 * 1000) return Math.max(1, Math.round(diff / (60 * 1000))) + " 分钟后";
    if (diff < 40 * 60 * 60 * 1000) return Math.max(1, Math.round(diff / (60 * 60 * 1000))) + " 小时后";
    return Math.ceil(diff / REVIEW_DAY) + " 天后";
  }

  function formatDueCard(card) {
    if (!card || card.due == null) return "";
    var lib = learning();
    if (lib && typeof lib.formatDue === "function") {
      var viaLib = lib.formatDue(card);
      if (viaLib) return viaLib;
    }
    try {
      var d = new Date(card.due);
      if (isNaN(d.getTime())) return dueRelativeText(card.due);
      return dueRelativeText(card.due) + "（" + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日）";
    } catch (e) { return dueRelativeText(card.due); }
  }

  function applyCardOf(cardId) {
    var lib = learning();
    if (!lib || !cardId) return null;
    try {
      if (typeof lib.getCard === "function") {
        var card = lib.getCard(cardId);
        if (card) return card;
      }
    } catch (e) { /* ignore broken learning state */ }
    try {
      if (typeof lib.getState === "function") {
        var st = lib.getState();
        var fromState = st && st.cards ? st.cards[cardId] : null;
        if (fromState) return fromState;
      }
    } catch (e) { /* ignore */ }
    try {
      if (typeof lib.getChapterStatus === "function") {
        var status = lib.getChapterStatus(DIR, cardId.replace(/^commons-[^-]*-/, ""), cardId);
        if (status && status.card) return status.card;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function applySavedMessage(saved, id) {
    var item = answers[id] || {};
    var lib = learning();
    var card = applyCardOf(item.cardId);
    var due = card ? formatDueCard(card) : "";
    /* 兼容：仅当学习库没有 getCard 等读取接口时才用保存记录里的归属章节兜底。 */
    if (!due && saved && saved.chapterDue != null && (!lib || typeof lib.getCard !== "function")) {
      due = formatDueCard({ due: saved.chapterDue });
    }
    if (due) return formatSavedAt(saved.at) + "。复习卡已建好，下次复习：" + due + "，到复习中心再试一次。";
    return formatSavedAt(saved.at) + "。复习卡已建好，到复习中心按排期再试一次。";
  }

  /* 统一用 hidden 属性控制显隐；样式（flex 布局等）交给模板内联 CSS，避免内联 display 盖掉 [hidden]。 */
  function setRecoveryVisible(el, visible) {
    if (!el) return;
    if (el.classList) el.classList.toggle("is-visible", !!visible);
    el.hidden = !visible;
  }

  function initApply() {
    Array.prototype.slice.call(document.querySelectorAll(".apply-task")).forEach(function (details) {
      var ta = details.querySelector(".apply-input");
      var checks = Array.prototype.slice.call(details.querySelectorAll("[data-apply-check]"));
      var saveBtn = details.querySelector(".apply-save");
      var refBtn = details.querySelector(".apply-reference-btn");
      var ref = details.querySelector(".apply-reference");
      var status = details.querySelector(".apply-status");
      if (!ta || !saveBtn) return;
      var id = ta.dataset.apply;
      var lib = learning();
      var ruleHint = details.querySelector("[data-apply-rule-hint]");
      var ruleCount = details.querySelector("[data-apply-rule-count]");
      var recovery = details.querySelector(".apply-recovery");
      if (!recovery && status && status.parentNode) {
        recovery = document.createElement("div");
        recovery.className = "apply-recovery";
        recovery.hidden = true;
        recovery.innerHTML =
          '<button type="button" class="text-btn" data-apply-recover="copy">复制内容</button>' +
          '<button type="button" class="text-btn" data-apply-recover="export">导出 .txt</button>' +
          '<button type="button" class="text-btn" data-apply-recover="retry">重试保存</button>';
        status.parentNode.insertBefore(recovery, status.nextSibling);
      }
      function updateRuleHint() {
        if (!ruleHint && !ruleCount) return;
        var len = ta.value.trim().length;
        var enough = len >= 20;
        var anyChecked = checks.some(function (c) { return c.checked; });
        if (ruleHint) ruleHint.classList.toggle("is-ready", enough && anyChecked);
        if (ruleCount) {
          ruleCount.textContent = enough ? "已写 " + len + " 字" : "还差 " + (20 - len) + " 字";
          ruleCount.classList.toggle("is-ready", enough);
        }
      }
      if (ruleHint || ruleCount) {
        updateRuleHint();
        ta.addEventListener("input", updateRuleHint);
        checks.forEach(function (c) { c.addEventListener("change", updateRuleHint); });
      }
      function restore() {
        if (!lib) return;
        var draft = typeof lib.getDraft === "function" ? lib.getDraft(DIR, id) : null;
        if (draft) {
          ta.value = draft.text || "";
          checks.forEach(function (c, idx) { c.checked = !!(draft.criteria && draft.criteria[idx]); });
          status.textContent = "已保留未提交草稿，写完后请点击保存。";
          status.style.color = "var(--muted)";
          return;
        }
        if (typeof lib.getApplication !== "function") return;
        var saved = lib.getApplication(DIR, id);
        if (!saved) return;
        ta.value = saved.text || "";
        checks.forEach(function (c, idx) { c.checked = !!(saved.criteria && saved.criteria[idx]); });
        status.textContent = formatSavedAt(saved.at) + "。以后仍可修改，再点保存。";
      }
      restore();
      updateRuleHint();
      function markDirty() {
        if (lib && typeof lib.setDraft === "function") {
          lib.setDraft(DIR, id, ta.value, checks.map(function (c) { return c.checked; }));
        }
        setRecoveryVisible(recovery, false);
        status.textContent = "有未保存的修改。";
        status.style.color = "var(--muted)";
      }
      ta.addEventListener("input", markDirty);
      checks.forEach(function (c) { c.addEventListener("change", markDirty); });
      function performSave() {
        var text = ta.value.trim();
        if (text.length < 20) {
          status.textContent = "先写下判断、理由或成立条件（至少 20 字），再保存。";
          status.style.color = "var(--bad)";
          ta.focus();
          return;
        }
        if (!checks.some(function (c) { return c.checked; })) {
          status.textContent = "请先检查自己的回答，至少勾选一项已经做到的内容，再保存。";
          status.style.color = "var(--bad)";
          if (checks[0]) checks[0].focus();
          return;
        }
        if (lib && typeof lib.saveApplication === "function") {
          var crit = checks.map(function (c) { return c.checked; });
          var saved = lib.saveApplication(DIR, id, { text: text, criteria: crit });
          if (!saved || saved.persisted === false) {
            if (typeof lib.setDraft === "function") lib.setDraft(DIR, id, ta.value, crit);
            setRecoveryVisible(recovery, true);
            status.textContent = "本机存储写入失败（未持久保存）：你的文字仍留在输入框中，请先复制、导出或重试。";
            status.style.color = "var(--bad)";
            return;
          }
          setRecoveryVisible(recovery, false);
          status.textContent = applySavedMessage(saved, id);
          status.style.color = "var(--ok)";
          renderMastery();
        } else {
          setRecoveryVisible(recovery, true);
          status.textContent = "当前浏览器未能启用本地保存，请先复制或导出这段判断。";
          status.style.color = "var(--bad)";
        }
      }
      saveBtn.addEventListener("click", performSave);
      if (recovery) {
        Array.prototype.slice.call(recovery.querySelectorAll("[data-apply-recover]")).forEach(function (btn) {
          btn.addEventListener("click", function () {
            var act = btn.getAttribute("data-apply-recover");
            var val = ta.value;
            if (act === "copy") {
              if (lib && typeof lib.copyPlainText === "function") {
                lib.copyPlainText(val).then(function (ok) {
                  status.textContent = ok ? "已复制到剪贴板，可粘贴备份后再重试。" : "未能自动复制，请手动全选文本框复制。";
                  status.style.color = ok ? "var(--ok)" : "var(--bad)";
                });
              }
            } else if (act === "export") {
              if (lib && typeof lib.downloadTextFile === "function") {
                var header = "《" + (data.name || DIR) + "》 · " + (answers[id] ? answers[id].title : id) + "\n\n";
                var ok = lib.downloadTextFile((data.name || "apply") + "-" + id + ".txt", header + val + "\n");
                status.textContent = ok ? "已导出为 .txt 文件。" : "当前环境无法下载文件，请先复制内容。";
                status.style.color = ok ? "var(--ok)" : "var(--bad)";
              }
            } else if (act === "retry") {
              performSave();
            }
          });
        });
      }
      if (refBtn && ref) {
        refBtn.addEventListener("click", function () {
          var show = ref.hidden;
          ref.hidden = !show;
          refBtn.setAttribute("aria-expanded", show ? "true" : "false");
          refBtn.textContent = show ? "收起参考思路" : "对照参考思路";
        });
      }
    });
  }

  function initLearningSync() {
    window.addEventListener("ib-learning-change", function () { renderMastery(); });
  }

  loadState();
  restore();
  renderProgress();
  syncThemeButton();
  initStations();
  initOpenings();
  initCompare();
  initApply();
  initLearningSync();
})();
