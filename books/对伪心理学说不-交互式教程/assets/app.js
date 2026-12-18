/* ============================================================
   《对「伪心理学」说不》· 证据实验室 — 公共脚本
   - 章节总表 / 首页目录 / 进度 / 主题 / 小测 / 笔记
   - 通用标签页、揭示按钮、滚动进度
   ============================================================ */
(function () {
  "use strict";

  const CHAPTERS = [
    { id: "ch01", file: "ch01-science.html",      num: "01", part: "PART I · 划界：什么算科学",        title: "心理学是科学吗？",       en: "PSYCHOLOGY IS ALIVE AND WELL",              tool: "科学安检门",         blurb: "先把「心理学 = 弗洛伊德」这个印象放下，看看一门学问要满足哪三个条件，才有资格进入科学程序。" },
    { id: "ch02", file: "ch02-falsifiability.html",num:"02", part: "PART I · 划界：什么算科学",        title: "能被推翻，才值得相信",   en: "FALSIFIABILITY",                             tool: "证伪射击场",         blurb: "一个理论如果什么结果都能解释，它就没有真正说出什么。学会问：什么证据会让你改变看法？" },
    { id: "ch03", file: "ch03-operationism.html", num: "03", part: "PART I · 划界：什么算科学",        title: "「天赋」到底怎么量？",   en: "OPERATIONISM AND ESSENTIALISM",              tool: "定义装配台",         blurb: "从「它到底是什么」转向「我们怎样观察到它」：操作定义让概念可检验，也让你看见测量的代价。" },
    { id: "ch04", file: "ch04-testimonials.html", num: "04", part: "PART II · 取证：什么样的证据算数",  title: "一个动人的故事，能证明什么？", en: "TESTIMONIALS AND CASE STUDIES",         tool: "见证模拟器",         blurb: "安慰剂、自然波动、回归均值、自选择——一个「我用了有效」的故事，背后可能藏着四种别的解释。" },
    { id: "ch05", file: "ch05-correlation.html",  num: "05", part: "PART II · 取证：什么样的证据算数",  title: "两件事一起发生，谁推了谁？", en: "CORRELATION AND CAUSATION",               tool: "第三变量探测器",     blurb: "相关只是「一起变化」。把混杂因素一点点扣掉，看那条关系还剩下多少。" },
    { id: "ch06", file: "ch06-control.html",      num: "06", part: "PART II · 取证：什么样的证据算数",  title: "没有对照，我们不知道在看什么", en: "GETTING THINGS UNDER CONTROL",           tool: "实验设计装配台",     blurb: "对照、随机分配、盲法：三个零件决定一项研究能不能说「是它造成的」。拆掉一个，结论就开始走样。" },
    { id: "ch07", file: "ch07-artificiality.html",num: "07", part: "PART III · 外推：从实验到世界",     title: "实验室里的结果，能算数吗？", en: "BUT IT'S NOT REAL LIFE!",                   tool: "抽样 / 分配分拣台", blurb: "随机抽样决定你能推广给谁，随机分配决定你能不能做因果推断。两个「随机」，常被混为一谈。" },
    { id: "ch08", file: "ch08-convergence.html",  num: "08", part: "PART III · 外推：从实验到世界",     title: "别等一颗完美的子弹",     en: "CONVERGING EVIDENCE",                        tool: "证据拼图板",         blurb: "科学很少靠一项决定性研究一锤定音。不同方法、不同样本、不同实验室的结果，怎样才算「收敛」？" },
    { id: "ch09", file: "ch09-multiple.html",     num: "09", part: "PART III · 外推：从实验到世界",     title: "没有一颗「魔术子弹」",   en: "MULTIPLE CAUSATION",                         tool: "因果调音台",         blurb: "成绩、抑郁、创造力，从来不是单一原因造成的。因素之间还会互相改写彼此的效果。" },
    { id: "ch10", file: "ch10-probability.html",  num: "10", part: "PART IV · 校准：与随机性和偏见共处", title: "98.7% 准确率，意味着什么？", en: "PROBABILISTIC REASONING",               tool: "基础率急诊室",       blurb: "一个检测很准，不代表阳性就意味着大概率有问题。基础率、敏感度和假阳性率，一起决定结果的含金量。" },
    { id: "ch11", file: "ch11-chance.html",       num: "11", part: "PART IV · 校准：与随机性和偏见共处", title: "巧合，没那么巧",         en: "THE ROLE OF CHANCE",                         tool: "巧合工厂",           blurb: "随机不意味着均匀。连续命中、生日撞车、似曾相识的规律，常常只是噪声在排队。" },
    { id: "ch12", file: "ch12-bias.html",         num: "12", part: "PART IV · 校准：与随机性和偏见共处", title: "科学也会偏，但可以自我纠正", en: "THE RODNEY DANGERFIELD OF THE SCIENCES", tool: "发表偏倚漏斗",       blurb: "科学家也是人。区别在于，科学有一套公开的纠错机制。最后一站，给整个案件写一份裁决。" }
  ];

  const KEY_PROGRESS = "psi-lab-progress";
  const KEY_THEME = "psi-lab-theme";
  const KEY_NOTES = "psi-lab-notes";

  function lsGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* file:// 等环境静默降级 */ }
  }

  const getProgress = function () { return lsGet(KEY_PROGRESS, {}); };
  const setProgress = function (p) { lsSet(KEY_PROGRESS, p); };
  const getNotes = function () { return lsGet(KEY_NOTES, {}); };
  const setNotes = function (p) { lsSet(KEY_NOTES, p); };

  /* ---------- 主题 ---------- */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null);
    if (t !== "paper" && t !== "night") t = "paper";
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const night = root.dataset.theme === "night";
        btn.textContent = night ? "☀ 纸面" : "☾ 夜读";
        btn.setAttribute("aria-label", night ? "切换到纸面模式" : "切换到夜读模式");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "night" ? "paper" : "night";
        lsSet(KEY_THEME, root.dataset.theme);
        paint();
      });
      paint();
    });
  }

  /* ---------- 滚动进度 ---------- */
  function initScrollLine() {
    let line = document.querySelector(".scroll-line");
    if (!line) {
      line = document.createElement("div");
      line.className = "scroll-line";
      line.setAttribute("aria-hidden", "true");
      document.body.appendChild(line);
    }
    function update() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
      line.style.width = (p * 100).toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- 小测 ---------- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach(function (q) {
      const answer = q.dataset.answer;
      q.querySelectorAll(".opt").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (q.classList.contains("answered")) return;
          q.classList.add("answered");
          const picked = btn.dataset.k;
          q.querySelectorAll(".opt").forEach(function (b) {
            b.disabled = true;
            if (b.dataset.k === answer) b.classList.add("right");
          });
          if (picked !== answer) btn.classList.add("wrong");
          const mark = q.querySelector(".mark");
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 看看解析";
        });
      });
    });
  }

  /* ---------- 完成标记 ---------- */
  function initMarkDone() {
    const btn = document.querySelector("[data-markdone]");
    if (!btn) return;
    const id = document.body.dataset.chapter;
    if (!id) return;
    let p = getProgress();
    function paint() {
      const done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本检验站（点击取消）" : "标记本检验站完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* ---------- 实验笔记：自动保存 ---------- */
  function initNotes() {
    const fields = document.querySelectorAll("[data-note], [data-cap-note]");
    if (!fields.length) return;
    const status = document.querySelector("[data-note-status]");

    fields.forEach(function (el) {
      const key = el.dataset.note || el.dataset.capNote;
      const saved = getNotes()[key];
      if (saved && !el.value) el.value = saved;
      let timer = null;
      el.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          const p = getNotes();
          if (el.value.trim()) p[key] = el.value;
          else delete p[key];
          setNotes(p);
          if (status) {
            status.textContent = el.value.trim() ? "✓ 已存入实验笔记" : "已清空该条记录";
            status.classList.add("good-text");
            setTimeout(function () { status.classList.remove("good-text"); }, 1600);
          }
        }, 450);
      });
    });

    document.querySelectorAll("[data-note-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const key = btn.dataset.noteClear;
        const p = getNotes();
        delete p[key];
        setNotes(p);
        fields.forEach(function (el) { if ((el.dataset.note || el.dataset.capNote) === key) el.value = ""; });
        if (status) status.textContent = "已清空该条记录";
      });
    });
  }

  /* ---------- 通用标签页 ---------- */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (wrap) {
      const tabs = wrap.querySelectorAll(".tab");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          const target = tab.dataset.tab;
          tabs.forEach(function (t) { t.classList.toggle("active", t === tab); });
          wrap.querySelectorAll(".tab-panel").forEach(function (p) {
            p.classList.toggle("show", p.id === target);
          });
        });
      });
    });
  }

  /* ---------- 反馈区域的无障碍播报 ---------- */
  function initLiveRegions() {
    document.querySelectorAll(".wb-feedback, .claim-result, .demo-result").forEach(function (el) {
      if (!el.hasAttribute("role")) el.setAttribute("role", "status");
      if (!el.hasAttribute("aria-live")) el.setAttribute("aria-live", "polite");
    });
  }

  /* ---------- 通用揭示 ---------- */
  function initReveals() {
    document.querySelectorAll("[data-reveal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = document.getElementById(btn.dataset.reveal);
        if (!target) return;
        target.classList.toggle("show");
        btn.textContent = target.classList.contains("show") ? (btn.dataset.hideText || "收起解析") : (btn.dataset.showText || "查看解析");
      });
    });
  }

  /* ---------- 章节页的虚构案例提示 ---------- */
  function initCaseDisclaimer() {
    if (!document.body.dataset.chapter) return;
    const main = document.querySelector("main.wrap");
    if (!main) return;
    const p = document.createElement("p");
    p.className = "small";
    p.style.marginTop = "20px";
    p.textContent = "本案「脑纹天赋测评」为虚构教学案例；人物、数据、对话与研究均为合成，不对应任何真实产品或真实研究。";
    const foot = main.querySelector(".pagefoot");
    if (foot) main.insertBefore(p, foot); else main.appendChild(p);
  }

  /* ---------- 首页 ---------- */
  function initIndex() {
    const mount = document.querySelector("[data-toc]");
    if (!mount) return;
    const p = getProgress();
    let lastPart = "";
    CHAPTERS.forEach(function (ch) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        const h = document.createElement("div");
        h.className = "toc-part";
        h.textContent = ch.part;
        mount.appendChild(h);
      }
      const done = !!p[ch.id];
      const a = document.createElement("a");
      a.className = "trow" + (done ? " done" : "");
      a.href = "chapters/" + ch.file;
      a.innerHTML =
        '<span class="no">' + ch.num + '</span>' +
        '<div><h3>' + ch.title + '</h3>' +
        '<p class="d"><span class="demo">▸ ' + ch.tool + '</span>' + ch.blurb + '</p></div>' +
        '<span class="st">' + (done ? "✓ 已检" : "待检") + '</span>';
      mount.appendChild(a);
    });

    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    const pct = document.querySelector("[data-progress-pct]");
    const r = Math.round(n / CHAPTERS.length * 100);
    if (bar) bar.style.width = r + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 站已完成";
    if (pct) pct.textContent = r + "%";

    const pc = document.querySelector("[data-notes-count]");
    if (pc) {
      const notes = getNotes();
      const count = Object.keys(notes).filter(function (k) { return !!notes[k]; }).length;
      pc.textContent = count ? "实验笔记里已有 " + count + " 条记录" : "实验笔记还是空的";
    }
  }

  /* ---------- 工具 ---------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function fmt(v, d) { return Number(v).toFixed(d === undefined ? 2 : d); }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a) {
    const m = mean(a);
    return Math.sqrt(a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / Math.max(1, a.length - 1));
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng, mu, sigma) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function correlation(xs, ys) {
    const mx = mean(xs), my = mean(ys);
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < xs.length; i++) {
      const a = xs[i] - mx, b = ys[i] - my;
      num += a * b; dx += a * a; dy += b * b;
    }
    return num / Math.sqrt(dx * dy);
  }

  window.PSI = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    getNotes: getNotes,
    saveNote: function (key, value) {
      const p = getNotes();
      if (value && String(value).trim()) p[key] = String(value).trim();
      else delete p[key];
      setNotes(p);
    },
    clearAllNotes: function () { setNotes({}); },
    shuffle: shuffle,
    pick: pick,
    clamp: clamp,
    fmt: fmt,
    mean: mean,
    sd: sd,
    mulberry32: mulberry32,
    gaussian: gaussian,
    correlation: correlation,
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  };

  initTheme();
  initScrollLine();
  initQuizzes();
  initMarkDone();
  initNotes();
  initTabs();
  initLiveRegions();
  initReveals();
  initCaseDisclaimer();
  initIndex();
})();
