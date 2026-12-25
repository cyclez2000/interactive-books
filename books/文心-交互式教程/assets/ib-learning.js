/* ============================================================
   INTERACTIVE BOOKS · 学习闭环与间隔复习引擎
   由 tools/sync_experience.py 同步至全部书籍 assets/ib-learning.js
   - 统一保存：已阅读 / 迁移练习 / 间隔复习卡（localStorage: ib-learning-v1）
   - 为主要章节注入「先猜 → 辨析 → 示范 → 半独立 → 独立 → 回忆」学习单
   - 为单页应用书提供固定入口与章节选择
   ============================================================ */
(function () {
  "use strict";
  var STORAGE_KEY = "ib-learning-v1";
  var DAY = 24 * 60 * 60 * 1000;
  var MIN = 60 * 1000;
  var INTERVAL_DAYS = [1, 3, 7, 14, 30, 60, 90];
  var pack = window.IB_LEARNING_PACK || null;
  var catalog = window.IB_LEARNING_CATALOG || null;
  var memory = null;
  var storageOk = true;
  var uidCounter = 0;

  try {
    localStorage.setItem("__ib_learning_probe__", "1");
    localStorage.removeItem("__ib_learning_probe__");
  } catch (e) {
    storageOk = false;
  }

  function now() { return Date.now(); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function emptyState() {
    return { version: 1, cards: {}, applications: {}, reading: {} };
  }

  function asNumber(value, fallback) {
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }

  function normalizeCard(raw) {
    var c = raw && typeof raw === "object" ? raw : {};
    return {
      box: Math.max(0, Math.floor(asNumber(c.box, 0))),
      due: asNumber(c.due, now()),
      lastAt: c.lastAt == null ? null : asNumber(c.lastAt, null),
      lastResult: c.lastResult === "correct" || c.lastResult === "wrong" ? c.lastResult : null,
      seen: c.seen === true,
      seededAt: c.seededAt == null ? null : asNumber(c.seededAt, null),
      reviews: Math.max(0, Math.floor(asNumber(c.reviews, 0))),
      lapses: Math.max(0, Math.floor(asNumber(c.lapses, 0))),
      history: Array.isArray(c.history) ? c.history.filter(function (item) {
        return item && typeof item === "object" && isFinite(Number(item.at));
      }).map(function (item) {
        return { at: Number(item.at), correct: item.correct === true };
      }).slice(-30) : []
    };
  }

  function normalizeState(raw) {
    var next = emptyState();
    if (!raw || typeof raw !== "object") return next;
    if (raw.cards && typeof raw.cards === "object") {
      Object.keys(raw.cards).forEach(function (key) {
        next.cards[key] = normalizeCard(raw.cards[key]);
      });
    }
    if (raw.applications && typeof raw.applications === "object") {
      Object.keys(raw.applications).forEach(function (key) {
        var item = raw.applications[key];
        if (!item || typeof item !== "object") return;
        next.applications[key] = {
          text: String(item.text || ""),
          criteria: Array.isArray(item.criteria) ? item.criteria.map(Boolean) : [],
          at: typeof item.at === "string" ? item.at : new Date().toISOString()
        };
      });
    }
    if (raw.reading && typeof raw.reading === "object") {
      Object.keys(raw.reading).forEach(function (key) {
        var item = raw.reading[key];
        if (!item) return;
        next.reading[key] = { at: typeof item === "string" ? item : (typeof item.at === "string" ? item.at : new Date().toISOString()) };
      });
    }
    return next;
  }

  function readState() {
    if (storageOk) {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        memory = normalizeState(raw ? JSON.parse(raw) : emptyState());
        return clone(memory);
      } catch (e) { /* fall through to memory */ }
    }
    return clone(memory || emptyState());
  }

  function emitChange(source) {
    try {
      window.dispatchEvent(new CustomEvent("ib-learning-change", { detail: { source: source || "local" } }));
    } catch (e) { /* very old browser */ }
  }

  function writeState(state) {
    memory = normalizeState(state);
    if (storageOk) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(memory)); } catch (e) { /* private mode */ }
    }
    emitChange("local");
  }

  function delayDays(days) { return days * DAY; }

  function dueForBox(box) {
    var idx = Math.min(Math.max(0, box), INTERVAL_DAYS.length - 1);
    return INTERVAL_DAYS[idx] * DAY;
  }

  function seededCard(dueAt) {
    var t = now();
    return {
      box: 0, due: dueAt, lastAt: null, lastResult: null, seen: true,
      seededAt: t, reviews: 0, lapses: 0, history: []
    };
  }

  function findChapter(p, id) {
    if (!p || !Array.isArray(p.chapters)) return null;
    for (var i = 0; i < p.chapters.length; i++) {
      if (p.chapters[i].id === id) return p.chapters[i];
    }
    return null;
  }

  function chapterIdForCard(dir, chapterId, cardId) {
    if (cardId) return cardId;
    if (pack && pack.dir === dir) {
      var ch = findChapter(pack, chapterId);
      if (ch && ch.cardId) return ch.cardId;
      for (var i = 0; i < (pack.chapters || []).length; i++) {
        if (pack.chapters[i].id === chapterId && pack.chapters[i].cardId) return pack.chapters[i].cardId;
      }
    }
    if (catalog && catalog.books && catalog.books[dir]) {
      var cards = catalog.books[dir].cards || [];
      for (var j = 0; j < cards.length; j++) {
        if (cards[j].chapterId === chapterId) return cards[j].id;
      }
    }
    return dir + ":" + chapterId;
  }

  function noteInitialAttempt(cardId, correct) {
    var st = readState();
    var t = now();
    var existing = st.cards[cardId];
    if (!existing) {
      st.cards[cardId] = seededCard(t + (correct ? DAY : 10 * MIN));
    } else if ((existing.reviews || 0) === 0 && existing.box === 0) {
      existing.seen = true;
      existing.seededAt = existing.seededAt || t;
      existing.due = t + (correct ? DAY : 10 * MIN);
    }
    writeState(st);
    return clone(st.cards[cardId]);
  }

  function grade(cardId, correct) {
    var st = readState();
    var t = now();
    var existing = st.cards[cardId];
    var wasSeen = !!(existing && existing.seen);
    var priorReviews = existing ? (existing.reviews || 0) : 0;
    var priorResult = existing ? existing.lastResult : null;
    var c = existing ? normalizeCard(existing) : {
      box: 0, due: t, lastAt: null, lastResult: null, seen: false,
      seededAt: null, reviews: 0, lapses: 0, history: []
    };
    if (correct) {
      if (!wasSeen) {
        /* 第一次接触就答对：先排到明天，不冒充「间隔后仍记得」。 */
        c.box = 0;
        c.due = t + DAY;
      } else if (priorReviews === 0 && priorResult === null) {
        /* 已阅读并进入排期，隔时回忆正确 → 首次巩固。 */
        c.box = 1;
        c.due = t + dueForBox(1);
      } else if (priorResult === "wrong") {
        /* 刚答错又答对：先回到明天的一档，下一次仍答对才算巩固。 */
        c.box = 0;
        c.due = t + DAY;
      } else {
        c.box = Math.min(INTERVAL_DAYS.length - 1, Math.max(1, c.box + 1));
        c.due = t + dueForBox(c.box);
      }
      c.lastResult = "correct";
    } else {
      c.box = 0;
      c.due = t + 10 * MIN;
      c.lapses += 1;
      c.lastResult = "wrong";
    }
    c.seen = true;
    if (!c.seededAt) c.seededAt = t;
    c.reviews = priorReviews + 1;
    c.lastAt = t;
    c.history = (c.history || []).concat([{ at: t, correct: !!correct }]).slice(-30);
    st.cards[cardId] = c;
    writeState(st);
    return clone(c);
  }

  function markRead(dir, chapterId) {
    var st = readState();
    var key = dir + "#" + chapterId;
    var t = now();
    if (!st.reading[key]) st.reading[key] = { at: new Date(t).toISOString() };
    var cardId = chapterIdForCard(dir, chapterId, "");
    if (cardId && !st.cards[cardId]) st.cards[cardId] = seededCard(t + DAY);
    writeState(st);
    return clone(st.reading[key]);
  }

  function saveApplication(dir, chapterId, payload) {
    var st = readState();
    var key = dir + "#" + chapterId;
    var data = payload && typeof payload === "object" ? payload : {};
    var rec = {
      text: String(data.text || ""),
      criteria: Array.isArray(data.criteria) ? data.criteria.map(Boolean) : [],
      at: new Date().toISOString()
    };
    st.applications[key] = rec;
    writeState(st);
    return clone(rec);
  }

  function getApplication(dir, chapterId) {
    var st = readState();
    return st.applications[dir + "#" + chapterId] || null;
  }

  function getChapterStatus(dir, chapterId, cardId) {
    var st = readState();
    var key = dir + "#" + chapterId;
    var cid = chapterIdForCard(dir, chapterId, cardId);
    var c = cid ? st.cards[cid] : null;
    return {
      read: !!st.reading[key],
      applied: !!st.applications[key],
      consolidated: !!(c && c.box >= 1 && c.lastResult === "correct"),
      card: c ? clone(c) : null
    };
  }

  function dueText(card) {
    if (!card) return "";
    var diff = card.due - now();
    if (diff <= 0) return "现在到期";
    if (diff < 60 * MIN) return Math.max(1, Math.round(diff / MIN)) + " 分钟后";
    if (diff < DAY) return Math.max(1, Math.round(diff / (60 * MIN))) + " 小时后";
    return Math.ceil(diff / DAY) + " 天后";
  }

  function formatDue(card) {
    if (!card) return "";
    var d = new Date(card.due);
    var md = (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
    return dueText(card) + "（" + md + "）";
  }

  window.IBLearning = {
    key: STORAGE_KEY,
    getState: readState,
    getCard: function (cardId) { return readState().cards[cardId] || null; },
    noteInitialAttempt: noteInitialAttempt,
    grade: grade,
    markRead: markRead,
    saveApplication: saveApplication,
    getApplication: getApplication,
    getChapterStatus: getChapterStatus,
    dueText: dueText,
    formatDue: formatDue
  };

  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY) return;
    memory = normalizeState(event.newValue ? JSON.parse(event.newValue) : emptyState());
    emitChange("storage");
  });

  /* ---------- DOM 注入（仅深度教程；通识精读由构建器直接输出完整学习循环） ---------- */
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function formatSaved(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "已保存";
      return "已保存 · " + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
    } catch (e) { return "已保存"; }
  }

  function sheetHtml(ch, index, p, uid, saved) {
    var opening = ch.opening || {};
    var choices = Array.isArray(opening.choices) ? opening.choices : [];
    var compare = ch.compare || {};
    var practice = ch.practice || {};
    var criteria = Array.isArray(practice.criteria) ? practice.criteria : [];
    var retrieval = ch.retrieval || {};
    var read = getChapterStatus(p.dir, ch.id, ch.cardId).read;
    var savedCriteria = saved && Array.isArray(saved.criteria) ? saved.criteria : [];
    var evidence = Array.isArray(p.evidence) ? p.evidence : [];
    var cards = [];
    choices.forEach(function (label, i) {
      cards.push('<button type="button" class="ib-l-choice" data-pick="' + i + '" aria-pressed="false">' + esc(label) + "</button>");
    });
    var checks = [];
    criteria.forEach(function (criterion, i) {
      checks.push(
        '<label class="ib-l-check"><input type="checkbox" data-criterion="' + i + '"' + (savedCriteria[i] ? " checked" : "") + "><span>" + esc(criterion) + "</span></label>"
      );
    });
    var ev = evidence.map(function (item) {
      return "<li><b>" + esc(item.kind) + "：</b>" + esc(item.text) + "</li>";
    }).join("");
    return (
      '<div class="ib-l-head">' +
        '<span class="ib-l-progress">' + (index + 1) + " / " + (p.chapterCount || p.chapters.length) + " · 本课学习单</span>" +
        '<button type="button" class="ib-l-read-btn' + (read ? " is-read" : "") + '" data-mark-read>' + (read ? "✓ 已读" : "标记本课已读") + "</button>" +
      "</div>" +
      '<div class="ib-l-opening">' +
        '<p class="ib-l-kicker">开始前 · 先凭生活经验判断</p>' +
        '<h3 class="ib-l-question">' + esc(opening.question) + "</h3>" +
        '<div class="ib-l-choices" role="group" aria-label="凭直觉选一个，没有标准答案">' + cards.join("") + "</div>" +
        '<div class="ib-l-reveal" hidden><p>' + esc(opening.reveal) + '</p><p class="ib-l-plain"><b>一句话先看懂：</b>' + esc(ch.plain) + "</p></div>" +
      "</div>" +
      '<div class="ib-l-card ib-l-compare">' +
        '<p class="ib-l-kicker">这两个有什么区别？</p>' +
        '<div class="ib-l-compare-grid">' +
          '<div class="ib-l-case"><span class="ib-l-tag">' + esc(compare.aLabel) + "</span><p>" + esc(compare.aCase) + "</p></div>" +
          '<div class="ib-l-case"><span class="ib-l-tag">' + esc(compare.bLabel) + "</span><p>" + esc(compare.bCase) + "</p></div>" +
        "</div>" +
        '<button type="button" class="ib-l-link" data-compare-toggle aria-expanded="false">先判断：两者差在哪？</button>' +
        '<p class="ib-l-distinction" hidden><b>判准：</b>' + esc(compare.distinction) + "</p>" +
      "</div>" +
      '<div class="ib-l-practice">' +
        '<div class="ib-l-step"><span class="ib-l-stepno">①</span><div><h4>完整示范</h4><p>' + esc(practice.demo) + "</p></div></div>" +
        '<div class="ib-l-step"><span class="ib-l-stepno">②</span><div><h4>半独立练习</h4><p>' + esc(practice.guided) + "</p>" +
          '<details class="ib-l-sub"><summary>补完后，对照参考</summary><p>' + esc(practice.guidedReference) + "</p></details></div></div>" +
        '<div class="ib-l-step"><span class="ib-l-stepno">③</span><div><h4>独立挑战</h4><p>' + esc(practice.transfer) + "</p>" +
          '<label class="ib-l-sr" for="ib-l-transfer-' + uid + '">我的独立判断</label>' +
          '<textarea class="ib-l-textarea" id="ib-l-transfer-' + uid + '" data-transfer rows="3" placeholder="先写判断，再写理由和成立条件……">' + esc(saved ? saved.text : "") + "</textarea>" +
          '<fieldset class="ib-l-criteria"><legend>写完后自检（先勾选你确实做到的，再看参考）</legend>' + checks.join("") + "</fieldset>" +
          '<div class="ib-l-actions"><button type="button" class="ib-l-btn" data-save-transfer>保存我的判断</button>' +
          '<button type="button" class="ib-l-link" data-ref-toggle aria-expanded="false">对照参考思路</button></div>' +
          '<p class="ib-l-status" data-transfer-status role="status">' + (saved ? formatSaved(saved.at) + "，仍可修改后重新保存。" : "") + "</p>" +
          '<div class="ib-l-reference" data-ref hidden><b>参考思路：</b>' + esc(practice.transferReference) + "</div>" +
        "</div></div>" +
      "</div>" +
      '<div class="ib-l-recall">' +
        '<p class="ib-l-kicker">合上内容 · 先回忆</p>' +
        '<p class="ib-l-recall-q">' + esc(retrieval.q) + "</p>" +
        '<div class="ib-l-actions"><button type="button" class="ib-l-link" data-answer-toggle aria-expanded="false">先回忆，再看要点</button></div>' +
        '<div class="ib-l-answer" data-answer hidden><p>' + esc(retrieval.a) + "</p>" +
          '<p class="ib-l-note">刚才答出来了吗？如实标记：<b>答对</b>会进入更长的复习间隔，<b>没答上来</b>会让它更快回来。</p>' +
          '<div class="ib-l-actions"><button type="button" class="ib-l-btn" data-rate="correct">我答对了</button>' +
          '<button type="button" class="ib-l-link" data-rate="wrong">没答上来</button></div>' +
          '<p class="ib-l-status" data-rate-status role="status"></p>' +
        "</div>" +
      "</div>" +
      '<details class="ib-l-evidence"><summary>作者主张、依据与适用边界</summary><ul>' + ev + "</ul></details>"
    );
  }

  function mountSheet(container, p, index, uid) {
    var ch = p.chapters[index];
    if (!ch) return;
    var saved = getApplication(p.dir, ch.id);
    container.innerHTML = sheetHtml(ch, index, p, uid, saved);
    var opening = container.querySelector(".ib-l-opening");
    var reveal = container.querySelector(".ib-l-reveal");
    Array.prototype.slice.call(container.querySelectorAll("[data-pick]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        Array.prototype.slice.call(container.querySelectorAll("[data-pick]")).forEach(function (other) {
          other.classList.remove("is-picked");
          other.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("is-picked");
        btn.setAttribute("aria-pressed", "true");
        if (reveal) reveal.hidden = false;
      });
    });
    var compareBtn = container.querySelector("[data-compare-toggle]");
    var distinction = container.querySelector(".ib-l-distinction");
    if (compareBtn && distinction) {
      compareBtn.addEventListener("click", function () {
        var show = distinction.hidden;
        distinction.hidden = !show;
        compareBtn.setAttribute("aria-expanded", show ? "true" : "false");
        compareBtn.textContent = show ? "收起判准" : "先判断：两者差在哪？";
      });
    }
    var transfer = container.querySelector("[data-transfer]");
    var savedChecks = Array.prototype.slice.call(container.querySelectorAll("[data-criterion]"));
    var saveBtn = container.querySelector("[data-save-transfer]");
    var refBtn = container.querySelector("[data-ref-toggle]");
    var ref = container.querySelector("[data-ref]");
    var transferStatus = container.querySelector("[data-transfer-status]");
    var readBtn = container.querySelector("[data-mark-read]");
    var rateStatus = container.querySelector("[data-rate-status]");
    function setStatus(el, text, tone) {
      if (!el) return;
      el.textContent = text;
      el.className = "ib-l-status" + (tone ? " is-" + tone : "");
    }
    function updateReadButton() {
      if (!readBtn) return;
      var isRead = getChapterStatus(p.dir, ch.id, ch.cardId).read;
      readBtn.classList.toggle("is-read", isRead);
      readBtn.textContent = isRead ? "✓ 已读" : "标记本课已读";
    }
    if (readBtn) {
      readBtn.addEventListener("click", function () {
        markRead(p.dir, ch.id);
        updateReadButton();
        setStatus(transferStatus, "已记下本课已读，复习卡排到明天。", "ok");
      });
    }
    if (transfer) {
      transfer.addEventListener("input", function () { setStatus(transferStatus, "有未保存的修改。", ""); });
    }
    savedChecks.forEach(function (c) {
      c.addEventListener("change", function () { setStatus(transferStatus, "有未保存的修改。", ""); });
    });
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        var text = transfer ? transfer.value.trim() : "";
        if (text.length < 20) {
          setStatus(transferStatus, "先写下判断、理由或成立条件（至少 20 字），再保存。", "bad");
          if (transfer) transfer.focus();
          return;
        }
        if (!savedChecks.some(function (c) { return c.checked; })) {
          setStatus(transferStatus, "先自检：至少勾选一条你确实做到的，再保存。", "bad");
          if (savedChecks[0]) savedChecks[0].focus();
          return;
        }
        var rec = saveApplication(p.dir, ch.id, {
          text: text,
          criteria: savedChecks.map(function (c) { return c.checked; })
        });
        markRead(p.dir, ch.id);
        updateReadButton();
        setStatus(transferStatus, formatSaved(rec.at) + "。隔天到复习中心再检验一次。", "ok");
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
    var answerBtn = container.querySelector("[data-answer-toggle]");
    var answer = container.querySelector("[data-answer]");
    if (answerBtn && answer) {
      answerBtn.addEventListener("click", function () {
        var show = answer.hidden;
        answer.hidden = !show;
        answerBtn.setAttribute("aria-expanded", show ? "true" : "false");
        answerBtn.textContent = show ? "收起要点" : "先回忆，再看要点";
        answerBtn.hidden = show;
      });
    }
    var rateBtns = Array.prototype.slice.call(container.querySelectorAll("[data-rate]"));
    rateBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var correct = btn.getAttribute("data-rate") === "correct";
        var card = grade(ch.cardId, correct);
        rateBtns.forEach(function (other) { other.disabled = true; });
        setStatus(rateStatus, (correct ? "已记录：这次答对了。" : "已记录：这次没答上来。") + "下次复习：" + formatDue(card) + "。", correct ? "ok" : "bad");
      });
    });
    if (opening) opening.classList.add("is-ready");
  }

  function computePageIndex(p) {
    if (!p || p.kind === "commons") return -1;
    var path = "";
    try { path = decodeURIComponent(location.pathname).replace(/\\/g, "/"); } catch (e) { path = String(location.pathname || ""); }
    var marker = "/books/" + p.dir + "/";
    var pos = path.indexOf(marker);
    if (pos !== -1 && p.pageMap) {
      var rel = path.slice(pos + marker.length);
      if (Object.prototype.hasOwnProperty.call(p.pageMap, rel)) return p.pageMap[rel];
    }
    return -1;
  }

  function insertInlineSheet(p, index) {
    var main = document.querySelector("main") || document.body;
    if (!main || document.querySelector(".ib-l-sheet")) return;
    var opener = main.querySelector("header.opener") || main.querySelector(".opener");
    var details = document.createElement("details");
    details.className = "ib-l-sheet";
    details.id = "ib-learn-sheet";
    details.innerHTML =
      '<summary><span class="ib-l-sheet-icon" aria-hidden="true">✎</span><span>本课学习单</span>' +
      '<span class="ib-l-summary-stages">先猜 → 辨析 → 示范 → 独立挑战 → 回忆</span></summary>' +
      '<div class="ib-l-sheet-body"></div>';
    if (opener && opener.parentNode === main) opener.insertAdjacentElement("afterend", details);
    else if (opener && opener.parentNode) opener.parentNode.insertBefore(details, opener.nextSibling);
    else main.insertBefore(details, main.firstElementChild);
    var body = details.querySelector(".ib-l-sheet-body");
    var mounted = false;
    details.addEventListener("toggle", function () {
      if (!details.open || mounted) return;
      mounted = true;
      mountSheet(body, p, index, "inline");
    });
  }

  function openDialog(p) {
    var existing = document.getElementById("ib-learn-dialog");
    if (existing) {
      if (typeof existing.showModal === "function") { try { existing.showModal(); } catch (e) { existing.setAttribute("open", ""); } }
      else existing.setAttribute("open", "");
      return;
    }
    var dlg = document.createElement("dialog");
    dlg.id = "ib-learn-dialog";
    dlg.className = "ib-l-dialog";
    dlg.setAttribute("aria-label", "本课学习单");
    var options = p.chapters.map(function (ch, i) {
      return '<option value="' + i + '">' + (i + 1) + ". " + esc(ch.title || ch.id) + "</option>";
    }).join("");
    dlg.innerHTML =
      '<div class="ib-l-dialog-head">' +
        '<div><p class="ib-l-kicker">《' + esc(p.name) + "》 · 本课学习单</p>" +
        '<label class="ib-l-sr" for="ib-l-chapter-select">选择章节</label>' +
        '<select id="ib-l-chapter-select" class="ib-l-select">' + options + "</select></div>" +
        '<button type="button" class="ib-l-close" aria-label="关闭学习单">✕</button>' +
      "</div>" +
      '<div class="ib-l-dialog-body"></div>';
    document.body.appendChild(dlg);
    var select = dlg.querySelector(".ib-l-select");
    var body = dlg.querySelector(".ib-l-dialog-body");
    var savedIdx = NaN;
    try { savedIdx = parseInt(localStorage.getItem("ib-learning-selected:" + p.dir), 10); } catch (e) { /* ignore */ }
    if (!(savedIdx >= 0 && savedIdx < p.chapters.length)) savedIdx = guessChapterIndex(p);
    select.value = String(savedIdx);
    mountSheet(body, p, savedIdx, "dialog");
    select.addEventListener("change", function () {
      var idx = parseInt(select.value, 10);
      if (!(idx >= 0 && idx < p.chapters.length)) return;
      try { localStorage.setItem("ib-learning-selected:" + p.dir, String(idx)); } catch (e) { /* ignore */ }
      mountSheet(body, p, idx, "dialog");
    });
    var closeBtn = dlg.querySelector(".ib-l-close");
    function closeDialog() {
      if (typeof dlg.close === "function") { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } }
      else dlg.removeAttribute("open");
    }
    if (closeBtn) closeBtn.addEventListener("click", closeDialog);
    dlg.addEventListener("click", function (event) {
      if (event.target === dlg) closeDialog();
    });
    if (typeof dlg.showModal === "function") { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
    else dlg.setAttribute("open", "");
  }

  function guessChapterIndex(p) {
    var text = "";
    var candidates = ["main h1", ".hero-title", ".question-title", ".stage-title", ".view-title", "h1"];
    for (var i = 0; i < candidates.length; i++) {
      var el = document.querySelector(candidates[i]);
      if (el && el.offsetParent !== null) { text = String(el.textContent || ""); break; }
    }
    if (!text) return 0;
    for (var j = 0; j < p.chapters.length; j++) {
      var title = String(p.chapters[j].title || "");
      if (!title) continue;
      if (text.indexOf(title) !== -1) return j;
      var core = title.replace(/^第\s*\d+\s*[课章站卷]\s*[·:：-]?\s*/, "").slice(0, 6);
      if (core && text.indexOf(core) !== -1) return j;
    }
    return 0;
  }

  function insertLauncher(p) {
    if (document.querySelector(".ib-l-fab")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ib-l-fab";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-label", "打开本课学习单");
    btn.innerHTML = '<span aria-hidden="true">✎</span><span>学习单</span>';
    btn.addEventListener("click", function () { openDialog(p); });
    document.body.appendChild(btn);
  }

  function initDom() {
    if (!pack || pack.kind === "commons" || !Array.isArray(pack.chapters)) return;
    var index = computePageIndex(pack);
    if (index >= 0) insertInlineSheet(pack, index);
    else insertLauncher(pack);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDom);
  else initDom();
})();
