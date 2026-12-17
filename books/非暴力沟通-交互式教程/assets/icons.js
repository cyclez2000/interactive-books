/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 线性图标（全部内联，无外部依赖）
   ========================================================================== */
(function () {
  "use strict";

  function wrap(body, size) {
    return '<svg class="icon" width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + "</svg>";
  }

  var paths = {
    camera: '<path d="M3.5 8.5h3l1.4-2.2h8.2l1.4 2.2h3v10h-17z"/><circle cx="12" cy="13.3" r="3.2"/><path d="M18.2 11h.01"/>',
    weather: '<path d="M7 16.5a4 4 0 0 1-.3-8A5.6 5.6 0 0 1 17.4 8a3.9 3.9 0 0 1 .6 7.7"/><path d="M8 19.5l-.7 1.4M12 19.5l-.7 1.4M16 19.5l-.7 1.4"/>',
    roots: '<path d="M12 3v8"/><path d="M12 7c-2.6 0-4.4-1.2-5.5-3.5M12 8c2.2 0 4-1 5.2-2.8"/><path d="M12 11c-3 0-5 1.6-6.2 4.5M12 11c3 0 5 1.6 6.2 4.5"/><path d="M12 11c-1.4 2.2-2 4.4-2 7M12 11c1.4 2.2 2 4.4 2 7"/>',
    target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><path d="M12 2.2v3M21.8 12h-3M12 21.8v-3M2.2 12h3"/>',
    noise: '<path d="M3 12h2l1.8-5 3.2 10 3-12 3.2 10L18 8l3 4"/><path d="M4 19.5h16" opacity=".5"/>',
    echo: '<path d="M4 10.5V8a2 2 0 0 1 2-2h9a3 3 0 0 1 0 6H9"/><path d="M6.5 14.5A3.5 3.5 0 1 0 10 18h6.5"/><path d="M4 17c1.4 2.2 3.4 3.5 6 3.5"/><path d="M16 16.5c1.7-.4 3.1-1.3 4.2-2.8"/>',
    spark: '<path d="M12.2 2.7l1.5 5.1 4.6-2.4-2.5 4.6 5 1.5-5.2 1.7 2.5 4.6-4.8-2.2-1 5.2-1.6-5.1-4.7 2.4 2.6-4.6-5-1.6 5.2-1.7L6.2 5.3l4.5 2.3z"/>',
    bloom: '<path d="M12 12c-1.8-3.6-1.2-6.8 0-9 1.2 2.2 1.8 5.4 0 9z"/><path d="M12 12c3.6-1.8 6.8-1.2 9 0-2.2 1.2-5.4 1.8-9 0z"/><path d="M12 12c1.8 3.6 1.2 6.8 0 9-1.2-2.2-1.8-5.4 0-9z"/><path d="M12 12c-3.6 1.8-6.8 1.2-9 0 2.2-1.2 5.4-1.8 9 0z"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    moon: '<path d="M20.3 15.2A8.8 8.8 0 0 1 8.8 3.7a8.9 8.9 0 1 0 11.5 11.5z"/>',
    screen: '<rect x="3" y="4.2" width="18" height="12.5" rx="1.8"/><path d="M8 20h8M12 16.7V20"/><path d="M7.5 9.5h5M7.5 12.2h8"/>',
    message: '<path d="M4 5.2h16v11.2H9.6L5.2 20v-3.6H4z"/><path d="M8 9.4h8M8 12.6h5"/>',
    "arrow-right": '<path d="M4 12h15.2M13.4 6l6 6-6 6"/>',
    "arrow-left": '<path d="M20 12H4.8M10.6 6l-6 6 6 6"/>',
    "arrow-up-right": '<path d="M6.5 17.5l11-11M8.5 6.5h9v9"/>',
    "arrow-down": '<path d="M12 4v15.2M6 13.4l6 6 6-6"/>',
    check: '<path d="M4.5 12.5l4.8 4.8L19.7 6.8"/>',
    close: '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    copy: '<rect x="8" y="8" width="11.2" height="11.2" rx="1.5"/><path d="M16 8V6.2A1.7 1.7 0 0 0 14.3 4.5H6.2A1.7 1.7 0 0 0 4.5 6.2v8.1A1.7 1.7 0 0 0 6.2 16H8"/>',
    download: '<path d="M12 3.5v11.2M7.2 10.4l4.8 4.8 4.8-4.8M4 20h16"/>',
    refresh: '<path d="M20 7.5V3.8m0 0h-3.7M20 3.8l-3.3 3.3A7.4 7.4 0 1 0 19.2 14"/><path d="M4 16.5v3.7m0 0h3.7M4 20.2l3.3-3.3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    book: '<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H20v15.6H6.2A2.2 2.2 0 0 0 4 20.8z"/><path d="M4 5.2v15.6M8 7.5h8M8 11h6"/>',
    note: '<path d="M5 3.8h14v16.4H5z"/><path d="M8.4 8h7.2M8.4 11.5h7.2M8.4 15h4.4"/>',
    play: '<path d="M8.5 5.5l9.5 6.5-9.5 6.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    trash: '<path d="M4.5 6.5h15M9.2 6.5V4.2h5.6v2.3M6.5 6.5l.9 13.3h9.2l.9-13.3M10 10.2v5.8M14 10.2v5.8"/>',
    ear: '<path d="M7 9.2A5.2 5.2 0 0 1 17.4 9c0 2.4-1.4 3.5-2.8 4.5-1.1.8-1.8 1.4-1.8 2.8a2.6 2.6 0 0 1-5 1"/><path d="M10.3 9.4c.2-1.2 1-1.8 2-1.8 1.4 0 2.3.9 2.3 2.1 0 1.1-.7 1.7-1.6 2.4"/>',
    compass: '<circle cx="12" cy="12" r="8.8"/><path d="M15.6 8.4l-2.2 5-5 2.2 2.2-5z"/><circle cx="12" cy="12" r=".8" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    quote: '<path d="M5 11.4c0-2.7 1.8-4.7 4.3-5.2v2.3c-1.2.3-1.9 1.1-2 2.4H9v4.9H5zM14 11.4c0-2.7 1.8-4.7 4.3-5.2v2.3c-1.2.3-1.9 1.1-2 2.4H18v4.9h-4z"/>'
  };

  window.NVC_ICONS = {
    path: paths,
    svg: function (name, size, extraClass) {
      var body = paths[name] || paths.ear;
      return wrap(body, size).replace('class="icon"', 'class="icon' + (extraClass ? " " + extraClass : "") + '"');
    }
  };
})();
