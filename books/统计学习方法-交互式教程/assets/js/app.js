/* 统计学习方法 · 交互式教程
 * 应用外壳：路由、导航、测验、结业考试
 */
(function () {
  'use strict';
  const SL = window.SL;

  const STORE_KEY = 'sl-progress-v2';
  const THEME_KEY = 'sl-theme-v1';
  const MODE_KEY = 'sl-mode-v1';

  let learningMode = (() => {
    try { return localStorage.getItem(MODE_KEY) || 'beginner'; } catch (err) { return 'beginner'; }
  })();
  document.documentElement.dataset.mode = learningMode;

  const state = (() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return { done: Array.isArray(raw.done) ? raw.done : [], examBest: raw.examBest ?? null };
    } catch (err) {
      return { done: [], examBest: null };
    }
  })();
  const doneSet = new Set(state.done);

  let cleanups = [];

  const view = SL.qs('#view');
  const nav = SL.qs('#chapterNav');
  const crumbs = SL.qs('#topCrumbs');
  const sideFill = SL.qs('#sideProgressFill');
  const sideNum = SL.qs('#sideProgressNum');
  const topFill = SL.qs('#topProgressFill');
  const scrollBar = SL.qs('#scrollProgress span');
  const navSearch = SL.qs('#navSearch');

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ done: Array.from(doneSet), examBest: state.examBest }));
    } catch (err) { /* 忽略隐私模式下的写入失败 */ }
  }

  function markDone(n, flag) {
    if (flag) doneSet.add(n); else doneSet.delete(n);
    save();
    renderNav();
    updateProgress();
    const note = SL.qs('#completeNote');
    const btn = SL.qs('#completeBtn');
    if (note && btn) {
      note.classList.toggle('is-done', doneSet.has(n));
      note.innerHTML = doneSet.has(n)
        ? '<span class="seal">✓</span> 已标记为掌握'
        : '<span class="seal">·</span> 完成自测后自动标记，也可以手动确认';
      btn.textContent = doneSet.has(n) ? '取消完成标记' : '标记本章完成';
    }
  }

  function updateProgress() {
    const pct = Math.round((doneSet.size / SL.chapters.length) * 100);
    if (sideFill) sideFill.style.width = pct + '%';
    if (sideNum) sideNum.textContent = `${doneSet.size} / ${SL.chapters.length} 章`;
    if (topFill) topFill.style.width = pct + '%';
  }

  function syncModeButtons() {
    SL.qsa('.mode-btn').forEach((btn) => {
      const on = btn.dataset.mode === learningMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    document.documentElement.dataset.mode = learningMode;
  }

  function setLearningMode(mode) {
    if (mode === learningMode) return;
    learningMode = mode;
    try { localStorage.setItem(MODE_KEY, mode); } catch (err) { /* 忽略 */ }
    syncModeButtons();
    route();
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 侧边导航 ---------------- */
  function renderNav() {
    const groups = {};
    SL.chapters.forEach((ch) => {
      (groups[ch.part] = groups[ch.part] || []).push(ch);
    });
    nav.innerHTML = Object.keys(groups).map((part) => `
      <div class="nav-group" data-part="${part}">
        <div class="nav-group-label">${part}</div>
        ${groups[part].map((ch) => `
          <a class="nav-link ${doneSet.has(ch.n) ? 'is-done' : ''}" href="#/ch/${ch.n}" data-n="${ch.n}"
             data-search="${ch.title} ${ch.en} ${ch.tags.join(' ')} ${ch.short}">
            <span class="nav-num">${String(ch.n).padStart(2, '0')}</span>
            <span class="nav-title">${ch.title}</span>
            <span class="nav-check">✓</span>
          </a>`).join('')}
      </div>`).join('');
    filterNav(navSearch ? navSearch.value : '');
    highlightNav();
  }

  function filterNav(query) {
    const q = (query || '').trim().toLowerCase();
    let total = 0;
    SL.qsa('.nav-group', nav).forEach((group) => {
      let visible = 0;
      SL.qsa('.nav-link', group).forEach((link) => {
        const hit = !q || link.dataset.search.toLowerCase().includes(q);
        link.style.display = hit ? '' : 'none';
        if (hit) visible += 1;
      });
      group.style.display = visible ? '' : 'none';
      total += visible;
    });
    let empty = SL.qs('.nav-empty', nav);
    if (!total && q) {
      if (!empty) {
        empty = document.createElement('div');
        empty.className = 'nav-empty';
        empty.textContent = '没有匹配的章节或概念';
        nav.appendChild(empty);
      }
    } else if (empty) {
      empty.remove();
    }
  }

  function highlightNav() {
    const hash = location.hash || '#/';
    SL.qsa('.nav-link', nav).forEach((link) => {
      const active = hash === `#/ch/${link.dataset.n}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const examLink = SL.qs('#examNavLink');
    if (examLink) examLink.classList.toggle('is-active', hash === '#/exam');
    const startLink = SL.qs('#startNavLink');
    if (startLink) startLink.classList.toggle('is-active', hash === '#/start');
    const glossLink = SL.qs('#glossaryNavLink');
    if (glossLink) glossLink.classList.toggle('is-active', hash === '#/glossary');
  }

  /* ---------------- 页头面包屑 ---------------- */
  function setCrumbs(items) {
    crumbs.innerHTML = items.map((it, i) => {
      const last = i === items.length - 1;
      const cls = i === 0 ? 'crumb-now' : (last ? 'crumb-now' : 'crumb-mid');
      return `${i > 0 ? '<span class="crumb-sep">/</span>' : ''}<span class="${cls}">${SL.esc(it)}</span>`;
    }).join('');
  }

  /* ---------------- 首页 ---------------- */
  function heroPoints() {
    const pts = [
      [58, 178, 'r'], [92, 206, 'r'], [130, 168, 'r'], [168, 196, 'r'], [210, 182, 'r'],
      [252, 214, 't'], [86, 96, 't'], [126, 74, 't'], [170, 108, 't'], [214, 62, 't'],
      [262, 92, 't'], [300, 132, 't'], [224, 148, 't'], [66, 132, 't']
    ];
    return pts.map(([x, y, c]) =>
      `<circle cx="${x}" cy="${y}" r="6" fill="var(--chart-${c === 'r' ? 'red' : 'teal'})" fill-opacity=".85"/>`
    ).join('');
  }

  function renderHome() {
    const totalQuiz = SL.chapters.reduce((s, c) => s + c.quiz.length, 0);
    const nextCh = SL.chapters.find((c) => !doneSet.has(c.n)) || SL.chapters[0];
    const isBeginner = learningMode === 'beginner';
    view.className = 'view is-home';
    setCrumbs(['首页']);
    document.title = '统计学习方法 · 交互式教程';

    const cards = SL.chapters.map((ch) => `
      <a class="chapter-card ${doneSet.has(ch.n) ? 'is-done' : ''}" href="#/ch/${ch.n}" data-part="${ch.part}">
        <div class="chapter-card-top">
          <span class="chapter-card-num">CH.${String(ch.n).padStart(2, '0')}</span>
          <span class="chapter-card-lab">${ch.labName}</span>
        </div>
        <h3 class="chapter-card-title">${ch.title}</h3>
        <div class="chapter-card-en">${ch.en}</div>
        <p class="chapter-card-desc">${ch.short}</p>
        <div class="chapter-card-foot"><span>${ch.part} · ${ch.minutes} 分钟</span><span class="arrow">→</span></div>
      </a>`).join('');

    const heroEyebrow = isBeginner
      ? '李航《统计学习方法》第 2 版 · 零基础友好的交互笔记'
      : '李航《统计学习方法》第 2 版 · 非官方交互笔记';
    const heroDek = isBeginner
      ? '公式看不懂没关系。每章先用<strong>大白话</strong>讲清直觉，再用一个可以<strong>亲手拖动</strong>的实验把它变具体；严格的公式与推导收在可展开的「完整版」里，想深入时再打开。'
      : '不满足于把公式抄一遍：每一章都配一个可以<strong>亲手拖动</strong>的实验——训练感知机、切换 SVM 核、看 EM 的椭圆如何收敛、在 CRF 的格上解码。读一点，动一点，再自测一点。';
    const primaryHref = isBeginner && doneSet.size === 0 ? '#/start' : `#/ch/${nextCh.n}`;
    const primaryLabel = isBeginner && doneSet.size === 0 ? '先上 5 分钟预备课' : (doneSet.size ? '继续学习' : '开始第一章');
    const secondaryHref = isBeginner ? '#/glossary' : '#/exam';
    const secondaryLabel = isBeginner ? '遇到术语就来查' : '试试结业测验';

    const starterStrip = isBeginner ? `
      <section class="starter-strip">
        <div class="starter-head">
          <span class="section-kicker">FIRST TIME?</span>
          <p>第一次来，按这个顺序走最轻松：</p>
        </div>
        <div class="starter-grid">
          <a class="starter-card" href="#/start">
            <b>01</b>
            <div><strong>5 分钟预备课</strong><span>模型、参数、损失是什么，先弄懂这三个词</span></div>
            <i class="arrow">→</i>
          </a>
          <a class="starter-card" href="#/ch/1">
            <b>02</b>
            <div><strong>第 1 章 概论</strong><span>用最少的公式建立整本书的地图</span></div>
            <i class="arrow">→</i>
          </a>
          <a class="starter-card" href="#/ch/2">
            <b>03</b>
            <div><strong>第 2 章 感知机</strong><span>亲手调一条直线，第一次体会“训练”</span></div>
            <i class="arrow">→</i>
          </a>
        </div>
      </section>` : '';

    view.innerHTML = `
      <section class="home-hero">
        <div>
          <div class="eyebrow">${heroEyebrow}</div>
          <h1 class="hero-title">
            <span class="title-line">统计学习</span>
            <span class="title-line"><span class="accent">方法</span></span>
            <span class="title-small">从直觉到公式的十二堂交互课</span>
          </h1>
          <p class="hero-dek">${heroDek}</p>
          <div class="hero-actions">
            <a class="btn btn--primary" href="${primaryHref}">${primaryLabel} →</a>
            <a class="btn" href="${secondaryHref}">${secondaryLabel}</a>
          </div>
          <div class="hero-stats">
            <div class="hero-stat"><b>12</b><span>章节</span></div>
            <div class="hero-stat"><b>12</b><span>交互实验</span></div>
            <div class="hero-stat"><b>${totalQuiz}</b><span>自测题库</span></div>
            <div class="hero-stat"><b>${isBeginner ? '0 门槛' : '≈3h'}</b><span>${isBeginner ? '入门模式' : '完整体验'}</span></div>
          </div>
        </div>
        <div class="hero-art">
          <div class="hero-float hero-float--one"><b>训练误差 ↓</b><br>测试误差 <span class="spark">先降后升</span></div>
          <div class="hero-float hero-float--two">SVM · 间隔 = <b>2 / ‖w‖</b></div>
          <div class="hero-sheet">
            <div class="hero-sheet-head"><span>STATISTICAL LEARNING</span><b>CH.02</b></div>
            <svg class="hero-svg" viewBox="0 0 360 250" aria-hidden="true">
              <line x1="20" y1="230" x2="340" y2="230" stroke="var(--line)" stroke-width="1"/>
              <line x1="30" y1="14" x2="30" y2="240" stroke="var(--line)" stroke-width="1"/>
              ${heroPoints()}
              <g class="hero-boundary">
                <line x1="20" y1="186" x2="340" y2="66" stroke="var(--chart-red)" stroke-width="2.4"/>
                <line x1="20" y1="150" x2="316" y2="40" stroke="var(--chart-gold)" stroke-width="1.2" stroke-dasharray="5 5"/>
                <line x1="48" y1="238" x2="340" y2="110" stroke="var(--chart-gold)" stroke-width="1.2" stroke-dasharray="5 5"/>
              </g>
              <circle cx="252" cy="214" r="10" fill="none" stroke="var(--chart-teal)" stroke-width="1.5"/>
              <circle cx="126" cy="74" r="10" fill="none" stroke="var(--chart-teal)" stroke-width="1.5"/>
            </svg>
            <div class="hero-formula">f(x) = sign(w·x + b)<small>感知机 · 一个超平面把空间分成两半</small></div>
            <div class="hero-sheet-foot"><span>交互实验 · 可拖动</span><span class="mini-dots"><i></i><i></i><i></i></span></div>
          </div>
        </div>
      </section>

      ${starterStrip}

      <section class="home-section">
        <div class="home-section-head">
          <div>
            <div class="section-kicker">CHAPTER MAP</div>
            <h2 class="section-title">十二个章节，一条从易到难的路线</h2>
          </div>
          <p class="section-note">按“基础 → 模型 → 进阶 → 总结”组织。每一章都可以独立阅读，也可以顺着走完。</p>
        </div>
        <div class="part-tabs" id="partTabs">
          <button class="part-tab is-active" data-part="全部">全部</button>
          ${SL.book.parts.map((p) => `<button class="part-tab" data-part="${p.key}">${p.key} · ${p.range}</button>`).join('')}
        </div>
        <div class="chapter-grid" id="chapterGrid">${cards}</div>
      </section>

      <section class="home-section">
        <div class="home-section-head">
          <div>
            <div class="section-kicker">HOW TO USE</div>
            <h2 class="section-title">三个步骤，一个循环</h2>
          </div>
          <p class="section-note">${isBeginner ? '入门模式下，每章的顺序是：先看人话导读 → 玩实验 → 读三分钟笔记。公式收在「完整版」里。' : '建议每章 15–20 分钟：先读要点，再玩实验，最后做题。做题全对会自动计入进度。'}</p>
        </div>
        <div class="how-grid">
          <div class="how-item"><div class="how-num">01</div><h3>${isBeginner ? '先看人话导读' : '读要点'}</h3><p>${isBeginner ? '每章开头有一句话总结、生活类比、必记的 3 件事和符号小抄。看不懂公式时，先回到这一页。' : '每章把核心公式、假设与结论压缩成几屏；推导放在可展开的折叠块里，按需要展开。'}</p></div>
          <div class="how-item"><div class="how-num">02</div><h3>动手拖</h3><p>把参数拖到极端值，观察模型如何“坏掉”。实验前面有“实验怎么玩”的三步指引，照着做就行。</p></div>
          <div class="how-item"><div class="how-num">03</div><h3>做自测</h3><p>${isBeginner ? '入门模式每章一道无公式的小测，答对自动打勾；想挑战更多，随时切到完整模式。' : '每章两道概念题，选错会给出解释。全部答对自动打勾，进度保存在本地浏览器。'}</p></div>
        </div>
      </section>

      <section class="home-quote">
        <div class="home-quote-mark">“</div>
        <div>
          <blockquote>从数据中归纳规律，用模型做预测与决策——统计学习关心的不是记忆，而是泛化。</blockquote>
          <cite>本书主线 · 第 1 章</cite>
        </div>
      </section>
    `;

    const tabs = SL.qsa('#partTabs .part-tab', view);
    const cardsEls = SL.qsa('#chapterGrid .chapter-card', view);
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        const part = tab.dataset.part;
        cardsEls.forEach((card) => {
          card.classList.toggle('is-hidden', part !== '全部' && card.dataset.part !== part);
        });
      });
    });
  }

  /* ---------------- 章节 ---------------- */
  function renderQuiz(chapter, meta) {
    const m = meta || {};
    return `
      <div class="quiz-head">
        <div>
          <div class="quiz-kicker">${m.kicker || 'SELF CHECK'}</div>
          <h2 class="quiz-title">${m.title || '本章自测'}</h2>
        </div>
        <span class="quiz-score" id="quizScore">答对 0 / ${chapter.quiz.length}</span>
      </div>
      <div class="quiz-list">
        ${chapter.quiz.map((q, qi) => `
          <div class="q-card" data-q="${qi}">
            <div class="q-num">Q${qi + 1}</div>
            <p class="q-text">${q.q}</p>
            <div class="q-options">
              ${q.options.map((opt, oi) => `
                <button class="q-option" data-q="${qi}" data-o="${oi}">
                  <span class="opt-mark">${'ABC'[oi]}</span><span>${opt}</span>
                </button>`).join('')}
            </div>
            <div class="q-feedback" hidden></div>
          </div>`).join('')}
      </div>`;
  }

  function bindQuiz(chapter) {
    const correct = new Set();
    const scoreEl = SL.qs('#quizScore');
    const cards = SL.qsa('.q-card', view);

    function updateScore() {
      if (scoreEl) scoreEl.textContent = `答对 ${correct.size} / ${chapter.quiz.length}`;
      if (correct.size === chapter.quiz.length && !doneSet.has(chapter.n)) {
        markDone(chapter.n, true);
      }
    }
    updateScore();

    cards.forEach((card) => {
      const qi = Number(card.dataset.q);
      const q = chapter.quiz[qi];
      const feedback = SL.qs('.q-feedback', card);
      SL.qsa('.q-option', card).forEach((btn) => {
        btn.addEventListener('click', () => {
          if (correct.has(qi)) return;
          const oi = Number(btn.dataset.o);
          if (oi === q.answer) {
            correct.add(qi);
            card.classList.add('is-correct');
            btn.classList.add('is-correct');
            SL.qsa('.q-option', card).forEach((b) => { b.disabled = true; });
            feedback.hidden = false;
            feedback.classList.remove('is-wrong');
            feedback.innerHTML = `<b>答对了。</b>${q.explain}`;
            updateScore();
          } else {
            btn.classList.add('is-wrong');
            btn.disabled = true;
            feedback.hidden = false;
            feedback.classList.add('is-wrong');
            feedback.innerHTML = learningMode === 'beginner'
              ? '<b>还不对。</b>回到上面的“三分钟读懂”或实验里找线索，再试一次。'
              : '<b>还不对。</b>回到本节的公式或实验里找线索，再试一次。';
          }
        });
      });
    });
  }

  function mountLabs(root) {
    SL.qsa('.lab[data-demo]', root).forEach((lab) => {
      const key = lab.dataset.demo;
      const kicker = lab.dataset.kicker || 'LAB';
      const title = lab.dataset.title || '';
      const prompt = lab.dataset.prompt || '';
      lab.innerHTML = `
        <header class="lab-head">
          <div class="lab-head-main">
            <span class="lab-kicker">${kicker}</span>
            <h3 class="lab-title">${title}</h3>
          </div>
          <div class="lab-badge"><span class="live-dot"></span>交互实验</div>
        </header>
        <div class="lab-stage"></div>
        <footer class="lab-foot">${prompt}</footer>`;
      const stage = SL.qs('.lab-stage', lab);
      const fn = SL.registry[key];
      if (!fn) {
        stage.innerHTML = `<p style="font-size:12px;color:var(--danger)">实验加载失败：未找到 ${SL.esc(key)}</p>`;
        return;
      }
      try {
        const cleanup = fn(stage);
        if (typeof cleanup === 'function') cleanups.push(cleanup);
      } catch (err) {
        console.error('lab error', key, err);
        stage.innerHTML = `<p style="font-size:12px;color:var(--danger)">实验运行出错：${SL.esc(err.message)}</p>`;
      }
    });
  }

  function buildBeginnerBlock(chapter) {
    const b = SL.beginner[chapter.id];
    if (!b) return null;
    if (typeof b.quiz === 'undefined') return null;
    const tpl = document.createElement('template');
    tpl.innerHTML = chapter.body;
    const lab = tpl.content.querySelector('.lab');
    if (lab) lab.remove();
    const fullBody = tpl.innerHTML;

    const must = b.mustKnow.map((t, i) => `
      <li><span class="bp-num">${i + 1}</span><p>${t}</p></li>`).join('');
    const symbols = b.symbols.map(([s, t]) => `
      <div class="sym-row"><code>${s}</code><span>${t}</span></div>`).join('');
    const steps = b.labSteps.map((t) => `<li>${t}</li>`).join('');
    const notes = b.notes.map((n, i) => `
      <div class="bp-note-item">
        <h4><span>0${i + 1}</span>${n.h}</h4>
        <p>${n.p}</p>
      </div>`).join('');

    const html = `
      <div class="bp-wrap">
        <div class="bp-banner">
          <span class="mode-badge">入门模式</span>
          <span>本该公式的地方，先用大白话和实验顶上。</span>
          <button class="text-btn" data-switch-mode="full">切换到完整版 ↗</button>
        </div>

        <section class="bp-hero">
          <span class="bp-kicker">一句话说清</span>
          <p class="bp-one">${b.oneLine}</p>
        </section>

        <section class="bp-analogy">
          <span class="bp-kicker">生活类比 · ${b.analogyTitle}</span>
          <p>${b.analogy}</p>
        </section>

        <section class="bp-section">
          <div class="bp-section-head">
            <span class="bp-kicker">ONLY 3 THINGS</span>
            <h3>先记住这 3 件事</h3>
          </div>
          <ol class="bp-must">${must}</ol>
        </section>

        <div class="bp-columns">
          <section class="bp-section bp-symbols">
            <div class="bp-section-head">
              <span class="bp-kicker">SYMBOL CHEAT SHEET</span>
              <h3>符号小抄</h3>
            </div>
            <div class="sym-list">${symbols}</div>
          </section>
          <section class="bp-section bp-steps">
            <div class="bp-section-head">
              <span class="bp-kicker">GUIDED LAB</span>
              <h3>实验怎么玩</h3>
            </div>
            <ol class="bp-steps-list">${steps}</ol>
            <p class="bp-tip">别怕调坏参数，所有实验都可以重置或重新生成数据。</p>
          </section>
        </div>

        <div class="beginner-lab" id="beginnerLabSlot"></div>

        <section class="bp-section bp-notes">
          <div class="bp-section-head">
            <span class="bp-kicker">3-MINUTE READ</span>
            <h3>三分钟读懂</h3>
          </div>
          ${notes}
        </section>

        <div class="beginner-upgrade">
          <div>
            <b>想看公式和严格定义？</b>
            <span>完整版包含推导、定理和两道进阶自测；切换后随时可以切回来。</span>
          </div>
          <button class="btn btn--primary btn--small" data-switch-mode="full">切换到完整版 →</button>
        </div>

        <details class="full-body-details">
          <summary>展开完整版讲解（公式 / 推导 / 严格定义）</summary>
          <div class="chapter-body">${fullBody}</div>
        </details>
      </div>`;
    return { html, lab, quiz: b.quiz };
  }

  function renderChapter(num) {
    const idx = SL.chapters.findIndex((c) => c.n === num);
    if (idx < 0) { location.hash = '#/'; return; }
    const chapter = SL.chapters[idx];
    const prev = SL.chapters[idx - 1];
    const next = SL.chapters[idx + 1];
    const beginner = learningMode === 'beginner' ? buildBeginnerBlock(chapter) : null;
    const isBeginner = !!beginner;
    const bodyHtml = isBeginner ? beginner.html : chapter.body;
    const quizItems = isBeginner ? [beginner.quiz] : chapter.quiz;
    const quizChapter = { ...chapter, quiz: quizItems };
    view.className = 'view';
    setCrumbs(['目录', chapter.part, chapter.title]);
    document.title = `第 ${chapter.n} 章 · ${chapter.title} — 统计学习方法`;

    view.innerHTML = `
      <article class="page-enter">
        <header class="chapter-head" data-num="${String(chapter.n).padStart(2, '0')}">
          <div class="chapter-kicker"><span class="dot"></span>第 ${String(chapter.n).padStart(2, '0')} 章 · ${chapter.part}</div>
          <h1 class="chapter-title">${chapter.title}<span class="en">${chapter.en}</span></h1>
          <p class="chapter-lead">${chapter.short}</p>
          <div class="chapter-meta">
            ${isBeginner ? '<span class="tag tag--accent">入门模式</span>' : ''}
            ${chapter.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
            <span class="tag">实验：${chapter.labName}</span>
            <span class="meta-time">约 ${chapter.minutes} 分钟</span>
          </div>
        </header>
        <div class="chapter-body ${isBeginner ? 'chapter-body--beginner' : ''}">${bodyHtml}</div>
        <section class="quiz-section">${renderQuiz(quizChapter, isBeginner ? { title: '入门小测', kicker: 'QUICK CHECK' } : null)}</section>
        <div class="chapter-actions">
          <button class="btn btn--primary" id="completeBtn">${doneSet.has(chapter.n) ? '取消完成标记' : '标记本章完成'}</button>
          <span class="complete-note ${doneSet.has(chapter.n) ? 'is-done' : ''}" id="completeNote">
            ${doneSet.has(chapter.n) ? '<span class="seal">✓</span> 已标记为掌握' : `<span class="seal">·</span> ${isBeginner ? '答对入门小测后自动标记，也可以手动确认' : '完成自测后自动标记，也可以手动确认'}`}
          </span>
          ${isBeginner ? '' : '<button class="btn btn--ghost btn--small" data-switch-mode="beginner">切回入门模式</button>'}
        </div>
        <nav class="chapter-nav-bottom">
          ${prev ? `<a class="chapter-nav-card" href="#/ch/${prev.n}"><small>← 上一章</small><b>${prev.title}</b><span>${prev.part}</span></a>` : '<span class="chapter-nav-card is-empty"></span>'}
          ${next ? `<a class="chapter-nav-card chapter-nav-card--next" href="#/ch/${next.n}"><small>下一章 →</small><b>${next.title}</b><span>${next.part}</span></a>` : '<a class="chapter-nav-card chapter-nav-card--next" href="#/exam"><small>下一步 →</small><b>结业测验</b><span>检验全书掌握程度</span></a>'}
        </nav>
      </article>`;

    if (isBeginner && beginner.lab) {
      const slot = SL.qs('#beginnerLabSlot', view);
      if (slot) slot.appendChild(beginner.lab);
    }
    mountLabs(view);
    SL.renderMath(view);
    bindQuiz(quizChapter);

    SL.qs('#completeBtn').addEventListener('click', () => markDone(chapter.n, !doneSet.has(chapter.n)));
  }

  /* ---------------- 预备课 ---------------- */
  function renderStart() {
    view.className = 'view';
    setCrumbs(['开始之前', '预备课']);
    document.title = '5 分钟预备课 — 统计学习方法';

    const cards = [
      { n: '01', t: '样本、特征、标签', p: '一行数据就是一个样本；描述它的各个属性是特征；想预测的答案是标签。', e: '一套房：面积 89㎡、房龄 5 年 → 售价 300 万。' },
      { n: '02', t: '模型 = 一个函数', p: '给输入，吐出预测。它通常带一些可调的“旋钮”。', e: '房价 ≈ w × 面积 + b。' },
      { n: '03', t: '参数 = 旋钮', p: '参数不是人手工算出来的，而是让机器根据数据调出来的。', e: 'w 是斜率，b 是截距。' },
      { n: '04', t: '损失 = 打分', p: '损失衡量预测和答案差多少，越小越好。所有“训练”都在让损失变小。', e: '预测 320 万，真实 300 万，差了 20 万。' },
      { n: '05', t: '泛化 = 用新题考试', p: '训练数据上表现好不代表学会了；要在没见过的数据上考它。', e: '把数据分成训练集和测试集。' },
      { n: '06', t: '概率 = 0 到 1 的置信度', p: '很多模型输出的不是硬答案，而是“有多大把握”。', e: 'P(下雨) = 0.8。' }
    ];

    view.innerHTML = `
      <article class="prep-page page-enter">
        <header class="chapter-head prep-head" data-num="00">
          <div class="chapter-kicker"><span class="dot"></span>开始之前 · 预备课</div>
          <h1 class="chapter-title">5 分钟预备课<span class="en">Zero-Prerequisite Warm-up</span></h1>
          <p class="chapter-lead">这本书里的公式看起来吓人，但大多数只做三件事：<strong>把特征加起来</strong>、<strong>算一个误差</strong>、<strong>再调整参数</strong>。先花五分钟把这三件事变成直觉，后面会轻松很多。</p>
          <div class="chapter-meta">
            <span class="tag tag--accent">不需要高数</span>
            <span class="tag">不需要编程</span>
            <span class="tag">只用滑轮和直觉</span>
            <span class="meta-time">约 5 分钟</span>
          </div>
        </header>

        <aside class="callout callout--key">
          <span class="callout-label">先放下焦虑</span>
          <p>看不懂一个公式时，不要逐字翻译它。先问三个问题：<strong>它输入什么？输出什么？想让什么变小？</strong>能回答这三个问题，就足够开始学了。</p>
        </aside>

        <h2 class="prep-h2"><span class="h-num">A</span>六个词，先混个脸熟</h2>
        <div class="prep-grid">
          ${cards.map((c) => `
            <div class="prep-card">
              <span class="prep-num">${c.n}</span>
              <h3>${c.t}</h3>
              <p>${c.p}</p>
              <div class="prep-eg">${c.e}</div>
            </div>`).join('')}
        </div>

        <h2 class="prep-h2"><span class="h-num">B</span>先动手：什么是模型、参数和损失？</h2>
        <p>下面有 18 个数据点。红色直线就是“模型” <code>y = w·x + b</code>；两个滑块就是“参数” w 和 b；所有点到直线的竖直距离的平均平方，就是“损失”。</p>
        <p>先随便拖一拖，感受损失怎么变；然后点“让机器自己调”，看它如何一步步找到更好的位置。</p>

        <div class="lab" data-demo="warmup" data-kicker="WARM UP" data-title="模型、参数与损失：拖动两条旋钮" data-prompt="损失变小的过程就是“训练”。注意：机器不需要知道你的直觉，它只是沿着让损失下降的方向小步走。"></div>

        <h2 class="prep-h2"><span class="h-num">C</span>怎么读一个公式</h2>
        <p>遇到不认识的符号，回到这张表。它覆盖了本书九成以上的记号。</p>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>符号</th><th>怎么读</th><th>例子</th></tr></thead>
            <tbody>
              <tr><td><code>f(x)</code></td><td>给输入 x，模型吐出一个预测</td><td>输入面积，输出预测房价</td></tr>
              <tr><td><code>Σ</code></td><td>把后面的一串东西加起来</td><td>把 100 个样本的误差加起来</td></tr>
              <tr><td><code>P(A|B)</code></td><td>已知 B 发生时，A 的概率</td><td>已知“中奖”这个词，它是垃圾邮件的概率</td></tr>
              <tr><td><code>argmax</code></td><td>哪个选项让后面最大，就选哪个</td><td>哪个类别的后验概率最大就判哪类</td></tr>
              <tr><td><code>w, b, θ</code></td><td>可以调的旋钮（参数）</td><td>直线的斜率与截距</td></tr>
              <tr><td><code>ŷ</code></td><td>模型的估计值（帽子读作 hat）</td><td>ŷ = 320 万</td></tr>
              <tr><td><code>log</code></td><td>把乘法变成加法的工具</td><td>把很多概率相乘变成相加</td></tr>
              <tr><td><code>∝</code></td><td>正比于：只差一个常数倍</td><td>后验 ∝ 先验 × 似然</td></tr>
            </tbody>
          </table>
        </div>

        <aside class="callout callout--teal">
          <span class="callout-label">下一步</span>
          <p>如果上面这些你都点头了，直接进入第 1 章。中途遇到陌生术语，左边「术语表」随查随用；每章觉得太浅，再切到完整版看公式。</p>
        </aside>

        <div class="prep-cta">
          <a class="btn btn--primary" href="#/ch/1">进入第 1 章 概论 →</a>
          <a class="btn" href="#/glossary">打开术语表</a>
        </div>
      </article>`;

    mountLabs(view);
    SL.renderMath(view);
  }

  /* ---------------- 术语表 ---------------- */
  function renderGlossary() {
    view.className = 'view';
    setCrumbs(['参考', '术语表']);
    document.title = '术语表 — 统计学习方法';
    const groups = [];
    SL.glossary.forEach((item) => {
      let g = groups.find((x) => x.name === item.group);
      if (!g) { g = { name: item.group, items: [] }; groups.push(g); }
      g.items.push(item);
    });

    view.innerHTML = `
      <article class="glossary-page page-enter">
        <header class="chapter-head glossary-head" data-num="AZ">
          <div class="chapter-kicker"><span class="dot"></span>随手参考 · 术语表</div>
          <h1 class="chapter-title">术语表<span class="en">Glossary</span></h1>
          <p class="chapter-lead">用大白话解释书里会反复出现的词。右边搜索框可以按关键词过滤；每个词都配了一个生活化的例子。</p>
          <div class="chapter-meta">
            <span class="tag">${SL.glossary.length} 个术语</span>
            <span class="tag">按主题分组</span>
          </div>
        </header>
        <div class="gloss-search">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
          <input type="search" id="glossSearch" placeholder="搜索术语，比如：过拟合、似然、核函数" aria-label="搜索术语">
        </div>
        <div id="glossList">
          ${groups.map((g) => `
            <section class="gloss-group" data-group="${g.name}">
              <h2 class="gloss-group-title">${g.name}</h2>
              <div class="gloss-grid">
                ${g.items.map((it) => `
                  <div class="gloss-card" data-search="${it.term} ${it.en} ${it.def} ${it.eg}">
                    <div class="gloss-term">${it.term}<span class="gloss-en">${it.en}</span></div>
                    <p class="gloss-def">${it.def}</p>
                    <p class="gloss-eg">${it.eg}</p>
                  </div>`).join('')}
              </div>
            </section>`).join('')}
        </div>
        <p class="gloss-empty" id="glossEmpty" hidden>没有匹配的术语，换个关键词试试。</p>
      </article>`;

    const input = SL.qs('#glossSearch', view);
    const cards = SL.qsa('.gloss-card', view);
    const emptyEl = SL.qs('#glossEmpty', view);
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach((card) => {
        const hit = !q || card.dataset.search.toLowerCase().includes(q);
        card.style.display = hit ? '' : 'none';
        if (hit) shown += 1;
      });
      SL.qsa('.gloss-group', view).forEach((group) => {
        const any = SL.qsa('.gloss-card', group).some((c) => c.style.display !== 'none');
        group.style.display = any ? '' : 'none';
      });
      emptyEl.hidden = shown > 0;
    });
  }

  /* ---------------- 结业测验 ---------------- */
  const exam = { questions: [], index: 0, answers: [], selected: null, finished: false };

  function buildExam() {
    const pool = [];
    SL.chapters.forEach((ch) => {
      ch.quiz.forEach((q) => pool.push({ ...q, chapter: `第 ${ch.n} 章 ${ch.title}` }));
    });
    SL.examExtra.forEach((q) => pool.push({ ...q, chapter: '综合' }));
    exam.questions = SL.shuffle(pool).slice(0, 8);
    exam.index = 0;
    exam.answers = new Array(exam.questions.length).fill(null);
    exam.selected = null;
    exam.finished = false;
  }

  function renderExam() {
    view.className = 'view';
    setCrumbs(['结业测验']);
    document.title = '结业测验 — 统计学习方法';
    const shell = document.createElement('div');
    shell.className = 'exam-shell page-enter';
    view.innerHTML = '';
    view.appendChild(shell);

    if (!exam.questions.length) buildExam();

    if (exam.finished) {
      const score = exam.answers.filter((a, i) => a === exam.questions[i].answer).length;
      if (state.examBest === null || score > state.examBest) {
        state.examBest = score;
        save();
      }
      const pct = Math.round((score / exam.questions.length) * 100);
      const verdict = score >= 8 ? '融会贯通' : score >= 6 ? '基础扎实' : score >= 4 ? '还需回看' : '建议从头再走一遍';
      shell.innerHTML = `
        <div class="exam-head">
          <div class="eyebrow">FINAL EXAM</div>
          <h1 class="exam-title">结业测验</h1>
          <p class="exam-sub">从全书自测题中随机抽取 8 道。答完后可逐题回看解析，也可以重考刷新成绩。</p>
        </div>
        <div class="exam-result">
          <div class="exam-score">${score}<small> / ${exam.questions.length}</small></div>
          <div class="exam-verdict">${verdict}</div>
          <p>正确率 ${pct}%${state.examBest !== null ? ` · 历史最好成绩 ${state.examBest} / ${exam.questions.length}` : ''}。错题对应章节在下方列出，右键点开可以直接跳回复习。</p>
          <div class="btn-row" style="justify-content:center">
            <button class="btn btn--primary" id="examRetake">重新抽题再考</button>
            <a class="btn" href="#/">回到首页</a>
          </div>
          <div class="exam-review">
            ${exam.questions.map((q, i) => {
              const ok = exam.answers[i] === q.answer;
              return `<div class="exam-review-item">
                <div class="review-q">Q${i + 1}. ${q.q}<span class="review-chapter">${q.chapter}</span></div>
                <div class="review-answer ${ok ? '' : 'is-wrong'}">你的答案：${exam.answers[i] === null ? '未作答' : q.options[exam.answers[i]]}　${ok ? '✓' : `✗　正确答案：${q.options[q.answer]}`}</div>
                <div class="review-explain">${q.explain}</div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      SL.qs('#examRetake', shell).addEventListener('click', () => { buildExam(); renderExam(); });
      SL.renderMath(shell);
      return;
    }

    const q = exam.questions[exam.index];
    const progress = (exam.index / exam.questions.length) * 100;
    shell.innerHTML = `
      <div class="exam-head">
        <div class="eyebrow">FINAL EXAM</div>
        <h1 class="exam-title">结业测验</h1>
        <p class="exam-sub">${learningMode === 'beginner'
          ? `共 ${exam.questions.length} 题，概念性较强。如果觉得吃力，先按章把入门模式走完再回来；交卷前不显示对错。`
          : `共 ${exam.questions.length} 题，覆盖全书重点概念。选择答案后进入下一题，交卷前不显示对错。`}</p>
        <div class="exam-progress"><span>${exam.index + 1} / ${exam.questions.length}</span><div class="exam-progress-track"><div class="exam-progress-fill" style="width:${progress}%"></div></div><span>${q.chapter}</span></div>
      </div>
      <div class="exam-question">
        <div class="exam-q-meta"><span>QUESTION ${exam.index + 1}</span><span>${q.chapter}</span></div>
        <p class="exam-q-text">${q.q}</p>
        <div class="exam-options">
          ${q.options.map((opt, oi) => `
            <button class="exam-option ${exam.answers[exam.index] === oi ? 'is-selected' : ''}" data-o="${oi}">
              <span class="opt-mark">${'ABCD'[oi]}</span><span>${opt}</span>
            </button>`).join('')}
        </div>
        <div class="exam-actions">
          <button class="exam-skip" id="examSkip">不确定，跳过</button>
          <button class="btn btn--primary" id="examNext" ${exam.answers[exam.index] === null ? 'disabled' : ''}>
            ${exam.index === exam.questions.length - 1 ? '交卷' : '下一题'} →
          </button>
        </div>
      </div>`;

    SL.qsa('.exam-option', shell).forEach((btn) => {
      btn.addEventListener('click', () => {
        exam.answers[exam.index] = Number(btn.dataset.o);
        SL.qsa('.exam-option', shell).forEach((b) => b.classList.toggle('is-selected', b === btn));
        SL.qs('#examNext', shell).disabled = false;
      });
    });
    SL.qs('#examSkip', shell).addEventListener('click', () => {
      if (exam.answers[exam.index] === null) exam.answers[exam.index] = null;
      goNextExam();
    });
    SL.qs('#examNext', shell).addEventListener('click', goNextExam);
    SL.renderMath(shell);
  }

  function goNextExam() {
    if (exam.index >= exam.questions.length - 1) {
      exam.finished = true;
      renderExam();
      window.scrollTo({ top: 0 });
      return;
    }
    exam.index += 1;
    renderExam();
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 路由 ---------------- */
  function cleanup() {
    cleanups.forEach((fn) => { try { fn(); } catch (err) { console.error(err); } });
    cleanups = [];
  }

  function route() {
    cleanup();
    document.body.classList.remove('nav-open');
    const hash = location.hash || '#/';
    const chMatch = hash.match(/^#\/ch\/(\d+)/);
    if (chMatch) {
      renderChapter(Number(chMatch[1]));
    } else if (hash.startsWith('#/start')) {
      renderStart();
    } else if (hash.startsWith('#/glossary')) {
      renderGlossary();
    } else if (hash.startsWith('#/exam')) {
      renderExam();
    } else {
      renderHome();
    }
    highlightNav();
    window.scrollTo({ top: 0 });
  }

  /* ---------------- 主题 ---------------- */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (err) { /* 忽略 */ }
    SL.emitTheme();
  }

  const savedTheme = (() => {
    try { return localStorage.getItem(THEME_KEY); } catch (err) { return null; }
  })();
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = savedTheme || (prefersDark ? 'dark' : 'light');

  SL.qs('#themeToggle').addEventListener('click', () => {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  /* ---------------- 入门 / 完整 模式 ---------------- */
  SL.qsa('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLearningMode(btn.dataset.mode));
  });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('[data-switch-mode]') : null;
    if (!btn) return;
    e.preventDefault();
    setLearningMode(btn.dataset.switchMode);
  });
  syncModeButtons();

  /* ---------------- 其他事件 ---------------- */
  SL.qs('#menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  SL.qs('#sidebarScrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  navSearch.addEventListener('input', () => filterNav(navSearch.value));
  navSearch.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { navSearch.value = ''; filterNav(''); navSearch.blur(); }
  });

  document.addEventListener('keydown', (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.body.classList.add('nav-open');
      navSearch.focus();
      return;
    }
    if (typing) return;
    if (e.key === '/' ) {
      e.preventDefault();
      document.body.classList.add('nav-open');
      navSearch.focus();
      return;
    }
    if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      const m = (location.hash || '').match(/^#\/ch\/(\d+)/);
      if (!m) return;
      const cur = Number(m[1]);
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const target = cur + dir;
      if (target >= 1 && target <= SL.chapters.length) location.hash = `#/ch/${target}`;
      e.preventDefault();
    }
  });

  window.addEventListener('hashchange', route);
  window.addEventListener('scroll', () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? (doc.scrollTop / max) * 100 : 0;
    if (scrollBar) scrollBar.style.width = pct + '%';
  }, { passive: true });

  renderNav();
  updateProgress();
  route();
})();
