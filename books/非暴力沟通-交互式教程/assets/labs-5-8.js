/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 练习站 05–08
   ========================================================================== */
(function () {
  "use strict";

  var D = window.NVC_DATA;
  var K = window.NVC_LAB_KIT;
  var esc = K.esc;
  var icon = K.icon;

  /* ======================================================================
     STATION 05 · 去噪音 — 认出四种让爱失联的话
     ====================================================================== */
  var noiseTypes = {
    judge: {
      key: "judge",
      label: "道德评判",
      en: "JUDGMENT",
      tip: "用标签定义人：自私、懒、不负责。"
    },
    compare: {
      key: "compare",
      label: "比较",
      en: "COMPARISON",
      tip: "用别人当尺子，遮住此刻真正的在乎。"
    },
    deny: {
      key: "deny",
      label: "回避责任",
      en: "DENIAL",
      tip: "「不得不」「是你逼我的」——把选择交出去。"
    },
    force: {
      key: "force",
      label: "强人所难",
      en: "DEMAND",
      tip: "威胁、内疚、惩罚——把请求变成命令。"
    }
  };

  var noiseCards = [
    {
      type: "judge",
      text: "你这个人就是自私，只想着自己。",
      explain: "「自私」是对整个人贴的标签，把一次行为升级成了品性判决。",
      turn: "这次分水果，你只拿了自己的那份，没有问我。"
    },
    {
      type: "compare",
      text: "看看人家小周，再看看你。",
      explain: "把人放在一把尺子上互相量。比较遮住了具体处境，也遮住了你真正想要的东西。",
      turn: "我看到小周每天提前十分钟到。我有点着急，也希望我们的会议准时开始。"
    },
    {
      type: "deny",
      text: "我也不想吼你，是你逼我的。",
      explain: "把「我吼了你」这个选择说成「被迫」，责任就悄悄推给了对方。",
      turn: "我刚才吼了你，这是我当时的反应。我现在很着急，愿意为语气道歉，再来谈事情。"
    },
    {
      type: "force",
      text: "你必须听我的，不然这个家就没法过了。",
      explain: "用家庭存亡威胁对方服从，是命令与胁迫，不是请求。",
      turn: "我很担心这件事的后果，也很需要安心。我想先听听你的想法，再一起决定。"
    },
    {
      type: "deny",
      text: "我也没办法，公司规定必须加班。",
      explain: "规定和压力可能是真的，但「我没办法」抹掉了你仍在做的选择——以及这个选择的代价。",
      turn: "公司希望我加班。我选择配合，因为我想保住项目；但我也累了，需要和你商量家里怎么分担。"
    },
    {
      type: "judge",
      text: "你怎么连这点小事都做不好？",
      explain: "用「连这点小事」否定一个人的能力，很容易把具体问题变成人格羞辱。",
      turn: "这份表里有两处数字对不上。我有点着急，我们能不能现在一起核一遍？"
    },
    {
      type: "compare",
      text: "我当年要是有你这条件，早就成功了。",
      explain: "拿自己的当年做尺子去量对方，比较遮住了对方真正的处境与需要。",
      turn: "看到你犹豫要不要换工作，我有点着急。我曾经很想要机会，所以希望你别轻易放弃；但最后怎么选，还是你的。"
    },
    {
      type: "force",
      text: "你要是不按我说的做，就是不爱我。",
      explain: "把服从和爱绑在一起，用内疚逼对方就范；对方听到的是条件，不是请求。",
      turn: "我很害怕失去你，也很需要确定感。你愿意告诉我，你为什么不同意吗？我们可以一起看看有没有别的办法。"
    }
  ];

  var choiceScenes = [
    {
      id: "overtime",
      label: "加班",
      stuck: "我不得不加班。",
      options: [
        {
          text: "我选择今晚留下加班，因为我想要项目按时上线，也怕同伴失望。",
          reflect: "这里有在乎，也有怕。看见两者，你才知道自己是在选择，还是在被恐惧推着走。"
        },
        {
          text: "我选择今晚不加班，因为我想要恢复精力，明天再高效处理。",
          reflect: "选择不加班也可能有代价：进度、同伴、评价。承认代价，比假装「我没办法」更诚实。"
        },
        {
          text: "我选择和同事对齐优先级，再决定加到几点，不想拿健康换「靠谱」。",
          reflect: "这是第三种选择：不把问题变成「加或不加」，而是先改变条件。"
        }
      ]
    },
    {
      id: "dinner",
      label: "家庭聚会",
      stuck: "我不得不去参加家里的聚会。",
      options: [
        {
          text: "我选择去，因为我在乎和家人相处，也不想让气氛变僵，哪怕有点累。",
          reflect: "有在乎，也有回避冲突。两者都真实；知道自己为什么去，比一边去一边怨恨更有余地。"
        },
        {
          text: "我选择不去，因为我需要留一个晚上给自己，也愿意承担被念叨的后果。",
          reflect: "说「不」也是一种选择。它可能带来冲突，但不代表你自私。"
        },
        {
          text: "我选择晚一点到、早点走，因为我想见家人，也需要保住自己的休息。",
          reflect: "折中不是软弱，可能是看清了两个需要之后的安排。"
        }
      ]
    },
    {
      id: "groupchat",
      label: "工作群",
      stuck: "我不得不秒回工作群里的消息。",
      options: [
        {
          text: "我选择先回，因为我想要团队安心，也怕被说不配合，不想被盯上。",
          reflect: "当「怕」出现时，它提醒你可能有安全或归属的需要；也提醒你，这份选择有代价。"
        },
        {
          text: "我选择晚半小时再回，因为我需要先把晚饭吃完，也给自己一点缓冲。",
          reflect: "小边界也是边界。你可以先照顾自己的身体，再回应世界。"
        },
        {
          text: "我选择说明可用时间，比如「今晚十点后不看群，急事打电话」，想要更清楚。",
          reflect: "把隐含的期待变成明说的约定，常常比默默硬撑更有效。"
        }
      ]
    }
  ];

  window.NVC_LABS[5] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb5-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 四类噪音分拣</p>' +
            '<h2 class="wb-title" id="wb5-title">是什么，让一句话听起来像攻击？</h2>' +
          '</div>' +
          '<p class="wb-count" id="c05-count" aria-live="polite">已分拣 0 / 8</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>八句话里，哪一类噪音出现得最多——道德评判、比较、回避责任，还是强人所难？先记下猜测，再逐句分拣；选完会看到解释与另一种说法。</p>' +
        '<div class="noise-stage">' +
          '<div class="noise-top"><span class="noise-label">NOISE CHECK · <b id="c05-pos">01</b> / 08</span><span class="noise-dots" id="c05-dots" aria-hidden="true"></span></div>' +
          '<div class="noise-quote"><span class="quote-curl" aria-hidden="true">“</span><p id="c05-quote"></p></div>' +
          '<div class="noise-types" id="c05-types" role="group" aria-label="选择噪音类型"></div>' +
          '<div class="noise-fb" id="c05-fb" hidden aria-live="polite"></div>' +
          '<div class="noise-nav">' +
            '<span class="noise-hint" id="c05-hint">先读句子，再选一种噪音</span>' +
            '<button class="btn ghost small" id="c05-next" type="button" disabled>下一句 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="inline-summary" id="c05-summary" hidden aria-live="polite"></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb5b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 从「不得不」到「我选择」</p>' +
            '<h2 class="wb-title" id="wb5b-title">把被迫的语言，翻回自己的选择</h2>' +
          '</div>' +
          '<p class="wb-count">看见代价，才有余地</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>你最近那句「不得不」，背后其实在权衡什么？先选一个最像你的版本，再翻成「我选择」。没有更高尚的选项；看见代价，才有余地。</p>' +
        '<div class="scene-tabs" id="c05-choice-tabs" role="group" aria-label="选择不得不的场景"></div>' +
        '<div class="stuck-wrap">' +
          '<span class="source-tag">旧台词</span>' +
          '<p class="stuck-quote" id="c05-stuck"></p>' +
        '</div>' +
        '<div class="choice-list" id="c05-choices" role="group" aria-label="选择我选择的说法"></div>' +
        '<div class="choice-result" id="c05-choice-result" hidden aria-live="polite"></div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c05-choice-reset" type="button">清空选择</button>' +
          '<button class="btn solid small" id="c05-choice-save" type="button" disabled>把「我选择」存入练习册</button>' +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "噪音并非你的本性，它是学来的防御。认出它，才有换一句的可能。",
        body:
          '<p>卢森堡在第 2 章里列出四种特别容易让爱失联的说话方式。它们常常并非恶意；更像我们从小到大学会的保护：先评判，先比较，先说「我没办法」，或者先逼对方就范。</p>' +
          '<ul class="dot-list">' +
            '<li><b>道德评判：</b>把一次行为升级为对人的本质判决——「自私」「懒惰」「没责任心」。</li>' +
            '<li><b>比较：</b>用别人当尺子来量自己或他人。它让我们盯着排名，而不是看着眼前的人。</li>' +
            '<li><b>回避责任：</b>「不得不」「是你逼我的」「规定如此」。它把选择说成被迫。</li>' +
            '<li><b>强人所难：</b>用威胁、内疚或惩罚逼人服从。它让恐惧与羞耻代替了自愿。</li>' +
          '</ul>' +
          '<p>需要澄清：<b>NVC 不是不许评价，也不是没有立场。</b>「我重视诚实」是价值判断；「你是个骗子」是把整个人钉在标签上。你可以说「我不同意」「这件事不可接受」，同时不把对方开除出人类。分辨的关键，是知道自己在评价，而不是把评价当事实。</p>' +
          '<p>「我选择」也不是自欺欺人地说「我很自由」。现实有压力，选择有代价。但当你说「我选择配合，因为我想保住这份收入，也因为我怕被开除」，你至少看见了动机与代价，才能问一句：还有没有别的策略？我要不要改变这个安排？</p>' +
          '<p>最后，别拿 NVC 的另一面继续控制人。奖励、表扬、感激，一样可以被用来换取服从——「我都这样对你了，你还不……」就是例子。真诚的给予不靠内疚驱动。</p>',
        side:
          K.takeaway("「我不得不」是一个信号：停下来问，我在保护什么？我还在选择什么？代价是什么？", "带走一句话") +
          K.boundaryBox("不要把结构问题个人化", "如果一份工作长期要求你牺牲健康，或者一段关系里只有你在让步，问题不在你的「我选择」说得不够好。看见选择，也包括选择寻求帮助、改变条件或离开。")
      });

    /* ---- 噪音分拣 ---- */
    var noiseAnswers = [null, null, null, null, null, null, null, null];
    var noiseIndex = 0;
    var quoteEl = K.$("#c05-quote", root);
    var posEl = K.$("#c05-pos", root);
    var dotsEl = K.$("#c05-dots", root);
    var typesEl = K.$("#c05-types", root);
    var fbEl = K.$("#c05-fb", root);
    var nextBtn = K.$("#c05-next", root);
    var hintEl = K.$("#c05-hint", root);
    var countEl = K.$("#c05-count", root);
    var summaryEl = K.$("#c05-summary", root);

    typesEl.innerHTML = ["judge", "compare", "deny", "force"].map(function (key) {
      var t = noiseTypes[key];
      return '<button class="noise-type cat-' + key + '" type="button" data-type="' + key + '" aria-pressed="false">' +
        '<span class="noise-type-icon" aria-hidden="true">' + icon(key === "judge" ? "noise" : key === "compare" ? "target" : key === "deny" ? "echo" : "spark", 18) + '</span>' +
        '<span class="noise-type-name">' + t.label + '</span>' +
        '<span class="noise-type-tip">' + t.tip + '</span>' +
      '</button>';
    }).join("");
    var typeBtns = K.$all(typesEl, ".noise-type");

    function renderNoiseDots() {
      dotsEl.innerHTML = noiseCards.map(function (_, i) {
        var cls = "noise-dot";
        if (noiseAnswers[i] !== null) cls += noiseAnswers[i] === noiseCards[i].type ? " is-right" : " is-miss";
        if (i === noiseIndex) cls += " is-current";
        return '<span class="' + cls + '"></span>';
      }).join("");
    }

    function updateNoiseSummary() {
      var answered = noiseAnswers.filter(function (a) { return a !== null; }).length;
      countEl.textContent = "已分拣 " + answered + " / 8";
      if (answered === noiseCards.length) {
        var score = noiseAnswers.reduce(function (n, a, i) { return n + (a === noiseCards[i].type ? 1 : 0); }, 0);
        summaryEl.hidden = false;
        summaryEl.innerHTML =
          '<span class="summary-badge">分拣完成</span>' +
          '<p>八句里，有 <b>' + score + '</b> 句和参考分类一致。分类是简化的：同一句话有时可以同时踩中两类。真正要练的是——听见噪音，然后问：它想保护什么？</p>' +
          '<p><b>教练追问｜</b>回到你分错的那一句：它底下的需要可能是什么？把那个需要说给自己听，再决定要不要换一句说法。</p>' +
          '<button class="link-btn" type="button" id="c05-restart">再分拣一遍</button>';
        var restart = K.$("#c05-restart", summaryEl);
        if (restart) {
          restart.addEventListener("click", function () {
            noiseAnswers = [null, null, null, null, null, null, null, null];
            noiseIndex = 0;
            summaryEl.hidden = true;
            renderNoise();
            updateNoiseSummary();
          });
        }
      } else {
        summaryEl.hidden = true;
      }
    }

    function renderNoise() {
      var card = noiseCards[noiseIndex];
      var chosen = noiseAnswers[noiseIndex];
      quoteEl.textContent = card.text;
      posEl.textContent = String(noiseIndex + 1).padStart(2, "0");
      renderNoiseDots();
      fbEl.hidden = true;
      fbEl.innerHTML = "";
      fbEl.className = "noise-fb";
      hintEl.textContent = chosen === null ? "先读句子，再选一种噪音" : "分拣好了，可以看下一句";
      nextBtn.disabled = chosen === null || noiseIndex === noiseCards.length - 1;
      nextBtn.textContent = noiseIndex === noiseCards.length - 1 ? "已是最后一句" : "下一句 →";
      typeBtns.forEach(function (btn) {
        var key = btn.getAttribute("data-type");
        btn.classList.remove("is-picked", "is-correct", "is-wrong");
        btn.setAttribute("aria-pressed", "false");
        btn.disabled = chosen !== null;
        btn.classList.toggle("is-correct", chosen !== null && key === card.type);
        if (chosen !== null && key === chosen) {
          btn.classList.add("is-picked");
          if (chosen !== card.type) btn.classList.add("is-wrong");
        }
      });
      if (chosen !== null) {
        var ref = noiseTypes[card.type];
        var picked = noiseTypes[chosen];
        var isRight = chosen === card.type;
        fbEl.hidden = false;
        fbEl.className = "noise-fb " + (isRight ? "fb-correct" : "fb-wrong");
        fbEl.innerHTML =
          '<div class="noise-fb-head"><span class="verdict ' + (isRight ? "good" : "bad") + '">' + (isRight ? "对上了" : "这次更像「" + picked.label + "」") + '</span><b>参考：' + ref.label + '</b></div>' +
          '<p><b>为什么很多人会这样说：</b>' + esc(card.explain) + '</p>' +
          '<div class="noise-turn"><span class="noise-turn-label">' + icon("sun", 15) + ' 更靠近的替代 · 把光调回事情上</span><p>' + esc(card.turn) + '</p></div>';
      }
    }

    typeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (noiseAnswers[noiseIndex] !== null) return;
        noiseAnswers[noiseIndex] = btn.getAttribute("data-type");
        renderNoise();
        updateNoiseSummary();
      });
    });
    nextBtn.addEventListener("click", function () {
      if (noiseAnswers[noiseIndex] === null || noiseIndex >= noiseCards.length - 1) return;
      noiseIndex += 1;
      renderNoise();
    });

    /* ---- 我选择 ---- */
    var activeChoice = 0;
    var selectedChoice = null;
    var choiceTabs = K.$("#c05-choice-tabs", root);
    var stuckEl = K.$("#c05-stuck", root);
    var choicesEl = K.$("#c05-choices", root);
    var choiceResult = K.$("#c05-choice-result", root);
    var choiceSave = K.$("#c05-choice-save", root);

    function updateChoiceUI() {
      var s = choiceScenes[activeChoice];
      K.$all(choicesEl, ".choice-option").forEach(function (btn, i) {
        var on = selectedChoice === i;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (selectedChoice === null) {
        choiceResult.hidden = true;
        choiceResult.innerHTML = "";
        choiceSave.disabled = true;
      } else {
        var opt = s.options[selectedChoice];
        choiceResult.hidden = false;
        choiceResult.innerHTML =
          '<span class="preview-label">翻面之后</span>' +
          '<p class="choice-result-text">' + esc(opt.text) + '</p>' +
          '<p class="choice-reflection"><b>看见：</b>' + esc(opt.reflect) + '</p>';
        choiceSave.disabled = false;
      }
      K.setSavedLabel(api, "lab5-choice", choiceSave, "把「我选择」存入练习册");
    }

    function renderChoiceScene() {
      var s = choiceScenes[activeChoice];
      selectedChoice = null;
      choiceTabs.innerHTML = choiceScenes.map(function (sc, i) {
        return '<button class="scene-tab' + (i === activeChoice ? " is-active" : "") + '" type="button" aria-pressed="' + (i === activeChoice) + '" data-scene="' + i + '">' + esc(sc.label) + '</button>';
      }).join("");
      K.$all(choiceTabs, ".scene-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeChoice = Number(btn.getAttribute("data-scene"));
          renderChoiceScene();
        });
      });
      stuckEl.textContent = "「" + s.stuck + "」";
      choicesEl.innerHTML = s.options.map(function (o, i) {
        return '<button class="choice-option" type="button" data-choice="' + i + '" aria-pressed="false">' +
          '<span class="choice-option-k">' + String.fromCharCode(65 + i) + '</span>' +
          '<span>' + esc(o.text) + '</span>' +
        '</button>';
      }).join("");
      K.$all(choicesEl, ".choice-option").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedChoice = Number(btn.getAttribute("data-choice"));
          updateChoiceUI();
        });
      });
      updateChoiceUI();
    }

    K.$("#c05-choice-reset", root).addEventListener("click", function () {
      selectedChoice = null;
      updateChoiceUI();
      api.toast("本题选择已清空");
    });

    choiceSave.addEventListener("click", function () {
      if (selectedChoice === null) return;
      var s = choiceScenes[activeChoice];
      var opt = s.options[selectedChoice];
      K.saveToNotebook(api, {
        id: "lab5-choice",
        tag: "选择",
        title: "我选择 · " + s.label,
        text: "以前我说：「" + s.stuck + "」\n\n现在我说：\n" + opt.text + "\n\n我看见：" + opt.reflect,
        source: "第 05 站 · 去噪音"
      }, choiceSave, "已存入练习册");
    });

    renderNoise();
    updateNoiseSummary();
    renderChoiceScene();
  };

  /* ======================================================================
     STATION 06 · 回声 — 把建议咽回去，先听见人
     ====================================================================== */
  var echoRounds = [
    {
      name: "小岚",
      role: "朋友",
      quote: "我在这家公司干了六年，说没就没了。我现在都不敢跟我妈说。",
      options: [
        {
          kind: "fix",
          label: "急着给办法",
          text: "你要不要先更新简历？我认识几个猎头，可以帮你推一推，先动起来吧。",
          fb: "这未必是坏心，但对方还站在震惊里，没被听见。一个立刻出现的方案，会让她觉得「我得赶紧振作」。"
        },
        {
          kind: "block",
          label: "急着安慰 / 否定",
          text: "别灰心，以你的能力肯定很快就能找到更好的，先别急着难过，好吗？",
          fb: "听起来很暖，其实把「失去六年工作」的难过轻轻盖住了。她可能会觉得自己的感受不被允许。"
        },
        {
          kind: "empathy",
          label: "先接住",
          text: "听起来你一下子没了着落，也怕家里人担心。你想先缓一缓，再想怎么开口，是吗？",
          fb: "先猜感受，再猜需要，最后用「是吗」把判断权还给对方。你没有替她解决任何事，却让她不再一个人扛。"
        }
      ]
    },
    {
      name: "周屿",
      role: "同事 / 朋友",
      quote: "今天开会，我提的方案又被否了。我是不是真的不适合做这个？",
      options: [
        {
          kind: "empathy",
          label: "先接住",
          text: "连续被否，听起来你很挫败，也有点怀疑自己。你很想把事做好，也希望被看见，对吗？",
          fb: "它避开了「你很好」这种安慰，准确回应她的挫败、怀疑与想做好事情的愿望。她可以点头，也可以纠正你。"
        },
        {
          kind: "fix",
          label: "急着分析 / 追问",
          text: "他们为什么否？你有没有问清楚，是哪一页、哪一条没达到他们的要求？",
          fb: "追问原因也许是好意，但此刻更像让她再证明一次自己。她需要先被接住，才有力气分析。"
        },
        {
          kind: "block",
          label: "快速否定",
          text: "你很好，别这么想。一次被否说明不了什么，谁都会遇到这种事，别往心里去。",
          fb: "「别这么想」听起来像在关掉她的感受。她可能反而更觉得自己不该难受。"
        }
      ]
    },
    {
      name: "阿澄",
      role: "大学同学",
      quote: "我明天真的不想去上班了，一想到那个办公室就喘不过气。",
      options: [
        {
          kind: "block",
          label: "轻描淡写",
          text: "那就请个假呗，有什么大不了的，先歇两天缓缓，别自己吓自己，没事的。",
          fb: "轻描淡写会让对方觉得自己小题大做。她说的可能不是一天假能解决的事。"
        },
        {
          kind: "empathy",
          label: "先接住",
          text: "听上去你一想到办公室就憋闷，好像每天都在硬撑。你需要休息，也想要个出路，是吗？",
          fb: "你听见了「喘不过气」背后的长期消耗，也听见了她需要休息和出路。你不需要马上判断该不该辞职。"
        },
        {
          kind: "fix",
          label: "急着找原因",
          text: "是不是你领导又为难你了？还是最近哪个项目出了岔子，让你喘不过气？",
          fb: "这可能是关心，但连续追问会把倾诉变成调查。先猜一猜她的感受和需要，再问她愿不愿意多说。"
        }
      ]
    },
    {
      name: "阿澈",
      role: "伴侣 / 家人",
      quote: "你最近怎么总是这么忙？这个家对你来说到底算什么？",
      options: [
        {
          kind: "block",
          label: "立刻反击 / 自辩",
          text: "我还不是为了这个家？你以为我想天天加班吗？你能不能也体谅体谅我，别只怪我。",
          fb: "这句话背后有委屈，但一出口就成了反击。对方会更确信：你根本不在乎 TA 的感受。"
        },
        {
          kind: "block",
          label: "把话挡回去",
          text: "你又来了，我做什么你都不满意。那你说，我到底该怎么做，你才觉得我在乎这个家？",
          fb: "把对方的失落听成了攻击，于是对话变成了「谁更委屈」。是的，你也很累；但此刻先接住对方，之后也可以说你的难处。"
        },
        {
          kind: "empathy",
          label: "先接住",
          text: "你听起来很失落，好像我们离得很远。你需要我陪一陪，也想确认我还重视你，是吗？",
          fb: "你听见了带刺的话底下的失落与需要。先接住不等于认下所有指责，也不等于你必须马上放弃工作；之后你同样可以说自己的难处和边界。"
        }
      ]
    }
  ];

  window.NVC_LABS[6] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb6-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 四段倾诉</p>' +
            '<h2 class="wb-title" id="wb6-title">当一个人难受时，你的第一句是什么？</h2>' +
          '</div>' +
          '<p class="wb-count" id="c06-count" aria-live="polite">已回应 0 / 4</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>对方倾诉时，你的第一句最可能落在建议、安慰、比较还是共情？先选一个，再看它把对话带到哪，以及更靠近的版本。</p>' +
        '<div class="echo-stage">' +
          '<div class="echo-top"><span class="echo-label">ECHO ROOM · 第 <b id="c06-pos">1</b> / 4 段</span><span class="echo-dots" id="c06-dots" aria-hidden="true"></span></div>' +
          '<div id="c06-chat"></div>' +
          '<div class="echo-options" id="c06-options" role="group" aria-label="选择回应"></div>' +
          '<div class="echo-fb" id="c06-fb" hidden aria-live="polite"></div>' +
          '<div class="echo-nav">' +
            '<span class="echo-hint" id="c06-hint">先听一听：TA 的感受是什么？需要是什么？</span>' +
            '<button class="btn ghost small" id="c06-next" type="button" disabled>下一段 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="inline-summary" id="c06-summary" hidden aria-live="polite"></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb6b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 轮到你回一句</p>' +
            '<h2 class="wb-title" id="wb6b-title">不讲道理，也不给建议，只猜一猜</h2>' +
          '</div>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>哪一句会被对方听成「你在猜我」，哪一句会被听成「你在下结论」？先选感受与需要，再读回声。朋友把手机扣在桌上，你确实刚才一边看手机一边听；先不解释，给 TA 一句回声。</p>' +
        '<div class="echo-custom-chat">' +
          '<div class="avatar avatar-ink" aria-hidden="true">友</div>' +
          '<blockquote class="chat-bubble">算了，说了你也不想听。</blockquote>' +
        '</div>' +
        '<div class="critic-step">' +
          '<p class="field-label">1 · 你听到的感受 <small>选一个</small></p>' +
          '<div class="word-chips" id="c06-feelings" role="group" aria-label="选择对方的感受"></div>' +
        '</div>' +
        '<div class="critic-step">' +
          '<p class="field-label">2 · 你猜 TA 在乎的需要 <small>选一个</small></p>' +
          '<div class="word-chips" id="c06-needs" role="group" aria-label="选择对方的需要"></div>' +
        '</div>' +
        '<div class="preview-card echo-preview">' +
          '<span class="preview-label">把它说出口</span>' +
          '<p class="echo-preview-text" id="c06-preview">先选感受与需要，回声会在这里出现。</p>' +
          '<p class="echo-preview-note">语气比句式重要：慢一点，留一点不确定。猜错了，对方也可以纠正你。</p>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c06-reset" type="button">重新选择</button>' +
          '<button class="btn solid small" id="c06-save" type="button" disabled>把这声回应存入练习册</button>' +
        '</div>' +
        '<div class="principle-strip">' +
          '<span class="principle-mark" aria-hidden="true">“</span>' +
          '<p>你还可以先问：<b>「你是想让我听着，还是一起想办法？」</b> 有时，对方要的不是答案，只是你不用急着逃开。</p>' +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "先别急着修。先陪对方在 TA 的感受里站一会儿。",
        body:
          '<p>我们太容易在对方难受时做四件事：给建议、说「别难过」、追问原因、讲一个更惨的故事。这些反应往往出于关心，却会在无形中告诉对方：<b>你的感受是个需要尽快解决的问题。</b> 而共情先做另一件事：让 TA 知道「我听见了，你此刻这样是有道理的」。</p>' +
          '<p>共情反馈不需要华丽。它只要猜两样东西：<b>感受</b>和<b>需要</b>，然后留一个出口：「听起来你有点失望，因为你很需要被回应，是吗？」「是吗」不是口头禅；它把判断权交还给对方。猜错了，没关系；对方说「不完全是，还有点……」时，对话反而更近了。</p>' +
          K.pullquote("用全身心倾听，是把注意力放在对方的观察、感受、需要与请求上，而不是急着给建议或安慰。", "——原书第 7 章 · 教程转述") +
          '<p>别把共情做成盘问：一连串「你是不是……？还有呢？」会让人感觉被审讯。一次只猜一两个点，然后停下来。也别把「我理解你」挂在嘴边却不做理解的动作；更不要用自己的惨来盖过对方的难过。</p>' +
          '<p>倾听也需要许可和边界。你可以先问：「你现在想让我听听，还是一起想办法？」你也可以说：「我今天状态不好，怕接不住你，晚点再听可以吗？」如果对方一边倾诉一边羞辱你，你可以说：「我愿意听你在意什么，但我不会继续听你骂我。」</p>',
        side:
          K.takeaway("先猜感受与需要，再问一句「我猜得对吗？」共情是猜测，不是诊断。", "带走一句话") +
          K.boundaryBox("你不是无限容量的容器", "共情不等于同意、不等于原谅、不等于必须留下。如果倾听让你持续被消耗、被贬低或被威胁，暂停对话、找人支持、离开现场，都是正当的选择。")
      });

    /* ---- 四段倾诉 ---- */
    var echoAnswers = [null, null, null, null];
    var echoIndex = 0;
    var chatEl = K.$("#c06-chat", root);
    var posEl = K.$("#c06-pos", root);
    var dotsEl = K.$("#c06-dots", root);
    var optionsEl = K.$("#c06-options", root);
    var fbEl = K.$("#c06-fb", root);
    var nextBtn = K.$("#c06-next", root);
    var hintEl = K.$("#c06-hint", root);
    var countEl = K.$("#c06-count", root);
    var summaryEl = K.$("#c06-summary", root);

    function correctIndex(round) {
      for (var i = 0; i < round.options.length; i++) {
        if (round.options[i].kind === "empathy") return i;
      }
      return -1;
    }

    function renderEchoDots() {
      dotsEl.innerHTML = echoRounds.map(function (_, i) {
        var cls = "noise-dot";
        if (echoAnswers[i] !== null) {
          cls += correctIndex(echoRounds[i]) === echoAnswers[i] ? " is-right" : " is-miss";
        }
        if (i === echoIndex) cls += " is-current";
        return '<span class="' + cls + '"></span>';
      }).join("");
    }

    function updateEchoSummary() {
      var answered = echoAnswers.filter(function (a) { return a !== null; }).length;
      countEl.textContent = "已回应 " + answered + " / 4";
      if (answered === echoRounds.length) {
        var caught = echoAnswers.reduce(function (n, a, i) { return n + (a === correctIndex(echoRounds[i]) ? 1 : 0); }, 0);
        summaryEl.hidden = false;
        summaryEl.innerHTML =
          '<span class="summary-badge">回声结束</span>' +
          '<p>四段里，你有 <b>' + caught + '</b> 次先接住了对方。其余几次也不必气馁：发现「我是不是又急着修了」，本身就是下一次的起点。</p>' +
          '<p><b>教练追问｜</b>挑你刚才最想给建议的那一段：先把「你应该」咽回去，只猜一句 TA 的感受与需要，你会怎么说？说完记得问「我猜得对吗」。</p>' +
          '<button class="link-btn" type="button" id="c06-restart">再听一遍</button>';
        var restart = K.$("#c06-restart", summaryEl);
        if (restart) {
          restart.addEventListener("click", function () {
            echoAnswers = [null, null, null, null];
            echoIndex = 0;
            summaryEl.hidden = true;
            renderEcho();
            updateEchoSummary();
          });
        }
      } else {
        summaryEl.hidden = true;
      }
    }

    function renderEcho() {
      var round = echoRounds[echoIndex];
      var chosen = echoAnswers[echoIndex];
      var ci = correctIndex(round);
      posEl.textContent = String(echoIndex + 1);
      renderEchoDots();
      chatEl.innerHTML =
        '<div class="echo-chat-head"><span class="avatar">' + esc(round.name.charAt(0)) + '</span><div><p class="echo-name">' + esc(round.name) + '<span>' + esc(round.role) + '</span></p><p class="echo-context-label">向你倾诉</p></div></div>' +
        '<blockquote class="chat-bubble chat-bubble-big">' + esc(round.quote) + '</blockquote>';
      optionsEl.innerHTML = round.options.map(function (o, i) {
        return '<button class="echo-option" type="button" data-opt="' + i + '" aria-pressed="false">' +
          '<span class="echo-opt-k">' + String.fromCharCode(65 + i) + '</span>' +
          '<span class="echo-opt-text">' + esc(o.text) + '</span>' +
        '</button>';
      }).join("");
      fbEl.hidden = true;
      fbEl.innerHTML = "";
      fbEl.className = "echo-fb";
      hintEl.textContent = "先听一听：TA 的感受是什么？需要是什么？";
      nextBtn.disabled = chosen === null || echoIndex === echoRounds.length - 1;
      nextBtn.textContent = echoIndex === echoRounds.length - 1 ? "已是最后一段" : "下一段 →";

      K.$all(optionsEl, ".echo-option").forEach(function (btn, i) {
        btn.disabled = chosen !== null;
        btn.classList.remove("is-picked", "is-correct", "is-wrong");
        btn.setAttribute("aria-pressed", chosen === i ? "true" : "false");
        if (chosen !== null) {
          btn.classList.toggle("is-picked", chosen === i);
          btn.classList.toggle("is-correct", i === ci);
          btn.classList.toggle("is-wrong", chosen === i && i !== ci);
        }
        btn.addEventListener("click", function () {
          if (echoAnswers[echoIndex] !== null) return;
          echoAnswers[echoIndex] = i;
          renderEcho();
          updateEchoSummary();
        });
      });

      if (chosen !== null) {
        var picked = round.options[chosen];
        var right = chosen === ci;
        var closer = round.options[ci];
        fbEl.hidden = false;
        fbEl.className = "echo-fb " + (right ? "fb-correct" : "fb-wrong");
        fbEl.innerHTML =
          '<div class="noise-fb-head"><span class="verdict ' + (right ? "good" : "bad") + '">' + (right ? "接住了" : "这次是「" + esc(picked.label) + "」") + '</span></div>' +
          '<p><b>' + (right ? '为什么这句话更靠近：' : '为什么很多人会这样回：') + '</b>' + esc(picked.fb) + '</p>' +
          (right
            ? '<p class="echo-extra">还可以再轻一点：「我猜得对吗？」把纠正的空间留给 TA。</p>'
            : '<div class="echo-better"><span class="echo-better-label">更靠近的回声</span><p>' + esc(closer.text) + '</p><p class="echo-why">' + esc(closer.fb) + '</p></div>');
        hintEl.textContent = "看看这段回应把对话带向了哪里";
      }
    }

    nextBtn.addEventListener("click", function () {
      if (echoAnswers[echoIndex] === null || echoIndex >= echoRounds.length - 1) return;
      echoIndex += 1;
      renderEcho();
    });

    /* ---- 自己回一句 ---- */
    var echoFeeling = null;
    var echoNeed = null;
    var echoFeelings = ["失望", "无力", "委屈", "防备", "难过"];
    var echoNeeds = ["被理解", "被听见", "信任", "陪伴", "尊重"];
    var customFeelingsEl = K.$("#c06-feelings", root);
    var customNeedsEl = K.$("#c06-needs", root);
    var echoPreview = K.$("#c06-preview", root);
    var echoSave = K.$("#c06-save", root);

    customFeelingsEl.innerHTML = echoFeelings.map(function (f) {
      return '<button class="word-chip" type="button" data-feel="' + esc(f) + '" aria-pressed="false">' + esc(f) + '</button>';
    }).join("");
    customNeedsEl.innerHTML = echoNeeds.map(function (n) {
      return '<button class="word-chip" type="button" data-need="' + esc(n) + '" aria-pressed="false">' + esc(n) + '</button>';
    }).join("");

    function updateCustomEcho() {
      K.$all(customFeelingsEl, ".word-chip").forEach(function (btn) {
        var on = btn.getAttribute("data-feel") === echoFeeling;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(customNeedsEl, ".word-chip").forEach(function (btn) {
        var on = btn.getAttribute("data-need") === echoNeed;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (echoFeeling && echoNeed) {
        echoPreview.innerHTML = "听起来你有点<b>" + esc(echoFeeling) + "</b>，因为你很需要<b>" + esc(echoNeed) + "</b>。我猜得对吗？";
        echoPreview.classList.remove("is-empty");
      } else {
        echoPreview.textContent = "先选感受与需要，回声会在这里出现。";
        echoPreview.classList.add("is-empty");
      }
      echoSave.disabled = !(echoFeeling && echoNeed);
      K.setSavedLabel(api, "lab6-echo", echoSave, "把这声回应存入练习册");
    }

    K.$all(customFeelingsEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-feel");
        echoFeeling = echoFeeling === f ? null : f;
        updateCustomEcho();
      });
    });
    K.$all(customNeedsEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = btn.getAttribute("data-need");
        echoNeed = echoNeed === n ? null : n;
        updateCustomEcho();
      });
    });
    K.$("#c06-reset", root).addEventListener("click", function () {
      echoFeeling = null;
      echoNeed = null;
      updateCustomEcho();
      api.toast("已清空选择");
    });
    echoSave.addEventListener("click", function () {
      if (!(echoFeeling && echoNeed)) return;
      var sentence = "听起来你有点" + echoFeeling + "，因为你很需要" + echoNeed + "。我猜得对吗？";
      K.saveToNotebook(api, {
        id: "lab6-echo",
        tag: "回声",
        title: "一句留有余地的回声",
        text: "「算了，说了你也不想听。」\n\n" + sentence + "\n\n先问一句：你现在想让我听着，还是一起想办法？",
        source: "第 06 站 · 回声"
      }, echoSave, "已存入练习册");
    });

    renderEcho();
    updateEchoSummary();
    updateCustomEcho();
  };

  /* ======================================================================
     STATION 07 · 拆弹 — 愤怒是一封没寄出的信
     ====================================================================== */
  var innerLines = ["他凭什么这样对我？", "我又搞砸了。", "这太不公平了。", "没有人站在我这边。"];
  var angerFeelings = ["难堪", "受伤", "委屈", "害怕", "失望", "羞愧", "无力", "生气"];
  var angerNeeds = ["尊重", "被看见", "公平", "自主", "安全", "支持", "胜任", "边界", "理解", "休息", "信任", "清晰"];
  var angerActions = [
    { key: "pause", text: "先暂停，离开现场降降温", detail: "我想先离开十分钟，缓一缓再回来谈。" },
    { key: "boundary", text: "说清边界，并提一个具体请求", detail: "我想说：刚才那样让我很难堪；下次能不能先私下告诉我？" },
    { key: "write", text: "先写下需要，不急着发出去", detail: "我先把这页写完，等想清楚再决定要不要开口。" },
    { key: "support", text: "找可信任的人说说这件事", detail: "我今天想找一个信得过的人聊聊，不一个人扛。" },
    { key: "leave", text: "离开现场，确保自己安全", detail: "如果对方继续羞辱或威胁我，我会先离开，并联系可以帮我的人。" }
  ];
  var angerSample = {
    obs: "今天 10:15 的会上，我说到第二页时，阿哲打断我：「这个不现实。」然后直接跳到了下一个议题。",
    inner: "他凭什么这样对我？",
    feelings: ["难堪", "生气"],
    needs: ["尊重", "被看见"],
    action: 1,
    detail: "明天上午找阿哲私下说：刚才那样让我有点难堪；下次能不能先私下告诉我？"
  };
  var flipCards = [
    { front: "我怎么这么没用。", back: "我现在很挫败，也很需要胜任感。先做能做的下一步。" },
    { front: "我早就该做完的。", back: "我有些焦虑，因为我很看重可靠。我需要把任务拆小，而不是先骂自己。" },
    { front: "我怎么能这么自私。", back: "我也有自己的需要。承认它，不等于我是一个坏人。" }
  ];

  window.NVC_LABS[7] = function (root, api) {
    root.innerHTML =
      '<section class="workbench workbench-xray" aria-labelledby="wb7-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 愤怒 X 光</p>' +
            '<h2 class="wb-title" id="wb7-title">这股火，在替什么需要喊疼？</h2>' +
          '</div>' +
          '<p class="wb-count">四步 · 一张卡</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>让你冒火的那件事里，最扎你的真的是那件小事，还是某个更在乎的东西？先写一句现场，再拆。这不是审讯自己，也不是替对方开脱；把「他怎么敢」还原成「我在乎什么，我接下来能做什么」。</p>' +
        '<div class="cool-note"><span class="cool-icon" aria-hidden="true">' + icon("ear", 18) + '</span><p><b>先降温，再拆弹。</b>如果你现在还在发抖、心跳很快或想立刻冲出去，先暂停这张卡。离开现场、呼吸、找个人说说；这里适合事后整理，不是吵架现场的话术。</p></div>' +
        '<div class="xray">' +
          '<div class="xray-steps" role="tablist" aria-label="愤怒 X 光四个步骤">' +
            '<button class="xray-step is-active" type="button" role="tab" aria-selected="true" data-step="0"><span class="xray-step-no">01</span><span>现场</span></button>' +
            '<button class="xray-step" type="button" role="tab" aria-selected="false" data-step="1"><span class="xray-step-no">02</span><span>台词</span></button>' +
            '<button class="xray-step" type="button" role="tab" aria-selected="false" data-step="2"><span class="xray-step-no">03</span><span>需要</span></button>' +
            '<button class="xray-step" type="button" role="tab" aria-selected="false" data-step="3"><span class="xray-step-no">04</span><span>下一步</span></button>' +
          '</div>' +
          '<div class="xray-panels">' +
            '<section class="xray-panel" data-panel="0">' +
              '<p class="field-label">1 · 先把镜头拉回现场 <small>只写摄像机能拍到的：时间、地点、行为、原话</small></p>' +
              '<textarea class="textarea xray-textarea" id="c07-obs" rows="3" placeholder="例：今天 10:15 的会上，我说到第二页时，阿哲打断我：「这个不现实。」"></textarea>' +
              '<div class="panel-actions"><button class="link-btn" type="button" id="c07-sample">没想好？填入一套示例</button><button class="link-btn muted-link" type="button" id="c07-clear">清空重来</button></div>' +
            '</section>' +
            '<section class="xray-panel" data-panel="1" hidden>' +
              '<p class="field-label">2 · 怒火下面，你脑子里的第一句是什么？ <small>一句就够，不必体面</small></p>' +
              '<div class="word-chips" id="c07-lines"></div>' +
              '<textarea class="textarea xray-textarea" id="c07-inner" rows="2" placeholder="例：他凭什么这样对我？"></textarea>' +
            '</section>' +
            '<section class="xray-panel" data-panel="2" hidden>' +
              '<div class="xray-two-col">' +
                '<div>' +
                  '<p class="field-label">3a · 火气底下，还有哪些感受？ <small>选 1–2 个</small></p>' +
                  '<div class="word-chips" id="c07-feelings" role="group" aria-label="选择愤怒底下的感受"></div>' +
                '</div>' +
                '<div>' +
                  '<p class="field-label">3b · 这股火在保护什么需要？ <small>选 1–3 个</small></p>' +
                  '<div class="word-chips" id="c07-needs" role="group" aria-label="选择需要"></div>' +
                '</div>' +
              '</div>' +
            '</section>' +
            '<section class="xray-panel" data-panel="3" hidden>' +
              '<p class="field-label">4 · 现在，你想为自己做的一小步 <small>选一个「应该」以外、此刻做得到的</small></p>' +
              '<div class="xray-actions" id="c07-actions" role="group" aria-label="选择下一步"></div>' +
              '<label class="field-label xray-detail-label" for="c07-detail">想对自己或对方说的一句话 <small>可选，之后再决定要不要说出口</small></label>' +
              '<textarea class="textarea xray-textarea" id="c07-detail" rows="3" placeholder="选一个下一步后，这里会出现一个参考句；也可以写你自己的。"></textarea>' +
            '</section>' +
          '</div>' +
          '<div class="xray-nav">' +
            '<button class="btn ghost small" type="button" id="c07-prev" disabled>← 上一步</button>' +
            '<span class="xray-step-hint" id="c07-step-hint">第 1 / 4 步 · 现场</span>' +
            '<button class="btn solid small" type="button" id="c07-next">下一步 →</button>' +
          '</div>' +
          '<p class="xray-error" id="c07-error" role="alert" hidden></p>' +
        '</div>' +
        '<div class="xray-result" id="c07-result" hidden></div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb7b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 把自责也翻个面</p>' +
            '<h2 class="wb-title" id="wb7b-title">如果这股火转向了自己</h2>' +
          '</div>' +
          '<p class="wb-count">点一张，翻面看看</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>你对自己说的那句狠话，底下在保护什么需要？先点开一句，再对一对。自我批评常披着「上进」的外衣，却让人更动弹不得；这样的翻面也无意替自己找借口，不过是想换一种更有力气的方式对自己说话。</p>' +
        '<div class="flip-grid">' +
          flipCards.map(function (c, i) {
            return '<button class="flip-card" type="button" data-flip="' + i + '" aria-expanded="false" aria-label="翻面：把自责翻译成需要">' +
              '<span class="flip-front"><span class="flip-tag">自责</span><span class="flip-quote">' + esc(c.front) + '</span><span class="flip-hint">点一下，翻面 →</span></span>' +
              '<span class="flip-back"><span class="flip-tag">需要</span><span class="flip-quote">' + esc(c.back) + '</span><span class="flip-hint">再点一下，翻回去</span></span>' +
            '</button>';
          }).join("") +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "愤怒不需要被当成敌人，它更像一封没寄出的信。信里写的，往往是没被满足的需要。",
        body:
          '<p>我们常被教两种处理愤怒的方式：憋回去，或者炸出来。前者让你越来越远地离开自己，后者让你在关系里留下弹坑。第 10 章给了第三条路：把愤怒当作提示，先停下来，看看它在保护什么。</p>' +
          '<p>书里提出一个可以练的顺序（教程把它整理成四步，不是逐字原文）：<b>① 暂停</b>，先别说话也别做决定；<b>② 看见评判</b>——「他凭什么」「我真没用」背后的想法是什么；<b>③ 找到需要</b>——这股火在保护尊重、公平、自主、安全，还是别的什么；<b>④ 表达或行动</b>——用「我感到……因为我需要……」说自己，而不是用「你……」判对方。</p>' +
          '<p>需要说清：<b>表达愤怒不是「不许生气」</b>，也不是把「我很生气」包装得更有礼貌。它包含如实承认自己的感受与需要，并且可以设边界、暂停对话、离开现场。同样，如果这股火转向自己，自我同理并不纵容；它把「我真没用」翻译成「我需要胜任感 / 休息 / 支持」，让改变有力气发生。</p>' +
          '<p>有时候，比表达更难的一步是<b>哀悼</b>：承认某件事真的失去了、某个需要这次没有被满足。哀悼与自责不同：自责想惩罚自己，哀悼只是允许难过，然后重新选择。</p>',
        side:
          K.takeaway("先问：这股火在保护什么？再问：我现在能做什么，既不吞下去，也不伤到自己？", "带走一句话") +
          K.boundaryBox("当愤怒面对的是暴力", "如果对方正在动手、威胁、跟踪或控制你，不要先做「我哪里没做好」的 X 光。优先离开、联系可信任的人、保留证据，并寻求当地紧急服务、法律援助或专业支持。愤怒可以是一个警报：危险时，先保护自己。")
      });

    /* ---- X 光机 ---- */
    var state = { step: 0, obs: "", inner: "", feelings: [], needs: [], action: null, detail: "" };
    var generatedText = "";
    var stepBtns = K.$all(root, ".xray-step");
    var panels = K.$all(root, "[data-panel]");
    var obsInput = K.$("#c07-obs", root);
    var innerInput = K.$("#c07-inner", root);
    var detailInput = K.$("#c07-detail", root);
    var linesEl = K.$("#c07-lines", root);
    var feelingsEl = K.$("#c07-feelings", root);
    var needsEl = K.$("#c07-needs", root);
    var actionsEl = K.$("#c07-actions", root);
    var prevBtn = K.$("#c07-prev", root);
    var nextBtn = K.$("#c07-next", root);
    var hintEl = K.$("#c07-step-hint", root);
    var errorEl = K.$("#c07-error", root);
    var resultEl = K.$("#c07-result", root);
    var stepNames = ["现场", "台词", "需要", "下一步"];

    linesEl.innerHTML = innerLines.map(function (line) {
      return '<button class="word-chip" type="button" data-line="' + esc(line) + '" aria-pressed="false">' + esc(line) + '</button>';
    }).join("");
    feelingsEl.innerHTML = angerFeelings.map(function (f) {
      return '<button class="word-chip" type="button" data-feel="' + esc(f) + '" aria-pressed="false">' + esc(f) + '</button>';
    }).join("");
    needsEl.innerHTML = angerNeeds.map(function (n) {
      return '<button class="word-chip" type="button" data-need="' + esc(n) + '" aria-pressed="false">' + esc(n) + '</button>';
    }).join("");
    actionsEl.innerHTML = angerActions.map(function (a, i) {
      return '<button class="action-option" type="button" data-action="' + i + '" aria-pressed="false"><span class="action-k">' + String.fromCharCode(65 + i) + '</span><span>' + esc(a.text) + '</span></button>';
    }).join("");

    function updateChipStates() {
      K.$all(linesEl, ".word-chip").forEach(function (btn) {
        var on = btn.getAttribute("data-line") === state.inner;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
        var on = state.feelings.indexOf(btn.getAttribute("data-feel")) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(needsEl, ".word-chip").forEach(function (btn) {
        var on = state.needs.indexOf(btn.getAttribute("data-need")) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(actionsEl, ".action-option").forEach(function (btn, i) {
        var on = state.action === i;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }

    function setStep(step) {
      state.step = Math.max(0, Math.min(3, step));
      errorEl.hidden = true;
      panels.forEach(function (panel) {
        panel.hidden = Number(panel.getAttribute("data-panel")) !== state.step;
      });
      stepBtns.forEach(function (btn) {
        var active = Number(btn.getAttribute("data-step")) === state.step;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
        var done = (Number(btn.getAttribute("data-step")) === 0 && state.obs.trim()) ||
          (Number(btn.getAttribute("data-step")) === 1 && state.inner.trim()) ||
          (Number(btn.getAttribute("data-step")) === 2 && state.feelings.length > 0 && state.needs.length > 0) ||
          (Number(btn.getAttribute("data-step")) === 3 && state.action !== null);
        btn.classList.toggle("is-done", !!done);
      });
      prevBtn.disabled = state.step === 0;
      nextBtn.textContent = state.step === 3 ? "生成 X 光卡" : "下一步 →";
      hintEl.textContent = "第 " + (state.step + 1) + " / 4 步 · " + stepNames[state.step];
      if (state.step === 3 && state.action !== null) {
        detailInput.placeholder = angerActions[state.action].detail;
      } else if (state.step === 3) {
        detailInput.placeholder = "选一个下一步后，这里会出现一个参考句；也可以写你自己的。";
      }
    }

    function validateAndGenerate() {
      state.obs = obsInput.value.trim();
      state.inner = innerInput.value.trim();
      state.detail = detailInput.value.trim();
      if (!state.obs) {
        setStep(0);
        errorEl.hidden = false;
        errorEl.textContent = "先用一句话写下发生了什么（时间、行为或原话），哪怕只是一个片段。";
        obsInput.focus();
        return;
      }
      if (!state.inner) {
        setStep(1);
        errorEl.hidden = false;
        errorEl.textContent = "写下或选一句当时在你脑子里响起的话。它不需要正确，只需要真实。";
        innerInput.focus();
        return;
      }
      if (!state.feelings.length) {
        setStep(2);
        errorEl.hidden = false;
        errorEl.textContent = "火气底下还有别的感受。选一个最贴近的，让愤怒不再替所有情绪说话。";
        return;
      }
      if (!state.needs.length) {
        setStep(2);
        errorEl.hidden = false;
        errorEl.textContent = "至少选一个需要：这股火究竟在保护你在乎的什么？";
        return;
      }
      if (state.action === null) {
        setStep(3);
        errorEl.hidden = false;
        errorEl.textContent = "不用现在解决所有问题。选一个此刻做得到的小下一步。";
        return;
      }
      var action = angerActions[state.action];
      generatedText =
        "现场：" + state.obs + "\n\n" +
        "脑子里的第一句：" + state.inner + "\n" +
        "火气底下还有：" + state.feelings.join("、") + "\n" +
        "我在意的是：" + state.needs.join("、") + "\n" +
        "下一步：" + action.text + (state.detail ? "\n我想说 / 想做：" + state.detail : "");
      resultEl.hidden = false;
      resultEl.innerHTML =
        '<div class="xray-card">' +
          '<div class="xray-card-head"><span>ANGER X-RAY · 07</span><span>我的愤怒 X 光卡</span></div>' +
          '<dl class="xray-dl">' +
            '<div><dt>现场</dt><dd>' + esc(state.obs) + '</dd></div>' +
            '<div><dt>脑子里的第一句</dt><dd>' + esc(state.inner) + '</dd></div>' +
            '<div><dt>火气底下</dt><dd>' + esc(state.feelings.join("、")) + '</dd></div>' +
            '<div><dt>我在意的是</dt><dd>' + esc(state.needs.join("、")) + '</dd></div>' +
            '<div><dt>下一步</dt><dd>' + esc(action.text) + '</dd></div>' +
            (state.detail ? '<div><dt>我想说 / 想做</dt><dd>' + esc(state.detail) + '</dd></div>' : "") +
          '</dl>' +
          '<div class="xray-card-foot">' +
            '<p>这张卡更像一张地图，不必把它当成宣判。你可以随时改路线。</p>' +
            '<p class="xray-coach"><b>教练追问｜</b>看「火气底下」和「我在意的是」：如果只留一个，此刻最响的是哪个？你选的下一步，是在照顾它，还是只想让它消失？</p>' +
            '<button class="btn solid small" type="button" id="c07-save">把 X 光卡存入练习册</button>' +
          '</div>' +
        '</div>';
      var saveBtn = K.$("#c07-save", resultEl);
      K.setSavedLabel(api, "lab7-anger", saveBtn, "把 X 光卡存入练习册");
      saveBtn.addEventListener("click", function () {
        K.saveToNotebook(api, {
          id: "lab7-anger",
          tag: "拆弹",
          title: "我的愤怒 X 光卡",
          text: generatedText,
          source: "第 07 站 · 拆弹"
        }, saveBtn, "已存入练习册");
      });
      try {
        resultEl.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      } catch (_) {}
      setTimeout(function () {
        var el = K.$("#c07-save", resultEl);
        if (el) el.focus({ preventScroll: true });
      }, 350);
    }

    stepBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.obs = obsInput.value.trim();
        state.inner = innerInput.value.trim();
        state.detail = detailInput.value.trim();
        setStep(Number(btn.getAttribute("data-step")));
      });
    });
    prevBtn.addEventListener("click", function () {
      state.obs = obsInput.value.trim();
      state.inner = innerInput.value.trim();
      state.detail = detailInput.value.trim();
      setStep(state.step - 1);
    });
    nextBtn.addEventListener("click", function () {
      state.obs = obsInput.value.trim();
      state.inner = innerInput.value.trim();
      state.detail = detailInput.value.trim();
      if (state.step === 3) {
        validateAndGenerate();
      } else {
        setStep(state.step + 1);
      }
    });
    obsInput.addEventListener("input", function () { state.obs = obsInput.value; updateStepDone(); });
    innerInput.addEventListener("input", function () {
      state.inner = innerInput.value;
      updateChipStates();
      updateStepDone();
    });
    detailInput.addEventListener("input", function () { state.detail = detailInput.value; });

    function updateStepDone() {
      var cur = state.step;
      setStep(cur);
    }

    K.$all(linesEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var line = btn.getAttribute("data-line");
        state.inner = line;
        innerInput.value = line;
        updateChipStates();
        updateStepDone();
      });
    });
    K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var f = btn.getAttribute("data-feel");
        var idx = state.feelings.indexOf(f);
        if (idx !== -1) {
          state.feelings.splice(idx, 1);
        } else {
          if (state.feelings.length >= 2) {
            api.toast("感受选 1–2 个最贴近的就好");
            return;
          }
          state.feelings.push(f);
        }
        updateChipStates();
        updateStepDone();
      });
    });
    K.$all(needsEl, ".word-chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var n = btn.getAttribute("data-need");
        var idx = state.needs.indexOf(n);
        if (idx !== -1) {
          state.needs.splice(idx, 1);
        } else {
          if (state.needs.length >= 3) {
            api.toast("需要最多选 3 个，抓住最响的那几个");
            return;
          }
          state.needs.push(n);
        }
        updateChipStates();
        updateStepDone();
      });
    });
    K.$all(actionsEl, ".action-option").forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        state.action = i;
        updateChipStates();
        detailInput.placeholder = angerActions[i].detail;
        updateStepDone();
      });
    });

    K.$("#c07-sample", root).addEventListener("click", function () {
      state.obs = angerSample.obs;
      state.inner = angerSample.inner;
      state.feelings = angerSample.feelings.slice();
      state.needs = angerSample.needs.slice();
      state.action = angerSample.action;
      state.detail = angerSample.detail;
      obsInput.value = state.obs;
      innerInput.value = state.inner;
      detailInput.value = state.detail;
      detailInput.placeholder = angerActions[state.action].detail;
      updateChipStates();
      setStep(state.step);
      api.toast("已填入示例，可以随手改");
    });

    K.$("#c07-clear", root).addEventListener("click", function () {
      state = { step: 0, obs: "", inner: "", feelings: [], needs: [], action: null, detail: "" };
      obsInput.value = "";
      innerInput.value = "";
      detailInput.value = "";
      resultEl.hidden = true;
      resultEl.innerHTML = "";
      generatedText = "";
      updateChipStates();
      setStep(0);
      api.toast("已清空，重新开始");
    });

    /* ---- 自责翻面 ---- */
    K.$all(root, ".flip-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var flipped = card.classList.toggle("is-flipped");
        card.setAttribute("aria-expanded", flipped ? "true" : "false");
      });
    });

    updateChipStates();
    setStep(0);
  };

  /* ======================================================================
     STATION 08 · 显影 — 把谢谢说到人心里
     ====================================================================== */
  var gratitudeScenes = [
    {
      id: "home",
      label: "给身边人",
      recipient: "你",
      obs: "周三晚上我临时加班，你帮我把孩子接回来，还留了饭。",
      signoff: "谢谢你愿意这样做。",
      feelings: ["安心", "感动", "轻松", "温暖", "感激"],
      needs: ["支持", "合作", "体贴", "可靠", "陪伴"]
    },
    {
      id: "colleague",
      label: "给同事 / 朋友",
      recipient: "你",
      obs: "我汇报卡住的时候，你没有抢着替我回答，只问了我一句：「你想让我帮你，还是先听你说？」",
      signoff: "谢谢你当时那样问我。",
      feelings: ["安心", "感动", "感激", "有力量", "放松"],
      needs: ["尊重", "自主", "支持", "信任", "体谅"]
    },
    {
      id: "self",
      label: "给自己",
      recipient: "我自己",
      obs: "这周我连续三天早起，把一直拖着的那件难事做完了。",
      signoff: "谢谢我没有放弃自己。",
      feelings: ["轻松", "自豪", "满足", "有力量", "感动"],
      needs: ["成长", "胜任", "休息", "完整", "认可"]
    }
  ];

  var gratitudeChecks = [
    {
      text: "你真是全世界最好、最懂我的伴侣，谁都比不上！",
      kind: "praise",
      label: "表扬 / 评价",
      fb: "「最好」是对人的整体评价，没有具体观察，也没有我的感受和需要。它听着甜，却容易让人感觉被捧高，而不是被看见。"
    },
    {
      text: "谢谢你今晚把碗洗了。我轻松不少，因为我真的很需要休息。",
      kind: "gratitude",
      label: "感激",
      fb: "有具体行为（今晚洗碗）、我的感受（轻松）和需要（休息）。它没有评价你；它在庆祝你做的事如何丰富了我的生活。"
    },
    {
      text: "我都这么感谢你了，你周末总该陪我了吧，不然说不过去。",
      kind: "trade",
      label: "交换",
      fb: "感激是庆祝，不是筹码。把感谢变成交换，会让对方下一次听到「谢谢」时先感到压力。"
    }
  ];

  window.NVC_LABS[8] = function (root, api) {
    root.innerHTML =
      '<section class="workbench" aria-labelledby="wb8-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 01 · 三格显影</p>' +
            '<h2 class="wb-title" id="wb8-title">把一句「谢谢」，洗成一张具体的照片</h2>' +
          '</div>' +
          '<p class="wb-count" id="c08-count" aria-live="polite">显影 <span id="c08-count-num">0</span> / 3</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>写完观察、感受、需要三格后，哪一格最容易空着？先选对象，再显影。三格都亮起来，感激卡才会成形；可以直接用预设，也可以改成你自己的事。</p>' +
        '<div class="gratitude-builder">' +
          '<div class="gratitude-form">' +
            '<div class="scene-tabs" id="c08-tabs" role="group" aria-label="选择感激对象"></div>' +
            '<div class="field-row">' +
              '<label class="field-label" for="c08-recipient">写给谁</label>' +
              '<input class="text-input" id="c08-recipient" type="text" maxlength="24" autocomplete="off" placeholder="你">' +
            '</div>' +
            '<div class="field-row">' +
              '<label class="field-label" for="c08-obs">TA 做了什么 <small>一个具体的行为、一句话、一个瞬间</small></label>' +
              '<textarea class="textarea" id="c08-obs" rows="3"></textarea>' +
            '</div>' +
            '<div class="field-row">' +
              '<p class="field-label">我的感受 <small>选 1–2 个</small></p>' +
              '<div class="word-chips" id="c08-feelings" role="group" aria-label="选择感受"></div>' +
            '</div>' +
            '<div class="field-row">' +
              '<p class="field-label">它满足了我的什么需要 <small>选 1–2 个</small></p>' +
              '<div class="word-chips" id="c08-needs" role="group" aria-label="选择需要"></div>' +
            '</div>' +
          '</div>' +
          '<div class="gratitude-side">' +
            '<div class="gratitude-card" id="c08-card">' +
              '<div class="gratitude-card-top"><span>APPRECIATION · 08</span><span class="gc-star" aria-hidden="true">✦</span></div>' +
              '<p class="gc-to">写给 <span id="c08-card-to">你</span>：</p>' +
              '<p class="gc-obs" id="c08-card-obs">（TA 具体做了什么）</p>' +
              '<p class="gc-body">我感到 <span id="c08-card-feel">……</span>，因为我需要 <span id="c08-card-need">……</span>。</p>' +
              '<p class="gc-sign" id="c08-card-sign">谢谢你愿意这样做。</p>' +
              '<div class="gc-rule" aria-hidden="true"></div>' +
              '<p class="gc-foot">非暴力沟通 · 表达感激</p>' +
            '</div>' +
            '<div class="develop-row">' +
              '<span class="develop-label">显影进度</span>' +
              '<div class="develop-meter" role="progressbar" aria-label="感激卡显影进度" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0" id="c08-meter"><span id="c08-meter-fill"></span></div>' +
              '<span class="develop-val" id="c08-meter-text">0 / 3</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="builder-actions">' +
          '<button class="btn ghost small" id="c08-reset" type="button">重新填写</button>' +
          '<button class="btn solid small" id="c08-save" type="button" disabled>把感激卡存入练习册</button>' +
        '</div>' +
      '</section>' +

      '<section class="workbench workbench-alt" aria-labelledby="wb8b-title">' +
        '<div class="wb-head">' +
          '<div>' +
            '<p class="wb-kicker">动手 02 · 辨一辨</p>' +
            '<h2 class="wb-title" id="wb8b-title">三句话，哪一句是真正的感激？</h2>' +
          '</div>' +
          '<p class="wb-count">点一句，看判断</p>' +
        '</div>' +
        '<p class="wb-lede"><b>先猜：</b>三句好话里，哪一句在捧高，哪一句在交换？先选，再看它们各自的方向。都像好话，方向却不同：一句把人捧高，一句看见具体的事，一句在交换。</p>' +
        '<div class="gratitude-checks" id="c08-checks" role="group" aria-label="选择真正的感激">' +
          gratitudeChecks.map(function (c, i) {
            return '<button class="gratitude-check" type="button" data-check-opt="' + i + '" aria-pressed="false"><span class="check-k">' + String.fromCharCode(65 + i) + '</span><span class="check-text">' + esc(c.text) + '</span></button>';
          }).join("") +
        '</div>' +
        '<div class="gratitude-fb" id="c08-check-fb" hidden aria-live="polite"></div>' +
        '<div class="small-tip">' +
          '<span class="small-tip-k">接受感激</span>' +
          '<p>别人对你说谢谢时，不必急着说「没有没有，这没什么」。可以试着接住：<b>「谢谢你告诉我，能帮上忙我也很高兴。」</b></p>' +
        '</div>' +
      '</section>' +

      K.debrief({
        title: "感激比表扬更具体：把一件好事，认真看见。",
        body:
          '<p>第 13 章里，感激有三块：<b>对方做了什么</b>（具体观察）、<b>我的什么感受</b>、<b>我的什么需要被满足了</b>。这三块让「谢谢」从社交礼貌变成一次真正的看见。</p>' +
          '<p>为什么不用「你真好」「你真棒」？因为那是评价，把人举高，却没说清是什么打动了你。被夸的人可能开心一下，却不知道自己究竟做对了什么。具体地说「你今晚把碗洗了，我轻松了很多，因为我真的很需要休息」，对方才会知道：<b>原来我那件小事，真的到达了你。</b></p>' +
          '<p>感激也不是交换。若「谢谢」后面跟着「所以你该……」，那份感谢就成了温柔的账单。真诚的感激只庆祝已经发生的事，不要求对方用下一次来偿还。</p>' +
          '<p>接受感激同样是一种练习。我们常脱口而出「没有没有，应该的」，把对方的好意挡回去。试着停半秒，说一句「谢谢你告诉我」，让那份欣赏有地方落脚。还有——别忘了把感激也给自己：你做了什么？你满足了什么需要？那不是自夸，只是一次看见。</p>',
        side:
          K.takeaway("感激三件套：你做了____，我感到____，因为我需要____。", "带走一句话") +
          K.boundaryBox("不必假装感激", "如果一件事让你受伤，别用「感恩」强迫自己原谅。感激只对真实发生的好事诚实地给出；你也有权承认伤害，并决定关系的距离。")
      });

    /* ---- 感激卡 ---- */
    var activeScene = 0;
    var pickedFeelings = [];
    var pickedNeeds = [];
    var tabsEl = K.$("#c08-tabs", root);
    var recipientInput = K.$("#c08-recipient", root);
    var obsInput = K.$("#c08-obs", root);
    var feelingsEl = K.$("#c08-feelings", root);
    var needsEl = K.$("#c08-needs", root);
    var cardTo = K.$("#c08-card-to", root);
    var cardObs = K.$("#c08-card-obs", root);
    var cardFeel = K.$("#c08-card-feel", root);
    var cardNeed = K.$("#c08-card-need", root);
    var cardSign = K.$("#c08-card-sign", root);
    var cardEl = K.$("#c08-card", root);
    var meterEl = K.$("#c08-meter", root);
    var meterFill = K.$("#c08-meter-fill", root);
    var meterText = K.$("#c08-meter-text", root);
    var countNum = K.$("#c08-count-num", root);
    var saveBtn = K.$("#c08-save", root);

    function scene() { return gratitudeScenes[activeScene]; }

    function updateGratitude() {
      var s = scene();
      var obs = obsInput.value.trim();
      var rec = recipientInput.value.trim() || "你";
      cardTo.textContent = rec;
      cardObs.textContent = obs || "（TA 具体做了什么）";
      cardObs.classList.toggle("is-empty", !obs);
      cardFeel.textContent = pickedFeelings.length ? pickedFeelings.join("、") : "……";
      cardFeel.classList.toggle("is-empty", !pickedFeelings.length);
      cardNeed.textContent = pickedNeeds.length ? pickedNeeds.join("、") : "……";
      cardNeed.classList.toggle("is-empty", !pickedNeeds.length);
      cardSign.textContent = s.signoff;
      var stage = (obs ? 1 : 0) + (pickedFeelings.length ? 1 : 0) + (pickedNeeds.length ? 1 : 0);
      cardEl.classList.toggle("is-developed", stage === 3);
      meterFill.style.width = (stage / 3 * 100) + "%";
      meterEl.setAttribute("aria-valuenow", String(stage));
      meterText.textContent = stage + " / 3";
      countNum.textContent = String(stage);
      K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
        var on = pickedFeelings.indexOf(btn.getAttribute("data-feel")) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      K.$all(needsEl, ".word-chip").forEach(function (btn) {
        var on = pickedNeeds.indexOf(btn.getAttribute("data-need")) !== -1;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      saveBtn.disabled = !(obs && pickedFeelings.length && pickedNeeds.length);
      K.setSavedLabel(api, "lab8-gratitude", saveBtn, "把感激卡存入练习册");
    }

    function renderGratitudeScene() {
      var s = scene();
      pickedFeelings = [];
      pickedNeeds = [];
      tabsEl.innerHTML = gratitudeScenes.map(function (sc, i) {
        return '<button class="scene-tab' + (i === activeScene ? " is-active" : "") + '" type="button" aria-pressed="' + (i === activeScene) + '" data-scene="' + i + '">' + esc(sc.label) + '</button>';
      }).join("");
      K.$all(tabsEl, ".scene-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeScene = Number(btn.getAttribute("data-scene"));
          renderGratitudeScene();
        });
      });
      recipientInput.value = s.recipient;
      obsInput.value = s.obs;
      feelingsEl.innerHTML = s.feelings.map(function (f) {
        return '<button class="word-chip" type="button" data-feel="' + esc(f) + '" aria-pressed="false">' + esc(f) + '</button>';
      }).join("");
      needsEl.innerHTML = s.needs.map(function (n) {
        return '<button class="word-chip" type="button" data-need="' + esc(n) + '" aria-pressed="false">' + esc(n) + '</button>';
      }).join("");
      K.$all(feelingsEl, ".word-chip").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var f = btn.getAttribute("data-feel");
          var idx = pickedFeelings.indexOf(f);
          if (idx !== -1) {
            pickedFeelings.splice(idx, 1);
          } else {
            if (pickedFeelings.length >= 2) {
              api.toast("感受选 1–2 个最打动你的就好");
              return;
            }
            pickedFeelings.push(f);
          }
          updateGratitude();
        });
      });
      K.$all(needsEl, ".word-chip").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var n = btn.getAttribute("data-need");
          var idx = pickedNeeds.indexOf(n);
          if (idx !== -1) {
            pickedNeeds.splice(idx, 1);
          } else {
            if (pickedNeeds.length >= 2) {
              api.toast("需要选 1–2 个最贴近的就好");
              return;
            }
            pickedNeeds.push(n);
          }
          updateGratitude();
        });
      });
      updateGratitude();
    }

    recipientInput.addEventListener("input", updateGratitude);
    obsInput.addEventListener("input", updateGratitude);
    K.$("#c08-reset", root).addEventListener("click", function () {
      renderGratitudeScene();
      api.toast("已恢复到场景预设");
    });
    saveBtn.addEventListener("click", function () {
      var obs = obsInput.value.trim();
      if (!(obs && pickedFeelings.length && pickedNeeds.length)) return;
      var rec = recipientInput.value.trim() || "你";
      var s = scene();
      var text = "写给 " + rec + "：\n" + obs + "\n我感到" + pickedFeelings.join("、") + "，因为我需要" + pickedNeeds.join("、") + "。" + s.signoff;
      K.saveToNotebook(api, {
        id: "lab8-gratitude",
        tag: "感激",
        title: "写给" + rec + "的感激卡",
        text: text,
        source: "第 08 站 · 显影"
      }, saveBtn, "已存入练习册");
    });

    /* ---- 三句话辨一辨 ---- */
    var checkBtns = K.$all(root, ".gratitude-check");
    var checkFb = K.$("#c08-check-fb", root);
    var checkChosen = null;
    function renderCheck() {
      checkBtns.forEach(function (btn, i) {
        var on = checkChosen === i;
        btn.classList.toggle("is-picked", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.classList.remove("is-correct", "is-wrong");
        if (checkChosen !== null) {
          if (gratitudeChecks[i].kind === "gratitude") btn.classList.add("is-correct");
          if (on && gratitudeChecks[i].kind !== "gratitude") btn.classList.add("is-wrong");
        }
      });
      if (checkChosen === null) {
        checkFb.hidden = true;
        checkFb.innerHTML = "";
        return;
      }
      var chosen = gratitudeChecks[checkChosen];
      var right = chosen.kind === "gratitude";
      checkFb.hidden = false;
      checkFb.className = "gratitude-fb " + (right ? "fb-correct" : "fb-wrong");
      checkFb.innerHTML =
        '<div class="noise-fb-head"><span class="verdict ' + (right ? "good" : "bad") + '">' + (right ? "对上了" : "这更像「" + esc(chosen.label) + "」") + '</span><b>参考：感激</b></div>' +
        '<p><b>' + (right ? '为什么这句话更靠近：' : '为什么很多人会这样写：') + '</b>' + esc(chosen.fb) + '</p>' +
        (right ? '<p class="echo-extra">回看三格：具体行为、我的感受、我的需要，缺了哪一格？</p>' : '<p class="echo-extra">更靠近的替代：' + esc(gratitudeChecks[1].text) + '</p>');
    }
    checkBtns.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        checkChosen = i;
        renderCheck();
      });
    });

    renderGratitudeScene();
    renderCheck();
  };
})();
