/* ============================================================
   《学会提问》· 淘金解剖台 · 12 台定制交互实验装置
   每课一机，零第三方依赖，纯原生 DOM + SVG
   ============================================================ */
window.AQ_LABS = (function () {
  "use strict";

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

  /* ==================== 1. 立场双面镜（M01） ==================== */
  function renderBiasMirror(host, data) {
    let topicIdx = 0;
    let stance = "pro";
    let scores = { pro: 65, con: 45 };
    let flipped = false;

    function draw() {
      const topic = data.topics[topicIdx];
      const sameSide = stance;
      const oppSide = stance === "pro" ? "con" : "pro";
      const gap = scores[sameSide] - scores[oppSide];

      let gapText = "";
      if (gap >= 15) {
        gapText = `温差 +${gap} 分：你给【支持自己立场】的论证明显放了水！其实两段话犯的是完全镜像的逻辑毛病。`;
      } else if (gap <= -10) {
        gapText = `温差 ${gap} 分：你反而对己方论证更苛刻——或者已经察觉到了双面镜陷阱，这是很罕见的强势批判直觉！`;
      } else {
        gapText = `温差 ${gap >= 0 ? "+" + gap : gap} 分：你对两边打了接近的分数！看看下面揭晓的镜像漏洞，核对一下是否两边都看穿了。`;
      }

      host.innerHTML = `
        <div class="tab-pills">
          ${data.topics.map((t, i) => `
            <button type="button" class="tab-pill ${i === topicIdx ? "is-active" : ""}" data-topic="${i}">议题 ${i + 1}：${esc(t.label)}</button>
          `).join("")}
        </div>

        <div class="sub-card" style="margin-bottom:14px;">
          <h4>步骤 1：先诚实选出你本来更倾向哪一边？</h4>
          <div class="tab-pills" style="margin-bottom:0;">
            ${topic.stances.map(s => `
              <button type="button" class="tab-pill ${stance === s.id ? "is-active" : ""}" data-stance="${s.id}">${esc(s.label)}</button>
            `).join("")}
          </div>
        </div>

        <div class="lab-grid-2">
          ${["pro", "con"].map(side => {
            const card = topic.cards[side];
            const isMine = side === stance;
            return `
              <div class="sub-card ${isMine ? "is-highlight" : ""}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;">
                  <span class="mono-tag">${esc(card.tag)}</span>
                  <span style="font-size:12px;color:var(--muted);">${isMine ? "与你立场一致" : "与你立场相反"}</span>
                </div>
                <p style="font-family:var(--font-serif);font-size:15px;line-height:1.75;color:var(--ink);">${esc(card.text)}</p>
                <div style="margin-top:12px;">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <span>你给这段论证的说服力打分：</span>
                    <strong class="mono-readout">${scores[side]} / 100</strong>
                  </div>
                  <input type="range" class="range" min="0" max="100" value="${scores[side]}" data-score="${side}">
                </div>
                ${flipped ? `<div class="feedback-banner is-warn" style="margin-top:10px;font-size:13px;"><strong>解剖透视：</strong>${esc(card.flawKey)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>

        <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
          <button type="button" class="btn btn-primary" data-flip="1">${flipped ? "重新隐藏透视" : "步骤 2：翻转立场双面镜，检测我的确认偏误温差"}</button>
        </div>

        ${flipped ? `
          <div class="feedback-banner is-gold">
            <strong>双面镜检测结果：</strong>${esc(gapText)}
            <div style="margin-top:6px;font-size:13px;color:var(--ink-2);">
              同立场打分 <strong>${scores[sameSide]}</strong> vs 反立场打分 <strong>${scores[oppSide]}</strong> —— 记住这一刻的体感：<strong>凡是你读完心里暗爽、频频点头的话，最需要立刻启动强势批判性思维。</strong>
            </div>
          </div>
        ` : ""}
      `;

      host.querySelectorAll("[data-topic]").forEach(btn => {
        btn.addEventListener("click", () => {
          topicIdx = Number(btn.dataset.topic);
          flipped = false;
          scores = { pro: 65, con: 45 };
          draw();
        });
      });
      host.querySelectorAll("[data-stance]").forEach(btn => {
        btn.addEventListener("click", () => {
          stance = btn.dataset.stance;
          draw();
        });
      });
      host.querySelectorAll("[data-score]").forEach(inp => {
        inp.addEventListener("input", () => {
          scores[inp.dataset.score] = Number(inp.value);
          const out = inp.previousElementSibling.querySelector(".mono-readout");
          if (out) out.textContent = `${inp.value} / 100`;
        });
      });
      const flipBtn = host.querySelector("[data-flip]");
      if (flipBtn) {
        flipBtn.addEventListener("click", () => {
          flipped = !flipped;
          draw();
        });
      }
    }
    draw();
  }

  /* ==================== 2. 文本手术荧光笔（M02） ==================== */
  function renderHighlighter(host, data) {
    let caseIdx = 0;
    let activeTool = "conclusion";
    let marks = {};
    let pickedIssue = null;
    let checked = false;

    const ROLE_NAMES = { conclusion: "核心结论", reason: "支撑理由", bg: "背景噪音" };

    function draw() {
      const c = data.cases[caseIdx];
      let correctCount = 0;
      if (checked) {
        c.sentences.forEach(s => { if (marks[s.id] === s.role) correctCount++; });
      }

      host.innerHTML = `
        <div class="tab-pills">
          ${data.cases.map((item, i) => `
            <button type="button" class="tab-pill ${i === caseIdx ? "is-active" : ""}" data-cidx="${i}">切片段 ${i + 1} · ${esc(item.source)}</button>
          `).join("")}
        </div>

        <div class="hl-tools">
          <span style="font-size:12.5px;color:var(--muted);align-self:center;font-weight:600;">当前荧光笔：</span>
          ${["conclusion", "reason", "bg"].map(r => `
            <button type="button" class="hl-tool ${activeTool === r ? "is-active" : ""}" data-role="${r}">[${ROLE_NAMES[r]}]</button>
          `).join("")}
        </div>

        <div>
          ${c.sentences.map(s => {
            const m = marks[s.id] || "";
            const isRight = checked && m === s.role;
            const isWrong = checked && m && m !== s.role;
            return `
              <button type="button" class="hl-sentence" data-sid="${s.id}" data-mark="${m}">
                ${m ? `<span class="hl-mark-tag">${ROLE_NAMES[m]}${checked ? (isRight ? " ✓" : " ✗") : ""}</span>` : `<span class="hl-mark-tag" style="opacity:0.55;">点击标注</span>`}
                ${esc(s.text)}
                ${checked ? `<div style="margin-top:6px;font-family:var(--font-sans);font-size:12.5px;color:${isRight ? "var(--c-good)" : "var(--c-fracture)"};">标准角色：【${ROLE_NAMES[s.role]}】— ${esc(s.tip)}</div>` : ""}
              </button>
            `;
          }).join("")}
        </div>

        <div class="sub-card" style="margin-top:12px;">
          <h4>${esc(c.issuePrompt)}</h4>
          <div class="tab-pills" style="margin-bottom:0;">
            <button type="button" class="tab-pill ${pickedIssue === "descriptive" ? "is-active" : ""}" data-issue="descriptive">描述性论题（争「是不是 / 会不会」）</button>
            <button type="button" class="tab-pill ${pickedIssue === "prescriptive" ? "is-active" : ""}" data-issue="prescriptive">规定性论题（争「该不该 / 值不值」）</button>
          </div>
          ${checked ? `
            <div style="margin-top:10px;font-size:13.5px;color:${pickedIssue === c.issueType ? "var(--c-good)" : "var(--c-fracture)"};">
              ${pickedIssue === c.issueType ? "✓ 论题分类正确！" : "✗ 分类有偏差："} ${rich(c.issueExplain)}
            </div>
          ` : ""}
        </div>

        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-check="1">核对手术标注</button>
          <button type="button" class="btn btn-ghost" data-reset="1">清空重标</button>
        </div>

        ${checked ? `
          <div class="feedback-banner ${correctCount === c.sentences.length && pickedIssue === c.issueType ? "is-good" : "is-warn"}">
            句子标注命中 <strong>${correctCount} / ${c.sentences.length}</strong> 句。记住技巧：<strong>先找「作者最希望你点头的那一句（结论）」，再反向检查其他句子是不是在回答「凭什么」。</strong>
          </div>
        ` : ""}
      `;

      host.querySelectorAll("[data-cidx]").forEach(btn => {
        btn.addEventListener("click", () => {
          caseIdx = Number(btn.dataset.cidx);
          marks = {};
          pickedIssue = null;
          checked = false;
          draw();
        });
      });
      host.querySelectorAll("[data-role]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeTool = btn.dataset.role;
          draw();
        });
      });
      host.querySelectorAll("[data-sid]").forEach(btn => {
        btn.addEventListener("click", () => {
          const sid = btn.dataset.sid;
          marks[sid] = marks[sid] === activeTool ? "" : activeTool;
          checked = false;
          draw();
        });
      });
      host.querySelectorAll("[data-issue]").forEach(btn => {
        btn.addEventListener("click", () => {
          pickedIssue = btn.dataset.issue;
          checked = false;
          draw();
        });
      });
      host.querySelector("[data-check]").addEventListener("click", () => { checked = true; draw(); });
      host.querySelector("[data-reset]").addEventListener("click", () => { marks = {}; pickedIssue = null; checked = false; draw(); });
    }
    draw();
  }

  /* ==================== 3. 论证承重墙测试（M03） ==================== */
  function renderPillarStress(host, data) {
    let picked = [];
    let tested = false;

    function draw() {
      const pickedCards = picked.map(id => data.cards.find(c => c.id === id)).filter(Boolean);
      const trueCount = pickedCards.filter(c => c.isReason).length;
      const fakeCount = pickedCards.filter(c => !c.isReason).length;
      const isSolid = tested && trueCount === 3 && fakeCount === 0;
      const isTilted = tested && !isSolid;

      host.innerHTML = `
        <div class="roof-stage">
          <div class="roof-beam ${isSolid ? "is-solid" : isTilted ? "is-tilted" : ""}">
            ${esc(data.conclusion)}
          </div>
          <div class="pillar-slots">
            ${[0, 1, 2].map(i => {
              const card = pickedCards[i];
              if (!card) return `<div class="pillar-slot">承重柱位 ${i + 1}（从下方点选）</div>`;
              const weak = tested && !card.isReason;
              return `
                <div class="pillar-slot is-filled ${weak ? "is-weak" : ""}">
                  <div>
                    <div style="font-size:11px;font-family:var(--font-mono);margin-bottom:3px;">${tested ? (card.isReason ? "✓ 实心承重柱" : "✗ 泡沫伪柱！") : "已置入柱位 " + (i + 1)}</div>
                    ${esc(card.text.slice(0, 34))}…
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <p style="font-size:13px;color:var(--muted);margin:0 0 10px;">从下面 6 句话里选出 <strong>3 根真正起承重作用的理由</strong>（已选 ${picked.length} / 3）：</p>
        <div class="candidate-list">
          ${data.cards.map(c => {
            const on = picked.includes(c.id);
            let cls = on ? "is-picked" : "";
            if (tested && on) cls = c.isReason ? "is-right" : "is-wrong";
            return `
              <button type="button" class="cand-btn ${cls}" data-pid="${c.id}">
                <div>${esc(c.text)}</div>
                ${tested ? `<div style="margin-top:6px;font-size:12px;color:${c.isReason ? "var(--c-good)" : "var(--c-fracture)"};"><strong>${esc(c.kind)}：</strong>${esc(c.explain)}</div>` : ""}
              </button>
            `;
          }).join("")}
        </div>

        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-test="1" ${picked.length === 0 ? "disabled" : ""}>启动承重压力测试</button>
          <button type="button" class="btn btn-ghost" data-reset="1">重选柱子</button>
        </div>

        ${tested ? `
          <div class="feedback-banner ${isSolid ? "is-good" : "is-warn"}">
            ${isSolid
              ? "<strong>承重测试通过！</strong>三根柱子全部经受住了「因为……所以……」检验：有工时统计、有替代收益、有试点证据。情绪发泄和同义反复被你精准挡在了门外。"
              : `<strong>屋顶倾斜！</strong>你选入了 ${trueCount} 根真理由、${fakeCount} 根伪理由/背景句（共需 3 根真理由）。点击每张卡片下方的诊断，再换掉泡沫柱试试！`}
          </div>
        ` : ""}
      `;

      host.querySelectorAll("[data-pid]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.pid;
          if (picked.includes(id)) {
            picked = picked.filter(x => x !== id);
          } else if (picked.length < 3) {
            picked = [...picked, id];
          }
          tested = false;
          draw();
        });
      });
      host.querySelector("[data-test]").addEventListener("click", () => { tested = true; draw(); });
      host.querySelector("[data-reset]").addEventListener("click", () => { picked = []; tested = false; draw(); });
    }
    draw();
  }

  /* ==================== 4. 词义显微镜（M04） ==================== */
  function renderSemanticDrift(host, data) {
    let cIdx = 0;
    let dIdx = 0;

    function draw() {
      const c = data.cases[cIdx];
      const def = c.defs[dIdx];
      host.innerHTML = `
        <div class="tab-pills">
          ${data.cases.map((item, i) => `
            <button type="button" class="tab-pill ${i === cIdx ? "is-active" : ""}" data-cidx="${i}">${esc(item.title)}</button>
          `).join("")}
        </div>

        <div class="drift-quote">
          ${esc(c.textBefore)}<span class="drift-word">${esc(c.keyword)}</span>${esc(c.textMid)}<span class="drift-word">${esc(c.keyword2)}</span>${esc(c.textAfter)}
        </div>

        <div class="lab-grid-2">
          ${c.defs.map((d, i) => `
            <button type="button" class="sub-card ${i === dIdx ? "is-highlight" : ""}" style="text-align:left;cursor:pointer;" data-didx="${i}">
              <span class="mono-tag" style="margin-bottom:8px;">${i === 0 ? "镜头 A" : "镜头 B"}</span>
              <h4>${esc(d.label)}</h4>
              <p>${esc(d.meaning)}</p>
            </button>
          `).join("")}
        </div>

        <div class="feedback-banner ${dIdx === 0 ? "is-warn" : "is-gold"}">
          <strong>把关键词锁死在这个定义后，原论证发生了什么？</strong>
          <div style="margin-top:5px;">${esc(def.verdict)}</div>
        </div>
      `;

      host.querySelectorAll("[data-cidx]").forEach(b => b.addEventListener("click", () => { cIdx = Number(b.dataset.cidx); dIdx = 0; draw(); }));
      host.querySelectorAll("[data-didx]").forEach(b => b.addEventListener("click", () => { dIdx = Number(b.dataset.didx); draw(); }));
    }
    draw();
  }

  /* ==================== 5. 隐形桥架设器与价值天平（M05） ==================== */
  function renderValueBridge(host, data) {
    let cIdx = 0;
    let tilt = "left";
    let picked = [];
    let checked = false;

    function draw() {
      const c = data.cases[cIdx];
      const rightIds = c.planks.filter(p => p.correct).map(p => p.id);
      const isConnected = checked && picked.length === 2 && picked.every(id => rightIds.includes(id));

      host.innerHTML = `
        <div class="tab-pills">
          ${data.cases.map((item, i) => `
            <button type="button" class="tab-pill ${i === cIdx ? "is-active" : ""}" data-cidx="${i}">${esc(item.title)}</button>
          `).join("")}
        </div>

        <div class="seesaw-bar">
          <div>
            <strong>角色反转价值天平：</strong>
            <span style="color:var(--muted);">点右侧按钮切换视角，感受谁排在前面</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="tab-pill ${tilt === "left" ? "is-active" : ""}" data-tilt="left">作者优先：${esc(c.valuePair.left)}</button>
            <button type="button" class="tab-pill ${tilt === "right" ? "is-active" : ""}" data-tilt="right">反方优先：${esc(c.valuePair.right)}</button>
          </div>
        </div>

        ${tilt === "right" ? `
          <div class="feedback-banner is-gold" style="margin-top:0;margin-bottom:14px;">
            <strong>角色反转生效！</strong>当你把「${esc(c.valuePair.right)}」放到更高顺位时，原论证立刻显得刺眼——你刚刚定位到的，就是作者没明说的<strong>价值观假设</strong>。
          </div>
        ` : ""}

        <div class="bridge-viz">
          <div class="bridge-pier">
            <span class="mono-tag" style="margin-bottom:6px;">可见理由</span>
            <div>${esc(c.reason)}</div>
          </div>
          <div class="bridge-gap ${isConnected ? "is-connected" : ""}">
            <span>${isConnected ? "✓ 隐形桥已接通" : "逻辑断口"}</span>
            <span style="font-size:11px;margin-top:4px;font-weight:500;">${isConnected ? "价值观 + 描述性双假设就位" : "缺少 2 块未明说假设"}</span>
          </div>
          <div class="bridge-pier">
            <span class="mono-tag" style="margin-bottom:6px;">可见结论</span>
            <div>${esc(c.conclusion)}</div>
          </div>
        </div>

        <p style="font-size:13px;color:var(--muted);margin:0 0 8px;">从下面 4 块木板中，挑出真正能接通断桥的 <strong>2 块隐形假设</strong>（已选 ${picked.length} / 2）：</p>
        <div class="candidate-list">
          ${c.planks.map(p => {
            const on = picked.includes(p.id);
            let cls = on ? "is-picked" : "";
            if (checked && on) cls = p.correct ? "is-right" : "is-wrong";
            return `
              <button type="button" class="cand-btn ${cls}" data-plk="${p.id}">
                <div>${esc(p.text)}</div>
                ${checked ? `<div style="margin-top:6px;font-size:12px;color:${p.correct ? "var(--c-good)" : "var(--c-fracture)"};">${esc(p.explain)}</div>` : ""}
              </button>
            `;
          }).join("")}
        </div>

        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-check="1" ${picked.length < 2 ? "disabled" : ""}>架上木板，测试通路</button>
          <button type="button" class="btn btn-ghost" data-reset="1">重选</button>
        </div>

        ${checked ? `
          <div class="feedback-banner ${isConnected ? "is-good" : "is-warn"}">
            ${isConnected
              ? "<strong>双桥板精准卡位！</strong>你看，只有当「价值排序」和「现实运转假设」同时成立时，理由才能真正推向结论；只要你拆掉其中任何一块，整个论证就需要重新商量。"
              : "<strong>还没接通！</strong>注意区分「无关背景事实」与「没说出口但缺了它推理就断掉的假设」。看看上面的逐项提示再调一次。"}
          </div>
        ` : ""}
      `;

      host.querySelectorAll("[data-cidx]").forEach(b => b.addEventListener("click", () => { cIdx = Number(b.dataset.cidx); tilt = "left"; picked = []; checked = false; draw(); }));
      host.querySelectorAll("[data-tilt]").forEach(b => b.addEventListener("click", () => { tilt = b.dataset.tilt; draw(); }));
      host.querySelectorAll("[data-plk]").forEach(b => b.addEventListener("click", () => {
        const id = b.dataset.plk;
        if (picked.includes(id)) picked = picked.filter(x => x !== id);
        else if (picked.length < 2) picked = [...picked, id];
        checked = false;
        draw();
      }));
      host.querySelector("[data-check]").addEventListener("click", () => { checked = true; draw(); });
      host.querySelector("[data-reset]").addEventListener("click", () => { picked = []; checked = false; draw(); });
    }
    draw();
  }

  /* ==================== 6. 逻辑断点探测器（M06） ==================== */
  function renderLogicJump(host, data) {
    let idx = 0;
    let answers = {};

    function draw() {
      const sc = data.scenarios[idx];
      const chosenId = answers[sc.id] || null;
      const chosenObj = sc.choices.find(x => x.id === chosenId);
      const solvedCount = data.scenarios.filter(s => {
        const a = answers[s.id];
        return a && s.choices.find(c => c.id === a && c.correct);
      }).length;

      host.innerHTML = `
        <div class="tab-pills">
          ${data.scenarios.map((s, i) => {
            const ok = answers[s.id] && s.choices.find(c => c.id === answers[s.id] && c.correct);
            return `<button type="button" class="tab-pill ${i === idx ? "is-active" : ""}" data-sidx="${i}">${i + 1}. ${esc(s.scene)}${ok ? " ✓" : ""}</button>`;
          }).join("")}
        </div>

        <div class="drift-quote" style="white-space:pre-line;">${esc(sc.quote)}</div>

        <p style="font-size:13.5px;font-weight:700;margin:0 0 8px;">别急着背名词：先用大白话选出这段话用了哪种「推理跳步戏法」？</p>
        <div class="quiz-opts">
          ${sc.choices.map(ch => {
            let cls = "";
            if (chosenId) {
              if (ch.correct) cls = "is-right";
              else if (ch.id === chosenId) cls = "is-wrong";
            }
            return `<button type="button" class="cand-btn ${cls}" data-ch="${ch.id}">${esc(ch.text)}</button>`;
          }).join("")}
        </div>

        ${chosenObj ? `
          <div class="feedback-banner ${chosenObj.correct ? "is-good" : "is-warn"}">
            <div style="margin-bottom:6px;">
              <strong>${chosenObj.correct ? "✓ 精准抓包！" : "✗ 还没抓准："}经典名称是【${esc(sc.name)}】</strong>
            </div>
            <div style="margin-bottom:8px;">${esc(sc.mechanism)}</div>
            <div class="log-polite"><strong>现场优雅反问（不甩术语）：</strong>${esc(sc.counter)}</div>
          </div>
        ` : ""}

        <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--muted);">
          <span>已破案：<strong>${solvedCount} / ${data.scenarios.length}</strong></span>
          ${idx < data.scenarios.length - 1 ? `<button type="button" class="btn btn-sm btn-ghost" data-next="1">下一段对话 →</button>` : ""}
        </div>
      `;

      host.querySelectorAll("[data-sidx]").forEach(b => b.addEventListener("click", () => { idx = Number(b.dataset.sidx); draw(); }));
      host.querySelectorAll("[data-ch]").forEach(b => b.addEventListener("click", () => { answers[sc.id] = b.dataset.ch; draw(); }));
      const nextBtn = host.querySelector("[data-next]");
      if (nextBtn) nextBtn.addEventListener("click", () => { idx++; draw(); });
    }
    draw();
  }

  /* ==================== 7. 证据成色天平（M07） ==================== */
  function renderEvidenceLadder(host, data) {
    let activeId = data.cards[0].id;
    let grades = {};
    let inspected = {};
    let checked = false;
    const TIERS = { high: "高成色证据", mid: "中等谨慎参考", low: "低成色警示" };

    function draw() {
      const active = data.cards.find(c => c.id === activeId) || data.cards[0];
      inspected[active.id] = true;
      const gradedCount = Object.keys(grades).length;
      const rightCount = data.cards.filter(c => grades[c.id] === c.tier).length;

      host.innerHTML = `
        <div class="sub-card" style="margin-bottom:14px;">
          <span class="mono-tag">待检验主张</span>
          <strong style="display:block;margin-top:6px;font-size:15.5px;">${esc(data.claim)}</strong>
        </div>

        <div class="lab-grid-2">
          <div>
            <p style="font-size:12.5px;color:var(--muted);margin:0 0 8px;">点击左侧 5 张证据卡，逐张做 3 步质询并评定成色（已评级 ${gradedCount}/5）：</p>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${data.cards.map((c, i) => {
                const g = grades[c.id];
                let badge = g ? TIERS[g] : "待过秤";
                let badgeColor = "var(--muted)";
                if (checked && g) {
                  badgeColor = g === c.tier ? "var(--c-good)" : "var(--c-bad)";
                  badge += g === c.tier ? " ✓" : ` (应为:${TIERS[c.tier]})`;
                }
                return `
                  <button type="button" class="cand-btn ${c.id === activeId ? "is-picked" : ""}" data-ev="${c.id}">
                    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                      <strong>#${i + 1} ${esc(c.source)}</strong>
                      <span style="color:${badgeColor};font-weight:700;">${esc(badge)}</span>
                    </div>
                    <div style="font-size:13px;color:var(--ink-2);">${esc(c.quote.slice(0, 42))}…</div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <div class="sub-card">
            <span class="mono-tag">三步过秤质询台</span>
            <h4 style="margin-top:8px;">${esc(active.source)}</h4>
            <p style="font-family:var(--font-serif);font-size:15px;color:var(--ink);">${esc(active.quote)}</p>

            <div style="margin:12px 0;display:flex;flex-direction:column;gap:7px;">
              ${active.checks.map(ck => `
                <div style="padding:8px 10px;border-radius:8px;background:var(--surface);border:1px solid var(--line);font-size:13px;">
                  <strong>${esc(ck.q)}：</strong>${esc(ck.a)}
                </div>
              `).join("")}
            </div>

            <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">给这张证据定级：</div>
            <div class="tab-pills" style="margin-bottom:8px;">
              ${["high", "mid", "low"].map(t => `
                <button type="button" class="tab-pill ${grades[active.id] === t ? "is-active" : ""}" data-grade="${t}">${TIERS[t]}</button>
              `).join("")}
            </div>

            ${checked ? `<div class="feedback-banner is-gold" style="margin-top:8px;font-size:13px;"><strong>审定结论：</strong>${esc(active.verdict)}</div>` : ""}
          </div>
        </div>

        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-primary" data-check="1" ${gradedCount < 3 ? "disabled" : ""}>核对全部成色评级</button>
          <button type="button" class="btn btn-ghost" data-reset="1">重评</button>
          ${checked ? `<span style="font-size:13.5px;font-weight:700;color:var(--c-evidence);">命中 ${rightCount} / ${data.cards.length} 张</span>` : ""}
        </div>
      `;

      host.querySelectorAll("[data-ev]").forEach(b => b.addEventListener("click", () => { activeId = b.dataset.ev; draw(); }));
      host.querySelectorAll("[data-grade]").forEach(b => b.addEventListener("click", () => { grades[active.id] = b.dataset.grade; checked = false; draw(); }));
      host.querySelector("[data-check]").addEventListener("click", () => { checked = true; draw(); });
      host.querySelector("[data-reset]").addEventListener("click", () => { grades = {}; checked = false; draw(); });
    }
    draw();
  }

  /* ==================== 8. 研究作弊台 + 类比解剖（M08） ==================== */
  function renderStudyRigger(host, data) {
    let mode = "study";
    let riggedState = { sample: false, wording: false, scale: false };
    let anIdx = 0;
    let showDiff = false;

    function draw() {
      const pct = data.levers.reduce((acc, lv) => acc + (riggedState[lv.id] ? lv.rigged.delta : 0), data.baseRate);
      const riggedCount = Object.values(riggedState).filter(Boolean).length;

      host.innerHTML = `
        <div class="tab-pills">
          <button type="button" class="tab-pill ${mode === "study" ? "is-active" : ""}" data-mode="study">模式 A：调研报告反向作弊台</button>
          <button type="button" class="tab-pill ${mode === "analogy" ? "is-active" : ""}" data-mode="analogy">模式 B：类比双栏解剖</button>
        </div>

        ${mode === "study" ? `
          <div class="big-headline-box">
            <div style="font-size:12px;opacity:0.75;font-family:var(--font-mono);margin-bottom:4px;">LIVE PR HEADLINE · 真实全量满意度其实仅 ${data.baseRate}%</div>
            <div class="big-pct">${pct}%</div>
            <div style="font-size:15px;margin-top:4px;">「最新调研显示：<strong>${pct}%</strong> 的用户对本次改版表示认可与满意！」</div>
            <div style="height:8px;border-radius:999px;background:rgba(255,255,255,0.16);margin:12px auto 0;max-width:420px;overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:${riggedCount === 0 ? "#4ade80" : "#f0b429"};transition:width 0.25s ease;"></div>
            </div>
          </div>

          ${data.levers.map(lv => {
            const isRigged = riggedState[lv.id];
            return `
              <div class="lever-row">
                <div class="lever-name">${esc(lv.name)}</div>
                <button type="button" class="lever-opt is-honest ${!isRigged ? "is-active" : ""}" data-lv="${lv.id}" data-val="0">
                  <strong>规范做法 (+0%)</strong>
                  <div style="margin-top:3px;color:var(--ink-2);">${esc(lv.honest.label)}</div>
                </button>
                <button type="button" class="lever-opt is-rigged ${isRigged ? "is-active" : ""}" data-lv="${lv.id}" data-val="1">
                  <strong>注水操弄 (+${lv.rigged.delta}%)</strong>
                  <div style="margin-top:3px;color:var(--ink-2);">${esc(lv.rigged.label)}</div>
                </button>
              </div>
            `;
          }).join("")}

          <div class="feedback-banner ${riggedCount === 0 ? "is-good" : "is-warn"}">
            ${riggedCount === 0
              ? "<strong>当前处于诚实基准（42%）。</strong>试着逐个点亮右侧的「注水操弄」，看一个没有伪造单条填表记录的调查，是如何合法地把 42% 变成 93% 的！"
              : `<strong>已启用 ${riggedCount} 项隐蔽注水（虚增 +${pct - data.baseRate}%）：</strong>` + data.levers.filter(l => riggedState[l.id]).map(l => `<div style="margin-top:4px;">• <strong>${esc(l.name)}：</strong>${esc(l.rigged.note)}</div>`).join("")}
          </div>
        ` : (() => {
          const an = data.analogies[anIdx];
          return `
            <div class="tab-pills">
              ${data.analogies.map((a, i) => `
                <button type="button" class="tab-pill ${i === anIdx ? "is-active" : ""}" data-aidx="${i}">${esc(a.title)}</button>
              `).join("")}
            </div>
            <div class="drift-quote">${esc(an.claim)}</div>
            <div class="lab-grid-2">
              <div class="sub-card">
                <h4>表面相似之处（作者只给你看这一栏）</h4>
                <ul style="margin:0;padding-left:18px;font-size:14px;">
                  ${an.similarities.map(s => `<li style="margin-bottom:6px;">${esc(s)}</li>`).join("")}
                </ul>
              </div>
              <div class="sub-card ${showDiff ? "is-highlight" : ""}">
                <h4>决定成败的关键差异</h4>
                ${showDiff ? `
                  <ul style="margin:0;padding-left:18px;font-size:14px;">
                    ${an.keyDiffs.map(d => `<li style="margin-bottom:6px;">${esc(d)}</li>`).join("")}
                  </ul>
                ` : `
                  <p>先自己停顿 5 秒想一想：这两件事在哪个决定结果的维度上根本不同？</p>
                  <button type="button" class="btn btn-primary btn-sm" data-showdiff="1">揭晓关键差异</button>
                `}
              </div>
            </div>
            ${showDiff ? `<div class="feedback-banner is-gold"><strong>类比审定：</strong>${rich(an.verdict)}</div>` : ""}
          `;
        })()}
      `;

      host.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => { mode = b.dataset.mode; draw(); }));
      host.querySelectorAll("[data-lv]").forEach(b => b.addEventListener("click", () => {
        riggedState[b.dataset.lv] = b.dataset.val === "1";
        draw();
      }));
      host.querySelectorAll("[data-aidx]").forEach(b => b.addEventListener("click", () => { anIdx = Number(b.dataset.aidx); showDiff = false; draw(); }));
      const sd = host.querySelector("[data-showdiff]");
      if (sd) sd.addEventListener("click", () => { showDiff = true; draw(); });
    }
    draw();
  }

  /* ==================== 9. 因果分叉图 SVG（M09） ==================== */
  function renderCausalFork(host, data) {
    let cIdx = 0;
    let mIdx = 0;

    function buildSvg(c, diagram) {
      const aFill = "var(--c-skeleton-bg)";
      const aStroke = "var(--c-skeleton)";
      const bFill = "var(--c-evidence-bg)";
      const bStroke = "var(--c-evidence)";
      const cFill = "var(--c-fracture-bg)";
      const cStroke = "var(--c-fracture)";

      let arrows = "";
      let showC = false;
      if (diagram === "direct") {
        arrows = `<line x1="205" y1="120" x2="385" y2="120" stroke="${aStroke}" stroke-width="4" marker-end="url(#arr-blue)"/>
                  <text x="295" y="106" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="700">直接导致</text>`;
      } else if (diagram === "reverse") {
        arrows = `<line x1="385" y1="120" x2="205" y2="120" stroke="${cStroke}" stroke-width="4" marker-end="url(#arr-orange)"/>
                  <text x="295" y="106" text-anchor="middle" fill="${cStroke}" font-size="13" font-weight="700">方向反了！(B → A)</text>`;
      } else if (diagram === "third") {
        showC = true;
        arrows = `<line x1="265" y1="54" x2="145" y2="100" stroke="${cStroke}" stroke-width="3.5" marker-end="url(#arr-orange)"/>
                  <line x1="325" y1="54" x2="445" y2="100" stroke="${cStroke}" stroke-width="3.5" marker-end="url(#arr-orange)"/>
                  <line x1="205" y1="126" x2="385" y2="126" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 5"/>
                  <text x="295" y="148" text-anchor="middle" fill="var(--muted)" font-size="12">表面相关（并非直接因果）</text>`;
      } else {
        showC = true;
        arrows = `<line x1="205" y1="120" x2="385" y2="120" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5" marker-end="url(#arr-gray)"/>
                  <line x1="320" y1="56" x2="445" y2="100" stroke="${cStroke}" stroke-width="3.5" marker-end="url(#arr-orange)"/>
                  <text x="295" y="108" text-anchor="middle" fill="var(--muted)" font-size="12">微弱/偶然/自然波动</text>`;
      }

      return `
        <svg class="causal-svg" viewBox="0 0 600 180" role="img" aria-label="因果路径示意图">
          <defs>
            <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--c-skeleton)"/>
            </marker>
            <marker id="arr-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--c-fracture)"/>
            </marker>
            <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--muted)"/>
            </marker>
          </defs>

          ${showC ? `
            <rect x="175" y="12" width="240" height="44" rx="10" fill="${cFill}" stroke="${cStroke}" stroke-width="2"/>
            <text x="295" y="39" text-anchor="middle" fill="var(--ink)" font-size="13.5" font-weight="700">${esc(c.nodeC)}</text>
          ` : `
            <text x="295" y="34" text-anchor="middle" fill="var(--muted)" font-size="12">（隐藏第三因尚未纳入视野）</text>
          `}

          ${arrows}

          <rect x="28" y="96" width="175" height="52" rx="10" fill="${aFill}" stroke="${aStroke}" stroke-width="2"/>
          <text x="115" y="127" text-anchor="middle" fill="var(--ink)" font-size="13.5" font-weight="700">${esc(c.nodeA)}</text>

          <rect x="388" y="96" width="184" height="52" rx="10" fill="${bFill}" stroke="${bStroke}" stroke-width="2"/>
          <text x="480" y="127" text-anchor="middle" fill="var(--ink)" font-size="13.5" font-weight="700">${esc(c.nodeB)}</text>
        </svg>
      `;
    }

    function draw() {
      const c = data.cases[cIdx];
      const m = c.models[mIdx];

      host.innerHTML = `
        <div class="tab-pills">
          ${data.cases.map((item, i) => `
            <button type="button" class="tab-pill ${i === cIdx ? "is-active" : ""}" data-cidx="${i}">案例 ${i + 1}</button>
          `).join("")}
        </div>

        <div class="sub-card" style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong>${esc(c.headline)}</strong>
          <span class="mono-tag gold-tag">观测相关性保持不变 · 4 种假说均兼容</span>
        </div>

        <div class="causal-svg-wrap">${buildSvg(c, m.diagram)}</div>

        <div class="tab-pills">
          ${c.models.map((mod, i) => `
            <button type="button" class="tab-pill ${i === mIdx ? "is-active" : ""}" data-midx="${i}">${esc(mod.name)}</button>
          `).join("")}
        </div>

        <div class="feedback-banner ${mIdx === 0 ? "is-warn" : "is-gold"}">
          <div style="font-family:var(--font-mono);font-size:13px;margin-bottom:6px;"><strong>路径机制：</strong>${esc(m.formula)}</div>
          <div>${esc(m.verdict)}</div>
        </div>
      `;

      host.querySelectorAll("[data-cidx]").forEach(b => b.addEventListener("click", () => { cIdx = Number(b.dataset.cidx); mIdx = 0; draw(); }));
      host.querySelectorAll("[data-midx]").forEach(b => b.addEventListener("click", () => { mIdx = Number(b.dataset.midx); draw(); }));
    }
    draw();
  }

  /* ==================== 10. 三合一数据魔术控制台（M10） ==================== */
  function renderStatMagic(host, data) {
    let tab = "avg";
    let bossSalary = data.bossDefault;
    let absMode = "scary";
    let yFloor = 0;

    function calcMean(arr) { return arr.reduce((a, b) => a + b, 0) / arr.length; }
    function calcMedian(arr) {
      const s = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(s.length / 2);
      return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
    }

    function draw() {
      host.innerHTML = `
        <div class="tab-pills">
          <button type="button" class="tab-pill ${tab === "avg" ? "is-active" : ""}" data-tab="avg">仪器 1：三均数分裂仪</button>
          <button type="button" class="tab-pill ${tab === "pct" ? "is-active" : ""}" data-tab="pct">仪器 2：百分比 vs 绝对数</button>
          <button type="button" class="tab-pill ${tab === "axis" ? "is-active" : ""}" data-tab="axis">仪器 3：截断纵轴放大镜</button>
        </div>
        <div id="statLabSlot"></div>
      `;

      const slot = host.querySelector("#statLabSlot");
      host.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; draw(); }));

      if (tab === "avg") {
        const salaries = [...data.baseSalaries, bossSalary];
        const mean = calcMean(salaries).toFixed(1);
        const median = calcMedian(salaries).toFixed(1);
        const mode = 10;

        slot.innerHTML = `
          <p style="font-size:14px;margin:0 0 10px;">一个 10 人团队里，前 9 名员工年薪固定在 <strong>8–15 万</strong>之间。现在拖动第 10 人（高管）的年薪，看三个“平均指标”如何瞬间分裂：</p>
          <div style="display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:4px;">
            <span>第 10 位成员（高管）年薪：</span>
            <strong class="mono-readout" id="bossValOut">${bossSalary} 万元</strong>
          </div>
          <input type="range" class="range" id="bossRange" min="${data.bossMin}" max="${data.bossMax}" step="5" value="${bossSalary}">

          <div class="stat-readouts">
            <div class="stat-tile" style="border-color:var(--c-fracture);">
              <span class="st-label">算术平均数 (Mean)</span>
              <span class="st-val" id="meanOut" style="color:var(--c-fracture);">${mean} 万</span>
            </div>
            <div class="stat-tile" style="border-color:var(--c-evidence);">
              <span class="st-label">中位数 (Median)</span>
              <span class="st-val" id="medianOut" style="color:var(--c-evidence);">${median} 万</span>
            </div>
            <div class="stat-tile">
              <span class="st-label">众数 (Mode)</span>
              <span class="st-val">${mode} 万</span>
            </div>
          </div>

          <div class="feedback-banner ${Number(mean) > 20 ? "is-warn" : "is-gold"}" id="avgNote">
            ${Number(mean) > 20
              ? `招聘海报可以理直气壮地写「<strong>团队平均年薪高达 ${mean} 万！</strong>」——数字一分钱没造假，但 90% 的普通员工实际只拿 8–15 万（中位数始终停在 ${median} 万）！`
              : "往右拉高管年薪试试：只要加进 1 个极端高值，算术平均数就会瞬间脱离大多数人的真实处境。"}
          </div>
        `;

        slot.querySelector("#bossRange").addEventListener("input", e => {
          bossSalary = Number(e.target.value);
          const arr = [...data.baseSalaries, bossSalary];
          const m = calcMean(arr).toFixed(1);
          const med = calcMedian(arr).toFixed(1);
          slot.querySelector("#bossValOut").textContent = `${bossSalary} 万元`;
          slot.querySelector("#meanOut").textContent = `${m} 万`;
          slot.querySelector("#medianOut").textContent = `${med} 万`;
          const note = slot.querySelector("#avgNote");
          note.className = `feedback-banner ${Number(m) > 20 ? "is-warn" : "is-gold"}`;
          note.innerHTML = Number(m) > 20
            ? `招聘海报可以理直气壮地写「<strong>团队平均年薪高达 ${m} 万！</strong>」——数字一分钱没造假，但 90% 的普通员工实际只拿 8–15 万（中位数始终停在 ${med} 万）！`
            : "继续往右拉高管年薪，观察平均数如何被一个人拖走。";
        });
      } else if (tab === "pct") {
        slot.innerHTML = `
          <div class="tab-pills">
            <button type="button" class="tab-pill ${absMode === "scary" ? "is-active" : ""}" data-absm="scary">流量标题写法（只给相对百分比）</button>
            <button type="button" class="tab-pill ${absMode === "honest" ? "is-active" : ""}" data-absm="honest">透明全貌写法（补齐绝对基数）</button>
          </div>
          ${absMode === "scary" ? `
            <div class="big-headline-box" style="background:var(--c-bad);">
              <div style="font-size:12px;opacity:0.85;">突发健康警示</div>
              <div class="big-pct" style="color:#fff;">风险暴涨 100%！</div>
              <div style="font-size:14.5px;margin-top:6px;">「研究惊爆：服用该常规止痛药会让某罕见不良反应发生风险直接翻倍！」</div>
            </div>
            <div class="feedback-banner is-warn">
              看着很吓人吧？点击上面的「透明全貌写法」，看看同一组数学换上<strong>绝对数</strong>之后长什么样。
            </div>
          ` : `
            <div class="sub-card" style="border-color:var(--c-evidence);">
              <h4>完全同一组临床数据（每 10,000 名使用者）：</h4>
              <div class="stat-readouts">
                <div class="stat-tile">
                  <span class="st-label">未服用组</span>
                  <span class="st-val">1 / 10,000</span>
                </div>
                <div class="stat-tile">
                  <span class="st-label">服用组</span>
                  <span class="st-val" style="color:var(--c-evidence);">2 / 10,000</span>
                </div>
                <div class="stat-tile">
                  <span class="st-label">绝对新增风险</span>
                  <span class="st-val">+0.01%</span>
                </div>
              </div>
              <p style="margin-top:8px;"><strong>算术完全诚实：</strong>从 1 例变成 2 例，相对增幅确实是 100%；但在 10,000 个人里，仍有 <strong>9,998 人</strong>完全不受影响。记住原则：<strong>百分比和绝对数必须成对阅读！</strong></p>
            </div>
          `}
        `;
        slot.querySelectorAll("[data-absm]").forEach(b => b.addEventListener("click", () => { absMode = b.dataset.absm; draw(); }));
      } else {
        function renderChart(floor) {
          const maxVal = 99;
          const span = Math.max(2, maxVal - floor);
          const bars = data.chartData.map((d, i) => {
            const h = Math.max(4, ((d.val - floor) / span) * 140);
            const x = 75 + i * 115;
            const y = 165 - h;
            return `
              <rect x="${x}" y="${y.toFixed(1)}" width="62" height="${h.toFixed(1)}" rx="5" fill="${i === 3 ? "var(--c-fracture)" : "var(--c-skeleton)"}"/>
              <text x="${x + 31}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="var(--ink)" font-size="12" font-weight="700">${d.val}%</text>
              <text x="${x + 31}" y="185" text-anchor="middle" fill="var(--muted)" font-size="12">${d.year}</text>
            `;
          }).join("");

          return `
            <svg class="causal-svg" viewBox="0 0 540 200" role="img" aria-label="纵轴截断对比柱状图">
              <line x1="50" y1="20" x2="50" y2="165" stroke="var(--line-strong)" stroke-width="2"/>
              <line x1="50" y1="165" x2="515" y2="165" stroke="var(--line-strong)" stroke-width="2"/>
              <text x="44" y="28" text-anchor="end" fill="var(--muted)" font-size="11">${maxVal}%</text>
              <text x="44" y="168" text-anchor="end" fill="${floor > 0 ? "var(--c-fracture)" : "var(--muted)"}" font-size="11" font-weight="700">${floor}%</text>
              ${bars}
            </svg>
          `;
        }

        slot.innerHTML = `
          <p style="font-size:14px;margin:0 0 8px;">某公司 4 年客户留存率数据：<strong>95.2% → 96.1% → 96.8% → 97.6%</strong>（累计微增 2.4 个百分点）。拖动纵轴起点，看平缓曲线如何秒变“爆发增长”：</p>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
            <span>纵轴起点（Y-Axis Baseline）：</span>
            <strong class="mono-readout" id="axisFloorOut">${yFloor}% ${yFloor >= 90 ? "（严重截断！）" : yFloor === 0 ? "（诚实零起点）" : "（部分截断）"}</strong>
          </div>
          <input type="range" class="range" id="axisRange" min="0" max="94" step="2" value="${yFloor}">
          <div class="causal-svg-wrap" id="axisChartWrap" style="margin-top:10px;">${renderChart(yFloor)}</div>
          <div class="feedback-banner ${yFloor >= 80 ? "is-warn" : "is-good"}" id="axisNote">
            ${yFloor >= 80
              ? "<strong>视觉欺骗达成！</strong>2025 年的柱子看起来比 2022 年高出 3 倍以上，但真实业务增幅仅仅是 +2.4 个百分点。以后看任何柱状图，第一眼先盯左下角的纵轴起点！"
              : "现在纵轴从较低值起算，能真实反映 4 年几乎持平的微幅波动。试着把滑杆拖到 94% 感受一下商业汇报里的视觉魔术！"}
          </div>
        `;

        slot.querySelector("#axisRange").addEventListener("input", e => {
          yFloor = Number(e.target.value);
          slot.querySelector("#axisFloorOut").textContent = `${yFloor}% ${yFloor >= 90 ? "（严重截断！）" : yFloor === 0 ? "（诚实零起点）" : "（部分截断）"}`;
          slot.querySelector("#axisChartWrap").innerHTML = renderChart(yFloor);
          const note = slot.querySelector("#axisNote");
          note.className = `feedback-banner ${yFloor >= 80 ? "is-warn" : "is-good"}`;
          note.innerHTML = yFloor >= 80
            ? "<strong>视觉欺骗达成！</strong>2025 年的柱子看起来比 2022 年高出 3 倍以上，但真实业务增幅仅仅是 +2.4 个百分点。以后看任何柱状图，第一眼先盯左下角的纵轴起点！"
            : "继续往右拖到 90%–94%，观察同一组数据怎么在视觉上突然起飞。";
        });
      }
    }
    draw();
  }

  /* ==================== 11. 暗房显影台（M11） ==================== */
  function renderDarkroomOmit(host, data) {
    let developed = {};

    function draw() {
      const devList = data.negatives.filter(n => developed[n.id]);
      const score = Math.max(8, Math.min(95, devList.reduce((acc, n) => acc + n.impact, data.initialScore)));

      host.innerHTML = `
        <div class="sub-card" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <span class="mono-tag">聚光灯下的宣传战报</span>
            <span class="mono-readout">当前可信度校准：${score} / 100</span>
          </div>
          <h4 style="font-family:var(--font-serif);font-size:17px;">${esc(data.pitchTitle)}</h4>
          <p style="font-size:14.5px;color:var(--ink);">${esc(data.pitchBody)}</p>
          <div class="progress-track" style="margin:10px 0 0;">
            <div class="progress-fill" style="width:${score}%;"></div>
          </div>
        </div>

        <p style="font-size:13px;color:var(--muted);margin:0;">点击下面 6 张被裁掉的暗房底片，逐片显影（已显影 ${devList.length} / ${data.negatives.length}）：</p>
        <div class="darkroom-grid">
          ${data.negatives.map(n => {
            const on = !!developed[n.id];
            return `
              <button type="button" class="neg-card ${on ? "is-developed" : ""} ${on && n.isGold ? "is-gold" : ""}" data-nid="${n.id}">
                <div class="neg-head">
                  <span>${esc(n.label)}</span>
                  <span>${on ? (n.impact > 0 ? `+${n.impact} 真金回升` : `${n.impact} 可信度`) : "点击显影 →"}</span>
                </div>
                <strong style="display:block;font-size:13.5px;margin-bottom:5px;">追问：${esc(n.question)}</strong>
                ${on ? `<div style="font-size:13px;line-height:1.55;">${esc(n.reveal)}</div>` : `<div style="font-size:12px;opacity:0.65;">[未公开的暗房信息，点击揭开]</div>`}
              </button>
            `;
          }).join("")}
        </div>

        ${devList.length === data.negatives.length ? `
          <div class="feedback-banner is-gold">
            <strong>6 张底片全部显影完毕！</strong>注意看：宣传稿里<strong>没有任何一句话是彻底捏造的假数字</strong>（确实有 186 人拿 Offer、最高确实 48 万），但它靠精准裁剪分母、定义与退课群，把一个 13% 转化率的课程画成了稳赚通道——而第 6 张底片又提醒你别一棒打死，对有经验想补作品集的人它仍有一点工具价值。
          </div>
        ` : ""}
      `;

      host.querySelectorAll("[data-nid]").forEach(b => b.addEventListener("click", () => {
        developed[b.dataset.nid] = true;
        draw();
      }));
    }
    draw();
  }

  /* ==================== 12. 条件结论锻造器（M12） ==================== */
  function renderGoldForger(host, data) {
    let binaryWarn = "";
    let picked = { condition: "c1", scope: "s1", caveat: "v1", weight: "w1" };
    let touched = false;

    const LABELS = {
      condition: "① 条件限定（在什么前提下？）",
      scope: "② 适用边界（对哪类岗位/人群？）",
      caveat: "③ 保留不确定性与止损（怎么应对反面证据？）",
      weight: "④ 行动权重（不是 0% 或 100%）"
    };

    function draw() {
      const chosenObjs = Object.keys(LABELS).map(k => data.clauses[k].find(x => x.id === picked[k]));
      const totalScore = chosenObjs.reduce((s, o) => s + (o ? o.score : 0), 0);

      host.innerHTML = `
        <div class="sub-card" style="margin-bottom:12px;">
          <h4>${esc(data.dilemma)}</h4>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;color:var(--ink-2);">
            ${data.facts.map(f => `<li style="margin-bottom:4px;">${esc(f)}</li>`).join("")}
          </ul>
        </div>

        <p style="font-size:13px;color:var(--muted);margin:0 0 8px;">先试试点击下面两个最省事的「非黑即白」按钮：</p>
        <div class="binary-trap-row">
          <button type="button" class="binary-btn" data-bin="pro">绝对支持：明天起永久全面居家！</button>
          <button type="button" class="binary-btn" data-bin="con">彻底否决：远程就是偷懒，一律坐班！</button>
        </div>

        ${binaryWarn ? `<div class="feedback-banner is-warn" style="margin-top:0;margin-bottom:14px;"><strong>⚠ 触发二分思维警报：</strong>${esc(binaryWarn)}</div>` : ""}

        <p style="font-size:13.5px;font-weight:700;margin:0 0 10px;">现在，用 4 个条件滑槽锻造一句经得起追问的「淘金式合理结论」：</p>
        <div class="lab-grid-2">
          ${Object.keys(LABELS).map(key => `
            <div class="sub-card">
              <div style="font-size:12.5px;font-weight:700;margin-bottom:8px;color:var(--c-skeleton);">${LABELS[key]}</div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${data.clauses[key].map(opt => `
                  <button type="button" class="cand-btn ${picked[key] === opt.id ? "is-picked" : ""}" style="padding:8px 10px;font-size:13px;" data-fk="${key}" data-fid="${opt.id}">
                    ${esc(opt.text)}
                  </button>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>

        <div class="forge-preview">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-family:var(--font-sans);">
            <span class="mono-tag gold-tag">已锻造的合理结论</span>
            <span style="font-size:12.5px;font-weight:700;color:${totalScore === 8 ? "var(--c-good)" : "var(--c-fracture)"};">分寸感评分：${totalScore} / 8</span>
          </div>
          <div>
            「${esc(chosenObjs[0].text)}，${esc(chosenObjs[1].text)}；${esc(chosenObjs[2].text)}。${esc(chosenObjs[3].text)}」
          </div>
          ${touched && totalScore < 8 ? `<div style="margin-top:8px;font-family:var(--font-sans);font-size:13px;color:var(--c-fracture);">提示：你还有某一项滑回了“无条件 / 一刀切 / 拒绝复盘”，换个带边界与验证护栏的选项试试！</div>` : ""}
        </div>
      `;

      host.querySelectorAll("[data-bin]").forEach(b => b.addEventListener("click", () => {
        binaryWarn = b.dataset.bin === "pro"
          ? "你直接无视了 14 名新人卡壳与跨部门联调变慢 25% 的真实痛点——这是海绵式站在支持方一侧。"
          : "你直接扔掉了 74% 资深研发的通勤痛点与独立开发提速 10% 的真金——这是另一端的非黑即白。";
        draw();
      }));
      host.querySelectorAll("[data-fk]").forEach(b => b.addEventListener("click", () => {
        picked[b.dataset.fk] = b.dataset.fid;
        touched = true;
        draw();
      }));
    }
    draw();
  }

  const REGISTRY = {
    "bias-mirror": renderBiasMirror,
    "highlighter": renderHighlighter,
    "pillar-stress": renderPillarStress,
    "semantic-drift": renderSemanticDrift,
    "value-bridge": renderValueBridge,
    "logic-jump": renderLogicJump,
    "evidence-ladder": renderEvidenceLadder,
    "study-rigger": renderStudyRigger,
    "causal-fork": renderCausalFork,
    "stat-magic": renderStatMagic,
    "darkroom-omit": renderDarkroomOmit,
    "gold-forger": renderGoldForger
  };

  function mount(host, mod) {
    const fn = REGISTRY[mod.labType];
    if (!fn) {
      host.innerHTML = `<p>未找到实验模块：${esc(mod.labType)}</p>`;
      return;
    }
    fn(host, mod.labData);
  }

  return { mount };
})();
