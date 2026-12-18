/* ============================================================
   《非对称风险》交互式教程 — 公共脚本
   - 章节数据（首页目录 / 进度）  - 明暗主题
   - 小测判分  - 完成标记（localStorage，失败时静默降级）
   - 画布高分屏适配 / 滑杆绑定等小工具
   ============================================================ */
(function () {
  "use strict";

  /* —— 章节总表：唯一的章节数据源 —— */
  const CHAPTERS = [
    { id: "ch01", file: "ch01-antaeus.html",   num: "01", part: "第一卷 · 绪论",           title: "安泰俄斯之死：离开地面的代价",   demo: "鲁宾式爆仓台",     blurb: "收益装进口袋，损失塞进公共池：同一枚硬币、同一百名交易员，A 世界淘汰个人，B 世界攒到崩盘。先猜谁更体面。" },
    { id: "ch02", file: "ch02-turtles.html",   num: "02", part: "第一–二卷 · 对称性",     title: "吃掉自己的海龟：不确定性的平等", demo: "汉谟拉比建筑公司", blurb: "房子塌了压死房主，建造者抵命。十二个建造者、三档质量，把责任从「无」推到「抵命」，看塔是被劝高的，还是被淘汰顶上来的。" },
    { id: "ch03", file: "ch03-minority.html",  num: "03", part: "第三卷 · 最大的非对称性", title: "最不宽容者获胜：顽固的少数派",   demo: "少数派主导网格",   blurb: "2% 的人绝不让步，剩下的人耸耸肩。滑坚定度、压成本，看 k×d 何时压过那道不等式；多数派的人数根本不进算式。" },
    { id: "ch04", file: "ch04-agency.html",    num: "04", part: "第四卷 · 狗群中的狼",      title: "狗群中的狼：谁在合法地拥有你",   demo: "契约天平",         blurb: "工资、房贷、期权与竞业条款：把四根链条摆上天平，看谁离不开谁。头衔不算数，链子的长度才算。" },
    { id: "ch05", file: "ch05-iyi.html",       num: "05", part: "第五卷 · 活着就要承担风险", title: "聪明的白痴：场外的观察者",       demo: "声音市场的偏差",   blurb: "场外的人用音量投票，场内的人用身家投票。给评论家装上皮肤，看耳朵是否还留在嗓门最大的人那里。" },
    { id: "ch06", file: "ch06-lindy.html",     num: "06", part: "第五卷 · 活着就要承担风险", title: "一位叫林迪的专家：时间做裁判",   demo: "林迪逐出器",       blurb: "老东西为什么值钱？切到林迪、恒险、老化三种死亡法则，看年龄哪一次是证据，哪一次只是岁数。" },
    { id: "ch07", file: "ch07-facts.html",     num: "07", part: "第六卷 · 他人的偏好",     title: "事实是真的，新闻是假的",         demo: "传话链",           blurb: "一条八位数字的事实穿过八个中继站。打开核实，保真度跳起来，「本条耗时」也跟着变长——准确和速度，谁在被奖励？" },
    { id: "ch08", file: "ch08-worship.html",   num: "08", part: "第七卷 · 信仰与风险共担", title: "没有风险共担，就没有崇拜",       demo: "说与做的演化",     blurb: "空谈免费、实干交货、牺牲自带抵押。拉监督、拉危机，看哪种信号在信任池里还能结账。" },
    { id: "ch09", file: "ch09-ergodicity.html",num: "09", part: "第八卷 · 风险与理性",     title: "冒险的逻辑：集合与时间",         demo: "遍历性赌局",       blurb: "一百个人各赌一次，和一个人赌一百次。把下注比例从 80% 拖到 25%，看集合平均与中位数的裂口怎么合上。" },
    { id: "ch10", file: "ch10-epilogue.html",  num: "10", part: "尾声 · 林迪告诉我的话",  title: "把皮肤放回游戏：一张检查表",     demo: "皮肤探测器",       blurb: "十二道题，不测人品，只查对称：他的收益与损失同向吗？他说的话与他的处境接线吗？点「全选」，谁都能满分。" },
  ];

  const KEY_PROGRESS = "sitg-tour-progress";
  const KEY_THEME = "sitg-tour-theme";

  /* —— 安全存取 —— */
  function lsGet(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 隐私模式等情形，静默降级 */ }
  }
  const getProgress = () => lsGet(KEY_PROGRESS, {});
  const setProgress = (p) => lsSet(KEY_PROGRESS, p);

  /* —— 主题 —— */
  function initTheme() {
    const root = document.documentElement;
    let t = lsGet(KEY_THEME, null) || localStorage.getItem(KEY_THEME); // 兼容旧格式
    if (t !== "dark" && t !== "light") {
      t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    root.dataset.theme = t;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      function paint() {
        const dark = root.dataset.theme === "dark";
        btn.textContent = dark ? "☀ 纸面" : "☾ 夜读";
        btn.setAttribute("aria-label", dark ? "切换到浅色主题" : "切换到深色主题");
      }
      btn.addEventListener("click", function () {
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        lsSet(KEY_THEME, root.dataset.theme);
        paint();
      });
      paint();
    });
  }

  /* —— 小测判分 —— */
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
          if (mark) mark.textContent = picked === answer ? "✓ 答对了" : "✗ 不对，看解析";
        });
      });
    });
  }

  /* —— 完成标记 —— */
  function initMarkDone() {
    const btn = document.querySelector("[data-markdone]");
    if (!btn) return;
    const id = document.body.dataset.chapter;
    if (!id) return;
    let p = getProgress();
    function paint() {
      const done = !!p[id];
      btn.dataset.done = done ? "1" : "0";
      btn.textContent = done ? "✓ 已完成本章（点击取消）" : "标记本章完成";
    }
    btn.addEventListener("click", function () {
      p = getProgress();
      if (p[id]) delete p[id]; else p[id] = 1;
      setProgress(p);
      paint();
    });
    paint();
  }

  /* —— 首页：渲染目录 + 进度 —— */
  function initIndex() {
    const mount = document.querySelector("[data-toc]");
    if (!mount) return;
    const p = getProgress();
    CHAPTERS.forEach(function (ch) {
      const done = !!p[ch.id];
      const a = document.createElement("a");
      a.className = "toc-card" + (done ? " done" : "");
      a.href = "chapters/" + ch.file;
      a.innerHTML =
        '<span class="check" aria-hidden="true">✓ 已完成</span>' +
        '<span class="top"><span class="num">' + ch.num + '</span><span class="part">' + ch.part + '</span></span>' +
        '<h3>' + ch.title + '</h3>' +
        '<p class="d">' + ch.blurb + '</p>' +
        '<span class="meta"><span class="demo">▸ 互动：' + ch.demo + '</span><span>' + (done ? "已读" : "待读") + '</span></span>';
      mount.appendChild(a);
    });
    const n = CHAPTERS.filter(function (ch) { return p[ch.id]; }).length;
    const bar = document.querySelector("[data-progress-bar]");
    const label = document.querySelector("[data-progress-label]");
    if (bar) bar.style.width = Math.round(n / CHAPTERS.length * 100) + "%";
    if (label) label.textContent = n + " / " + CHAPTERS.length + " 章已完成";
  }

  /* ============================================================
     小工具（各章互动实验共用）
     ============================================================ */

  /* 画布适配：以逻辑坐标绘制，自动适配容器宽度与高分屏。
     返回 { ctx, fit, toLocal }，其中逻辑坐标固定为 lw × lh。 */
  function screen(canvas, lw, lh) {
    const ctx = canvas.getContext("2d");
    let dpr = 1;
    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = Math.max(240, canvas.clientWidth || (canvas.parentElement ? canvas.parentElement.clientWidth : lw));
      const cssH = cssW * lh / lw;
      canvas.style.height = cssH + "px";
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(canvas.width / lw, 0, 0, canvas.height / lh, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return {
      ctx: ctx,
      fit: fit,
      toLocal: function (e) {
        const r = canvas.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width * lw, y: (e.clientY - r.top) / r.height * lh };
      },
    };
  }

  /* 滑杆绑定：fn(v) 内更新模拟，返回显示文本（可省） */
  function range(id, fn) {
    const el = document.getElementById(id);
    if (!el) return null;
    const out = el.closest(".ctl") ? el.closest(".ctl").querySelector("output") : null;
    function upd() {
      const v = parseFloat(el.value);
      const label = fn ? fn(v) : v;
      if (out && label !== undefined && label !== null) out.textContent = label;
    }
    el.addEventListener("input", upd);
    upd();
    return el;
  }

  /* 数值格式化 */
  function fmt(v, d) { return Number(v).toFixed(d === undefined ? 2 : d); }

  /* 暂停态安全页签：标签页隐藏时停表 */
  function ticker(step, fps) {
    let last = 0, acc = 0, running = true, raf = 0;
    const dt = 1000 / (fps || 60);
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!last) last = t;
      let el = t - last; last = t;
      if (el > 250) el = 250;
      acc += el;
      while (acc >= dt) { step(dt / 1000); acc -= dt; }
    }
    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", function () { last = 0; });
    return { stop: function () { cancelAnimationFrame(raf); } };
  }

  window.CT = {
    CHAPTERS: CHAPTERS,
    getProgress: getProgress,
    screen: screen,
    range: range,
    fmt: fmt,
    ticker: ticker,
    reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    shuffle: function (arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    },
  };

  initTheme();
  initQuizzes();
  initMarkDone();
  initIndex();
})();
