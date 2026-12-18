/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 随身手册
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.NVC_DATA;
  var ICONS = window.NVC_ICONS;
  var currentTab = "quick";
  var frameMode = "express";
  var tabMeta = [
    { id: "quick", label: "四耳速查", en: "QUICK SHEET", icon: "ear" },
    { id: "words", label: "感受 / 需要词库", en: "WORD BANK", icon: "weather" },
    { id: "boundary", label: "边界与误用", en: "BOUNDARIES", icon: "compass" },
    { id: "glossary", label: "术语馆", en: "GLOSSARY", icon: "book" }
  ];

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, size) { return ICONS.svg(name, size || 18); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function quickHtml() {
    var frames = DATA.quickFrames;
    var active = frames[frameMode] || frames.express;
    var other = frameMode === "express" ? "listen" : "express";
    return (
      '<div class="quick-intro">' +
        '<p>不必背四句完整台词。先记住四个问题，再把它们连成一句人话。真实对话里，说到其中一层，往往已经足够改变空气。</p>' +
      '</div>' +
      '<div class="frame-tabs" role="tablist" aria-label="选择表达或倾听">' +
        '<button class="frame-tab' + (frameMode === "express" ? " is-active" : "") + '" type="button" role="tab" aria-selected="' + (frameMode === "express") + '" data-frame="express"><span class="frame-tab-k">01</span>' + esc(frames.express.label) + '<small>' + esc(frames.express.en) + '</small></button>' +
        '<button class="frame-tab' + (frameMode === "listen" ? " is-active" : "") + '" type="button" role="tab" aria-selected="' + (frameMode === "listen") + '" data-frame="listen"><span class="frame-tab-k">02</span>' + esc(frames.listen.label) + '<small>' + esc(frames.listen.en) + '</small></button>' +
      '</div>' +
      '<div class="frame-card">' +
        '<div class="frame-steps">' +
          active.steps.map(function (s, i) {
            return (
              '<div class="frame-step">' +
                '<div class="frame-step-head"><span class="frame-step-no">0' + (i + 1) + '</span><span class="frame-step-ch">' + esc(s.ch) + '</span></div>' +
                '<p class="frame-prompt">' + esc(s.prompt) + '</p>' +
                '<p class="frame-hint">' + esc(s.hint) + '</p>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
        '<div class="frame-example">' +
          '<span class="preview-label">先填三行骨架</span>' +
          '<p class="frame-skeleton">' + (active.skeleton || []).map(function (line) { return esc(line); }).join("<br>") + '</p>' +
        '</div>' +
        '<details class="note-example frame-example-details">' +
          '<summary>连起来是什么样 · 展开看范例与病文对照</summary>' +
          '<div class="ne-grid">' +
            '<div class="ne-good"><b>合格范例</b><p>' + esc(active.example) + '</p></div>' +
            '<div class="ne-bad"><b>常见病文</b><p>' + esc(active.bad || "") + '</p><p class="ne-why">病在哪：' + esc(active.why || "") + '</p></div>' +
          '</div>' +
        '</details>' +
        '<button class="link-btn frame-switch" type="button" id="frameSwitch">换成「' + esc(other.label) + '」的视角 ' + icon("arrow-right", 14) + '</button>' +
      '</div>' +
      '<p class="frames-note">' + icon("ear", 16) + ' ' + esc(frames.note) + '</p>' +
      '<div class="quick-mistakes">' +
        '<div class="subhead"><span class="eyebrow"><span class="eyebrow-dash"></span>DON’T TURN IT INTO A SCRIPT</span><h2>四个常见的小走样</h2></div>' +
        '<div class="mistake-grid">' +
          DATA.quickMistakes.map(function (m, i) {
            return '<div class="mistake-card"><span class="mistake-no">0' + (i + 1) + '</span><div><h3>' + esc(m.wrong) + '</h3><p>' + esc(m.right) + '</p></div></div>';
          }).join("") +
        '</div>' +
      '</div>'
    );
  }

  function wordsHtml() {
    return (
      '<div class="wordbank-intro">' +
        '<p>词库不是考试范围。它只是提示：当「没事」「有点烦」不够用时，可以往哪里找更准确的词。点任意一个词，就能复制到剪贴板。</p>' +
        '<label class="search-field" for="wordSearch">' + icon("compass", 17) + '<input id="wordSearch" type="search" placeholder="搜一个感受或需要，例如：委屈、尊重" autocomplete="off"><span class="search-count" id="wordCount"></span></label>' +
      '</div>' +
      '<div class="word-cols" id="wordCols">' +
        '<section class="word-col" aria-labelledby="feelColTitle">' +
          '<div class="word-col-head"><span class="word-col-k">FEELINGS</span><h2 id="feelColTitle">感受词库</h2><p>描述你内在的天气。尽量不用「我觉得你……」。</p></div>' +
          DATA.feelings.map(function (g) {
            return '<div class="word-group" data-word-group>' +
              '<div class="word-group-head"><h3>' + esc(g.name) + '</h3><span>' + esc(g.tag) + '</span></div>' +
              '<div class="word-list">' + g.words.map(function (w) { return '<button class="lex-word" type="button" data-word="' + esc(w) + '">' + esc(w) + '</button>'; }).join("") + '</div>' +
            '</div>';
          }).join("") +
          '<div class="lex-aside">' +
            '<p><b>身体线索不是感受词。</b>「胸口发紧」「呼吸变浅」是身体信号，它们可以帮你找到「害怕」「委屈」或「着急」。</p>' +
            '<p><b>伪感受不是坏词。</b>「被忽视」「被利用」常带着对他人的判断；把它们当路标，再往内走一步。</p>' +
          '</div>' +
        '</section>' +
        '<section class="word-col" aria-labelledby="needColTitle">' +
          '<div class="word-col-head"><span class="word-col-k">NEEDS</span><h2 id="needColTitle">需要词库</h2><p>描述你珍视的生命状态。试着不绑定某个人、某个时间、某个动作。</p></div>' +
          DATA.needs.map(function (g) {
            return '<div class="word-group" data-word-group>' +
              '<div class="word-group-head"><h3>' + esc(g.name) + ' <small>' + esc(g.en) + '</small></h3></div>' +
              '<div class="word-list">' + g.words.map(function (w) { return '<button class="lex-word" type="button" data-word="' + esc(w) + '">' + esc(w) + '</button>'; }).join("") + '</div>' +
            '</div>';
          }).join("") +
          '<div class="lex-aside">' +
            '<p><b>需要不是策略。</b>「尊重、安心、休息」是普遍状态；「今晚洗碗」「每天九点回家」是满足需要的具体办法。一个需要，可以有很多条路。</p>' +
            '<p><b>需要没有高低。</b>不需要证明自己「值得」休息、被看见或被爱。</p>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="word-empty" id="wordEmpty" hidden><p>没有找到这个词。也许它藏在另一个说法里——或者，试着直接用身体的感觉起个名字：紧、热、沉、酸、麻。</p></div>' +
      '<p class="lex-note">以上为教程整理的练习词表，参考 NVC 常见感受与需要清单，并非原书逐字词表，也不构成心理评估。</p>'
    );
  }

  function boundaryHtml() {
    return (
      '<div class="boundary-top">' +
        '<div class="boundary-lead">' +
          '<p class="eyebrow"><span class="eyebrow-dash"></span>READ WITH CARE</p>' +
          '<h2>在把它用在别人身上之前，先读完这一页。</h2>' +
          '<p>非暴力沟通不是让所有人都变得更温顺的工具。它从「怎样让生命更丰盈」出发，也因此必须承认：有些时候，最负责的「非暴力」是设边界、离开现场、求助——而不是把话说得更柔软。</p>' +
        '</div>' +
        '<div class="boundary-pairs">' +
          DATA.boundaryPairs.map(function (p) {
            return '<div class="boundary-pair"><span class="boundary-not"><i>不是</i>' + esc(p.isNot) + '</span><span class="boundary-arrow" aria-hidden="true">→</span><p>' + esc(p.is) + '</p></div>';
          }).join("") +
        '</div>' +
      '</div>' +
      '<section class="danger-block">' +
        '<div class="danger-icon" aria-hidden="true">' + icon("compass", 28) + '</div>' +
        '<div class="danger-copy">' +
          '<p class="eyebrow"><span class="eyebrow-dash"></span>SAFETY BEFORE DIALOGUE</p>' +
          '<h2>这些时候，先不练沟通</h2>' +
          '<ul class="danger-list">' + DATA.whenNot.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul>' +
          '<p class="danger-actions"><b>先做能让自己安全的事：</b>离开现场、联系可信任的人、保留必要记录、寻求当地紧急服务、法律援助或专业心理支持。若你在组织内遭遇骚扰或霸凌，也可以寻找可信的同事、上级、HR 或工会支持。</p>' +
        '</div>' +
      '</section>' +
      '<section class="misuse-block">' +
        '<div class="subhead"><span class="eyebrow"><span class="eyebrow-dash"></span>COMMON MISUSES</span><h2>四种最常见的误用</h2></div>' +
        '<div class="misuse-grid">' +
          DATA.misuses.map(function (m, i) {
            return '<article class="misuse-card"><span class="misuse-no">0' + (i + 1) + '</span><h3>' + esc(m.title) + '</h3><p>' + esc(m.text) + '</p></article>';
          }).join("") +
        '</div>' +
      '</section>' +
      '<section class="critical-block">' +
        '<div class="subhead"><span class="eyebrow"><span class="eyebrow-dash"></span>CRITICAL NOTES</span><h2>带着这些提醒，继续练习</h2></div>' +
        '<div class="critical-list">' +
          DATA.criticalNotes.map(function (n, i) { return '<p><span>' + String(i + 1).padStart(2, "0") + '</span>' + esc(n) + '</p>'; }).join("") +
        '</div>' +
      '</section>'
    );
  }

  function glossaryHtml() {
    var groups = ["总览", "四要素", "语言陷阱", "倾听与自我", "态度"];
    return (
      '<div class="glossary-intro">' +
        '<p>下面这些词，是这套练习里会反复遇到的概念。释义按卢森堡原书与 NVC 培训常见用法整理；涉及原书处只作转述，不冒充逐字引文。遇到与你的版本不一致之处，以原书和你自己的判断为准。</p>' +
        '<label class="search-field" for="termSearch">' + icon("book", 17) + '<input id="termSearch" type="search" placeholder="搜一个术语或关键词，例如：请求、豺狗" autocomplete="off"><span class="search-count" id="termCount"></span></label>' +
      '</div>' +
      '<div class="glossary-list" id="glossaryList">' +
        groups.map(function (group) {
          var items = DATA.glossary.filter(function (g) { return g.group === group; });
          if (!items.length) return "";
          return (
            '<section class="glossary-group" data-glossary-group>' +
              '<h2 class="glossary-group-title">' + esc(group) + ' <span>/ ' + items.length + '</span></h2>' +
              '<div class="term-list">' +
                items.map(function (g, i) {
                  return (
                    '<details class="term-card" data-term-search="' + esc((g.term + " " + g.en + " " + g.text).toLowerCase()) + '"' + (group === "总览" && i === 0 ? " open" : "") + '>' +
                      '<summary><span class="term-name">' + esc(g.term) + '</span><span class="term-en">' + esc(g.en) + '</span><span class="term-plus" aria-hidden="true">+</span></summary>' +
                      '<div class="term-body"><p>' + esc(g.text) + '</p></div>' +
                    '</details>'
                  );
                }).join("") +
              '</div>' +
            '</section>'
          );
        }).join("") +
      '</div>' +
      '<div class="word-empty" id="termEmpty" hidden><p>没有找到这个术语。试试更短的关键词，或者去「四耳速查」看看。</p></div>' +
      '<p class="lex-note">共 ' + DATA.glossary.length + ' 个词条 · 「四只耳朵」「豺狗 / 长颈鹿」为本教程或培训传统中的记忆比喻，不是卢森堡原书的正式术语。</p>'
    );
  }

  function routesHtml() {
    return (
      '<section class="routes-block" aria-labelledby="routesTitle">' +
        '<div class="subhead"><span class="eyebrow"><span class="eyebrow-dash"></span>WAYS IN</span><h2 id="routesTitle">三种走法，选一种今天做得完的</h2><p class="subhead-lede">不用一次改变所有关系。挑一条你现在有余力的路，先走一小段。</p></div>' +
        '<div class="route-grid">' +
          DATA.routes.map(function (r) {
            return (
              '<article class="route-card">' +
                '<p class="route-label">' + esc(r.label) + '</p>' +
                '<h3>' + esc(r.title) + '</h3>' +
                '<p class="route-time">' + esc(r.time) + '</p>' +
                '<p class="route-desc">' + esc(r.desc) + '</p>' +
                '<ul class="route-steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("") + '</ul>' +
                '<p class="route-out"><span>留下</span>' + esc(r.output) + '</p>' +
              '</article>'
            );
          }).join("") +
        '</div>' +
      '</section>'
    );
  }

  function renderPanel(root, tab, api) {
    var panel = qs("#handbookPanel", root);
    if (!panel) return;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "htab-" + tab);
    if (tab === "quick") {
      panel.innerHTML = quickHtml();
      qsa("[data-frame]", panel).forEach(function (btn) {
        btn.addEventListener("click", function () {
          frameMode = btn.getAttribute("data-frame");
          renderPanel(root, "quick", api);
        });
      });
      var sw = qs("#frameSwitch", panel);
      if (sw) sw.addEventListener("click", function () {
        frameMode = frameMode === "express" ? "listen" : "express";
        renderPanel(root, "quick", api);
      });
    } else if (tab === "words") {
      panel.innerHTML = wordsHtml();
      bindWords(panel, api);
    } else if (tab === "boundary") {
      panel.innerHTML = boundaryHtml();
    } else {
      panel.innerHTML = glossaryHtml();
      bindGlossary(panel);
    }
  }

  function bindWords(panel, api) {
    var search = qs("#wordSearch", panel);
    var count = qs("#wordCount", panel);
    var empty = qs("#wordEmpty", panel);
    var groups = qsa("[data-word-group]", panel);
    var words = qsa(".lex-word", panel);

    function filter() {
      var q = (search.value || "").trim().toLowerCase();
      var shown = 0;
      groups.forEach(function (group) {
        var visibleInGroup = 0;
        qsa(".lex-word", group).forEach(function (w) {
          var match = !q || w.getAttribute("data-word").toLowerCase().indexOf(q) !== -1;
          w.hidden = !match;
          if (match) { visibleInGroup += 1; shown += 1; }
        });
        group.hidden = visibleInGroup === 0;
      });
      count.textContent = q ? shown + " 个匹配" : "共 " + words.length + " 个词";
      empty.hidden = shown !== 0;
    }

    search.addEventListener("input", filter);
    words.forEach(function (w) {
      w.addEventListener("click", function () {
        var word = w.getAttribute("data-word");
        Promise.resolve(api.copy(word)).then(function (ok) {
          api.toast(ok ? "已复制「" + word + "」" : "复制失败，请手动记下「" + word + "」");
          if (ok) {
            w.classList.add("is-copied");
            setTimeout(function () { w.classList.remove("is-copied"); }, 900);
          }
        });
      });
    });
    filter();
  }

  function bindGlossary(panel) {
    var search = qs("#termSearch", panel);
    var count = qs("#termCount", panel);
    var empty = qs("#termEmpty", panel);
    var groups = qsa("[data-glossary-group]", panel);
    var cards = qsa(".term-card", panel);

    function filter() {
      var q = (search.value || "").trim().toLowerCase();
      var shown = 0;
      groups.forEach(function (group) {
        var visible = 0;
        qsa(".term-card", group).forEach(function (card) {
          var match = !q || card.getAttribute("data-term-search").indexOf(q) !== -1;
          card.hidden = !match;
          if (match) { visible += 1; shown += 1; }
          if (q && match) card.open = true;
        });
        group.hidden = visible === 0;
      });
      count.textContent = q ? shown + " 个匹配" : "共 " + cards.length + " 个词条";
      empty.hidden = shown !== 0;
    }

    search.addEventListener("input", filter);
    filter();
  }

  function updateTabs(root) {
    qsa("[data-htab]", root).forEach(function (btn) {
      var on = btn.getAttribute("data-htab") === currentTab;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.setAttribute("tabindex", on ? "0" : "-1");
    });
  }

  window.NVC_HANDBOOK = {
    render: function (root, tab, api) {
      currentTab = ["quick", "words", "boundary", "glossary"].indexOf(tab) !== -1 ? tab : "quick";
      root.innerHTML =
        '<header class="page-head handbook-head">' +
          '<div class="page-head-main">' +
            '<p class="eyebrow"><span class="eyebrow-dash"></span>FIELD NOTES · 随身手册</p>' +
            '<h1>忘了词的时候，<br><em>翻到这一页。</em></h1>' +
            '<p class="page-head-lede">这里没有需要背的标准答案。四张速查卡、两本词库、一页边界提醒和一份术语馆，够你在卡住的时候找回方向。</p>' +
          '</div>' +
          '<div class="page-head-aside handbook-aside">' +
            '<span class="aside-big">4</span>' +
            '<p>只耳朵<br><span>听起来像一首歌</span></p>' +
            '<div class="aside-rule"></div>' +
            '<p class="aside-small">“先听见，再回应。<br>先理解，再决定。”</p>' +
          '</div>' +
        '</header>' +
        '<div class="handbook-tabs-wrap">' +
          '<div class="handbook-tabs" role="tablist" aria-label="手册分区">' +
            tabMeta.map(function (t) {
              return '<button class="handbook-tab" id="htab-' + t.id + '" type="button" role="tab" data-htab="' + t.id + '" aria-selected="false" aria-controls="handbookPanel"><span class="handbook-tab-icon">' + icon(t.icon, 18) + '</span><span class="handbook-tab-label">' + esc(t.label) + '</span><span class="handbook-tab-en">' + esc(t.en) + '</span></button>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="handbook-panel" id="handbookPanel"></div>' +
        routesHtml();
      updateTabs(root);
      renderPanel(root, currentTab, api);
      qsa("[data-htab]", root).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var next = btn.getAttribute("data-htab");
          if (next === currentTab) return;
          currentTab = next;
          updateTabs(root);
          renderPanel(root, currentTab, api);
          api.replaceHash("#handbook" + (currentTab === "quick" ? "" : "/" + currentTab));
        });
      });
    }
  };
})();
