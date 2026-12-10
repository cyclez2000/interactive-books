/* LAB 12 · 方法罗盘：按数据与任务筛选模型 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.demo('compass', function (stage) {
    const MODELS = [
      { name: '感知机', kinds: ['监督', '判别', '分类', '线性'], model: 'f(x) = sign(w·x + b)', strategy: '误分类点到超平面距离之和最小', algo: '随机梯度下降（原始/对偶）', scene: '线性可分的二分类，在线学习的起点' },
      { name: 'k 近邻', kinds: ['监督', '判别', '分类', '非参数'], model: '由 k 个邻居投票决定', strategy: '最小化（近似）误分类率', algo: '暴力搜索 / kd 树 / 球树', scene: '决策边界复杂、样本量不大的分类或回归' },
      { name: '朴素贝叶斯', kinds: ['监督', '生成', '分类', '概率'], model: '后验 ∝ 先验 × 条件独立似然', strategy: '极大似然 / 贝叶斯估计（MAP）', algo: '概率公式直接计算', scene: '文本分类、垃圾邮件过滤、小样本高维数据' },
      { name: '决策树', kinds: ['监督', '判别', '分类', '非线性'], model: '递归划分特征空间的树', strategy: '正则化的极大似然（熵/基尼）', algo: 'ID3 / C4.5 / CART + 剪枝', scene: '需要可解释规则、混合类型特征的场景' },
      { name: '逻辑斯谛回归', kinds: ['监督', '判别', '分类', '概率', '线性'], model: 'P(y=1|x) = σ(w·x + b)', strategy: '对数似然最大化（交叉熵）', algo: '梯度下降 / 拟牛顿法', scene: '需要输出概率、基线模型、可解释线性决策' },
      { name: '最大熵模型', kinds: ['监督', '判别', '分类', '概率'], model: '指数族分布 p(y|x) ∝ exp(Σ w·f)', strategy: '约束下熵最大 = 条件似然最大', algo: '改进迭代尺度 IIS / 拟牛顿', scene: '特征形式灵活，希望“不额外假设”的判别建模' },
      { name: '支持向量机', kinds: ['监督', '判别', '分类', '非线性'], model: '最大间隔超平面 + 核函数', strategy: '间隔最大化（软间隔 + 合页损失）', algo: 'SMO 序列最小最优化', scene: '中小样本、高维特征、需要稳健边界' },
      { name: '提升方法', kinds: ['监督', '判别', '分类', '集成'], model: '弱分类器的线性组合 sign(Σ α G)', strategy: '指数损失最小化（前向分步算法）', algo: 'AdaBoost / 提升树 / 梯度提升', scene: '把弱学习器组合成强学习器，表格数据常用' },
      { name: 'EM 算法', kinds: ['无监督', '生成', '隐变量', '概率'], model: '含隐变量的概率模型（如 GMM）', strategy: '观测数据对数似然最大化', algo: 'E 步求期望 / M 步最大化，交替迭代', scene: '聚类、混合模型、缺失数据、HMM 参数学习' },
      { name: '隐马尔可夫模型', kinds: ['无监督', '生成', '序列', '概率'], model: '状态链 + 观测发射，λ = (A, B, π)', strategy: '观测序列似然最大化', algo: '前向-后向 / Baum-Welch / Viterbi', scene: '语音识别、词性标注、状态序列解码' },
      { name: '条件随机场', kinds: ['监督', '判别', '序列', '概率'], model: '全局归一化的无向图：p(y|x) ∝ exp(Σ w·f)', strategy: '条件对数似然最大化', algo: '前向-后向 + 拟牛顿 / Viterbi 解码', scene: '命名实体识别、序列标注、上下文特征丰富' }
    ];

    const FILTERS = [
      { key: 'all', label: '全部' },
      { key: '监督', label: '监督' },
      { key: '无监督', label: '无监督' },
      { key: '概率', label: '概率输出' },
      { key: '判别', label: '判别模型' },
      { key: '生成', label: '生成模型' },
      { key: '序列', label: '序列数据' }
    ];

    stage.innerHTML = `
      <div class="filter-bar" id="cp-filters">
        ${FILTERS.map((f, i) => `<button class="filter-btn ${i === 0 ? 'is-active' : ''}" data-key="${f.key}">${f.label}</button>`).join('')}
        <span class="demo-toolbar-label" id="cp-count" style="margin-left:auto"></span>
      </div>
      <div class="table-wrap" style="margin:0">
        <table class="data-table model-table">
          <thead>
            <tr><th>方法</th><th>模型</th><th>策略</th><th>算法</th><th>典型场景</th></tr>
          </thead>
          <tbody>
            ${MODELS.map((m) => `
              <tr data-kinds="${m.kinds.join('|')}">
                <td><strong>${m.name}</strong><span class="model-kind">${m.kinds.join(' · ')}</span></td>
                <td>${m.model}</td>
                <td>${m.strategy}</td>
                <td>${m.algo}</td>
                <td>${m.scene}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;

    const rows = SL.qsa('tbody tr', stage);
    const countEl = SL.qs('#cp-count', stage);
    let active = 'all';

    function apply() {
      let visible = 0;
      rows.forEach((row) => {
        const kinds = row.dataset.kinds.split('|');
        const show = active === 'all' || kinds.includes(active);
        row.classList.toggle('is-hidden', !show);
        if (show) visible += 1;
      });
      countEl.textContent = `显示 ${visible} / ${MODELS.length} 种方法`;
    }

    SL.qsa('.filter-btn', stage).forEach((btn) => {
      btn.addEventListener('click', () => {
        active = btn.dataset.key;
        SL.qsa('.filter-btn', stage).forEach((b) => b.classList.toggle('is-active', b === btn));
        apply();
      });
    });

    apply();
    return () => {};
  });
})();
