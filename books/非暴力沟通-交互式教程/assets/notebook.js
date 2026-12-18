/* ==========================================================================
   《非暴力沟通》· 四耳调频室 — 我的练习册
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.NVC_DATA;
  var THEATER = window.NVC_THEATER || [];
  var ICONS = window.NVC_ICONS;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, size) { return ICONS.svg(name, size || 18); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function fmtTime(iso, withTime) {
    if (!iso) return "";
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      var date = (d.getMonth() + 1) + "月" + d.getDate() + "日";
      if (!withTime) return date;
      var hh = String(d.getHours()).padStart(2, "0");
      var mm = String(d.getMinutes()).padStart(2, "0");
      return date + " " + hh + ":" + mm;
    } catch (_) { return ""; }
  }

  function doneIds(api) {
    return DATA.labs.filter(function (l) { return api.state.labs[String(l.id)] && api.state.labs[String(l.id)].done; }).map(function (l) { return l.id; });
  }

  function sceneRecords(api) {
    return THEATER.map(function (s) {
      return { scene: s, rec: (api.state.scenes || {})[s.id] || null };
    }).filter(function (r) { return r.rec; });
  }

  function planDone(api) {
    return DATA.plan.filter(function (p) { return api.state.plan && api.state.plan[p.id]; }).length;
  }

  function tagTone(tag) {
    var map = {
      "观察": "observe", "感受": "feel", "需要": "need", "请求": "request",
      "选择": "choice", "回声": "echo", "拆弹": "anger", "感激": "gratitude", "剧场": "theater"
    };
    return map[tag] || "observe";
  }

  function markdown(api) {
    var lines = [];
    var done = doneIds(api);
    var doneLabels = done.map(function (id) {
      var lab = DATA.labs.filter(function (l) { return l.id === id; })[0];
      return lab ? lab.no + " " + lab.title : String(id);
    });
    var now = new Date();
    var stamp = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0") + " " +
      String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    lines.push("# 我的 NVC 练习册");
    lines.push("");
    lines.push("> 导出时间：" + stamp + "  ");
    lines.push("> 《非暴力沟通》· 四耳调频室 · 个人练习记录");
    lines.push("");
    lines.push("## 进度");
    lines.push("");
    lines.push("- 练习站：**" + done.length + " / " + DATA.labs.length + "**" + (doneLabels.length ? "（已完成：" + doneLabels.join("、") + "）" : ""));
    lines.push("- 对话彩排：" + sceneRecords(api).length + " / " + THEATER.length + " 场");
    lines.push("- 七日微练习：" + planDone(api) + " / " + DATA.plan.length);
    lines.push("- 保存的卡片：" + (api.state.cards || []).length + " 张");
    lines.push("");
    lines.push("## 一、我的翻译卡");
    lines.push("");
    if (!api.state.cards || !api.state.cards.length) {
      lines.push("（还没有保存的卡片。）");
    } else {
      api.state.cards.forEach(function (c) {
        lines.push("### [" + c.tag + "] " + c.title);
        lines.push("");
        lines.push("_保存于 " + fmtTime(c.createdAt, true) + (c.source ? " · " + c.source : "") + "_");
        lines.push("");
        lines.push(c.text);
        lines.push("");
      });
    }
    lines.push("## 二、对话剧场记录");
    lines.push("");
    var recs = sceneRecords(api);
    if (!recs.length) {
      lines.push("（还没有完成一场对话彩排。）");
    } else {
      recs.forEach(function (r) {
        var d = r.rec;
        lines.push("- **" + r.scene.title + "**（" + r.scene.context + "）：已彩排 " + d.attempts + " 次，最佳连接 " + d.bestConn + " / 8，防御噪音 " + d.bestDef + " / 8。");
      });
    }
    lines.push("");
    lines.push("## 三、七日微练习");
    lines.push("");
    DATA.plan.forEach(function (p) {
      var ok = api.state.plan && api.state.plan[p.id];
      lines.push("- [" + (ok ? "x" : " ") + "] **D" + p.day + " " + p.title + "**：" + p.text + "（提示：" + p.hint + "）");
    });
    lines.push("");
    lines.push("## 四、留给下一次对话");
    lines.push("");
    var note = (api.state.note || "").trim();
    lines.push(note || "（还没有写。）");
    lines.push("");
    lines.push("---");
    lines.push("");
    lines.push("这是一份个人练习记录，不是诊断或治疗记录。《非暴力沟通》为马歇尔·卢森堡的作品，本教程为非官方学习材料。");
    lines.push("");
    return { text: lines.join("\n"), stamp: stamp, fileDate: stamp.slice(0, 10) };
  }

  function render(root, api) {
    var state = api.state;
    var done = doneIds(api);
    var doneN = done.length;
    var cards = state.cards || [];
    var recs = sceneRecords(api);
    var planN = planDone(api);
    var resumeId = (function () {
      for (var i = 1; i <= DATA.labs.length; i++) if (!(state.labs[String(i)] && state.labs[String(i)].done)) return i;
      return 0;
    })();
    var resumeLab = resumeId ? DATA.labs.filter(function (l) { return l.id === resumeId; })[0] : null;
    var circumference = 301.59;
    var dashoffset = circumference * (1 - doneN / DATA.labs.length);

    var cardHtml = cards.length ? cards.map(function (c) {
      return (
        '<article class="note-card" data-card-id="' + esc(c.id) + '">' +
          '<div class="note-card-top"><span class="note-tag tag-' + tagTone(c.tag) + '"><i aria-hidden="true"></i>' + esc(c.tag) + '</span><span class="note-date">' + esc(fmtTime(c.createdAt, true)) + '</span></div>' +
          '<h3>' + esc(c.title) + '</h3>' +
          '<p class="note-card-text">' + esc(c.text) + '</p>' +
          '<div class="note-card-foot"><span class="note-source">' + esc(c.source || "练习站") + '</span><button class="note-remove" type="button" data-remove-card="' + esc(c.id) + '" aria-label="移除卡片：' + esc(c.title) + '">' + icon("trash", 14) + ' 移除</button></div>' +
        '</article>'
      );
    }).join("") : (
      '<div class="cards-empty">' +
        '<div class="empty-mark" aria-hidden="true">' + icon("book", 44) + '</div>' +
        '<h3>这里还空着。</h3>' +
        '<p>在练习站里写下或拼出一句话，点「存入练习册」，它就会出现在这里。先去第 01 站，把一句评论交回事实；或者直接去写一张感激卡。</p>' +
        '<div class="empty-links"><a class="btn solid small" href="#lab/1">去第 01 站 ' + icon("arrow-right", 15) + '</a><a class="btn ghost small" href="#lab/8">写一张感激卡</a></div>' +
      '</div>'
    );

    var sceneHtml = THEATER.map(function (s) {
      var rec = state.scenes && state.scenes[s.id];
      return (
        '<a class="nb-scene" href="#theater/' + s.id + '">' +
          '<span class="nb-scene-no">' + s.no + '</span>' +
          '<span class="nb-scene-main"><b>' + esc(s.title) + '</b><small>' + esc(s.context) + '</small></span>' +
          '<span class="nb-scene-score">' + (rec ? '<b>' + rec.bestConn + '<small>/8</small></b><span>最佳连接 · ' + rec.attempts + ' 次</span>' : '<span class="is-new">尚未彩排</span>') + '</span>' +
          '<span class="nb-scene-go" aria-hidden="true">' + icon("arrow-up-right", 15) + '</span>' +
        '</a>'
      );
    }).join("");

    var planHtml = DATA.plan.map(function (p) {
      var checked = !!(state.plan && state.plan[p.id]);
      return (
        '<li class="plan-item' + (checked ? " is-done" : "") + '" data-plan-item="' + p.id + '">' +
          '<button class="plan-check" type="button" role="checkbox" aria-checked="' + (checked ? "true" : "false") + '" data-plan="' + p.id + '" aria-label="第 ' + p.day + ' 天：' + esc(p.title) + '">' + icon("check", 14) + '</button>' +
          '<div class="plan-copy"><p class="plan-day">DAY ' + p.day + ' <span>·</span> ' + esc(p.title) + '</p><p class="plan-text">' + esc(p.text) + '</p><p class="plan-hint">' + esc(p.hint) + '</p></div>' +
        '</li>'
      );
    }).join("");

    root.innerHTML =
      '<header class="page-head notebook-head">' +
        '<div class="page-head-main">' +
          '<p class="eyebrow"><span class="eyebrow-dash"></span>MY NOTEBOOK · 我的练习册</p>' +
          '<h1>把练过的，<br><em>留在这里。</em></h1>' +
          '<p class="page-head-lede">' + (doneN === 0
            ? "你的练习册还是空白的。做完一站、存下一张卡，这里就会慢慢长出你自己的句子。"
            : doneN === DATA.labs.length
              ? "八站都走完了。现在，把学到的东西带回一场真实对话——不必完美，只多一次停顿。"
              : "已经走完 " + doneN + " 站。不用赶，也不必攒着一次做完。剩下的，慢慢来。") + '</p>' +
        '</div>' +
        '<div class="notebook-ring-wrap">' +
          '<div class="nb-ring" role="img" aria-label="已完成 ' + doneN + ' / ' + DATA.labs.length + ' 个练习站">' +
            '<svg viewBox="0 0 120 120" aria-hidden="true">' +
              '<circle cx="60" cy="60" r="48" class="nb-ring-track"/>' +
              '<circle cx="60" cy="60" r="48" class="nb-ring-fill" stroke-dasharray="' + circumference + '" stroke-dashoffset="' + dashoffset + '" transform="rotate(-90 60 60)"/>' +
            '</svg>' +
            '<div class="nb-ring-center"><b>' + doneN + '<small>/' + DATA.labs.length + '</small></b><span>练习站</span></div>' +
          '</div>' +
          '<p class="ring-caption">你的<br>四耳进度</p>' +
        '</div>' +
      '</header>' +

      '<section class="nb-stats" aria-label="练习册概览">' +
        '<div class="nb-stat"><span class="nb-stat-label">练习站</span><b>' + doneN + '<small> / ' + DATA.labs.length + '</small></b><span class="nb-stat-note">走完的站</span></div>' +
        '<div class="nb-stat"><span class="nb-stat-label">翻译卡</span><b>' + cards.length + '<small> 张</small></b><span class="nb-stat-note">存下来的句子</span></div>' +
        '<div class="nb-stat"><span class="nb-stat-label">对话彩排</span><b>' + recs.length + '<small> / ' + THEATER.length + '</small></b><span class="nb-stat-note">演过的场</span></div>' +
        '<div class="nb-stat"><span class="nb-stat-label">七日微练习</span><b id="statPlan">' + planN + '<small> / ' + DATA.plan.length + '</small></b><span class="nb-stat-note">打过卡的天</span></div>' +
      '</section>' +

      (resumeLab
        ? '<a class="nb-next" href="#lab/' + resumeLab.id + '"><span class="nb-next-k">NEXT · 下一步</span><span class="nb-next-title">第 ' + resumeLab.no + ' 站 · ' + esc(resumeLab.title) + '<em>' + esc(resumeLab.subtitle) + '</em></span><span class="nb-next-go">' + icon("arrow-right", 20) + '</span></a>'
        : '<a class="nb-next is-complete" href="#theater"><span class="nb-next-k">ALL 8 DONE · 八站已走完</span><span class="nb-next-title">去对话剧场，把耳朵用起来<em>三场真实一点的预演，等你入场</em></span><span class="nb-next-go">' + icon("arrow-right", 20) + '</span></a>') +

      '<div class="nb-layout">' +
        '<div class="nb-main">' +
          '<section class="nb-section" aria-labelledby="cardsTitle">' +
            '<div class="subhead nb-subhead"><div><span class="eyebrow"><span class="eyebrow-dash"></span>SAVED CARDS</span><h2 id="cardsTitle">收进来的卡片 <span class="count-pill">' + cards.length + '</span></h2></div><p class="subhead-lede">每一张都来自你自己的一次选择。</p></div>' +
            '<div class="note-cards">' + cardHtml + '</div>' +
          '</section>' +
          '<section class="nb-section note-section" aria-labelledby="freeNoteTitle">' +
            '<div class="subhead nb-subhead"><div><span class="eyebrow"><span class="eyebrow-dash"></span>A NOTE TO YOURSELF</span><h2 id="freeNoteTitle">留给下一次对话</h2></div><span class="note-status" id="noteStatus">自动保存 · 只在本机</span></div>' +
            '<textarea id="notebookNote" class="notebook-note" rows="4" maxlength="1200" placeholder="① 下次卡住时：&#10;② 我先试的一句：&#10;③ 何时回看：">' + esc(state.note || "") + '</textarea>' +
            '<details class="note-example"><summary>展开看一条合格范例 · 常见病文对照</summary><div class="ne-grid"><div class="ne-good"><b>合格范例</b><p>周三提案被否后，我又想当场解释。下次先问一句：「你现在想听我说明，还是先听结果？」说完停两秒；周五回看有没有做到。</p></div><div class="ne-bad"><b>常见病文</b><p>我要多用非暴力沟通，控制情绪，好好说话，做一个高情商的人。</p><p class="ne-why">病在哪：没有具体场景、那一句话和回看时间；下次卡住时，还是只会提醒自己「好好说话」。</p></div></div></details>' +
            '<p class="note-hint">' + icon("ear", 14) + ' 不用写给谁看。写下一句能被下一次的自己认出来的话就够。</p>' +
          '</section>' +
        '</div>' +

        '<aside class="nb-side">' +
          '<section class="nb-side-section" aria-labelledby="planTitle">' +
            '<div class="side-head"><div><span class="eyebrow"><span class="eyebrow-dash"></span>7-DAY PRACTICE</span><h2 id="planTitle">七天，一天一个小动作</h2></div></div>' +
            '<p class="side-lede">不用连续，也不用补卡。做完一项就勾掉；断了，从下一个今天接着来。</p>' +
            '<ul class="plan-list">' + planHtml + '</ul>' +
            '<div class="plan-progress"><div class="plan-progress-meta"><span id="planDoneText">' + planN + ' / ' + DATA.plan.length + ' 已完成</span><span>慢慢来</span></div><div class="slim-bar"><i id="planBar" style="width:' + Math.round(planN / DATA.plan.length * 100) + '%"></i></div></div>' +
          '</section>' +

          '<section class="nb-side-section" aria-labelledby="scenesTitle">' +
            '<div class="side-head"><div><span class="eyebrow"><span class="eyebrow-dash"></span>REHEARSAL LOG</span><h2 id="scenesTitle">对话彩排记录</h2></div></div>' +
            '<div class="nb-scenes">' + sceneHtml + '</div>' +
          '</section>' +

          '<section class="takeaway-panel" aria-labelledby="takeAwayTitle">' +
            '<div class="takeaway-head"><span class="eyebrow amber"><span class="eyebrow-dash"></span>TAKE IT WITH YOU</span><h2 id="takeAwayTitle">把练习簿带走</h2></div>' +
            '<p class="takeaway-desc">所有内容只保存在这台设备的浏览器里。想备份、打印或带给共练伙伴，可以复制或下载成一份 Markdown 文件。</p>' +
            '<div class="takeaway-actions">' +
              '<button class="btn solid" type="button" id="noteDownload">' + icon("download", 16) + ' 下载 Markdown</button>' +
              '<button class="btn ghost" type="button" id="noteCopy">' + icon("copy", 16) + ' 复制全文</button>' +
            '</div>' +
            '<button class="reset-link" type="button" id="noteReset">' + icon("trash", 14) + ' 清空我的练习册</button>' +
            '<p class="takeaway-note">本教程是非官方学习材料，不构成心理治疗、医疗或法律建议。练习册数据不会上传到任何服务器。</p>' +
          '</section>' +
        '</aside>' +
      '</div>';

    /* ---- 7-day plan ---- */
    function refreshPlanUI() {
      var n = planDone(api);
      var stat = qs("#statPlan");
      if (stat) stat.innerHTML = n + '<small> / ' + DATA.plan.length + '</small>';
      var doneText = qs("#planDoneText");
      if (doneText) doneText.textContent = n + " / " + DATA.plan.length + " 已完成";
      var bar = qs("#planBar");
      if (bar) bar.style.width = Math.round(n / DATA.plan.length * 100) + "%";
    }
    qsa(".plan-check", root).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-plan");
        if (!state.plan) state.plan = {};
        state.plan[id] = !state.plan[id];
        var on = !!state.plan[id];
        btn.setAttribute("aria-checked", on ? "true" : "false");
        var item = btn.closest(".plan-item");
        if (item) item.classList.toggle("is-done", on);
        api.save();
        refreshPlanUI();
        if (on && planDone(api) === DATA.plan.length) {
          api.toast("七天的小动作，全部勾完了。");
        }
      });
    });

    /* ---- cards remove ---- */
    qsa("[data-remove-card]", root).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-remove-card");
        api.confirm({
          title: "移除这张卡片？",
          body: "它只会从练习册里删除；其他练习记录和对话彩排不受影响。",
          confirmLabel: "移除卡片",
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          api.state.cards = (api.state.cards || []).filter(function (c) { return c.id !== id; });
          api.save();
          render(root, api);
          api.toast("卡片已移除");
        });
      });
    });

    /* ---- free note ---- */
    var noteEl = qs("#notebookNote", root);
    var noteStatus = qs("#noteStatus", root);
    var saveTimer = null;
    if (noteEl) {
      noteEl.addEventListener("input", function () {
        state.note = noteEl.value;
        noteStatus.textContent = "正在记录…";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
          api.save();
          noteStatus.textContent = "已自动保存 · 只在本机";
        }, 350);
      });
    }

    /* ---- export / reset ---- */
    qs("#noteDownload", root).addEventListener("click", function () {
      var m = markdown(api);
      var ok = api.download("我的NVC练习册-" + m.fileDate + ".md", m.text);
      api.toast(ok ? "已生成 Markdown 文件" : "下载失败，请试试「复制全文」");
    });
    qs("#noteCopy", root).addEventListener("click", function () {
      var m = markdown(api);
      Promise.resolve(api.copy(m.text)).then(function (ok) {
        api.toast(ok ? "练习册全文已复制" : "复制失败，请试试下载 Markdown");
      });
    });
    qs("#noteReset", root).addEventListener("click", function () {
      api.confirm({
        title: "清空整本练习册？",
        body: "这会删除所有练习站进度、保存的卡片、对话彩排记录、七日打卡和自由笔记。删除后无法恢复；主题设置会保留。",
        confirmLabel: "确认清空",
        danger: true
      }).then(function (ok) {
        if (ok) api.resetAll();
      });
    });
  }

  window.NVC_NOTEBOOK = { render: render };
})();
