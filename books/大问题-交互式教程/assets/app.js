(function (global) {
  "use strict";

  const BQ = global.BQ || {};
  const QUESTIONS = BQ.QUESTIONS || [];
  const LEXICON = BQ.LEXICON || [];
  const AXES = BQ.AXES || [];
  const PROFILES = BQ.THINKER_PROFILES || [];
  const TENSIONS = BQ.TENSIONS || [];

  const STATE_KEY = "bq-studio-state";
  const PROGRESS_KEY = "big-questions-progress";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stances: parsed.stances || {},
          dialogues: parsed.dialogues || {},
          notes: parsed.notes || {},
          checks: parsed.checks || {},
          done: Array.isArray(parsed.done) ? parsed.done : [],
          lastQ: parsed.lastQ || "q1"
        };
      }
    } catch (_) {}
    return { stances: {}, dialogues: {}, notes: {}, checks: {}, done: [], lastQ: "q1" };
  }

  const state = loadState();
  let currentView = "agora";
  let currentQId = QUESTIONS.some(q => q.id === state.lastQ) ? state.lastQ : "q1";
  let currentAct = 1;
  let previewQId = currentQId;
  let activeThinkerIdx = 0;
  let lexiconFilter = "all";
  let lexiconQuery = "";

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      localStorage.setItem(PROGRESS_KEY, JSON.stringify({ done: state.done }));
      localStorage.setItem("ib-last-book", "大问题-交互式教程");
    } catch (_) {}
  }

  function getQ(id) {
    return QUESTIONS.find(q => q.id === id) || QUESTIONS[0];
  }

  function getStanceObj(qId) {
    const q = getQ(qId);
    const sId = state.stances[qId];
    return q.stances.find(s => s.id === sId) || null;
  }

  function getActiveTensions() {
    return TENSIONS.filter(t => {
      const sA = state.stances[t.qA];
      const sB = state.stances[t.qB];
      return sA && sB && t.stancesA.includes(sA) && t.stancesB.includes(sB);
    });
  }

  function computeWorldviewVector() {
    const sums = { episteme: 0, ontology: 0, agency: 0, ethics: 0, society: 0 };
    let count = 0;
    QUESTIONS.forEach(q => {
      const st = getStanceObj(q.id);
      if (st && st.axes) {
        count++;
        AXES.forEach(a => {
          sums[a.key] += Number(st.axes[a.key] || 0);
        });
      }
    });
    const vec = {};
    AXES.forEach(a => {
      // Scale gently so 3-4 stances already yield expressive shape without saturating at 1
      vec[a.key] = count ? Math.max(-1, Math.min(1, sums[a.key] / Math.max(2.2, count * 0.55))) : 0;
    });
    return { vec, count };
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* ==================== THEME ==================== */
  const themeBtn = document.getElementById("themeToggleBtn");
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeBtn) themeBtn.textContent = theme === "dark" ? "☀ 昼思" : "☾ 夜思";
    try {
      localStorage.setItem("bq-theme", theme);
      localStorage.setItem("ib-theme", theme);
    } catch (_) {}
  }
  const initTheme = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(initTheme);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
      renderConstellation();
      if (currentView === "dossier") renderDossier();
    });
  }

  /* ==================== VIEW NAVIGATION ==================== */
  function setView(viewName, opts) {
    currentView = viewName;
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === `view-${viewName}`));
    document.querySelectorAll(".nav-pill").forEach(b => b.classList.toggle("active", b.dataset.view === viewName));

    if (viewName === "agora") {
      renderAgora();
    } else if (viewName === "stage") {
      if (opts && opts.qId) currentQId = opts.qId;
      if (opts && opts.act) currentAct = opts.act;
      state.lastQ = currentQId;
      saveState();
      renderStage();
    } else if (viewName === "dossier") {
      renderDossier();
    }
    if (!opts || opts.pushHash !== false) {
      const nextHash = viewName === "stage" ? `#${currentQId}` : (viewName === "dossier" ? "#dossier" : "#agora");
      if (location.hash !== nextHash) {
        try { history.replaceState(null, "", nextHash); } catch (_) { location.hash = nextHash; }
      }
    }
    if (window.IBBridge && typeof window.IBBridge.recordVisit === "function") {
      window.IBBridge.recordVisit();
    }
    updateGlobalBadges();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function applyHash() {
    const h = String(location.hash || "").replace(/^#\/?/, "");
    if (!h || h === "agora") {
      setView("agora", { pushHash: false });
      return;
    }
    if (h === "dossier") {
      setView("dossier", { pushHash: false });
      return;
    }
    const qMatch = h.match(/^q(\d+)$/i);
    if (qMatch) {
      const qId = `q${Number(qMatch[1])}`;
      if (QUESTIONS.some(q => q.id === qId)) {
        setView("stage", { qId, act: 1, pushHash: false });
        return;
      }
    }
    setView("agora", { pushHash: false });
  }
  window.addEventListener("hashchange", applyHash);

  function updateGlobalBadges() {
    const tensions = getActiveTensions();
    const badge = document.getElementById("tensionBadge");
    if (badge) {
      badge.textContent = String(tensions.length);
      badge.hidden = tensions.length === 0;
    }
  }

  document.querySelectorAll(".nav-pill").forEach(btn => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  document.getElementById("brandHomeBtn").addEventListener("click", () => setView("agora"));
  document.getElementById("openDossierFromHomeBtn").addEventListener("click", () => setView("dossier"));

  /* ==================== VIEW 1: AGORA & CONSTELLATION ==================== */
  function renderAgora() {
    const tensions = getActiveTensions();
    const stanceCount = Object.keys(state.stances).length;
    document.getElementById("homeDoneCount").textContent = String(state.done.length);
    document.getElementById("homeStanceCount").textContent = String(stanceCount);
    document.getElementById("homeTensionCount").textContent = String(tensions.length);

    const startBtn = document.getElementById("startJourneyBtn");
    const nextUndone = QUESTIONS.find(q => !state.done.includes(q.id));
    if (state.done.length === 0 && stanceCount === 0) {
      startBtn.textContent = "开始第一问：做哲学 →";
      startBtn.onclick = () => setView("stage", { qId: "q1", act: 1 });
    } else if (nextUndone) {
      startBtn.textContent = `继续探索 ${nextUndone.roman} · ${nextUndone.shortTitle} →`;
      startBtn.onclick = () => setView("stage", { qId: nextUndone.id, act: 1 });
    } else {
      startBtn.textContent = "十问走完 · 查看我的哲学档案 →";
      startBtn.onclick = () => setView("dossier");
    }

    renderPreviewCard(previewQId);
    renderConstellation();
    renderQuestionTiles();
  }

  function renderPreviewCard(qId) {
    previewQId = qId;
    const q = getQ(qId);
    const st = getStanceObj(qId);
    const isDone = state.done.includes(qId);

    document.getElementById("previewNum").textContent = `${q.roman} · ${q.shortTitle}（${q.chapterRef}）`;
    const statusEl = document.getElementById("previewStatus");
    statusEl.className = "preview-status" + (isDone ? " done" : (st ? " staked" : ""));
    statusEl.textContent = isDone ? "✓ 已完成" : (st ? `已表态：${st.tag}` : "未探索");

    document.getElementById("previewTitle").textContent = q.shortTitle + " · " + q.labName;
    document.getElementById("previewQuestion").textContent = q.bigQuestion;
    document.getElementById("previewLab").textContent = st ? `你的当前立场：${st.title}` : `交互实验：${q.labInstruction}`;
    document.getElementById("previewEnterBtn").onclick = () => setView("stage", { qId: q.id, act: 1 });
  }

  function renderConstellation() {
    const svg = document.getElementById("constellationSvg");
    if (!svg) return;
    const cx = 320, cy = 320, R = 224;
    const tensions = getActiveTensions();
    const pos = {};

    QUESTIONS.forEach((q, i) => {
      const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / QUESTIONS.length;
      pos[q.id] = {
        x: cx + R * Math.cos(angle),
        y: cy + R * Math.sin(angle),
        lx: cx + (R + 54) * Math.cos(angle),
        ly: cy + (R + 54) * Math.sin(angle),
        angle
      };
    });

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const ringStroke = isDark ? "#25344f" : "#cfd9e6";
    const faintStroke = isDark ? "#1a263c" : "#e2e9f2";
    const textMain = isDark ? "#edf2f8" : "#111827";
    const textMuted = isDark ? "#8ea0b8" : "#5a697d";
    const accent = isDark ? "#60a5fa" : "#1e3a8a";
    const synth = isDark ? "#2dd4bf" : "#0f766e";
    const tensionCol = isDark ? "#fbbf24" : "#d97706";
    const surface = isDark ? "#141e30" : "#ffffff";

    let html = `
      <defs>
        <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="115" fill="url(#centerGlow)"/>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${ringStroke}" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${R - 44}" fill="none" stroke="${faintStroke}" stroke-width="1" stroke-dasharray="4 6"/>
      <circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="${ringStroke}" stroke-width="1"/>
    `;

    // Subtle spokes from center to each question
    QUESTIONS.forEach(q => {
      const p = pos[q.id];
      const staked = Boolean(state.stances[q.id]);
      html += `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${staked ? accent : faintStroke}" stroke-width="${staked ? 1.4 : 1}" stroke-opacity="${staked ? 0.32 : 0.7}"/>`;
    });

    // Golden tension arcs between clashing stances
    tensions.forEach((t, idx) => {
      const a = pos[t.qA], b = pos[t.qB];
      if (!a || !b) return;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      // Pull control point slightly toward center for graceful chord curve
      const ctrlX = midX * 0.52 + cx * 0.48;
      const ctrlY = midY * 0.52 + cy * 0.48;
      const pathD = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      html += `
        <path d="${pathD}" fill="none" stroke="transparent" stroke-width="16" class="c-arc-hit" data-tension-id="${t.id}" role="button" tabindex="0" aria-label="查看张力：${esc(t.title)}"/>
        <path d="${pathD}" fill="none" stroke="${tensionCol}" stroke-width="2.6" stroke-dasharray="7 5" class="c-arc-visible"/>
      `;
    });

    // Center Worldview Orb
    const stanceNum = Object.keys(state.stances).length;
    html += `
      <g id="centerOrbGroup" style="cursor:pointer;" role="button" tabindex="0" aria-label="进入个人哲学档案">
        <circle cx="${cx}" cy="${cy}" r="58" fill="${surface}" stroke="${tensions.length ? tensionCol : accent}" stroke-width="2.2"/>
        <text x="${cx}" y="${cy - 10}" text-anchor="middle" fill="${textMuted}" font-size="11.5" font-weight="600">我的世界观</text>
        <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="${textMain}" font-family="Georgia, serif" font-size="20" font-weight="700">${stanceNum} / 10</text>
        <text x="${cx}" y="${cy + 31}" text-anchor="middle" fill="${tensions.length ? tensionCol : accent}" font-size="11" font-weight="700">${tensions.length ? `⚡ ${tensions.length} 条张力` : "点击检视档案"}</text>
      </g>
    `;

    // 10 Question Nodes
    QUESTIONS.forEach(q => {
      const p = pos[q.id];
      const isDone = state.done.includes(q.id);
      const st = getStanceObj(q.id);
      const isPreview = previewQId === q.id;
      const inTension = tensions.some(t => t.qA === q.id || t.qB === q.id);

      const nodeFill = isDone ? synth : (st ? accent : surface);
      const nodeStroke = inTension ? tensionCol : (isDone ? synth : (st ? accent : ringStroke));
      const numColor = (isDone || st) ? (isDark ? "#0a101d" : "#ffffff") : textMain;

      html += `
        <g class="c-node" data-qid="${q.id}" role="button" tabindex="0" aria-label="${q.roman} ${esc(q.shortTitle)}：${esc(q.bigQuestion)}">
          ${isPreview ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="31" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.7"/>` : ""}
          <circle class="c-node-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="23" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="${inTension ? 3 : 2}"/>
          <text x="${p.x.toFixed(1)}" y="${(p.y + 5).toFixed(1)}" text-anchor="middle" fill="${numColor}" font-family="Georgia, serif" font-size="14" font-weight="700">${q.roman}</text>
          <text x="${p.lx.toFixed(1)}" y="${(p.ly + 4).toFixed(1)}" text-anchor="middle" fill="${textMain}" font-size="13" font-weight="700">${esc(q.shortTitle)}</text>
        </g>
      `;
    });

    svg.innerHTML = html;

    svg.querySelectorAll(".c-node").forEach(node => {
      const qid = node.getAttribute("data-qid");
      node.addEventListener("mouseenter", () => {
        renderPreviewCard(qid);
      });
      node.addEventListener("click", () => {
        setView("stage", { qId: qid, act: 1 });
      });
      node.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setView("stage", { qId: qid, act: 1 });
        }
      });
    });

    svg.querySelectorAll(".c-arc-hit").forEach(arc => {
      const tid = arc.getAttribute("data-tension-id");
      arc.addEventListener("click", () => openTensionModal(tid));
    });

    const orb = svg.querySelector("#centerOrbGroup");
    if (orb) {
      orb.addEventListener("click", () => setView("dossier"));
    }
  }

  function renderQuestionTiles() {
    const wrap = document.getElementById("questionTiles");
    if (!wrap) return;
    const tensions = getActiveTensions();
    wrap.innerHTML = QUESTIONS.map(q => {
      const isDone = state.done.includes(q.id);
      const st = getStanceObj(q.id);
      const hasT = tensions.some(t => t.qA === q.id || t.qB === q.id);
      return `
        <button type="button" class="q-tile ${isDone ? "done" : ""} ${hasT ? "has-tension" : ""}" data-q="${q.id}">
          <div class="q-tile-top">
            <span>${q.roman} · ${String(QUESTIONS.indexOf(q) + 1).padStart(2, "0")}</span>
            <span>${isDone ? "✓ 已完成" : (hasT ? "⚡ 有张力" : "")}</span>
          </div>
          <div class="q-tile-title">${esc(q.shortTitle)}</div>
          <div class="q-tile-hook">${esc(q.labName)}</div>
          <div class="q-tile-stance">${st ? esc(st.tag) : "尚未立下立场"}</div>
        </button>
      `;
    }).join("");

    wrap.querySelectorAll("[data-q]").forEach(btn => {
      btn.addEventListener("click", () => setView("stage", { qId: btn.dataset.q, act: 1 }));
    });
  }

  /* ==================== VIEW 2: THREE-ACT STAGE ==================== */
  function renderStage() {
    const q = getQ(currentQId);
    const qIdx = QUESTIONS.findIndex(item => item.id === currentQId);
    const st = getStanceObj(currentQId);
    const dlg = state.dialogues[currentQId];
    const isDone = state.done.includes(currentQId);

    // Top 10-question rail
    const rail = document.getElementById("stageRail");
    rail.innerHTML = QUESTIONS.map(item => {
      const done = state.done.includes(item.id);
      const staked = Boolean(state.stances[item.id]);
      return `
        <button type="button" class="rail-btn ${item.id === currentQId ? "active" : ""} ${done ? "done" : (staked ? "staked" : "")}" data-rq="${item.id}">
          <span class="rail-dot" aria-hidden="true"></span>
          <span>${item.roman} · ${esc(item.shortTitle)}</span>
        </button>
      `;
    }).join("");
    rail.querySelectorAll("[data-rq]").forEach(b => {
      b.addEventListener("click", () => {
        currentQId = b.dataset.rq;
        currentAct = 1;
        activeThinkerIdx = 0;
        state.lastQ = currentQId;
        saveState();
        renderStage();
      });
    });

    // Header
    document.getElementById("stageRoman").textContent = q.roman;
    document.getElementById("stageTopic").textContent = q.shortTitle;
    document.getElementById("stageChapterRef").textContent = q.chapterRef;
    document.getElementById("stageBigQuestion").textContent = q.bigQuestion;
    document.getElementById("stageSubtitle").textContent = q.subtitle;
    const introEl = document.getElementById("stageIntro");
    if (introEl) {
      introEl.textContent = q.intro || "";
      introEl.hidden = !q.intro;
    }

    const pill = document.getElementById("stageStancePill");
    const pillText = document.getElementById("stageStanceText");
    pill.classList.toggle("has-stance", Boolean(st));
    pillText.textContent = st ? `${st.tag} · ${st.title}` : "尚未表态 · 请先在第一幕动手实验";

    // Act checks
    document.getElementById("actCheck1").textContent = st ? "✓" : "";
    document.getElementById("actCheck2").textContent = dlg ? "✓" : "";
    document.getElementById("actCheck3").textContent = isDone ? "✓" : "";

    // Stage Tension Alert if this question participates in any active tension
    renderStageTensionAlert(currentQId);

    // Activate selected Act tab & panel
    setAct(currentAct, true);

    // Render Act 1
    document.getElementById("labTitle").textContent = q.labName;
    document.getElementById("labInstruction").textContent = q.labInstruction;
    BQ.mountLab(q.id, document.getElementById("labMount"));
    renderStageRefit(q);
    renderStanceOptions(q);

    // Render Act 2
    renderSocraticDialogue(q);

    // Render Act 3
    renderAct3(q, qIdx);
  }

  /* ==================== REFIT: 先猜后做 / 核心命题 / 灰区 / 教练追问 ==================== */
  function renderStageRefit(q) {
    const pred = document.getElementById("stagePredict");
    if (pred) {
      if (q.predict) {
        pred.innerHTML = '<div class="predict-prompt"><span class="pp-label">先猜后做</span><p>' + esc(q.predict) + "</p></div>";
        pred.hidden = false;
      } else {
        pred.innerHTML = "";
        pred.hidden = true;
      }
    }
    const cards = document.getElementById("stageCards");
    if (cards) {
      let html = "";
      if (q.coach) {
        html += '<div class="lab-callout coach-callout"><strong>教练追问：</strong>' + esc(q.coach) + "</div>";
      }
      if (q.keyThesis) {
        html += '<div class="key-thesis"><span class="kt-label">本问核心命题</span><p>' + esc(q.keyThesis) + "</p></div>";
      }
      if (q.greyCase) {
        html += '<div class="grey-case"><span class="gc-label">' + esc(q.greyCase.label || "灰区案例") + "</span>" +
          "<p><b>情形：</b>" + esc(q.greyCase.situation) + "</p>" +
          "<p><b>难点：</b>" + esc(q.greyCase.hard) + "</p>" +
          "<p><b>判准怎么拉扯：</b>" + esc(q.greyCase.tension) + "</p></div>";
      }
      if (q.provenance) {
        html += '<p class="provenance"><b>出处与口径：</b>' + esc(q.provenance) + "</p>";
      }
      cards.innerHTML = html;
      cards.hidden = !html;
    }
  }

  function renderStageTensionAlert(qId) {
    const box = document.getElementById("stageTensionAlert");
    const related = getActiveTensions().filter(t => t.qA === qId || t.qB === qId);
    if (!related.length) {
      box.hidden = true;
      return;
    }
    const t = related[0];
    const otherId = t.qA === qId ? t.qB : t.qA;
    const otherQ = getQ(otherId);
    box.hidden = false;
    box.innerHTML = `
      <div>
        <strong>⚡ 侦测到跨问题思想张力：${esc(t.title)}</strong><br>
        <span>你在本问的立场与你在「${otherQ.roman} · ${esc(otherQ.shortTitle)}」的立场正在碰撞。</span>
      </div>
      <button type="button" class="lab-btn-sm" id="inspectTensionInlineBtn">解剖此张力 →</button>
    `;
    document.getElementById("inspectTensionInlineBtn").addEventListener("click", () => openTensionModal(t.id));
  }

  function setAct(actNum, silent) {
    currentAct = actNum;
    [1, 2, 3].forEach(n => {
      const tab = document.getElementById(`actTab${n}`);
      const panel = document.getElementById(`actPanel${n}`);
      tab.classList.toggle("active", n === actNum);
      tab.setAttribute("aria-selected", n === actNum ? "true" : "false");
      panel.classList.toggle("active", n === actNum);
    });
    if (!silent && actNum === 2) {
      renderSocraticDialogue(getQ(currentQId));
    }
  }

  [1, 2, 3].forEach(n => {
    document.getElementById(`actTab${n}`).addEventListener("click", () => setAct(n));
  });

  function renderStanceOptions(q) {
    const wrap = document.getElementById("stanceOptions");
    const chosenId = state.stances[q.id];
    wrap.innerHTML = q.stances.map(s => `
      <button type="button" class="stance-card ${s.id === chosenId ? "selected" : ""}" data-sid="${s.id}">
        <span class="stance-card-tag">${esc(s.tag)}</span>
        <strong class="stance-card-title">${esc(s.title)}</strong>
        <span class="stance-card-desc">${esc(s.desc)}</span>
      </button>
    `).join("");

    const hint = document.getElementById("act1Hint");
    const toAct2 = document.getElementById("toAct2Btn");
    toAct2.disabled = !chosenId;
    hint.textContent = chosenId
      ? `已立下立场「${getStanceObj(q.id).tag}」——点击右侧进入苏格拉底反诘。`
      : "先挑一个你此刻最愿意辩护的立场；苏格拉底会针对它出招。";

    wrap.querySelectorAll("[data-sid]").forEach(btn => {
      btn.addEventListener("click", () => {
        const prev = state.stances[q.id];
        state.stances[q.id] = btn.dataset.sid;
        if (prev !== btn.dataset.sid) {
          delete state.dialogues[q.id];
        }
        saveState();
        updateGlobalBadges();
        renderStanceOptions(q);
        renderStageTensionAlert(q.id);
        const st = getStanceObj(q.id);
        const pill = document.getElementById("stageStancePill");
        pill.classList.add("has-stance");
        document.getElementById("stageStanceText").textContent = `${st.tag} · ${st.title}`;
        document.getElementById("actCheck1").textContent = "✓";
        document.getElementById("actCheck2").textContent = "";
      });
    });

    toAct2.onclick = () => setAct(2);
  }

  /* ==================== ACT 2: SOCRATIC DIALOGUE ==================== */
  function renderSocraticDialogue(q) {
    const st = getStanceObj(q.id);
    const threadEl = document.getElementById("socraticThread");
    const choicesEl = document.getElementById("socraticChoices");
    const challengerEl = document.getElementById("socraticChallenger");
    const avatarEl = document.getElementById("gadflyAvatar");

    if (!st) {
      avatarEl.textContent = "Σ";
      challengerEl.textContent = "苏格拉底在等你亮出立场";
      threadEl.innerHTML = `
        <div class="msg-bubble philosopher">
          <div class="msg-speaker">苏格拉底</div>
          <div>先别急着和我辩。你还没说，在“${esc(q.shortTitle)}”这一问上你信什么。回到第一幕，把实验做完，选一个此刻最认的立场——或者先承认自己还不知道。</div>
        </div>
      `;
      choicesEl.innerHTML = `<button class="btn-primary" type="button" id="backToAct1Btn">← 返回第一幕选择立场</button>`;
      document.getElementById("backToAct1Btn").addEventListener("click", () => setAct(1));
      return;
    }

    const d = st.dialogue;
    avatarEl.textContent = d.avatar;
    challengerEl.textContent = `${d.challenger} 正在追问你的立场（${st.tag}）`;

    const savedMove = state.dialogues[q.id];
    let threadHtml = `
      <div class="msg-bubble learner">
        <div class="msg-speaker">你的第一幕立场 · ${esc(st.tag)}</div>
        <div><strong>${esc(st.title)}</strong><br>${esc(st.desc)}</div>
      </div>
      <div class="msg-bubble philosopher">
        <div class="msg-speaker">${esc(d.challenger)} · 苏格拉底反诘</div>
        <div>${esc(d.opening)}</div>
      </div>
    `;

    if (savedMove) {
      threadHtml += `
        <div class="msg-bubble learner">
          <div class="msg-speaker">你的回应 · ${esc(savedMove.move)}</div>
          <div><strong>${esc(savedMove.title)}</strong><br>${esc(savedMove.desc)}</div>
        </div>
        <div class="msg-bubble synthesis">
          <div class="msg-speaker">思辨评注${savedMove.pivoted ? " · 立场已动态修正" : ""}</div>
          <div>${esc(savedMove.reply)}</div>
        </div>
      `;
      choicesEl.innerHTML = "";
    } else {
      choicesEl.innerHTML = d.moves.map((m, idx) => `
        <button type="button" class="choice-btn" data-midx="${idx}">
          <span class="choice-move">${esc(m.move)}</span>
          <strong>${esc(m.title)}</strong>
          <span>${esc(m.desc)}</span>
        </button>
      `).join("");

      choicesEl.querySelectorAll("[data-midx]").forEach(btn => {
        btn.addEventListener("click", () => {
          const m = d.moves[Number(btn.dataset.midx)];
          let pivoted = false;
          if (m.pivotTo) {
            state.stances[q.id] = m.pivotTo;
            pivoted = true;
          }
          state.dialogues[q.id] = {
            move: m.move,
            title: m.title,
            desc: m.desc,
            reply: m.reply,
            pivoted
          };
          saveState();
          updateGlobalBadges();
          document.getElementById("actCheck2").textContent = "✓";
          renderStageTensionAlert(q.id);
          if (pivoted) {
            const newSt = getStanceObj(q.id);
            document.getElementById("stageStanceText").textContent = `${newSt.tag} · ${newSt.title}`;
            renderStanceOptions(q);
            showToast(`立场已修正为：${newSt.tag}`);
          }
          renderSocraticDialogue(q);
        });
      });
    }

    threadEl.innerHTML = threadHtml;

    document.getElementById("resetDialogueBtn").onclick = () => {
      delete state.dialogues[q.id];
      saveState();
      document.getElementById("actCheck2").textContent = "";
      renderSocraticDialogue(q);
    };
    document.getElementById("toAct3Btn").onclick = () => setAct(3);
  }

  /* ==================== ACT 3: SPECTRUM & REFLECTION ==================== */
  function renderAct3(q, qIdx) {
    if (activeThinkerIdx >= q.thinkers.length) activeThinkerIdx = 0;

    // Thinker Tabs
    const tabsEl = document.getElementById("thinkerTabs");
    tabsEl.innerHTML = q.thinkers.map((t, i) => `
      <button type="button" class="thinker-tab ${i === activeThinkerIdx ? "active" : ""}" data-ti="${i}">${esc(t.name)}</button>
    `).join("");
    tabsEl.querySelectorAll("[data-ti]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeThinkerIdx = Number(btn.dataset.ti);
        renderAct3(q, qIdx);
      });
    });

    const t = q.thinkers[activeThinkerIdx];
    const detailEl = document.getElementById("thinkerDetail");
    detailEl.innerHTML = `
      <div class="thinker-detail-head">
        <h3>${esc(t.name)}</h3>
        <span class="thinker-era">${esc(t.era)}</span>
      </div>
      <p class="thinker-thesis"><span class="thinker-thesis-tag">命题转述</span>${esc(t.thesis)}</p>
      <div class="thinker-cols">
        <div class="thinker-box">
          <h4>核心论证</h4>
          <div>${esc(t.argument)}</div>
        </div>
        <div class="thinker-box">
          <h4>软肋与反驳</h4>
          <div>${esc(t.critique)}</div>
        </div>
      </div>
      <div class="thinker-terms">
        ${t.terms.map(term => `<button type="button" class="term-chip" data-term="${esc(term)}">§ ${esc(term)}</button>`).join("")}
      </div>
    `;
    detailEl.querySelectorAll("[data-term]").forEach(chip => {
      chip.addEventListener("click", () => openLexicon(chip.dataset.term));
    });

    document.getElementById("solomonTakeaway").innerHTML = q.solomonNote;

    // Mini Conceptual Check
    const mc = q.miniCheck;
    const savedCheck = state.checks[q.id];
    const mcBox = document.getElementById("miniCheckBox");
    mcBox.innerHTML = `
      <p class="mini-check-q">${esc(mc.q)}</p>
      <div class="mini-check-opts">
        ${mc.options.map((opt, idx) => {
          let cls = "";
          if (savedCheck !== undefined) {
            if (opt.ok) cls = "correct";
            else if (savedCheck === idx) cls = "wrong";
          }
          return `<button type="button" class="mini-opt ${cls}" data-mci="${idx}">${esc(opt.text)}</button>`;
        }).join("")}
      </div>
      ${savedCheck !== undefined ? `<div class="mini-feedback">${mc.explain}</div>` : ""}
    `;
    mcBox.querySelectorAll("[data-mci]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.checks[q.id] = Number(btn.dataset.mci);
        saveState();
        renderAct3(q, qIdx);
      });
    });

    // Journal
    document.getElementById("journalPrompt").textContent = q.journalPrompt;
    const ex = q.journalExample || {};
    const setEx = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value || "";
    };
    setEx("journalGood", ex.good);
    setEx("journalBad", ex.bad);
    setEx("journalWhy", ex.why);
    const textarea = document.getElementById("journalInput");
    textarea.value = state.notes[q.id] || "";
    textarea.oninput = () => {
      state.notes[q.id] = textarea.value;
      saveState();
      document.getElementById("journalSavedHint").textContent = "✓ 札记已自动保存到本地";
    };

    // Complete Button
    const compBtn = document.getElementById("toggleCompleteBtn");
    const isDone = state.done.includes(q.id);
    compBtn.classList.toggle("done", isDone);
    compBtn.textContent = isDone ? "✓ 已完成本问（点击取消）" : "标记本问已完成";
    compBtn.onclick = () => {
      if (state.done.includes(q.id)) {
        state.done = state.done.filter(x => x !== q.id);
      } else {
        state.done.push(q.id);
        showToast(`已完成 ${q.roman} · ${q.shortTitle}（${state.done.length}/10）`);
      }
      saveState();
      renderStage();
    };

    // Prev / Next Question
    const prevBtn = document.getElementById("prevQuestionBtn");
    const nextBtn = document.getElementById("nextQuestionBtn");
    if (qIdx > 0) {
      const pq = QUESTIONS[qIdx - 1];
      prevBtn.disabled = false;
      prevBtn.textContent = `← ${pq.roman} · ${pq.shortTitle}`;
      prevBtn.onclick = () => { currentQId = pq.id; currentAct = 1; activeThinkerIdx = 0; state.lastQ = pq.id; saveState(); renderStage(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    } else {
      prevBtn.disabled = false;
      prevBtn.textContent = "← 返回十问星图";
      prevBtn.onclick = () => setView("agora");
    }

    if (qIdx < QUESTIONS.length - 1) {
      const nq = QUESTIONS[qIdx + 1];
      nextBtn.textContent = `下一问：${nq.roman} · ${nq.shortTitle} →`;
      nextBtn.onclick = () => { currentQId = nq.id; currentAct = 1; activeThinkerIdx = 0; state.lastQ = nq.id; saveState(); renderStage(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    } else {
      nextBtn.textContent = "生成我的个人哲学档案 →";
      nextBtn.onclick = () => setView("dossier");
    }
  }

  /* ==================== VIEW 3: WORLDVIEW DOSSIER ==================== */
  function renderDossier() {
    const { vec, count } = computeWorldviewVector();
    renderRadarSvg(vec, count);
    renderAxisBreakdown(vec, count);
    renderThinkerMatches(vec, count);
    renderTensionList();
    renderStanceLedger();
  }

  function renderRadarSvg(vec, count) {
    const svg = document.getElementById("radarSvg");
    if (!svg) return;
    const cx = 230, cy = 200, R = 132;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const gridCol = isDark ? "#25344f" : "#d6dfe9";
    const textCol = isDark ? "#cbd5e1" : "#334155";
    const accent = isDark ? "#60a5fa" : "#1e3a8a";

    const pts = (radiusScale) => AXES.map((a, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
      const r = R * radiusScale(a);
      return `${(cx + r * Math.cos(ang)).toFixed(1)},${(cy + r * Math.sin(ang)).toFixed(1)}`;
    }).join(" ");

    let html = "";
    [0.25, 0.5, 0.75, 1].forEach(lvl => {
      html += `<polygon points="${pts(() => lvl)}" fill="none" stroke="${gridCol}" stroke-width="${lvl === 0.5 ? 1.5 : 1}" stroke-dasharray="${lvl === 0.5 ? "4 4" : ""}"/>`;
    });

    AXES.forEach((a, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
      const x2 = cx + R * Math.cos(ang);
      const y2 = cy + R * Math.sin(ang);
      const lx = cx + (R + 34) * Math.cos(ang);
      const ly = cy + (R + 28) * Math.sin(ang);
      html += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${gridCol}" stroke-width="1"/>`;
      html += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" fill="${textCol}" font-size="12" font-weight="700">${esc(a.right)}</text>`;
      html += `<text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="middle" fill="${isDark ? "#8ea0b8" : "#64748b"}" font-size="10.5">(↔ ${esc(a.left)})</text>`;
    });

    // Map -1..+1 to 0.15..0.95 radius (0.55 = center neutral)
    const userPts = pts(a => 0.55 + (vec[a.key] || 0) * 0.42);
    html += `
      <polygon points="${userPts}" fill="${accent}" fill-opacity="${count ? 0.22 : 0.08}" stroke="${accent}" stroke-width="2.5"/>
    `;
    AXES.forEach((a, i) => {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
      const r = R * (0.55 + (vec[a.key] || 0) * 0.42);
      html += `<circle cx="${(cx + r * Math.cos(ang)).toFixed(1)}" cy="${(cy + r * Math.sin(ang)).toFixed(1)}" r="4.5" fill="${accent}"/>`;
    });

    svg.innerHTML = html;
  }

  function renderAxisBreakdown(vec, count) {
    const wrap = document.getElementById("axisBreakdown");
    wrap.innerHTML = AXES.map(a => {
      const pct = Math.round(((vec[a.key] || 0) + 1) * 50);
      return `
        <div class="axis-row" title="${esc(a.desc)}">
          <span>${esc(a.left)}</span>
          <div class="axis-track">
            <span class="axis-center-mark"></span>
            <span class="axis-thumb" style="left:${count ? pct : 50}%"></span>
          </div>
          <span>${esc(a.right)}</span>
        </div>
      `;
    }).join("");
  }

  function renderThinkerMatches(vec, count) {
    const wrap = document.getElementById("thinkerMatches");
    if (count === 0) {
      wrap.innerHTML = `<div class="empty-state">你还没有在十个大问题中表态。至少完成 2–3 个实验并选出立场，这里才会出现你与哲学史巨匠之间的距离读数。</div>`;
      return;
    }

    const scored = PROFILES.map(p => {
      let distSq = 0;
      AXES.forEach(a => {
        const diff = (vec[a.key] || 0) - (p.vec[a.key] || 0);
        distSq += diff * diff;
      });
      const dist = Math.sqrt(distSq);
      const maxDist = Math.sqrt(AXES.length * 4);
      const sim = Math.max(0, Math.min(99, Math.round((1 - dist / maxDist) * 100)));
      return { ...p, sim };
    }).sort((a, b) => b.sim - a.sim);

    const top3 = scored.slice(0, 3);
    const foil = scored[scored.length - 1];

    wrap.innerHTML = `
      ${top3.map((m, i) => `
        <div class="match-row">
          <div class="match-top">
            <strong>#${i + 1} 共鸣思想家：${esc(m.name)} <small style="color:var(--muted);font-weight:400;">(${esc(m.era)})</small></strong>
            <span class="match-score">契合度 ${m.sim}%</span>
          </div>
          <div class="match-bar"><i style="width:${m.sim}%"></i></div>
          <p class="match-desc">${esc(m.blurb)}</p>
        </div>
      `).join("")}
      <div class="match-row foil">
        <div class="match-top">
          <strong>⚡ 最锋利的思想对手：${esc(foil.name)} <small style="color:var(--muted);font-weight:400;">(${esc(foil.era)})</small></strong>
          <span class="match-score">张力距离 ${100 - foil.sim}%</span>
        </div>
        <div class="match-bar"><i style="width:${100 - foil.sim}%"></i></div>
        <p class="match-desc">${esc(foil.blurb)} —— 下次争论时，试着用 ta 的眼光反驳你自己。</p>
      </div>
    `;
  }

  function renderTensionList() {
    const tensions = getActiveTensions();
    const pill = document.getElementById("dossierTensionPill");
    const list = document.getElementById("tensionList");
    pill.textContent = `${tensions.length} 条活跃张力`;

    if (!tensions.length) {
      const stanceCount = Object.keys(state.stances).length;
      list.innerHTML = `<div class="empty-state">${stanceCount < 3
        ? "目前尚未触发跨问题张力。再到几个不同领域作答（例如「实在」「自由」「道德」「正义」），看系统会不会在你的立场之间拉出张力弧。"
        : "目前没有触发跨问题张力。自洽不等于通过检查：试着在某个实验里换一个更极端的立场，看张力弧会不会亮起。"}</div>`;
      return;
    }

    list.innerHTML = tensions.map(t => {
      const qa = getQ(t.qA), qb = getQ(t.qB);
      return `
        <div class="tension-item">
          <div class="tension-pair">${qa.roman} · ${esc(qa.shortTitle)} ⟷ ${qb.roman} · ${esc(qb.shortTitle)}</div>
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.summary)}</p>
          <p><strong>苏格拉底质询：</strong>${esc(t.challenge)}</p>
          <div class="tension-item-actions">
            <button type="button" class="lab-btn-sm" data-open-t="${t.id}">查看调和路径</button>
            <button type="button" class="lab-btn-sm" data-jump-q="${qa.id}">重审「${esc(qa.shortTitle)}」</button>
            <button type="button" class="lab-btn-sm" data-jump-q="${qb.id}">重审「${esc(qb.shortTitle)}」</button>
          </div>
        </div>
      `;
    }).join("");

    list.querySelectorAll("[data-open-t]").forEach(b => b.addEventListener("click", () => openTensionModal(b.dataset.openT)));
    list.querySelectorAll("[data-jump-q]").forEach(b => b.addEventListener("click", () => setView("stage", { qId: b.dataset.jumpQ, act: 1 })));
  }

  function renderStanceLedger() {
    const wrap = document.getElementById("stanceLedger");
    wrap.innerHTML = QUESTIONS.map(q => {
      const st = getStanceObj(q.id);
      const dlg = state.dialogues[q.id];
      const note = (state.notes[q.id] || "").trim();
      const isDone = state.done.includes(q.id);
      return `
        <div class="ledger-row">
          <div class="ledger-head">
            <strong>${q.roman} · ${esc(q.shortTitle)}</strong>
            <button type="button" class="btn-inline" data-lq="${q.id}">${isDone ? "✓ 回顾" : "进入 →"}</button>
          </div>
          <div style="font-size:13px;color:${st ? "var(--accent)" : "var(--muted)"};font-weight:600;">
            ${st ? `${esc(st.tag)}：${esc(st.title)}` : "尚未选择立场"}
          </div>
          ${dlg ? `<div style="font-size:12px;color:var(--muted);">反诘回应：${esc(dlg.move)} — ${esc(dlg.title)}</div>` : ""}
          ${note ? `<div class="ledger-note">${esc(note)}</div>` : ""}
        </div>
      `;
    }).join("");

    wrap.querySelectorAll("[data-lq]").forEach(b => {
      b.addEventListener("click", () => setView("stage", { qId: b.dataset.lq, act: 1 }));
    });
  }

  /* ==================== EXPORT / COPY / RESET ==================== */
  function buildManifestoMarkdown() {
    const { vec, count } = computeWorldviewVector();
    const tensions = getActiveTensions();
    const lines = [
      "# 《大问题》个人哲学档案",
      `> 生成日期：${new Date().toISOString().slice(0, 10)} · 已完成 ${state.done.length}/10 问 · 已立立场 ${count}/10 处`,
      "",
      "## 一、五轴世界观坐标",
      ...AXES.map(a => {
        const pct = Math.round(((vec[a.key] || 0) + 1) * 50);
        return `- **${a.left} ↔ ${a.right}**：${pct}% 偏向「${pct >= 50 ? a.right : a.left}」`;
      }),
      "",
      "## 二、侦测到的思想张力",
      ...(tensions.length
        ? tensions.map(t => `- **${t.title}**：${t.summary}\n  - 追问：${t.challenge}`)
        : ["- 暂无活跃跨问题矛盾（或尚待探索更多大问题）。"]),
      "",
      "## 三、十问立场与哲学札记"
    ];

    QUESTIONS.forEach(q => {
      const st = getStanceObj(q.id);
      const dlg = state.dialogues[q.id];
      const note = (state.notes[q.id] || "").trim();
      lines.push(`\n### ${q.roman} · ${q.shortTitle}（${q.bigQuestion}）`);
      lines.push(`- **立场**：${st ? `${st.tag} — ${st.title}` : "未表态"}`);
      if (dlg) lines.push(`- **苏格拉底反诘回应**：[${dlg.move}] ${dlg.title}`);
      if (note) lines.push(`- **个人札记**：${note}`);
    });
    return lines.join("\n");
  }

  document.getElementById("exportManifestoBtn").addEventListener("click", () => {
    const md = buildManifestoMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `大问题-个人哲学档案-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    showToast("✓ 已导出个人哲学档案 (.md)");
  });

  document.getElementById("copyManifestoBtn").addEventListener("click", () => {
    const md = buildManifestoMarkdown();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => showToast("✓ 哲学档案已复制到剪贴板")).catch(() => showToast("复制失败，请使用导出按钮"));
    } else {
      showToast("当前浏览器不支持剪贴板直写，请点击导出 .md");
    }
  });

  document.getElementById("resetAllBtn").addEventListener("click", () => {
    if (!window.confirm("确定要清空全部十问立场、反诘记录和个人札记吗？此操作不可撤销。")) return;
    state.stances = {};
    state.dialogues = {};
    state.notes = {};
    state.checks = {};
    state.done = [];
    saveState();
    updateGlobalBadges();
    renderDossier();
    showToast("已重置全部探索记录");
  });

  /* ==================== LEXICON DRAWER ==================== */
  const lexBackdrop = document.getElementById("lexiconBackdrop");
  const lexDrawer = document.getElementById("lexiconDrawer");
  const lexSearch = document.getElementById("lexiconSearch");
  const lexFilters = document.getElementById("lexiconFilters");
  const lexList = document.getElementById("lexiconList");

  function openLexicon(initialSearch) {
    if (typeof initialSearch === "string") {
      lexiconQuery = initialSearch;
      lexiconFilter = "all";
      lexSearch.value = initialSearch;
    }
    lexBackdrop.hidden = false;
    lexDrawer.hidden = false;
    renderLexicon();
    setTimeout(() => lexSearch.focus(), 40);
  }

  function closeLexicon() {
    lexBackdrop.hidden = true;
    lexDrawer.hidden = true;
  }

  function renderLexicon() {
    const filterItems = [{ id: "all", label: "全部" }, ...QUESTIONS.map(q => ({ id: q.id, label: q.shortTitle }))];
    lexFilters.innerHTML = filterItems.map(f => `
      <button type="button" class="lex-filter ${lexiconFilter === f.id ? "active" : ""}" data-lf="${f.id}">${esc(f.label)}</button>
    `).join("");
    lexFilters.querySelectorAll("[data-lf]").forEach(b => {
      b.addEventListener("click", () => { lexiconFilter = b.dataset.lf; renderLexicon(); });
    });

    const qStr = lexiconQuery.trim().toLowerCase();
    const list = LEXICON.filter(item => {
      if (lexiconFilter !== "all" && item.q !== lexiconFilter) return false;
      if (!qStr) return true;
      return item.term.toLowerCase().includes(qStr) ||
        item.en.toLowerCase().includes(qStr) ||
        item.def.toLowerCase().includes(qStr) ||
        item.example.toLowerCase().includes(qStr);
    });

    if (!list.length) {
      lexList.innerHTML = `<div class="empty-state">没有找到匹配的哲学术语，试试换个关键词。</div>`;
      return;
    }

    lexList.innerHTML = list.map(item => {
      const qObj = getQ(item.q);
      return `
        <article class="lex-card">
          <div class="lex-card-top">
            <strong>${esc(item.term)}</strong>
            <span class="lex-en">${esc(item.en)}</span>
          </div>
          <p class="lex-def">${esc(item.def)}</p>
          <p class="lex-ex"><strong>例：</strong>${esc(item.example)} · <span style="color:var(--accent);">${qObj.roman} ${esc(qObj.shortTitle)}</span></p>
        </article>
      `;
    }).join("");
  }

  document.getElementById("openLexiconBtn").addEventListener("click", () => openLexicon(""));
  document.getElementById("closeLexiconBtn").addEventListener("click", closeLexicon);
  lexBackdrop.addEventListener("click", closeLexicon);
  lexSearch.addEventListener("input", e => { lexiconQuery = e.target.value; renderLexicon(); });

  /* ==================== TENSION MODAL ==================== */
  const tModalBackdrop = document.getElementById("tensionModalBackdrop");
  function openTensionModal(tensionId) {
    const t = TENSIONS.find(item => item.id === tensionId);
    if (!t) return;
    const qa = getQ(t.qA), qb = getQ(t.qB);
    const stA = getStanceObj(t.qA), stB = getStanceObj(t.qB);
    document.getElementById("tensionModalTitle").textContent = t.title;
    document.getElementById("tensionModalBody").innerHTML = `
      <p><strong>碰撞双方：</strong><br>
      · ${qa.roman} ${esc(qa.shortTitle)}：<code>${esc(stA ? stA.tag : "")}</code><br>
      · ${qb.roman} ${esc(qb.shortTitle)}：<code>${esc(stB ? stB.tag : "")}</code></p>
      <p>${esc(t.summary)}</p>
      <div class="lab-callout warn" style="margin:12px 0;"><strong>苏格拉底质询：</strong>${esc(t.challenge)}</div>
      <p><strong>可以尝试的调和出路（各有代价）：</strong></p>
      <ul style="padding-left:20px;margin:0 0 16px;">
        ${t.resolutions.map(r => `<li style="margin-bottom:6px;">${esc(r)}</li>`).join("")}
      </ul>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-primary" id="tmJumpA">前往「${esc(qa.shortTitle)}」重审 →</button>
        <button type="button" class="btn-ghost" id="tmJumpB">前往「${esc(qb.shortTitle)}」重审 →</button>
      </div>
    `;
    tModalBackdrop.hidden = false;
    document.getElementById("tmJumpA").onclick = () => { tModalBackdrop.hidden = true; setView("stage", { qId: qa.id, act: 1 }); };
    document.getElementById("tmJumpB").onclick = () => { tModalBackdrop.hidden = true; setView("stage", { qId: qb.id, act: 1 }); };
  }

  document.getElementById("closeTensionModalBtn").addEventListener("click", () => { tModalBackdrop.hidden = true; });
  tModalBackdrop.addEventListener("click", e => { if (e.target === tModalBackdrop) tModalBackdrop.hidden = true; });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeLexicon();
      tModalBackdrop.hidden = true;
    }
  });

  /* ==================== BOOT ==================== */
  saveState();
  updateGlobalBadges();
  if (location.hash) applyHash();
  else renderAgora();
})(window);
