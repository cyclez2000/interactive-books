/* ============================================================
   VOICE REFIT · 手记与章末自检本机保存
   只处理 [data-refit-note] 与 .self-check，不碰各书原有 data-note。
   存储键基于稳定的逻辑路径：books/<书目录>/<相对页面>
   兼容旧版 voice-refit-note:${location.pathname}:${id}。
   ============================================================ */
(function () {
  "use strict";
  if (window.VoiceNotes) return;

  var PREFIX = "voice-refit-note:";
  var SELF_PREFIX = "voice-selfcheck:";
  var timers = {};
  var pending = {};
  var selfTimers = {};

  function logicalPath(pathname) {
    var p = pathname == null ? location.pathname : String(pathname);
    try { p = decodeURIComponent(p); } catch (e) { /* 保留原始路径 */ }
    p = p.replace(/\\/g, "/");
    var marker = "/books/";
    var i = p.lastIndexOf(marker);
    if (i >= 0) p = p.slice(i + 1);
    else if (p.indexOf("books/") !== 0) {
      var j = p.indexOf(marker);
      if (j >= 0) p = p.slice(j + 1);
    }
    p = p.replace(/^\/+/, "").replace(/\/{2,}/g, "/");
    return p || "index.html";
  }

  function pageKey(pathname) {
    return logicalPath(pathname);
  }

  function noteKeyOf(el, pathname) {
    var id = el.getAttribute("data-refit-note") || el.id || "note";
    return PREFIX + pageKey(pathname) + ":" + id;
  }

  function legacyKeysOf(el) {
    var id = el.getAttribute("data-refit-note") || el.id || "note";
    var out = [PREFIX + location.pathname + ":" + id];
    try {
      var decoded = decodeURIComponent(location.pathname);
      var alt = PREFIX + decoded + ":" + id;
      if (out.indexOf(alt) < 0) out.push(alt);
    } catch (e) { /* ignore */ }
    return out;
  }

  function readLocal(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function writeLocal(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return true;
    } catch (e) { return false; }
  }

  function statusOf(el) {
    var host = el.closest(".workbench, .voice-note, .note, .handnote") || document;
    return host.querySelector("[data-refit-note-status]");
  }

  function setStatus(el, text, ok) {
    var s = statusOf(el);
    if (!s) return;
    s.textContent = text;
    if (ok) s.classList.add("good-text");
    else s.classList.remove("good-text");
  }

  function load(el) {
    try {
      var key = noteKeyOf(el);
      var v = readLocal(key);
      if (v === null) {
        var legacy = legacyKeysOf(el);
        for (var i = 0; i < legacy.length; i++) {
          v = readLocal(legacy[i]);
          if (v !== null) {
            writeLocal(key, v);
            break;
          }
        }
      }
      if (v !== null) el.value = v;
    } catch (e) { /* file:// 或隐私模式：静默降级 */ }
  }

  function save(el) {
    var key = noteKeyOf(el);
    if (timers[key] != null) {
      clearTimeout(timers[key]);
      delete timers[key];
    }
    if (pending[key] === el) delete pending[key];
    try {
      if (el.value.trim()) {
        localStorage.setItem(key, el.value);
      } else {
        localStorage.removeItem(key);
        var legacy = legacyKeysOf(el);
        for (var i = 0; i < legacy.length; i++) {
          try { localStorage.removeItem(legacy[i]); } catch (e2) { /* ignore */ }
        }
      }
      setStatus(el, el.value.trim() ? "✓ 已存本机" : "已清空这条手记", true);
    } catch (e) {
      setStatus(el, "浏览器未允许本地保存", false);
    }
  }

  /* 只落盘正在等待防抖保存的输入框，避免旧标签页在退出时覆盖更新的内容。 */
  function flushPending() {
    var keys = Object.keys(pending);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var el = pending[key];
      if (timers[key] != null) {
        clearTimeout(timers[key]);
        delete timers[key];
      }
      delete pending[key];
      if (el) save(el);
    }
  }

  function flushElement(el) {
    if (!el || !el.matches || !el.matches("textarea[data-refit-note]")) return;
    var key = noteKeyOf(el);
    if (pending[key] !== el) return;
    if (timers[key] != null) {
      clearTimeout(timers[key]);
      delete timers[key];
    }
    delete pending[key];
    save(el);
  }

  function init(root) {
    (root || document).querySelectorAll("textarea[data-refit-note]").forEach(function (el) {
      if (el.getAttribute("data-refit-loaded") === "1") return;
      el.setAttribute("data-refit-loaded", "1");
      load(el);
    });
    initSelfChecks(root || document);
  }

  /* ---------- .self-check：按规范化页面路径 + 复选框序号持久化 ---------- */
  function selfCheckBoxes(root) {
    return Array.prototype.slice.call((root || document).querySelectorAll('.self-check input[type="checkbox"]'));
  }

  function selfCheckKey(index, pathname) {
    return SELF_PREFIX + pageKey(pathname) + ":" + String(index);
  }

  function initSelfCheck(box, index) {
    if (!box || box.getAttribute("data-voice-selfcheck-index") != null) return;
    box.setAttribute("data-voice-selfcheck-index", String(index));
    var v = readLocal(selfCheckKey(index));
    if (v === "1") box.checked = true;
    else if (v === "0") box.checked = false;
  }

  function initSelfChecks(root) {
    var boxes = selfCheckBoxes(root);
    for (var i = 0; i < boxes.length; i++) initSelfCheck(boxes[i], i);
  }

  function saveSelfCheck(box) {
    var boxes = selfCheckBoxes(document);
    var index = boxes.indexOf(box);
    if (index < 0) return;
    try { localStorage.setItem(selfCheckKey(index), box.checked ? "1" : "0"); } catch (e) { /* ignore */ }
  }

  document.addEventListener("focusin", function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches("textarea[data-refit-note]")) return;
    if (el.getAttribute("data-refit-loaded") !== "1") {
      el.setAttribute("data-refit-loaded", "1");
      load(el);
    }
  });

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches("textarea[data-refit-note]")) return;
    var key = noteKeyOf(el);
    clearTimeout(timers[key]);
    pending[key] = el;
    timers[key] = setTimeout(function () { save(el); }, 420);
  });

  document.addEventListener("focusout", function (e) {
    flushElement(e.target);
  }, true);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushPending();
  });

  window.addEventListener("pagehide", flushPending);

  document.addEventListener("change", function (e) {
    var box = e.target;
    if (!box || !box.matches || !box.matches('.self-check input[type="checkbox"]')) return;
    saveSelfCheck(box);
  });

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest && e.target.closest("[data-refit-note-clear]");
    if (!btn) return;
    var id = btn.getAttribute("data-refit-note-clear");
    var el = document.querySelector('textarea[data-refit-note="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    if (!el) return;
    var pendingKey = noteKeyOf(el);
    if (timers[pendingKey] != null) {
      clearTimeout(timers[pendingKey]);
      delete timers[pendingKey];
    }
    if (pending[pendingKey] === el) delete pending[pendingKey];
    try { localStorage.removeItem(noteKeyOf(el)); } catch (err) { /* ignore */ }
    var legacy = legacyKeysOf(el);
    for (var i = 0; i < legacy.length; i++) {
      try { localStorage.removeItem(legacy[i]); } catch (err2) { /* ignore */ }
    }
    el.value = "";
    setStatus(el, "已清空这条手记", false);
  });

  /* SPA / 动态插入的输入框也能自动接管 */
  if (window.MutationObserver) {
    var observer = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var added = mutations[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var node = added[j];
          if (node.nodeType !== 1) continue;
          if (node.matches && node.matches("textarea[data-refit-note]")) {
            if (node.getAttribute("data-refit-loaded") !== "1") {
              node.setAttribute("data-refit-loaded", "1");
              load(node);
            }
          }
          if (node.querySelectorAll) init(node);
        }
      }
      // 动态增加/移除复选框后重新对齐序号，不覆盖用户刚写入的值。
      var boxes = selfCheckBoxes(document);
      for (var k = 0; k < boxes.length; k++) {
        if (boxes[k].getAttribute("data-voice-selfcheck-index") == null) {
          var v = readLocal(selfCheckKey(k));
          if (v === "1") boxes[k].checked = true;
          else if (v === "0") boxes[k].checked = false;
          boxes[k].setAttribute("data-voice-selfcheck-index", String(k));
        }
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  window.VoiceNotes = {
    init: init,
    load: load,
    save: save,
    flush: flushPending,
    logicalPath: logicalPath,
    pageKey: pageKey,
    keyOf: function (el) { return noteKeyOf(el); },
    selfCheckKey: selfCheckKey,
    selfCheckEnabled: true
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(document); });
  else init(document);
})();
