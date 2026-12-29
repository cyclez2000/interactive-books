/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 练习站 01–04
   ========================================================================== */
(function () {
  "use strict";

  var D = window.NVC_DATA;
  var K = window.NVC_LAB_KIT;
  var esc = K.esc;
  var icon = K.icon;

  /* ======================================================================
     STATION 01 · 观察 — 把事实放上台
     ====================================================================== */
  var observations = [
    {
      text: "这周有三个晚上，孩子的作业是我签的，你到家时孩子已经睡了。",
      correct: "obs",
      explain: "时间、行为都能核对；它没有评价你是一个怎样的伴侣，也没有猜你为什么晚归。"
    },
    {
      text: "你总是把答应的事忘掉。",
      correct: "comment",
      explain: "「总是」把几次具体的事概括成规律，「忘掉」还替对方写了动机。摄像机只能拍到某一次没有做到。"
    },
    {
      text: "你故意让我在客户面前难堪。",
      correct: "comment",
      explain: "「故意」是动机猜测。摄像机只能拍到你说了什么、客户什么反应，拍不到你心里的意图。"
    },
    {
      text: "你昨天下午在电话里说「这事我不想谈」，然后挂了电话。",
      correct: "obs",
      explain: "有具体时间、原话和行为。对方可以纠正细节，但不必先证明自己不是坏人。"
    },
    {
      text: "这个月你有五次十点后回家，你根本不在乎这个家。",
      correct: "mixed",
      explain: "前半句「五次十点后」是观察，后半句「根本不在乎」是评论。把两半拆开，各归其位。"
    },
    {
      text: "你最近越来越懒，碗在池子里堆了三天。",
      correct: "mixed",
      explain: "「越来越懒」是趋势判断加标签；「碗堆了三天」才是可以核对的事实。把前半句拿掉，句子就干净了。"
    }
  ];

  var obsLabels = { obs: "观察", comment: "评论", mixed: "混合" };

  var factScenes = [
    {
      id: "messy",
      label: "乱糟糟的客厅",
      raw: "你总是把家里弄得很乱。",
      tokens: [
        { text: "这周六下午我进客厅时", kind: "fact" },
        { text: "茶几上有三只没洗的杯子", kind: "fact" },
        { text: "沙发上搭着昨天的外套", kind: "fact" },
        { text: "门口还堆着两个快递箱", kind: "fact" },
        { text: "你太懒了", kind: "eval", reason: "「懒」是对人的标签，不是摄像机拍得到的行为。" },
        { text: "每次都这样", kind: "eval", reason: "「每次」是频率概括，摄像机不会替几次事件下总结。" }
      ],
      reference: "这周六下午我进客厅时，茶几上有三只没洗的杯子，沙发上搭着昨天的外套，门口还堆着两个快递箱。"
    },
    {
      id: "unheard",
      label: "没被回应的晚上",
      raw: "你从来不在乎我的感受。",
      tokens: [
        { text: "昨天晚上", kind: "fact" },
        { text: "我讲到被领导批评那件事时", kind: "fact" },
        { text: "你看了两次手机", kind: "fact" },
        { text: "我说完后你没有回应", kind: "fact" },
        { text: "你根本不在乎我", kind: "eval", reason: "「不在乎」是结论、也是读心；摄像机拍不到你心里的感受。" },
        { text: "你心里只有你自己", kind: "eval", reason: "这是对人的整体判断，不是那晚发生的事。" }
      ],
      reference: "昨天晚上，我讲到被领导批评那件事时，你看了两次手机；我说完后你没有回应。"
    },
    {
      id: "late",
      label: "三次约定",
      raw: "你老是迟到。",
      tokens: [
        { text: "这一周我们约了三次", kind: "fact" },
        { text: "周二和周四你分别在约定时间后二十分钟才到", kind: "fact" },
        { text: "这两次你都没有提前发消息", kind: "fact" },
        { text: "你根本不尊重我的时间", kind: "eval", reason: "「根本不尊重」是概括性的评价；事实是对方迟到、没有提前说。" },
        { text: "你总是这样", kind: "eval", reason: "「总是」是频率概括。把这一周具体发生的事说出来，更有力量。" }
      ],
      reference: "这一周我们约了三次，周二和周四你分别在约定时间后二十分钟才到，这两次你都没有提前发消息。"
    }
  ];

  window.NVC_LABS[1] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb1-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 六句校准</p>' +
            '<h2 class="wb-title" id="wb1-title">把句子交给一台不判断的摄像机</h2>' +
          '</div>' +
          '<p class="wb-count" id="c01-count" aria-live="polite">已判断 0 / 6</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>六句里，你会把几句判成「评论」或「混合」？哪一句最容易让你替对方补动机？把猜测记下，再逐句点。选完会立刻看到依据，可以改选。</p>' +
        '<div class="classify-list">' +
          observations.map(function (o, i) {
            return (
              '<article class="classify-item" data-classify="' + i + '">' +
                '<div class="classify-top">' +
                  '<span class="classify-no">' + String(i + 1).padStart(2, "0") + '</span>' +
                  '<p class="classify-quote">' + esc(o.text) + '</p>' +
                '</div>' +
                '<div class="seg" role="group" aria-label="判断第 ' + (i + 1) + ' 句">' +
                  '<button class="seg-btn" type="button" data-k="obs" aria-pressed="false">观察</button>' +
                  '<button class="seg-btn" type="button" data-k="comment" aria-pressed="false">评论</button>' +
                  '<button class="seg-btn" type="button" data-k="mixed" aria-pressed="false">混合</button>' +
                '</div>' +
                '<div class="classify-fb" hidden></div>' +
              '</article>'
            );
          }).join("") +
        '</div>' +
        '<div class="inline-summary" id="c01-summary" hidden aria-live="polite"></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb1b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 事实拼片</p>' +
            '<h2 class="wb-title" id="wb1b-title">借你一台摄像机，重搭一句话</h2>' +
          '</div>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>三个场景里，哪些片段一放进去，句子就不再是观察？先挑一片你认为最像事实的，再动手拼；让事情被看见，感受和需要留到后面。</p>' +
        '<div class="scene-tabs" id="c01-scene-tabs" role="group" aria-label="选择改写场景"></div>' +
        '<div class="scene-source">' +
          '<span class="source-tag">原句</span>' +
          '<p id="c01-raw"></p>' +
        '</div>' +
        '<div class="token-pool" id="c01-tokens" aria-label="可选的句子片段"></div>' +
        '<p class="field-help">点选或取消片段，再点「存入练习册」。某些片段一放进去，就会露出「评论」的尾巴。</p>' +
        '<div class="builder-preview">' +
          '<span class="preview-label">你拼出的观察</span>' +
          '<p class="builder-preview-text" id="c01-preview">从上面挑几片事实，拼一句摄像机拍得到的话。</p>' +
          '<p class="builder-status" id="c01-status" aria-live="polite"></p>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c01-reset" type="button">重新拼片</button>' +
          '<button class="btn solid small" id="c01-save" type="button">存入练习册</button>' +
        '</div>' +
        '<details class="ref-details">' +
          '<summary>看一个参考版本</summary>' +
          '<p id="c01-reference"></p>' +
        '</details>' +
      '</section>' +

      K.debrief({
        title: "观察看似客气，其实是在给对话铺一块共同的地板。",
        body:
          '<p>评论一出口，对方先要处理的问题往往已经变成「你凭什么这样看我」，「发生了什么」反倒退到后面。防御启动了，事情反而没人听。观察把镜头拉回现场：时间、行为、原话，对方可以不同意细节，却不必先证明自己不是坏人。</p>' +
          '<p>练习时可以用「摄像机三问」：</p>' +
          '<ul class="dot-list">' +
            '<li><b>问时间：</b>什么时候？</li>' +
            '<li><b>问行为：</b>对方具体做了什么、说了什么？</li>' +
            '<li><b>问原话：</b>TA 当时是怎么说的？</li>' +
          '</ul>' +
          '<p>观察不等于「精确到分钟」。把上周二 19 点 47 分说了什么逐条念出来，事实是事实，却可能像一份起诉书。好的观察是<b>够用</b>的：让对方认出你说的是哪件事，也让你自己确认，你气的确实是这件事。</p>' +
          K.pullquote("不带评论的观察，是人类智力的最高形式。", "——原书第 3 章引述克里希那穆提 · 教程转述") +
          '<p>也别把观察变成新的道德高地。「我只是陈述事实」若用来堵住对方的感受，事实也会成为一种评判。观察只是第一步，后面还要接感受、需要与请求。</p>',
        side:
          K.takeaway("把「你总是」换成一个能被核对的时间、动作或原话。", "带走一句话") +
          K.boundaryBox("重要边界", "事实也可以被拿来审问。观察的目的是让两个人站上同一块地板，不是把对方逼到墙角。在权力不对等或存在暴力的关系里，先保护自己，不必急着把话说「标准」。")
      });

    /* ---- 六句校准 ---- */
    var answers = [null, null, null, null, null, null];
    var countEl = K.$("#c01-count", root);
    var summaryEl = K.$("#c01-summary", root);
    var items = K.$all(root, "[data-classify]");

    function updateSummary() {
      var answered = answers.filter(function (a) { return a !== null; }).length;
      countEl.textContent = "已判断 " + answered + " / 6";
      if (answered === 6) {
        var score = answers.reduce(function (n, a, i) { return n + (a === observations[i].correct ? 1 : 0); }, 0);
        summaryEl.hidden = false;
        summaryEl.innerHTML =
          '<span class="summary-badge">校准完成</span>' +
          '<p>六句里，你有 <b>' + score + '</b> 句和参考分类一致。分类只是练习；不一致的句子，恰好最值得再看一眼。</p>' +
          '<p><b>教练追问｜</b>回看一句你判错的：把它交给摄像机，你会删掉哪个词？删掉以后，对方还需要先证明自己不是坏人吗？</p>' +
          '<button class="link-btn" type="button" id="c01-clear">重新判断</button>';
        var clear = K.$("#c01-clear", summaryEl);
        if (clear) {
          clear.addEventListener("click", function () {
            answers = [null, null, null, null, null, null];
            items.forEach(function (it) {
              K.$all(it, ".seg-btn").forEach(function (b) {
                b.classList.remove("is-picked", "is-correct", "is-wrong");
                b.setAttribute("aria-pressed", "false");
              });
              var fb = K.$(".classify-fb", it);
              fb.hidden = true;
              fb.innerHTML = "";
            });
            summaryEl.hidden = true;
            updateSummary();
          });
        }
      } else {
        summaryEl.hidden = true;
      }
    }

    items.forEach(function (item, idx) {
      var fb = K.$(".classify-fb", item);
      K.$all(item, ".seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var k = btn.getAttribute("data-k");
          answers[idx] = k;
          var correct = observations[idx].correct;
          var isRight = k === correct;
          K.$all(item, ".seg-btn").forEach(function (b) {
            b.classList.remove("is-picked", "is-correct", "is-wrong");
            b.setAttribute("aria-pressed", b === btn ? "true" : "false");
            if (b.getAttribute("data-k") === correct) b.classList.add("is-correct");
            if (b === btn) {
              b.classList.add("is-picked");
              if (!isRight) b.classList.add("is-wrong");
            }
          });
          item.classList.toggle("is-right", isRight);
          item.classList.toggle("is-miss", !isRight);
          fb.hidden = false;
          fb.className = "classify-fb " + (isRight ? "fb-correct" : "fb-wrong");
          fb.innerHTML = '<b>' + (isRight ? "对上了。" : "再看一眼。") + '参考：<span class="fb-label">' + obsLabels[correct] + '</span></b>' +
            '<p>' + esc(observations[idx].explain) + '</p>';
          updateSummary();
        });
      });
    });
    updateSummary();

    /* ---- 事实拼片 ---- */
    var activeScene = 0;
    var picked = {};
    var tabsEl = K.$("#c01-scene-tabs", root);
    var rawEl = K.$("#c01-raw", root);
    var poolEl = K.$("#c01-tokens", root);
    var previewEl = K.$("#c01-preview", root);
    var statusEl = K.$("#c01-status", root);
    var saveBtn = K.$("#c01-save", root);
    var refEl = K.$("#c01-reference", root);

    function currentScene() { return factScenes[activeScene]; }

    function renderTabs() {
      tabsEl.innerHTML = factScenes.map(function (s, i) {
        return '<button class="scene-tab' + (i === activeScene ? " is-active" : "") + '" type="button" aria-pressed="' + (i === activeScene) + '" data-scene="' + i + '">' + esc(s.label) + '</button>';
      }).join("");
      K.$all(tabsEl, ".scene-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeScene = Number(btn.getAttribute("data-scene"));
          picked = {};
          renderScene();
        });
      });
    }

    function composeObservation() {
      var scene = currentScene();
      var chosen = Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number).sort(function (a, b) { return a - b; });
      if (!chosen.length) return "";
      var text = chosen.map(function (i) { return scene.tokens[i].text; }).join("，");
      if (!/[。！？.!?]$/.test(text)) text += "。";
      return text;
    }

    function updateBuilder() {
      var scene = currentScene();
      var chosen = Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number).sort(function (a, b) { return a - b; });
      var chosenEvals = chosen.filter(function (i) { return scene.tokens[i].kind === "eval"; });
      var chosenFacts = chosen.filter(function (i) { return scene.tokens[i].kind === "fact"; });
      var sentence = composeObservation();
      previewEl.textContent = sentence || "从上面挑几片事实，拼一句摄像机拍得到的话。";
      previewEl.classList.toggle("is-empty", !sentence);

      K.$all(poolEl, ".token").forEach(function (btn) {
        var i = Number(btn.getAttribute("data-token"));
        var on = !!picked[i];
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.classList.toggle("is-flagged", on && scene.tokens[i].kind === "eval");
      });

      var valid = chosenEvals.length === 0 && chosenFacts.length >= 2;
      if (!chosen.length) {
        statusEl.className = "builder-status";
        statusEl.textContent = "先选两片以上事实试试。不用挑得最全，让事情能被认出来就好。";
      } else if (chosenEvals.length) {
        statusEl.className = "builder-status is-warn";
        statusEl.innerHTML = "这句还带着评论：<b>" + chosenEvals.map(function (i) { return "「" + esc(scene.tokens[i].text) + "」"; }).join("、") + "</b>。" +
          esc(scene.tokens[chosenEvals[0]].reason) + " 把带颜色的片段拿掉，再看看。";
      } else if (chosenFacts.length < 2) {
        statusEl.className = "builder-status";
        statusEl.textContent = "已经有一片事实了。再加一片，对方更容易认出你说的是哪件事。";
      } else {
        statusEl.className = "builder-status is-ok";
        statusEl.innerHTML = "<b>过带 ✓</b> 摄像机拍得到这段。试着把它出声读一遍，再接着补一句感受。";
      }

      saveBtn.disabled = !valid;
      K.setSavedLabel(api, "lab1-observation", saveBtn, "把这段观察存入练习册");
      refEl.textContent = scene.reference;
    }

    function renderScene() {
      var scene = currentScene();
      rawEl.textContent = scene.raw;
      poolEl.innerHTML = scene.tokens.map(function (t, i) {
        return '<button class="token" type="button" data-token="' + i + '" aria-pressed="false">' + esc(t.text) + '</button>';
      }).join("");
      K.$all(poolEl, ".token").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = Number(btn.getAttribute("data-token"));
          picked[i] = !picked[i];
          updateBuilder();
        });
      });
      renderTabs();
      updateBuilder();
    }

    K.$("#c01-reset", root).addEventListener("click", function () {
      picked = {};
      updateBuilder();
      api.toast("拼片已清空");
    });

    saveBtn.addEventListener("click", function () {
      var sentence = composeObservation();
      if (!sentence) return;
      K.saveToNotebook(api, {
        id: "lab1-observation",
        tag: "观察",
        title: "摄像机观察 · " + currentScene().label,
        text: sentence,
        source: "第 01 站 · 观察"
      }, saveBtn, "已存入练习册");
    });

    renderScene();
  };

  /* ======================================================================
     STATION 02 · 感受 — 给心里的天气命名
     ====================================================================== */
  var feelingScans = [
    {
      text: "我感到失望，也有点无力。",
      correct: "feel",
      explain: "「失望」「无力」都是内在状态，能被身体感觉到，也没有指控对方。"
    },
    {
      text: "我觉得自己被忽视了。",
      correct: "not",
      explain: "「被忽视」是你在判断别人怎么对待你。它底下可能藏着孤单、失落或委屈——那些才更接近感受。"
    },
    {
      text: "我觉得你根本不在乎我。",
      correct: "not",
      explain: "「我觉得」后面跟的是对「你」的判断。它听起来像在说感受，其实是在下结论。"
    },
    {
      text: "我有点慌，胸口发紧。",
      correct: "feel",
      explain: "「慌」是感受，「胸口发紧」是身体线索。两者都可以帮助你把内在状态说具体。"
    },
    {
      text: "我感到被利用了。",
      correct: "not",
      explain: "「被利用」像感受，实际是在说对方做了什么、自己受到了怎样的对待。更贴近感受的词可能是委屈、不甘、生气。"
    },
    {
      text: "我有点委屈，也很想哭。",
      correct: "feel",
      explain: "「委屈」「想哭」都是内在体验，没有把审判丢给对方。说出它们，不会自动让你变弱。"
    }
  ];

  window.NVC_LABS[2] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb2-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 六句听诊</p>' +
            '<h2 class="wb-title" id="wb2-title">「我觉得」后面，真的是感受吗？</h2>' +
          '</div>' +
          '<p class="wb-count" id="c02-count" aria-live="polite">已听诊 0 / 6</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>六句里，真正在说感受的会有几句？哪一句最像感受，其实在评价？先写下数字，再逐句听诊。选完会看到依据。</p>' +
        '<div class="scanner">' +
          '<div class="scanner-head">' +
            '<span class="scanner-label">句子听诊</span>' +
            '<span class="scanner-pos" id="c02-pos">01 / 06</span>' +
          '</div>' +
          '<div class="scanner-dots" id="c02-dots" aria-hidden="true"></div>' +
          '<div class="scanner-quote"><span class="quote-curl" aria-hidden="true">“</span><p id="c02-quote"></p></div>' +
          '<div class="scanner-opts" id="c02-opts" role="group" aria-label="判断这句是否在表达感受">' +
            '<button class="scanner-btn" type="button" data-k="feel" aria-pressed="false">' + icon("weather", 18) + ' 这是感受</button>' +
            '<button class="scanner-btn" type="button" data-k="not" aria-pressed="false">' + icon("noise", 18) + ' 更像想法 / 评判</button>' +
          '</div>' +
          '<div class="scanner-fb" id="c02-fb" hidden aria-live="polite"></div>' +
          '<div class="scanner-nav">' +
            '<button class="btn ghost small" id="c02-prev" type="button">← 上一句</button>' +
            '<span class="scanner-hint" id="c02-hint">选一个，看看依据</span>' +
            '<button class="btn ghost small" id="c02-next" type="button">下一句 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="inline-summary" id="c02-summary" hidden aria-live="polite"></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb2b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 感受词谱</p>' +
            '<h2 class="wb-title" id="wb2b-title">给此刻的天气，起个准确一点的名字</h2>' +
          '</div>' +
          '<p class="wb-count"><span id="c02-picked-count">0</span> / 3 个词</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>让你最难受的那一刻，身体先出现什么线索——胸口、喉咙，还是肩膀？再挑 1–3 个词，加上身体线索；这不是量表，说不出原因也可以。</p>' +
        '<div class="feeling-palette" id="c02-palette">' +
          D.feelings.map(function (g) {
            return (
              '<div class="feeling-group tone-' + g.key + '">' +
                '<div class="feeling-group-head"><h3>' + esc(g.name) + '</h3><p>' + esc(g.tag) + '</p></div>' +
                '<div class="word-chips">' +
                  g.words.map(function (w) {
                    return '<button class="word-chip" type="button" data-feel="' + esc(w) + '" aria-pressed="false">' + esc(w) + '</button>';
                  }).join("") +
                '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
        '<div class="body-cue-row">' +
          '<span class="field-label">身体线索 <small>可多选，最多 2 个</small></span>' +
          '<div class="word-chips" id="c02-cues">' +
            D.bodyCues.map(function (c) {
              return '<button class="word-chip subtle" type="button" data-cue="' + esc(c) + '" aria-pressed="false">' + esc(c) + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="preview-card feeling-preview">' +
          '<span class="preview-label">我的感受名片</span>' +
          '<p class="feeling-preview-line"><span class="fp-k">我注意到</span> <span id="c02-body" class="fp-v is-empty">身体上还没有选线索</span></p>' +
          '<p class="feeling-preview-line"><span class="fp-k">我感到</span> <span id="c02-feelings" class="fp-v is-empty">还没有选感受词</span></p>' +
          '<p class="feeling-preview-foot">先承认它，不急着解释，也不急着说是谁造成的。</p>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c02-reset" type="button">重新选择</button>' +
          '<button class="btn solid small" id="c02-save" type="button">把感受名片存入练习册</button>' +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "感受不是用来证明谁错的，它是你内在的天气。",
        body:
          '<p>我们习惯说「我没事」「我有点烦」，或者「我觉得你根本不在乎我」。前两句把天气塞进抽屉，后一句把天气变成了对别人的起诉。真正的感受，往往更靠近身体：委屈、发紧、失落、发热、无力、想哭。</p>' +
          '<p>书里区分了<b>感受</b>与<b>想法</b>。一个简单的检查是：这句话描述的是我心里发生了什么，还是我在判断别人做了什么？「我感到失望」是前者；「我觉得被忽视了」描述的是别人怎么对你，底下可能才是「孤单、失落、委屈」。</p>' +
          '<p>所谓「伪感受」常带着一个隐藏的指控：被忽视、被拒绝、被利用、不被尊重。它们不是坏词，只是还不够靠近自己。把它们当作路标，再往内走一步，找一个更具体的感受词。</p>' +
          '<p>说不出词也没关系。可以先从身体开始：胸口紧、喉咙堵、肩膀沉、呼吸浅。身体不撒谎；它只是需要一点时间被听见。</p>',
        side:
          K.takeaway("先说出「我感到……」，别急着接「因为你……」。感受是你的，不需要对方先认罪才成立。", "带走一句话") +
          K.boundaryBox("不是所有场合都要交出感受", "表达感受是选择，不是义务。在不安全、会被拿来攻击或控制的关系里，你可以只说到自己承担得起的程度。若说出感受让你更危险，先保护自己。")
      });

    /* ---- 六句听诊 ---- */
    var answers = [null, null, null, null, null, null];
    var current = 0;
    var quoteEl = K.$("#c02-quote", root);
    var posEl = K.$("#c02-pos", root);
    var dotsEl = K.$("#c02-dots", root);
    var fbEl = K.$("#c02-fb", root);
    var optsEl = K.$("#c02-opts", root);
    var prevBtn = K.$("#c02-prev", root);
    var nextBtn = K.$("#c02-next", root);
    var countEl = K.$("#c02-count", root);
    var summaryEl = K.$("#c02-summary", root);
    var hintEl = K.$("#c02-hint", root);
    var optButtons = K.$all(optsEl, ".scanner-btn");

    function labelFor(k) { return k === "feel" ? "感受" : "想法 / 评判"; }

    function renderDots() {
      dotsEl.innerHTML = feelingScans.map(function (_, i) {
        var cls = "scanner-dot";
        if (answers[i] !== null) cls += answers[i] === feelingScans[i].correct ? " is-right" : " is-miss";
        if (i === current) cls += " is-current";
        return '<span class="' + cls + '"></span>';
      }).join("");
    }

    function updateSummary() {
      var answered = answers.filter(function (a) { return a !== null; }).length;
      countEl.textContent = "已听诊 " + answered + " / 6";
      if (answered === 6) {
        var score = answers.reduce(function (n, a, i) { return n + (a === feelingScans[i].correct ? 1 : 0); }, 0);
        summaryEl.hidden = false;
        summaryEl.innerHTML =
          '<span class="summary-badge">听诊完成</span>' +
          '<p>六句里，有 <b>' + score + '</b> 句和参考听诊一致。感受没有标准答案；这里练的是分辨「内在状态」和「对别人的判断」。</p>' +
          '<p><b>教练追问｜</b>回到你说「我觉得被忽视」的那一句：如果只描述身体和情绪，不评价对方，你会怎么改写？改完心里是更松，还是更堵？</p>' +
          '<button class="link-btn" type="button" id="c02-restart">再听一遍</button>';
        var restart = K.$("#c02-restart", summaryEl);
        if (restart) {
          restart.addEventListener("click", function () {
            answers = [null, null, null, null, null, null];
            current = 0;
            summaryEl.hidden = true;
            renderScanner();
            updateSummary();
          });
        }
      } else {
        summaryEl.hidden = true;
      }
    }

    function renderScanner() {
      var item = feelingScans[current];
      quoteEl.textContent = item.text;
      posEl.textContent = String(current + 1).padStart(2, "0") + " / 06";
      prevBtn.disabled = current === 0;
      nextBtn.disabled = current === feelingScans.length - 1;
      nextBtn.textContent = current === feelingScans.length - 1 ? "已是最后一句" : "下一句 →";
      renderDots();
      optButtons.forEach(function (btn) {
        var k = btn.getAttribute("data-k");
        btn.classList.remove("is-picked", "is-correct", "is-wrong");
        btn.setAttribute("aria-pressed", "false");
      });
      fbEl.hidden = true;
      fbEl.innerHTML = "";
      fbEl.className = "scanner-fb";
      hintEl.textContent = "选一个，看看依据";

      if (answers[current] !== null) {
        var chosen = answers[current];
        var isRight = chosen === item.correct;
        optButtons.forEach(function (btn) {
          var k = btn.getAttribute("data-k");
          btn.setAttribute("aria-pressed", k === chosen ? "true" : "false");
          btn.classList.toggle("is-picked", k === chosen);
          btn.classList.toggle("is-correct", k === item.correct);
          btn.classList.toggle("is-wrong", k === chosen && !isRight);
          btn.disabled = true;
        });
        fbEl.hidden = false;
        fbEl.className = "scanner-fb " + (isRight ? "fb-correct" : "fb-wrong");
        fbEl.innerHTML = '<b>' + (isRight ? "对上了。" : "再看一眼。") + '参考：' + labelFor(item.correct) + '</b><p>' + esc(item.explain) + '</p>';
        hintEl.textContent = "已听诊，可翻到下一句";
      } else {
        optButtons.forEach(function (btn) { btn.disabled = false; });
      }
    }

    optButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (answers[current] !== null) return;
        answers[current] = btn.getAttribute("data-k");
        renderScanner();
        updateSummary();
      });
    });

    prevBtn.addEventListener("click", function () {
      if (current > 0) { current -= 1; renderScanner(); }
    });
    nextBtn.addEventListener("click", function () {
      if (current < feelingScans.length - 1) { current += 1; renderScanner(); }
    });

    /* ---- 感受词谱 ---- */
    var pickedFeelings = [];
    var pickedCues = [];
    var palette = K.$("#c02-palette", root);
    var cuesEl = K.$("#c02-cues", root);
    var bodyEl = K.$("#c02-body", root);
    var feelingsEl = K.$("#c02-feelings", root);
    var pickedCountEl = K.$("#c02-picked-count", root);
    var saveBtn = K.$("#c02-save", root);

    function updatePalette() {
      K.$all(palette, ".word-chip").forEach(function (btn) {
        var w = btn.getAttribute("data-feel");
        var on = pickedFeelings.indexOf(w) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(cuesEl, ".word-chip").forEach(function (btn) {
        var c = btn.getAttribute("data-cue");
        var on = pickedCues.indexOf(c) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      pickedCountEl.textContent = String(pickedFeelings.length);
      if (pickedCues.length) {
        bodyEl.textContent = "身体上，" + pickedCues.join("、") + "。";
        bodyEl.classList.remove("is-empty");
      } else {
        bodyEl.textContent = "身体上还没有选线索";
        bodyEl.classList.add("is-empty");
      }
      if (pickedFeelings.length) {
        feelingsEl.textContent = pickedFeelings.join("、") + "。";
        feelingsEl.classList.remove("is-empty");
      } else {
        feelingsEl.textContent = "还没有选感受词";
        feelingsEl.classList.add("is-empty");
      }
      saveBtn.disabled = pickedFeelings.length === 0;
      K.setSavedLabel(api, "lab2-feeling", saveBtn, "把感受名片存入练习册");
    }

    K.$all(palette, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var w = btn.getAttribute("data-feel");
        var i = pickedFeelings.indexOf(w);
        if (i !== -1) {
          pickedFeelings.splice(i, 1);
        } else {
          if (pickedFeelings.length >= 3) {
            api.toast("最多选 3 个词，1–3 个就够了");
            return;
          }
          pickedFeelings.push(w);
        }
        updatePalette();
      });
    });

    K.$all(cuesEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var c = btn.getAttribute("data-cue");
        var i = pickedCues.indexOf(c);
        if (i !== -1) {
          pickedCues.splice(i, 1);
        } else {
          if (pickedCues.length >= 2) {
            api.toast("身体线索最多选 2 个");
            return;
          }
          pickedCues.push(c);
        }
        updatePalette();
      });
    });

    K.$("#c02-reset", root).addEventListener("click", function () {
      pickedFeelings = [];
      pickedCues = [];
      updatePalette();
      api.toast("已清空选择");
    });

    saveBtn.addEventListener("click", function () {
      if (!pickedFeelings.length) return;
      var text = (pickedCues.length ? "我注意到：" + pickedCues.join("、") + "。\n" : "") +
        "我感到：" + pickedFeelings.join("、") + "。";
      K.saveToNotebook(api, {
        id: "lab2-feeling",
        tag: "感受",
        title: "我的感受名片",
        text: text,
        source: "第 02 站 · 感受"
      }, saveBtn, "已存入练习册");
    });

    renderScanner();
    updateSummary();
    updatePalette();
  };

  /* ======================================================================
     STATION 03 · 需要 — 听见批评底下的需要
     ====================================================================== */
  var sortItems = [
    { text: "尊重", correct: "need", explain: "尊重是一种普遍的人类需要，不绑定某个具体的人或行为。" },
    { text: "你每天九点前回家", correct: "strategy", explain: "它包含具体的人、时间和动作，是满足「安心 / 可预期」的一种策略。" },
    { text: "被听见", correct: "need", explain: "希望自己的话被听见、被认真对待，是人与人都可能有的需要。" },
    { text: "他今晚把碗洗了", correct: "strategy", explain: "这是对方的一次具体行为，可能是满足「分担 / 合作」的策略。" },
    { text: "休息", correct: "need", explain: "休息是身体与心理恢复的需要，不需要谁来批准。" },
    { text: "换一份工作", correct: "strategy", explain: "换工作是满足自主、成长、收入等需要的具体路径，不是需要本身。" }
  ];

  var needScenes = [
    {
      id: "leaving",
      label: "出门之前",
      context: "已经等了二十分钟，对方还在找钥匙。",
      quote: "你怎么总是磨磨蹭蹭，出个门要等你半天！",
      selfTalk: false,
      feelings: ["着急", "烦躁", "担心"],
      options: [
        { text: "可预期", kind: "need" },
        { text: "被回应", kind: "need" },
        { text: "合作", kind: "need" },
        { text: "你以后提前十分钟准备好", kind: "strategy", reason: "这是具体做法，背后可能是「可预期」或「合作」的需要。" },
        { text: "以后各走各的", kind: "strategy", reason: "这是策略，也可能是一句气话；它不一定能满足你真正看重的连接。" },
        { text: "尊重", kind: "need" }
      ],
      sample: "我刚才语气有点冲。我等了二十分钟，越等越着急，也有点担心。因为我需要可预期，也希望我们是合作的。"
    },
    {
      id: "late",
      label: "又一次晚归",
      context: "连续第三个晚上，对方十点后才回家。",
      quote: "你心里只有工作，根本没有这个家！",
      selfTalk: false,
      feelings: ["孤单", "委屈", "失落"],
      options: [
        { text: "陪伴", kind: "need" },
        { text: "分担", kind: "need" },
        { text: "被看见", kind: "need" },
        { text: "你每天六点必须到家", kind: "strategy", reason: "这是带时间要求的策略，背后可能是「陪伴」「安心」或「分担」的需要。" },
        { text: "周末哪儿也不许去", kind: "strategy", reason: "这是限制对方行为的策略。先问问自己：你真正想要的是什么？" },
        { text: "尊重", kind: "need" }
      ],
      sample: "我说得有点重。这三晚我一个人吃饭、收完厨房，真的很孤单，也有点委屈。我很需要陪伴，也需要觉得这个家是我们一起扛的。"
    },
    {
      id: "self",
      label: "对自己发火",
      context: "报告被退回第三次，深夜一个人改到第五版。",
      quote: "这点事都做不好，我怎么这么没用。",
      selfTalk: true,
      feelings: ["沮丧", "自责", "无力", "焦虑"],
      options: [
        { text: "胜任", kind: "need" },
        { text: "被认可", kind: "need" },
        { text: "成长", kind: "need" },
        { text: "今晚通宵把它改完", kind: "strategy", reason: "这是应对办法，背后可能是「胜任」「安心」或「被认可」的需要。" },
        { text: "以后再也不接这种活", kind: "strategy", reason: "这是策略，也可能是自我保护；先看看你真正想守住的是什么。" },
        { text: "休息", kind: "need" }
      ],
      sample: "我对自己太凶了。改到第五版，我其实很沮丧，也有点无力；我很需要胜任感，也需要休息。先睡四小时，明早再改一版。"
    }
  ];

  window.NVC_LABS[3] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb3-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 需要还是策略</p>' +
            '<h2 class="wb-title" id="wb3-title">先分清：什么在喊疼，什么只是办法</h2>' +
          '</div>' +
          '<p class="wb-count" id="c03-sort-count" aria-live="polite">已分 0 / 6</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>六项里，有几项是真正的「需要」，几项只是「策略」？先把你最有把握的一项选出来，再逐项分。需要换个人仍成立；策略带着「谁、何时、做什么」。</p>' +
        '<div class="sort-list">' +
          sortItems.map(function (it, i) {
            return (
              '<article class="sort-item" data-sort="' + i + '">' +
                '<div class="sort-top">' +
                  '<span class="sort-no">' + String(i + 1).padStart(2, "0") + '</span>' +
                  '<p class="sort-text">' + esc(it.text) + '</p>' +
                '</div>' +
                '<div class="sort-controls">' +
                  '<div class="seg" role="group" aria-label="判断第 ' + (i + 1) + ' 项">' +
                    '<button class="seg-btn" type="button" data-k="need" aria-pressed="false">需要</button>' +
                    '<button class="seg-btn" type="button" data-k="strategy" aria-pressed="false">策略</button>' +
                  '</div>' +
                '</div>' +
                '<p class="sort-fb" hidden></p>' +
              '</article>'
            );
          }).join("") +
        '</div>' +
        '<div class="inline-summary" id="c03-sort-summary" hidden aria-live="polite"></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb3b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 批评翻译器</p>' +
            '<h2 class="wb-title" id="wb3b-title">那句冲口而出的话，底下在要什么？</h2>' +
          '</div>' +
          '<p class="wb-count">慢一点，选最贴近的</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>那句最冲的话，底下最可能在要「尊重」还是「被看见」？先选一个，翻译时看会不会改主意。别急着说它对不对，先听粗糙包装底下的感受与需要。</p>' +
        '<div class="scene-tabs" id="c03-tabs" role="group" aria-label="选择批评场景"></div>' +
        '<div class="critic-context" id="c03-context"></div>' +
        '<blockquote class="critic-quote" id="c03-quote"></blockquote>' +
        '<div class="critic-step">' +
          '<p class="field-label">1 · 这句话里，还有哪些感受？ <small>选一个最贴近的</small></p>' +
          '<div class="word-chips" id="c03-feelings" role="group" aria-label="选择感受"></div>' +
        '</div>' +
        '<div class="critic-step">' +
          '<p class="field-label">2 · 它想保护的是什么需要？ <small>选 1–2 个；留意混在里面的策略</small></p>' +
          '<div class="word-chips need-pool" id="c03-options" role="group" aria-label="选择需要"></div>' +
          '<p class="strategy-note" id="c03-strategy-note" aria-live="polite"></p>' +
        '</div>' +
        '<div class="builder-preview need-preview">' +
          '<span class="preview-label">需要版 · 也许你真正想说的是</span>' +
          '<p class="need-preview-text" id="c03-preview"></p>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c03-reset" type="button">清空本次选择</button>' +
          '<button class="btn solid small" id="c03-save" type="button">把这句话存入练习册</button>' +
        '</div>' +
        '<details class="ref-details">' +
          '<summary>看一个更靠近需要的说法</summary>' +
          '<p id="c03-reference"></p>' +
        '</details>' +
      '</section>' +

      K.debrief({
        title: "批评常常是需要的粗糙包装。把它拆开，是为了拿回主动权；原谅可以慢一点，不必急着给。",
        body:
          '<p>别人做了什么，是<b>刺激</b>；但感受真正从哪里来？书里的回答是：来自我们如何看待这件事，以及哪些需要被碰到了。把「你让我很生气」改成「我很生气，因为我需要被尊重」，这也不只是文字游戏——前者把方向盘交给了别人，后者让你看见自己看重什么，以及还能做什么。</p>' +
          '<p>这并不意味着「你受伤都是你自己的问题」。为感受负责，不等于为对方的伤害负责。你可以同时说：「你刚才那样说很伤人」以及「我很生气，因为我需要被尊重」。</p>' +
          '<p><b>需要</b>是普遍的：尊重、休息、安心、连接、自主、公平、成长。它们不绑定某个特定的人或动作。<b>策略</b>是满足需要的具体办法：对方今晚洗碗、每天九点回家、换一份工作。把策略当成唯一出路，容易变成控制；看见需要，才可能找到更多办法。</p>' +
          K.pullquote("所有批评、判断、诊断和愤怒的表达，都是未被满足的需要的悲剧性表达。", "——原书第 5 章命题 · 教程转述") +
          '<p>最后提醒：批评有时也是不公的武器。看见「它底下的需要」不等于要你接受被贬低、被羞辱或被迫让步。先判断这段关系是否安全、是否值得你继续投入。</p>',
        side:
          K.takeaway("感受的根，长在自己的需要上。先问「我在乎什么」，再决定「我希望你怎么做」。", "带走一句话") +
          K.boundaryBox("需要不是新的指责", "「我需要你尊重我」有时仍是要求，甚至是指控。更靠近需要的说法通常是：「我很需要被尊重。」如果对方正在伤害你，你不必替 TA 找到需要之后，再留下继续承受。")
      });

    /* ---- 需要 / 策略 ---- */
    var sortAnswers = [null, null, null, null, null, null];
    var sortCountEl = K.$("#c03-sort-count", root);
    var sortSummaryEl = K.$("#c03-sort-summary", root);
    var sortEls = K.$all(root, "[data-sort]");
    var sortLabels = { need: "需要", strategy: "策略" };

    function updateSortSummary() {
      var answered = sortAnswers.filter(function (a) { return a !== null; }).length;
      sortCountEl.textContent = "已分 " + answered + " / 6";
      if (answered === 6) {
        var score = sortAnswers.reduce(function (n, a, i) { return n + (a === sortItems[i].correct ? 1 : 0); }, 0);
        sortSummaryEl.hidden = false;
        sortSummaryEl.innerHTML =
          '<span class="summary-badge">分类完成</span>' +
          '<p>六项里，有 <b>' + score + '</b> 项和参考分类一致。记住一个粗线条的判断：<b>去掉具体的人、时间和动作，仍然成立的，更可能是需要。</b></p>' +
          '<p><b>教练追问｜</b>再看一眼你判成「需要」的那句策略：它底下护着哪个更普遍的需要？如果换成另一种策略，还成立吗？</p>' +
          '<button class="link-btn" type="button" id="c03-sort-clear">重新分类</button>';
        var clear = K.$("#c03-sort-clear", sortSummaryEl);
        if (clear) {
          clear.addEventListener("click", function () {
            sortAnswers = [null, null, null, null, null, null];
            sortEls.forEach(function (el) {
              K.$all(el, ".seg-btn").forEach(function (b) {
                b.classList.remove("is-picked", "is-correct", "is-wrong");
                b.setAttribute("aria-pressed", "false");
              });
              var fb = K.$(".sort-fb", el);
              fb.hidden = true;
              fb.textContent = "";
              el.classList.remove("is-right", "is-miss");
            });
            sortSummaryEl.hidden = true;
            updateSortSummary();
          });
        }
      } else {
        sortSummaryEl.hidden = true;
      }
    }

    sortEls.forEach(function (el, idx) {
      var fb = K.$(".sort-fb", el);
      K.$all(el, ".seg-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var k = btn.getAttribute("data-k");
          sortAnswers[idx] = k;
          var correct = sortItems[idx].correct;
          var isRight = k === correct;
          K.$all(el, ".seg-btn").forEach(function (b) {
            b.classList.remove("is-picked", "is-correct", "is-wrong");
            b.setAttribute("aria-pressed", b === btn ? "true" : "false");
            if (b.getAttribute("data-k") === correct) b.classList.add("is-correct");
            if (b === btn) {
              b.classList.add("is-picked");
              if (!isRight) b.classList.add("is-wrong");
            }
          });
          el.classList.toggle("is-right", isRight);
          el.classList.toggle("is-miss", !isRight);
          fb.hidden = false;
          fb.className = "sort-fb " + (isRight ? "fb-correct" : "fb-wrong");
          fb.textContent = (isRight ? "对上了。" : "再看一眼。") + "参考：" + sortLabels[correct] + "。" + sortItems[idx].explain;
          updateSortSummary();
        });
      });
    });
    updateSortSummary();

    /* ---- 批评翻译器 ---- */
    var activeScene = 0;
    var selectedFeeling = null;
    var selectedNeeds = [];
    var tabsEl = K.$("#c03-tabs", root);
    var contextEl = K.$("#c03-context", root);
    var quoteEl = K.$("#c03-quote", root);
    var feelingsEl = K.$("#c03-feelings", root);
    var optionsEl = K.$("#c03-options", root);
    var strategyNote = K.$("#c03-strategy-note", root);
    var previewEl = K.$("#c03-preview", root);
    var refEl = K.$("#c03-reference", root);
    var saveBtn = K.$("#c03-save", root);

    function scene() { return needScenes[activeScene]; }

    function updateNeedUI() {
      var s = scene();
      K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
        var on = btn.getAttribute("data-feel") === selectedFeeling;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(optionsEl, ".word-chip").forEach(function (btn) {
        var on = selectedNeeds.indexOf(btn.getAttribute("data-need")) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });

      var prefix = s.selfTalk ? "我对自己太凶了。其实，" : "我刚才的话说重了。其实，";
      var fpart = selectedFeeling ? esc(selectedFeeling) : '<span class="missing">（感受）</span>';
      var npart = selectedNeeds.length ? esc(selectedNeeds.join("、")) : '<span class="missing">（需要）</span>';
      previewEl.innerHTML = prefix + "我是有些" + fpart + "，因为我需要" + npart + "。";
      saveBtn.disabled = !(selectedFeeling && selectedNeeds.length);
      K.setSavedLabel(api, "lab3-need", saveBtn, "把这句话存入练习册");
      refEl.textContent = s.sample;
    }

    function renderNeedScene() {
      var s = scene();
      tabsEl.innerHTML = needScenes.map(function (sc, i) {
        return '<button class="scene-tab' + (i === activeScene ? " is-active" : "") + '" type="button" aria-pressed="' + (i === activeScene) + '" data-scene="' + i + '">' + esc(sc.label) + '</button>';
      }).join("");
      K.$all(tabsEl, ".scene-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeScene = Number(btn.getAttribute("data-scene"));
          selectedFeeling = null;
          selectedNeeds = [];
          strategyNote.textContent = "";
          renderNeedScene();
        });
      });
      contextEl.textContent = s.context;
      quoteEl.textContent = s.quote;
      feelingsEl.innerHTML = s.feelings.map(function (f) {
        return '<button class="word-chip" type="button" data-feel="' + esc(f) + '" aria-pressed="false">' + esc(f) + '</button>';
      }).join("");
      K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var f = btn.getAttribute("data-feel");
          selectedFeeling = selectedFeeling === f ? null : f;
          updateNeedUI();
        });
      });
      optionsEl.innerHTML = s.options.map(function (o) {
        return '<button class="word-chip" type="button" data-need="' + esc(o.text) + '" data-kind="' + o.kind + '" aria-pressed="false">' + esc(o.text) + '</button>';
      }).join("");
      K.$all(optionsEl, ".word-chip").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var text = btn.getAttribute("data-need");
          var opt = s.options.filter(function (o) { return o.text === text; })[0];
          if (!opt) return;
          if (opt.kind === "strategy") {
            strategyNote.innerHTML = '<b>先等等。</b>「' + esc(text) + '」是策略，不是需要。' + esc(opt.reason) + ' 试着问：这个做法能满足我在乎的什么？';
            strategyNote.classList.add("is-showing");
            // a brief visual nudge; do not add strategies to the need sentence
            btn.classList.add("is-strategy-hit");
            setTimeout(function () { btn.classList.remove("is-strategy-hit"); }, 500);
            return;
          }
          var idx = selectedNeeds.indexOf(text);
          if (idx !== -1) {
            selectedNeeds.splice(idx, 1);
          } else {
            if (selectedNeeds.length >= 2) {
              api.toast("选 1–2 个最贴近的需要就好");
              return;
            }
            selectedNeeds.push(text);
            strategyNote.textContent = "";
            strategyNote.classList.remove("is-showing");
          }
          updateNeedUI();
        });
      });
      strategyNote.textContent = "";
      strategyNote.classList.remove("is-showing");
      updateNeedUI();
    }

    K.$("#c03-reset", root).addEventListener("click", function () {
      selectedFeeling = null;
      selectedNeeds = [];
      strategyNote.textContent = "";
      strategyNote.classList.remove("is-showing");
      updateNeedUI();
      api.toast("本次选择已清空");
    });

    saveBtn.addEventListener("click", function () {
      var s = scene();
      if (!selectedFeeling || !selectedNeeds.length) return;
      var prefix = s.selfTalk ? "我对自己太凶了。其实，" : "我刚才的话说重了。其实，";
      var sentence = prefix + "我是有些" + selectedFeeling + "，因为我需要" + selectedNeeds.join("、") + "。";
      K.saveToNotebook(api, {
        id: "lab3-need",
        tag: "需要",
        title: "批评底下 · " + s.label,
        text: "原话：「" + s.quote + "」\n\n也许我真正想说的是：\n" + sentence,
        source: "第 03 站 · 需要"
      }, saveBtn, "已存入练习册");
    });

    renderNeedScene();
  };

  /* ======================================================================
     STATION 04 · 请求 — 把愿望说到对方接得住
     ====================================================================== */
  var requestScenes = [
    {
      id: "chores",
      label: "厨房与家务",
      raw: "你从来都不帮我做家务。",
      template: "{time}能请你{action}吗？{fallback}",
      parts: [
        {
          key: "action",
          prompt: "做什么（越具体越好）",
          options: [
            { text: "把阳台上的衣服收进来", ok: true, fb: "这是一个对方知道怎么做的具体动作。" },
            { text: "把家里的家务多分担一些", ok: false, fb: "「多分担」仍要对方猜：分担什么、做到什么程度？" },
            { text: "别再把家务全都留给我", ok: false, fb: "说的是「不要做什么」，还带着「都」的概括；换成你希望对方做的事。" }
          ]
        },
        {
          key: "time",
          prompt: "什么时候",
          options: [
            { text: "今晚九点前", ok: true, fb: "有时间点，做不做得到也能商量。" },
            { text: "以后每天", ok: false, fb: "它可以是请求，但范围很大、没有商量余地；先从一件具体的小事开始更容易落实。" },
            { text: "现在", ok: false, fb: "当下也可以提请求；但「现在」若不给对方说不的空间，更像命令。" }
          ]
        },
        {
          key: "fallback",
          prompt: "如果对方说不，我怎么接",
          options: [
            { text: "如果你今晚太累，就告诉我，我们再约时间。", ok: true, fb: "允许拒绝，也留下继续商量的路。" },
            { text: "你必须答应，不然就是不爱我，你自己看着办。", ok: false, fb: "把爱当筹码，是命令，不是请求。" },
            { text: "算了，当我没说，你爱做不做吧，反正我也指望不上。", ok: false, fb: "表面收回，实际用失望施压；对方收到的还是「你不该拒绝」。" }
          ]
        }
      ]
    },
    {
      id: "listen",
      label: "想被听见",
      raw: "你能不能多关心我一点？",
      template: "{time}能请你{action}吗？{fallback}",
      parts: [
        {
          key: "action",
          prompt: "做什么（越具体越好）",
          options: [
            { text: "留十分钟，听我说说今天的事", ok: true, fb: "具体到动作与时长，对方知道怎么「关心」。" },
            { text: "多关心我一点，多陪陪我", ok: false, fb: "「多关心」还是原来的模糊愿望；对方仍然要猜。" },
            { text: "别总顾着看手机，陪我说说话", ok: false, fb: "说的是停止某个行为，还带着概括；换成你希望对方做什么。" }
          ]
        },
        {
          key: "time",
          prompt: "什么时候",
          options: [
            { text: "今天晚饭后", ok: true, fb: "一个具体、可以安排的时间点。" },
            { text: "以后每天", ok: false, fb: "每天都要，容易变成长期义务；先约一个具体的十分钟。" },
            { text: "现在", ok: false, fb: "若只是命令，不给对方说不的空间，会更像索取。" }
          ]
        },
        {
          key: "fallback",
          prompt: "如果对方说不，我怎么接",
          options: [
            { text: "如果你那时正忙，我们就换个时间再聊。", ok: true, fb: "把「不」当作信息，而不是背叛。" },
            { text: "你要是拒绝，就是不在乎我，那我还能说什么。", ok: false, fb: "用关系定义施压，是命令。" },
            { text: "没事，当我没提，以后我也不找你了。", ok: false, fb: "把失望藏起来，很容易变成之后的冷脸或翻旧账。" }
          ]
        }
      ]
    },
    {
      id: "pause",
      label: "先暂停一下",
      raw: "你以后别老是对我发火。",
      template: "{time}，{action}，可以吗？{fallback}",
      parts: [
        {
          key: "action",
          prompt: "希望对方做什么",
          options: [
            { text: "你声音变大时先暂停五分钟", ok: true, fb: "具体到情境和动作，对方能判断怎么做。" },
            { text: "你先别发火，好好听我说", ok: false, fb: "仍是否定式表达加概括，而且把改变的责任全推给对方。" },
            { text: "你控制一下自己的脾气", ok: false, fb: "「控制脾气」太抽象，也不知道什么时候、具体做什么。" }
          ]
        },
        {
          key: "time",
          prompt: "什么时候",
          options: [
            { text: "下次", ok: true, fb: "指向下一次具体场景，比「以后」更可执行。" },
            { text: "从今天起，永远", ok: false, fb: "绝对化的时间要求，很难做到，还容易变成下一次指责的把柄。" },
            { text: "现在", ok: false, fb: "如果正在冲突中，当下更重要的是先降温，而不是立刻要求对方做到。" }
          ]
        },
        {
          key: "fallback",
          prompt: "如果对方说「我做不到」",
          options: [
            { text: "如果你觉得难，告诉我你的办法，我们约个暂停信号。", ok: true, fb: "允许对方有自己的版本，把请求变成共同设计。" },
            { text: "你必须照做，不然就别跟我说话，我说到做到。", ok: false, fb: "威胁与惩罚，是命令。" },
            { text: "算了，当我没提，你自己看着办吧，说了也白说。", ok: false, fb: "表面收回，实际用失望和冷处理施压。" }
          ]
        }
      ]
    }
  ];

  var refusals = [
    {
      text: "你永远都这么忙。那我还不如自己做，反正也指望不上你。",
      ok: false,
      label: "把它变成惩罚",
      fb: "这会让对方内疚，把请求变成威胁；下一次 TA 更可能回避你，也更难听到你真正的需要。"
    },
    {
      text: "好吧……（然后不再说话，冷着脸走开，心里记账）",
      ok: false,
      label: "赌气撤回",
      fb: "嘴上退让，心里记账。对方收不到真实信息，你也离自己的需要更远。"
    },
    {
      text: "明白，今晚你顾不上。那明晚九点前可以吗？或你定个时间。",
      ok: true,
      label: "留出商量",
      fb: "你听见了对方的「不」，还把请求留在桌上。你并没有退让，只是把对话继续了下去。"
    }
  ];

  window.NVC_LABS[4] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb4-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 请求装配台</p>' +
            '<h2 class="wb-title" id="wb4-title">把一句抱怨，装成一枚接得住的请求</h2>' +
          '</div>' +
          '<p class="wb-count">三格 · 四问</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>三个场景里，哪种说法最容易让对方听成命令？先挑一个你认为「最像请求」的句子，再拼出来检查：具体、正向、做得到、可拒绝，四问过不过。</p>' +
        '<div class="scene-tabs" id="c04-tabs" role="group" aria-label="选择请求场景"></div>' +
        '<div class="scene-source"><span class="source-tag">原话</span><p id="c04-raw"></p></div>' +
        '<div class="req-parts" id="c04-parts"></div>' +
        '<div class="builder-preview request-preview">' +
          '<span class="preview-label">拼出来的请求</span>' +
          '<p class="request-preview-text" id="c04-preview"></p>' +
          '<div class="req-checks" id="c04-checks" aria-label="请求四问">' +
            '<span class="req-check" data-check="concrete">具体</span>' +
            '<span class="req-check" data-check="positive">正向</span>' +
            '<span class="req-check" data-check="doable">可执行</span>' +
            '<span class="req-check" data-check="free">可拒绝</span>' +
          '</div>' +
          '<p class="builder-status" id="c04-status" aria-live="polite"></p>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c04-reset" type="button">重新装配</button>' +
          '<button class="btn solid small" id="c04-save" type="button">把请求存入练习册</button>' +
        '</div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb4b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 被拒绝以后</p>' +
            '<h2 class="wb-title" id="wb4b-title">对方说「今晚不行」，你怎么接？</h2>' +
          '</div>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>对方说「今晚不行」时，哪一句最容易把请求变回命令？先选你的第一反应，再看它落到哪一档。这是另一段小练习：你鼓起勇气提了请求，对方却说：</p>' +
        '<blockquote class="refusal-quote">「今晚真的不行，我要加班到十点。」</blockquote>' +
        '<div class="refusal-options" id="c04-refusals" role="group" aria-label="选择被拒绝后的回应">' +
          refusals.map(function (r, i) {
            return '<button class="refusal-opt" type="button" data-refusal="' + i + '" aria-pressed="false"><span class="refusal-k">' + String.fromCharCode(65 + i) + '</span><span>' + esc(r.text) + '</span></button>';
          }).join("") +
        '</div>' +
        '<div class="refusal-fb" id="c04-refusal-fb" hidden aria-live="polite"></div>' +
        '<div class="principle-strip">' +
          '<span class="principle-mark" aria-hidden="true">“</span>' +
          '<p>分辨请求与命令，不看语气多客气，而看对方说「不」之后，你是否还愿意把 TA 当人。</p>' +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "把「我要你怎样」换成「你愿意吗」，并准备好听见「不」。",
        body:
          '<p>第 6 章里，卢森堡把请求说得很朴素：清楚地告诉对方，我们希望 TA 做什么，而且是具体、可执行、正向的行动。与其说「你不要再忽视我」，不如说「今天晚饭后，你能留十分钟只听我说说吗？」</p>' +
          '<p>为什么强调<b>正向</b>？因为「不要做什么」只指出了雷区，没有指出路。对方需要猜：那到底该做什么？为什么强调<b>具体</b>？因为「多关心我一点」里，每个人对「关心」的定义都不同。</p>' +
          '<p>最关键的还是<b>可拒绝</b>。请求和命令的分界不在措辞，而在对方说「不」之后我们的反应。如果对方一拒绝，我们就指责、冷脸、翻旧账或让对方内疚，那之前说的「你愿意吗」只是一个更礼貌的陷阱。</p>' +
          '<p>请求也不是「一次就要被满足」。对方说不，可能因为时间冲突、精力不够，或需要和你商量。你可以听原因、调整请求、换时间，也可以保留自己的失落。这些都不等于你输了。</p>',
        side:
          K.takeaway("请求四问：具体吗？正向吗？做得到吗？对方可以说不吗？", "带走一句话") +
          K.boundaryBox("提升请求，不等于降低底线", "如果对方拒绝的是你的基本安全、尊严或长期被公平对待，问题就不在「请求写得够不够好」。你可以设边界、暂停关系或寻求支持。允许对方说不，不意味着你必须接受一切。")
      });

    /* ---- 请求装配台 ---- */
    var activeScene = 0;
    var selection = {};
    var tabsEl = K.$("#c04-tabs", root);
    var rawEl = K.$("#c04-raw", root);
    var partsEl = K.$("#c04-parts", root);
    var previewEl = K.$("#c04-preview", root);
    var checksEl = K.$("#c04-checks", root);
    var statusEl = K.$("#c04-status", root);
    var saveBtn = K.$("#c04-save", root);
    var refusalChoice = null;

    function scene() { return requestScenes[activeScene]; }

    function selectedOptions() {
      var s = scene();
      var out = {};
      s.parts.forEach(function (part) {
        if (selection[part.key] != null) out[part.key] = part.options[selection[part.key]];
      });
      return out;
    }

    function buildSentence() {
      var s = scene();
      var sel = selectedOptions();
      return s.template
        .replace("{time}", sel.time ? sel.time.text : "＿＿")
        .replace("{action}", sel.action ? sel.action.text : "＿＿")
        .replace("{fallback}", sel.fallback ? sel.fallback.text : "＿＿");
    }

    function updateRequestUI() {
      var s = scene();
      var sel = selectedOptions();
      var chosenCount = Object.keys(sel).length;
      var allChosen = chosenCount === s.parts.length;
      var allOk = allChosen && s.parts.every(function (p) { return sel[p.key].ok; });
      previewEl.textContent = buildSentence();
      previewEl.classList.toggle("is-empty", !allChosen);
      K.$all(checksEl, ".req-check").forEach(function (el) {
        el.classList.toggle("is-on", allOk);
      });
      if (!allChosen) {
        statusEl.className = "builder-status";
        statusEl.textContent = "还有 " + (s.parts.length - chosenCount) + " 格没装。把三格选完，看看这枚请求会落到哪里。";
      } else if (allOk) {
        statusEl.className = "builder-status is-ok";
        statusEl.innerHTML = "<b>四问过带 ✓</b> 具体、正向、可执行，也给对方留了说「不」的门。<br><b>教练追问｜</b>拿去说给真人前，先猜：对方最可能在哪一格说「不」？你准备怎么接？";
      } else {
        var firstBad = s.parts.filter(function (p) { return !sel[p.key].ok; })[0];
        var bad = sel[firstBad.key];
        statusEl.className = "builder-status is-warn";
        statusEl.innerHTML = "<b>还会卡住：</b>" + esc(bad.fb);
      }
      saveBtn.disabled = !allOk;
      K.setSavedLabel(api, "lab4-request", saveBtn, "把请求存入练习册");
    }

    function renderRequestScene() {
      var s = scene();
      selection = {};
      tabsEl.innerHTML = requestScenes.map(function (sc, i) {
        return '<button class="scene-tab' + (i === activeScene ? " is-active" : "") + '" type="button" aria-pressed="' + (i === activeScene) + '" data-scene="' + i + '">' + esc(sc.label) + '</button>';
      }).join("");
      K.$all(tabsEl, ".scene-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeScene = Number(btn.getAttribute("data-scene"));
          renderRequestScene();
        });
      });
      rawEl.textContent = s.raw;
      partsEl.innerHTML = s.parts.map(function (part, pi) {
        return (
          '<div class="req-part" data-part="' + part.key + '">' +
            '<div class="req-part-head">' +
              '<span class="req-step">' + (pi + 1) + '</span>' +
              '<h3>' + esc(part.prompt) + '</h3>' +
            '</div>' +
            '<div class="req-options" role="group" aria-label="' + esc(part.prompt) + '">' +
              part.options.map(function (o, oi) {
                return '<button class="req-opt" type="button" data-part="' + part.key + '" data-opt="' + oi + '" aria-pressed="false">' + esc(o.text) + '</button>';
              }).join("") +
            '</div>' +
            '<p class="req-fb" hidden></p>' +
          '</div>'
        );
      }).join("");

      K.$all(partsEl, ".req-opt").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-part");
          var oi = Number(btn.getAttribute("data-opt"));
          selection[key] = oi;
          var part = s.parts.filter(function (p) { return p.key === key; })[0];
          var partEl = btn.closest(".req-part");
          K.$all(partEl, ".req-opt").forEach(function (b) {
            var on = b === btn;
            b.classList.toggle("is-selected", on);
            b.setAttribute("aria-pressed", on ? "true" : "false");
            b.classList.remove("is-good", "is-bad");
          });
          btn.classList.add(part.options[oi].ok ? "is-good" : "is-bad");
          var fb = K.$(".req-fb", partEl);
          fb.hidden = false;
          fb.className = "req-fb " + (part.options[oi].ok ? "fb-correct" : "fb-wrong");
          fb.innerHTML = '<b>' + (part.options[oi].ok ? '为什么这一格更靠近：' : '为什么很多人会这样写：') + '</b>' + esc(part.options[oi].fb);
          updateRequestUI();
        });
      });
      updateRequestUI();
    }

    K.$("#c04-reset", root).addEventListener("click", function () {
      selection = {};
      renderRequestScene();
      api.toast("装配台已重置");
    });

    saveBtn.addEventListener("click", function () {
      var sel = selectedOptions();
      var s = scene();
      var allOk = s.parts.every(function (p) { return sel[p.key] && sel[p.key].ok; });
      if (!allOk) return;
      var text = buildSentence();
      if (refusalChoice != null && refusals[refusalChoice].ok) {
        text += "\n\n如果对方说「今晚真的不行」，我可以回应：\n" + refusals[refusalChoice].text;
      }
      K.saveToNotebook(api, {
        id: "lab4-request",
        tag: "请求",
        title: "我的请求 · " + s.label,
        text: text,
        source: "第 04 站 · 请求"
      }, saveBtn, "已存入练习册");
    });

    /* ---- 被拒绝以后 ---- */
    var refusalFb = K.$("#c04-refusal-fb", root);
    var refusalBtns = K.$all(root, ".refusal-opt");
    refusalBtns.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        refusalChoice = i;
        var r = refusals[i];
        refusalBtns.forEach(function (b, bi) {
          b.classList.remove("is-selected", "is-good", "is-bad");
          b.setAttribute("aria-pressed", bi === i ? "true" : "false");
          if (bi === i) {
            b.classList.add("is-selected");
            b.classList.add(r.ok ? "is-good" : "is-bad");
          }
        });
        refusalFb.hidden = false;
        refusalFb.className = "refusal-fb " + (r.ok ? "fb-correct" : "fb-wrong");
        refusalFb.innerHTML = "<b>" + (r.ok ? "留出了商量。" : "这里卡了一下。") + "</b><p>" + (r.ok ? "为什么这句更靠近：" : "为什么很多人会这样回：") + esc(r.fb) + "</p>" +
          (r.ok ? "" : "<p class=\"refusal-better\">更靠近的替代：<b>" + esc(refusals[2].text) + "</b></p>");
      });
    });

    renderRequestScene();
  };
})();
