/* ============================================================
   INTERACTIVE BOOKS · 全站体验桥接
   1. 统一全局夜读（ib-theme）与各书本地主题键
   2. 按书独立续读映射（ib-last-read-map），兼容旧键 ib-last-read / ib-last-book
   3. 全书房共享阅读偏好（ib-reading-prefs-v1）：首帧防闪烁 + 设置面板 + 专注模式
   4. 补齐「← 书房总览」返回入口
   5. 为 .quiz 动态附加「↺ 重做本题」
   6. 适配移动端顶栏高度、触屏状态反馈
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

  /* ---------- 阅读偏好（ib-reading-prefs-v1）：首帧防闪烁 ---------- */
  var PREFS_KEY = "ib-reading-prefs-v1";
  var PREFS_DEFAULT = { size: 16, font: "sans", leading: "normal", bg: "default", focus: false };
  var PREF_SIZES = [16, 18, 20, 22];
  var PREF_FONTS = ["sans", "serif"];
  var PREF_LEADINGS = ["compact", "normal", "relaxed"];
  var PREF_BGS = ["default", "white", "warm", "green", "night"];
  var SERIF_STACK = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, "Times New Roman", serif';
  var SANS_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  var LEADING_VALUES = { compact: "1.5", normal: "1.8", relaxed: "2.05" };

  function sanitizePrefs(raw) {
    var obj = raw;
    if (typeof raw === "string") {
      try { obj = JSON.parse(raw); } catch (e) { obj = null; }
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) obj = {};
    var size = Number(obj.size);
    if (PREF_SIZES.indexOf(size) < 0) size = PREFS_DEFAULT.size;
    return {
      size: size,
      font: PREF_FONTS.indexOf(obj.font) >= 0 ? obj.font : PREFS_DEFAULT.font,
      leading: PREF_LEADINGS.indexOf(obj.leading) >= 0 ? obj.leading : PREFS_DEFAULT.leading,
      bg: PREF_BGS.indexOf(obj.bg) >= 0 ? obj.bg : PREFS_DEFAULT.bg,
      focus: obj.focus === true
    };
  }

  function loadPrefs() {
    return sanitizePrefs(STORE.get(PREFS_KEY));
  }

  /* 对损坏/非法存储做安全清洗并写回严格 5 字段的完整对象。 */
  function renormalizePrefs(rawObj) {
    var clean = sanitizePrefs(rawObj == null ? STORE.get(PREFS_KEY) : rawObj);
    var out = { size: clean.size, font: clean.font, leading: clean.leading, bg: clean.bg, focus: clean.focus };
    var text = JSON.stringify(out);
    if (STORE.get(PREFS_KEY) !== text) STORE.set(PREFS_KEY, text);
    return clean;
  }

  /* 上次浅色记忆（独立 key，不放入 ib-reading-prefs-v1）：值为 white|warm|green|default。 */
  var LAST_LIGHT_KEY = "ib-reading-last-light";

  function readLastLightStore() {
    var raw = STORE.get(LAST_LIGHT_KEY);
    if (raw === "white" || raw === "warm" || raw === "green" || raw === "default") return raw;
    return "";
  }

  function writeLastLightStore(value) {
    var v = value === "white" || value === "warm" || value === "green" ? value : "default";
    if (STORE.get(LAST_LIGHT_KEY) !== v) STORE.set(LAST_LIGHT_KEY, v);
  }

  function savePrefs(prefs) {
    var clean = sanitizePrefs(prefs);
    var out = { size: clean.size, font: clean.font, leading: clean.leading, bg: clean.bg, focus: clean.focus };
    STORE.set(PREFS_KEY, JSON.stringify(out));
    if (clean.bg !== "night") writeLastLightStore(clean.bg);
    return clean;
  }

  /* 把阅读偏好写到 <html> 属性与 CSS 变量上；只动阅读相关变量，不覆盖各书主题键。
     data-ib-bg 严格等于 prefs.bg（default|white|warm|green|night），不做视觉替换。 */
  function applyPrefsToDom(prefs) {
    if (!prefs) return;
    docEl.setAttribute("data-ib-size", String(prefs.size));
    docEl.setAttribute("data-ib-font", prefs.font);
    docEl.setAttribute("data-ib-leading", prefs.leading);
    docEl.setAttribute("data-ib-bg", prefs.bg);
    docEl.setAttribute("data-ib-focus", prefs.focus ? "on" : "off");
    var radius = prefs.size >= 20 ? "14px" : "12px";
    docEl.style.setProperty("--ib-read-font-size", prefs.size + "px");
    docEl.style.setProperty("--ib-read-leading", LEADING_VALUES[prefs.leading] || LEADING_VALUES.normal);
    docEl.style.setProperty("--ib-read-radius", radius);
    docEl.style.setProperty("--ib-read-font", prefs.font === "serif" ? SERIF_STACK : SANS_STACK);
    docEl.style.setProperty("--ib-read-serif", SERIF_STACK);
  }

  /* ---------- 首屏主题：在正文绘制前写入正确状态，避免闪白 ---------- */
  (function initTheme() {
    var prefs = loadPrefs();
    var storedRaw = null;
    try { storedRaw = JSON.parse(STORE.get(PREFS_KEY) || "null"); } catch (e) { storedRaw = null; }
    renormalizePrefs(storedRaw);
    /* 兼容旧实验字段：旧存储若带 lastLight 字段，迁移到独立 key；其后对象只保留 5 个契约字段。 */
    if (storedRaw && typeof storedRaw === "object" && !readLastLightStore()) {
      var legacy = storedRaw.lastLight;
      if (legacy === "white" || legacy === "warm" || legacy === "green") writeLastLightStore(legacy);
    }
    applyPrefsToDom(prefs);
    /* 首帧仅按 bg 本身映射主题：night→dark；white/warm/green→light；default 保持现有中性回退（ib-theme/本地主题/系统）。 */
    var bgMode = prefs.bg === "night" ? "dark" : (prefs.bg === "default" ? null : "light");
    var globalMode = validMode(STORE.get("ib-theme"));
    var localMode = readLocalTheme(current.config);
    var mode = bgMode || globalMode || localMode ||
      ((window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light");
    STORE.set("ib-theme", mode);
    docEl.setAttribute("data-ib-theme", mode);
    if (current.config) {
      writeLocalTheme(current.config, mode);
      setDomTheme(current.config, mode);
    }
  })();

  /* 各书本地 themeKey：只当做显式切换读取，不回写，避免与全局 ib-theme 互相打架。 */
  var lastThemeApplied = 0;
  var bootedAt = 0;
  var prefsBgState = "default";
  var docThemeState = "";
  var syncingFromStorage = false;
  var storageGuardUntil = 0;
  (function rememberBootState() {
    try { prefsBgState = loadPrefs().bg; } catch (e) { prefsBgState = "default"; }
    try { docThemeState = modeFromDom() || ""; } catch (e) { docThemeState = ""; }
  })();
  /* 页面完全加载（含各书 app.js）后才把 data-theme 变化视为「用户/脚本主动切换」。 */
  function markBooted() {
    bootedAt = Date.now();
    try { docThemeState = modeFromDom() || docThemeState; } catch (e) { /* ignore */ }
  }
  function ensureBooted() {
    if (bootedAt) return;
    markBooted();
    /* 某些书的 app.js 可能在 load 之后仍二次初始化主题：给一个很短的稳定窗口。 */
    if (!ensureBooted._t) ensureBooted._t = setTimeout(function () { bootedAt = Date.now(); try { docThemeState = modeFromDom() || docThemeState; } catch (e) {} }, 50);
  }
  if (document.readyState === "complete") markBooted();

  /* 上次浅色（white/warm/green/default）：优先独立 key，其次当前 bg（若为浅色或 default）。 */
  function lastLightOf(prefs) {
    var stored = readLastLightStore();
    if (stored) return stored;
    var p = prefs || loadPrefs();
    if (p && (p.bg === "white" || p.bg === "warm" || p.bg === "green" || p.bg === "default")) return p.bg;
    return "default";
  }

  /* 用于区分跨标签同步落地 vs 用户点击原书夜读按钮：当 data-theme 变为与偏好 bg 对应的亮/暗时，
     不把它理解为原书按钮切换（原书按钮切换会同时改 data-theme 为相反值，因此不受此判断影响）。 */
  function modeMatchesPrefsBg(mode) {
    if (!mode) return false;
    var bg = loadPrefs().bg;
    if (bg === "night") return mode === "dark";
    return mode === "light";
  }

  /* 仅当 data-theme 变化为「与偏好 bg 相反」时才视为原书夜读按钮切换。 */
  function isBookToggle(mode) {
    if (!mode) return false;
    var bg = loadPrefs().bg;
    if (mode === "dark") return bg !== "night";
    return bg === "night";
  }

  function syncThemeFromDom() {
    /* 跨标签 storage 同步也可能触发 data-theme 变化（偏好 bg 已在另一页写入）；此时不做按钮切换推断。 */
    if (syncingFromStorage) { return; }
    if (!current.config) return;
    var mode = modeFromDom();
    if (!mode) return;
    var now = Date.now();
    if (now - lastThemeApplied < 800) {
      docEl.setAttribute("data-ib-theme", mode);
      return;
    }
    if (now - syncThemeFromDom._last < 50) return;
    syncThemeFromDom._last = now;
    /* 只有 DOM 的 data-theme 真正变化（各书自身 toggle 改了 data-theme）才响应；
       data-ib-theme/偏好同步触发的 MutationObserver 回调（data-theme 未变）一律忽略。 */
    var prefs = loadPrefs();
    if (mode === docThemeState) return;
    if (now < storageGuardUntil || modeMatchesPrefsBg(mode)) {
      /* 跨标签偏好同步（storageGuardUntil 保护）或当前 bg 已决定亮/暗：data-theme 变化只是落地，
         不是原书夜读按钮切换。 */
      docThemeState = mode;
      if (STORE.get("ib-theme") !== mode) STORE.set("ib-theme", mode);
      return;
    }
    if (!bootedAt || now - bootedAt < 600) {
      /* 初始化阶段（页面完全加载前，app.js 的 initTheme 会重设 data-theme）忽略脚本初始化抖动，
         避免把用户已保存的 bg/主题误判为“原书夜读按钮切换”而改写存储。 */
      docThemeState = mode;
      docEl.setAttribute("data-ib-theme", mode);
      return;
    }
    docThemeState = mode;
    if (STORE.get("ib-theme") !== mode) STORE.set("ib-theme", mode);
    docEl.setAttribute("data-ib-theme", mode);
    /* 原书夜读按钮切换：偏好 bg 在 night 与上次浅色之间同步（default 也可作为“上次浅色”）。 */
    var wantBg = mode === "dark" ? "night" : lastLightOf(prefs);
    if (prefs.bg !== wantBg) {
      if (mode === "dark" && prefs.bg !== "night") {
        /* 记住切暗前的浅色选择，供再次切回亮色时恢复（不写入 prefs 对象）。 */
        if (prefs.bg === "white" || prefs.bg === "warm" || prefs.bg === "green") writeLastLightStore(prefs.bg);
        else if (prefs.bg === "default") writeLastLightStore("default");
      }
      prefs.bg = wantBg;
      savePrefs(prefs);
      prefsBgState = wantBg;
      applyPrefsToDom(prefs);
      refreshPrefUI();
    }
  }
  syncThemeFromDom._last = 0;

  function applyGlobalTheme(mode) {
    if (!validMode(mode)) return;
    lastThemeApplied = Date.now();
    prefsBgState = mode === "dark" ? "night" : lastLightOf(loadPrefs());
    docThemeState = mode;
    docEl.setAttribute("data-ib-theme", mode);
    if (current.config) {
      writeLocalTheme(current.config, mode);
      setDomTheme(current.config, mode);
    }
    setTimeout(function () { lastThemeApplied = 0; }, 120);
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
  /* 跨标签存储写入后短保护窗口：避免其他页偏好同步触发的 data-theme 更新被误当成原书按钮点击。 */
  window.addEventListener("storage", function (e) {
    if (e.key === PREFS_KEY || e.key === "ib-theme") {
      storageGuardUntil = Date.now() + 250;
    }
  });
  /* 跨标签同步上次浅色记忆（独立 key）：更新本页面板后下次夜读切换按新值恢复。 */
  window.addEventListener("storage", function (e) {
    if (e.key === LAST_LIGHT_KEY) {
      refreshPrefUI();
    }
  });
  /* 同步滚动防抖：脚本若在 <head> 加载，boundAtHead 为真时等待 DOMContentLoaded 再记录。 */
  var boundAtHead = document.readyState === "loading";

  /* ---------- 导航与路径工具 ---------- */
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

  function safeRelativeHref(href) {
    if (typeof href !== "string") return "";
    var s = href.trim();
    if (!s.startsWith("books/")) return "";
    if (s.includes("..") || s.includes("\\") || /^[a-z][a-z0-9+.-]*:/i.test(s)) return "";
    return s;
  }

  function readLastReadMap() {
    var raw = STORE.get("ib-last-read-map");
    if (!raw) return {};
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      var out = {};
      Object.keys(parsed).forEach(function (dir) {
        var item = parsed[dir];
        if (!item || typeof item !== "object") return;
        var relativeHref = safeRelativeHref(item.relativeHref);
        if (!relativeHref) return;
        out[dir] = {
          bookName: typeof item.bookName === "string" ? item.bookName : dir,
          chapterTitle: typeof item.chapterTitle === "string" ? item.chapterTitle : "",
          relativeHref: relativeHref,
          updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : ""
        };
      });
      return out;
    } catch (e) { return {}; }
  }

  function writeLastReadMap(map) {
    STORE.set("ib-last-read-map", JSON.stringify(map));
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
      var bqRouted = routeLabel(dir);
      if (bqRouted === "") return "";
      var bq = document.querySelector(".stage-title, .question-title, .view-title, main h1, h1");
      var bqt = cleanText(bq && bq.textContent);
      if (bqt && bqt !== "大问题") return bqt;
      return bqRouted || "";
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

  /* 判断一个指向同书的地址是否代表「首页/第 1 站」（覆盖安全的起点）。 */
  function isHomeTarget(dir, href) {
    if (!href) return true;
    var s = String(href);
    var bang = s.indexOf("#");
    var before = bang >= 0 ? s.slice(0, bang) : s;
    var hash = bang >= 0 ? s.slice(bang) : "";
    var base = "books/" + dir + "/";
    if (before !== base + "index.html") return false;
    if (!hash) return true;
    if (dir === "统计学习方法-交互式教程") return /^#\/(?:home)?$/.test(hash);
    if (dir === "非暴力沟通-交互式教程") return /^#(?:home)?$/.test(hash);
    if (dir === "学会提问-交互式教程") return /^#(?:hook)?$/.test(hash);
    if (dir === "大问题-交互式教程") return /^#(?:agora)?$/.test(hash);
    return /^#(?:ch1|q1)$/i.test(hash);
  }

  function hasQueryFromStart() {
    try {
      var p = new URLSearchParams(location.search);
      return p.get("from") === "start";
    } catch (e) { return false; }
  }

  /* 读完 ?from=start 后清除 URL 参数，避免刷新时反复覆盖。 */
  function consumeFromStart() {
    try {
      var url = new URL(location.href);
      if (url.searchParams.get("from") === "start") {
        url.searchParams.delete("from");
        history.replaceState(null, "", url.pathname + (url.search || "") + url.hash);
      }
    } catch (e) { /* ignore */ }
  }

  var titleReadTimer = null;
  var pendingTitleHref = "";

  function commitPendingTitle(href, title) {
    if (!current.dir) return;
    var cleanTitle = cleanText(title);
    if (!cleanTitle) return;
    var map = readLastReadMap();
    var rec = map[current.dir];
    if (!rec || rec.relativeHref !== href) return;
    if (cleanTitle === rec.chapterTitle) return;
    rec.chapterTitle = cleanTitle;
    rec.updatedAt = new Date().toISOString();
    map[current.dir] = rec;
    writeLastReadMap(map);
    if (STORE.get("ib-last-book") === current.dir) {
      STORE.set("ib-last-read", JSON.stringify({
        dir: current.dir,
        bookName: rec.bookName,
        chapterTitle: rec.chapterTitle,
        relativeHref: rec.relativeHref,
        updatedAt: rec.updatedAt
      }));
    }
  }

  function recordVisit() {
    if (!current.dir) return;
    var rel = logicalPath();
    var title;
    var href;
    var commonSection = null;
    if (isCommonsPage()) {
      var section = hashTarget ? document.getElementById(hashTarget) : commonsActiveSection();
      commonSection = section;
      title = commonsSectionTitle(section);
      href = rel + (section ? "#" + section.id : "");
    } else {
      title = chapterTitleFor(current.dir, rel);
      href = rel + (location.hash || "");
    }
    var prev = null;
    try { prev = JSON.parse(STORE.get("ib-last-read") || "null"); } catch (e) { prev = null; }
    var map = readLastReadMap();
    var existing = map[current.dir] || null;

    /* 防误覆盖：深度书封面（无章节标题）绝不覆盖已有具体章节记录。 */
    if (!isCommonsPage() && !title) {
      if (existing && existing.relativeHref !== href) return;
    }
    /* 防误覆盖：通识书无 hash 打开首页，且已有更深章时，不把 #ch3 覆盖成 #ch1（除非 ?from=start）。 */
    if (isCommonsPage()) {
      var commonBookHref = "";
      if (commonSection && !location.hash && !hasQueryFromStart() && existing) {
        var m = String(existing.relativeHref).match(/#([A-Za-z0-9_-]+)$/);
        if (m && m[1] !== commonSection.id) {
          var priorHome = existing.relativeHref.split("#")[0] === rel;
          if (priorHome) return;
        }
      }
      if (hasQueryFromStart() && !location.hash) {
        var first = commonsSections()[0];
        if (first) {
          commonSection = first;
          title = commonsSectionTitle(first);
          href = rel + "#" + first.id;
        }
      }
      commonBookHref = rel;
      if (commonBookHref && href && href.indexOf("#") >= 0) {
        /* 通识书章节记录：给首页/第 1 站提供安全起点 */
      }
    }
    /* 防误覆盖：SPA/通识首页从书架跳回时，不覆盖已有更深章（?from=start 除外）。 */
    if (!hasQueryFromStart() && existing && existing.relativeHref !== href && isHomeTarget(current.dir, href) && !isHomeTarget(current.dir, existing.relativeHref)) {
      return;
    }
    /* 再次回到同书已记录章节时，刷新最近阅读指针与时间（避免切回旧书后续读停留在上一本书） */
    if (existing && existing.relativeHref === href) {
      var needTitle = !!(title && existing.chapterTitle !== title);
      var needLast = !prev || prev.dir !== current.dir || prev.relativeHref !== href || (needTitle && prev.chapterTitle !== title);
      if (needTitle || needLast) {
        if (needTitle) existing.chapterTitle = title;
        existing.updatedAt = new Date().toISOString();
        map[current.dir] = existing;
        writeLastReadMap(map);
        STORE.set("ib-last-read", JSON.stringify({
          dir: current.dir,
          bookName: existing.bookName,
          chapterTitle: existing.chapterTitle,
          relativeHref: existing.relativeHref,
          updatedAt: existing.updatedAt
        }));
      }
      if (STORE.get("ib-last-book") !== current.dir) STORE.set("ib-last-book", current.dir);
      if (hasQueryFromStart()) consumeFromStart();
      return;
    }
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
    map[current.dir] = {
      bookName: rec.bookName,
      chapterTitle: rec.chapterTitle,
      relativeHref: rec.relativeHref,
      updatedAt: rec.updatedAt
    };
    writeLastReadMap(map);
    STORE.set("ib-last-book", current.dir);
    STORE.set("ib-last-read", JSON.stringify(rec));

    /* SPA 路由章节名是异步渲染的：短延迟后补全 */
    if (!title && routeLabel(current.dir) === "" && isSpaRouteHref(current.dir, href)) {
      scheduleRouteTitle(0);
    }
    if (hasQueryFromStart()) {
      consumeFromStart();
      /* 下一次记录不应再把首页写回；保留当前章节 */
    }
  }

  function isSpaRouteHref(dir, href) {
    if (dir === "统计学习方法-交互式教程") return /^books\/[^/]+\/index\.html#\/ch\//.test(href);
    if (dir === "学会提问-交互式教程") return /^books\/[^/]+\/index\.html#(?:lenses|cases)\//.test(href);
    if (dir === "非暴力沟通-交互式教程") return /^books\/[^/]+\/index\.html#lab\//.test(href);
    if (dir === "大问题-交互式教程") return /^books\/[^/]+\/index\.html#q\d+/i.test(href);
    return false;
  }

  /* SPA 学习页（统计学习方法 / 学会提问 / 非暴力沟通 / 大问题）：路由章节名由 JS 渲染，稍后补记章节名。 */
  function titleFromRoute(dir) {
    var h = location.hash || "";
    var m;
    if (dir === "统计学习方法-交互式教程") {
      m = h.match(/^#\/ch\/(\d+)/);
      if (m) {
        var t = document.querySelector(".chapter-title");
        var tt = cleanText(t && t.textContent);
        return tt || routeLabel(dir);
      }
      return routeLabel(dir);
    }
    if (dir === "学会提问-交互式教程" || dir === "非暴力沟通-交互式教程" || dir === "大问题-交互式教程") {
      return routeLabel(dir);
    }
    return null;
  }

  function scheduleRouteTitle(attempt) {
    attempt = attempt || 0;
    if (attempt > 12) return;
    setTimeout(function () {
      if (!current.dir) return;
      var title = titleFromRoute(current.dir);
      if (!title) {
        var active = document.querySelector("nav a.is-active, .chapter-nav a.active, .side-nav a.active, [aria-current='page']");
        var at = cleanText(active && active.textContent);
        if (at) title = at;
      }
      if (!title) { scheduleRouteTitle(attempt + 1); return; }
      var map = readLastReadMap();
      var rec = map[current.dir];
      if (!rec || rec.chapterTitle) return;
      rec.chapterTitle = title;
      rec.updatedAt = new Date().toISOString();
      map[current.dir] = rec;
      writeLastReadMap(map);
      var last = null;
      try { last = JSON.parse(STORE.get("ib-last-read") || "null"); } catch (e) { last = null; }
      if (last && last.dir === current.dir) {
        last.chapterTitle = title;
        last.updatedAt = rec.updatedAt;
        STORE.set("ib-last-read", JSON.stringify(last));
      }
    }, 180 + attempt * 180);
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

  /* ---------- 阅读偏好 UI（触发按钮 / 面板 / 专注退出浮标） ---------- */
  var prefBtn = null;
  var prefPanel = null;
  var focusExitBtn = null;
  var panelOpen = false;

  function ensurePrefUI() {
    if (prefBtn && prefPanel) return;
    var bar = document.querySelector(".topbar, .studio-bar, .learn-topbar, header[role='banner']");
    var host = bar ? (bar.querySelector(".topbar-inner, .studio-bar-inner, .learn-topbar-inner, .topbar-right, .top-actions, .learn-top-actions") || bar) : null;

    prefBtn = document.querySelector("button.ib-pref-btn");
    if (!prefBtn) {
      prefBtn = document.createElement("button");
      prefBtn.type = "button";
      prefBtn.className = "ib-pref-btn";
      prefBtn.textContent = "Aa";
      prefBtn.setAttribute("aria-label", "阅读偏好设置");
      prefBtn.setAttribute("title", "阅读偏好设置");
      prefBtn.setAttribute("aria-haspopup", "true");
      prefBtn.setAttribute("aria-expanded", "false");
      prefBtn.setAttribute("aria-controls", "ib-pref-panel");
      prefBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        togglePrefPanel();
      });
      if (host) host.appendChild(prefBtn);
      else {
        prefBtn.classList.add("ib-pref-float");
        document.body.appendChild(prefBtn);
      }
    }

    prefPanel = document.querySelector(".ib-pref-panel");
    if (!prefPanel) {
      prefPanel = document.createElement("div");
      prefPanel.className = "ib-pref-panel";
      prefPanel.id = "ib-pref-panel";
      prefPanel.setAttribute("role", "dialog");
      prefPanel.setAttribute("aria-label", "阅读偏好设置");
      prefPanel.hidden = true;
      prefPanel.innerHTML = [
        '<div class="ib-pref-head"><b>阅读偏好</b><button type="button" class="ib-pref-close" aria-label="关闭阅读偏好">✕</button></div>',
        '<div class="ib-pref-row"><span class="ib-pref-label">字号</span><div class="ib-pref-opts" role="group" aria-label="阅读字号">',
        '<button type="button" data-pref-size="16" aria-pressed="false">16</button>',
        '<button type="button" data-pref-size="18" aria-pressed="false">18</button>',
        '<button type="button" data-pref-size="20" aria-pressed="false">20</button>',
        '<button type="button" data-pref-size="22" aria-pressed="false">22</button>',
        '</div></div>',
        '<div class="ib-pref-row"><span class="ib-pref-label">字体</span><div class="ib-pref-opts" role="group" aria-label="阅读字体">',
        '<button type="button" data-pref-font="sans" aria-pressed="false">无衬线</button>',
        '<button type="button" data-pref-font="serif" aria-pressed="false">衬线</button>',
        '</div></div>',
        '<div class="ib-pref-row"><span class="ib-pref-label">行距</span><div class="ib-pref-opts" role="group" aria-label="正文行距">',
        '<button type="button" data-pref-leading="compact" aria-pressed="false">紧凑</button>',
        '<button type="button" data-pref-leading="normal" aria-pressed="false">标准</button>',
        '<button type="button" data-pref-leading="relaxed" aria-pressed="false">宽松</button>',
        '</div></div>',
        '<div class="ib-pref-row"><span class="ib-pref-label">背景</span><div class="ib-pref-opts" role="group" aria-label="阅读背景">',
        '<button type="button" data-pref-bg="default" aria-pressed="false">跟随主题</button>',
        '<button type="button" data-pref-bg="white" aria-pressed="false">纯白</button>',
        '<button type="button" data-pref-bg="warm" aria-pressed="false">暖纸</button>',
        '<button type="button" data-pref-bg="green" aria-pressed="false">浅绿</button>',
        '<button type="button" data-pref-bg="night" aria-pressed="false">夜读</button>',
        '</div></div>',
        '<div class="ib-pref-row"><span class="ib-pref-label">专注</span><div class="ib-pref-opts" role="group" aria-label="专注阅读模式">',
        '<button type="button" data-pref-focus aria-pressed="false">专注阅读</button>',
        '</div></div>',
        '<div class="ib-pref-foot"><button type="button" class="ib-pref-reset">恢复默认</button></div>'
      ].join("");
      prefPanel.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var t = ev.target;
        if (!t || !t.closest) return;
        var b;
        if ((b = t.closest("[data-pref-size]"))) return updatePrefs({ size: Number(b.getAttribute("data-pref-size")) });
        if ((b = t.closest("[data-pref-font]"))) return updatePrefs({ font: b.getAttribute("data-pref-font") });
        if ((b = t.closest("[data-pref-leading]"))) return updatePrefs({ leading: b.getAttribute("data-pref-leading") });
        if ((b = t.closest("[data-pref-bg]"))) return updatePrefs({ bg: b.getAttribute("data-pref-bg") });
        if ((b = t.closest("[data-pref-focus]"))) {
          var cur = loadPrefs();
          var nextFocus = !cur.focus;
          updatePrefs({ focus: nextFocus });
          if (nextFocus) closePrefPanel();
          return;
        }
        if (t.closest(".ib-pref-close") || t.closest(".ib-pref-reset")) {
          if (t.closest(".ib-pref-reset")) {
            updatePrefs({ size: 16, font: "sans", leading: "normal", bg: "default", focus: false });
          }
          closePrefPanel();
        }
      });
      document.body.appendChild(prefPanel);
    }

    focusExitBtn = document.querySelector("button.ib-focus-exit");
    if (!focusExitBtn) {
      focusExitBtn = document.createElement("button");
      focusExitBtn.type = "button";
      focusExitBtn.className = "ib-focus-exit";
      focusExitBtn.textContent = "退出专注";
      focusExitBtn.setAttribute("aria-label", "退出专注阅读模式");
      focusExitBtn.setAttribute("title", "退出专注阅读（Esc）");
      focusExitBtn.hidden = true;
      focusExitBtn.addEventListener("click", function () {
        updatePrefs({ focus: false });
      });
      document.body.appendChild(focusExitBtn);
    }
  }

  function refreshPrefUI() {
    if (!prefPanel) return;
    var prefs = loadPrefs();
    var items = prefPanel.querySelectorAll("[data-pref-size]");
    for (var i = 0; i < items.length; i++) {
      var v = items[i].getAttribute("data-pref-size");
      items[i].setAttribute("aria-pressed", Number(v) === prefs.size ? "true" : "false");
    }
    items = prefPanel.querySelectorAll("[data-pref-font]");
    for (var j = 0; j < items.length; j++) {
      items[j].setAttribute("aria-pressed", items[j].getAttribute("data-pref-font") === prefs.font ? "true" : "false");
    }
    items = prefPanel.querySelectorAll("[data-pref-leading]");
    for (var k = 0; k < items.length; k++) {
      items[k].setAttribute("aria-pressed", items[k].getAttribute("data-pref-leading") === prefs.leading ? "true" : "false");
    }
    items = prefPanel.querySelectorAll("[data-pref-bg]");
    for (var l = 0; l < items.length; l++) {
      items[l].setAttribute("aria-pressed", items[l].getAttribute("data-pref-bg") === prefs.bg ? "true" : "false");
    }
    var focusBtn = prefPanel.querySelector("[data-pref-focus]");
    if (focusBtn) focusBtn.setAttribute("aria-pressed", prefs.focus ? "true" : "false");
    if (prefBtn) prefBtn.setAttribute("aria-expanded", panelOpen ? "true" : "false");
    if (focusExitBtn) {
      focusExitBtn.hidden = !prefs.focus;
      focusExitBtn.setAttribute("aria-hidden", prefs.focus ? "false" : "true");
    }
  }

  function openPrefPanel() {
    if (!prefPanel) return;
    panelOpen = true;
    prefPanel.hidden = false;
    refreshPrefUI();
    if (prefBtn) prefBtn.setAttribute("aria-expanded", "true");
  }

  function closePrefPanel() {
    if (!prefPanel) return;
    panelOpen = false;
    prefPanel.hidden = true;
    if (prefBtn) prefBtn.setAttribute("aria-expanded", "false");
  }

  function togglePrefPanel() {
    if (panelOpen) closePrefPanel();
    else openPrefPanel();
  }

  /* 主题双向同步：night→暗色；white/warm/green/default→亮色（default 按契约同步亮色主题并按默认纸面变量回落）。 */
  function syncThemeToBg(bg) {
    var mode = bg === "night" ? "dark" : "light";
    lastThemeApplied = Date.now();
    prefsBgState = bg;
    docThemeState = mode;
    docEl.setAttribute("data-ib-theme", mode);
    STORE.set("ib-theme", mode);
    if (current.config) {
      writeLocalTheme(current.config, mode);
      setDomTheme(current.config, mode);
    }
    setTimeout(function () { lastThemeApplied = 0; }, 120);
  }

  function updatePrefs(patch, opts) {
    opts = opts || {};
    var next = loadPrefs();
    Object.keys(patch).forEach(function (k) { next[k] = patch[k]; });
    var clean = savePrefs(next);
    applyPrefsToDom(clean);
    if (!opts.skipTheme) syncThemeToBg(clean.bg);
    if (!opts.skipSync) {
      try { window.dispatchEvent(new CustomEvent("ib-prefs-change", { detail: clean })); } catch (e) { /* ignore */ }
      document.dispatchEvent(new CustomEvent("ib-read-prefs-change", { detail: clean }));
    }
    refreshPrefUI();
    return clean;
  }

  /* 跨标签同步：收到其他标签页写入的偏好后重新应用 */
  window.addEventListener("storage", function (e) {
    if (e.key !== PREFS_KEY) return;
    var raw = null;
    try { raw = JSON.parse(e.newValue || "null"); } catch (err) { raw = null; }
    var prefs = sanitizePrefs(raw);
    storageGuardUntil = Date.now() + 300;
    syncingFromStorage = true;
    try {
      applyPrefsToDom(prefs);
      syncThemeToBg(prefs.bg);
      refreshPrefUI();
      try { window.dispatchEvent(new CustomEvent("ib-prefs-change", { detail: prefs })); } catch (err) { /* ignore */ }
    } finally {
      setTimeout(function () { syncingFromStorage = false; }, 30);
    }
  });

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (prefPanel && !prefPanel.contains(t) && !(prefBtn && prefBtn.contains(t))) {
      closePrefPanel();
    }
  }, false);

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" && e.key !== "Esc") return;
    if (panelOpen) {
      closePrefPanel();
      if (e.preventDefault) e.preventDefault();
      return;
    }
    var prefs = loadPrefs();
    if (prefs.focus) updatePrefs({ focus: false });
  });

  /* 把偏好应用到无顶栏页面（已通过首帧脚本写入属性）。 */
  function initPrefs() {
    ensurePrefUI();
    refreshPrefUI();
    var prefs = loadPrefs();
    /* 若 URL 由“从头阅读”进入，仅确保首页记录不被覆盖，不强制跳转。 */
    if (hasQueryFromStart()) {
      consumeFromStart();
    }
    return prefs;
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
    ensurePrefUI();
    refreshPrefUI();
    syncQuizzes();
    recordVisit();
    /* 若 recordVisit 未消费 ?from=start（如首页或无章节页），这里补消费一次 */
    if (hasQueryFromStart()) consumeFromStart();
  }

  function syncFromUserThemeToggle() {
    var mode = modeFromDom() || validMode(docEl.getAttribute("data-ib-theme"));
    if (!mode) return;
    docThemeState = mode;
    docEl.setAttribute("data-ib-theme", mode);
    if (STORE.get("ib-theme") !== mode) STORE.set("ib-theme", mode);
    if (current.config) writeLocalTheme(current.config, mode);
    var prefs = loadPrefs();
    var wantBg = mode === "dark" ? "night" : lastLightOf(prefs);
    if (prefs.bg !== wantBg) {
      if (mode === "dark" && prefs.bg !== "night") {
        writeLastLightStore(prefs.bg);
      }
      prefs.bg = wantBg;
      savePrefs(prefs);
    }
    prefsBgState = prefs.bg;
    applyPrefsToDom(prefs);
    refreshPrefUI();
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var themeBtn = t.closest("[data-theme-toggle], #themeToggle, #themeToggleBtn, #themeBtn");
    if (themeBtn) {
      syncFromUserThemeToggle();
      setTimeout(syncFromUserThemeToggle, 0);
    }
  }, false);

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
  window.addEventListener("pagehide", function () { if (!boundAtHead) flushRead(); });
  window.addEventListener("beforeunload", function () { if (!boundAtHead) flushRead(); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushRead();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  window.addEventListener("load", markBooted);
  if (document.readyState === "complete") markBooted();

  if (window.MutationObserver) {
    new MutationObserver(function () {
      scheduleRead();
      scheduleQuizzes();
      scheduleTopbarHeight();
      if (!prefBtn) ensurePrefUI();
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
    syncQuizzes: syncQuizzes,
    prefs: {
      key: PREFS_KEY,
      lastLightKey: LAST_LIGHT_KEY,
      defaults: PREFS_DEFAULT,
      load: loadPrefs,
      save: function (p) { var c = savePrefs(p); applyPrefsToDom(c); return c; },
      update: updatePrefs,
      reset: function () { return updatePrefs({ size: 16, font: "sans", leading: "normal", bg: "default", focus: false }); },
      apply: function (p) { var c = sanitizePrefs(p); applyPrefsToDom(c); syncThemeToBg(c.bg); refreshPrefUI(); return c; }
    },
    readLastReadMap: readLastReadMap,
    isHomeTarget: isHomeTarget
  };
})();
