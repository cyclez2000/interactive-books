/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 对话剧场
   ========================================================================== */
(function () {
  "use strict";

  var SCENES = window.NVC_THEATER || [];
  var IC = window.NVC_ICONS;
  var sessions = {};

  var QUALITY = {
    near: { label: "靠近了一步", conn: 2, def: 0, cls: "near" },
    partly: { label: "有点卡住", conn: 1, def: 1, cls: "partly" },
    far: { label: "把对话推远了一点", conn: 0, def: 2, cls: "far" }
  };

  var SUBTEXT = {
    near: [
      "我好像被听见了，可以不用马上防御。",
      "原来你在乎的是这个。空气松了一点。",
      "你没有逼我认错，我愿意再听一点。",
      "这让我愿意往前迈一小步。"
    ],
    partly: [
      "我有点不知道怎么接，也怕说错。",
      "你好像没把真实想法说出来，我也不敢靠近。",
      "这让我犹豫：我们是在商量，还是在绕圈？",
      "我接收到一点关心，也接收到一点刺。"
    ],
    far: [
      "我被攻击了，得先保护自己。",
      "你赢了这一句，但我不想再敞开。",
      "我只听见了判决，没听见你需要什么。",
      "这场对话让我更想离开。"
    ]
  };

  var COACH = {
    near: [
      "别急着点下一回合。先看：这句里哪一层（观察、感受、需要、请求）最让对方松下来？下一回合试着只保留它。",
      "对方松口后先别加码。你猜 TA 此刻最需要你先听见哪一层？",
      "把这句话里的请求读出来：它具体到对方能说「行」或「不行」吗？",
      "修复不是认输。回看这一回合：你接住了对方的哪一步，又守住了自己的什么？"
    ],
    partly: [
      "很多人会选这句，因为它能先保住场面。问问自己：对方听完，会更想靠近，还是更想解释？",
      "这句不算错，却把真正的需要藏在了话外。换一个说法，你愿意先露出哪一句？",
      "你是在提需求，还是在等对方猜？把「你以后……」改成一件今天能做的小事试试。",
      "对方示好时，很多人会忍不住再刺一句。回看：你更想要赢这一句，还是下一次还愿意谈？"
    ],
    far: [
      "被刺到的那一刻，先保护自己最省力。看看这句里哪几个字最像判决？删掉它，会变成什么？",
      "对方也只剩防御了。如果重来，你会先接住他的哪一句，再提你的委屈？",
      "威胁能换来短期服从。问自己：你想要的是这会儿听我的，还是下一次他还愿意说真话？",
      "这一句把门推远了。若把「算了 / 指望不上」换成具体请求，你会怎么说？"
    ]
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function icon(name, size) {
    return IC.svg(name, size || 18);
  }

  function replyLine(choice, scene) {
    var text = (choice && choice.reply) || "";
    if (text.indexOf(scene.person) === 0) {
      text = text.slice(scene.person.length).replace(/^[：:，,\s]+/, "");
    }
    return text;
  }

  function findScene(id) {
    return SCENES.filter(function (s) { return s.id === id; })[0] || null;
  }

  function createSession(sceneId) {
    var scene = findScene(sceneId);
    var orders = [];
    if (scene) {
      scene.rounds.forEach(function (_, ri) {
        orders.push(shuffleChoices([0, 1, 2], (SCENES.indexOf(scene) + 1) * 97 + ri * 31 + 7));
      });
    }
    return { sceneId: sceneId, roundIndex: 0, phase: "prompt", picks: [], conn: 0, def: 0, finished: false, orders: orders };
  }

  function shuffleChoices(arr, seed) {
    var out = arr.slice();
    var s = seed || 7;
    for (var i = out.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      var j = Math.floor((s / 233280) * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function choiceByQuality(round, quality) {
    for (var i = 0; i < round.choices.length; i++) {
      if (round.choices[i].quality === quality) return round.choices[i];
    }
    return round.choices[0];
  }

  function ensureSession(sceneId) {
    if (!sessions[sceneId]) sessions[sceneId] = createSession(sceneId);
    return sessions[sceneId];
  }

  function recordFor(api, sceneId) {
    var rec = (api.state.scenes || {})[sceneId];
    return rec || null;
  }

  function saveRecord(api, sceneId, conn, def, picks) {
    if (!api.state.scenes) api.state.scenes = {};
    var old = api.state.scenes[sceneId] || { attempts: 0, bestConn: 0, bestDef: 0 };
    var attempts = (old.attempts || 0) + 1;
    var bestConn = old.bestConn || 0;
    var bestDef = old.bestDef || 0;
    if (conn > bestConn || (conn === bestConn && def < bestDef)) {
      bestConn = conn;
      bestDef = def;
    }
    api.state.scenes[sceneId] = {
      attempts: attempts,
      bestConn: bestConn,
      bestDef: bestDef,
      lastConn: conn,
      lastDef: def,
      lastAt: new Date().toISOString()
    };
    api.save();
  }

  /* ----------------------------------------------------------------------
     Lobby
     ---------------------------------------------------------------------- */
  function renderLobby(root, api) {
    var cards = SCENES.map(function (s, i) {
      var rec = recordFor(api, s.id);
      var recordHtml = rec
        ? '<span class="scene-record">已彩排 ' + rec.attempts + ' 次 · 最佳连接 ' + rec.bestConn + ' / 8</span>'
        : '<span class="scene-record is-new">尚未彩排</span>';
      return (
        '<a class="scene-card" href="#theater/' + s.id + '" data-open-scene="' + s.id + '">' +
          '<div class="scene-card-top">' +
            '<span class="scene-no">SCENE ' + s.no + '</span>' +
            '<span class="scene-context">' + esc(s.context) + '</span>' +
          '</div>' +
          '<div class="scene-card-body">' +
            '<h2 class="scene-title">' + esc(s.title) + '</h2>' +
            '<p class="scene-en">' + esc(s.en) + '</p>' +
            '<p class="scene-lead">' + esc(s.lead) + '</p>' +
          '</div>' +
          '<div class="scene-card-foot">' +
            '<div class="scene-meta"><span>' + icon("note", 14) + ' ' + s.rounds.length + ' 回合</span><span>' + icon("compass", 14) + ' 约 6 分钟</span></div>' +
            recordHtml +
            '<span class="scene-enter">入场 ' + icon("arrow-up-right", 16) + '</span>' +
          '</div>' +
        '</a>'
      );
    }).join("");

    root.innerHTML =
      '<div class="theater-shell">' +
        '<section class="theater-hero">' +
          '<div class="container">' +
            '<div class="theater-hero-grid">' +
              '<div class="theater-hero-copy">' +
                '<p class="eyebrow light"><span class="eyebrow-dash"></span>THE REHEARSAL ROOM · 对话剧场</p>' +
                '<h1 class="theater-h1">道理听懂以后，<br><em>最难的是下一句。</em></h1>' +
                '<p class="theater-lede">这里没有标准答案。三场对话，每场四个瞬间；先猜你的第一句会带来松口还是防备，再替主角开口。对方会回应，空气会变冷或松动。彩排不是考试——它只是让你在真正开口之前，先多看见一条路。</p>' +
                '<div class="theater-hero-meta">' +
                  '<span><b>3</b> 场对话</span><span><b>4</b> 个回合 / 场</span><span><b>约 6</b> 分钟 / 场</span>' +
                '</div>' +
              '</div>' +
              '<div class="theater-hero-mark" aria-hidden="true">' +
                '<div class="stage-ring"><span class="stage-mic">' + icon("ear", 34) + '</span><span class="stage-ring-text">LISTEN · RESPOND · REPAIR</span></div>' +
                '<div class="stage-lines"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="theater-lobby">' +
          '<div class="container">' +
            '<div class="lobby-head">' +
              '<div><p class="eyebrow"><span class="eyebrow-dash"></span>CHOOSE A SCENE</p><h2>今晚，你想预演哪一场？</h2></div>' +
              '<p class="lobby-note">没有哪一句是「标准话术」。选一个最像你此刻处境的场景，看看你的第一反应会把对话带向哪里。</p>' +
            '</div>' +
            '<div class="scene-grid">' + cards + '</div>' +
            '<div class="theater-how">' +
              '<div class="how-item"><span class="how-no">01</span><div><h3>你只管接下一句</h3><p>每回合给三个选项。先猜哪句会让空气松动或变冷，再选你真会脱口而出的；别挑「最像好学生」的。</p></div></div>' +
              '<div class="how-item"><span class="how-no">02</span><div><h3>对方不是 NPC</h3><p>反馈只是常见的可能，不是预测。真实的 TA 可能不按剧本来——这很正常。</p></div></div>' +
              '<div class="how-item"><span class="how-no">03</span><div><h3>没有及格线</h3><p>「连接」不是分数。它只帮你看清，哪句话把门留了一条缝，哪句话把门关上了。</p></div></div>' +
            '</div>' +
            '<p class="theater-safety">' + icon("ear", 16) + ' 如果一段真实对话里存在威胁、羞辱、控制或暴力，请先保护自己的安全。你可以暂停、离开、求助；沟通技巧不是让你留在危险里的理由。</p>' +
          '</div>' +
        '</section>' +
      '</div>';

    Array.prototype.forEach.call(root.querySelectorAll("[data-open-scene]"), function (a) {
      a.addEventListener("click", function () {
        var id = a.getAttribute("data-open-scene");
        sessions[id] = createSession(id);
      });
    });
  }

  /* ----------------------------------------------------------------------
     Stage
     ---------------------------------------------------------------------- */
  function meterHtml(session, scene) {
    var conn = session.conn;
    var def = session.def;
    var max = scene.rounds.length * 2;
    var steps = "";
    for (var i = 0; i < scene.rounds.length; i++) {
      var cls = "";
      if (i < session.picks.length) cls = QUALITY[session.picks[i]].cls;
      else if (i === session.roundIndex) cls = "current";
      steps += '<span class="round-dot ' + cls + '"></span>';
    }
    return (
      '<aside class="stage-meters" aria-label="本场状态">' +
        '<p class="meters-kicker">场温 · LIVE</p>' +
        '<div class="meter-block">' +
          '<div class="meter-head"><span>' + icon("ear", 15) + ' 连接</span><b>' + conn + '<small> / ' + max + '</small></b></div>' +
          '<div class="meter-bar conn" role="progressbar" aria-label="连接" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + conn + '"><i style="width:' + Math.round(conn / max * 100) + '%"></i></div>' +
        '</div>' +
        '<div class="meter-block">' +
          '<div class="meter-head"><span>' + icon("noise", 15) + ' 防御噪音</span><b>' + def + '<small> / ' + max + '</small></b></div>' +
          '<div class="meter-bar def" role="progressbar" aria-label="防御噪音" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + def + '"><i style="width:' + Math.round(def / max * 100) + '%"></i></div>' +
        '</div>' +
        '<div class="round-dots" aria-hidden="true">' + steps + '</div>' +
        '<p class="meters-note">不是分数，是这一场空气的温度。每一句都在改变它。</p>' +
      '</aside>'
    );
  }

  function roundPromptHtml(session, scene, round) {
    var order = session.orders[session.roundIndex] || [0, 1, 2];
    return (
      '<div class="stage-prompt">' +
        '<p class="stage-narration">' + esc(round.narration) + '</p>' +
        '<div class="stage-line">' +
          '<span class="stage-avatar" aria-hidden="true">' + esc(scene.person.charAt(0)) + '</span>' +
          '<div class="stage-line-body">' +
            '<p class="stage-speaker"><b>' + esc(scene.person) + '</b><span>' + esc(scene.personLabel) + '</span><span class="stage-time">' + esc(round.time) + '</span></p>' +
            '<blockquote class="stage-quote">' + esc(round.them) + '</blockquote>' +
          '</div>' +
        '</div>' +
        '<div class="stage-choices-wrap">' +
          '<p class="stage-prompt-label">' + icon("note", 16) + ' 轮到你接话。先猜：这句说出口，TA 会先松一点，还是更防备？再选你真会说的。</p>' +
          '<div class="stage-choices" role="group" aria-label="选择你的回应">' +
            order.map(function (ci, displayIndex) {
              var c = round.choices[ci];
              return '<button class="stage-choice" type="button" data-choice="' + ci + '"><span class="choice-k">' + String.fromCharCode(65 + displayIndex) + '</span><span class="choice-text">' + esc(c.text) + '</span><span class="choice-go" aria-hidden="true">' + icon("arrow-right", 16) + '</span></button>';
            }).join("") +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function feedbackHtml(session, scene, round, roundIndex) {
    var pickedQuality = session.picks[roundIndex];
    var chosen = choiceByQuality(round, pickedQuality);
    var quality = QUALITY[chosen.quality];
    var subtext = SUBTEXT[chosen.quality][roundIndex % SUBTEXT[chosen.quality].length];
    var nearChoice = choiceByQuality(round, "near");
    var move = nearChoice && nearChoice.move;
    var coach = COACH[chosen.quality][roundIndex % COACH[chosen.quality].length];
    var isLast = roundIndex === scene.rounds.length - 1;
    return (
      '<div class="stage-reply">' +
        '<div class="stage-narration stage-narration-after">' + esc(round.narration) + '</div>' +
        '<div class="chosen-line-wrap">' +
          '<p class="chosen-who">你</p>' +
          '<blockquote class="chosen-quote">' + esc(chosen.text) + '</blockquote>' +
        '</div>' +
        '<div class="stage-other-reply">' +
          '<span class="stage-avatar small" aria-hidden="true">' + esc(scene.person.charAt(0)) + '</span>' +
          '<div><p class="stage-speaker"><b>' + esc(scene.person) + '</b><span>' + esc(round.time) + '</span></p><blockquote class="stage-reply-quote">' + esc(replyLine(chosen, scene)) + '</blockquote></div>' +
        '</div>' +
        '<div class="stage-feedback quality-' + quality.cls + '" tabindex="-1" aria-live="polite">' +
          '<div class="feedback-head"><span class="feedback-verdict">' + icon(chosen.quality === "near" ? "ear" : chosen.quality === "partly" ? "noise" : "spark", 16) + ' ' + quality.label + '</span></div>' +
          '<p class="feedback-note"><b>' + (chosen.quality === "near" ? "这句话为什么更靠近：" : "为什么很多人会这样回：") + '</b>' + esc(chosen.note) + '</p>' +
          (chosen.quality !== "near" && move ? '<p class="feedback-alt"><b>更靠近的替代：</b>' + esc(move) + '</p>' : '') +
          '<p class="feedback-coach"><b>教练追问｜</b>' + esc(coach) + '</p>' +
          '<div class="subtext"><span class="subtext-label">字幕 · TA 可能在心里说</span><p>“' + esc(subtext) + '”</p></div>' +
        '</div>' +
        '<div class="stage-next-row">' +
          '<span class="stage-next-hint">' + (isLast ? "这一场马上到结尾。看看你把对话带到了哪里。" : "这不是考试，只是看看下一句会落在哪里。") + '</span>' +
          '<button class="btn amber" type="button" id="stage-next">' + (isLast ? "看这一场的结果 →" : "下一回合 →") + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function resultInsight(conn) {
    if (conn >= 7) {
      return {
        title: "这一场，你把对话接住了。",
        body: "你没有靠忍，也没有靠赢。你让一句难听的话有了落点，让两个人都还能留在场上。",
        tag: "接住了"
      };
    }
    if (conn >= 5) {
      return {
        title: "你几次把门留了一条缝。",
        body: "不是每一句都恰到好处，但有好几次，你没有让防御替你说话。真实对话已经够用了。",
        tag: "留了门"
      };
    }
    if (conn >= 3) {
      return {
        title: "你一边保护自己，一边试着靠近。",
        body: "有些话推远了，有些话又拉回来。能看见这个来回，就是下一次的余地。",
        tag: "在试着靠近"
      };
    }
    return {
      title: "这一场，你先保护了自己。",
      body: "这很可以理解。对峙里，防御往往比连接来得快。先别骂自己——回看哪一句，是你最想换一种说法的？",
      tag: "先自保"
    };
  }

  function renderResult(root, api, scene, session) {
    var rec = recordFor(api, scene.id);
    var insight = resultInsight(session.conn);
    var nearCount = session.picks.filter(function (q) { return q === "near"; }).length;
    var partlyCount = session.picks.filter(function (q) { return q === "partly"; }).length;
    var farCount = session.picks.filter(function (q) { return q === "far"; }).length;
    var max = scene.rounds.length * 2;

    var replay = scene.rounds.map(function (round, i) {
      var q = session.picks[i];
      var c = choiceByQuality(round, q);
      return (
        '<li class="replay-item quality-' + QUALITY[q].cls + '">' +
          '<div class="replay-meta"><span class="replay-round">回合 ' + (i + 1) + ' · ' + esc(round.time) + '</span><span class="replay-tag">' + QUALITY[q].label + '</span></div>' +
          '<p class="replay-yours">“' + esc(c.text) + '”</p>' +
          '<p class="replay-theirs">' + esc(scene.person) + '：“' + esc(replyLine(c, scene)) + '”</p>' +
        '</li>'
      );
    }).join("");

    var allNear = nearCount === scene.rounds.length;
    var better = scene.rounds.map(function (round, i) {
      var nearIdx = -1;
      for (var j = 0; j < round.choices.length; j++) if (round.choices[j].quality === "near") nearIdx = j;
      if (nearIdx === -1 || session.picks[i] === "near") return "";
      return '<li><span class="better-label">回合 ' + (i + 1) + ' · ' + esc(round.time) + '</span><p>' + esc(round.choices[nearIdx].text) + '</p></li>';
    }).join("");

    root.innerHTML =
      '<div class="theater-shell theater-result-shell">' +
        '<div class="container">' +
          '<div class="result-topbar">' +
            '<a class="stage-back light" href="#theater">' + icon("arrow-left", 16) + ' 回剧场换一场</a>' +
            '<span class="result-topbar-label">SCENE ' + scene.no + ' · ' + esc(scene.title) + ' · 完场</span>' +
          '</div>' +
          '<div class="result-card">' +
            '<div class="result-head">' +
              '<div class="result-head-copy">' +
                '<p class="eyebrow amber"><span class="eyebrow-dash"></span>AFTER THE SCENE · 散场之后</p>' +
                '<h1 class="result-title">' + insight.title + '</h1>' +
                '<p class="result-body">' + insight.body + '</p>' +
              '</div>' +
              '<div class="result-stamp" aria-hidden="true"><span>' + insight.tag + '</span><small>' + scene.no + ' / 03</small></div>' +
            '</div>' +
            '<div class="result-scores">' +
              '<div class="score-item"><span class="score-label">连接</span><b>' + session.conn + '<small> / ' + max + '</small></b><div class="score-bar"><i style="width:' + Math.round(session.conn / max * 100) + '%"></i></div></div>' +
              '<div class="score-item def"><span class="score-label">防御噪音</span><b>' + session.def + '<small> / ' + max + '</small></b><div class="score-bar"><i style="width:' + Math.round(session.def / max * 100) + '%"></i></div></div>' +
              '<div class="score-item plain"><span class="score-label">四句话里</span><b>' + nearCount + '<small> 次更靠近</small></b><span class="score-mini">' + partlyCount + ' 次有点卡 · ' + farCount + ' 次推远</span></div>' +
            '</div>' +
            '<div class="result-grid">' +
              '<div class="result-replay">' +
                '<h2>你刚才的四句话</h2>' +
                '<ol class="replay-list">' + replay + '</ol>' +
              '</div>' +
              '<aside class="result-side">' +
                '<div class="result-insight">' +
                  '<p class="side-label">这一场的关键</p>' +
                  '<p class="result-ending">' + esc(scene.ending) + '</p>' +
                  '<p>' + esc(scene.closing) + '</p>' +
                '</div>' +
                (allNear
                  ? '<div class="result-near-all"><p class="side-label">四句都接住了</p><p>下次可以试试说得再短一点，或者在对方说「不」时再多问一句。真实的人不是一道题，不需要每一句都完美。</p></div>'
                  : '<details class="result-better" open><summary>看这一场更靠近的回应</summary><ul>' + better + '</ul></details>') +
                '<div class="result-safety">' + icon("ear", 16) + ' <p>' + esc(scene.safety) + '</p></div>' +
              '</aside>' +
            '</div>' +
            '<div class="result-actions">' +
              '<button class="btn amber" type="button" id="result-save">' + icon("book", 16) + ' 把这一场记进练习册</button>' +
              '<button class="btn outline-light" type="button" id="result-replay">' + icon("refresh", 16) + ' 再演一次</button>' +
              '<a class="btn outline-light" href="#theater">换一场 →</a>' +
            '</div>' +
          '</div>' +
          '<p class="result-footnote">每场的最佳记录会留在你的练习册；但现实里没有「最佳」这回事。对方没有义务配合你的 NVC，你只需要多一个选择。</p>' +
        '</div>' +
      '</div>';

    var saveBtn = root.querySelector("#result-save");
    var cardId = "scene-" + scene.id;
    if ((api.state.cards || []).some(function (c) { return c.id === cardId; })) {
      saveBtn.innerHTML = icon("check", 16) + " <span>更新练习册里的这一场</span>";
    }
    saveBtn.addEventListener("click", function () {
      var lines = scene.rounds.map(function (round, i) {
        return (i + 1) + ". " + choiceByQuality(round, session.picks[i]).text;
      }).join("\n");
      api.addCard({
        id: cardId,
        tag: "剧场",
        title: "对话彩排 · " + scene.title,
        text: "场景：" + scene.context + " · " + scene.setting + "\n连接 " + session.conn + " / " + max + " · 防御噪音 " + session.def + " / " + max + "\n\n我的四句话：\n" + lines + "\n\n" + scene.ending + "\n" + scene.closing,
        source: "对话剧场 · " + scene.title
      });
      saveBtn.innerHTML = icon("check", 16) + " <span>已记进练习册</span>";
      saveBtn.classList.add("is-saved");
      api.toast("这一场已记进「我的练习册」");
    });

    root.querySelector("#result-replay").addEventListener("click", function () {
      sessions[scene.id] = createSession(scene.id);
      renderStage(root, api, scene.id);
      scrollTop();
    });
  }

  function saveResultIfNeeded(api, scene, session) {
    if (session.finished) return;
    session.finished = true;
    saveRecord(api, scene.id, session.conn, session.def, session.picks);
  }

  function renderStage(root, api, sceneId) {
    var scene = findScene(sceneId);
    if (!scene) { renderLobby(root, api); return; }
    var session = ensureSession(sceneId);
    var roundIndex = session.roundIndex;

    if (session.phase === "result") {
      saveResultIfNeeded(api, scene, session);
      renderResult(root, api, scene, session);
      return;
    }

    var round = scene.rounds[roundIndex];
    var isReply = session.phase === "reply";
    var bodyHtml = isReply
      ? feedbackHtml(session, scene, round, roundIndex)
      : roundPromptHtml(session, scene, round);

    root.innerHTML =
      '<div class="theater-shell theater-stage-shell">' +
        '<div class="container">' +
          '<div class="stage-topbar">' +
            '<a class="stage-back light" href="#theater">' + icon("arrow-left", 16) + ' 退出剧场</a>' +
            '<div class="stage-topbar-mid"><span class="stage-topbar-context">' + esc(scene.context) + '</span><span class="stage-topbar-dot">·</span><span>' + esc(scene.setting) + '</span></div>' +
            '<span class="stage-topbar-count">' + String(roundIndex + 1).padStart(2, "0") + ' / ' + String(scene.rounds.length).padStart(2, "0") + '</span>' +
          '</div>' +
          '<div class="stage-layout">' +
            '<section class="stage-panel" aria-labelledby="stage-title">' +
              '<header class="stage-head">' +
                '<div>' +
                  '<p class="eyebrow amber"><span class="eyebrow-dash"></span>SCENE ' + scene.no + ' · ' + esc(scene.en) + '</p>' +
                  '<h1 class="stage-title" id="stage-title">' + esc(scene.title) + '<span>' + esc(scene.lead) + '</span></h1>' +
                '</div>' +
                '<span class="stage-people">' + icon("note", 15) + ' 你 × ' + esc(scene.person) + '</span>' +
              '</header>' +
              bodyHtml +
            '</section>' +
            meterHtml(session, scene) +
          '</div>' +
        '</div>' +
      '</div>';

    if (!isReply) {
      Array.prototype.forEach.call(root.querySelectorAll(".stage-choice"), function (btn) {
        btn.addEventListener("click", function () {
          if (session.phase !== "prompt") return;
          var idx = Number(btn.getAttribute("data-choice"));
          var chosen = round.choices[idx];
          var q = QUALITY[chosen.quality];
          session.picks[roundIndex] = chosen.quality;
          session.conn += q.conn;
          session.def += q.def;
          session.phase = "reply";
          renderStage(root, api, sceneId);
          var fb = root.querySelector(".stage-feedback");
          if (fb) {
            try { fb.focus({ preventScroll: false }); } catch (_) {}
          }
        });
      });
      var title = root.querySelector("#stage-title");
      if (title && roundIndex > 0) {
        try { title.setAttribute("tabindex", "-1"); title.focus({ preventScroll: true }); } catch (_) {}
      }
    } else {
      var nextBtn = root.querySelector("#stage-next");
      if (nextBtn) {
        nextBtn.addEventListener("click", function () {
          if (roundIndex >= scene.rounds.length - 1) {
            session.phase = "result";
            renderStage(root, api, sceneId);
            scrollTop();
          } else {
            session.roundIndex = roundIndex + 1;
            session.phase = "prompt";
            renderStage(root, api, sceneId);
            scrollTop();
          }
        });
        try { nextBtn.focus({ preventScroll: true }); } catch (_) {}
      }
    }
  }

  function scrollTop() {
    try {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } catch (_) {}
  }

  window.NVC_THEATER_UI = {
    render: function (root, sceneId, api) {
      if (!sceneId) {
        renderLobby(root, api);
      } else {
        renderStage(root, api, sceneId);
      }
    }
  };
})();
