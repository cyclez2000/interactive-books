/* LAB 10 · 隐马尔可夫模型：前向算法与 Viterbi 解码 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('hmm', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <div class="seg" id="hm-mode">
          <button class="seg-btn is-active" data-value="forward">概率计算 · 前向算法</button>
          <button class="seg-btn" data-value="viterbi">解码 · Viterbi</button>
        </div>
        <div class="spacer"></div>
        <div class="btn-row" id="hm-add">
          <span class="demo-toolbar-label" style="align-self:center">添加观测</span>
          <button class="btn btn--small" data-obs="0">散步</button>
          <button class="btn btn--small" data-obs="1">购物</button>
          <button class="btn btn--small" data-obs="2">打扫</button>
        </div>
      </div>

      <div class="hmm-sequence" id="hm-seq"></div>

      <div class="canvas-wrap ratio-32">
        <canvas id="hm-canvas" style="cursor:default"></canvas>
        <div class="canvas-hint">节点深浅 = 后验概率 γ</div>
        <div class="canvas-legend" id="hm-legend" style="top:9px;bottom:auto"></div>
      </div>

      <div class="demo-split">
        <div>
          <div class="chart-label"><span id="hm-panel-title">观测序列概率</span><span id="hm-panel-note"></span></div>
          <div class="readout-grid">
            <div class="readout readout--accent"><span class="readout-label" id="hm-r1-label">P(O | λ)</span><span class="readout-value" id="hm-r1">—</span></div>
            <div class="readout readout--teal"><span class="readout-label" id="hm-r2-label">log P(O | λ)</span><span class="readout-value" id="hm-r2">—</span></div>
          </div>
          <div class="tag-strip" id="hm-path" style="margin-top:11px"></div>
        </div>
        <div class="demo-side">
          <div class="status-pill" id="hm-status">—</div>
          <details class="reveal" style="margin:0">
            <summary>模型参数 λ = (A, B, π)</summary>
            <div id="hm-params"></div>
          </details>
        </div>
      </div>
    `;

    const STATES = ['晴', '阴', '雨'];
    const OBS = ['散步', '购物', '打扫'];
    const A = [
      [0.6, 0.3, 0.1],
      [0.3, 0.5, 0.2],
      [0.2, 0.3, 0.5]
    ];
    const B = [
      [0.6, 0.3, 0.1],
      [0.3, 0.4, 0.3],
      [0.1, 0.3, 0.6]
    ];
    const PI = [0.5, 0.3, 0.2];

    let sequence = [0, 0, 1, 2, 2];
    let mode = 'forward';

    const canvas = SL.qs('#hm-canvas', stage);
    const seqHost = SL.qs('#hm-seq', stage);
    const pathHost = SL.qs('#hm-path', stage);
    const statusEl = SL.qs('#hm-status', stage);
    const panelTitle = SL.qs('#hm-panel-title', stage);
    const panelNote = SL.qs('#hm-panel-note', stage);
    const r1Label = SL.qs('#hm-r1-label', stage);
    const r2Label = SL.qs('#hm-r2-label', stage);
    const r1Out = SL.qs('#hm-r1', stage);
    const r2Out = SL.qs('#hm-r2', stage);
    const legendHost = SL.qs('#hm-legend', stage);
    const paramsHost = SL.qs('#hm-params', stage);

    function forward() {
      const T = sequence.length;
      const alpha = Array.from({ length: T }, () => new Array(3).fill(0));
      for (let i = 0; i < 3; i++) alpha[0][i] = PI[i] * B[i][sequence[0]];
      for (let t = 1; t < T; t++) {
        for (let j = 0; j < 3; j++) {
          let s = 0;
          for (let i = 0; i < 3; i++) s += alpha[t - 1][i] * A[i][j];
          alpha[t][j] = s * B[j][sequence[t]];
        }
      }
      const prob = alpha[T - 1].reduce((a, b) => a + b, 0);
      return { alpha, prob };
    }

    function backward() {
      const T = sequence.length;
      const beta = Array.from({ length: T }, () => new Array(3).fill(0));
      for (let i = 0; i < 3; i++) beta[T - 1][i] = 1;
      for (let t = T - 2; t >= 0; t--) {
        for (let i = 0; i < 3; i++) {
          let s = 0;
          for (let j = 0; j < 3; j++) s += A[i][j] * B[j][sequence[t + 1]] * beta[t + 1][j];
          beta[t][i] = s;
        }
      }
      return beta;
    }

    function posterior(alpha, beta, prob) {
      return alpha.map((row, t) => row.map((v, i) => (prob > 0 ? v * beta[t][i] / prob : 1 / 3)));
    }

    function viterbi() {
      const T = sequence.length;
      const delta = Array.from({ length: T }, () => new Array(3).fill(-Infinity));
      const psi = Array.from({ length: T }, () => new Array(3).fill(0));
      const logB = (i, o) => Math.log(Math.max(1e-12, B[i][o]));
      for (let i = 0; i < 3; i++) delta[0][i] = Math.log(PI[i]) + logB(i, sequence[0]);
      for (let t = 1; t < T; t++) {
        for (let j = 0; j < 3; j++) {
          let best = -Infinity, arg = 0;
          for (let i = 0; i < 3; i++) {
            const v = delta[t - 1][i] + Math.log(Math.max(1e-12, A[i][j]));
            if (v > best) { best = v; arg = i; }
          }
          delta[t][j] = best + logB(j, sequence[t]);
          psi[t][j] = arg;
        }
      }
      let best = -Infinity, last = 0;
      for (let i = 0; i < 3; i++) if (delta[T - 1][i] > best) { best = delta[T - 1][i]; last = i; }
      const path = new Array(T).fill(0);
      path[T - 1] = last;
      for (let t = T - 1; t > 0; t--) path[t - 1] = psi[t][path[t]];
      return { delta, psi, path, logProb: best };
    }

    function fmtProb(v) {
      if (!Number.isFinite(v)) return '—';
      if (v >= 0.001) return v.toFixed(5);
      return v.toExponential(2);
    }

    function renderSequence() {
      seqHost.innerHTML = `<span class="hmm-seq-label">观测序列 O</span>` + sequence.map((o, i) => `
        <span class="obs-chip">${OBS[o]}<button data-remove="${i}" title="删除观测">×</button></span>`).join('') +
        (sequence.length ? '' : '<span style="font-size:11px;color:var(--faint)">还没有观测，点右侧按钮添加</span>');
      SL.qsa('[data-remove]', seqHost).forEach((btn) => {
        btn.addEventListener('click', () => {
          sequence.splice(Number(btn.dataset.remove), 1);
          if (!sequence.length) sequence = [0];
          update();
        });
      });
      SL.qsa('#hm-add .btn', stage).forEach((b) => {
        b.disabled = sequence.length >= 6;
      });
    }

    function render() {
      const p = SL.palette();
      const T = sequence.length;
      const { alpha, prob } = forward();
      const beta = backward();
      const gamma = posterior(alpha, beta, prob);
      const vit = viterbi();

      const fit = SL.fitCanvas(canvas);
      const { ctx, w: W, h: H } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);

      const padL = 44, padR = 22, padT = 22, padB = 38;
      const colW = (W - padL - padR) / Math.max(1, T);
      const rowH = (H - padT - padB) / 3;
      const nodeW = Math.min(58, colW - 16);
      const nodeH = Math.min(40, rowH - 16);
      const nodeX = (t) => padL + colW * (t + 0.5);
      const nodeY = (i) => padT + rowH * (i + 0.5);

      // 转移边
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      for (let t = 0; t < T - 1; t++) {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const active = mode === 'viterbi' && vit.path[t] === i && vit.path[t + 1] === j;
            if (active) continue;
            ctx.beginPath();
            ctx.moveTo(nodeX(t) + nodeW / 2, nodeY(i));
            ctx.lineTo(nodeX(t + 1) - nodeW / 2, nodeY(j));
            ctx.stroke();
          }
        }
      }

      // 观测标签
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let t = 0; t < T; t++) {
        ctx.fillStyle = p.muted;
        ctx.font = '11px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(OBS[sequence[t]], nodeX(t), H - 20);
        ctx.fillStyle = p.grid;
        ctx.beginPath();
        ctx.moveTo(nodeX(t), H - 33);
        ctx.lineTo(nodeX(t), padT + rowH * 3 - 6);
        ctx.strokeStyle = p.grid;
        ctx.stroke();
      }
      // 状态标签
      ctx.textAlign = 'right';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = p.muted;
        ctx.fillText(STATES[i], padL - 12, nodeY(i));
      }

      // Viterbi 路径边
      if (mode === 'viterbi' && T > 1) {
        ctx.strokeStyle = SL.rgba(p.red, .9);
        ctx.lineWidth = 2.6;
        for (let t = 0; t < T - 1; t++) {
          ctx.beginPath();
          ctx.moveTo(nodeX(t) + nodeW / 2, nodeY(vit.path[t]));
          ctx.lineTo(nodeX(t + 1) - nodeW / 2, nodeY(vit.path[t + 1]));
          ctx.stroke();
        }
      }

      // 节点
      for (let t = 0; t < T; t++) {
        for (let i = 0; i < 3; i++) {
          const g = gamma[t][i];
          const onPath = mode === 'viterbi' && vit.path[t] === i;
          const x = nodeX(t) - nodeW / 2, y = nodeY(i) - nodeH / 2;
          ctx.save();
          SL.roundRect(ctx, x, y, nodeW, nodeH, 8);
          ctx.fillStyle = SL.rgba(p.teal, 0.1 + 0.62 * Math.min(1, g));
          ctx.fill();
          ctx.strokeStyle = onPath ? p.red : SL.rgba(p.line, .9);
          ctx.lineWidth = onPath ? 2.2 : 1;
          ctx.stroke();
          ctx.restore();

          let label;
          if (mode === 'viterbi') {
            const v = vit.delta[t][i];
            label = Number.isFinite(v) ? v.toFixed(2) : '−∞';
          } else {
            label = fmtProb(alpha[t][i]);
          }
          ctx.fillStyle = p.ink;
          ctx.font = '9.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(label, nodeX(t), nodeY(i) + 8);
          ctx.font = '9px "Inter", "PingFang SC", sans-serif';
          ctx.fillStyle = SL.rgba(p.ink, .72);
          ctx.fillText(`${STATES[i]} ${(g * 100).toFixed(0)}%`, nodeX(t), nodeY(i) - 6);
        }
      }

      SL.legend(legendHost, [
        { color: p.teal, label: mode === 'forward' ? '节点数字 = 前向概率 α' : '节点数字 = Viterbi δ' },
        { color: p.red, label: mode === 'viterbi' ? 'Viterbi 最优路径' : '深浅 = 后验 γ（含回溯）' }
      ]);

      panelTitle.textContent = mode === 'forward' ? '观测序列概率（前向算法）' : 'Viterbi 解码结果';
      if (mode === 'forward') {
        r1Label.textContent = 'P(O | λ)';
        r2Label.textContent = 'log P(O | λ)';
        r1Out.textContent = fmtProb(prob);
        r2Out.textContent = prob > 0 ? Math.log(prob).toFixed(3) : '−∞';
        panelNote.textContent = '对最后一步所有状态求和';
        statusEl.textContent = `前向递推 ${T} 步 · α 与 β 结合得到每个时刻的状态后验 γ`;
        statusEl.className = 'status-pill';
        pathHost.innerHTML = STATES.map((s, i) =>
          `<span class="tag-chip">${s}：末时刻 γ = ${SL.pct(gamma[T - 1][i], 1)}</span>`).join('');
      } else {
        r1Label.textContent = '最优路径概率';
        r2Label.textContent = 'log 概率';
        r1Out.textContent = fmtProb(Math.exp(vit.logProb));
        r2Out.textContent = vit.logProb.toFixed(3);
        panelNote.textContent = 'δ 递推取最大而非求和';
        statusEl.textContent = `解码路径：${vit.path.map((i) => STATES[i]).join(' → ')}`;
        statusEl.className = 'status-pill is-warn';
        pathHost.innerHTML = vit.path.map((i, t) =>
          `<span class="tag-chip tag-chip--best">t${t + 1} ${STATES[i]}</span>`).join('');
      }
    }

    function renderParams() {
      const table = (title, mat, cols) => `
        <table class="kv-table"><thead><tr><th>${title}</th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>${mat.map((row, i) => `<tr><th>${STATES[i]}</th>${row.map((v) => `<td>${v.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      paramsHost.innerHTML =
        `<div style="display:grid;gap:12px;margin-top:8px">
          <div>${table('转移 A', A, STATES)}</div>
          <div>${table('发射 B', B, OBS)}</div>
          <div style="font-size:11px;color:var(--muted)">初始分布 π = (${PI.join(', ')})。当前序列长度上限为 6。</div>
        </div>`;
    }

    function update() {
      renderSequence();
      render();
    }

    SL.segment(SL.qs('#hm-mode', stage), (v) => { mode = v; render(); });
    SL.qsa('#hm-add .btn', stage).forEach((b) => {
      b.addEventListener('click', () => {
        if (sequence.length >= 6) return;
        sequence.push(Number(b.dataset.obs));
        update();
      });
    });

    renderParams();
    update();
    const offResize = SL.observe(canvas.parentElement, update);
    const offTheme = SL.onTheme(render);

    return () => { offResize(); offTheme(); };
  });
})();
