/* LAB 11 · 条件随机场：全局归一化的序列标注格 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('crf', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">拖动权重，观察最优标注路径如何切换</span>
        <div class="spacer"></div>
        <div class="tag-strip" id="crf-best-chips"></div>
      </div>

      <div class="canvas-wrap ratio-32">
        <canvas id="crf-canvas" style="cursor:default"></canvas>
        <div class="canvas-hint">节点深浅 = 位置边缘概率 P(yₜ | x)</div>
        <div class="canvas-legend" id="crf-legend" style="top:9px;bottom:auto"></div>
      </div>

      <div class="demo-split">
        <div class="controls controls--tight" style="grid-template-columns:1fr">
          <div class="control">
            <div class="control-head">
              <span class="control-label">发射特征：「北京」→ B-LOC</span>
              <span class="control-value" id="crf-w1-val">2.2</span>
            </div>
            <input type="range" id="crf-w1" min="0" max="5" step="0.1" value="2.2">
          </div>
          <div class="control">
            <div class="control-head">
              <span class="control-label">转移特征：B-LOC → I-LOC</span>
              <span class="control-value" id="crf-w2-val">1.6</span>
            </div>
            <input type="range" id="crf-w2" min="0" max="5" step="0.1" value="1.6">
          </div>
          <div class="control">
            <div class="control-head">
              <span class="control-label">发射特征：「大学」→ I-LOC</span>
              <span class="control-value" id="crf-w3-val">1.4</span>
            </div>
            <input type="range" id="crf-w3" min="0" max="5" step="0.1" value="1.4">
          </div>
        </div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">最优路径得分</span><span class="readout-value" id="crf-score">—</span></div>
            <div class="readout readout--teal"><span class="readout-label">配分函数 log Z(x)</span><span class="readout-value" id="crf-logz">—</span></div>
            <div class="readout readout--accent"><span class="readout-label">P(y* | x)</span><span class="readout-value" id="crf-pbest">—</span></div>
            <div class="readout"><span class="readout-label">合法路径数</span><span class="readout-value" id="crf-npaths">—</span></div>
          </div>
          <div class="chart-label"><span>概率最高的路径（枚举全部合法序列）</span></div>
          <div class="path-list" id="crf-paths"></div>
        </div>
      </div>
    `;

    const WORDS = ['她', '去', '北京', '大学'];
    const TAGS = ['O', 'B-LOC', 'I-LOC'];
    const NEG = -Infinity;

    const START = [0.4, 0.8, NEG];
    const TRANS = [
      // to O    to B    to I
      [1.2, 1.0, NEG],
      [0.2, NEG, 1.6],
      [0.6, NEG, 1.0]
    ];
    const EMIT = [
      [2.2, -1.0, NEG],
      [2.0, 0.2, -1.0],
      [0.2, 2.2, 0.4],
      [1.0, 1.0, 1.4]
    ];

    const w1 = SL.qs('#crf-w1', stage);
    const w2 = SL.qs('#crf-w2', stage);
    const w3 = SL.qs('#crf-w3', stage);
    const w1v = SL.qs('#crf-w1-val', stage);
    const w2v = SL.qs('#crf-w2-val', stage);
    const w3v = SL.qs('#crf-w3-val', stage);
    const canvas = SL.qs('#crf-canvas', stage);
    const legendHost = SL.qs('#crf-legend', stage);
    const scoreOut = SL.qs('#crf-score', stage);
    const logzOut = SL.qs('#crf-logz', stage);
    const pbestOut = SL.qs('#crf-pbest', stage);
    const npathsOut = SL.qs('#crf-npaths', stage);
    const pathsHost = SL.qs('#crf-paths', stage);
    const bestChips = SL.qs('#crf-best-chips', stage);

    function currentEmit() {
      const e = EMIT.map((row) => row.slice());
      e[2][1] = Number(w1.value);
      e[3][2] = Number(w3.value);
      return e;
    }
    function currentTrans() {
      const t = TRANS.map((row) => row.slice());
      t[1][2] = Number(w2.value);
      return t;
    }

    function enumeratePaths() {
      const emit = currentEmit();
      const trans = currentTrans();
      const out = [];
      const tags = new Array(4);
      function rec(t) {
        for (let k = 0; k < 3; k++) {
          if (t === 0 && START[k] === NEG) continue;
          if (t > 0 && TRANS[tags[t - 1]][k] === NEG) continue;
          tags[t] = k;
          if (t === 3) {
            let s = START[tags[0]];
            for (let i = 0; i < 4; i++) s += emit[i][tags[i]];
            for (let i = 1; i < 4; i++) s += trans[tags[i - 1]][tags[i]];
            out.push({ tags: tags.slice(), score: s });
          } else {
            rec(t + 1);
          }
        }
      }
      rec(0);
      return out;
    }

    function compute() {
      const paths = enumeratePaths();
      const scores = paths.map((p) => p.score);
      const logZ = SL.logSumExp(scores);
      paths.forEach((p) => { p.prob = Math.exp(p.score - logZ); });
      paths.sort((a, b) => b.score - a.score);
      const marginals = [];
      for (let t = 0; t < 4; t++) {
        const m = [0, 0, 0];
        paths.forEach((p) => { m[p.tags[t]] += p.prob; });
        marginals.push(m);
      }
      return { paths, logZ, best: paths[0], marginals };
    }

    function render() {
      const p = SL.palette();
      w1v.textContent = Number(w1.value).toFixed(1);
      w2v.textContent = Number(w2.value).toFixed(1);
      w3v.textContent = Number(w3.value).toFixed(1);
      [w1, w2, w3].forEach((s) => {
        const min = Number(s.min), max = Number(s.max);
        s.style.setProperty('--fill', `${((Number(s.value) - min) / (max - min)) * 100}%`);
      });

      const res = compute();
      const { paths, logZ, best, marginals } = res;
      const emit = currentEmit();
      const trans = currentTrans();

      scoreOut.textContent = best.score.toFixed(2);
      logzOut.textContent = logZ.toFixed(2);
      pbestOut.textContent = SL.pct(best.prob, 1);
      npathsOut.textContent = String(paths.length);

      bestChips.innerHTML = best.tags.map((k, t) =>
        `<span class="tag-chip tag-chip--${TAGS[k][0]}">${WORDS[t]} · ${TAGS[k]}</span>`).join('');

      // 路径列表
      pathsHost.innerHTML = paths.slice(0, 6).map((pth, idx) => `
        <div class="path-row ${idx === 0 ? 'is-best' : ''}">
          <span class="path-rank">#${idx + 1}</span>
          <span class="path-tags">${pth.tags.map((k) => `<span>${TAGS[k] === 'O' ? 'O' : TAGS[k].split('-')[0]}</span>`).join('')}</span>
          <span class="path-score">${SL.pct(pth.prob, 1)}</span>
        </div>`).join('');

      // 画格
      const fit = SL.fitCanvas(canvas);
      const { ctx, w: W, h: H } = fit;
      ctx.fillStyle = p.bg;
      ctx.fillRect(0, 0, W, H);
      const padL = 52, padR = 24, padT = 26, padB = 42;
      const colW = (W - padL - padR) / 4;
      const rowH = (H - padT - padB) / 3;
      const nodeW = Math.min(66, colW - 18);
      const nodeH = Math.min(42, rowH - 16);
      const nx = (t) => padL + colW * (t + 0.5);
      const ny = (i) => padT + rowH * (i + 0.5);

      // 边
      for (let t = 0; t < 3; t++) {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            if (TRANS[i][j] === NEG) continue;
            const onBest = best.tags[t] === i && best.tags[t + 1] === j;
            ctx.strokeStyle = onBest ? SL.rgba(p.red, .9) : p.grid;
            ctx.lineWidth = onBest ? 2.6 : 1;
            ctx.beginPath();
            ctx.moveTo(nx(t) + nodeW / 2, ny(i));
            ctx.lineTo(nx(t + 1) - nodeW / 2, ny(j));
            ctx.stroke();
          }
        }
      }

      // 节点
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let t = 0; t < 4; t++) {
        for (let i = 0; i < 3; i++) {
          const m = marginals[t][i];
          const onBest = best.tags[t] === i;
          const x = nx(t) - nodeW / 2, y = ny(i) - nodeH / 2;
          ctx.save();
          SL.roundRect(ctx, x, y, nodeW, nodeH, 8);
          ctx.fillStyle = SL.rgba(i === 2 ? p.teal : (i === 1 ? p.red : p.muted), 0.06 + 0.7 * Math.min(1, m * 1.6));
          ctx.fill();
          ctx.strokeStyle = onBest ? p.red : SL.rgba(p.line, .9);
          ctx.lineWidth = onBest ? 2.2 : 1;
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = p.ink;
          ctx.font = '10px Consolas, monospace';
          ctx.fillText(`${TAGS[i]}`, nx(t), ny(i) - 6);
          ctx.font = '9px Consolas, monospace';
          ctx.fillStyle = p.muted;
          ctx.fillText(`${(m * 100).toFixed(0)}%`, nx(t), ny(i) + 9);
        }
        ctx.fillStyle = p.muted;
        ctx.font = '11px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(WORDS[t], nx(t), H - 22);
      }
      // 行标签
      ctx.textAlign = 'right';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = p.muted;
        ctx.font = '10px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(TAGS[i], padL - 14, ny(i));
      }

      SL.legend(legendHost, [
        { color: p.red, label: '当前最优路径' },
        { color: p.muted, label: '节点深浅 = 边缘概率' },
        { color: p.grid, label: '合法转移边' }
      ]);

      // 教学提示
      if (!best.tags.includes(2)) {
        bestChips.insertAdjacentHTML('afterbegin', '<span class="tag-chip" style="background:var(--gold-soft);color:var(--gold)">转移权重过低，最优路径回避了 I-LOC</span>');
      }
    }

    [w1, w2, w3].forEach((s) => s.addEventListener('input', render));

    render();
    const offResize = SL.observe(canvas.parentElement, render);
    const offTheme = SL.onTheme(render);

    return () => { offResize(); offTheme(); };
  });
})();
