/* ============================================================
   INTERACTIVE BOOKS · 学习闭环与间隔复习引擎
   由 tools/sync_experience.py 同步至全部书籍 assets/ib-learning.js
   - 统一保存：已阅读 / 迁移练习 / 间隔复习卡（localStorage: ib-learning-v1）
   - 显式持久化回报（失败不伪造“已保存”，提供复制/导出/重试）
   - 统一复习规则：初答错入薄弱点；提前练习不晋级，到期回忆才巩固
   - 按章节保留未提交草稿，切换章节不丢失输入
   - 为主要章节注入「先猜 → 辨析 → 示范 → 半独立 → 独立 → 回忆」学习单
   ============================================================ */
(function () {
  "use strict";
  var STORAGE_KEY = "ib-learning-v1";
  var DRAFT_KEY = "ib-learning-drafts-v1";
  var DAY = 24 * 60 * 60 * 1000;
  var MIN = 60 * 1000;
  var INTERVAL_DAYS = [1, 3, 7, 14, 30, 60, 90];
  var MERGE_MARKER = "[合并自另一份备份";
  var pack = window.IB_LEARNING_PACK || null;
  var catalog = window.IB_LEARNING_CATALOG || null;
  var memory = null;
  var drafts = {};
  var lastWrite = { ok: true, mode: "persisted", error: null };

  function now() { return Date.now(); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function isPlainObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }

  function emptyState() {
    return { version: 1, cards: {}, applications: {}, reading: {} };
  }

  function asNumber(value, fallback) {
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }

  function validKind(k) {
    return k === "initial" || k === "early" || k === "due" || k === "retry" ? k : "due";
  }

  function normalizeCard(raw) {
    var c = isPlainObject(raw) ? raw : {};
    var box = Math.max(0, Math.floor(asNumber(c.box, 0)));
    var lapses = Math.max(0, Math.floor(asNumber(c.lapses, 0)));
    var lastResult = c.lastResult === "correct" || c.lastResult === "wrong" ? c.lastResult : null;
    var weak = typeof c.weak === "boolean"
      ? c.weak
      : (lastResult === "wrong" || (lapses > 0 && box === 0));
    var history = Array.isArray(c.history) ? c.history.filter(function (item) {
      return isPlainObject(item) && isFinite(Number(item.at));
    }).map(function (item) {
      return {
        at: Number(item.at),
        correct: item.correct === true,
        kind: validKind(item.kind)
      };
    }).slice(-30) : [];
    return {
      box: box,
      due: asNumber(c.due, now()),
      lastAt: c.lastAt == null ? null : asNumber(c.lastAt, null),
      lastResult: lastResult,
      seen: c.seen === true,
      seededAt: c.seededAt == null ? null : asNumber(c.seededAt, null),
      reviews: Math.max(0, Math.floor(asNumber(c.reviews, 0))),
      lapses: lapses,
      weak: weak,
      earlyCorrects: Math.max(0, Math.floor(asNumber(c.earlyCorrects, 0))),
      lastPracticedAt: c.lastPracticedAt == null ? null : asNumber(c.lastPracticedAt, null),
      history: history
    };
  }

  function validateStateObject(raw) {
    if (!isPlainObject(raw)) return { ok: false, error: "学习数据必须是 JSON 对象" };
    if (raw.cards !== undefined && !isPlainObject(raw.cards)) return { ok: false, error: "cards 字段格式无效" };
    if (raw.applications !== undefined && !isPlainObject(raw.applications)) return { ok: false, error: "applications 字段格式无效" };
    if (raw.reading !== undefined && !isPlainObject(raw.reading)) return { ok: false, error: "reading 字段格式无效" };
    return { ok: true, error: null };
  }

  function normalizeState(raw) {
    var next = emptyState();
    if (!isPlainObject(raw)) return next;
    if (isPlainObject(raw.cards)) {
      Object.keys(raw.cards).forEach(function (key) {
        if (isPlainObject(raw.cards[key])) next.cards[key] = normalizeCard(raw.cards[key]);
      });
    }
    if (isPlainObject(raw.applications)) {
      Object.keys(raw.applications).forEach(function (key) {
        var item = raw.applications[key];
        if (!isPlainObject(item)) return;
        next.applications[key] = {
          text: String(item.text || ""),
          criteria: Array.isArray(item.criteria) ? item.criteria.map(Boolean) : [],
          at: typeof item.at === "string" ? item.at : new Date().toISOString()
        };
      });
    }
    if (isPlainObject(raw.reading)) {
      Object.keys(raw.reading).forEach(function (key) {
        var item = raw.reading[key];
        if (!item) return;
        next.reading[key] = { at: typeof item === "string" ? item : (typeof item.at === "string" ? item.at : new Date().toISOString()) };
      });
    }
    return next;
  }

  function isCardWeak(card) {
    if (!card || typeof card !== "object") return false;
    return !!(card.weak === true || card.lastResult === "wrong" || ((card.lapses || 0) > 0 && (card.box || 0) === 0));
  }

  function isCardConsolidated(card) {
    if (!card || typeof card !== "object") return false;
    return !!((card.box || 0) >= 1 && card.lastResult === "correct" && !card.weak);
  }

  function readState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw != null) {
        memory = normalizeState(raw ? JSON.parse(raw) : emptyState());
        return clone(memory);
      }
      if (memory) return clone(memory);
      memory = emptyState();
      return clone(memory);
    } catch (e) {
      return clone(memory || emptyState());
    }
  }

  function emitChange(source, persistence) {
    try {
      window.dispatchEvent(new CustomEvent("ib-learning-change", {
        detail: { source: source || "local", persistence: persistence || lastWrite }
      }));
    } catch (e) { /* very old browser */ }
  }

  function writeState(state) {
    memory = normalizeState(state);
    var serialized = JSON.stringify(memory);
    var result = { ok: false, mode: "temporary", error: null };
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
      var verify = localStorage.getItem(STORAGE_KEY);
      if (verify !== serialized) {
        throw new Error("storage_verify_mismatch");
      }
      result = { ok: true, mode: "persisted", error: null };
    } catch (e) {
      result = {
        ok: false,
        mode: "temporary",
        error: String(e && (e.name || e.message) || "storage_write_failed")
      };
    }
    lastWrite = result;
    emitChange("local", result);
    return result;
  }

  function attachPersistence(record, persistence) {
    var out = clone(record);
    out.persisted = !!(persistence && persistence.ok);
    out.storageMode = persistence ? persistence.mode : "failed";
    out.storageError = persistence ? persistence.error : "unknown";
    return out;
  }

  /* ---------- 按章节合并两个学习状态（供备份合并恢复调用，保证幂等） ---------- */
  function isoTime(iso) {
    var t = Date.parse(String(iso || ""));
    return isFinite(t) ? t : 0;
  }

  function formatShortDate(iso) {
    var t = isoTime(iso);
    if (!t) return "另一设备";
    var d = new Date(t);
    return (d.getMonth() + 1) + "/" + d.getDate();
  }

  function mergeHistory(a, b) {
    var seen = {};
    var combined = [];
    (a || []).concat(b || []).forEach(function (ev) {
      if (!isPlainObject(ev) || !isFinite(Number(ev.at))) return;
      var k = String(Number(ev.at)) + "|" + (ev.correct ? "1" : "0") + "|" + validKind(ev.kind);
      if (seen[k]) return;
      seen[k] = true;
      combined.push({ at: Number(ev.at), correct: ev.correct === true, kind: validKind(ev.kind) });
    });
    combined.sort(function (x, y) { return x.at - y.at; });
    return combined.slice(-30);
  }

  function mergeCards(localCard, incomingCard) {
    var a = normalizeCard(localCard);
    var b = normalizeCard(incomingCard);
    if (JSON.stringify(a) === JSON.stringify(b)) return { card: a, changed: false };
    var history = mergeHistory(a.history, b.history);
    var aAt = a.lastAt == null ? -1 : a.lastAt;
    var bAt = b.lastAt == null ? -1 : b.lastAt;
    var primary = aAt >= bAt ? a : b;
    var secondary = primary === a ? b : a;
    if (aAt === -1 && bAt === -1) {
      primary = a.due <= b.due ? a : b;
      secondary = primary === a ? b : a;
    }
    var dueReviewsInHistory = history.filter(function (ev) { return ev.kind !== "initial" && ev.kind !== "early"; }).length;
    var lapsesInHistory = history.filter(function (ev) { return !ev.correct; }).length;
    var earlyInHistory = history.filter(function (ev) { return ev.correct && ev.kind === "early"; }).length;
    var seededCandidates = [a.seededAt, b.seededAt].filter(function (v) { return typeof v === "number" && isFinite(v); });
    var practicedCandidates = [a.lastPracticedAt, b.lastPracticedAt].filter(function (v) { return typeof v === "number" && isFinite(v); });
    var merged = {
      box: primary.box,
      due: primary.due,
      lastAt: primary.lastAt != null ? primary.lastAt : secondary.lastAt,
      lastResult: primary.lastResult != null ? primary.lastResult : secondary.lastResult,
      seen: a.seen || b.seen,
      seededAt: seededCandidates.length ? Math.min.apply(null, seededCandidates) : null,
      reviews: Math.max(a.reviews, b.reviews, dueReviewsInHistory),
      lapses: Math.max(a.lapses, b.lapses, lapsesInHistory),
      weak: primary.lastAt != null ? primary.weak : (a.weak || b.weak),
      earlyCorrects: Math.max(a.earlyCorrects || 0, b.earlyCorrects || 0, earlyInHistory),
      lastPracticedAt: practicedCandidates.length ? Math.max.apply(null, practicedCandidates) : null,
      history: history
    };
    return { card: merged, changed: JSON.stringify(a) !== JSON.stringify(merged) };
  }

  function mergeCriteria(a, b) {
    var len = Math.max(Array.isArray(a) ? a.length : 0, Array.isArray(b) ? b.length : 0);
    var out = [];
    for (var i = 0; i < len; i++) out.push(!!((a && a[i]) || (b && b[i])));
    return out;
  }

  function mergeStates(localRaw, incomingRaw) {
    var local = normalizeState(localRaw);
    var incoming = normalizeState(incomingRaw);
    var out = clone(local);
    var conflicts = [];
    var stats = {
      cardsAdded: 0,
      cardsMerged: 0,
      readingAdded: 0,
      appsAdded: 0,
      appsConflicts: 0
    };

    Object.keys(incoming.cards).forEach(function (id) {
      if (!out.cards[id]) {
        out.cards[id] = clone(incoming.cards[id]);
        stats.cardsAdded += 1;
      } else {
        var res = mergeCards(out.cards[id], incoming.cards[id]);
        out.cards[id] = res.card;
        if (res.changed) stats.cardsMerged += 1;
      }
    });

    Object.keys(incoming.reading).forEach(function (key) {
      if (!out.reading[key]) {
        out.reading[key] = clone(incoming.reading[key]);
        stats.readingAdded += 1;
      } else {
        var lt = isoTime(out.reading[key].at);
        var rt = isoTime(incoming.reading[key].at);
        if (rt && (!lt || rt < lt)) out.reading[key] = clone(incoming.reading[key]);
      }
    });

    Object.keys(incoming.applications).forEach(function (key) {
      var inc = incoming.applications[key];
      if (!out.applications[key]) {
        out.applications[key] = clone(inc);
        stats.appsAdded += 1;
        return;
      }
      var cur = out.applications[key];
      var a = String(cur.text || "").trim();
      var b = String(inc.text || "").trim();
      var newerAt = isoTime(inc.at) > isoTime(cur.at) ? inc.at : cur.at;
      var mergedCrit = mergeCriteria(cur.criteria, inc.criteria);
      if (!b || a === b || a.indexOf(b) !== -1) {
        out.applications[key] = { text: a || b, criteria: mergedCrit, at: newerAt };
      } else if (!a || b.indexOf(a) !== -1) {
        out.applications[key] = { text: b, criteria: mergedCrit, at: newerAt };
      } else {
        var tag = MERGE_MARKER + " · " + formatShortDate(inc.at) + "]";
        out.applications[key] = {
          text: a + "\n\n---\n" + tag + "\n" + b,
          criteria: mergedCrit,
          at: newerAt
        };
        stats.appsConflicts += 1;
        conflicts.push({
          key: key,
          kind: "application",
          localAt: cur.at,
          incomingAt: inc.at
        });
      }
    });

    return { state: out, conflicts: conflicts, stats: stats };
  }

  /* ---------- 按章节草稿保护（内存 + sessionStorage 尽力留存） ---------- */
  function loadDraftsFromSession() {
    try {
      var raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (isPlainObject(parsed)) {
        Object.keys(parsed).forEach(function (k) {
          if (isPlainObject(parsed[k]) && !drafts[k]) drafts[k] = parsed[k];
        });
      }
    } catch (e) { /* ignore */ }
  }

  function persistDraftsToSession() {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch (e) { /* ignore */ }
  }

  function setDraft(dir, chapterId, text, criteria) {
    var key = dir + "#" + chapterId;
    drafts[key] = {
      text: String(text == null ? "" : text),
      criteria: Array.isArray(criteria) ? criteria.map(Boolean) : []
    };
    persistDraftsToSession();
  }

  function getDraft(dir, chapterId) {
    loadDraftsFromSession();
    var key = dir + "#" + chapterId;
    return drafts[key] ? clone(drafts[key]) : null;
  }

  function clearDraft(dir, chapterId) {
    var key = dir + "#" + chapterId;
    delete drafts[key];
    persistDraftsToSession();
  }

  loadDraftsFromSession();

  /* ---------- 间隔复习核心调度 ---------- */
  function dueForBox(box) {
    var idx = Math.min(Math.max(0, box), INTERVAL_DAYS.length - 1);
    return INTERVAL_DAYS[idx] * DAY;
  }

  function seededCard(dueAt) {
    var t = now();
    return {
      box: 0,
      due: dueAt,
      lastAt: null,
      lastResult: null,
      seen: true,
      seededAt: t,
      reviews: 0,
      lapses: 0,
      weak: false,
      earlyCorrects: 0,
      lastPracticedAt: null,
      history: []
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
    var existing = st.cards[cardId] ? normalizeCard(st.cards[cardId]) : null;
    if (!correct) {
      /* 初答错：记入错题与薄弱点，10 分钟后可重测，且降回未巩固 */
      var cWrong = existing || seededCard(t + 10 * MIN);
      cWrong.box = 0;
      cWrong.due = t + 10 * MIN;
      cWrong.seen = true;
      cWrong.seededAt = cWrong.seededAt || t;
      cWrong.lastAt = t;
      cWrong.lastResult = "wrong";
      cWrong.weak = true;
      cWrong.lapses = (cWrong.lapses || 0) + 1;
      cWrong.history = (cWrong.history || []).concat([{ at: t, correct: false, kind: "initial" }]).slice(-30);
      st.cards[cardId] = cWrong;
    } else if (!existing) {
      /* 初次答对：排到次日检验，不直接计为已巩固 */
      var cFresh = seededCard(t + DAY);
      cFresh.history = [{ at: t, correct: true, kind: "initial" }];
      st.cards[cardId] = cFresh;
    } else {
      /* 已有卡片：若刚答错过（weak），不因当场改选而清除薄弱点或直接晋级 */
      existing.seen = true;
      existing.seededAt = existing.seededAt || t;
      if (existing.weak) {
        existing.lastPracticedAt = t;
        existing.due = Math.max(existing.due, t + 10 * MIN);
        existing.history = (existing.history || []).concat([{ at: t, correct: true, kind: "early" }]).slice(-30);
      } else if ((existing.reviews || 0) === 0 && existing.box === 0) {
        existing.due = Math.max(existing.due, t + DAY);
        existing.history = (existing.history || []).concat([{ at: t, correct: true, kind: "initial" }]).slice(-30);
      }
      st.cards[cardId] = existing;
    }
    var wr = writeState(st);
    return attachPersistence(st.cards[cardId], wr);
  }

  function grade(cardId, correct) {
    var st = readState();
    var t = now();
    var existing = st.cards[cardId] ? normalizeCard(st.cards[cardId]) : null;
    var wasSeen = !!(existing && existing.seen);
    var priorReviews = existing ? (existing.reviews || 0) : 0;
    var priorResult = existing ? existing.lastResult : null;
    var isDue = !!(existing && wasSeen && existing.due <= t);
    var c = existing || {
      box: 0, due: t, lastAt: null, lastResult: null, seen: false,
      seededAt: null, reviews: 0, lapses: 0, weak: false,
      earlyCorrects: 0, lastPracticedAt: null, history: []
    };
    var outcome = "lapsed";

    if (correct) {
      if (!wasSeen) {
        /* 第一次接触就答对：先排到明天，不冒充「间隔后仍记得」 */
        c.box = 0;
        c.due = t + DAY;
        c.lastResult = "correct";
        c.weak = false;
        c.reviews = priorReviews + 1;
        c.earlyCorrects = (c.earlyCorrects || 0) + 1;
        c.lastPracticedAt = t;
        c.lastAt = t;
        c.history = (c.history || []).concat([{ at: t, correct: true, kind: "initial" }]).slice(-30);
        outcome = "seeded";
      } else if (!isDue) {
        /* 提前练习（未到复习时间）：仅记练习次数，不晋级、不延后排期、不消除薄弱点 */
        c.earlyCorrects = (c.earlyCorrects || 0) + 1;
        c.lastPracticedAt = t;
        c.lastAt = t;
        c.history = (c.history || []).concat([{ at: t, correct: true, kind: "early" }]).slice(-30);
        outcome = "early";
      } else if (c.weak || priorResult === "wrong") {
        /* 曾答错且已过间隔期：先回到明天的一档，下次到期再答对才计为已巩固 */
        c.box = 0;
        c.due = t + DAY;
        c.weak = false;
        c.lastResult = "correct";
        c.reviews = priorReviews + 1;
        c.lastAt = t;
        c.history = (c.history || []).concat([{ at: t, correct: true, kind: "due" }]).slice(-30);
        outcome = "recovered";
      } else {
        /* 已过间隔期的正式回忆正确 → 晋级并拉长间隔 */
        c.box = Math.min(INTERVAL_DAYS.length - 1, Math.max(1, c.box + 1));
        c.due = t + dueForBox(c.box);
        c.weak = false;
        c.lastResult = "correct";
        c.reviews = priorReviews + 1;
        c.lastAt = t;
        c.history = (c.history || []).concat([{ at: t, correct: true, kind: "due" }]).slice(-30);
        outcome = "promoted";
      }
    } else {
      c.box = 0;
      c.due = t + 10 * MIN;
      c.lapses = (c.lapses || 0) + 1;
      c.weak = true;
      c.lastResult = "wrong";
      c.reviews = priorReviews + 1;
      c.lastAt = t;
      c.history = (c.history || []).concat([{ at: t, correct: false, kind: isDue ? "due" : "early" }]).slice(-30);
      outcome = "lapsed";
    }
    c.seen = true;
    if (!c.seededAt) c.seededAt = t;
    st.cards[cardId] = c;
    var wr = writeState(st);
    var out = attachPersistence(c, wr);
    out.outcome = outcome;
    out.wasDue = isDue;
    return out;
  }

  /* 返回 { cardId, created }：created 表示本次调用新建了复习卡（已有卡则保留原排期不动） */
  function ensureCard(st, dir, chapterId, t) {
    var cardId = chapterIdForCard(dir, chapterId, "");
    var created = false;
    if (cardId && !st.cards[cardId]) {
      st.cards[cardId] = seededCard(t + DAY);
      created = true;
    }
    return { cardId: cardId, created: created };
  }

  function markRead(dir, chapterId) {
    var st = readState();
    var key = dir + "#" + chapterId;
    var t = now();
    if (!st.reading[key]) st.reading[key] = { at: new Date(t).toISOString() };
    var ensured = ensureCard(st, dir, chapterId, t);
    var wr = writeState(st);
    var out = attachPersistence(st.reading[key], wr);
    out.card = ensured.cardId && st.cards[ensured.cardId] ? clone(st.cards[ensured.cardId]) : null;
    out.cardCreated = ensured.created;
    return out;
  }

  function saveApplication(dir, chapterId, payload) {
    var st = readState();
    var key = dir + "#" + chapterId;
    var t = now();
    var data = isPlainObject(payload) ? payload : {};
    var rec = {
      text: String(data.text || ""),
      criteria: Array.isArray(data.criteria) ? data.criteria.map(Boolean) : [],
      at: new Date(t).toISOString()
    };
    st.applications[key] = rec;
    /* 两类书提交练习后均检查复习卡：缺卡则建卡，已有卡保留原到期时间 */
    var ensured = ensureCard(st, dir, chapterId, t);
    var wr = writeState(st);
    if (wr.ok) clearDraft(dir, chapterId);
    var out = attachPersistence(rec, wr);
    out.card = ensured.cardId && st.cards[ensured.cardId] ? clone(st.cards[ensured.cardId]) : null;
    out.cardCreated = ensured.created;
    return out;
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
      consolidated: isCardConsolidated(c),
      weak: isCardWeak(c),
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

  /* 统一复习排期提示文案：完全由 card.due / 卡片状态推导，不写死固定当天数 */
  function cardScheduleHint(card, created) {
    if (!card || typeof card !== "object" || !isFinite(Number(card.due))) {
      return "复习排期已在复习中心记录，到期即可检验。";
    }
    var due = formatDue(card);
    var weak = isCardWeak(card);
    if (created) {
      return "已新建复习卡：下次复习 " + due + (weak ? "（待加强）" : "") + "。";
    }
    if (weak) {
      return "保留原复习排期：" + due + "（待加强）。";
    }
    if (isCardConsolidated(card)) {
      return "保留原复习排期：" + due + "（已巩固，到期再检验）。";
    }
    if (card.seen) {
      return "保留原复习排期：" + due + "。";
    }
    return "复习卡保留原排期：" + due + "，到复习中心再检验。";
  }

  function copyPlainText(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var el = document.createElement("textarea");
      el.value = text;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(el);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function downloadTextFile(filename, content) {
    try {
      var blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) {
      return false;
    }
  }

  window.IBLearning = {
    key: STORAGE_KEY,
    getState: readState,
    getCard: function (cardId) { return readState().cards[cardId] || null; },
    getLastWrite: function () { return clone(lastWrite); },
    isCardWeak: isCardWeak,
    isCardConsolidated: isCardConsolidated,
    validateStateObject: validateStateObject,
    mergeStates: mergeStates,
    noteInitialAttempt: noteInitialAttempt,
    grade: grade,
    markRead: markRead,
    saveApplication: saveApplication,
    getApplication: getApplication,
    getChapterStatus: getChapterStatus,
    getDraft: getDraft,
    setDraft: setDraft,
    clearDraft: clearDraft,
    dueText: dueText,
    formatDue: formatDue,
    cardScheduleHint: cardScheduleHint,
    copyPlainText: copyPlainText,
    downloadTextFile: downloadTextFile
  };

  window.addEventListener("storage", function (event) {
    if (event.key !== STORAGE_KEY) return;
    try {
      memory = normalizeState(event.newValue ? JSON.parse(event.newValue) : emptyState());
    } catch (e) { /* ignore malformed storage event */ }
    emitChange("storage");
  });

  /* ---------- DOM 注入（仅深度教程；通识精读由构建器直接输出完整学习循环） ---------- */
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function stripPrefix(text, regex) {
    return String(text == null ? "" : text).replace(regex, "").trim();
  }

  function formatSaved(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "已保存";
      return "已保存 · " + (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
    } catch (e) { return "已保存"; }
  }

  function sheetHtml(ch, index, p, uid, saved, draft) {
    var opening = ch.opening || {};
    var choices = Array.isArray(opening.choices) ? opening.choices : [];
    var compare = ch.compare || {};
    var practice = ch.practice || {};
    var criteria = Array.isArray(practice.criteria) ? practice.criteria : [];
    var retrieval = ch.retrieval || {};
    var read = getChapterStatus(p.dir, ch.id, ch.cardId).read;
    var activeText = draft ? draft.text : (saved ? saved.text : "");
    var activeCriteria = draft ? draft.criteria : (saved && Array.isArray(saved.criteria) ? saved.criteria : []);
    var evidence = Array.isArray(p.evidence) ? p.evidence : [];
    var plainText = stripPrefix(ch.plain, /^一句话先看懂[：:]\s*/);
    var demoText = stripPrefix(practice.demo, /^完整示范[：:]\s*/);
    var guidedText = stripPrefix(practice.guided, /^半独立练习[：:]\s*/);
    var transferText = stripPrefix(practice.transfer, /^独立挑战[：:]\s*/);

    var cards = [];
    choices.forEach(function (label, i) {
      cards.push('<button type="button" class="ib-l-choice" data-pick="' + i + '" aria-pressed="false">' + esc(label) + "</button>");
    });
    var checks = [];
    criteria.forEach(function (criterion, i) {
      checks.push(
        '<label class="ib-l-check"><input type="checkbox" data-criterion="' + i + '"' + (activeCriteria[i] ? " checked" : "") + "><span>" + esc(criterion) + "</span></label>"
      );
    });
    var ev = evidence.map(function (item) {
      return "<li><b>" + esc(item.kind) + "：</b>" + esc(item.text) + "</li>";
    }).join("");
    var initialStatus = draft
      ? "已保留未提交草稿（切换章节不丢失），写完后请点击保存。"
      : (saved ? formatSaved(saved.at) + "，仍可修改后重新保存。" : "");
    return (
      '<div class="ib-l-head">' +
        '<div class="ib-l-head-main">' +
          '<span class="ib-l-progress">' + (index + 1) + " / " + (p.chapterCount || p.chapters.length) + " · 本课学习单</span>" +
          '<span class="ib-l-chapter-title" data-sheet-chapter-title>第 ' + (index + 1) + " 章 · " + esc(ch.title || ch.id) + "</span>" +
        "</div>" +
        '<div class="ib-l-head-actions">' +
          '<button type="button" class="ib-l-read-btn' + (read ? " is-read" : "") + '" data-mark-read>' + (read ? "✓ 已读" : "标记本课已读") + "</button>" +
          '<p class="ib-l-read-status" data-read-status role="status" hidden></p>' +
        "</div>" +
      "</div>" +
      '<div class="ib-l-opening">' +
        '<p class="ib-l-kicker">凭直觉选一项，这题不计分</p>' +
        '<h3 class="ib-l-question">' + esc(opening.question) + "</h3>" +
        '<div class="ib-l-choices" role="group" aria-label="凭直觉选一项，不计分">' + cards.join("") + "</div>" +
        '<div class="ib-l-reveal" hidden><p>' + esc(opening.reveal) + '</p><p class="ib-l-plain"><b>要点：</b>' + esc(plainText) + "</p></div>" +
      "</div>" +
      '<div class="ib-l-card ib-l-compare">' +
        '<p class="ib-l-kicker">对比下面两个例子</p>' +
        '<div class="ib-l-compare-grid">' +
          '<div class="ib-l-case"><span class="ib-l-tag">' + esc(compare.aLabel) + "</span><p>" + esc(compare.aCase) + "</p></div>" +
          '<div class="ib-l-case"><span class="ib-l-tag">' + esc(compare.bLabel) + "</span><p>" + esc(compare.bCase) + "</p></div>" +
        "</div>" +
        '<button type="button" class="ib-l-link" data-compare-toggle aria-expanded="false">看看两者差在哪儿</button>' +
        '<p class="ib-l-distinction" hidden>' + esc(compare.distinction) + "</p>" +
      "</div>" +
      '<div class="ib-l-practice">' +
        '<div class="ib-l-step"><span class="ib-l-stepno">1</span><div><h4>先看示范</h4><p>' + esc(demoText) + "</p></div></div>" +
        '<div class="ib-l-step"><span class="ib-l-stepno">2</span><div><h4>跟着提示想一想</h4><p>' + esc(guidedText) + "</p>" +
          '<details class="ib-l-sub"><summary>想好后，看看参考答案</summary><p>' + esc(practice.guidedReference) + "</p></details></div></div>" +
        '<div class="ib-l-step"><span class="ib-l-stepno">3</span><div><h4>换个情境，自己试试</h4><p>' + esc(transferText) + "</p>" +
          '<label class="ib-l-sr" for="ib-l-transfer-' + uid + '">我的独立判断</label>' +
          '<textarea class="ib-l-textarea" id="ib-l-transfer-' + uid + '" data-transfer rows="3" aria-describedby="ib-l-rule-' + uid + '" placeholder="先写判断，再写理由和成立条件……">' + esc(activeText) + "</textarea>" +
          '<p class="ib-l-rule-hint" id="ib-l-rule-' + uid + '" data-apply-rule-hint>至少 20 字，保存前请勾选一项自检内容。<span class="ib-l-rule-count" data-apply-count></span></p>' +
          '<fieldset class="ib-l-criteria"><legend>对照你的回答，至少勾选符合的一项。</legend>' + checks.join("") + "</fieldset>" +
          '<div class="ib-l-actions"><button type="button" class="ib-l-btn" data-save-transfer>保存我的判断</button>' +
          '<button type="button" class="ib-l-link" data-ref-toggle aria-expanded="false">对照参考思路</button></div>' +
          '<p class="ib-l-status" data-transfer-status role="status">' + esc(initialStatus) + "</p>" +
          '<div class="ib-l-recovery" data-transfer-recovery hidden>' +
            '<button type="button" class="ib-l-mini-btn" data-recover="copy">复制内容</button>' +
            '<button type="button" class="ib-l-mini-btn" data-recover="export">导出 .txt</button>' +
            '<button type="button" class="ib-l-mini-btn" data-recover="retry">重试保存</button>' +
          "</div>" +
          '<div class="ib-l-reference" data-ref hidden><b>参考思路：</b>' + esc(practice.transferReference) + "</div>" +
        "</div></div>" +
      "</div>" +
      '<div class="ib-l-recall">' +
        '<p class="ib-l-kicker">先不看原文，试着回答</p>' +
        '<p class="ib-l-recall-q">' + esc(retrieval.q) + "</p>" +
        '<div class="ib-l-actions"><button type="button" class="ib-l-link" data-answer-toggle aria-expanded="false">查看要点</button></div>' +
        '<div class="ib-l-answer" data-answer hidden><p>' + esc(retrieval.a) + "</p>" +
          '<p class="ib-l-note">对照要点，选出刚才的作答情况。到期复习时答对，才算“已巩固”。提前答对只做记录，没答上来会提前复习。</p>' +
          '<div class="ib-l-actions"><button type="button" class="ib-l-btn" data-rate="correct">我答对了</button>' +
          '<button type="button" class="ib-l-link" data-rate="wrong">没答上来</button></div>' +
          '<p class="ib-l-status" data-rate-status role="status"></p>' +
        "</div>" +
      "</div>" +
      '<details class="ib-l-evidence"><summary>作者主张、依据与适用边界</summary><ul>' + ev + "</ul></details>"
    );
  }

  function gradeMessage(card, correct) {
    if (!card.persisted) {
      return "本次记录写入本机存储失败（仅暂存当前页面内存，刷新后会丢失），请清理空间后重试。";
    }
    if (!correct) {
      return "已记录：这次没答上来，已加入错题与薄弱点。下次复习：" + formatDue(card) + "。";
    }
    if (card.outcome === "early") {
      return "已记录本次提前练习（未到复习时间，暂不计入已巩固）。原定复习时间仍是：" + formatDue(card) + "。";
    }
    if (card.outcome === "seeded") {
      return "第一次就答对了！明天复习时再答对，就算“已巩固”。下次复习：" + formatDue(card) + "。";
    }
    if (card.outcome === "recovered") {
      return "这次答对了，已从薄弱点中移除。明天复习时再答对，就算“已巩固”。下次复习：" + formatDue(card) + "。";
    }
    return "复习时又答对了，这道题已标为“已巩固”。下次复习：" + formatDue(card) + "。";
  }

  function mountSheet(container, p, index, uid) {
    var ch = p.chapters[index];
    if (!ch) return;
    var saved = getApplication(p.dir, ch.id);
    var draft = getDraft(p.dir, ch.id);
    container.innerHTML = sheetHtml(ch, index, p, uid, saved, draft);
    /* 每次渲染（含弹层内切换章节）立即回到顶部，避免停留在上一章的滚动位置 */
    try { container.scrollTop = 0; } catch (e) { /* ignore */ }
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
        compareBtn.textContent = show ? "收起对比说明" : "看看两者差在哪儿";
      });
    }
    var transfer = container.querySelector("[data-transfer]");
    var savedChecks = Array.prototype.slice.call(container.querySelectorAll("[data-criterion]"));
    var saveBtn = container.querySelector("[data-save-transfer]");
    var refBtn = container.querySelector("[data-ref-toggle]");
    var ref = container.querySelector("[data-ref]");
    var transferStatus = container.querySelector("[data-transfer-status]");
    var recoveryBox = container.querySelector("[data-transfer-recovery]");
    var readBtn = container.querySelector("[data-mark-read]");
    var readStatus = container.querySelector("[data-read-status]");
    var rateStatus = container.querySelector("[data-rate-status]");
    var ruleHint = container.querySelector("[data-apply-rule-hint]");
    var applyCount = container.querySelector("[data-apply-count]");

    function setStatus(el, text, tone) {
      if (!el) return;
      el.className = "ib-l-status" + (tone ? " is-" + tone : "");
      el.textContent = text;
    }
    /* 已读按钮旁的状态提示：独立于下方应用练习的 transferStatus，避免互相污染 */
    function setReadStatus(text, tone) {
      if (!readStatus) return;
      readStatus.className = "ib-l-read-status" + (tone ? " is-" + tone : "");
      readStatus.textContent = text;
      readStatus.hidden = !text;
    }
    /* 应用练习前置规则：提交前即显示 20 字与勾选要求，并随输入实时反馈字数 */
    function updateApplyRule() {
      var len = transfer ? transfer.value.trim().length : 0;
      var anyChecked = savedChecks.some(function (c) { return c.checked; });
      if (ruleHint) {
        var phrase = "至少 20 字，保存前请勾选一项自检内容。";
        var rest = ruleHint.textContent || "";
        var text = phrase + rest.replace(phrase, "");
        if (ruleHint.textContent !== text) ruleHint.textContent = text;
        ruleHint.classList.toggle("is-ready", len >= 20 && anyChecked);
      }
      if (applyCount) {
        applyCount.className = "ib-l-rule-count" + (len >= 20 ? " is-ok" : " is-short");
        applyCount.textContent = len >= 20
          ? "已写 " + len + " 字（达标）"
          : "已写 " + len + " / 20 字";
      }
    }
    function updateReadButton() {
      if (!readBtn) return;
      var isRead = getChapterStatus(p.dir, ch.id, ch.cardId).read;
      readBtn.classList.toggle("is-read", isRead);
      readBtn.textContent = isRead ? "✓ 已读" : "标记本课已读";
    }
    function syncDraft() {
      if (!transfer) return;
      setDraft(p.dir, ch.id, transfer.value, savedChecks.map(function (c) { return c.checked; }));
    }

    if (readBtn) {
      readBtn.addEventListener("click", function () {
        var rec = markRead(p.dir, ch.id);
        updateReadButton();
        if (rec.persisted) {
          setReadStatus("已记下本课已读。" + cardScheduleHint(rec.card, rec.cardCreated), "ok");
        } else {
          setReadStatus("写入本机存储失败：已读状态仅暂存当前页面，刷新后会丢失。", "bad");
        }
      });
    }
    if (transfer) {
      transfer.addEventListener("input", function () {
        syncDraft();
        if (recoveryBox) recoveryBox.hidden = true;
        updateApplyRule();
        setStatus(transferStatus, "有未保存的修改（已保留草稿）。", "");
      });
    }
    savedChecks.forEach(function (c) {
      c.addEventListener("change", function () {
        syncDraft();
        updateApplyRule();
        setStatus(transferStatus, "有未保存的修改（已保留草稿）。", "");
      });
    });
    updateApplyRule();

    function doSaveTransfer() {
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
      var crit = savedChecks.map(function (c) { return c.checked; });
      var rec = saveApplication(p.dir, ch.id, { text: text, criteria: crit });
      if (!rec.persisted) {
        setDraft(p.dir, ch.id, transfer ? transfer.value : text, crit);
        if (recoveryBox) recoveryBox.hidden = false;
        setStatus(transferStatus, "写入本机存储失败（未持久保存）：你的内容已保留在输入框，请先复制、导出或重试。", "bad");
        return;
      }
      var readRec = markRead(p.dir, ch.id);
      updateReadButton();
      if (recoveryBox) recoveryBox.hidden = true;
      if (readRec && !readRec.persisted) {
        setStatus(transferStatus, "已保存应用练习，但没能标记为已读。请稍后重试。", "bad");
      } else {
        setStatus(transferStatus, formatSaved(rec.at) + "。" + cardScheduleHint(rec.card || (readRec && readRec.card), !!rec.cardCreated) + "到期到复习中心再检验。", "ok");
      }
    }

    if (saveBtn) saveBtn.addEventListener("click", doSaveTransfer);
    if (recoveryBox) {
      Array.prototype.slice.call(recoveryBox.querySelectorAll("[data-recover]")).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var act = btn.getAttribute("data-recover");
          var text = transfer ? transfer.value : "";
          if (act === "copy") {
            copyPlainText(text).then(function (ok) {
              setStatus(transferStatus, ok ? "已复制到剪贴板，可粘贴保存后再试。" : "未能自动复制，请手动全选输入框内容复制。", ok ? "ok" : "bad");
            });
          } else if (act === "export") {
            var header = "《" + (p.name || p.dir) + "》 · " + (ch.title || ch.id) + "\n\n";
            var ok = downloadTextFile((p.name || "note") + "-" + ch.id + ".txt", header + text + "\n");
            setStatus(transferStatus, ok ? "已导出为 .txt 文件。" : "当前环境无法下载文件，请点击复制内容。", ok ? "ok" : "bad");
          } else if (act === "retry") {
            doSaveTransfer();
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
    var answerBtn = container.querySelector("[data-answer-toggle]");
    var answer = container.querySelector("[data-answer]");
    if (answerBtn && answer) {
      answerBtn.addEventListener("click", function () {
        var show = answer.hidden;
        answer.hidden = !show;
        answerBtn.setAttribute("aria-expanded", show ? "true" : "false");
        answerBtn.textContent = show ? "收起要点" : "查看要点";
        answerBtn.hidden = show;
      });
    }
    var rateBtns = Array.prototype.slice.call(container.querySelectorAll("[data-rate]"));
    rateBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var correct = btn.getAttribute("data-rate") === "correct";
        var card = grade(ch.cardId, correct);
        if (card.persisted) {
          rateBtns.forEach(function (other) { other.disabled = true; });
        }
        setStatus(rateStatus, gradeMessage(card, correct), (card.persisted && correct) ? "ok" : "bad");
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
      '<span class="ib-l-summary-stages">对比例子，练习判断，回忆要点</span></summary>' +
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

  /* 精确解析 URL hash 中的章节路由：命中返回 0..n-1 的章节下标，否则返回 -1。
     覆盖：统计学习方法 #/ch/N、非暴力沟通等 #lab/N、学会提问 #lenses/mNN、大问题 #qN。
     注意上述书切章使用 history.replaceState（不触发 hashchange），因此每次打开弹窗都必须重新调用本函数。 */
  function routeChapterIndex(p) {
    if (!p || !Array.isArray(p.chapters) || !p.chapters.length) return -1;
    var h = "";
    try { h = String(location.hash || ""); } catch (e) { h = ""; }
    var m = h.match(/^#\/?ch\/(\d+)(?=$|\/|\?)/i);
    var n = -1;
    if (m) {
      n = parseInt(m[1], 10);
    } else if ((m = h.match(/^#\/?lab\/(\d+)(?=$|\/|\?)/i))) {
      /* #lab/N 为 1 起始的站序 */
      n = parseInt(m[1], 10);
    } else if ((m = h.match(/^#\/?lenses\/m(\d+)(?=$|\/|\?)/i))) {
      /* 学会提问 #lenses/m01 → 第 1 个模块 */
      n = parseInt(m[1], 10);
    } else if ((m = h.match(/^#\/?q(\d+)(?=$|\/|\?)/i))) {
      /* 大问题 #q1 → 第 1 问 */
      n = parseInt(m[1], 10);
    }
    if (n >= 1 && n <= p.chapters.length) return n - 1;
    return -1;
  }

  function guessChapterIndex(p) {
    /* 路由已由 routeChapterIndex 处理；此处仅做 DOM 兜底 */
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

  /* 章节下拉中当前学习单与正文路由的同步提示（仅在正文处于明确章节路由时显示） */
  function syncRouteNotice(p, activeIdx, routeIdx, notice, how) {
    if (!notice) return;
    var hasRoute = routeIdx >= 0 && routeIdx < p.chapters.length;
    var strayed = hasRoute && activeIdx !== routeIdx;
    var text = "";
    if (hasRoute) {
      var activeNo = activeIdx + 1;
      var routeNo = routeIdx + 1;
      var routeCh = p.chapters[routeIdx] || {};
      var activeCh = p.chapters[activeIdx] || {};
      text = strayed
        ? "当前查看：第 " + activeNo + " 章 · " + (activeCh.title || activeCh.id) + "（正文在第 " + routeNo + " 章 · " + (routeCh.title || routeCh.id) + "）"
        : "与正文同步：第 " + routeNo + " 章 · " + (routeCh.title || routeCh.id);
    }
    notice.textContent = "";
    if (!text) { notice.hidden = true; return; }
    notice.hidden = false;
    notice.className = "ib-l-route-notice" + (strayed ? " is-strayed" : " is-synced");
    var span = document.createElement("span");
    span.textContent = text;
    notice.appendChild(span);
    if (strayed) {
      var back = document.createElement("button");
      back.type = "button";
      back.className = "ib-l-link ib-l-route-back";
      back.setAttribute("data-back-to-route", "");
      back.textContent = "切回正文第 " + (routeIdx + 1) + " 章";
      back.addEventListener("click", function () { if (typeof how === "function") how(routeIdx); });
      notice.appendChild(back);
    }
  }

  function openDialog(p) {
    /* 每次打开（含复用已有 #ib-learn-dialog）都重新计算正文路由章节：replaceState 不会触发 hashchange */
    function routeIdxNow() { return routeChapterIndex(p); }

    var existing = document.getElementById("ib-learn-dialog");
    if (existing && existing.__iblOpen) {
      existing.__iblOpen(routeIdxNow());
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
        '<select id="ib-l-chapter-select" class="ib-l-select">' + options + "</select>" +
        '<p class="ib-l-route-notice" data-sheet-route-notice role="status" hidden></p></div>' +
        '<button type="button" class="ib-l-close" aria-label="关闭学习单">✕</button>' +
      "</div>" +
      '<div class="ib-l-dialog-body"></div>';
    document.body.appendChild(dlg);
    var select = dlg.querySelector(".ib-l-select");
    var body = dlg.querySelector(".ib-l-dialog-body");
    var notice = dlg.querySelector("[data-sheet-route-notice]");
    var activeIdx = -1;

    function readSavedIdx() {
      var savedIdx = NaN;
      try { savedIdx = parseInt(localStorage.getItem("ib-learning-selected:" + p.dir), 10); } catch (e) { /* ignore */ }
      if (!(savedIdx >= 0 && savedIdx < p.chapters.length)) savedIdx = guessChapterIndex(p);
      return savedIdx;
    }
    function rememberIdx(idx) {
      try { localStorage.setItem("ib-learning-selected:" + p.dir, String(idx)); } catch (e) { /* ignore */ }
    }
    /* 切换/打开前先保存当前正在编辑章的草稿，保证未提交输入不丢失 */
    function saveCurrentDraft() {
      var prevCh = p.chapters[activeIdx];
      if (!prevCh) return;
      var prevTa = body.querySelector("[data-transfer]");
      var prevChecks = Array.prototype.slice.call(body.querySelectorAll("[data-criterion]"));
      if (!prevTa) return;
      var prevSaved = getApplication(p.dir, prevCh.id);
      var prevText = prevTa.value;
      var prevCrit = prevChecks.map(function (c) { return c.checked; });
      var differs = prevSaved
        ? (prevText !== String(prevSaved.text || "") || JSON.stringify(prevCrit) !== JSON.stringify(prevSaved.criteria || []))
        : (prevText.trim().length > 0 || prevCrit.some(Boolean));
      if (differs) setDraft(p.dir, prevCh.id, prevText, prevCrit);
    }
    function mount(idx, routeIdx) {
      if (!(idx >= 0 && idx < p.chapters.length)) return;
      activeIdx = idx;
      select.value = String(idx);
      mountSheet(body, p, idx, "dialog");
      try { body.scrollTop = 0; } catch (e) { /* ignore */ }
      syncRouteNotice(p, idx, routeIdx, notice, function (target) {
        rememberIdx(target);
        mount(target, routeIdxNow());
      });
    }
    function openAt(routeIdx) {
      if (activeIdx >= 0) saveCurrentDraft();
      /* 正文处于明确章节路由时强制同步到正文；仅首页/封面（routeIdx < 0）回退到已记忆或 DOM 兜底 */
      var target = routeIdx >= 0 ? routeIdx : readSavedIdx();
      rememberIdx(target);
      mount(target, routeIdx);
      if (!dlg.open) {
        if (typeof dlg.showModal === "function") { try { dlg.showModal(); } catch (e) { dlg.setAttribute("open", ""); } }
        else dlg.setAttribute("open", "");
      }
    }

    select.addEventListener("change", function () {
      var idx = parseInt(select.value, 10);
      if (!(idx >= 0 && idx < p.chapters.length)) return;
      saveCurrentDraft();
      rememberIdx(idx);
      mount(idx, routeIdxNow());
    });
    var closeBtn = dlg.querySelector(".ib-l-close");
    function closeDialog() {
      saveCurrentDraft();
      if (typeof dlg.close === "function") { try { dlg.close(); } catch (e) { dlg.removeAttribute("open"); } }
      else dlg.removeAttribute("open");
    }
    if (closeBtn) closeBtn.addEventListener("click", closeDialog);
    dlg.addEventListener("click", function (event) {
      if (event.target === dlg) closeDialog();
    });
    dlg.__iblOpen = openAt;
    openAt(routeIdxNow());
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
