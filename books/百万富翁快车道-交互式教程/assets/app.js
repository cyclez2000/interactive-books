/* ==========================================================================
   《百万富翁快车道》· 快车道试验场 · 公共脚本
   课程总表 / 主题 / 阅读进度线 / 小测 / 路试记录 /
   目录渲染 / 翻页 / 标签页 / 展开揭示 / 路试档案导出
   ========================================================================== */
(function () {
  "use strict";

  var CHAPTERS = [
    {
      id: "ch01", file: "ch01-sandaolu.html", num: "01",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "三条路线图：人行道、慢车道与快车道", short: "三条路线图",
      en: "THREE ROADMAPS",
      lab: "三岔路口",
      blurb: "同一笔月薪有三种流向：换当下的账单、存进退休账户，或投向能脱离出勤的系统。先看你的现金流实际走在哪条路上。",
      minutes: 28
    },
    {
      id: "ch02", file: "ch02-caifu.html", num: "02",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "财富方程：净利润与资产估值", short: "财富方程",
      en: "THE WEALTH EQUATION",
      lab: "资产双引擎",
      blurb: "可持续利润同时喂养两台引擎：当年的现金流，以及买家为未来利润开出的收购价。老板离场会掉多少利润，直接决定折价幅度。",
      minutes: 30
    },
    {
      id: "ch03", file: "ch03-manchedao.html", num: "03",
      part: "PART I · 三条路线", partEn: "THREE ROADMAPS",
      title: "慢车道算术：四十年与三个变量", short: "慢车道算术",
      en: "THE SLOWLANE MATH",
      lab: "四十年模拟器",
      blurb: "储蓄率归你管，市场回报与职业寿命却不在你手里。算清这条底盘路线需要多久达标，以及一次失业或十年横盘会把终点推迟几年。",
      minutes: 32
    },
    {
      id: "ch04", file: "ch04-shijian.html", num: "04",
      part: "PART II · 心智与杠杆", partEn: "MIND AND LEVERAGE",
      title: "事件与过程：把概率放回自己手里", short: "事件与过程",
      en: "EVENT OR PROCESS",
      lab: "概率发射台",
      blurb: "新闻只拍一夜套现的瞬间，账本只认压低单次损耗、留在牌桌上的连续试错。对比孤注一掷与小步试探在三千条路径下的真实结局。",
      minutes: 30
    },
    {
      id: "ch05", file: "ch05-gangling.html", num: "05",
      part: "PART II · 心智与杠杆", partEn: "MIND AND LEVERAGE",
      title: "时间杠杆：把一份时间卖很多次", short: "时间杠杆",
      en: "TIME LEVERAGE",
      lab: "时间杠杆台",
      blurb: "按小时接单锁死了交付上限。压缩单客工时、引入团队或转向产品化，观察容量放大的同时成本与管理摩擦如何变化。",
      minutes: 28
    },
    {
      id: "ch06", file: "ch06-xuqiu.html", num: "06",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "需求证据：先找到付钱的人", short: "需求证据",
      en: "PAID EVIDENCE",
      lab: "付费证据台",
      blurb: "点赞零成本，留资有顾虑，真金白银付定金才算有效信号。把口头好评与预付行为放进同一条漏斗，筛出值得开工的真实痛点。",
      minutes: 28
    },
    {
      id: "ch07", file: "ch07-kongzhi.html", num: "07",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "控制与门槛：规则与城墙", short: "控制与门槛",
      en: "CONTROL AND ENTRY",
      lab: "控制权压力测试",
      blurb: "平台限流或涨佣会抽走多少净收入？对手砸钱照抄要追几个月？把规则主导权与竞争护城河拆成两道独立防线逐一加压。",
      minutes: 30
    },
    {
      id: "ch08", file: "ch08-cents.html", num: "08",
      part: "PART III · 需求与戒律", partEn: "NEED AND COMMANDMENTS",
      title: "CENTS 体检：最弱的一环", short: "CENTS 体检",
      en: "THE CENTS SCREEN",
      lab: "五维体检台",
      blurb: "控制、门槛、需求、时间、规模构成五道串联闸门。平均分漂亮救不了单点归零，先找到卡死上限的那块短板。",
      minutes: 30
    },
    {
      id: "ch09", file: "ch09-yaoqianshu.html", num: "09",
      part: "PART IV · 载体与行动", partEn: "VEHICLE AND EXECUTION",
      title: "五棵摇钱树：选一台能积累的机器", short: "五棵摇钱树",
      en: "FIVE MONEY TREES",
      lab: "摇钱树选型台",
      blurb: "租赁重本金、软件重获客、内容慢启动、分销让渡毛利、人力考验管理。输入你的资金与工时约束，匹配最能熬过树苗期的载体。",
      minutes: 32
    },
    {
      id: "ch10", file: "ch10-xingdong.html", num: "10",
      part: "PART IV · 载体与行动", partEn: "VEHICLE AND EXECUTION",
      title: "决策与启动：下注、止损与边界", short: "决策与启动",
      en: "DECISION AND START",
      lab: "决策下注台",
      blurb: "用 WADM 矩阵拆解权重敏感度，用 WCCA 摊开最坏亏损，再把大念头压进一张带硬性止损线的 90 天行动卡。",
      minutes: 34
    }
  ];

  var STORE = "fastlane-v2";
  var KEY_PROGRESS = STORE + "-progress";
  var KEY_THEME = STORE + "-theme";
  var KEY_NOTES = STORE + "-notes";

  function lsGet(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 等环境静默降级 */ }
  }
  function getProgress() {
    var p = lsGet(KEY_PROGRESS, {});
    return (p && typeof p === "object" && !Array.isArray(p)) ? p : {};
  }
  function setProgress(p) { lsSet(KEY_PROGRESS, p || {}); }
  function getNotes() {
    var n = lsGet(KEY_NOTES, {});
    return (n && typeof n === "object" && !Array.isArray(n)) ? n : {};
  }
  function setNotes(n) { lsSet(KEY_NOTES, n || {}); }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function escapeHTML(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function chapterById(id) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i];
    return null;
  }
  function chapterIndex(id) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return i;
    return -1;
  }
  function chapterByFile(file) {
    for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].file === file) return CHAPTERS[i];
    return null;
  }

  /* ---------- 主题：默认日间路试纸，可切夜间沥青，兼容总书架 ib-theme ---------- */
  function resolveTheme() {
    var t = lsGet(KEY_THEME, null);
    if (t !== "road" && t !== "night") {
      try {
        var g = localStorage.getItem("ib-theme");
        if (g === "dark") t = "night";
        else if (g === "light") t = "road";
      } catch (e) {}
    }
    if (t !== "road" && t !== "night") {
      t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "road";
    }
    return t;
  }
  function initTheme() {
    var root = document.documentElement;
    root.dataset.theme = resolveTheme();
    $all("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        var night = root.dataset.theme === "night";
        btn.textContent = night ? "日间" : "夜间";
        btn.setAttribute("aria-label", night ? "切换到日间路试纸主题" : "切换到夜间沥青主题");
        btn.setAttribute("title", night ? "切换到日间路试纸主题" : "切换到夜间沥青主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "road" : "night";
        lsSet(KEY_THEME, root.dataset.theme);
        try { localStorage.setItem("ib-theme", root.dataset.theme === "night" ? "dark" : "light"); } catch (e) {}
        paint();
      });
      paint();
    });
  }

  /* ---------- 阅读进度线 ---------- */
  function initScrollLine() {
    if (document.body.dataset.page === "home") return;
    var line = $(".scroll-line");
    if (!line) {
      line = document.createElement("div");
      line.className = "scroll-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    var ticking = false;
    function update() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      line.style.width = (p * 100).toFixed(1) + "%";
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ---------- 小测（支持首错提示与二次重思） ---------- */
  function initQuizzes() {
    $all(".quiz").forEach(function (q) {
      var answer = q.dataset.answer;
      var hintText = q.dataset.hint || "先别急着看答案——回想刚才测试台里的临界变化，排除这一项后再选一次。";
      var tries = 0;
      var hintBox = $(".quiz-retry-hint", q);
      if (!hintBox) {
        hintBox = document.createElement("p");
        hintBox.className = "quiz-retry-hint";
        hintBox.setAttribute("aria-live", "polite");
        hintBox.hidden = true;
        var explainEl = $(".explain", q);
        if (explainEl) q.insertBefore(hintBox, explainEl);
        else q.appendChild(hintBox);
      }
      $all(".opt", q).forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (q.classList.contains("answered") || btn.disabled) return;
          var picked = btn.dataset.k;
          var mark = $(".mark", q);
          tries++;
          if (picked !== answer && tries === 1) {
            btn.classList.add("wrong");
            btn.disabled = true;
            q.classList.add("retrying");
            if (mark) mark.textContent = "× 再推演一次";
            hintBox.innerHTML = "<b>提示：</b>" + escapeHTML(btn.dataset.whyWrong || hintText);
            hintBox.hidden = false;
            return;
          }
          q.classList.remove("retrying");
          q.classList.add("answered");
          hintBox.hidden = true;
          $all(".opt", q).forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          if (mark) {
            mark.textContent = picked === answer
              ? (tries === 1 ? "✓ 一次命中" : "✓ 二次修正命中")
              : "× 对照解析";
          }
          var explain = $(".explain", q);
          if (explain) explain.setAttribute("tabindex", "-1");
        });
      });
    });
  }

  /* ---------- 实验台「先猜后验」预测条 ---------- */
  function initLabPredicts() {
    $all("[data-predict]").forEach(function (box) {
      var ans = box.dataset.predict;
      var verdict = $("[data-predict-verdict]", box);
      $all("[data-predict-opt]", box).forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (box.classList.contains("done")) return;
          box.classList.add("done");
          var picked = btn.dataset.predictOpt;
          $all("[data-predict-opt]", box).forEach(function (b) {
            b.disabled = true;
            if (b.dataset.predictOpt === ans) b.classList.add("right");
          });
          if (picked !== ans) btn.classList.add("wrong");
          if (verdict) {
            var msg = btn.dataset.reply || box.dataset.verdict || "";
            verdict.innerHTML = (picked === ans ? "<b>直觉很准：</b>" : "<b>直觉反差：</b>") + msg;
            verdict.hidden = false;
          }
        });
      });
    });
  }

  /* ---------- 跨课路试记录回显 & 自检清单 ---------- */
  function initNoteScaffolds() {
    var curId = document.body.dataset.chapter;
    var curIdx = chapterIndex(curId);
    if (curIdx > 0) {
      var notes = getNotes();
      var prevEntries = [];
      for (var i = 0; i < curIdx; i++) {
        var cid = CHAPTERS[i].id;
        var val = notes[cid + "-note"];
        if (val && String(val).trim()) {
          prevEntries.push({ num: CHAPTERS[i].num, short: CHAPTERS[i].short, text: String(val).trim() });
        }
      }
      if (prevEntries.length) {
        var fnBody = $(".field-notes-body");
        if (fnBody && !$(".fn-prior-echo", fnBody)) {
          var latest = prevEntries[prevEntries.length - 1];
          var first = prevEntries[0];
          var echo = document.createElement("div");
          echo.className = "fn-prior-echo";
          var inner = '<span class="fn-echo-k">前课样本回显 · 接着同一件事往下拆</span>' +
            '<p><b>第 ' + escapeHTML(latest.num) + ' 课（' + escapeHTML(latest.short) + '）：</b>' + escapeHTML(latest.text) + '</p>';
          if (prevEntries.length > 1 && first.num !== latest.num) {
            inner += '<p class="fn-echo-sub"><b>第 ' + escapeHTML(first.num) + ' 课起点：</b>' + escapeHTML(first.text) + '</p>';
          }
          echo.innerHTML = inner;
          fnBody.insertBefore(echo, fnBody.firstChild);
        }
      }
    }

    $all(".fn-checks").forEach(function (wrap) {
      var boxes = $all('input[type="checkbox"]', wrap);
      var counter = $("[data-fn-check-status]", wrap);
      function upd() {
        var n = boxes.filter(function (b) { return b.checked; }).length;
        if (counter) {
          counter.textContent = n === boxes.length
            ? "✓ " + n + "/" + boxes.length + " 项自检通过，记录已具备可执行性"
            : "自检进度 " + n + " / " + boxes.length;
          counter.classList.toggle("is-pass", n === boxes.length);
        }
      }
      boxes.forEach(function (b) { b.addEventListener("change", upd); });
      upd();
    });
  }

  /* ---------- 完成标记 ---------- */
  function initMarkDone() {
    var btn = $("[data-markdone]");
    if (!btn) return;
    var id = document.body.dataset.chapter;
    if (!id) return;
    function paint() {
      var p = getProgress();
      var done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本课（点击取消）" : "标记本课完成";
      btn.setAttribute("aria-pressed", done ? "true" : "false");
    }
    btn.addEventListener("click", function () {
      var p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
      updateProgressSummary();
    });
    paint();
  }

  /* ---------- 路试记录：自动保存 ---------- */
  function initNotes() {
    var fields = $all("[data-note]");
    if (!fields.length) return;
    fields.forEach(function (el) {
      var key = el.dataset.note;
      var input = (el.tagName === "TEXTAREA" || el.tagName === "INPUT") ? el : $("textarea, input", el);
      if (!key || !input) return;
      var status = $("[data-note-status]", el);
      var saved = getNotes()[key];
      if (saved && !input.value) input.value = saved;
      var timer = null;
      function save() {
        var n = getNotes();
        if (input.value.trim()) n[key] = input.value;
        else delete n[key];
        setNotes(n);
        if (status) status.textContent = input.value.trim() ? "✓ 已存入路试记录" : "已清空这条记录";
        updateProgressSummary();
      }
      input.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(save, 450);
        if (status) status.textContent = "正在写入…";
      });
      input.addEventListener("blur", save);
      el.dataset.noteReady = "1";
    });
    $all("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.dataset.noteClear;
        var n = getNotes();
        delete n[key];
        setNotes(n);
        fields.forEach(function (el) {
          if (el.dataset.note !== key) return;
          var input = (el.tagName === "TEXTAREA" || el.tagName === "INPUT") ? el : $("textarea, input", el);
          if (input) input.value = "";
          var status = $("[data-note-status]", el);
          if (status) status.textContent = "已清空这条记录";
        });
        updateProgressSummary();
      });
    });
  }

  /* ---------- 展开揭示 ---------- */
  function initReveals() {
    $all("[data-reveal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = document.getElementById(btn.dataset.reveal);
        if (!target) return;
        var show = !target.classList.contains("show");
        target.classList.toggle("show", show);
        btn.setAttribute("aria-expanded", show ? "true" : "false");
        btn.textContent = show
          ? (btn.dataset.hideText || "收起")
          : (btn.dataset.showText || "展开");
      });
    });
  }

  /* ---------- 标签页 ---------- */
  function initTabs() {
    $all("[data-tabs]").forEach(function (wrap) {
      var tabs = $all("[data-tab]", wrap);
      var panels = $all(".tab-panel", wrap);
      function activate(tab) {
        var target = tab.dataset.tab;
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
          t.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (p) {
          var on = p.id === target;
          p.classList.toggle("show", on);
          if (on) p.removeAttribute("hidden"); else p.setAttribute("hidden", "");
        });
      }
      tabs.forEach(function (tab, i) {
        tab.addEventListener("click", function () { activate(tab); });
        tab.addEventListener("keydown", function (e) {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          var next = e.key === "ArrowRight" ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
          tabs[next].focus();
          activate(tabs[next]);
        });
      });
    });
  }

  /* ---------- 进度摘要（首页、工具箱、术语馆可用） ---------- */
  function updateProgressSummary() {
    var p = getProgress();
    var done = 0;
    CHAPTERS.forEach(function (c) { if (p[c.id]) done++; });
    var pct = Math.round((done / CHAPTERS.length) * 100);
    $all("[data-progress-pct]").forEach(function (el) { el.textContent = pct + "%"; });
    $all("[data-progress-bar]").forEach(function (el) { el.style.width = pct + "%"; });
    $all("[data-progress-label]").forEach(function (el) { el.textContent = done + " / " + CHAPTERS.length + " 课已测"; });
    var notes = getNotes();
    var count = Object.keys(notes).filter(function (k) { return String(notes[k]).trim(); }).length;
    $all("[data-notes-count]").forEach(function (el) {
      el.textContent = count ? "路试记录里已有 " + count + " 条记录" : "路试记录还是空的";
    });
  }

  /* ---------- 首页目录渲染 ---------- */
  function initToc() {
    var mount = $("[data-toc]");
    if (!mount) return;
    var p = getProgress();
    var part = "";
    CHAPTERS.forEach(function (ch) {
      if (ch.part !== part) {
        part = ch.part;
        var group = document.createElement("div");
        group.className = "toc-group";
        group.innerHTML = '<span>' + escapeHTML(ch.part) + '</span><span class="parts">' + escapeHTML(ch.partEn) + '</span>';
        mount.appendChild(group);
      }
      var done = !!p[ch.id];
      var a = document.createElement("a");
      a.className = "toc-row";
      a.href = "chapters/" + ch.file;
      a.dataset.chapter = ch.id;
      a.innerHTML =
        '<span class="toc-num" aria-hidden="true">' + escapeHTML(ch.num) + '</span>' +
        '<span class="toc-main">' +
          '<span class="toc-title">' + escapeHTML(ch.title) + '</span>' +
          '<span class="toc-en">' + escapeHTML(ch.en) + ' · 约 ' + ch.minutes + ' 分钟</span>' +
          '<span class="toc-lab">测试台：<b>' + escapeHTML(ch.lab) + '</b>。' + escapeHTML(ch.blurb) + '</span>' +
        '</span>' +
        '<span class="toc-side">' +
          '<span class="toc-status' + (done ? ' done' : '') + '">' + (done ? '已测' : '未测') + '</span>' +
          '<span class="toc-go">' + (done ? '回看 →' : '进入 →') + '</span>' +
        '</span>';
      mount.appendChild(a);
    });
    updateProgressSummary();
  }

  /* ---------- 章节翻页 ---------- */
  function initPager() {
    var mount = $("[data-pager]");
    if (!mount) return;
    var id = document.body.dataset.chapter;
    var idx = chapterIndex(id);
    if (idx < 0) return;
    var prev = idx > 0 ? CHAPTERS[idx - 1] : null;
    var next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
    var html = "";
    if (prev) {
      html += '<a class="prev" href="' + escapeHTML(prev.file) + '"><span class="dir">← 上一课 · ' + escapeHTML(prev.num) + '</span><span class="t">' + escapeHTML(prev.title) + '</span></a>';
    } else {
      html += '<a class="prev" href="../index.html"><span class="dir">← 回到总控台</span><span class="t">快车道试验场 · 首页</span></a>';
    }
    if (next) {
      html += '<a class="next" href="' + escapeHTML(next.file) + '"><span class="dir">下一课 · ' + escapeHTML(next.num) + ' →</span><span class="t">' + escapeHTML(next.title) + '</span></a>';
    } else {
      html += '<a class="next" href="../map.html"><span class="dir">十课测完 →</span><span class="t">回到全书线路图</span></a>';
    }
    mount.innerHTML = html;
  }

  /* ---------- 路试档案与导出（术语馆） ---------- */
  function initArchive() {
    var mount = $("[data-archive]");
    if (!mount) return;
    var status = $("[data-archive-status]");
    function chapterTitle(id) {
      for (var i = 0; i < CHAPTERS.length; i++) if (CHAPTERS[i].id === id) return CHAPTERS[i].num + " · " + CHAPTERS[i].short;
      return id;
    }
    function entries() {
      var notes = getNotes();
      var out = [];
      Object.keys(notes).forEach(function (k) {
        var v = notes[k];
        if (!v || typeof v !== "string") return;
        var m = /^(ch\d{2})/.exec(k);
        out.push({ key: k, chapter: m ? m[1] : "zz", chapterTitle: m ? chapterTitle(m[1]) : "工具与全景记录", text: v });
      });
      out.sort(function (a, b) { return a.chapter < b.chapter ? -1 : (a.chapter > b.chapter ? 1 : 0); });
      return out;
    }
    function render() {
      var list = entries();
      if (!list.length) {
        mount.innerHTML = '<p class="small muted">路试记录还是空的。去各课写下路线判断、证据、体检与启动卡，它们会在这里汇总成一份可导出的 Markdown 记录。</p>';
      } else {
        var html = "";
        var last = "";
        list.forEach(function (e) {
          if (e.chapterTitle !== last) { last = e.chapterTitle; html += '<h4 class="arc-h">' + escapeHTML(last) + "</h4>"; }
          html += '<div class="arc-item"><p class="arc-key">' + escapeHTML(e.key) + '</p><p class="arc-text">' + escapeHTML(e.text).replace(/\n/g, "<br>") + "</p></div>";
        });
        mount.innerHTML = html;
      }
      if (status) status.textContent = list.length ? "已归档 " + list.length + " 条记录" : "暂无归档";
      $all("[data-archive-count]").forEach(function (el) { el.textContent = String(list.length); });
    }
    function markdown() {
      var list = entries();
      var md = "# 《百万富翁快车道》路试记录\n\n> 由《百万富翁快车道》· 快车道试验场导出。记录的是你自己的判断与练习，不是标准答案，也不构成投资建议。\n\n";
      var last = "";
      list.forEach(function (e) {
        if (e.chapterTitle !== last) { last = e.chapterTitle; md += "## " + last + "\n\n"; }
        md += "- **" + e.key + "**\n\n" + e.text + "\n\n";
      });
      return md;
    }
    function copyText(text) {
      function fallback(t) {
        var ta = document.createElement("textarea");
        ta.value = t;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); if (status) status.textContent = "✓ 已复制到剪贴板"; }
        catch (e) { if (status) status.textContent = "复制失败，请手动选择文本"; }
        document.body.removeChild(ta);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          if (status) status.textContent = "✓ 已复制到剪贴板";
        }, function () { fallback(text); });
      } else fallback(text);
    }
    var copyBtn = $("[data-archive-copy]");
    var dlBtn = $("[data-archive-download]");
    var clearBtn = $("[data-archive-clear]");
    if (copyBtn) copyBtn.addEventListener("click", function () { copyText(markdown()); });
    if (dlBtn) dlBtn.addEventListener("click", function () {
      var blob = new Blob([markdown()], { type: "text/markdown;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "百万富翁快车道-路试记录.md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
    });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!window.confirm("清空全部路试记录？此操作不可撤销。")) return;
      setNotes({});
      render();
      updateProgressSummary();
    });
    render();
  }

  /* ---------- 启动 ---------- */
  function init() {
    initTheme();
    initScrollLine();
    initQuizzes();
    initLabPredicts();
    initMarkDone();
    initNotes();
    initNoteScaffolds();
    initReveals();
    initTabs();
    initToc();
    initPager();
    initArchive();
    updateProgressSummary();
    document.documentElement.dataset.js = "on";
  }

  window.FASTLANE = {
    CHAPTERS: CHAPTERS,
    STORE: STORE,
    KEY_PROGRESS: KEY_PROGRESS,
    KEY_THEME: KEY_THEME,
    KEY_NOTES: KEY_NOTES,
    lsGet: lsGet,
    lsSet: lsSet,
    getProgress: getProgress,
    setProgress: setProgress,
    getNotes: getNotes,
    setNotes: setNotes,
    saveNote: function (key, value) {
      var n = getNotes();
      if (value && String(value).trim()) n[key] = String(value).trim();
      else delete n[key];
      setNotes(n);
      updateProgressSummary();
    },
    chapterById: chapterById,
    chapterIndex: chapterIndex,
    chapterByFile: chapterByFile,
    escapeHTML: escapeHTML,
    updateProgressSummary: updateProgressSummary
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
