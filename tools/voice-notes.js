/* ============================================================
   VOICE REFIT · 手记本机保存（仅处理 [data-refit-note]，不碰各书原有 data-note）
   用法：<script src="../assets/voice-notes.js"></script>
   SPA 动态插入的 textarea 也能通过事件委托保存。
   ============================================================ */
(function () {
  "use strict";
  if (window.VoiceNotes) return;

  var PREFIX = "voice-refit-note:";
  var timers = {};

  function keyOf(el) {
    var id = el.getAttribute("data-refit-note") || el.id || "note";
    return PREFIX + location.pathname + ":" + id;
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
      var v = localStorage.getItem(keyOf(el));
      if (v !== null) el.value = v;
    } catch (e) { /* file:// 或隐私模式：静默降级 */ }
  }

  function save(el) {
    try {
      if (el.value.trim()) localStorage.setItem(keyOf(el), el.value);
      else localStorage.removeItem(keyOf(el));
      setStatus(el, el.value.trim() ? "✓ 已存本机" : "已清空这条手记", true);
    } catch (e) {
      setStatus(el, "浏览器未允许本地保存", false);
    }
  }

  function init(root) {
    (root || document).querySelectorAll("textarea[data-refit-note]").forEach(function (el) {
      if (el.getAttribute("data-refit-loaded") === "1") return;
      el.setAttribute("data-refit-loaded", "1");
      load(el);
    });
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
    clearTimeout(timers[keyOf(el)]);
    timers[keyOf(el)] = setTimeout(function () { save(el); }, 420);
  });

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest && e.target.closest("[data-refit-note-clear]");
    if (!btn) return;
    var id = btn.getAttribute("data-refit-note-clear");
    var el = document.querySelector('textarea[data-refit-note="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    if (!el) return;
    try { localStorage.removeItem(keyOf(el)); } catch (err) { /* ignore */ }
    el.value = "";
    setStatus(el, "已清空这条手记", false);
  });

  window.VoiceNotes = { init: init, load: load, save: save };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { init(document); });
  else init(document);
})();
