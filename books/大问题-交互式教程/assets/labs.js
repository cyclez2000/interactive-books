(function (global) {
  "use strict";
  global.BQ = global.BQ || {};

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ========================================================================
     Q1 · 论证解剖台与反例炮击器
     ======================================================================== */
  function mountQ1(el) {
    const SYLLOGISMS = [
      {
        name: "经典可靠演绎",
        p1: "所有人类最终都会死亡。", p1True: true,
        p2: "苏格拉底是人类。", p2True: true,
        c: "因此，苏格拉底最终会死亡。",
        valid: true,
        form: "∀x(Hx → Mx), Hs ⊢ Ms",
        note: "推理结构有效，且两条前提在现实中皆为真，因此这是一个既有效又可靠（Sound）的铁证。"
      },
      {
        name: "有效但荒谬（假前提）",
        p1: "所有会飞的动物都是鱼类。", p1True: false,
        p2: "麻雀是会飞的动物。", p2True: true,
        c: "因此，麻雀是鱼类。",
        valid: true,
        form: "∀x(Fx → Px), Fm ⊢ Pm",
        note: "关键陷阱！它的推理骨架与苏格拉底完全一致（结构 100% 有效），但因为前提 1 为假，结论荒谬——它有效（Valid）却不可靠（Unsound）。"
      },
      {
        name: "肯定后件谬误（无效结构）",
        p1: "如果天下雨，街道就会湿。", p1True: true,
        p2: "现在街道是湿的。", p2True: true,
        c: "因此，刚才一定下雨了。",
        valid: false,
        form: "R → W, W ⊬ R",
        note: "两条前提都可能是真的，但推理结构无效！洒水车刚经过或消防栓爆裂也能让街道变湿。"
      },
      {
        name: "隐藏前提的日常论证",
        p1: "克隆技术不是自然界原本就有的。", p1True: true,
        p2: "（隐含前提）凡是不自然的事物在道德上都是错的。", p2True: false,
        c: "因此，克隆技术在道德上是错的。",
        valid: true,
        form: "¬N(c), ∀x(¬Nx → Wx) ⊢ W(c)",
        note: "哲学解剖的威力：把藏在暗处的前提 2 拎出来晒太阳——疫苗、眼镜和暖气也不“自然”，前提 2 瞬间被反例击穿！"
      }
    ];

    const CLAIMS = [
      {
        orig: "“说谎在任何情况下都是绝对错误的。”",
        counter: "反例炮击：纳粹搜查员敲门问你家地下室有没有藏着无辜邻居。",
        refined: "修正后命题：“除非为了保护无辜生命免受严重恶意侵害，否则不应说谎。”"
      },
      {
        orig: "“自由就是想做什么就做什么，不受任何约束。”",
        counter: "反例炮击：一位毒瘾发作的人完全顺从自己此刻最想吸毒的冲动，他真的自由吗？如果人人“想抢劫就抢劫”，弱者还有自由吗？",
        refined: "修正后命题：“自由是在不侵犯他人平等权利的前提下，按经过反思的自主意志行动。”"
      },
      {
        orig: "“只有能被物理实验直接测量的东西才真实存在。”",
        counter: "反例炮击：请问“只有能被物理实验测量的东西才真实存在”这句话本身，能用哪台物理仪器测出来？（自我推翻！）",
        refined: "修正后命题：“关于经验事实的主张需要实证检验，但逻辑、数学与认识论原则属于不同层面的合理性标准。”"
      }
    ];

    let mode = "syllogism";
    let sIdx = 1;
    let cIdx = 0;
    let fired = false;

    function render() {
      const s = SYLLOGISMS[sIdx];
      const sound = s.valid && s.p1True && s.p2True;
      const c = CLAIMS[cIdx];

      el.innerHTML = `
        <div class="lab-tabs">
          <button class="lab-tab ${mode === "syllogism" ? "active" : ""}" data-m="syllogism">模式 A · 有效性 vs 可靠性解剖台</button>
          <button class="lab-tab ${mode === "counter" ? "active" : ""}" data-m="counter">模式 B · 苏格拉底反例炮击器</button>
        </div>
        ${mode === "syllogism" ? `
          <div class="lab-grid-2">
            <div class="lab-panel">
              <h3>选择待解剖的论证</h3>
              <div class="lab-tabs">
                ${SYLLOGISMS.map((item, i) => `<button class="lab-tab ${i === sIdx ? "active" : ""}" data-s="${i}">${esc(item.name)}</button>`).join("")}
              </div>
              <div class="logic-line ${!s.p1True ? "broken" : ""}">
                <div><span class="logic-tag">前提 P1</span> ${esc(s.p1)}</div>
                <strong style="font-size:12px;color:${s.p1True ? "var(--synth)" : "var(--danger)"}">${s.p1True ? "事实为真" : "事实为假"}</strong>
              </div>
              <div class="logic-line ${!s.p2True ? "broken" : ""}">
                <div><span class="logic-tag">前提 P2</span> ${esc(s.p2)}</div>
                <strong style="font-size:12px;color:${s.p2True ? "var(--synth)" : "var(--danger)"}">${s.p2True ? "事实为真" : "事实为假"}</strong>
              </div>
              <div class="logic-line" style="border-style:dashed;">
                <div><span class="logic-tag">结论 ⊢</span> <strong>${esc(s.c)}</strong></div>
                <code style="font-family:var(--font-mono);font-size:11.5px;color:var(--muted);">${esc(s.form)}</code>
              </div>
            </div>
            <div class="lab-panel">
              <h3>逻辑诊断报告</h3>
              <div class="lab-metric-strip">
                <div class="lab-metric">
                  <span>推理结构（Validity）</span>
                  <strong style="color:${s.valid ? "var(--synth)" : "var(--danger)"}">${s.valid ? "✓ 有效" : "✕ 无效"}</strong>
                </div>
                <div class="lab-metric">
                  <span>整体可靠（Soundness）</span>
                  <strong style="color:${sound ? "var(--synth)" : "var(--tension)"}">${sound ? "✓ 可靠" : "✕ 不可靠"}</strong>
                </div>
              </div>
              <div class="lab-callout ${sound ? "ok" : "warn"}">${esc(s.note)}</div>
              <p style="font-size:12.5px;color:var(--muted);margin:12px 0 0;">
                所罗门提示：辩论中 80% 的混乱，源于把“逻辑上推得通”误当成“结论是真的”，或没察觉对手藏起来的隐含前提。
              </p>
            </div>
          </div>
        ` : `
          <div class="lab-panel">
            <h3>选择一个看似天经地义的全称主张，发射反例</h3>
            <div class="lab-tabs">
              ${CLAIMS.map((_, i) => `<button class="lab-tab ${i === cIdx ? "active" : ""}" data-c="${i}">主张 #${i + 1}</button>`).join("")}
            </div>
            <div class="logic-line ${fired ? "broken" : ""}">
              <div><span class="logic-tag">原始命题</span> <strong>${esc(c.orig)}</strong></div>
              <button class="lab-btn-sm primary" id="fireCounterBtn">${fired ? "已击穿 · 重置" : "发射反例炮击 →"}</button>
            </div>
            ${fired ? `
              <div class="lab-callout warn"><strong>💥 反例命中：</strong>${esc(c.counter)}</div>
              <div class="lab-callout ok"><strong>✦ 哲学提纯（引入区分后）：</strong>${esc(c.refined)}</div>
            ` : `
              <div class="lab-callout">点击“发射反例炮击”，观察苏格拉底如何只需<strong>一个反例</strong>就迫使粗糙口号进化成精密的哲学命题。</div>
            `}
          </div>
        `}
      `;

      el.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { mode = b.dataset.m; render(); }));
      el.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => { sIdx = Number(b.dataset.s); render(); }));
      el.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { cIdx = Number(b.dataset.c); fired = false; render(); }));
      const fireBtn = el.querySelector("#fireCounterBtn");
      if (fireBtn) fireBtn.addEventListener("click", () => { fired = !fired; render(); });
    }
    render();
  }

  /* ========================================================================
     Q2 · 诺齐克体验机 × 西西弗斯意义棱镜
     ======================================================================== */
  function mountQ2(el) {
    const METAPHORS = [
      { id: "game", name: "人生如竞赛", color: "#2563eb", boulder: "记分牌归零的重大失误", reframe: "把三年项目失败看作“输掉一局决赛”——你立刻陷入羞耻或急于翻盘，价值全绑在输赢排名上。" },
      { id: "story", name: "人生如小说", color: "#7c3aed", boulder: "主角遭遇转折的黑暗第二幕", reframe: "没有挫折的小说没人想读！失败变成了人物蜕变不可或缺的情节张力，你既是主角也是作者。" },
      { id: "music", name: "人生如演奏", color: "#0f766e", boulder: "一段突如其来的不协和弦", reframe: "听音乐不是为了尽快听完最后一个音符。三年里专注投入的每一天本身就是旋律，不因结局而作废。" },
      { id: "revolt", name: "西西弗斯式反抗", color: "#b45309", boulder: "滚回山脚的命运巨石", reframe: "加缪：巨石终会滚落，但当你转身走下山坡、清醒俯视荒谬的那一刻，你比石头更强大。" },
      { id: "invest", name: "人生如投资", color: "#475569", boulder: "血本无归的沉没成本", reframe: "把人生算成 ROI 账本，失败就成了纯粹的浪费——所罗门提醒：这是现代人最易陷入虚无的隐喻。" },
      { id: "calling", name: "人生如使命", color: "#0369a1", boulder: "对耐力与初心的试炼", reframe: "把重心从“我得到了什么”移向“这件事值得我奉献吗”，失败只是漫长使命里的中途换道。" }
    ];

    let plugIn = false;
    let aware = false;
    let sharedReal = false;
    let alreadyIn = false;
    let mIdx = 3;

    function render() {
      const m = METAPHORS[mIdx];
      let diag = "";
      if (!plugIn) {
        diag = alreadyIn
          ? "有趣！当你设想“自己其实早已在体验机里”时，很多原本拒绝接入的人却犹豫着不敢拔管——说明我们对“真实”的直觉里也混杂着现状偏见。"
          : (sharedReal
            ? "即便允许和真实亲友一起联机，你依然拒绝接入——你珍视的不只是人际连接，还有“在独立于我们意愿的物理世界里真实行动”的重量。"
            : "典型的诺齐克直觉：你不满足于颅内完美电信号，你在乎“真的做过某事”和“成为某种人”。");
      } else {
        diag = aware
          ? "你愿意在“清醒知道是模拟”的前提下接入——你认为只要体验质感真实、能免除无谓苦痛，载体是硅基还是碳基并不重要。"
          : "你愿意抹去记忆永久沉浸在完美幸福中——你站在了纯粹体验主义（快乐论）这边，认为幸福体验本身就是最高价值。";
      }

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>实验 A · 诺齐克体验机控制台</h3>
            <p style="font-size:13px;color:var(--muted);margin:0 0 12px;">
              神经科学家保证：接入水箱后，你将在余生体验到你最渴望的成就、爱与喜悦，且完全分不出真假。
            </p>
            <div class="lab-tabs">
              <button class="lab-tab ${!plugIn ? "active" : ""}" data-p="0">拒绝接入 · 留在现实</button>
              <button class="lab-tab ${plugIn ? "active" : ""}" data-p="1">同意接入 · 永久沉浸</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;margin-bottom:12px;">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" id="chkAware" ${aware ? "checked" : ""}> 条件1：接入后依然清醒记得自己在机器里
              </label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" id="chkShared" ${sharedReal ? "checked" : ""}> 条件2：机器联网，你的挚爱亲友也在里面与你真实互动
              </label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" id="chkAlready" ${alreadyIn ? "checked" : ""}> 条件反转：假设你“此刻”就在机器里，拔管将回到贫病交加的真实废土
              </label>
            </div>
            <div class="lab-callout ${plugIn ? "warn" : "ok"}"><strong>直觉剖析：</strong>${esc(diag)}</div>
          </div>

          <div class="lab-panel">
            <h3>实验 B · 西西弗斯与 6 种意义棱镜</h3>
            <div class="lab-tabs">
              ${METAPHORS.map((item, i) => `<button class="lab-tab ${i === mIdx ? "active" : ""}" data-m="${i}">${esc(item.name)}</button>`).join("")}
            </div>
            <div class="lab-svg-box">
              <svg viewBox="0 0 360 155" aria-label="西西弗斯意义隐喻示意图">
                <defs>
                  <linearGradient id="hillGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${m.color}" stop-opacity="0.24"/>
                    <stop offset="100%" stop-color="${m.color}" stop-opacity="0.04"/>
                  </linearGradient>
                </defs>
                <path d="M12 142 L245 34 L348 142 Z" fill="url(#hillGrad)" stroke="${m.color}" stroke-width="2"/>
                <circle cx="176" cy="54" r="18" fill="${m.color}" opacity="0.9"/>
                <text x="176" y="58" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">困境</text>
                <line x1="150" y1="76" x2="164" y2="63" stroke="var(--ink)" stroke-width="2.5"/>
                <circle cx="145" cy="70" r="6" fill="var(--ink)"/>
                <line x1="145" y1="76" x2="136" y2="95" stroke="var(--ink)" stroke-width="2.5"/>
                <text x="18" y="24" fill="${m.color}" font-size="13" font-weight="700">${esc(m.name)}视角</text>
                <text x="18" y="42" fill="var(--muted)" font-size="11.5">同一事件：苦干三年的项目突然失败</text>
                <text x="18" y="132" fill="var(--ink)" font-size="11.5">→ 被转译为：${esc(m.boulder)}</text>
              </svg>
            </div>
            <div class="lab-callout">${esc(m.reframe)}</div>
          </div>
        </div>
      `;

      el.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { plugIn = b.dataset.p === "1"; render(); }));
      el.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { mIdx = Number(b.dataset.m); render(); }));
      el.querySelector("#chkAware").addEventListener("change", e => { aware = e.target.checked; render(); });
      el.querySelector("#chkShared").addEventListener("change", e => { sharedReal = e.target.checked; render(); });
      el.querySelector("#chkAlready").addEventListener("change", e => { alreadyIn = e.target.checked; render(); });
    }
    render();
  }

  /* ========================================================================
     Q3 · 神义论三难三角 × 帕斯卡博弈矩阵
     ======================================================================== */
  function mountQ3(el) {
    const STRATEGIES = [
      {
        id: "clash", name: "同时坚持三者（逻辑绷断）",
        broken: "all",
        desc: "伊壁鸠鲁三难：如果上帝全能（能消灭恶）且全善（想消灭恶），那么世上就不该存在无辜者的剧痛。三顶点无法在不作修正的情况下同时拉满。"
      },
      {
        id: "freewill", name: "自由意志辩护（奥古斯丁 / 普兰丁格）",
        broken: "omni",
        desc: "重新界定“全能”：全能不包括制造逻辑矛盾（如“既完全自由又绝不可能作恶的人”）。苦难是赋予人类真实自由与爱的代价。难点：仍难解释地震、瘟疫等自然之恶。"
      },
      {
        id: "soulmaking", name: "灵魂锻造神义论（约翰·希克）",
        broken: "evil",
        desc: "重新界定“恶”的地位：世界不是宠物乐园，而是锻造勇气、慈悲与成熟灵魂的磨砺场。难点：大量无辜幼童的剧痛似乎远远超出了“锻造”的合理限度。"
      },
      {
        id: "finite", name: "有限上帝 / 过程神学",
        broken: "omni",
        desc: "放弃“无限全能”：上帝是至善的，与受苦的人类一同抗争，但并不掌控宇宙的每一颗粒子。保留了神圣的善，却牺牲了传统绝对全能概念。"
      },
      {
        id: "atheism", name: "无神论 / 自然主义解",
        broken: "god",
        desc: "直接放弃传统全能全善人格神假设：宇宙本就对人类苦乐保持冷漠，苦难源自自然物理规律与人类自身行为，消除苦难只能靠人自己。"
      }
    ];

    let tab = "trilemma";
    let stratId = "clash";
    let prob = 5;       // %
    let cost = 10;      // finite earthly cost
    let manyGods = false;

    function render() {
      const st = STRATEGIES.find(s => s.id === stratId) || STRATEGIES[0];
      const clash = stratId === "clash";
      el.innerHTML = `
        <div class="lab-tabs">
          <button class="lab-tab ${tab === "trilemma" ? "active" : ""}" data-t="trilemma">装置 A · 恶的问题三难三角</button>
          <button class="lab-tab ${tab === "pascal" ? "active" : ""}" data-t="pascal">装置 B · 帕斯卡赌注与多神反驳</button>
        </div>
        ${tab === "trilemma" ? `
          <div class="lab-grid-2">
            <div class="lab-svg-box">
              <svg viewBox="0 0 380 250" aria-label="恶的问题三难三角">
                <line x1="190" y1="42" x2="72" y2="205" stroke="${clash ? "#dc2626" : "var(--accent)"}" stroke-width="${clash ? 3 : 2}" stroke-dasharray="${clash ? "6 4" : ""}"/>
                <line x1="190" y1="42" x2="308" y2="205" stroke="${clash ? "#dc2626" : "var(--accent)"}" stroke-width="${clash ? 3 : 2}" stroke-dasharray="${clash ? "6 4" : ""}"/>
                <line x1="72" y1="205" x2="308" y2="205" stroke="${clash ? "#dc2626" : "var(--synth)"}" stroke-width="${clash ? 3 : 2}" stroke-dasharray="${clash ? "6 4" : ""}"/>
                ${clash ? `<text x="190" y="146" text-anchor="middle" fill="#dc2626" font-size="14" font-weight="700">⚡ 三项同时拉满 = 逻辑冲突</text>` : `<text x="190" y="146" text-anchor="middle" fill="var(--synth)" font-size="13" font-weight="700">✓ 已通过修正前提缓解冲突</text>`}

                <g opacity="${st.broken === "omni" || st.broken === "god" ? 0.45 : 1}">
                  <circle cx="190" cy="42" r="28" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/>
                  <text x="190" y="46" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="700">全能</text>
                </g>
                <g opacity="${st.broken === "god" ? 0.45 : 1}">
                  <circle cx="72" cy="205" r="28" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.5"/>
                  <text x="72" y="209" text-anchor="middle" fill="var(--ink)" font-size="13" font-weight="700">全善</text>
                </g>
                <g opacity="${st.broken === "evil" ? 0.55 : 1}">
                  <circle cx="308" cy="205" r="28" fill="var(--surface)" stroke="var(--tension)" stroke-width="2.5"/>
                  <text x="308" y="209" text-anchor="middle" fill="var(--ink)" font-size="12.5" font-weight="700">恶存在</text>
                </g>
              </svg>
            </div>
            <div class="lab-panel">
              <h3>尝试五种哲学破局策略</h3>
              <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px;">
                ${STRATEGIES.map(s => `<button class="lab-tab ${s.id === stratId ? "active" : ""}" style="text-align:left;" data-st="${s.id}">${esc(s.name)}</button>`).join("")}
              </div>
              <div class="lab-callout ${clash ? "warn" : "ok"}">${esc(st.desc)}</div>
            </div>
          </div>
        ` : `
          <div class="lab-panel">
            <h3>帕斯卡赌注期望收益计算器</h3>
            <div class="lab-grid-2">
              <div>
                <div class="lab-slider-row">
                  <div class="lab-slider-head"><span>你主观估计上帝存在的概率 P</span><code>${prob}%</code></div>
                  <input class="lab-range" id="pSlider" type="range" min="1" max="80" value="${prob}">
                </div>
                <div class="lab-slider-row">
                  <div class="lab-slider-head"><span>信仰带来的世俗放弃成本（有限值）</span><code>-${cost}</code></div>
                  <input class="lab-range" id="cSlider" type="range" min="0" max="50" value="${cost}">
                </div>
                <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;margin:12px 0;cursor:pointer;">
                  <input type="checkbox" id="chkMany" ${manyGods ? "checked" : ""}>
                  <strong>开启“多神反驳”：</strong>加入假设——如果存在另一位“惩罚功利押注者、奖赏诚实怀疑者”的理性之神？
                </label>
                <div class="lab-callout ${manyGods ? "warn" : "ok"}">
                  ${manyGods
                    ? "<strong>矩阵坍塌！</strong>一旦允许“不同神祇奖赏不同信仰”，押注任何单一教派都面临来自另一神祇的 −∞ 惩罚，帕斯卡的纯数学必胜法立刻失效。"
                    : `<strong>帕斯卡经典推演：</strong>只要 P = ${prob}% > 0，信仰期望值 = ${prob}% × (+∞) + ${100 - prob}% × (−${cost}) = <strong>+∞</strong>，压倒不信。但哲学家追问：为了算计无限回报而装作相信，算真诚的信仰吗？`}
                </div>
              </div>
              <div>
                <table class="matrix-table">
                  <thead>
                    <tr>
                      <th>你的选择</th>
                      <th>上帝 A 存在 (${prob}%)</th>
                      <th>无神 (${manyGods ? Math.max(0, 100 - prob * 2) : 100 - prob}%)</th>
                      ${manyGods ? `<th>理性之神 B 存在 (${prob}%)</th>` : ""}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>押注信仰 A</strong></td>
                      <td class="hi-cell">+∞ 永恒福报</td>
                      <td>−${cost} 有限成本</td>
                      ${manyGods ? `<td style="color:var(--danger);font-weight:700;">−∞ 惩罚功利盲信</td>` : ""}
                    </tr>
                    <tr>
                      <td><strong>保持怀疑/不信</strong></td>
                      <td style="color:var(--danger);font-weight:700;">−∞ 失去永恒</td>
                      <td>0 现世自由</td>
                      ${manyGods ? `<td class="hi-cell">+∞ 奖赏智识诚实</td>` : ""}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `}
      `;

      el.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.t; render(); }));
      el.querySelectorAll("[data-st]").forEach(b => b.addEventListener("click", () => { stratId = b.dataset.st; render(); }));
      const ps = el.querySelector("#pSlider");
      if (ps) ps.addEventListener("input", e => { prob = Number(e.target.value); render(); });
      const cs = el.querySelector("#cSlider");
      if (cs) cs.addEventListener("input", e => { cost = Number(e.target.value); render(); });
      const cm = el.querySelector("#chkMany");
      if (cm) cm.addEventListener("change", e => { manyGods = e.target.checked; render(); });
    }
    render();
  }

  /* ========================================================================
     Q4 · 柏拉图洞穴光学仪 × 本体论实体筛
     ======================================================================== */
  function mountQ4(el) {
    const ENTITIES = [
      { id: "table", name: "眼前的木桌", base: "感官实体" },
      { id: "seven", name: "数字 “7”", base: "抽象数学" },
      { id: "pain", name: "此刻的牙痛", base: "主观感受质" },
      { id: "justice", name: "公平正义", base: "价值理念" },
      { id: "electron", name: "单个电子", base: "微观物理" },
      { id: "dream", name: "昨夜的梦", base: "纯心灵现象" }
    ];

    const LENSES = {
      commonsense: {
        name: "常识素朴观",
        summary: "一切听起来都差不多“存在”，但当你追问“数字7和桌子怎么是同一种存在”时，常识立刻语塞。",
        map: {
          table: { ok: true, note: "看得见摸得着，当然真实" },
          seven: { ok: true, note: "好像存在，但摸不到" },
          pain: { ok: true, note: "痛得要命，绝对真实" },
          justice: { ok: true, note: "人人都在追求" },
          electron: { ok: true, note: "教科书说存在" },
          dream: { ok: false, note: "醒来就没了，不算真" }
        }
      },
      materialism: {
        name: "物理唯物论",
        summary: "只有占据时空的物理粒子与能量是终极实在；其余要么还原为大脑脉冲，要么只是人类语言记号。",
        map: {
          table: { ok: true, note: "真实：高速运动的原子群" },
          seven: { ok: false, note: "非实体：仅是人类记号" },
          pain: { ok: true, note: "还原为：C-纤维神经放电" },
          justice: { ok: false, note: "非实体：社会合作演化规则" },
          electron: { ok: true, note: "核心基石：基本物理实在" },
          dream: { ok: false, note: "还原为：睡眠期的脑电噪声" }
        }
      },
      plato: {
        name: "柏拉图理念论",
        summary: "大反转！会腐烂毁灭的木桌只是低级影子，永恒不变的数字“7”与“正义理念”才是最高级的终极实在！",
        map: {
          table: { ok: false, note: "低级摹本：终将腐朽的影子" },
          seven: { ok: true, note: "最高实在：永恒不变的数学形式" },
          pain: { ok: false, note: "流变感官：肉体束缚的波动" },
          justice: { ok: true, note: "最高实在：永恒的善与正义理念" },
          electron: { ok: false, note: "流变世界：属于变化不居的物质界" },
          dream: { ok: false, note: "影子的影子：最低层级" }
        }
      },
      berkeley: {
        name: "贝克莱唯心论",
        summary: "“存在即被感知”：最毋庸置疑真实的是你此刻直接感知到的痛、颜色和梦；看不见的“纯物质底座”反而是多余假设！",
        map: {
          table: { ok: true, note: "一束稳定的视觉与触觉观念" },
          seven: { ok: true, note: "心灵中清晰运演的观念" },
          pain: { ok: true, note: "无可怀疑：直接呈现在意识中" },
          justice: { ok: true, note: "心灵与理性社群的观念秩序" },
          electron: { ok: false, note: "怀疑：从未被直接感知的理论工具" },
          dream: { ok: true, note: "同样是真实呈现过的心灵观念" }
        }
      },
      dualism: {
        name: "笛卡尔二元论",
        summary: "世界劈成两半：外在广延物质（桌子、电子）与内在思考心灵（疼痛、梦、理性观念）各自独立真实。",
        map: {
          table: { ok: true, note: "物质实体（占据空间广延）" },
          seven: { ok: true, note: "心灵中的清晰天赋理性观念" },
          pain: { ok: true, note: "心灵实体与身体交汇的体验" },
          justice: { ok: true, note: "理性心灵可把握的规范秩序" },
          electron: { ok: true, note: "物质实体（服从力学定律）" },
          dream: { ok: true, note: "纯心灵活动（虽无外部对应）" }
        }
      }
    };

    let firePos = 35;
    let escaped = false;
    let lens = "plato";

    function render() {
      const L = LENSES[lens];
      const shadowScale = (1.1 + (100 - firePos) / 70).toFixed(2);
      const shadowH = Math.round(44 * Number(shadowScale));
      const shadowY = Math.max(18, Math.round(112 - shadowH / 2));

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>实验 A · 柏拉图洞穴光学仪</h3>
            <div class="lab-svg-box">
              <svg viewBox="0 0 380 185" aria-label="柏拉图洞穴寓言光影投射">
                <rect x="0" y="0" width="380" height="185" fill="${escaped ? "#dbeafe" : "#0f172a"}"/>
                ${escaped ? `
                  <circle cx="320" cy="42" r="26" fill="#f59e0b"/>
                  <text x="320" y="46" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">善的太阳</text>
                  <circle cx="170" cy="112" r="24" fill="#1e40af"/>
                  <text x="170" y="116" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">真实理念</text>
                  <text x="20" y="34" fill="#1e3a8a" font-size="13" font-weight="700">走出洞穴：直面阳光与永恒形式</text>
                  <text x="20" y="54" fill="#334155" font-size="11.5">初出洞口会刺眼晕眩——正如打破旧观念时的不适</text>
                ` : `
                  <rect x="14" y="16" width="22" height="154" rx="4" fill="#334155"/>
                  <ellipse cx="25" cy="${shadowY + shadowH / 2}" rx="9" ry="${Math.min(70, shadowH / 2)}" fill="#020617" opacity="0.88"/>
                  <polygon points="${250 + firePos * 0.8},98 36,${Math.max(16, shadowY)} 36,${Math.min(168, shadowY + shadowH)}" fill="#fbbf24" opacity="0.14"/>
                  <circle cx="${250 + firePos * 0.8}" cy="98" r="14" fill="#f59e0b"/>
                  <text x="${250 + firePos * 0.8}" y="126" text-anchor="middle" fill="#fde68a" font-size="10.5">火光</text>
                  <rect x="175" y="76" width="18" height="44" rx="5" fill="#60a5fa"/>
                  <text x="184" y="135" text-anchor="middle" fill="#93c5fd" font-size="10.5">木偶</text>
                  <circle cx="98" cy="108" r="10" fill="#cbd5e1"/>
                  <text x="98" y="134" text-anchor="middle" fill="#cbd5e1" font-size="10.5">被缚囚徒</text>
                  <text x="48" y="28" fill="#e2e8f0" font-size="11.5">墙上影子被扭曲放大 ${shadowScale}× — 囚徒却深信这就是全部世界</text>
                `}
              </svg>
            </div>
            <div class="lab-slider-row" style="margin-top:12px;">
              <div class="lab-slider-head"><span>调整洞内火光距离（观察墙上影子变形）</span><code>${shadowScale}×</code></div>
              <input class="lab-range" id="fireRange" type="range" min="0" max="100" value="${firePos}" ${escaped ? "disabled" : ""}>
            </div>
            <button class="lab-btn-sm primary" id="escapeCaveBtn">${escaped ? "← 返回洞穴阴影" : "挣脱铁链，转身走出洞穴 →"}</button>
          </div>

          <div class="lab-panel">
            <h3>实验 B · 五重本体论实体筛</h3>
            <div class="lab-tabs">
              ${Object.keys(LENSES).map(k => `<button class="lab-tab ${k === lens ? "active" : ""}" data-l="${k}">${esc(LENSES[k].name)}</button>`).join("")}
            </div>
            <div class="entity-grid">
              ${ENTITIES.map(ent => {
                const info = L.map[ent.id];
                return `
                  <div class="entity-card ${info.ok ? "" : "ghosted"}">
                    <strong>${esc(ent.name)}</strong>
                    <span style="color:${info.ok ? "var(--synth)" : "var(--muted)"};">${info.ok ? "● 核心实在" : "◌ 降级/虚化"}</span>
                    <div style="margin-top:4px;color:var(--ink-soft);">${esc(info.note)}</div>
                  </div>
                `;
              }).join("")}
            </div>
            <div class="lab-callout">${esc(L.summary)}</div>
          </div>
        </div>
      `;

      el.querySelector("#fireRange").addEventListener("input", e => { firePos = Number(e.target.value); render(); });
      el.querySelector("#escapeCaveBtn").addEventListener("click", () => { escaped = !escaped; render(); });
      el.querySelectorAll("[data-l]").forEach(b => b.addEventListener("click", () => { lens = b.dataset.l; render(); }));
    }
    render();
  }

  /* ========================================================================
     Q5 · 真理三棱镜 × 休谟火鸡与康德先验滤镜
     ======================================================================== */
  function mountQ5(el) {
    const PROPS = [
      {
        text: "“纯水在 1 标准大气压下 100°C 沸腾。”",
        corr: "✓ 符合：可由温度计直接对照客观物理事实。",
        coher: "✓ 融贯：与分子热力学、大气压强理论完全自洽。",
        prag: "✓ 实用：指导烹饪、蒸汽机与化学实验百发百中。"
      },
      {
        text: "“夏洛克·福尔摩斯住在伦敦贝克街 221B。”",
        corr: "✕ 不符合：现实世界从未存在过这个真实侦探。",
        coher: "✓ 融贯：在柯南·道尔小说文本系统内部完全为真。",
        prag: "△ 语境实用：在文学讨论与旅游文化语境中有效。"
      },
      {
        text: "“欧几里得三角形内角和必然等于 180°。”",
        corr: "△ 争议：你在现实里画不出绝对无宽度的理想直线。",
        coher: "✓ 融贯：由欧氏五大公理严格演绎得出（但在球面几何中不成立）。",
        prag: "✓ 实用：在日常工程测绘中极其好用。"
      },
      {
        text: "“善有善报，恶有恶报。”",
        corr: "✕ 难验证：现实中屡见好人蒙冤、恶人逍遥。",
        coher: "△ 视体系而定：在轮回或来世神学体系内部可自洽。",
        prag: "△ 争议：或能激励行善，但也可能让人逃避现实制度纠偏。"
      }
    ];

    let pIdx = 0;
    let day = 120;
    let kantSpace = true;
    let kantTime = true;
    let kantCause = true;

    function render() {
      const p = PROPS[pIdx];
      const dead = day >= 365;
      const conf = dead ? 0 : Math.min(99.7, (1 - 1 / (day + 2)) * 100).toFixed(1);
      const filtersOn = [kantSpace, kantTime, kantCause].filter(Boolean).length;

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>实验 A · 真理三棱镜检验</h3>
            <div class="lab-tabs">
              ${PROPS.map((_, i) => `<button class="lab-tab ${i === pIdx ? "active" : ""}" data-p="${i}">命题 #${i + 1}</button>`).join("")}
            </div>
            <div class="logic-line"><strong>${esc(p.text)}</strong></div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
              <div class="lab-callout" style="margin:0;"><strong>符合论（对应事实）：</strong>${esc(p.corr)}</div>
              <div class="lab-callout" style="margin:0;"><strong>融贯论（体系自洽）：</strong>${esc(p.coher)}</div>
              <div class="lab-callout" style="margin:0;"><strong>实用论（行动兑现）：</strong>${esc(p.prag)}</div>
            </div>
          </div>

          <div class="lab-panel">
            <h3>实验 B · 休谟的火鸡 & 康德先验滤镜</h3>
            <div class="lab-metric-strip">
              <div class="lab-metric"><span>已喂养天数</span><strong>第 ${day} 天</strong></div>
              <div class="lab-metric"><span>火鸡归纳信心</span><strong style="color:${dead ? "var(--danger)" : "var(--synth)"}">${dead ? "崩盘！" : conf + "%"}</strong></div>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">
              <button class="lab-btn-sm" id="add30">+30天喂食</button>
              <button class="lab-btn-sm" id="add100">+100天喂食</button>
              <button class="lab-btn-sm primary" id="to365">跳至第365天（感恩节）</button>
              <button class="lab-btn-sm" id="resetTurkey">重置</button>
            </div>
            <div class="lab-callout ${dead ? "warn" : ""}">
              ${dead
                ? "<strong>休谟警钟：</strong>火鸡在连续 364 天精准归纳“农场主爱我”后，在信心最高的第 365 天被端上餐桌。过去重复一万次，在纯逻辑上依然不等于“明天必然如此”。"
                : "每一天早上9点农场主都准时送来谷物，火鸡对“明天也会喂我”的归纳信心越来越接近 100%……"}
            </div>

            <div style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line-strong);">
              <strong style="font-size:13.5px;">康德“先验眼镜”开关（拆掉滤镜看物自体）：</strong>
              <div style="display:flex;gap:12px;flex-wrap:wrap;margin:8px 0;font-size:13px;">
                <label><input type="checkbox" id="kS" ${kantSpace ? "checked" : ""}> 空间坐标</label>
                <label><input type="checkbox" id="kT" ${kantTime ? "checked" : ""}> 时间先后</label>
                <label><input type="checkbox" id="kC" ${kantCause ? "checked" : ""}> 因果必然</label>
              </div>
              <div class="lab-callout" style="margin-top:6px;">
                ${filtersOn === 3
                  ? "三层滤镜全开 → 你看到了井然有序的科学<strong>现象界</strong>：台球 A 在时间 t1 撞击空间位置 x 的台球 B，导致 B 滚动。"
                  : (filtersOn === 0
                    ? "<strong>全部摘除 → 物自体（Noumenon）：</strong>只剩不可言说、无法排序、无法定位的原始混沌。康德说：没有心灵的主动组织，经验根本无法成形。"
                    : `已摘除 ${3 - filtersOn} 层滤镜 → 世界立刻破碎：${!kantSpace ? "物体失去形状与远近；" : ""}${!kantTime ? "先后瞬间坍缩成一团；" : ""}${!kantCause ? "只剩休谟式的偶然闪现，再无因果联系。" : ""}`)}
              </div>
            </div>
          </div>
        </div>
      `;

      el.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { pIdx = Number(b.dataset.p); render(); }));
      el.querySelector("#add30").addEventListener("click", () => { day = Math.min(365, day + 30); render(); });
      el.querySelector("#add100").addEventListener("click", () => { day = Math.min(365, day + 100); render(); });
      el.querySelector("#to365").addEventListener("click", () => { day = 365; render(); });
      el.querySelector("#resetTurkey").addEventListener("click", () => { day = 1; render(); });
      el.querySelector("#kS").addEventListener("change", e => { kantSpace = e.target.checked; render(); });
      el.querySelector("#kT").addEventListener("change", e => { kantTime = e.target.checked; render(); });
      el.querySelector("#kC").addEventListener("change", e => { kantCause = e.target.checked; render(); });
    }
    render();
  }

  /* ========================================================================
     Q6 · 忒修斯之船 × 帕菲特火星传送门
     ======================================================================== */
  function mountQ6(el) {
    let tab = "tele";
    let replaced = 5; // 0..10
    let teleCase = "normal";

    const TELE_CASES = {
      normal: {
        name: "情境 1 · 正常传送（扫描销毁 → 火星重建）",
        story: "地球扫描仪记录下你大脑和身体每一个原子的量子态，同时瞬间气化地球原身，3分钟后火星舱用当地碳氢氧原子 100% 精准重组出拥有你全部记忆与性格的躯体。",
        verdicts: [
          ["肉体连续标准", "你已死亡", "原身体已气化，火星上只是精确克隆体。", "no"],
          ["洛克记忆标准", "那就是你", "意识、记忆与性格无缝衔接，等同于睡了一觉。", "yes"],
          ["笛卡尔灵魂论", "无法保证", "物理扫描仪能复制原子，却搬不动非物质灵魂。", "mid"],
          ["休谟 / 佛教无我", "问题本身多余", "根本没有固定实体“你”，只有连续展开的心理流。", "mid"]
        ]
      },
      branch: {
        name: "情境 2 · 故障分支（地球原身未销毁，火星也重建了！）",
        story: "机器故障！地球上的你安然无恙走出机舱，同时屏幕连线火星——火星上的“你”正挥手说“太棒了，我安全到达了！”你们俩拥有同一段童年和昨天。",
        verdicts: [
          ["肉体连续标准", "地球的是真你", "时空与有机体连续性只在地球这一边。", "yes"],
          ["洛克记忆标准", "逻辑危机！", "两人都 100% 符合记忆标准，但一个我不能同时等于两个独立的人！", "no"],
          ["帕菲特解药", "放弃非黑即白", "“同一性”不重要，重要的是心理延续——你相当于拥有了两位心理后继者。", "mid"],
          ["休谟 / 佛教无我", "如河流分叉", "长江分出支流，问“哪条才是真长江”只是语言执念。", "mid"]
        ]
      },
      alzheimer: {
        name: "情境 3 · 肉体不变但记忆彻底清空",
        story: "肉身与大脑细胞完全连续地生活在同一张床上，但一场疾病让ta彻底忘却了过去六十年的所有经历、亲人名字和人格偏好。",
        verdicts: [
          ["肉体连续标准", "仍是同一个人", "活生生的同一个人类有机体从未中断。", "yes"],
          ["洛克记忆标准", "冷酷挑战", "若严格按记忆标准，旧人格已中断——这迫使我们反思道德关怀是否应绑死在记忆上。", "no"],
          ["黑格尔关系自我", "在他人记忆中延续", "自我是关系网的一部分，家人和共同体依然托举着ta的身份。", "yes"],
          ["休谟 / 佛教无我", "无常本色", "人本来就每时每刻都在生灭变化，只是病痛让变化陡然显形。", "mid"]
        ]
      }
    };

    function render() {
      const tc = TELE_CASES[teleCase];
      el.innerHTML = `
        <div class="lab-tabs">
          <button class="lab-tab ${tab === "tele" ? "active" : ""}" data-t="tele">实验 A · 帕菲特火星传送门</button>
          <button class="lab-tab ${tab === "ship" ? "active" : ""}" data-t="ship">实验 B · 忒修斯之船逐板替换</button>
        </div>
        ${tab === "tele" ? `
          <div class="lab-panel">
            <div class="lab-tabs">
              ${Object.keys(TELE_CASES).map(k => `<button class="lab-tab ${k === teleCase ? "active" : ""}" data-c="${k}">${esc(TELE_CASES[k].name)}</button>`).join("")}
            </div>
            <div class="lab-callout" style="margin-bottom:14px;"><strong>实验情境：</strong>${esc(tc.story)}</div>
            <div class="ethical-grid">
              ${tc.verdicts.map(([who, v, desc, cls]) => `
                <div class="ethical-engine">
                  <h4>${esc(who)} <span class="verdict-tag verdict-${cls}">${esc(v)}</span></h4>
                  <p style="margin:0;color:var(--ink-soft);">${esc(desc)}</p>
                </div>
              `).join("")}
            </div>
          </div>
        ` : `
          <div class="lab-panel">
            <h3>拖动替换进度：逐块换下忒修斯之船的木板（旧板被工匠偷偷拼成第二艘船）</h3>
            <div class="lab-slider-row">
              <div class="lab-slider-head"><span>已替换为新木板的比例</span><code>${replaced * 10}%（${replaced}/10 块）</code></div>
              <input class="lab-range" id="shipRange" type="range" min="0" max="10" value="${replaced}">
            </div>
            <div class="lab-grid-2">
              <div>
                <strong style="font-size:13px;">航行中的船 A（形态与航线连续）</strong>
                <div class="plank-grid">
                  ${Array.from({ length: 10 }, (_, i) => `<div class="plank-cell ${i < replaced ? "new" : "old"}" title="${i < replaced ? "新蓝木板" : "原装旧木板"}"></div>`).join("")}
                </div>
                <span style="font-size:12px;color:var(--muted);">原装木板 ${10 - replaced} 块 · 全新木板 ${replaced} 块</span>
              </div>
              <div>
                <strong style="font-size:13px;">仓库里拼出的船 B（100% 原始旧木板）</strong>
                <div class="plank-grid">
                  ${Array.from({ length: 10 }, (_, i) => `<div class="plank-cell ${i < replaced ? "old" : "empty"}"></div>`).join("")}
                </div>
                <span style="font-size:12px;color:var(--muted);">已回收原木板 ${replaced} / 10 块</span>
              </div>
            </div>
            <div class="lab-callout ${replaced === 10 ? "warn" : ""}">
              ${replaced === 0 ? "尚未替换：此时只有一艘原装忒修斯之船。" :
                replaced < 5 ? "替换不到一半：绝大多数人仍毫不犹豫把航行中的船 A 认作原船。" :
                replaced < 10 ? `已替换 ${replaced * 10}%：你的直觉开始动摇了吗？为什么 49% 和 51% 之间似乎不该存在一条神奇魔术线？` :
                "<strong>100% 替换完成！</strong>船 A 一块旧木头不剩却一直承载船员航行；船 B 由每一块原装木头严丝合缝重拼而成。<strong>你此刻的身体细胞，就像航行中的船 A。</strong>"}
            </div>
          </div>
        `}
      `;

      el.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.t; render(); }));
      el.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { teleCase = b.dataset.c; render(); }));
      const sr = el.querySelector("#shipRange");
      if (sr) sr.addEventListener("input", e => { replaced = Number(e.target.value); render(); });
    }
    render();
  }

  /* ========================================================================
     Q7 · 因果多米诺回溯器 × 法兰克福脑芯片剧场
     ======================================================================== */
  function mountQ7(el) {
    const CHAIN = [
      { title: "物理大爆炸与自然律", desc: "138亿年前初始条件与物理定律。" },
      { title: "基因与大脑神经构造", desc: "你出生前未曾挑选的神经化学基线。" },
      { title: "原生家庭与成长创伤", desc: "童年塑造的安全感、恐惧与价值偏好。" },
      { title: "当下的欲望与性格", desc: "你此刻恰好更看重独立、厌倦官僚。" },
      { title: "你按下“提交辞职信”", desc: "你主观上觉得“这是我自由决定的”！" }
    ];

    let traceIdx = 4;
    let chipMode = "dormant"; // dormant | intervened | no-chip

    function render() {
      const frankMsg = {
        "no-chip": {
          cls: "ok",
          free: "各方均感自由",
          text: "没有芯片干扰：你既有“能做别的选择”的空间，也是按自己意愿行动的。"
        },
        "dormant": {
          cls: "warn",
          free: "无法另选，但完全自愿！",
          text: "<strong>法兰克福震撼点：</strong>神经外科医生在脑中埋了芯片，只要你起念反悔，芯片就会立刻接管强迫你提交辞职信。但事实上你<strong>完全出于自己意愿</strong>按了下去，芯片全程休眠零介入！请问：尽管你“不可能做出别的选择”，这难道不是你自己自由的决定吗？"
        },
        "intervened": {
          cls: "warn",
          free: "受外力劫持，不自由",
          text: "你原本决定放弃辞职，芯片侦测到神经信号后立刻放电改写了你的肌肉指令。此时行动不再源于你自身的理由——无论兼容论还是自由意志论，都认为你此刻不自由、不负道德责任。"
        }
      }[chipMode];

      el.innerHTML = `
        <div class="lab-panel" style="margin-bottom:14px;">
          <h3>实验 A · 因果多米诺回溯（点击任意环节向前追溯动因）</h3>
          <div class="domino-chain">
            ${CHAIN.map((item, i) => `
              <button type="button" class="domino-step ${i >= traceIdx ? "lit" : ""} ${i === traceIdx ? "cut" : ""}" data-d="${i}" style="cursor:pointer;">
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--muted);">环节 ${i + 1}</div>
                <strong>${esc(item.title)}</strong>
              </button>
              ${i < CHAIN.length - 1 ? `<span class="domino-arrow">→</span>` : ""}
            `).join("")}
          </div>
          <div class="lab-callout">
            <strong>聚焦环节 ${traceIdx + 1}（${esc(CHAIN[traceIdx].title)}）：</strong>${esc(CHAIN[traceIdx].desc)}
            ${traceIdx === 0
              ? " —— 强决定论追问：如果整排多米诺从宇宙诞生就已连锁推动，你还能在哪一节声称自己凭空创造了“无因之因”？"
              : traceIdx === 4
                ? " —— 试着往左点击环节 4、3、2、1，看看你的“自主念头”背后藏着多长的因果链。"
                : " —— 兼容论回应：不必砍断宇宙因果！只要环节 4→5 是通过你自己的理性与反思起作用，你依然在过着有自由与责任的生活。"}
          </div>
        </div>

        <div class="lab-panel">
          <h3>实验 B · 法兰克福脑内监控芯片剧场</h3>
          <div class="lab-tabs">
            <button class="lab-tab ${chipMode === "no-chip" ? "active" : ""}" data-cm="no-chip">对照：无芯片</button>
            <button class="lab-tab ${chipMode === "dormant" ? "active" : ""}" data-cm="dormant">核心悖论：芯片休眠（你自愿照做）</button>
            <button class="lab-tab ${chipMode === "intervened" ? "active" : ""}" data-cm="intervened">芯片启动（强制拦截反悔）</button>
          </div>
          <div class="lab-metric-strip">
            <div class="lab-metric"><span>你“本可另选”吗？</span><strong>${chipMode === "no-chip" ? "是" : "否（被芯片封死）"}</strong></div>
            <div class="lab-metric"><span>行动源于你自身意愿？</span><strong>${chipMode === "intervened" ? "否（芯片接管）" : "是（100% 自发）"}</strong></div>
            <div class="lab-metric"><span>哲学判定</span><strong style="font-size:14px;">${esc(frankMsg.free)}</strong></div>
          </div>
          <div class="lab-callout ${frankMsg.cls}">${frankMsg.text}</div>
        </div>
      `;

      el.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { traceIdx = Number(b.dataset.d); render(); }));
      el.querySelectorAll("[data-cm]").forEach(b => b.addEventListener("click", () => { chipMode = b.dataset.cm; render(); }));
    }
    render();
  }

  /* ========================================================================
     Q8 · 四引擎伦理困境解剖室 × 亚里士多德中道标尺
     ======================================================================== */
  function mountQ8(el) {
    const DILEMMAS = [
      {
        title: "敲门的持斧杀手",
        scene: "你的挚友正躲在你家衣柜里。满手血污的杀手敲门追问：“你朋友是不是藏在里面？”——你该撒谎骗走杀手吗？",
        engines: [
          ["功利主义（边沁/密尔）", "应当说谎", "yes", "说谎保住无辜性命带来的净福祉远远压倒破坏诚实的小代价。"],
          ["康德义务论（严苛版）", "原则禁止", "no", "康德经典论证认为“说谎”无法普遍化；现代康德派则通过限定“对恶意暴徒”准则来解围。"],
          ["亚里士多德德性论", "智慧护友", "yes", "诚实不是愚蠢的教条；具备实践智慧的勇敢之人知道此刻保护无辜优先于对暴徒坦白。"],
          ["关怀伦理 / 儒家仁恕", "优先护生", "yes", "仁者爱人、亲亲相隐：冷血把具体挚友交给暴徒违背最根本的恻隐之心。"]
        ]
      },
      {
        title: "天桥推下胖子拦电车",
        scene: "失控电车将撞死前方 5 名工人。你站在天桥上，身边站着一位体型庞大的陌生人——只有把他推下轨道才能用他身体刹停电车救活 5 人。",
        engines: [
          ["功利主义（行为版）", "算术支持 5>1", "mid", "纯人数算术似乎赞成牺牲 1 人救 5 人；但规则功利主义担心一旦允许随意牺牲无辜者，全社会安全感崩盘。"],
          ["康德义务论", "绝对禁止", "no", "最经典的反例！你把无辜路人纯粹当作“人肉刹车片”（手段而非目的），绝对违背定言令式。"],
          ["亚里士多德德性论", "拒绝谋杀", "no", "正直与仁慈的品格无法容忍亲手谋杀无辜者来换取结果；悲剧不该由背叛品格来抹平。"],
          ["关怀伦理 / 儒家仁恕", "绝不可推", "no", "“行一不义，杀一不辜，而得天下，皆不为也”——孟子的底线与康德惊人共振。"]
        ]
      },
      {
        title: "挚友论文造假",
        scene: "你发现多年帮过你大忙的挚友，在决定他能否拿到终身教职的关键医学论文里篡改了部分实验数据。",
        engines: [
          ["功利主义（边沁/密尔）", "必须揭发", "yes", "医学数据造假会误导后续临床研究、危及成千上万病人生命，远重于一段私人友谊。"],
          ["康德义务论", "维护诚实律令", "yes", "若允许科学家为晋升篡改数据，科学共同体信任制度就会逻辑崩塌，必须坚守诚实义务。"],
          ["亚里士多德德性论", "劝其自纠先于背刺", "mid", "真正的益友既不包庇欺骗也不冷酷炫耀正义：先坦诚劝其主动撤稿改过，若执迷不悟再履行公共责任。"],
          ["关怀伦理 / 儒家仁恕", "兼顾情义与公心", "mid", "面对“忠于朋友”与“对公众负责”的剧烈撕裂，寻求既保全底线又给挚友留出悔改之路的方式。"]
        ]
      }
    ];

    const VIRTUES = [
      { name: "面对危险", low: "懦弱（不及）", mid: "勇敢（中道）", high: "鲁莽（过度）", ideal: 58 },
      { name: "财物态度", low: "吝啬（不及）", mid: "慷慨（中道）", high: "挥霍（过度）", ideal: 46 },
      { name: "表达愤怒", low: "麻木软弱（不及）", mid: "正当义愤（中道）", high: "暴躁易怒（过度）", ideal: 52 }
    ];

    let dIdx = 0;
    let vIdx = 0;
    let vVal = 55;

    function render() {
      const d = DILEMMAS[dIdx];
      const v = VIRTUES[vIdx];
      const dist = Math.abs(vVal - v.ideal);
      const zone = vVal < v.ideal - 18 ? v.low : (vVal > v.ideal + 18 ? v.high : v.mid);

      el.innerHTML = `
        <div class="lab-panel" style="margin-bottom:14px;">
          <h3>实验 A · 四引擎伦理困境解剖室</h3>
          <div class="lab-tabs">
            ${DILEMMAS.map((item, i) => `<button class="lab-tab ${i === dIdx ? "active" : ""}" data-d="${i}">${esc(item.title)}</button>`).join("")}
          </div>
          <div class="lab-callout" style="margin-bottom:12px;"><strong>伦理困境：</strong>${esc(d.scene)}</div>
          <div class="ethical-grid">
            ${d.engines.map(([name, verdict, cls, text]) => `
              <div class="ethical-engine">
                <h4>${esc(name)} <span class="verdict-tag verdict-${cls}">${esc(verdict)}</span></h4>
                <p style="margin:0;color:var(--ink-soft);">${esc(text)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="lab-panel">
          <h3>实验 B · 亚里士多德“中道（Golden Mean）”动态标尺</h3>
          <div class="lab-tabs">
            ${VIRTUES.map((item, i) => `<button class="lab-tab ${i === vIdx ? "active" : ""}" data-v="${i}">${esc(item.name)}</button>`).join("")}
          </div>
          <div class="lab-slider-row">
            <div class="lab-slider-head">
              <span>${esc(v.low)}</span>
              <code>当前状态：${esc(zone)}</code>
              <span>${esc(v.high)}</span>
            </div>
            <input class="lab-range" id="virtueRange" type="range" min="0" max="100" value="${vVal}">
          </div>
          <div class="lab-callout ${dist <= 18 ? "ok" : "warn"}">
            ${dist <= 18
              ? `<strong>✦ 落入德性中道（${esc(v.mid)}）：</strong>注意！亚里士多德特意指出，中道不是死板的数学 50% 中点（此德性因处境偏向 ${v.ideal}%），而是“在恰当时间、对恰当对象、以恰当方式”展现的实践智慧。`
              : `<strong>偏离中道：</strong>此刻滑向了<strong>${esc(zone)}</strong>。亚里士多德说，美德就像拉弓射箭，犯错的方式有无数种，恰如其分却需要反复在生活里修习。`}
          </div>
        </div>
      `;

      el.querySelectorAll("[data-d]").forEach(b => b.addEventListener("click", () => { dIdx = Number(b.dataset.d); render(); }));
      el.querySelectorAll("[data-v]").forEach(b => b.addEventListener("click", () => { vIdx = Number(b.dataset.v); vVal = VIRTUES[vIdx].ideal; render(); }));
      el.querySelector("#virtueRange").addEventListener("input", e => { vVal = Number(e.target.value); render(); });
    }
    render();
  }

  /* ========================================================================
     Q9 · 罗尔斯“无知之幕”社会设计与投胎模拟
     ======================================================================== */
  function mountQ9(el) {
    const PRESETS = {
      nozick: { name: "诺齐克最小国家", tax: 8, edu: 15, floor: 10 },
      rawls:  { name: "罗尔斯差异原则", tax: 42, edu: 78, floor: 75 },
      util:   { name: "效率优先市场",   tax: 22, edu: 55, floor: 30 },
      equal:  { name: "高税平均福利",   tax: 68, edu: 85, floor: 88 }
    };

    const TIERS = [
      { name: "顶层 5% 家族继承者", p: 0.05, baseIncome: 480, luck: "极佳天赋与丰厚起点资本" },
      { name: "高天赋专业精英 (15%)", p: 0.15, baseIncome: 190, luck: "名校背景与高需求技能" },
      { name: "普通工薪劳动者 (45%)", p: 0.45, baseIncome: 82, luck: "勤恳工作但抗风险能力有限" },
      { name: "贫困家庭青年 (25%)", p: 0.25, baseIncome: 34, luck: "缺乏家庭人脉，极度依赖公共教育" },
      { name: "先天重残 / 失能孤儿 (10%)", p: 0.10, baseIncome: 6, luck: "几乎无法靠市场竞争养活自己" }
    ];

    let tax = 40, edu = 72, floor = 70;
    let lastDraw = null;
    let batchStats = null;

    function evalTier(tier) {
      // Incentive drag if tax is too extreme
      const incentive = tax <= 45 ? 1 - tax * 0.002 : 1 - 0.09 - (tax - 45) * 0.0095;
      const eduBoost = tier.baseIncome < 90 ? (edu / 100) * 28 : (edu / 100) * 8;
      const gross = Math.max(4, (tier.baseIncome + eduBoost) * Math.max(0.45, incentive));
      const effTaxRate = tier.baseIncome >= 180 ? tax / 100 : (tier.baseIncome >= 75 ? (tax * 0.55) / 100 : (tax * 0.15) / 100);
      const afterTax = gross * (1 - effTaxRate);
      // Funded safety net proportional to tax & floor policy
      const budgetFactor = Math.min(1.15, (tax / 42));
      const support = tier.baseIncome < 40 ? (floor * 0.58 * budgetFactor) : (tier.baseIncome < 90 ? floor * 0.15 * budgetFactor : 0);
      const net = Math.round(afterTax + support);
      const dignified = net >= 42;
      return { net, dignified };
    }

    function drawOne() {
      const r = Math.random();
      let acc = 0;
      for (const t of TIERS) {
        acc += t.p;
        if (r <= acc) return t;
      }
      return TIERS[TIERS.length - 1];
    }

    function render() {
      const outcomes = TIERS.map(t => ({ ...t, ...evalTier(t) }));
      const worstNet = outcomes[outcomes.length - 1].net;
      const avgNet = Math.round(outcomes.reduce((s, o) => s + o.net * o.p, 0));
      const freedomScore = Math.max(10, Math.round(100 - tax * 1.15));

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>第一步 · 在“无知之幕”后设计社会规则</h3>
            <div class="lab-tabs">
              ${Object.keys(PRESETS).map(k => `<button class="lab-tab" data-pre="${k}">${esc(PRESETS[k].name)}</button>`).join("")}
            </div>
            <div class="lab-slider-row">
              <div class="lab-slider-head"><span>高收入累进税率（过高会挫伤创造激励）</span><code>${tax}%</code></div>
              <input class="lab-range" id="taxR" type="range" min="0" max="80" value="${tax}">
            </div>
            <div class="lab-slider-row">
              <div class="lab-slider-head"><span>公共教育与机会公平投入</span><code>${edu}</code></div>
              <input class="lab-range" id="eduR" type="range" min="0" max="100" value="${edu}">
            </div>
            <div class="lab-slider-row">
              <div class="lab-slider-head"><span>最弱势群体尊严托底保障</span><code>${floor}</code></div>
              <input class="lab-range" id="floorR" type="range" min="0" max="100" value="${floor}">
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
              <button class="lab-btn-sm primary" id="drawOneBtn">🎲 揭幕投胎 1 次</button>
              <button class="lab-btn-sm" id="draw100Btn">模拟投胎 100 次</button>
            </div>
          </div>

          <div class="lab-panel">
            <h3>第二步 · 三大正义标尺实时评分</h3>
            <div class="lab-metric-strip">
              <div class="lab-metric">
                <span>罗尔斯底层指数</span>
                <strong style="color:${worstNet >= 42 ? "var(--synth)" : "var(--danger)"}">${worstNet}</strong>
              </div>
              <div class="lab-metric">
                <span>功利主义社会均值</span>
                <strong>${avgNet}</strong>
              </div>
              <div class="lab-metric">
                <span>诺齐克产权自由度</span>
                <strong>${freedomScore}</strong>
              </div>
            </div>

            ${lastDraw ? `
              <div class="lab-callout ${lastDraw.dignified ? "ok" : "warn"}">
                <strong>🎭 揭幕结果：你投胎成了「${esc(lastDraw.name)}」</strong>（${esc(lastDraw.luck)}）<br>
                在你亲自设计的制度下，你的生活福祉指数为 <strong>${lastDraw.net}</strong>（体面生存线 42）——${lastDraw.dignified ? "你保住了基本尊严与翻身机会。" : "⚠ 你跌破了体面生存线！现在你还愿意坚持刚才的规则吗？"}
              </div>
            ` : `
              <div class="lab-callout">点击左侧“揭幕投胎”，亲身体验站在无知之幕后为什么会瞬间改变你对税率与公平的直觉。</div>
            `}

            ${batchStats ? `
              <div class="lab-callout" style="margin-top:8px;">
                <strong>100 次投胎蒙特卡洛统计：</strong>平均福祉 <strong>${batchStats.avg}</strong> · 跌破体面生存线次数 <strong>${batchStats.below} / 100</strong> · 抽中底层残障次数 <strong>${batchStats.worst}</strong>。
              </div>
            ` : ""}
          </div>
        </div>
      `;

      el.querySelectorAll("[data-pre]").forEach(b => b.addEventListener("click", () => {
        const p = PRESETS[b.dataset.pre];
        tax = p.tax; edu = p.edu; floor = p.floor;
        lastDraw = null; batchStats = null;
        render();
      }));
      el.querySelector("#taxR").addEventListener("input", e => { tax = Number(e.target.value); render(); });
      el.querySelector("#eduR").addEventListener("input", e => { edu = Number(e.target.value); render(); });
      el.querySelector("#floorR").addEventListener("input", e => { floor = Number(e.target.value); render(); });
      el.querySelector("#drawOneBtn").addEventListener("click", () => {
        const t = drawOne();
        lastDraw = { ...t, ...evalTier(t) };
        render();
      });
      el.querySelector("#draw100Btn").addEventListener("click", () => {
        let sum = 0, below = 0, worst = 0;
        for (let i = 0; i < 100; i++) {
          const t = drawOne();
          const res = evalTier(t);
          sum += res.net;
          if (!res.dignified) below++;
          if (t.baseIncome === 6) worst++;
        }
        batchStats = { avg: Math.round(sum / 100), below, worst };
        render();
      });
    }
    render();
  }

  /* ========================================================================
     Q10 · 艺术边界判决台 × 东西方哲学对照镜
     ======================================================================== */
  function mountQ10(el) {
    const WORKS = [
      {
        title: "杜尚《泉》（1917）",
        desc: "从五金店买来一只普通白色陶瓷小便池，签上假名 R. Mutt 送进独立艺术家展。",
        theories: [
          ["模仿论（柏拉图/亚里士多德）", "不是艺术", "no", "毫无对自然或人物的再现技艺。"],
          ["情感表现论（托尔斯泰）", "争议巨大", "mid", "传递的不是抒情美感，而是戏谑与智性挑衅。"],
          ["康德无利害形式美", "未必是美", "no", "脱离日常功能后虽有冷峻洁白线条，但意图在于颠覆而非和谐美。"],
          ["艺术界惯例论（丹托/迪基）", "划时代名作", "yes", "正因置于艺术史语境中追问“艺术是什么”，它改写了20世纪艺术史。"]
        ]
      },
      {
        title: "AI 10秒生成的完美油画",
        desc: "算法根据提示词生成了一幅色彩、光影和笔触都令观者屏息的“落日海港”，但背后没有人类生命体验与痛苦。",
        theories: [
          ["模仿论", "高度达标", "yes", "对光影和视觉形态的逼真再现无可挑剔。"],
          ["情感表现论", "核心缺失", "no", "没有真实经历过孤独与爱的主体灵魂，只是统计概率拼接。"],
          ["康德无利害愉悦", "依然引发美感", "yes", "若观者不带功利地沉醉于其视觉和谐，审美愉悦本身真实发生。"],
          ["艺术界惯例论", "取决于创作者语境", "mid", "若被艺术家作为“探讨人机边界的观念作品”策展，则成为艺术。"]
        ]
      },
      {
        title: "肉眼难辨的《蒙娜丽莎》赝品",
        desc: "一位现代化学家与临摹大师联手造出原子级逼真的复制品，美感和原画在视网膜上完全一致。",
        theories: [
          ["形式主义", "同等之美", "yes", "如果只看画布上的色彩与构图形式，赝品与原作毫无视觉差别。"],
          ["历史本真性/原作光晕", "价值暴跌", "no", "美感不只在视网膜，还在原作承载的 500 年历史、达芬奇的独创与唯一性。"],
          ["康德无利害愉悦", "微妙张力", "mid", "不知情时你同样感到美；一旦得知是骗局，认知失落立刻污染了愉悦。"],
          ["实用与收藏市场", "天壤之别", "no", "证明我们的艺术评价中混杂着大量稀缺性与历史叙事。"]
        ]
      },
      {
        title: "阿尔卑斯山的真实日落",
        desc: "未经任何人手雕琢的自然奇观，没有画家、没有策展人、也没有画框。",
        theories: [
          ["自然美学 / 康德", "最高纯粹美", "yes", "康德恰恰最推崇自然美：无人工矫饰、纯粹引发心灵崇高与敬畏。"],
          ["艺术界惯例论", "美，但不是艺术品", "mid", "分清“美（Beauty）”与“艺术（Art）”：自然可以极美，但不属于人类艺术创作。"],
          ["道家美学（庄子）", "天地大美", "yes", "“天地有大美而不言”——最高的美本就超越人类刻意雕琢。"],
          ["实用主义", "唤醒生命感知", "yes", "打断日常麻木，让人重新经验到与世界相连的惊奇。"]
        ]
      }
    ];

    const EAST_WEST = [
      {
        topic: "自我（Self）",
        west: "笛卡尔从孤独沉思出发寻找不可怀疑的实体“我思”；近代重视个体自主边界与权利。",
        east: "儒家在“君臣父子朋友”的关系网络中成己成人（仁）；佛教以“无我”破除执念；道家以“庄周梦蝶”消融物我僵硬界限。"
      },
      {
        topic: "自由（Freedom）",
        west: "聚焦于能否跳出物理决定论、拥有“本可另选”的个体意志，以及不受国家干涉的政治自由。",
        east: "道家讲“逍遥”与“无为”——像庖丁解牛一样顺应事物自然肌理，不再费力蛮干；儒家讲“从心所欲不逾矩”，在修养成熟后达至道德与欲望的合一。"
      },
      {
        topic: "真理与语言（Truth）",
        west: "追问清晰定义、非矛盾律与客观命题符合，试图用精确概念解剖世界。",
        east: "老子开篇即言“道可道，非常道”，禅宗“以指指月”提醒莫把手指（概念）当成月亮（实相），重视身行体悟与留白。"
      }
    ];

    let tab = "art";
    let wIdx = 0;
    let ewIdx = 0;

    function render() {
      const w = WORKS[wIdx];
      const ew = EAST_WEST[ewIdx];
      el.innerHTML = `
        <div class="lab-tabs">
          <button class="lab-tab ${tab === "art" ? "active" : ""}" data-t="art">实验 A · 争议作品艺术判决台</button>
          <button class="lab-tab ${tab === "ew" ? "active" : ""}" data-t="ew">实验 B · 东西方哲学对照镜</button>
        </div>
        ${tab === "art" ? `
          <div class="lab-panel">
            <div class="lab-tabs">
              ${WORKS.map((item, i) => `<button class="lab-tab ${i === wIdx ? "active" : ""}" data-w="${i}">${esc(item.title)}</button>`).join("")}
            </div>
            <div class="lab-callout" style="margin-bottom:12px;"><strong>展台作品：</strong>${esc(w.desc)}</div>
            <div class="ethical-grid">
              ${w.theories.map(([name, verdict, cls, text]) => `
                <div class="ethical-engine">
                  <h4>${esc(name)} <span class="verdict-tag verdict-${cls}">${esc(verdict)}</span></h4>
                  <p style="margin:0;color:var(--ink-soft);">${esc(text)}</p>
                </div>
              `).join("")}
            </div>
          </div>
        ` : `
          <div class="lab-panel">
            <h3>换一只眼睛看大问题：西方分析传统 × 东方智慧</h3>
            <div class="lab-tabs">
              ${EAST_WEST.map((item, i) => `<button class="lab-tab ${i === ewIdx ? "active" : ""}" data-ew="${i}">${esc(item.topic)}</button>`).join("")}
            </div>
            <div class="lab-grid-2">
              <div class="lab-callout" style="margin:0;">
                <strong>西方主流追问路径：</strong><br>${esc(ew.west)}
              </div>
              <div class="lab-callout ok" style="margin:0;">
                <strong>东方（儒 / 道 / 佛）破题路径：</strong><br>${esc(ew.east)}
              </div>
            </div>
          </div>
        `}
      `;

      el.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.t; render(); }));
      el.querySelectorAll("[data-w]").forEach(b => b.addEventListener("click", () => { wIdx = Number(b.dataset.w); render(); }));
      el.querySelectorAll("[data-ew]").forEach(b => b.addEventListener("click", () => { ewIdx = Number(b.dataset.ew); render(); }));
    }
    render();
  }

  global.BQ.mountLab = function (questionId, container) {
    const map = {
      q1: mountQ1, q2: mountQ2, q3: mountQ3, q4: mountQ4, q5: mountQ5,
      q6: mountQ6, q7: mountQ7, q8: mountQ8, q9: mountQ9, q10: mountQ10
    };
    const fn = map[questionId];
    if (fn && container) {
      container.innerHTML = "";
      fn(container);
    }
  };
})(window);
