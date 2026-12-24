(function () {
  "use strict";
  var data = window.COMMONS_BOOK;
  if (!data) return;
  var docEl = document.documentElement;
  var QUIZ_VERSION = String(data.quizVersion || "0");
  var answers = {};
  data.chapters.forEach(function (item) { answers[item.id] = item; });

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
    try { localStorage.setItem(data.progressKey, JSON.stringify(state)); } catch (e) { /* ignore */ }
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
    persistState();
    renderProgress();
    var form = formFor(id);
    if (form) renderAnswer(form, id);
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
    var note = document.getElementById("masteryNote");
    if (note) {
      var firstTry = data.chapters.filter(function (item) {
        var saved = state.answers[item.id];
        return !!(saved && saved.correct === true && saved.choice === item.answer && saved.firstChoice === item.answer);
      }).length;
      var text = "按新版题目最近一次提交计分：已理解 " + done + " / " + total +
        " 题，其中首次提交答对 " + firstTry + " 题。";
      if (historical.length) {
        text += " 题目更新前已完成 " + historical.length + " 章（历史进度已保留，不计入新版首次答对率）";
        text += pending.length ? "，其中 " + pending.length + " 章待复习。" : "。";
      }
      note.textContent = text;
    }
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
    var lead = saved && saved.attempts > 1 ? "答对了，这是你第 " + saved.attempts + " 次提交。" : "答对了。";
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
    var item = answers[id];
    var saved = state.answers[id];
    var inputs = inputsOf(form);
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
    setExplanation(form, saved.revealed ? "解析：" + item.explain : "");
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
    /* 重做草稿不写入已提交答案；再次提交后才改变进度。 */
    var first = inputsOf(form)[0];
    if (first) { try { first.focus(); } catch (e) { /* ignore */ } }
  }

  document.querySelectorAll(".quickcheck").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var id = form.dataset.chapter;
      var picked = form.querySelector('input[type="radio"]:checked');
      if (!picked) {
        setFeedback(form, "hint", "先选一个答案，再检查理解。");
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
      /* 临时选择不删除 state.answers：已提交的答案保持有效，直到下一次提交。 */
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
      // 通识精读未在 ib-bridge 的旧书配置表中：先自己写回全局主题，再通知桥接层同步 DOM。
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

  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[data-toc]"));
  function setActive(id) {
    tocLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.toc === id); });
  }
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; });
      if (visible.length) {
        visible.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
        setActive(visible[0].target.id);
      }
    }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
    document.querySelectorAll(".chapter").forEach(function (section) { observer.observe(section); });
  }
  tocLinks.forEach(function (a) {
    a.addEventListener("click", function () { setActive(a.dataset.toc); });
  });

  loadState();
  restore();
  renderProgress();
  syncThemeButton();
})();
