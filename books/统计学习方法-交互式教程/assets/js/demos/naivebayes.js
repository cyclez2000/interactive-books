/* LAB 04 · 朴素贝叶斯：垃圾邮件分类器与拉普拉斯平滑 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('naivebayes', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">邮件内容（点词加入）</span>
        <div class="spacer"></div>
        <div class="btn-row">
          <button class="btn btn--small" data-preset="ham">正常邮件</button>
          <button class="btn btn--small" data-preset="spam">垃圾邮件</button>
          <button class="btn btn--small" data-preset="mixed">模糊边界</button>
          <button class="btn btn--ghost btn--small" data-preset="clear">清空</button>
        </div>
      </div>

      <div class="chip-row" id="nb-words"></div>

      <div class="prob-panel">
        <div class="prob-panel-head">
          <span>后验概率 <b id="nb-verdict">—</b></span>
          <span style="font-family:var(--mono);font-size:9px" id="nb-logs">log 后验：—</span>
        </div>
        <div class="prob-split" id="nb-split">
          <span id="nb-spam-bar" style="width:0%;background:var(--accent)">0%</span>
          <span id="nb-ham-bar" style="width:100%;background:var(--teal)">0%</span>
        </div>
        <div class="prob-legend"><span>垃圾邮件 spam</span><span>正常邮件 ham</span></div>
      </div>

      <div class="demo-split">
        <div>
          <div class="chart-label"><span>每个词的对数似然比 · 红色为垃圾邮件证据</span><span id="nb-alpha-note"></span></div>
          <div class="bar-list" id="nb-bars"></div>
        </div>
        <div class="demo-side">
          <div class="controls controls--tight" style="padding:11px">
            <div class="control">
              <div class="control-head">
                <span class="control-label">平滑参数 α</span>
                <span class="control-value" id="nb-alpha-val">0.5</span>
              </div>
              <input type="range" id="nb-alpha" min="0" max="1.5" step="0.05" value="0.5">
            </div>
            <div class="control">
              <div class="control-head">
                <span class="control-label">先验 P(spam)</span>
                <span class="control-value" id="nb-prior-val">0.40</span>
              </div>
              <input type="range" id="nb-prior" min="0.05" max="0.95" step="0.05" value="0.4">
            </div>
          </div>
          <div class="status-pill" id="nb-status">选择一个词开始</div>
          <div class="note-line" id="nb-hint"><strong>贝叶斯公式：</strong>后验 ∝ 先验 × 似然，朴素假设让似然变成每个词的乘积。</div>
        </div>
      </div>

      <div class="formula" style="margin:2px 0 0">
        <div class="formula-body" id="nb-formula"></div>
        <span class="formula-label">当前邮件的对数后验分解</span>
      </div>

      <details class="reveal">
        <summary>查看训练语料与平滑后的词概率</summary>
        <div id="nb-table"></div>
      </details>
    `;

    const VOCAB = ['会议', '报告', '附件', '项目', '进度', '数据', '免费', '中奖', '点击', '优惠', '发票'];
    const CORPUS = {
      ham: [
        ['会议', '报告', '附件', '项目'],
        ['会议', '项目', '进度', '报告'],
        ['附件', '报告', '数据', '项目'],
        ['会议', '数据', '附件'],
        ['项目', '进度', '会议', '报告']
      ],
      spam: [
        ['免费', '中奖', '点击', '优惠'],
        ['免费', '优惠', '点击', '发票'],
        ['中奖', '免费', '点击', '优惠'],
        ['发票', '优惠', '免费'],
        ['点击', '中奖', '优惠', '发票']
      ]
    };

    const counts = { spam: {}, ham: {} };
    let totalSpam = 0, totalHam = 0;
    for (const word of VOCAB) { counts.spam[word] = 0; counts.ham[word] = 0; }
    CORPUS.spam.forEach((mail) => mail.forEach((w) => { counts.spam[w] += 1; totalSpam += 1; }));
    CORPUS.ham.forEach((mail) => mail.forEach((w) => { counts.ham[w] += 1; totalHam += 1; }));

    let selected = ['免费', '点击', '优惠'];

    const wordsHost = SL.qs('#nb-words', stage);
    const barsHost = SL.qs('#nb-bars', stage);
    const alphaSlider = SL.qs('#nb-alpha', stage);
    const priorSlider = SL.qs('#nb-prior', stage);
    const alphaVal = SL.qs('#nb-alpha-val', stage);
    const priorVal = SL.qs('#nb-prior-val', stage);
    const statusEl = SL.qs('#nb-status', stage);
    const spamBar = SL.qs('#nb-spam-bar', stage);
    const hamBar = SL.qs('#nb-ham-bar', stage);
    const verdictEl = SL.qs('#nb-verdict', stage);
    const logsEl = SL.qs('#nb-logs', stage);
    const alphaNote = SL.qs('#nb-alpha-note', stage);
    const formulaHost = SL.qs('#nb-formula', stage);

    function renderWords() {
      wordsHost.innerHTML = VOCAB.map((w) => {
        const on = selected.includes(w);
        const isSpamWord = ['免费', '中奖', '点击', '优惠', '发票'].includes(w);
        return `<button class="chip ${on ? 'is-on ' : ''}${isSpamWord ? 'chip--red' : 'chip--teal'}" data-word="${w}">${w}</button>`;
      }).join('');
      SL.qsa('.chip', wordsHost).forEach((chip) => {
        chip.addEventListener('click', () => {
          const w = chip.dataset.word;
          if (selected.includes(w)) selected = selected.filter((x) => x !== w);
          else selected.push(w);
          render();
        });
      });
    }

    function logProb(word, cls, alpha) {
      const p = (counts[cls][word] + alpha) / (counts[cls].__total + alpha * VOCAB.length);
      return Math.log(p);
    }

    function updateFill(input) {
      const min = Number(input.min), max = Number(input.max);
      const v = Number(input.value);
      input.style.setProperty('--fill', `${((v - min) / (max - min)) * 100}%`);
    }

    function render() {
      SL.qsa('.chip', wordsHost).forEach((chip) => {
        chip.classList.toggle('is-on', selected.includes(chip.dataset.word));
      });
      const alpha = Number(alphaSlider.value);
      const pSpamPrior = Number(priorSlider.value);
      alphaVal.textContent = alpha.toFixed(2);
      priorVal.textContent = pSpamPrior.toFixed(2);
      updateFill(alphaSlider);
      updateFill(priorSlider);
      alphaNote.textContent = alpha === 0 ? 'α = 0：未登录词直接判零' : `α = ${alpha.toFixed(2)}`;

      counts.spam.__total = totalSpam;
      counts.ham.__total = totalHam;
      counts.spam.__count = totalSpam;
      counts.ham.__count = totalHam;

      // 对数后验（未归一化）
      const logPriorSpam = Math.log(pSpamPrior);
      const logPriorHam = Math.log(1 - pSpamPrior);
      let logSpam = logPriorSpam, logHam = logPriorHam;
      for (const w of selected) {
        logSpam += logProb(w, 'spam', alpha);
        logHam += logProb(w, 'ham', alpha);
      }
      const anyZeroSpam = !Number.isFinite(logSpam);
      const anyZeroHam = !Number.isFinite(logHam);
      let pSpam;
      if (anyZeroSpam && anyZeroHam) pSpam = pSpamPrior;
      else if (anyZeroSpam) pSpam = 0;
      else if (anyZeroHam) pSpam = 1;
      else {
        const z = SL.logSumExp([logSpam, logHam]);
        pSpam = Math.exp(logSpam - z);
      }

      // 概率条
      const spamPct = Math.round(pSpam * 1000) / 10;
      const hamPct = Math.round((1 - pSpam) * 1000) / 10;
      spamBar.style.width = `${spamPct}%`;
      hamBar.style.width = `${hamPct}%`;
      spamBar.textContent = spamPct >= 12 ? `${spamPct}%` : '';
      hamBar.textContent = hamPct >= 12 ? `${hamPct}%` : '';
      spamBar.style.background = 'var(--accent)';
      hamBar.style.background = 'var(--teal)';
      verdictEl.textContent = pSpam > 0.5 ? `垃圾邮件（p = ${(pSpam * 100).toFixed(1)}%）` : `正常邮件（p = ${((1 - pSpam) * 100).toFixed(1)}%）`;
      verdictEl.style.color = pSpam > 0.5 ? 'var(--accent)' : 'var(--teal)';
      logsEl.textContent = `log 后验：spam ${Number.isFinite(logSpam) ? logSpam.toFixed(2) : '−∞'} ／ ham ${Number.isFinite(logHam) ? logHam.toFixed(2) : '−∞'}`;

      if (anyZeroSpam || anyZeroHam) {
        statusEl.textContent = '零概率陷阱：某个词在某一类中从未出现，乘积被直接判零';
        statusEl.className = 'status-pill is-stop';
      } else if (!selected.length) {
        statusEl.textContent = '只由先验决定 · 选择一个词开始';
        statusEl.className = 'status-pill';
      } else if (pSpam > 0.5) {
        statusEl.textContent = `垃圾邮件证据 +${(logSpam - logHam).toFixed(2)}`;
        statusEl.className = 'status-pill is-stop';
      } else {
        statusEl.textContent = `正常邮件证据 +${(logHam - logSpam).toFixed(2)}`;
        statusEl.className = 'status-pill';
      }

      // 贡献条
      const rows = [];
      const priorDiff = logPriorSpam - logPriorHam;
      rows.push({ name: '先验 P(y)', value: priorDiff, prior: true });
      for (const w of selected) {
        const d = logProb(w, 'spam', alpha) - logProb(w, 'ham', alpha);
        rows.push({ name: w, value: d });
      }
      const maxAbs = Math.max(0.6, ...rows.map((r) => (Number.isFinite(r.value) ? Math.abs(r.value) : 6)));
      barsHost.innerHTML = rows.map((r) => {
        const width = Number.isFinite(r.value) ? (Math.abs(r.value) / maxAbs) * 100 : 100;
        const cls = r.value >= 0 ? '' : 'bar-fill--teal';
        const label = Number.isFinite(r.value) ? (r.value >= 0 ? `+${r.value.toFixed(2)}` : r.value.toFixed(2)) : '−∞';
        return `
          <div class="bar-row">
            <span class="bar-name">${r.name}${r.prior ? '' : ''}</span>
            <div class="bar-track"><div class="bar-fill ${cls}" style="width:${width}%"></div></div>
            <span class="bar-value" style="color:${r.value >= 0 ? 'var(--accent)' : 'var(--teal)'}">${label}</span>
          </div>`;
      }).join('');

      // 动态公式
      const fmtLog = (v) => (Number.isFinite(v) ? v.toFixed(2) : '-\\infty');
      const terms = selected.map((w) => `\\log P(${w}\\,|\\,spam)`).join(' + ');
      const tex = selected.length
        ? String.raw`\begin{aligned}\log P(spam) + ${terms} &= ${fmtLog(logSpam)}\\ \log P(ham) + \sum_{j}\log P(w_j\,|\,ham) &= ${fmtLog(logHam)}\end{aligned}`
        : String.raw`\begin{aligned}\log P(spam) &= ${fmtLog(logSpam)}\\ \log P(ham) &= ${fmtLog(logHam)}\end{aligned}`;
      formulaHost.innerHTML = '';
      SL.tex(formulaHost, tex, true);

      // 表格
      const tableHost = SL.qs('#nb-table', stage);
      tableHost.innerHTML = `
        <p style="margin:0 0 10px">每个词在两类语料中的出现次数，以及平滑后的条件概率 \\(P(w\\mid y)=\\frac{count+\\alpha}{N_y+\\alpha |V|}\\)。</p>
        <div class="table-wrap" style="margin:0">
        <table class="data-table model-table" style="min-width:0">
          <thead><tr><th>词</th><th>spam 次数</th><th>ham 次数</th><th>P(w | spam)</th><th>P(w | ham)</th></tr></thead>
          <tbody>
          ${VOCAB.map((w) => `<tr>
            <td><strong>${w}</strong></td>
            <td class="num">${counts.spam[w]}</td>
            <td class="num">${counts.ham[w]}</td>
            <td class="num ${selected.includes(w) ? 'is-hot' : ''}">${((counts.spam[w] + alpha) / (totalSpam + alpha * VOCAB.length)).toFixed(3)}</td>
            <td class="num ${selected.includes(w) ? 'is-hot' : ''}">${((counts.ham[w] + alpha) / (totalHam + alpha * VOCAB.length)).toFixed(3)}</td>
          </tr>`).join('')}
          </tbody>
        </table></div>`;
      SL.renderMath(tableHost);
    }

    SL.qsa('[data-preset]', stage).forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.preset;
        if (kind === 'ham') selected = ['会议', '报告', '附件'];
        else if (kind === 'spam') selected = ['免费', '中奖', '点击'];
        else if (kind === 'mixed') selected = ['会议', '免费', '报告', '优惠'];
        else selected = [];
        render();
      });
    });
    alphaSlider.addEventListener('input', render);
    priorSlider.addEventListener('input', render);

    renderWords();
    render();
    return () => {};
  });
})();
