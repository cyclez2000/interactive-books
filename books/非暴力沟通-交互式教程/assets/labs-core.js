/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 练习站公共工具
   ========================================================================== */
(function () {
  "use strict";

  var D = window.NVC_DATA;
  var IC = window.NVC_ICONS;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function icon(name, size) {
    return IC.svg(name || "ear", size || 20);
  }

  // Accept both (selector, scope) and (scope, selector) so call sites stay readable.
  function scopeArgs(a, b) {
    if (typeof a === "string") return { scope: b || document, selector: a };
    return { scope: a || document, selector: b };
  }

  function $(a, b) {
    var args = scopeArgs(a, b);
    return args.scope.querySelector(args.selector);
  }

  function $all(a, b) {
    var args = scopeArgs(a, b);
    return Array.prototype.slice.call(args.scope.querySelectorAll(args.selector));
  }

  function on(root, selector, event, handler) {
    $all(root, selector).forEach(function (el) {
      el.addEventListener(event, handler);
    });
  }

  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms || 200);
    };
  }

  function hasCard(api, id) {
    return !!(api.state.cards || []).filter(function (c) { return c.id === id; })[0];
  }

  /**
   * Save a notebook card and update a button's label.
   * api.addCard() upserts by card.id.
   */
  function saveToNotebook(api, card, btn, savedLabel) {
    api.addCard(card);
    if (btn) {
      btn.classList.add("is-saved");
      btn.innerHTML = icon("check", 16) + " <span>" + esc(savedLabel || "已存入练习册") + "</span>";
    }
    api.toast("已存入「我的练习册」");
  }

  function setSavedLabel(api, cardId, btn, defaultLabel) {
    if (!btn) return;
    if (hasCard(api, cardId)) {
      btn.classList.add("is-saved");
      btn.innerHTML = icon("check", 16) + " <span>更新练习册里的这张卡</span>";
    } else {
      btn.classList.remove("is-saved");
      btn.innerHTML = icon("book", 16) + " <span>" + esc(defaultLabel || "存入练习册") + "</span>";
    }
  }

  function debrief(opts) {
    return (
      '<section class="debrief" aria-label="拆开来看">' +
        '<div class="debrief-head">' +
          '<p class="eyebrow"><span class="eyebrow-dash"></span>拆开来看 · DEBRIEF</p>' +
          '<h2 class="debrief-title">' + opts.title + '</h2>' +
        '</div>' +
        '<div class="debrief-grid">' +
          '<div class="debrief-copy">' + opts.body + '</div>' +
          '<aside class="debrief-side">' + (opts.side || "") + '</aside>' +
        '</div>' +
      '</section>'
    );
  }

  function takeaway(text, label) {
    return (
      '<div class="takeaway-box">' +
        '<p class="side-label">' + esc(label || "带走一句话") + '</p>' +
        '<p class="takeaway-text">' + text + '</p>' +
      '</div>'
    );
  }

  function boundaryBox(title, text) {
    return (
      '<div class="boundary-box">' +
        '<p class="side-label"><span class="dot-warn" aria-hidden="true"></span>' + esc(title || "边界提醒") + '</p>' +
        '<p>' + text + '</p>' +
      '</div>'
    );
  }

  function pullquote(text, source) {
    return (
      '<blockquote class="pullquote">' +
        '<p>' + text + '</p>' +
        (source ? '<cite>' + source + '</cite>' : "") +
      '</blockquote>'
    );
  }

  function shuffleStable(arr, seed) {
    // deterministic order so review & tests stay reproducible
    var out = arr.slice();
    var s = seed || 7;
    for (var i = out.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      var j = Math.floor((s / 233280) * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  window.NVC_LABS = window.NVC_LABS || {};
  window.NVC_LAB_KIT = {
    esc: esc,
    icon: icon,
    $: $,
    $all: $all,
    on: on,
    debounce: debounce,
    hasCard: hasCard,
    saveToNotebook: saveToNotebook,
    setSavedLabel: setSavedLabel,
    debrief: debrief,
    takeaway: takeaway,
    boundaryBox: boundaryBox,
    pullquote: pullquote,
    shuffleStable: shuffleStable,
    D: D
  };
})();
