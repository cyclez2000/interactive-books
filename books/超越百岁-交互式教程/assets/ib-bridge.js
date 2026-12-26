/* ============================================================
   INTERACTIVE BOOKS · 全站体验桥接
   1. 统一全局夜读（ib-theme）与各书本地主题键
   2. 补齐「← 书房总览」返回入口
   3. 记录章节级继续阅读（ib-last-read / ib-last-book）
   4. 为 .quiz 动态附加「↺ 重做本题」
   5. 适配移动端顶栏高度、触屏状态反馈
   ============================================================ */
(function () {
  "use strict";
  if (window.IBBridge) return;

  var script = document.currentScript;
  var scriptSrc = "";
  try { scriptSrc = script && script.src ? script.src : ""; } catch (e) { scriptSrc = ""; }

  // light / dark 使用各书自己的 data-theme 词汇；json 表示 localStorage 中存 JSON 字符串。
  var BOOKS = {
    "从0到1-交互式教程": { name: "从0到1", themeKey: "zero-theme", light: "paper", dark: "night", json: true },
    "创新者的窘境-交互式教程": { name: "创新者的窘境", themeKey: "dilemma-theme", light: "paper", dark: "night", json: true },
    "商业冒险-交互式教程": { name: "商业冒险", themeKey: "ba-theme", light: "paper", dark: "night", json: true },
    "商业的本质-交互式教程": { name: "商业的本质", themeKey: "nb-theme", light: "paper", dark: "night", json: true },
    "漫步华尔街-交互式教程": { name: "漫步华尔街", themeKey: "rw-theme", light: "paper", dark: "night", json: true },
    "聪明的投资者-交互式教程": { name: "聪明的投资者", themeKey: "ii-theme", light: "paper", dark: "night", json: true },
    "财富的代数-交互式教程": { name: "财富的代数", themeKey: "algebra-theme", light: "paper", dark: "night", json: true },
    "百万富翁快车道-交互式教程": { name: "百万富翁快车道", themeKey: "fastlane-v2-theme", light: "road", dark: "night", json: true },
    "复杂-交互式教程": { name: "复杂", themeKey: "complexity-tour-theme", light: "light", dark: "dark", json: true },
    "涌现-交互式教程": { name: "涌现", themeKey: "emergence-tour-theme", light: "light", dark: "dark", json: true },
    "统计学习方法-交互式教程": { name: "统计学习方法", themeKey: "sl-theme-v1", light: "light", dark: "dark" },
    "随机漫步的傻瓜-交互式教程": { name: "随机漫步的傻瓜", themeKey: "fbr-tour-theme", light: "light", dark: "dark", json: true },
    "非对称风险-交互式教程": { name: "非对称风险", themeKey: "sitg-tour-theme", light: "light", dark: "dark", json: true },
    "心智的10大模型-交互式教程": { name: "心智的10大模型", themeKey: "mm-theme", light: "paper", dark: "night", json: true },
    "文心-交互式教程": { name: "文心", themeKey: "wenxin-theme", light: "paper", dark: "night", json: true },
    "重新理解批判性思维-交互式教程": { name: "重新理解批判性思维", themeKey: "ct-tour-theme", light: "paper", dark: "night", json: true },
    "金字塔原理-交互式教程": { name: "金字塔原理", themeKey: "pyramid-theme", light: "paper", dark: "night", json: true },
    "对伪心理学说不-交互式教程": { name: "对伪心理学说不", themeKey: "psi-lab-theme", light: "paper", dark: "night", json: true },
    "心理学与生活-交互式教程": { name: "心理学与生活", themeKey: "psych-tour-theme", light: "light", dark: "dark", json: true },
    "成瘾-交互式教程": { name: "成瘾", themeKey: "balance-theme", light: "paper", dark: "night", json: true },
    "非暴力沟通-交互式教程": { name: "非暴力沟通", themeKey: "nvc-v2-theme", light: "light", dark: "dark" },
    "原子习惯-交互式教程": { name: "原子习惯", themeKey: "atom-theme", light: "paper", dark: "night", json: true },
    "慢生产力-交互式教程": { name: "慢生产力", themeKey: "slow-theme", light: "paper", dark: "night", json: true },
    "超越百岁-交互式教程": { name: "超越百岁", themeKey: "outlive-theme", light: "paper", dark: "night", json: true },
    "远见-交互式教程": { name: "远见", themeKey: "longview-theme", light: "paper", dark: "night", json: true },
    "随他们去-交互式教程": { name: "随他们去", themeKey: "let-them-tour-theme", light: "paper", dark: "night", json: true },
    "隐藏的潜能-交互式教程": { name: "隐藏的潜能", themeKey: "potential-theme", light: "paper", dark: "night", json: true },
    "万历十五年-交互式教程": { name: "万历十五年", themeKey: "wanli-theme", light: "paper", dark: "night", json: true },
    "枪炮病菌与钢铁-交互式教程": { name: "枪炮病菌与钢铁", themeKey: "ggs-theme", light: "paper", dark: "night", json: true },
    "生命进化的跃升-交互式教程": { name: "生命进化的跃升", themeKey: "life-ascending-theme", light: "light", dark: "dark", json: true },
    "透过地理看历史-交互式教程": { name: "透过地理看历史", themeKey: "yutu-theme", light: "paper", dark: "night", json: true },
    "国家的视角-交互式教程": { name: "国家的视角", themeKey: "legibility-theme", light: "field", dark: "night", json: true },
    "大问题-交互式教程": { name: "大问题", themeKey: "bq-theme", light: "light", dark: "dark" },
    "学会提问-交互式教程": { name: "学会提问", themeKey: "aq-theme", light: "light", dark: "dark" }
  };

  var docEl = document.documentElement;
  var STORE = {
    get: function (key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set: function (key, value) {
      try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
    }
  };

  function validMode(v) { return v === "dark" || v === "light" ? v : null; }

  function logicalPath(pathname) {
    var p = pathname == null ? location.pathname : String(pathname);
    try { p = decodeURIComponent(p); } catch (e) { /* ignore */ }
    p = p.replace(/\\/g, "/");
    var i = p.lastIndexOf("/books/");
    if (i >= 0) p = p.slice(i + 1);
    else if (p.indexOf("books/") !== 0) {
      var j = p.indexOf("/books/");
      if (j >= 0) p = p.slice(j + 1);
    }
    p = p.replace(/^\/+/, "").replace(/\/{2,}/g, "/");
    return p || "index.html";
  }

  function currentBook() {
    var m = logicalPath().match(/^books\/([^/]+)\//);
    if (!m) return { dir: "", meta: null, config: null };
    var dir = m[1];
    var meta = BOOKS[dir] || null;
    return { dir: dir, meta: meta, config: meta };
  }

  var current = currentBook();

  function readLocalTheme(cfg) {
    if (!cfg) return null;
    var raw = STORE.get(cfg.themeKey);
    if (raw == null) return null;
    if (cfg.json) {
      try { raw = JSON.parse(raw); } catch (e) { return null; }
    }
    if (raw === cfg.dark) return "dark";
    if (raw === cfg.light) return "light";
    return null;
  }

  function writeLocalTheme(cfg, mode) {
    if (!cfg) return;
    var value = mode === "dark" ? cfg.dark : cfg.light;
    var raw = cfg.json ? JSON.stringify(value) : value;
    STORE.set(cfg.themeKey, raw);
  }

  function setDomTheme(cfg, mode) {
    if (!cfg) return;
    docEl.setAttribute("data-theme", mode === "dark" ? cfg.dark : cfg.light);
  }

  function modeFromDom() {
    var val = docEl.getAttribute("data-theme");
    if (!val) return null;
    if (current.config) {
      if (val === current.config.dark) return "dark";
      if (val === current.config.light) return "light";
    }
    if (/^(dark|night|midnight|ink|black)$/i.test(val)) return "dark";
    if (/^(light|paper|day|road|field|white)$/i.test(val)) return "light";
    return null;
  }

  /* ---------- 首屏主题：在正文绘制前写入正确状态，避免闪白 ---------- */
  (function initTheme() {
    var globalMode = validMode(STORE.get("ib-theme"));
    var localMode = readLocalTheme(current.config);
    var mode = globalMode || localMode ||
      ((window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light");
    STORE.set("ib-theme", mode);
    docEl.setAttribute("data-ib-theme", mode);
    if (current.config) {
      writeLocalTheme(current.config, mode);
      setDomTheme(current.config, mode);
    }
  })();

  function syncThemeFromDom() {
    if (!current.config) return;
    var mode = modeFromDom();
    if (!mode) return;
    if (STORE.get("ib-theme") !== mode) STORE.set("ib-theme", mode);
    docEl.setAttribute("data-ib-theme", mode);
  }

  function applyGlobalTheme(mode) {
    if (!validMode(mode)) return;
    docEl.setAttribute("data-ib-theme", mode);
    if (current.config) {
      writeLocalTheme(current.config, mode);
      setDomTheme(current.config, mode);
    }
  }

  if (window.MutationObserver) {
    new MutationObserver(syncThemeFromDom).observe(docEl, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });
  }

  window.addEventListener("storage", function (e) {
    if (e.key === "ib-theme" && validMode(e.newValue)) {
      applyGlobalTheme(e.newValue);
    }
  });

  /* ---------- 返回总书架 ---------- */
  function shelfUrl() {
    if (scriptSrc) {
      try { return new URL("../../../index.html", scriptSrc).href; } catch (e) { /* fallback */ }
    }
    return new URL("../../../index.html", location.href).href;
  }

  function sameTarget(a, target) {
    try {
      var u = new URL(a.getAttribute("href"), location.href);
      return u.href.split("#")[0] === target.split("#")[0];
    } catch (e) { return false; }
  }

  function ensureShelfLink() {
    if (!current.dir) return;
    var existing = document.querySelector("a[data-ib-shelf-link]");
    if (existing) return;
    var target = shelfUrl();
    var links = document.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var raw = links[i].getAttribute("href") || "";
      if (raw.charAt(0) === "#") continue;
      if (sameTarget(links[i], target)) {
        links[i].setAttribute("data-ib-shelf-link", "1");
        links[i].setAttribute("title", "返回交互式书房总书架");
        return;
      }
    }
    var top = document.querySelector(".topbar, .studio-bar, header[role='banner']");
    if (!top) return;
    var host = top.querySelector(".topbar-inner, .studio-bar-inner") || top;
    var a = document.createElement("a");
    a.className = "ib-shelf-home";
    a.href = target;
    a.title = "返回交互式书房总书架";
    a.setAttribute("aria-label", "返回交互式书房总书架");
    a.setAttribute("data-ib-shelf-link", "1");
    a.innerHTML = '<span aria-hidden="true">←</span><span class="ib-shelf-full">书房总览</span><span class="ib-shelf-short">书架</span>';
    host.insertBefore(a, host.firstChild);
  }

  /* ---------- 顶栏高度变量（用于 .wb-head 窄屏吸顶） ---------- */
  var topbarTimer = null;
  function syncTopbarHeight() {
    var bar = document.querySelector(".topbar, .studio-bar, header[role='banner']");
    if (!bar) return;
    var h = Math.round(bar.getBoundingClientRect().height);
    if (h > 0) docEl.style.setProperty("--ib-topbar-height", h + "px");
  }
  function scheduleTopbarHeight() {
    if (topbarTimer) return;
    topbarTimer = setTimeout(function () { topbarTimer = null; syncTopbarHeight(); }, 80);
  }
  window.addEventListener("resize", scheduleTopbarHeight, { passive: true });

  /* ---------- 章节级继续阅读 ---------- */
  function routeLabel(dir) {
    var h = location.hash || "";
    var m;
    if (dir === "统计学习方法-交互式教程") {
      m = h.match(/^#\/ch\/(\d+)/);
      if (m) return "第 " + (m[1].length < 2 ? "0" + m[1] : m[1]) + " 章";
      if (/^#\/exam/.test(h)) return "结业考试";
      if (/^#\/(?:home|$)/.test(h)) return "";
    }
    if (dir === "非暴力沟通-交互式教程") {
      m = h.match(/^#lab\/(\d+)/);
      if (m) return "第 " + m[1] + " 站";
      if (/^#theater/.test(h)) return "对话剧场";
      if (/^#handbook/.test(h)) return "随身手册";
      if (/^#notebook/.test(h)) return "我的练习册";
      if (/^#(?:home)?$/.test(h)) return "";
    }
    if (dir === "学会提问-交互式教程") {
      m = h.match(/^#lenses\/m(\d+)/i);
      if (m) return "第 " + m[1] + " 课";
      if (/^#lenses/.test(h)) return "12 课解剖训练";
      m = h.match(/^#cases\/c(\d+)/i);
      if (m) return "实战案卷 0" + m[1];
      if (/^#cases/.test(h)) return "4 宗实战案卷";
      if (/^#field/.test(h)) return "随身提问卡";
      if (/^#(?:hook)?$/.test(h)) return "";
    }
    if (dir === "大问题-交互式教程") {
      m = h.match(/^#q(\d+)/i);
      if (m) return "第 " + m[1] + " 问";
      if (/^#dossier/.test(h)) return "哲学档案";
      if (/^#(?:agora)?$/.test(h)) return "";
    }
    return null;
  }

  function cleanText(v) {
    return String(v || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function isCommonsPage() {
    return docEl.getAttribute("data-ib-kind") === "commons";
  }

  function commonsSections() {
    return Array.prototype.slice.call(document.querySelectorAll(".chapter[id], .closing[id]"));
  }

  function commonsActiveSection() {
    var nodes = commonsSections();
    if (!nodes.length) return null;
    var bar = document.querySelector(".topbar, .studio-bar, header[role='banner']");
    var barHeight = bar ? bar.getBoundingClientRect().height : 0;
    var line = Math.max(barHeight + 24, window.innerHeight * 0.32);
    var active = null;
    for (var i = 0; i < nodes.length; i++) {
      /* 一次只显示一站时，隐藏章节的几何框为 0，不能参与“当前章节”判断。 */
      if (!nodes[i].getClientRects || nodes[i].getClientRects().length === 0) continue;
      if (nodes[i].getBoundingClientRect().top <= line) active = nodes[i];
    }
    if (active) return active;
    for (var j = nodes.length - 1; j >= 0; j--) {
      if (nodes[j].getClientRects && nodes[j].getClientRects().length > 0) return nodes[j];
    }
    return null;
  }

  function commonsSectionTitle(section) {
    if (!section) return "";
    if (section.id === "notes") return "合上书写三句话";
    var num = section.querySelector(".chapter-num");
    var head = section.querySelector("h2");
    var title = cleanText(head && head.textContent);
    var n = cleanText(num && num.textContent);
    if (!title) return n ? "第 " + Number(n) + " 章" : "";
    return n ? "第 " + Number(n) + " 章 · " + title : title;
  }

  /* 点击目录或带锚点进入时，平滑滚动期间先记录目标章节，滚动稳定后再交给几何位置判断。 */
  var hashTarget = null;
  var hashTargetTimer = null;
  function armHashTarget() {
    hashTarget = null;
    if (hashTargetTimer) { clearTimeout(hashTargetTimer); hashTargetTimer = null; }
    var m = (location.hash || "").match(/^#([A-Za-z0-9_-]+)$/);
    if (!m) return;
    var el = document.getElementById(m[1]);
    if (!el || !el.matches(".chapter[id], .closing[id]")) return;
    hashTarget = m[1];
    hashTargetTimer = setTimeout(function () {
      hashTarget = null;
      hashTargetTimer = null;
      scheduleRead();
    }, 1000);
  }

  function chapterTitleFor(dir, relPath) {
    if (dir === "大问题-交互式教程") {
      var bq = document.querySelector(".stage-title, .question-title, .view-title, main h1, h1");
      var bqt = cleanText(bq && bq.textContent);
      if (bqt && bqt !== "大问题") return bqt;
      return "";
    }
    var routed = routeLabel(dir);
    if (routed !== null) return routed;
    if (/\/index\.html$/i.test(relPath) || /\/$/.test(relPath)) return "";
    var selectors = [".tb-title", ".opener h1", "main h1", "h1", ".page-title"];
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (!el) continue;
      var t = cleanText(el.textContent);
      if (t) return t;
    }
    return "";
  }

  function recordVisit() {
    if (!current.dir) return;
    var rel = logicalPath();
    var title;
    var href;
    if (isCommonsPage()) {
      var section = hashTarget ? document.getElementById(hashTarget) : commonsActiveSection();
      title = commonsSectionTitle(section);
      href = rel + (section ? "#" + section.id : "");
    } else {
      title = chapterTitleFor(current.dir, rel);
      href = rel + (location.hash || "");
    }
    var prev = null;
    try { prev = JSON.parse(STORE.get("ib-last-read") || "null"); } catch (e) { prev = null; }
    if (prev && prev.dir === current.dir && prev.relativeHref === href && prev.chapterTitle === title) {
      if (STORE.get("ib-last-book") !== current.dir) STORE.set("ib-last-book", current.dir);
      return;
    }
    var rec = {
      dir: current.dir,
      bookName: current.config ? current.config.name : (document.title || current.dir),
      chapterTitle: title,
      relativeHref: href,
      updatedAt: new Date().toISOString()
    };
    STORE.set("ib-last-book", current.dir);
    STORE.set("ib-last-read", JSON.stringify(rec));
  }

  var readTimer = null;
  function scheduleRead() {
    if (readTimer) return;
    readTimer = setTimeout(function () { readTimer = null; recordVisit(); }, 320);
  }
  function flushRead() {
    if (readTimer) {
      clearTimeout(readTimer);
      readTimer = null;
    }
    recordVisit();
  }

  /* ---------- 小测「重做本题」 ---------- */
  var quizTimer = null;
  function prepareQuiz(q, mark) {
    if (!mark) return;
    if (mark.getAttribute("data-ib-idle") == null && !q.classList.contains("answered")) {
      mark.setAttribute("data-ib-idle", mark.textContent || "");
    }
  }

  function decorateQuiz(q) {
    if (!q || !q.classList.contains("answered") || q.querySelector(".ib-quiz-retry")) return;
    var mark = q.querySelector(".mark");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ib-quiz-retry";
    btn.textContent = "↺ 重做本题";
    btn.setAttribute("aria-label", "重做本题");
    if (mark && mark.parentNode) {
      if (mark.getAttribute("data-ib-idle") == null) {
        mark.setAttribute("data-ib-idle", /[✓✗]/.test(mark.textContent || "") ? "" : (mark.textContent || ""));
      }
      mark.insertAdjacentElement("afterend", btn);
    } else {
      q.appendChild(btn);
    }
    btn.addEventListener("click", function () {
      q.classList.remove("answered", "right", "wrong");
      var opts = q.querySelectorAll(".opt");
      for (var i = 0; i < opts.length; i++) {
        var b = opts[i];
        b.disabled = false;
        b.removeAttribute("disabled");
        b.classList.remove("right", "wrong", "is-right", "is-wrong", "correct", "incorrect", "picked", "selected");
        if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", "false");
      }
      if (mark) mark.textContent = mark.getAttribute("data-ib-idle") || "";
      btn.remove();
      var first = q.querySelector(".opt:not([disabled])");
      if (first && first.focus) {
        try { first.focus({ preventScroll: true }); } catch (e) { try { first.focus(); } catch (e2) {} }
      }
    });
  }

  function syncQuizzes() {
    var quizzes = document.querySelectorAll(".quiz");
    for (var i = 0; i < quizzes.length; i++) {
      var q = quizzes[i];
      var mark = q.querySelector(".mark");
      prepareQuiz(q, mark);
      if (q.classList.contains("answered")) decorateQuiz(q);
    }
  }
  function scheduleQuizzes() {
    if (quizTimer) return;
    quizTimer = setTimeout(function () { quizTimer = null; syncQuizzes(); }, 40);
  }

  function init() {
    ensureShelfLink();
    syncTopbarHeight();
    scheduleTopbarHeight();
    if (isCommonsPage()) armHashTarget();
    var bar = document.querySelector(".topbar, .studio-bar, header[role='banner']");
    if (bar && window.ResizeObserver) {
      try { new ResizeObserver(scheduleTopbarHeight).observe(bar); } catch (e) { /* ignore */ }
    }
    syncQuizzes();
    recordVisit();
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var themeBtn = t.closest("[data-theme-toggle], #themeToggle, #themeToggleBtn, #themeBtn");
    if (themeBtn) setTimeout(syncThemeFromDom, 0);
  }, true);

  window.addEventListener("hashchange", function () {
    if (isCommonsPage()) {
      armHashTarget();
      recordVisit();
    } else {
      setTimeout(function () { recordVisit(); syncTopbarHeight(); }, 60);
    }
    scheduleRead();
  });
  window.addEventListener("popstate", function () {
    if (isCommonsPage()) armHashTarget();
    scheduleRead();
  });
  window.addEventListener("scroll", function () {
    if (isCommonsPage()) scheduleRead();
  }, { passive: true });
  window.addEventListener("resize", function () {
    if (isCommonsPage()) scheduleRead();
  }, { passive: true });
  window.addEventListener("pageshow", function () {
    syncThemeFromDom();
    ensureShelfLink();
    scheduleRead();
    syncTopbarHeight();
  });
  /* 滚动防抖可能恰逢关页/切后台：隐藏或退出前同步落一次最终位置，避免丢失。 */
  window.addEventListener("pagehide", flushRead);
  window.addEventListener("beforeunload", flushRead);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushRead();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  if (window.MutationObserver) {
    new MutationObserver(function () {
      scheduleRead();
      scheduleQuizzes();
      scheduleTopbarHeight();
    }).observe(docEl, { childList: true, subtree: true });
  }

  window.IBBridge = {
    books: BOOKS,
    logicalPath: logicalPath,
    currentBook: function () { return current; },
    syncThemeFromDom: syncThemeFromDom,
    applyGlobalTheme: applyGlobalTheme,
    recordVisit: recordVisit,
    shelfUrl: shelfUrl,
    syncQuizzes: syncQuizzes
  };
})();
