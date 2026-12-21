/* ============================================================
   《学会提问》· 淘金解剖台 · 主控逻辑、案卷审稿引擎与实战解剖本
   ============================================================ */
(function () {
  "use strict";

  const DATA = window.AQ_DATA;
  const LABS = window.AQ_LABS;
  if (!DATA || !LABS) return;

  const PROGRESS_KEY = "aq-progress";
  const NOTES_KEY = "aq-notes";
  const AUDITS_KEY = "aq-audits";
  const THEME_KEY = "aq-theme";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function rich(str) {
    return esc(str).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  /* ==================== GLOBAL STATE ==================== */
  const progress = Object.assign({ done: [], casesDone: [], quizDone: {} }, readJSON(PROGRESS_KEY, {}));
  if (!Array.isArray(progress.done)) progress.done = [];
  if (!Array.isArray(progress.casesDone)) progress.casesDone = [];
  if (!progress.quizDone || typeof progress.quizDone !== "object") progress.quizDone = {};

  const lessonNotes = readJSON(NOTES_KEY, {});
  let savedAudits = readJSON(AUDITS_KEY, []);
  if (!Array.isArray(savedAudits)) savedAudits = [];

  let activeView = "hook";
  let activeModId = DATA.MODULES[0].id;
  let activeCaseId = DATA.CASE_DOSSIERS[0].id;
  let phrasingMode = "both";

  // Runtime state for each of the 4 cases
  const caseState = {};
  DATA.CASE_DOSSIERS.forEach(c => {
    caseState[c.id] = {
      gutScore: 70,
      afterScore: 35,
      selectedSegId: null,
      foundIds: [],
      log: [],
      hintMsg: "",
      hintKind: "",
      pickedVerdict: null
    };
  });

  function saveProgress() {
    writeJSON(PROGRESS_KEY, progress);
    updateMasteryUI();
  }

  /* ==================== THEME ==================== */
  const themeBtn = document.getElementById("themeBtn");
  const themeIcon = document.getElementById("themeIcon");

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(mode) {
    const t = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem(THEME_KEY, t);
      localStorage.setItem("ib-theme", t);
    } catch (_) {}
    if (themeIcon) themeIcon.textContent = t === "dark" ? "☀" : "☾";
  }

  (function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("ib-theme") || localStorage.getItem(THEME_KEY); } catch (_) {}
    if (saved !== "dark" && saved !== "light") {
      saved = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    }
    applyTheme(saved);
  })();

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  /* ==================== MASTERY UI ==================== */
  const masteryText = document.getElementById("masteryText");
  const railProgress = document.getElementById("railProgress");

  function updateMasteryUI() {
    const n = progress.done.length;
    const total = DATA.MODULES.length;
    if (masteryText) masteryText.textContent = `${n} / ${total}`;
    if (railProgress) railProgress.textContent = `${n} / ${total} 已掌握`;
    renderRoadmap();
    renderRail();
    renderCaseSwitcher();
  }

  /* ==================== NAVIGATION & HASH ROUTING ==================== */
  const viewEls = {
    hook: document.getElementById("view-hook"),
    lenses: document.getElementById("view-lenses"),
    cases: document.getElementById("view-cases"),
    field: document.getElementById("view-field")
  };

  function setView(view, subId, pushHash) {
    if (!viewEls[view]) view = "hook";
    activeView = view;

    Object.keys(viewEls).forEach(k => {
      const on = k === view;
      viewEls[k].hidden = !on;
      viewEls[k].classList.toggle("is-active", on);
    });

    document.querySelectorAll(".nav-tab, .mnav-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.view === view);
    });

    if (view === "lenses") {
      if (subId && DATA.MODULES.some(m => m.id === subId)) activeModId = subId;
      renderRail();
      renderLesson(activeModId);
    } else if (view === "cases") {
      if (subId && DATA.CASE_DOSSIERS.some(c => c.id === subId)) activeCaseId = subId;
      renderCaseSwitcher();
      renderCaseWorkspace(activeCaseId);
    } else if (view === "field") {
      renderPocketCard();
      renderSavedAudits();
      updateAuditPreview();
    }

    if (pushHash !== false) {
      let nextHash = `#${view}`;
      if (view === "lenses") nextHash = `#lenses/${activeModId}`;
      if (view === "cases") nextHash = `#cases/${activeCaseId}`;
      if (location.hash !== nextHash) {
        try { history.replaceState(null, "", nextHash); } catch (_) { location.hash = nextHash; }
      }
    }

    if (window.IBBridge && typeof window.IBBridge.recordVisit === "function") {
      window.IBBridge.recordVisit();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function applyHash() {
    const h = (location.hash || "").replace(/^#/, "");
    if (!h || h === "hook") { setView("hook", null, false); return; }
    if (h.startsWith("lenses")) {
      const sub = h.split("/")[1] || activeModId;
      setView("lenses", sub, false);
      return;
    }
    if (h.startsWith("cases")) {
      const sub = h.split("/")[1] || activeCaseId;
      setView("cases", sub, false);
      return;
    }
    if (h === "field") { setView("field", null, false); return; }
    setView("hook", null, false);
  }

  document.querySelectorAll("[data-view]").forEach(btn => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  document.getElementById("masteryPill").addEventListener("click", () => setView("lenses", activeModId));
  document.getElementById("startCourseBtn").addEventListener("click", () => setView("lenses", "m01"));
  document.getElementById("jumpCasesBtn").addEventListener("click", () => setView("cases", "c1"));
  document.getElementById("hookGoM01Btn").addEventListener("click", () => setView("lenses", "m01"));
  window.addEventListener("hashchange", applyHash);

  /* ==================== VIEW 1: HOOK X-RAY PROOF SHEET ==================== */
  let hookUnlocked = false;
  let hookFilter = "all";
  let hookSelectedId = DATA.HOOK_CASE.segments[0].id;
  let hookInitialScore = 72;

  const hookHeadline = document.getElementById("hookHeadline");
  const hookPassage = document.getElementById("hookPassage");
  const hookGutBox = document.getElementById("hookGutBox");
  const hookGutSlider = document.getElementById("hookGutSlider");
  const hookGutVal = document.getElementById("hookGutVal");
  const hookUnlockBtn = document.getElementById("hookUnlockBtn");
  const hookXrayPanel = document.getElementById("hookXrayPanel");
  const hookMarginCard = document.getElementById("hookMarginCard");
  const hookStatusBadge = document.getElementById("hookStatusBadge");
  const hookSandText = document.getElementById("hookSandText");
  const hookGoldText = document.getElementById("hookGoldText");
  const hookInitialEcho = document.getElementById("hookInitialEcho");
  const hookAfterSlider = document.getElementById("hookAfterSlider");
  const hookAfterVal = document.getElementById("hookAfterVal");
  const hookShiftNote = document.getElementById("hookShiftNote");

  function updateShiftText() {
    const after = Number(hookAfterSlider.value);
    hookAfterVal.textContent = String(after);
    const diff = after - hookInitialScore;
    if (diff <= -20) {
      hookShiftNote.textContent = `去魅偏移 ${diff} 分：从海绵直觉切换到淘金透视，效果立竿见影！`;
    } else if (diff < 0) {
      hookShiftNote.textContent = `去魅偏移 ${diff} 分：你的判断变得更加审慎、更有分寸了。`;
    } else if (diff === 0) {
      hookShiftNote.textContent = "评分未变：看来你第一眼就已经保持了警惕（或坚持自己的评估）！";
    } else {
      hookShiftNote.textContent = `评分回升 +${diff} 分：也许你发现了其中值得保留的那粒「无打扰时段」真金。`;
    }
  }

  function renderHookSheet() {
    hookHeadline.textContent = DATA.HOOK_CASE.title;
    hookSandText.textContent = DATA.HOOK_CASE.sand;
    hookGoldText.textContent = DATA.HOOK_CASE.gold;

    hookPassage.innerHTML = DATA.HOOK_CASE.segments.map(seg => {
      if (!hookUnlocked) {
        if (seg.id === "h6") return "";
        return `<span class="hook-seg">${esc(seg.text)}</span>`;
      }
      const match = hookFilter === "all" || seg.layer === hookFilter;
      const sel = seg.id === hookSelectedId;
      return `<span class="hook-seg is-xray ${!match ? "is-dim" : ""} ${sel ? "is-selected" : ""}" data-hseg="${seg.id}" data-layer="${seg.layer}" tabindex="0" role="button">${esc(seg.text)}</span>`;
    }).join("");

    if (hookUnlocked) {
      hookPassage.querySelectorAll("[data-hseg]").forEach(el => {
        const pick = () => {
          hookSelectedId = el.dataset.hseg;
          renderHookSheet();
        };
        el.addEventListener("click", pick);
        el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      });

      const activeSeg = DATA.HOOK_CASE.segments.find(s => s.id === hookSelectedId) || DATA.HOOK_CASE.segments[0];
      hookMarginCard.setAttribute("data-layer", activeSeg.layer);
      hookMarginCard.innerHTML = `
        <div class="margin-lens">${esc(activeSeg.lens)}</div>
        <h4>${esc(activeSeg.title)}</h4>
        <p>${rich(activeSeg.detail)}</p>
      `;
    }
  }

  hookGutSlider.addEventListener("input", () => {
    hookInitialScore = Number(hookGutSlider.value);
    hookGutVal.textContent = `${hookInitialScore} / 100`;
  });

  hookUnlockBtn.addEventListener("click", () => {
    hookUnlocked = true;
    hookGutBox.hidden = true;
    hookXrayPanel.hidden = false;
    hookStatusBadge.textContent = "步骤 2 / 2 · X 光透视已开启";
    hookInitialEcho.textContent = String(hookInitialScore);
    const suggestedAfter = Math.max(15, Math.min(45, hookInitialScore - 35));
    hookAfterSlider.value = String(suggestedAfter);
    updateShiftText();
    renderHookSheet();
  });

  hookAfterSlider.addEventListener("input", updateShiftText);

  document.querySelectorAll(".xray-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      hookFilter = btn.dataset.filter;
      document.querySelectorAll(".xray-btn").forEach(b => b.classList.toggle("is-active", b === btn));
      if (hookFilter !== "all") {
        const first = DATA.HOOK_CASE.segments.find(s => s.layer === hookFilter);
        if (first) hookSelectedId = first.id;
      }
      renderHookSheet();
    });
  });

  /* ==================== ROADMAP GRID ==================== */
  function renderRoadmap() {
    const grid = document.getElementById("roadmapGrid");
    if (!grid) return;
    const layerOrder = ["skeleton", "fracture", "evidence", "verdict"];
    grid.innerHTML = layerOrder.map(lk => {
      const layer = DATA.LAYERS[lk];
      const mods = DATA.MODULES.filter(m => m.layer === lk);
      const doneInLayer = mods.filter(m => progress.done.includes(m.id)).length;
      return `
        <div class="layer-group">
          <div class="layer-group-head">
            <span class="layer-pill" data-layer="${lk}">${esc(layer.name)} · ${esc(layer.en)}</span>
            <span style="font-family:var(--font-mono);font-size:12px;color:var(--muted);">${doneInLayer} / ${mods.length}</span>
          </div>
          <p class="layer-desc">${esc(layer.desc)}</p>
          <div class="roadmap-cards">
            ${mods.map(m => {
              const done = progress.done.includes(m.id);
              return `
                <button type="button" class="roadmap-item ${done ? "is-done" : ""}" data-open-mod="${m.id}">
                  <div class="rm-left">
                    <span class="rm-code">${esc(m.code)}</span>
                    <div>
                      <span class="rm-title">${esc(m.title)}</span>
                      <span class="rm-lab">定制实验：${esc(m.shortTitle)}</span>
                    </div>
                  </div>
                  <span class="rm-status">${done ? "✓ 已掌握" : "进入 →"}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-open-mod]").forEach(btn => {
      btn.addEventListener("click", () => setView("lenses", btn.dataset.openMod));
    });
  }

  /* ==================== VIEW 2: 12 LESSONS STUDIO ==================== */
  function renderRail() {
    const rail = document.getElementById("moduleRailList");
    if (!rail) return;
    const order = ["skeleton", "fracture", "evidence", "verdict"];
    rail.innerHTML = order.map(lk => {
      const layer = DATA.LAYERS[lk];
      const mods = DATA.MODULES.filter(m => m.layer === lk);
      return `
        <div class="rail-group-title">${esc(layer.name)}</div>
        ${mods.map(m => {
          const active = m.id === activeModId;
          const done = progress.done.includes(m.id);
          return `
            <button type="button" class="rail-btn ${active ? "is-active" : ""}" data-layer="${lk}" data-mod="${m.id}">
              <span class="rail-btn-left">
                <span class="rail-code">${esc(m.code)}</span>
                <span>${esc(m.shortTitle)}</span>
              </span>
              ${done ? `<span class="rail-check" aria-label="已完成">✓</span>` : ""}
            </button>
          `;
        }).join("")}
      `;
    }).join("");

    rail.querySelectorAll("[data-mod]").forEach(btn => {
      btn.addEventListener("click", () => setView("lenses", btn.dataset.mod));
    });
  }

  function renderLesson(modId) {
    const stage = document.getElementById("lessonStage");
    const modIndex = DATA.MODULES.findIndex(m => m.id === modId);
    const mod = DATA.MODULES[modIndex >= 0 ? modIndex : 0];
    const layer = DATA.LAYERS[mod.layer];
    const isDone = progress.done.includes(mod.id);
    const prevMod = modIndex > 0 ? DATA.MODULES[modIndex - 1] : null;
    const nextMod = modIndex < DATA.MODULES.length - 1 ? DATA.MODULES[modIndex + 1] : null;
    const savedNote = lessonNotes[mod.id] || "";

    stage.innerHTML = `
      <div class="lesson-header-card">
        <div class="lesson-meta-row">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="layer-pill" data-layer="${mod.layer}">${esc(layer.name)}</span>
            <span class="mono-tag">LESSON ${esc(mod.num)} / 12 · ${esc(mod.code)}</span>
          </div>
          <button type="button" class="btn btn-sm ${isDone ? "btn-gold" : "btn-ghost"}" id="topMasterBtn">
            ${isDone ? "✓ 已标记掌握" : "标记本课已掌握"}
          </button>
        </div>
        <h1 class="lesson-title">${esc(mod.title)}</h1>
        <div class="lesson-question-box" data-layer="${mod.layer}">
          <span class="q-label">核心追问</span>
          <strong>「${esc(mod.question)}」</strong>
        </div>
        <p class="lesson-hook">${esc(mod.hook)}</p>
      </div>

      <!-- 1. 定制交互实验台 -->
      <section class="lab-card workbench">
        <div class="lab-head wb-head">
          <h3><span class="mono-tag">INTERACTIVE LAB</span> ${esc(mod.shortTitle)}</h3>
          <span style="font-size:12px;color:var(--muted);">先亲手操作，再看规律</span>
        </div>
        <p class="lab-intro">${rich(mod.labIntro)}</p>
        <div class="lab-body" id="lessonLabMount"></div>
      </section>

      <!-- 2. 一针见血的核心机制 -->
      <section>
        <div style="margin-bottom:10px;"><span class="mono-tag">MENTAL MODEL · 核心机理</span></div>
        <div class="mm-grid">
          ${mod.mentalModel.map(card => `
            <div class="mm-card">
              <span class="mm-eyebrow">${esc(card.label)}</span>
              <h4>${esc(card.title)}</h4>
              <p>${rich(card.body)}</p>
            </div>
          `).join("")}
        </div>
      </section>

      <!-- 3. 现场不杠人的发问话术 -->
      <section>
        <div style="margin-bottom:10px;"><span class="mono-tag">CONSTRUCTIVE PHRASING · 现场怎么问不伤和气</span></div>
        <div class="phrasing-pair">
          <div class="phrase-box phrase-bad">
            <span class="phrase-tag">✗ 审讯 / 抬杠版（容易激发防御）</span>
            <p class="phrase-quote">「${esc(mod.phrasings.combative)}」</p>
          </div>
          <div class="phrase-box phrase-good">
            <span class="phrase-tag">✓ 淘金 / 协作版（让对方愿意摊开前提）</span>
            <p class="phrase-quote">「${esc(mod.phrasings.goldpan)}」</p>
          </div>
          <p class="phrase-why"><strong>为什么这样问更管用：</strong>${esc(mod.phrasings.why)}</p>
        </div>
      </section>

      <!-- 4. 反杠精边界 -->
      <section class="gray-zone-card">
        <h4>${esc(mod.grayZone.title)}</h4>
        <p>${rich(mod.grayZone.body)}</p>
      </section>

      <!-- 5. 实战迁移快检 (.quiz 兼容 ib-bridge.js 重做按钮) -->
      <section class="quiz-card quiz" id="lessonQuiz">
        <span class="mono-tag">TRANSFER CHECK · 新场景一题快检</span>
        <h3 style="margin:10px 0 4px;font-size:16px;">${esc(mod.quickCheck.prompt)}</h3>
        <div class="quiz-scenario">${esc(mod.quickCheck.scenario)}</div>
        <div class="quiz-opts">
          ${mod.quickCheck.options.map((opt, idx) => `
            <button type="button" class="opt" data-qidx="${idx}">${String.fromCharCode(65 + idx)}. ${esc(opt.text)}</button>
          `).join("")}
        </div>
        <div class="mark" id="quizMark">点击一个选项检验直觉</div>
      </section>

      <!-- 6. 留给自己的本课手记 -->
      <section class="lesson-note-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <span class="mono-tag">REFLECTION · 落回你自己的生活</span>
          <span class="note-status" id="lessonNoteStatus">${savedNote ? "✓ 已存本机" : "输入后自动保存"}</span>
        </div>
        <label for="lessonNoteArea" style="display:block;font-size:14px;font-weight:600;margin-bottom:8px;">${esc(mod.notePrompt)}</label>
        <textarea id="lessonNoteArea" rows="3" placeholder="写下你自己的真实例子或一句话提醒……">${esc(savedNote)}</textarea>
      </section>

      <!-- 7. 底部流转栏 -->
      <div class="lesson-footer-bar">
        <div>
          ${prevMod ? `<button type="button" class="btn btn-ghost btn-sm" id="prevModBtn">← ${esc(prevMod.code)} ${esc(prevMod.shortTitle)}</button>` : `<span></span>`}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn ${isDone ? "btn-gold" : "btn-primary"} btn-sm" id="bottomMasterBtn">
            ${isDone ? "✓ 已掌握本课" : "完成本课并点亮进度"}
          </button>
          ${nextMod
            ? `<button type="button" class="btn btn-ghost btn-sm" id="nextModBtn">下一课：${esc(nextMod.code)} ${esc(nextMod.shortTitle)} →</button>`
            : `<button type="button" class="btn btn-gold btn-sm" id="goCasesFinalBtn">12 课通关！前往 4 宗实战案卷 →</button>`}
        </div>
      </div>
    `;

    // Mount bespoke lab
    LABS.mount(stage.querySelector("#lessonLabMount"), mod);

    // Wire mastery toggle (updates buttons in-place without resetting active lab/quiz)
    function syncMasterButtons() {
      const doneNow = progress.done.includes(mod.id);
      const topBtn = stage.querySelector("#topMasterBtn");
      const botBtn = stage.querySelector("#bottomMasterBtn");
      if (topBtn) {
        topBtn.className = `btn btn-sm ${doneNow ? "btn-gold" : "btn-ghost"}`;
        topBtn.textContent = doneNow ? "✓ 已标记掌握" : "标记本课已掌握";
      }
      if (botBtn) {
        botBtn.className = `btn ${doneNow ? "btn-gold" : "btn-primary"} btn-sm`;
        botBtn.textContent = doneNow ? "✓ 已掌握本课" : "完成本课并点亮进度";
      }
    }

    function toggleMaster() {
      const idx = progress.done.indexOf(mod.id);
      if (idx >= 0) progress.done.splice(idx, 1);
      else progress.done.push(mod.id);
      saveProgress();
      syncMasterButtons();
    }
    stage.querySelector("#topMasterBtn").addEventListener("click", toggleMaster);
    stage.querySelector("#bottomMasterBtn").addEventListener("click", () => {
      if (!progress.done.includes(mod.id)) {
        progress.done.push(mod.id);
        saveProgress();
        syncMasterButtons();
      }
      if (nextMod) setView("lenses", nextMod.id);
    });

    if (prevMod) stage.querySelector("#prevModBtn").addEventListener("click", () => setView("lenses", prevMod.id));
    if (nextMod) stage.querySelector("#nextModBtn").addEventListener("click", () => setView("lenses", nextMod.id));
    const goFinal = stage.querySelector("#goCasesFinalBtn");
    if (goFinal) goFinal.addEventListener("click", () => setView("cases", "c1"));

    // Wire quick check quiz
    const quizEl = stage.querySelector("#lessonQuiz");
    const markEl = stage.querySelector("#quizMark");
    quizEl.querySelectorAll(".opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const chosen = mod.quickCheck.options[Number(btn.dataset.qidx)];
        quizEl.classList.add("answered");
        quizEl.classList.toggle("right", !!chosen.correct);
        quizEl.classList.toggle("wrong", !chosen.correct);
        quizEl.querySelectorAll(".opt").forEach((o, i) => {
          o.disabled = true;
          if (mod.quickCheck.options[i].correct) o.classList.add("right");
          else if (o === btn) o.classList.add("wrong");
        });
        markEl.innerHTML = `<strong>${chosen.correct ? "✓ 判断精准！" : "✗ 再看一眼："}</strong>${esc(chosen.explain)}`;
        if (chosen.correct) {
          progress.quizDone[mod.id] = true;
          saveProgress();
        }
        if (window.IBBridge && typeof window.IBBridge.syncQuizzes === "function") {
          window.IBBridge.syncQuizzes();
        }
      });
    });

    // Wire per-lesson note autosave
    const noteArea = stage.querySelector("#lessonNoteArea");
    const noteStatus = stage.querySelector("#lessonNoteStatus");
    let noteTimer = null;
    noteArea.addEventListener("input", () => {
      noteStatus.textContent = "保存中…";
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        const val = noteArea.value.trim();
        if (val) lessonNotes[mod.id] = val;
        else delete lessonNotes[mod.id];
        writeJSON(NOTES_KEY, lessonNotes);
        noteStatus.textContent = val ? "✓ 已存本机" : "已清空";
        noteStatus.classList.toggle("good-text", !!val);
      }, 350);
    });
  }

  /* ==================== VIEW 3: 4 LIVE CASE DOSSIERS ==================== */
  function renderCaseSwitcher() {
    const sw = document.getElementById("caseSwitcher");
    if (!sw) return;
    sw.innerHTML = DATA.CASE_DOSSIERS.map(c => {
      const active = c.id === activeCaseId;
      const done = progress.casesDone.includes(c.id);
      return `
        <button type="button" class="case-tab ${active ? "is-active" : ""}" role="tab" aria-selected="${active}" data-cid="${c.id}">
          <div class="case-tab-top">
            <span>${esc(c.code)} · ${esc(c.difficulty)}</span>
            ${done ? `<span class="case-done-badge">✓ 已结案</span>` : ""}
          </div>
          <strong>${esc(c.domain)}</strong>
        </button>
      `;
    }).join("");

    sw.querySelectorAll("[data-cid]").forEach(b => {
      b.addEventListener("click", () => setView("cases", b.dataset.cid));
    });
  }

  function renderCaseWorkspace(caseId) {
    const wrap = document.getElementById("caseWorkspace");
    const dossier = DATA.CASE_DOSSIERS.find(c => c.id === caseId) || DATA.CASE_DOSSIERS[0];
    const st = caseState[dossier.id];

    const actionableSegs = dossier.segments.filter(s => s.kind === "flaw" || s.kind === "gold");
    const foundCount = st.foundIds.length;
    const totalTargets = actionableSegs.length;
    const pct = Math.round((foundCount / totalTargets) * 100);
    const selectedSeg = dossier.segments.find(s => s.id === st.selectedSegId) || null;

    // Group paragraphs
    const paraNums = Array.from(new Set(dossier.segments.map(s => s.p))).sort((a, b) => a - b);

    wrap.innerHTML = `
      <div class="dossier-sheet">
        <div class="sheet-bar">
          <div class="sheet-meta">
            <span class="sheet-stamp">${esc(dossier.code)}</span>
            <span>${esc(dossier.difficulty)}</span>
          </div>
          <div class="sheet-mode-pill">已解剖节点：${foundCount} / ${totalTargets}</div>
        </div>

        <div class="dossier-body">
          <div class="sub-card" style="margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;margin-bottom:4px;">
              <span><strong>初读直觉可信度：</strong>先凭第一眼拉一下滑杆，解剖后再回来对比</span>
              <strong class="mono-readout" id="caseGutOut">${st.gutScore} / 100</strong>
            </div>
            <input type="range" class="range" id="caseGutSlider" min="0" max="100" value="${st.gutScore}">
          </div>

          <h3 class="dossier-title">${esc(dossier.title)}</h3>
          <p class="dossier-source">${esc(dossier.sourceLine)}</p>

          <div class="proof-passage" style="margin-bottom:16px;">
            ${paraNums.map(pNum => `
              <p class="case-para">
                ${dossier.segments.filter(s => s.p === pNum).map(seg => {
                  const found = st.foundIds.includes(seg.id);
                  const sel = st.selectedSegId === seg.id;
                  const cls = [
                    "case-seg",
                    sel ? "is-selected" : "",
                    found && seg.kind === "flaw" ? "is-found-flaw" : "",
                    found && seg.kind === "gold" ? "is-found-gold" : ""
                  ].filter(Boolean).join(" ");
                  return `<span class="${cls}" data-seg="${seg.id}" tabindex="0" role="button">${esc(seg.text)}</span>`;
                }).join(" ")}
              </p>
            `).join("")}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12.5px;color:var(--muted);">操作方法：先点击上方任意一句 → 再在右侧选出最合适的解剖刀（或「标为真金」）。</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-ghost btn-sm" id="caseHintBtn">给个线索</button>
              <button type="button" class="btn btn-ghost btn-sm" id="caseRevealAllBtn">全部显影复盘</button>
            </div>
          </div>

          <!-- 淘金判决书 -->
          <div class="verdict-box">
            <span class="mono-tag gold-tag">GOLD-PANNING VERDICT · 终局淘金判决</span>
            <h4 style="margin:8px 0 10px;font-size:15.5px;">筛掉沙石、留住真金后，你准备采用哪一条结论？</h4>
            ${dossier.verdicts.map(v => {
              let cls = "";
              if (st.pickedVerdict === v.id) cls = v.type === "gold" ? "is-gold" : "is-wrong";
              return `<button type="button" class="verdict-opt ${cls}" data-vid="${v.id}">${esc(v.text)}</button>`;
            }).join("")}

            ${st.pickedVerdict ? (() => {
              const chosen = dossier.verdicts.find(v => v.id === st.pickedVerdict);
              return `
                <div class="feedback-banner ${chosen.type === "gold" ? "is-gold" : "is-warn"}">
                  <strong>${chosen.type === "gold" ? "✓ 结案成功！" : "✗ 再校准一下："}</strong>${esc(chosen.feedback)}
                </div>
                <div class="gold-sand-split" style="margin-top:12px;margin-bottom:0;">
                  <div class="gs-box gs-sand">
                    <div class="gs-head"><span class="gs-badge">本案滤出的沙石</span></div>
                    <p>${esc(dossier.sandSummary)}</p>
                  </div>
                  <div class="gs-box gs-gold">
                    <div class="gs-head"><span class="gs-badge">本案留下的真金</span></div>
                    <p>${esc(dossier.goldSummary)}</p>
                  </div>
                </div>
              `;
            })() : ""}
          </div>
        </div>
      </div>

      <!-- 右侧：11 把解剖刀工作台 -->
      <aside class="kit-panel">
        <div class="meter-row">
          <strong>案卷解剖进度</strong>
          <span class="mono-readout">${foundCount} / ${totalTargets} (${pct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>

        <div class="sub-card" style="margin-bottom:12px;">
          <span class="mono-tag">${selectedSeg ? "已选中待检句子" : "等待选句"}</span>
          <div style="margin-top:6px;font-size:13.5px;color:${selectedSeg ? "var(--ink)" : "var(--muted)"};">
            ${selectedSeg ? `「${esc(selectedSeg.text)}」` : "请在左侧文章中点击一句你想盘问（或认定为真金）的文字。"}
          </div>
        </div>

        <div style="font-size:12.5px;font-weight:700;color:var(--muted);">选择一把解剖刀切下去：</div>
        <div class="lens-rack">
          ${DATA.LENSES.map(lens => `
            <button type="button" class="lens-btn" data-layer="${lens.layer}" data-lens="${lens.id}" ${!selectedSeg ? "disabled" : ""} title="${esc(lens.trigger)}">
              <span class="lcode">${esc(lens.code)}</span>
              <span>${esc(lens.name)}</span>
            </button>
          `).join("")}
          <button type="button" class="lens-btn gold-lens" data-lens="GOLD" ${!selectedSeg ? "disabled" : ""}>
            ✦ 标为真金（克制、合理、可保留的内核）
          </button>
        </div>

        ${st.hintMsg ? `
          <div class="feedback-banner ${st.hintKind === "good" ? "is-good" : st.hintKind === "gold" ? "is-gold" : "is-warn"}" style="margin-top:6px;font-size:13px;">
            ${esc(st.hintMsg)}
          </div>
        ` : ""}

        <div style="margin-top:14px;font-size:12.5px;font-weight:700;color:var(--muted);">已显影解剖记录（${st.log.length}）</div>
        <div class="case-log">
          ${st.log.length === 0
            ? `<div style="font-size:13px;color:var(--muted);padding:10px 0;">尚无记录——选中左侧句子并用右侧解剖刀切出第一条线索吧。</div>`
            : st.log.map(item => `
              <div class="log-entry ${item.isGold ? "is-gold" : "is-flaw"}">
                <strong>${esc(item.badge)} · ${esc(item.title)}</strong>
                <div>${esc(item.explain)}</div>
                ${item.polite ? `<div class="log-polite"><strong>优雅发问：</strong>${esc(item.polite)}</div>` : ""}
              </div>
            `).join("")}
        </div>
      </aside>
    `;

    // Gut slider
    wrap.querySelector("#caseGutSlider").addEventListener("input", e => {
      st.gutScore = Number(e.target.value);
      wrap.querySelector("#caseGutOut").textContent = `${st.gutScore} / 100`;
    });

    // Segment click
    wrap.querySelectorAll("[data-seg]").forEach(el => {
      const pick = () => {
        st.selectedSegId = el.dataset.seg;
        st.hintMsg = "";
        renderCaseWorkspace(dossier.id);
      };
      el.addEventListener("click", pick);
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });

    // Lens apply
    wrap.querySelectorAll("[data-lens]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!selectedSeg) return;
        const tool = btn.dataset.lens;

        if (selectedSeg.kind === "context") {
          st.hintKind = "warn";
          st.hintMsg = `这句主要是背景或铺垫（${selectedSeg.explain}），不必强行挑刺——换一句承重或带主张/数据的句子试试！`;
          renderCaseWorkspace(dossier.id);
          return;
        }

        if (selectedSeg.kind === "gold") {
          if (tool === "GOLD") {
            if (!st.foundIds.includes(selectedSeg.id)) {
              st.foundIds.push(selectedSeg.id);
              st.log.unshift({
                isGold: true,
                badge: "✦ 真金",
                title: selectedSeg.goldTitle,
                explain: selectedSeg.explain,
                polite: ""
              });
            }
            st.hintKind = "gold";
            st.hintMsg = `漂亮！你没有见啥都杠，而是认出了这段话里值得保留的真金：${selectedSeg.goldTitle}。`;
          } else {
            st.hintKind = "warn";
            st.hintMsg = "先停一下！这句本身措辞克制、有事实基础，正是文章里不该一棒打死的「真金」——试试点下方的【✦ 标为真金】按钮！";
          }
          renderCaseWorkspace(dossier.id);
          return;
        }

        // selectedSeg.kind === "flaw"
        if (tool === "GOLD") {
          st.hintKind = "warn";
          st.hintMsg = "等等，这句里藏着货真价实的论证漏洞，不能算真金！提示：去查查它的「" +
            DATA.LENSES.find(l => l.id === selectedSeg.primaryLens).name + "」相关的层。";
        } else if (selectedSeg.lenses.includes(tool)) {
          const matchedLens = DATA.LENSES.find(l => l.id === tool);
          if (!st.foundIds.includes(selectedSeg.id)) {
            st.foundIds.push(selectedSeg.id);
            st.log.unshift({
              isGold: false,
              badge: `${matchedLens.code} ${matchedLens.name}`,
              title: selectedSeg.title,
              explain: selectedSeg.explain,
              polite: selectedSeg.polite
            });
          }
          st.hintKind = "good";
          st.hintMsg = `✓ 一刀切中！用【${matchedLens.code} ${matchedLens.name}】精准拆开了「${selectedSeg.title}」。`;
        } else {
          const rightLens = DATA.LENSES.find(l => l.id === selectedSeg.primaryLens);
          const rightLayer = DATA.LAYERS[rightLens.layer];
          st.hintKind = "warn";
          st.hintMsg = `这把刀不太对口哦！再细读一遍这句，核心破绽藏在【${rightLayer.name}】（例如关注一下「${rightLens.name}」）。`;
        }
        renderCaseWorkspace(dossier.id);
      });
    });

    // Hint button
    wrap.querySelector("#caseHintBtn").addEventListener("click", () => {
      const nextTodo = actionableSegs.find(s => !st.foundIds.includes(s.id));
      if (!nextTodo) {
        st.hintKind = "gold";
        st.hintMsg = "本案所有关键节点都已解剖完毕！请在下方选出你的终局淘金判决。";
      } else {
        st.selectedSegId = nextTodo.id;
        if (nextTodo.kind === "gold") {
          st.hintKind = "gold";
          st.hintMsg = "线索：已为你高亮一句克制、有现实依据的句子——它可能是沙里藏着的「真金」哦！";
        } else {
          const rl = DATA.LENSES.find(l => l.id === nextTodo.primaryLens);
          st.hintKind = "warn";
          st.hintMsg = `线索：已为你选中一处未解暗礁，试试从【${DATA.LAYERS[rl.layer].name}】里选一把跟「${rl.trigger}」有关的刀！`;
        }
      }
      renderCaseWorkspace(dossier.id);
    });

    // Reveal all button
    wrap.querySelector("#caseRevealAllBtn").addEventListener("click", () => {
      actionableSegs.forEach(seg => {
        if (st.foundIds.includes(seg.id)) return;
        st.foundIds.push(seg.id);
        if (seg.kind === "gold") {
          st.log.push({ isGold: true, badge: "✦ 真金", title: seg.goldTitle, explain: seg.explain, polite: "" });
        } else {
          const rl = DATA.LENSES.find(l => l.id === seg.primaryLens);
          st.log.push({ isGold: false, badge: `${rl.code} ${rl.name}`, title: seg.title, explain: seg.explain, polite: seg.polite });
        }
      });
      st.hintKind = "gold";
      st.hintMsg = "已展开本案全部解剖批注，逐条读完右侧记录，再在下方完成终局淘金判决。";
      renderCaseWorkspace(dossier.id);
    });

    // Verdict buttons
    wrap.querySelectorAll("[data-vid]").forEach(btn => {
      btn.addEventListener("click", () => {
        st.pickedVerdict = btn.dataset.vid;
        const chosen = dossier.verdicts.find(v => v.id === st.pickedVerdict);
        if (chosen && chosen.type === "gold" && !progress.casesDone.includes(dossier.id)) {
          progress.casesDone.push(dossier.id);
          saveProgress();
        }
        renderCaseWorkspace(dossier.id);
      });
    });
  }

  /* ==================== VIEW 4: FIELD AUDITOR & POCKET CARD ==================== */
  const audClaim = document.getElementById("audClaim");
  const audConclusion = document.getElementById("audConclusion");
  const audReason = document.getElementById("audReason");
  const audTrapGrid = document.getElementById("audTrapGrid");
  const audMissing = document.getElementById("audMissing");
  const audVerdict = document.getElementById("audVerdict");
  const audStatusMsg = document.getElementById("audStatusMsg");
  const auditScriptPreview = document.getElementById("auditScriptPreview");

  function initAuditorControls() {
    const presetHost = document.getElementById("auditorPresets");
    presetHost.innerHTML = DATA.AUDITOR_PRESETS.map(p => `
      <button type="button" class="preset-chip" data-preset="${p.id}">${esc(p.label)}</button>
    `).join("");

    presetHost.querySelectorAll("[data-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = DATA.AUDITOR_PRESETS.find(x => x.id === btn.dataset.preset);
        if (!p) return;
        audClaim.value = p.claim;
        audConclusion.value = p.conclusion;
        audReason.value = p.reason;
        audMissing.value = p.missing;
        audVerdict.value = p.verdict;
        audTrapGrid.querySelectorAll("input[type='checkbox']").forEach(cb => {
          cb.checked = p.traps.includes(cb.value);
        });
        updateAuditPreview();
        audStatusMsg.textContent = `已载入示例「${p.label}」，你可以直接改写成自己的真实案例。`;
      });
    });

    audTrapGrid.innerHTML = DATA.LENSES.filter(l => l.id !== "q01" && l.id !== "q02").map(l => `
      <label class="trap-toggle">
        <input type="checkbox" value="${l.id}">
        <span><strong>${esc(l.code)}</strong> ${esc(l.name)}</span>
      </label>
    `).join("");

    [audClaim, audConclusion, audReason, audMissing, audVerdict].forEach(el => {
      el.addEventListener("input", updateAuditPreview);
    });
    audTrapGrid.addEventListener("change", updateAuditPreview);
  }

  function getCheckedTraps() {
    return Array.from(audTrapGrid.querySelectorAll("input:checked")).map(cb => cb.value);
  }

  function buildAuditMarkdown() {
    const claim = audClaim.value.trim();
    const conclusion = audConclusion.value.trim();
    const reason = audReason.value.trim();
    const traps = getCheckedTraps();
    const missing = audMissing.value.trim();
    const verdict = audVerdict.value.trim();

    if (!claim && !conclusion && !traps.length && !missing && !verdict) {
      return "在上方填写一段真实观点（或点击一个「快速载入示例」），这里会自动生成一份可以直接在会议/群聊里发出的协作式提问备忘录。";
    }

    const lines = ["### 淘金解剖备忘录"];
    if (claim) lines.push(`- **原话摘录**：${claim}`);
    if (conclusion) lines.push(`- **先确认核心结论**：「先确认一下，你的核心建议是不是：${conclusion}？」`);
    if (reason) lines.push(`- **目前看到的承重理由**：${reason}`);
    if (traps.length) {
      lines.push("- **准备在现场优雅追问的问题**：");
      traps.forEach(tid => {
        const lens = DATA.LENSES.find(l => l.id === tid);
        if (lens) lines.push(`  - [${lens.code} ${lens.name}] ${lens.goldpan}`);
      });
    }
    if (missing) lines.push(`- **需要补齐的省略信息**：${missing}`);
    if (verdict) lines.push(`- **我的条件化合理结论**：${verdict}`);
    return lines.join("\n");
  }

  function updateAuditPreview() {
    if (auditScriptPreview) auditScriptPreview.textContent = buildAuditMarkdown();
  }

  document.getElementById("auditorForm").addEventListener("submit", e => {
    e.preventDefault();
    const text = buildAuditMarkdown();
    const title = audConclusion.value.trim() || audClaim.value.trim().slice(0, 32) || "未命名解剖记录";
    if (!audClaim.value.trim() && !audConclusion.value.trim()) {
      audStatusMsg.textContent = "请至少填写「原话摘录」或「核心结论」再保存。";
      return;
    }
    savedAudits.unshift({
      id: "aud-" + Date.now(),
      date: new Date().toLocaleDateString("zh-CN"),
      title,
      text,
      raw: {
        claim: audClaim.value.trim(),
        conclusion: audConclusion.value.trim(),
        reason: audReason.value.trim(),
        traps: getCheckedTraps(),
        missing: audMissing.value.trim(),
        verdict: audVerdict.value.trim()
      }
    });
    writeJSON(AUDITS_KEY, savedAudits);
    renderSavedAudits();
    audStatusMsg.textContent = "✓ 已保存到本机解剖档案！";
  });

  document.getElementById("copyAuditMdBtn").addEventListener("click", () => {
    const md = buildAuditMarkdown();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => {
        audStatusMsg.textContent = "✓ 已复制 Markdown 提问脚本到剪贴板";
      }).catch(() => {
        audStatusMsg.textContent = "请直接选中下方预览区文本复制";
      });
    } else {
      audStatusMsg.textContent = "请直接选中下方预览区文本复制";
    }
  });

  document.getElementById("clearAuditFormBtn").addEventListener("click", () => {
    audClaim.value = "";
    audConclusion.value = "";
    audReason.value = "";
    audMissing.value = "";
    audVerdict.value = "";
    audTrapGrid.querySelectorAll("input").forEach(cb => { cb.checked = false; });
    audStatusMsg.textContent = "";
    updateAuditPreview();
  });

  function renderSavedAudits() {
    const list = document.getElementById("savedAuditsList");
    const cnt = document.getElementById("savedAuditsCount");
    if (cnt) cnt.textContent = String(savedAudits.length);
    if (!list) return;
    if (!savedAudits.length) {
      list.innerHTML = `<div style="font-size:13.5px;color:var(--muted);">还没有保存的实战解剖记录。遇到让你拿不准的建议、广告或提案，来这里拆一条存下！</div>`;
      return;
    }
    list.innerHTML = savedAudits.map(item => `
      <div class="saved-audit-card">
        <div class="saved-audit-top">
          <strong>${esc(item.title)}</strong>
          <span>${esc(item.date)}</span>
        </div>
        <div style="white-space:pre-wrap;color:var(--ink-2);font-size:13px;margin-bottom:8px;">${esc(item.text)}</div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-ghost btn-sm" data-load-aud="${item.id}">载入编辑</button>
          <button type="button" class="btn btn-ghost btn-sm" data-del-aud="${item.id}">删除</button>
        </div>
      </div>
    `).join("");

    list.querySelectorAll("[data-load-aud]").forEach(btn => {
      btn.addEventListener("click", () => {
        const rec = savedAudits.find(x => x.id === btn.dataset.loadAud);
        if (!rec || !rec.raw) return;
        audClaim.value = rec.raw.claim || "";
        audConclusion.value = rec.raw.conclusion || "";
        audReason.value = rec.raw.reason || "";
        audMissing.value = rec.raw.missing || "";
        audVerdict.value = rec.raw.verdict || "";
        const traps = rec.raw.traps || [];
        audTrapGrid.querySelectorAll("input").forEach(cb => { cb.checked = traps.includes(cb.value); });
        updateAuditPreview();
        audStatusMsg.textContent = "已载入档案到表单。";
      });
    });

    list.querySelectorAll("[data-del-aud]").forEach(btn => {
      btn.addEventListener("click", () => {
        savedAudits = savedAudits.filter(x => x.id !== btn.dataset.delAud);
        writeJSON(AUDITS_KEY, savedAudits);
        renderSavedAudits();
      });
    });
  }

  /* ==================== POCKET CARD ==================== */
  function renderPocketCard() {
    const host = document.getElementById("pocketCardList");
    if (!host) return;
    host.innerHTML = DATA.LENSES.map(l => {
      const layer = DATA.LAYERS[l.layer];
      return `
        <div class="pocket-item">
          <div class="pocket-head">
            <div style="display:flex;align-items:center;gap:7px;">
              <span class="mono-tag">${esc(l.code)}</span>
              <strong>${esc(l.name)}</strong>
            </div>
            <span class="layer-pill" data-layer="${l.layer}" style="font-size:11px;padding:2px 8px;">${esc(layer.short)}</span>
          </div>
          <p class="pocket-trigger">触发暗号：${esc(l.trigger)}</p>
          ${phrasingMode === "both" ? `<div class="pocket-line bad">✗ 杠精版：「${esc(l.combative)}」</div>` : ""}
          ${phrasingMode !== "trigger" ? `<div class="pocket-line good">✓ 淘金版：「${esc(l.goldpan)}」</div>` : ""}
        </div>
      `;
    }).join("");
  }

  document.querySelectorAll("[data-pmode]").forEach(btn => {
    btn.addEventListener("click", () => {
      phrasingMode = btn.dataset.pmode;
      document.querySelectorAll("[data-pmode]").forEach(b => b.classList.toggle("is-active", b === btn));
      renderPocketCard();
    });
  });

  /* ==================== BOOT ==================== */
  renderHookSheet();
  initAuditorControls();
  updateMasteryUI();
  applyHash();
})();
