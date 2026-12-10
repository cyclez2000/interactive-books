/* LAB 05 · 决策树：信息增益、增益率与基尼指数 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('tree', function (stage) {
    stage.innerHTML = `
      <div class="demo-toolbar">
        <span class="demo-toolbar-label">特征选择准则</span>
        <div class="seg" id="dt-criterion">
          <button class="seg-btn is-active" data-value="id3">ID3 · 信息增益</button>
          <button class="seg-btn" data-value="c45">C4.5 · 增益率</button>
          <button class="seg-btn" data-value="cart">CART · 基尼指数</button>
        </div>
        <div class="spacer"></div>
        <div class="control" style="width:180px">
          <div class="control-head" style="margin-bottom:4px">
            <span class="control-label">最大深度</span>
            <span class="control-value" id="dt-depth-val">3</span>
          </div>
          <input type="range" id="dt-depth" min="1" max="4" step="1" value="3">
        </div>
      </div>

      <div class="demo-split">
        <div class="tree-svg-wrap" id="dt-svg"></div>
        <div class="demo-side">
          <div class="readout-grid">
            <div class="readout"><span class="readout-label">根节点不纯度</span><span class="readout-value" id="dt-impurity">—</span></div>
            <div class="readout readout--teal"><span class="readout-label">准确率（训练集）</span><span class="readout-value" id="dt-acc">—</span></div>
          </div>
          <div>
            <div class="chart-label"><span>根节点特征得分</span><span id="dt-crit-label"></span></div>
            <div class="bar-list" id="dt-gains"></div>
          </div>
        </div>
      </div>

      <div class="controls controls--tight">
        <div class="control">
          <span class="field-label">天气</span>
          <select class="select" id="dt-f-天气"><option>晴</option><option>阴</option><option>雨</option></select>
        </div>
        <div class="control">
          <span class="field-label">温度</span>
          <select class="select" id="dt-f-温度"><option>热</option><option>适中</option><option>凉</option></select>
        </div>
        <div class="control">
          <span class="field-label">湿度</span>
          <select class="select" id="dt-f-湿度"><option>高</option><option>正常</option></select>
        </div>
        <div class="control">
          <span class="field-label">风</span>
          <select class="select" id="dt-f-风"><option>弱</option><option>强</option></select>
        </div>
        <div class="control" style="display:flex;align-items:flex-end">
          <div class="status-pill" id="dt-predict">—</div>
        </div>
      </div>
    `;

    const FEATURES = ['天气', '温度', '湿度', '风'];
    const DATA = [
      { 天气: '晴', 温度: '热', 湿度: '高', 风: '弱', y: '否' },
      { 天气: '晴', 温度: '热', 湿度: '高', 风: '强', y: '否' },
      { 天气: '阴', 温度: '热', 湿度: '高', 风: '弱', y: '是' },
      { 天气: '雨', 温度: '适中', 湿度: '高', 风: '弱', y: '是' },
      { 天气: '雨', 温度: '凉', 湿度: '正常', 风: '弱', y: '是' },
      { 天气: '雨', 温度: '凉', 湿度: '正常', 风: '强', y: '否' },
      { 天气: '阴', 温度: '凉', 湿度: '正常', 风: '强', y: '是' },
      { 天气: '晴', 温度: '适中', 湿度: '高', 风: '弱', y: '否' },
      { 天气: '晴', 温度: '凉', 湿度: '正常', 风: '弱', y: '是' },
      { 天气: '雨', 温度: '适中', 湿度: '正常', 风: '弱', y: '是' },
      { 天气: '晴', 温度: '适中', 湿度: '正常', 风: '强', y: '是' },
      { 天气: '阴', 温度: '适中', 湿度: '高', 风: '强', y: '是' },
      { 天气: '阴', 温度: '热', 湿度: '正常', 风: '弱', y: '是' },
      { 天气: '雨', 温度: '适中', 湿度: '高', 风: '强', y: '否' }
    ];

    let criterion = 'id3';
    let sample = { 天气: '晴', 温度: '适中', 湿度: '高', 风: '弱' };
    let pathNodeIds = new Set();
    let pathEdgeIds = new Set();

    const svgHost = SL.qs('#dt-svg', stage);
    const gainsHost = SL.qs('#dt-gains', stage);
    const impurityOut = SL.qs('#dt-impurity', stage);
    const accOut = SL.qs('#dt-acc', stage);
    const critLabel = SL.qs('#dt-crit-label', stage);
    const predictEl = SL.qs('#dt-predict', stage);
    const depthSlider = SL.qs('#dt-depth', stage);
    const depthVal = SL.qs('#dt-depth-val', stage);

    function counts(rows) {
      const c = { 是: 0, 否: 0 };
      rows.forEach((r) => { c[r.y] += 1; });
      return c;
    }
    function entropy(rows) {
      const c = counts(rows);
      const n = rows.length;
      let h = 0;
      for (const k in c) {
        const p = c[k] / n;
        if (p > 0) h -= p * Math.log2(p);
      }
      return h;
    }
    function gini(rows) {
      const c = counts(rows);
      const n = rows.length;
      let g = 1;
      for (const k in c) g -= Math.pow(c[k] / n, 2);
      return g;
    }
    function splitInfo(rows, feature) {
      const groups = groupBy(rows, feature);
      let si = 0;
      for (const key in groups) {
        const p = groups[key].length / rows.length;
        if (p > 0) si -= p * Math.log2(p);
      }
      return si;
    }
    function groupBy(rows, feature) {
      const g = {};
      rows.forEach((r) => {
        const k = r[feature];
        (g[k] = g[k] || []).push(r);
      });
      return g;
    }
    function scoreFor(rows, feature) {
      const groups = groupBy(rows, feature);
      if (criterion === 'cart') {
        let index = 0;
        for (const key in groups) index += (groups[key].length / rows.length) * gini(groups[key]);
        return { value: index, better: 'min', base: gini(rows) };
      }
      const base = entropy(rows);
      let h = 0;
      for (const key in groups) h += (groups[key].length / rows.length) * entropy(groups[key]);
      const gain = base - h;
      if (criterion === 'c45') {
        const si = splitInfo(rows, feature);
        return { value: si > 1e-9 ? gain / si : 0, better: 'max', base, gain, si };
      }
      return { value: gain, better: 'max', base, gain };
    }

    function build(rows, features, depth, maxDepth, idSeed) {
      const c = counts(rows);
      const node = {
        id: 'n' + idSeed.n++,
        rows,
        counts: c,
        depth,
        leaf: false,
        feature: null,
        children: []
      };
      const majority = c.是 >= c.否 ? '是' : '否';
      if (c.是 === 0 || c.否 === 0 || !features.length || depth >= maxDepth) {
        node.leaf = true;
        node.label = c.是 === 0 && c.否 === 0 ? majority : (c.是 >= c.否 ? '是' : '否');
        return node;
      }
      let best = null, bestScore = null;
      for (const f of features) {
        const s = scoreFor(rows, f);
        if (!bestScore || (s.better === 'max' ? s.value > bestScore.value + 1e-12 : s.value < bestScore.value - 1e-12)) {
          best = f; bestScore = s;
        }
      }
      if (!best || bestScore.value <= 1e-9 && bestScore.better === 'max') {
        node.leaf = true;
        node.label = majority;
        return node;
      }
      node.feature = best;
      node.score = bestScore;
      const groups = groupBy(rows, best);
      const rest = features.filter((f) => f !== best);
      node.values = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
      for (const v of node.values) {
        const child = build(groups[v], rest, depth + 1, maxDepth, idSeed);
        child.edgeLabel = v;
        child.parentId = node.id;
        child.edgeId = 'e' + idSeed.e++;
        child.edgeFrom = node.id;
        node.children.push(child);
      }
      return node;
    }

    function layout(node, depth, cursor) {
      node.depth = depth;
      node.y = 34 + depth * 112;
      if (node.leaf) {
        node.x = cursor.x;
        cursor.x += 136;
      } else {
        node.children.forEach((ch) => layout(ch, depth + 1, cursor));
        node.x = (node.children[0].x + node.children[node.children.length - 1].x) / 2;
      }
      return node;
    }

    function flatten(node, out = { nodes: [], edges: [], maxDepth: 0 }) {
      out.nodes.push(node);
      out.maxDepth = Math.max(out.maxDepth, node.depth);
      for (const ch of node.children) {
        out.edges.push({ from: node, to: ch, label: ch.edgeLabel, id: ch.edgeId });
        flatten(ch, out);
      }
      return out;
    }

    function pathFor(root, sampleRow) {
      pathNodeIds = new Set([root.id]);
      pathEdgeIds = new Set();
      let node = root;
      while (!node.leaf) {
        const v = sampleRow[node.feature];
        const next = node.children.find((ch) => ch.edgeLabel === v);
        if (!next) break;
        pathEdgeIds.add(next.edgeId);
        pathNodeIds.add(next.id);
        node = next;
      }
      return node;
    }

    function smoothPath(edge) {
      const x1 = edge.from.x, y1 = edge.from.y + 22;
      const x2 = edge.to.x, y2 = edge.to.y - 22;
      const midY = (y1 + y2) / 2;
      return `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
    }

    const W = 108, H = 46;

    function renderTree(root) {
      const flat = flatten(root);
      const leaves = flat.nodes.filter((n) => n.leaf).length;
      const width = Math.max(620, leaves * 136 + 70);
      const height = (flat.maxDepth + 1) * 112 + 58;
      const p = SL.palette();

      const edgeSvg = flat.edges.map((e) => {
        const active = pathEdgeIds.has(e.id);
        const mx = (e.from.x + e.to.x) / 2;
        const my = (e.from.y + e.to.y) / 2;
        return `
          <path d="${smoothPath(e)}" fill="none"
            stroke="${active ? p.red : p.line}" stroke-width="${active ? 2.4 : 1.4}"
            ${active ? '' : ''}/>
          <g>
            <rect x="${mx - 17}" y="${my - 10}" width="34" height="19" rx="5"
              fill="${active ? SL.rgba(p.red, .14) : p.paper}" stroke="${active ? p.red : p.line}" stroke-width="1"/>
            <text x="${mx}" y="${my + 3.5}" text-anchor="middle" font-size="10"
              fill="${active ? p.red : p.muted}" font-family="system-ui, sans-serif">${e.label}</text>
          </g>`;
      }).join('');

      const nodeSvg = flat.nodes.map((n) => {
        const active = pathNodeIds.has(n.id);
        const isLeaf = n.leaf;
        const total = n.rows.length;
        const pos = n.counts.是, neg = n.counts.否;
        const fill = isLeaf
          ? (n.label === '是' ? SL.rgba(p.teal, .16) : SL.rgba(p.red, .13))
          : p.paper;
        const stroke = active ? p.red : (isLeaf ? (n.label === '是' ? p.teal : p.red) : p.line);
        const title = isLeaf ? `打球 = ${n.label}` : n.feature;
        const sub = isLeaf
          ? `n=${total} · ${pos}是 ${neg}否`
          : `n=${total} · ${criterion === 'cart' ? 'Gini' : 'H'}=${(criterion === 'cart' ? gini(n.rows) : entropy(n.rows)).toFixed(3)}`;
        const barW = 74;
        return `
          <g class="dt-node">
            <rect x="${n.x - W / 2}" y="${n.y - H / 2}" width="${W}" height="${H}" rx="9"
              fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2.2 : 1.3}"/>
            <text x="${n.x}" y="${n.y - 5}" text-anchor="middle" font-size="12.5" font-weight="600"
              fill="${p.ink}" font-family="Georgia, 'Songti SC', serif">${title}</text>
            <text x="${n.x}" y="${n.y + 9}" text-anchor="middle" font-size="9"
              fill="${p.muted}" font-family="system-ui, sans-serif">${sub}</text>
            <g transform="translate(${n.x - barW / 2}, ${n.y + 14})">
              <rect width="${barW}" height="3" rx="1.5" fill="${SL.rgba(p.red, .25)}"/>
              <rect width="${total ? barW * pos / total : 0}" height="3" rx="1.5" fill="${p.teal}"/>
            </g>
          </g>`;
      }).join('');

      svgHost.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="决策树可视化">
          ${edgeSvg}
          ${nodeSvg}
        </svg>`;
    }

    function renderGains(root) {
      const rows = [];
      const base = criterion === 'cart' ? gini(root.rows) : entropy(root.rows);
      for (const f of FEATURES) {
        const s = scoreFor(root.rows, f);
        const value = criterion === 'cart' ? base - s.value : s.value;
        rows.push({ f, value, label: criterion === 'cart' ? '基尼减少' : (criterion === 'c45' ? '增益率' : '信息增益') });
      }
      const max = Math.max(...rows.map((r) => r.value), 1e-6);
      gainsHost.innerHTML = rows.map((r) => I(r, max)).join('');
      critLabel.textContent = rows[0].label;
      impurityOut.textContent = criterion === 'cart' ? gini(root.rows).toFixed(3) : `${entropy(root.rows).toFixed(3)} bit`;
      function I(r, max) {
        const best = r.value === Math.max(...rows.map((x) => x.value));
        return `
          <div class="bar-row">
            <span class="bar-name">${r.f}${best ? ' ★' : ''}</span>
            <div class="bar-track"><div class="bar-fill ${best ? '' : 'bar-fill--teal'}" style="width:${Math.max(2, (r.value / max) * 100)}%"></div></div>
            <span class="bar-value">${r.value.toFixed(3)}</span>
          </div>`;
      }
    }

    function renderPrediction(leaf) {
      const total = leaf.rows.length;
      const label = leaf.label;
      const conf = total ? Math.max(leaf.counts.是, leaf.counts.否) / total : 0;
      predictEl.textContent = `预测：${label}（叶节点 ${Math.max(leaf.counts.是, leaf.counts.否)}/${total}）`;
      predictEl.className = label === '是' ? 'status-pill' : 'status-pill is-stop';
      predictEl.style.visibility = 'visible';
    }

    function render() {
      const maxDepth = Number(depthSlider.value);
      depthVal.textContent = String(maxDepth);
      depthSlider.style.setProperty('--fill', `${((maxDepth - 1) / 3) * 100}%`);
      const root = build(DATA, FEATURES.slice(), 0, maxDepth, { n: 0, e: 0 });
      layout(root, 0, { x: 70 }) ;
      const leaf = pathFor(root, sample);
      renderTree(root);
      renderGains(root);
      renderPrediction(leaf);

      let correct = 0;
      DATA.forEach((row) => {
        let node = root;
        while (!node.leaf) {
          const next = node.children.find((ch) => ch.edgeLabel === row[node.feature]);
          if (!next) break;
          node = next;
        }
        if (node.label === row.y) correct += 1;
      });
      accOut.textContent = SL.pct(correct / DATA.length, 1);
    }

    SL.segment(SL.qs('#dt-criterion', stage), (v) => { criterion = v; render(); });
    depthSlider.addEventListener('input', render);
    ['天气', '温度', '湿度', '风'].forEach((f) => {
      const sel = SL.qs('#dt-f-' + f, stage);
      sel.addEventListener('change', () => { sample[f] = sel.value; render(); });
    });

    render();
    const offTheme = SL.onTheme(render);
    return () => { offTheme(); };
  });
})();
