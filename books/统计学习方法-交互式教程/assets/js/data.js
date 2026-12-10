/* 统计学习方法 · 交互式教程
 * 全书内容数据：章节正文、交互实验占位、自测题
 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.book = {
    title: '统计学习方法',
    subtitle: '从公式到直觉的十二堂交互课',
    author: '李航',
    edition: '第 2 版',
    parts: [
      { key: '基础篇', range: '01 – 03', desc: '建立监督学习的语言：模型、策略、算法' },
      { key: '方法篇', range: '04 – 08', desc: '分类与回归的主力模型' },
      { key: '进阶篇', range: '09 – 11', desc: '含隐变量与序列结构的概率模型' },
      { key: '总结篇', range: '12', desc: '把方法放回地图里看' }
    ]
  };

  SL.chapters = [
    /* ================= 01 ================= */
    {
      n: 1,
      id: 'intro',
      part: '基础篇',
      title: '统计学习概论',
      en: 'Statistical Learning',
      short: '模型、策略、算法三要素，经验风险与结构风险，过拟合与评估。',
      tags: ['三要素', '风险最小化', '过拟合'],
      minutes: 16,
      labName: '过拟合观察台',
      body: String.raw`
<p>统计学习研究的是：<strong>如何从数据中归纳出规律，并用它做预测</strong>。如果数据带有标签 \(y\)，任务就是监督学习；把“学什么”拆开，就是模型、策略、算法三件事。</p>

<h2><span class="h-num">1.1</span>监督学习的三要素</h2>
<p>训练数据 \(T=\{(x_1,y_1),\dots,(x_N,y_N)\}\) 被看作从联合分布 \(P(X,Y)\) 独立同分布地采样得到。学习的目标不是记住训练集，而是找到假设空间 \(\mathcal{F}\) 中泛化能力最好的模型 \(f\)。</p>

<div class="card-grid card-grid--three">
  <div class="mini-card"><h4>模型</h4><p>假设空间 \(\mathcal{F}\)：是全体线性函数，还是全体决策树？这决定了模型能表达什么。</p></div>
  <div class="mini-card"><h4>策略</h4><p>按什么标准挑模型：经验风险最小、结构风险最小，还是极大似然？</p></div>
  <div class="mini-card"><h4>算法</h4><p>如何求解最优化问题：梯度下降、SMO、EM、动态规划？</p></div>
</div>

<p>给定损失函数 \(L(y,f(x))\)，模型在真实分布上的平均损失称为<strong>期望风险</strong>：</p>
<div class="formula"><div class="formula-body">\[ R_{\exp}(f)=\mathbb{E}_{P}\big[L(Y,f(X))\big]=\int_{\mathcal{X}\times\mathcal{Y}} L(y,f(x))\,P(x,y)\,\mathrm{d}x\,\mathrm{d}y \]</div><span class="formula-label">式 1.1</span></div>

<p>真实分布 \(P\) 不知道，于是用训练集上的平均损失替代：</p>
<div class="formula"><div class="formula-body">\[ R_{\mathrm{emp}}(f)=\frac{1}{N}\sum_{i=1}^{N}L\big(y_i,f(x_i)\big) \]</div><span class="formula-label">式 1.2</span></div>

<aside class="callout callout--key"><span class="callout-label">关键区分</span><p>经验风险最小（ERM）在假设空间足够大时可能选出训练误差为零、但测试误差很差的模型。原因不是算法没算对，而是<strong>用样本均值估计期望本身有误差</strong>，且这个误差随模型复杂度放大。</p></aside>

<h2><span class="h-num">1.2</span>结构风险与正则化</h2>
<p>为复杂度付出代价，就得到结构风险最小化：</p>
<div class="formula"><div class="formula-body">\[ R_{\mathrm{srm}}(f)=\frac{1}{N}\sum_{i=1}^{N}L\big(y_i,f(x_i)\big)+\lambda J(f),\qquad \lambda\ge 0 \]</div><span class="formula-label">式 1.3</span></div>
<p>\(J(f)\) 衡量模型复杂度，\(\lambda\) 是折扣系数。L2 正则、L1 正则、决策树的叶节点数惩罚，都是这个思想的不同实现。</p>

<div class="reveal"><summary>泛化误差上界长什么样？</summary>
<div><p>对于大小为 \(d\) 的有限假设空间，以至少 \(1-\delta\) 的概率，任意 \(f\in\mathcal{F}\) 满足</p>
\[ R(f)\le R_{\mathrm{emp}}(f)+\sqrt{\frac{\log d+\log(1/\delta)}{2N}}. \]
<p>它把泛化误差拆成“经验误差 + 复杂度项”：样本量 \(N\) 越大、假设空间越小，第二项越小。这解释了为什么奥卡姆剃刀不是审美偏好，而是统计上的保守选择。</p></div></div>

<div class="lab" data-demo="overview" data-kicker="LAB 01" data-title="过拟合观察台：多项式阶数与泛化误差" data-prompt="拖动阶数 d：训练误差单调下降，但测试误差先降后升。再把 λ 调大，看高次模型的尖峰如何被压平。"></div>

<h2><span class="h-num">1.3</span>如何评估一个模型</h2>
<p>把数据分为训练集与测试集；数据紧张时用 \(k\) 折交叉验证重复“划分—训练—验证”。比较模型时，泛化误差的估计比训练误差可靠得多。</p>
<div class="card-grid">
  <div class="mini-card"><h4>训练误差</h4><p>乐观，反映拟合能力上限，不能用于选模型。</p></div>
  <div class="mini-card"><h4>测试误差</h4><p>对未知数据预测能力的估计，是选模型的依据。</p></div>
</div>

<h2><span class="h-num">1.4</span>生成模型与判别模型</h2>
<p>监督学习可以按“学谁的分布”分成两派：</p>
<div class="table-wrap"><table class="data-table">
<thead><tr><th></th><th>生成模型</th><th>判别模型</th></tr></thead>
<tbody>
<tr><td><strong>学什么</strong></td><td>联合分布 \(P(X,Y)\)，再用贝叶斯公式求 \(P(Y|X)\)</td><td>直接学决策函数 \(f(X)\) 或条件分布 \(P(Y|X)\)</td></tr>
<tr><td><strong>代表</strong></td><td>朴素贝叶斯、隐马尔可夫模型、高斯混合</td><td>感知机、k 近邻、决策树、逻辑斯谛回归、SVM、提升方法、条件随机场</td></tr>
<tr><td><strong>特点</strong></td><td>能生成样本，收敛更快，但需要更强的分布假设</td><td>通常更准、更直接，但依赖函数形式与优化</td></tr>
</tbody></table></div>

<h2><span class="h-num">1.5</span>全书地图</h2>
<p>监督学习按输出空间可分为四类，本书的模型大多落在前三类：</p>
<ol class="step-list">
<li><strong>分类问题</strong><span>输出离散类别：感知机、k 近邻、朴素贝叶斯、决策树、逻辑斯谛回归、SVM、提升方法。</span></li>
<li><strong>标注问题</strong><span>输入输出都是序列：隐马尔可夫模型、条件随机场。</span></li>
<li><strong>回归问题</strong><span>输出连续值：回归树、提升树、逻辑斯谛回归的连续推广。</span></li>
<li><strong>无监督问题</strong><span>没有标签，如聚类：EM 算法与高斯混合模型。</span></li>
</ol>

<div class="takeaway"><p>统计学习 = <strong>在假设空间里</strong>，<strong>按风险准则</strong>，<strong>用算法</strong>找泛化最好的模型。</p></div>
`,
      quiz: [
        {
          q: '训练误差降到 0 但测试误差很高，最可能的原因是？',
          options: ['学习率太大导致不收敛', '模型复杂度超出数据所能支撑的规模，发生了过拟合', '测试集分布与训练集完全相同'],
          answer: 1,
          explain: '经验风险最小化只看训练集。模型越复杂，用样本均值近似期望的误差越大，于是过拟合。'
        },
        {
          q: '结构风险最小化相比经验风险最小化，多做了什么？',
          options: [String.raw`对模型复杂度施加惩罚，如 \(J(f)\)`, '不使用训练数据', '把损失函数换成 0-1 损失'],
          answer: 0,
          explain: '结构风险 = 经验风险 + λ·复杂度惩罚，用正则化在拟合与泛化之间做权衡。'
        }
      ]
    },

    /* ================= 02 ================= */
    {
      n: 2,
      id: 'perceptron',
      part: '基础篇',
      title: '感知机',
      en: 'Perceptron',
      short: '最简单的线性分类模型：误分类驱动的随机梯度下降，对偶形式与收敛性。',
      tags: ['线性分类', '误分类驱动', '对偶形式'],
      minutes: 15,
      labName: '感知机学习算法',
      body: String.raw`
<p>感知机（perceptron）是 1957 年由 Rosenblatt 提出的线性分类模型，也是神经网络的起点。它只做一件朴素的事：<strong>找到一张把两类点分开的超平面</strong>。</p>

<h2><span class="h-num">2.1</span>模型</h2>
<p>输入 \(x\in\mathbb{R}^n\)，输出 \(y\in\{-1,+1\}\)，模型为</p>
<div class="formula"><div class="formula-body">\[ f(x)=\mathrm{sign}(w\cdot x+b) \]</div><span class="formula-label">式 2.1</span></div>
<p>超平面 \(w\cdot x+b=0\) 把空间分成两半，法向量 \(w\) 指向 \(y=+1\) 一侧，\(b\) 是偏置。</p>

<h2><span class="h-num">2.2</span>策略：把“分错的距离”降到 0</h2>
<p>对误分类点 \((x_i,y_i)\)，有 \(y_i(w\cdot x_i+b)\le 0\)。它到超平面的距离是 \(-y_i(w\cdot x_i+b)/\|w\|\)。忽略分母，只对误分类点求和，就得到损失函数：</p>
<div class="formula"><div class="formula-body">\[ L(w,b)=-\sum_{x_i\in M}y_i\,(w\cdot x_i+b) \]</div><span class="formula-label">式 2.2</span></div>
<p>其中 \(M\) 是误分类点集合。这个损失非负、在正确分类处为 0，且对 \(w,b\) 连续可导：</p>
<div class="formula"><div class="formula-body">\[ \nabla_w L=-\sum_{x_i\in M}y_i x_i,\qquad \nabla_b L=-\sum_{x_i\in M}y_i \]</div><span class="formula-label">式 2.3</span></div>

<h2><span class="h-num">2.3</span>算法：随机梯度下降</h2>
<p>每次只挑一个误分类点做梯度下降，就得到感知机算法：</p>
<ol class="step-list">
<li><strong>检查</strong><span>若存在 \(y_i(w\cdot x_i+b)\le 0\)，说明它被分错了。</span></li>
<li><strong>更新</strong><span>\(w\leftarrow w+\eta y_i x_i,\quad b\leftarrow b+\eta y_i\)，其中 \(\eta\) 是学习率。</span></li>
<li><strong>重复</strong><span>直到没有误分类点。</span></li>
</ol>

<aside class="callout callout--key"><span class="callout-label">收敛定理（Novikoff）</span><p>若训练集线性可分，存在 \(\gamma>0\) 与 \(\|w_{\mathrm{opt}}\|=1\) 使 \(y_i(w_{\mathrm{opt}}\cdot x_i+b_{\mathrm{opt}})\ge\gamma\)，且 \(\|x_i\|\le R\)，则误分类次数 \(k\) 满足 \(k\le (R/\gamma)^2\)。算法必定在有限步内停下——但停下时得到的解<strong>不唯一</strong>，取决于初始值与更新顺序。</p></aside>

<div class="callout callout--warn"><span class="callout-label">注意</span><p>数据不可分时，感知机算法会一直震荡，不会收敛。这正是后来“最大间隔”与软间隔 SVM 要解决的问题。</p></div>

<h2><span class="h-num">2.4</span>对偶形式：用样本的内积看问题</h2>
<p>设初始 \(w=0,b=0\)，每次更新都在累加样本。若第 \(i\) 个样本共被更新 \(n_i\) 次，取 \(\alpha_i=\eta n_i\)，则</p>
<div class="formula"><div class="formula-body">\[ w=\sum_{i=1}^{N}\alpha_i y_i x_i,\qquad b=\sum_{i=1}^{N}\alpha_i y_i \]</div><span class="formula-label">式 2.4</span></div>
<p>判断误分类只需计算 \(y_j\big(\sum_i \alpha_i y_i (x_i\cdot x_j)+b\big)\)，把训练样本两两内积预先算成 <strong>Gram 矩阵</strong> \(G=[x_i\cdot x_j]\)，就能在特征空间中用核函数替换内积——这正是支持向量机的伏笔。</p>

<div class="lab" data-demo="perceptron" data-kicker="LAB 02" data-title="感知机学习算法：单步更新与对偶形式" data-prompt="点「单步更新」看被选中的误分类点如何把超平面推过去；切换「对偶形式」，样本旁会出现 α 计数。"></div>

<div class="takeaway"><p>感知机 = <strong>线性模型</strong> + <strong>误分类距离损失</strong> + <strong>随机梯度下降</strong>。简单、可收敛，但解不唯一。</p></div>
`,
      quiz: [
        {
          q: String.raw`感知机更新规则 \(w\leftarrow w+\eta y_i x_i\) 中，选中的点 \(x_i\) 满足什么条件？`,
          options: [String.raw`被当前超平面误分类：\(y_i(w\cdot x_i+b)\le 0\)`, '离超平面最远', '是正类样本'],
          answer: 0,
          explain: '感知机只对误分类点做梯度下降；正确分类的点损失为 0，不会产生梯度。'
        },
        {
          q: '关于感知机的收敛性，正确的是？',
          options: ['只要学习率取 1，任何数据都能收敛', '数据线性可分时有限步收敛，且解唯一', '数据线性可分时有限步收敛，但解不唯一，取决于初值与更新顺序'],
          answer: 2,
          explain: 'Novikoff 定理保证线性可分时有限步收敛；但解依赖于初值与更新顺序，并不唯一，这也是最大间隔 SVM 的出发点。'
        }
      ]
    },

    /* ================= 03 ================= */
    {
      n: 3,
      id: 'knn',
      part: '基础篇',
      title: 'k 近邻法',
      en: 'k-Nearest Neighbors',
      short: '不训练模型，只按邻居投票：距离度量、k 的选择与 kd 树加速。',
      tags: ['非参数方法', '距离度量', 'kd 树'],
      minutes: 14,
      labName: 'k 与决策区域',
      body: String.raw`
<p>k 近邻法（k-NN）几乎不“学习”：把训练集存下来，新样本来了就找最近的 \(k\) 个邻居投票。<strong>模型即数据本身</strong>，这被称为懒惰学习（lazy learning）。</p>

<h2><span class="h-num">3.1</span>模型与决策规则</h2>
<p>给定距离度量 \(L_p\) 与邻居数 \(k\)，分类决策为多数表决：</p>
<div class="formula"><div class="formula-body">\[ L_p(x_i,x_j)=\Big(\sum_{l=1}^{n}|x_i^{(l)}-x_j^{(l)}|^p\Big)^{1/p} \]</div><span class="formula-label">式 3.1</span></div>
<p>\(p=2\) 是欧氏距离，\(p=1\) 是曼哈顿距离，\(p=\infty\) 是各维差的最大值。\(k=1\) 时退化为最近邻法。</p>

<div class="card-grid">
  <div class="mini-card"><h4>k 太小</h4><p>对噪声敏感，决策区域破碎，方差大。</p></div>
  <div class="mini-card"><h4>k 太大</h4><p>邻域包含太远的点，边界过于平滑，偏差大。</p></div>
</div>

<p>还可以按距离加权：距离越近的邻居票越重，常取权重 \(w_i=1/(d_i+\epsilon)\)。</p>

<h2><span class="h-num">3.2</span>误差上界：为什么近邻法不会太差</h2>
<aside class="callout callout--teal"><span class="callout-label">Cover–Hart</span><p>设贝叶斯最优错误率为 \(R^*\)，最近邻法的渐近错误率 \(R_1\) 满足 \(R^*\le R_1\le 2R^*\big(1-R^*\big)\le 2R^*\)。也就是说，<strong>只靠“最近的邻居”投票，错误率至多是理论最优的两倍</strong>。这是非参数方法最漂亮的理论保证之一。</p></aside>

<h2><span class="h-num">3.3</span>kd 树：把“找邻居”变快</h2>
<p>暴力搜索要遍历全部 \(N\) 个样本。kd 树把 \(k\) 维空间递归地切成矩形区域：</p>
<ol class="step-list">
<li><strong>构造</strong><span>轮流选择坐标轴，取该维中位数作为切分点，递归生成左右子树。</span></li>
<li><strong>搜索</strong><span>从根出发走到包含目标点的叶节点，把它当作当前最近邻。</span></li>
<li><strong>回溯</strong><span>向上回溯；若目标点到切分平面的距离小于当前最近距离，才需要搜索另一侧子树。平均复杂度接近 \(O(\log N)\)。</span></li>
</ol>
<p>维度很高时 kd 树的剪枝几乎失效，此时更适合用球树或近似最近邻方法。</p>

<div class="lab" data-demo="knn" data-kicker="LAB 03" data-title="决策区域实验：k、距离度量与投票权重" data-prompt="点击画布可添加样本，悬停查看最近邻连线。把 k 从 1 拉到 15，观察边界的破碎与平滑。"></div>

<div class="takeaway"><p>k 近邻 = <strong>距离度量 + 多数表决</strong>。没有训练阶段，但预测代价高；kd 树用空间划分把它降下来。</p></div>
`,
      quiz: [
        {
          q: '把 k 从 1 增加到 15，决策边界通常会怎样变化？',
          options: ['更破碎，能拟合更多噪声', '更平滑，方差减小但偏差可能增大', '完全不变'],
          answer: 1,
          explain: 'k 越大，邻域越大，投票结果越平滑，对噪声更稳健，但可能把异类样本也纳入决策。'
        },
        {
          q: 'kd 树在什么情况下加速效果最差？',
          options: ['样本量很大且维度很高', '样本只有一维', '数据线性可分'],
          answer: 0,
          explain: '高维空间中“距离”区分度下降，回溯剪枝形同虚设，这是维度灾难的典型表现。'
        }
      ]
    },

    /* ================= 04 ================= */
    {
      n: 4,
      id: 'naivebayes',
      part: '方法篇',
      title: '朴素贝叶斯法',
      en: 'Naive Bayes',
      short: '用条件独立假设把联合分布拆开：生成模型、极大似然与拉普拉斯平滑。',
      tags: ['生成模型', '贝叶斯公式', '平滑'],
      minutes: 15,
      labName: '垃圾邮件分类器',
      body: String.raw`
<p>朴素贝叶斯是一类<strong>生成模型</strong>：先学 \(P(X,Y)\)，再用贝叶斯公式算 \(P(Y|X)\)。它的“朴素”之处在于一个很强的假设——<strong>特征在给定类别下条件独立</strong>。</p>

<h2><span class="h-num">4.1</span>学习与分类</h2>
<p>由条件独立假设，后验概率可以拆成乘积：</p>
<div class="formula"><div class="formula-body">\[ P(Y=c_k\mid X=x)=\frac{P(Y=c_k)\prod_{j=1}^{n}P(X^{(j)}=x^{(j)}\mid Y=c_k)}{\sum_{l}P(Y=c_l)\prod_{j=1}^{n}P(X^{(j)}=x^{(j)}\mid Y=c_l)} \]</div><span class="formula-label">式 4.1</span></div>
<p>分母对所有类别相同，于是分类规则只取分子最大者。取对数后，连乘变成连加，避免数值下溢：</p>
<div class="formula"><div class="formula-body">\[ y=\arg\max_{c_k}\Big[\log P(Y=c_k)+\sum_{j=1}^{n}\log P(X^{(j)}=x^{(j)}\mid Y=c_k)\Big] \]</div><span class="formula-label">式 4.2</span></div>
<p>可以证明：<strong>后验概率最大化等价于 0-1 损失下的期望风险最小化</strong>。</p>

<h2><span class="h-num">4.2</span>参数估计：从极大似然到贝叶斯估计</h2>
<p>极大似然直接用频率估计：</p>
<div class="formula"><div class="formula-body">\[ P(X^{(j)}=a_{jl}\mid Y=c_k)=\frac{\sum_{i=1}^{N}I(x_i^{(j)}=a_{jl},\,y_i=c_k)}{\sum_{i=1}^{N}I(y_i=c_k)} \]</div><span class="formula-label">式 4.3</span></div>
<p>问题在于：若某个特征值从未在某个类别中出现，分子为 0，整个乘积被判成 0——<strong>零概率陷阱</strong>。贝叶斯估计在每个计数上加 \(\lambda>0\)（常取 1，即拉普拉斯平滑）：</p>
<div class="formula"><div class="formula-body">\[ P_\lambda(X^{(j)}=a_{jl}\mid Y=c_k)=\frac{\sum_i I(\cdot)+\lambda}{\sum_i I(y_i=c_k)+S_j\lambda} \]</div><span class="formula-label">式 4.4</span></div>
<p>从贝叶斯视角看，这相当于给参数加了 Dirichlet 先验。\(\lambda\to 0\) 退化为极大似然，\(\lambda\) 越大分布越接近均匀。</p>

<aside class="callout callout--teal"><span class="callout-label">与逻辑斯谛回归的关系</span><p>朴素贝叶斯假设的模型族是逻辑斯谛回归的子集：条件独立会给线性判别函数“戴上参数约束”。所以 NB 参数少、收敛快，但假设不成立时误差更大；LR 更灵活，需要更多数据。</p></aside>

<div class="lab" data-demo="naivebayes" data-kicker="LAB 04" data-title="垃圾邮件分类器：对数似然比与平滑" data-prompt="选几个词，看每个词提供多少“垃圾邮件证据”；把 α 拖到 0，会触发零概率陷阱——后验被直接判成 0 或 1。"></div>

<div class="takeaway"><p>朴素贝叶斯 = <strong>贝叶斯公式 + 条件独立假设 + 平滑</strong>。计算极快，是文本分类的可靠基线。</p></div>
`,
      quiz: [
        {
          q: '“朴素”假设具体指什么？',
          options: ['所有类别的先验相等', '特征在给定类别下相互独立', '损失函数是 0-1 损失'],
          answer: 1,
          explain: String.raw`条件独立假设让联合似然 \(P(x|y)\) 拆成每个特征概率的乘积，也正是它带来偏差的来源。`
        },
        {
          q: '拉普拉斯平滑（λ = 1）主要解决什么问题？',
          options: ['训练样本中未出现的特征值使某类条件概率为 0', '先验概率估计不准', '特征之间相关性太强'],
          answer: 0,
          explain: '加平滑让所有特征值都有非零概率，避免一次“没见过”就否定整个类别。'
        }
      ]
    },

    /* ================= 05 ================= */
    {
      n: 5,
      id: 'tree',
      part: '方法篇',
      title: '决策树',
      en: 'Decision Tree',
      short: '递归划分特征空间：信息增益、增益率、基尼指数与剪枝。',
      tags: ['ID3 / C4.5 / CART', '熵与基尼', '剪枝'],
      minutes: 16,
      labName: '打球决策树',
      body: String.raw`
<p>决策树用一系列 if–then 规则把特征空间切成矩形区域。它的可解释性是天然优势：一次预测就是一条从根到叶的路径。</p>

<h2><span class="h-num">5.1</span>特征选择：哪个特征最值得先问？</h2>
<p>随机变量的不确定性用熵衡量：</p>
<div class="formula"><div class="formula-body">\[ H(D)=-\sum_{k=1}^{K}\frac{|C_k|}{|D|}\log_2\frac{|C_k|}{|D|} \]</div><span class="formula-label">式 5.1</span></div>
<p>用特征 \(A\) 划分后，各子集熵的加权平均就是条件熵：</p>
<div class="formula"><div class="formula-body">\[ H(D\mid A)=\sum_{i=1}^{n}\frac{|D_i|}{|D|}H(D_i) \]</div><span class="formula-label">式 5.2</span></div>
<p>两者之差称为<strong>信息增益</strong>：</p>
<div class="formula"><div class="formula-body">\[ g(D,A)=H(D)-H(D\mid A) \]</div><span class="formula-label">式 5.3</span></div>

<div class="card-grid card-grid--three">
  <div class="mini-card"><h4>ID3</h4><p>用信息增益选特征。偏向取值多的特征。</p></div>
  <div class="mini-card"><h4>C4.5</h4><p>用增益率 \(g_R=g(D,A)/H_A(D)\) 校正，其中 \(H_A(D)=-\sum_i \frac{|D_i|}{|D|}\log_2\frac{|D_i|}{|D|}\)。</p></div>
  <div class="mini-card"><h4>CART</h4><p>用基尼指数 \( \mathrm{Gini}(p)=1-\sum_k p_k^2 \) 衡量不纯度，每次二分。</p></div>
</div>

<h2><span class="h-num">5.2</span>剪枝：给树“减肥”</h2>
<p>树越深越容易过拟合。剪枝通过极小化整棵树的损失函数来控制复杂度：</p>
<div class="formula"><div class="formula-body">\[ C_\alpha(T)=\sum_{t=1}^{|T|}N_t H_t(T)+\alpha|T| \]</div><span class="formula-label">式 5.4</span></div>
<p>其中 \(N_t\) 是叶节点 \(t\) 的样本数，\(H_t(T)\) 是该叶的熵，\(|T|\) 是叶节点数。第一项鼓励拟合，第二项惩罚复杂度。</p>
<ul>
  <li><strong>预剪枝</strong>：边建树边判断是否值得分裂，快但可能欠拟合。</li>
  <li><strong>后剪枝</strong>：先长成完整树，再自底向上把子树替换成叶节点，效果通常更好。</li>
</ul>

<aside class="callout"><span class="callout-label">回归树</span><p>输出连续值时，用平方误差代替熵：叶节点取样本均值，分裂时选择使两个子集合方差和最小的切分点。</p></aside>

<div class="lab" data-demo="tree" data-kicker="LAB 05" data-title="打球决策树：不同准则会选出什么分裂" data-prompt="切换 ID3 / C4.5 / CART，看根节点选择的特征与得分；再改变底部天气等取值，红色路径会走到预测的叶节点。"></div>

<div class="takeaway"><p>决策树 = <strong>递归划分</strong> + <strong>不纯度准则</strong> + <strong>剪枝</strong>。可解释、能处理混合特征，但单棵树方差大。</p></div>
`,
      quiz: [
        {
          q: '信息增益偏向取值较多的特征，C4.5 用什么来校正？',
          options: ['基尼指数', String.raw`增益率：增益除以该特征自身的熵 \(H_A(D)\)`, '误分类率'],
          answer: 1,
          explain: String.raw`除以分裂信息 \(H_A(D)\) 相当于对“切得太碎”的行为征税，这就是增益率。`
        },
        {
          q: '后剪枝相比预剪枝通常有什么特点？',
          options: ['训练更快，但容易过拟合', '先建完整树再自底向上裁剪，欠拟合风险更小', '只能用于回归树'],
          answer: 1,
          explain: '后剪枝在完整树上评估每个子树的价值，通常保留更多有效分支，泛化更好但计算量更大。'
        }
      ]
    },

    /* ================= 06 ================= */
    {
      n: 6,
      id: 'logistic',
      part: '方法篇',
      title: '逻辑斯谛回归与最大熵模型',
      en: 'Logistic Regression & Maximum Entropy',
      short: '对数几率线性模型与最大熵原理：两者都是对数线性模型，用极大似然求解。',
      tags: ['对数几率', '最大熵', '对数线性'],
      minutes: 17,
      labName: '概率边界与最大熵骰子',
      body: String.raw`
<p>逻辑斯谛回归（logistic regression）是最常用的分类基线；最大熵模型（maximum entropy model）为它提供了一般化的框架。两者共享同一个核心：<strong>对数线性 + 极大似然</strong>。</p>

<h2><span class="h-num">6.1</span>逻辑斯谛回归：从几率到 sigmoid</h2>
<p>二分类下，模型为</p>
<div class="formula"><div class="formula-body">\[ P(Y=1\mid x)=\frac{\exp(w\cdot x+b)}{1+\exp(w\cdot x+b)}=\sigma(w\cdot x+b) \]</div><span class="formula-label">式 6.1</span></div>
<p>把事件发生与不发生的概率之比称为几率，取对数就得到 logit：</p>
<div class="formula"><div class="formula-body">\[ \log\frac{P(Y=1\mid x)}{P(Y=0\mid x)}=w\cdot x+b \]</div><span class="formula-label">式 6.2</span></div>
<p>也就是说：<strong>特征对对数几率是线性的</strong>。参数用极大似然估计，等价于最小化交叉熵：</p>
<div class="formula"><div class="formula-body">\[ \min_w\ -\sum_{i=1}^{N}\Big[y_i\log \sigma(w\cdot x_i+b)+(1-y_i)\log\big(1-\sigma(w\cdot x_i+b)\big)\Big]+\lambda\|w\|^2 \]</div><span class="formula-label">式 6.3</span></div>
<p>损失是凸的，梯度下降或拟牛顿法都能稳定求解。梯度形式也很干净：\(\nabla_w=\sum_i(\sigma(w\cdot x_i)-y_i)x_i\)。</p>

<h2><span class="h-num">6.2</span>最大熵原理：不知道就别假设</h2>
<p>在满足全部已知约束的分布中，选择<strong>熵最大</strong>的那个——因为它在信息论意义上最“不偏不倚”。写成优化问题：</p>
<div class="formula"><div class="formula-body">\[ \max_{P\in\mathcal{C}} H(P)=-\sum_{x,y}\tilde{P}(x)P(y\mid x)\log P(y\mid x) \]</div><span class="formula-label">式 6.4</span></div>
<p>约束包括经验期望匹配 \(E_P(f_i)=E_{\tilde{P}}(f_i)\) 与概率归一化。</p>

<h2><span class="h-num">6.3</span>最大熵模型的解：指数族</h2>
<p>用拉格朗日乘子法求解，得到的分布必然是</p>
<div class="formula"><div class="formula-body">\[ P_w(y\mid x)=\frac{1}{Z_w(x)}\exp\Big(\sum_{i=1}^{n}w_i f_i(x,y)\Big),\qquad Z_w(x)=\sum_y \exp\Big(\sum_{i=1}^{n}w_i f_i(x,y)\Big) \]</div><span class="formula-label">式 6.5</span></div>
<p>把特征取成 \(f_j(x,y)=x_j\cdot I(y=1)\)，就退化为二分类逻辑斯谛回归。所以 LR 是最大熵模型的特例。</p>

<aside class="callout callout--key"><span class="callout-label">对偶关系</span><p>最大熵模型的学习等价于条件对数似然最大化：</p>\[ \max_w\ \sum_{x,y}\tilde{P}(x,y)\log P_w(y\mid x)-\frac{1}{2}\|w\|^2. \]
<p>约束下熵最大与无约束下似然最大是同一件事的两面。</p></aside>

<div class="lab" data-demo="logistic" data-kicker="LAB 06" data-title="概率边界与最大熵骰子" data-prompt="第一个页签训练逻辑斯谛回归，观察背景概率与损失曲线；第二个页签拖动骰子期望约束，看最大熵分布如何从均匀变为指数族。"></div>

<div class="takeaway"><p>逻辑斯谛回归 = <strong>sigmoid 线性模型 + 交叉熵</strong>；最大熵模型 = <strong>约束下的指数族 + 极大似然</strong>。</p></div>
`,
      quiz: [
        {
          q: String.raw`逻辑斯谛回归中，\(w\cdot x+b\) 等于什么？`,
          options: ['事件发生的概率', '事件发生与不发生的对数几率', '样本到超平面的欧氏距离'],
          answer: 1,
          explain: String.raw`logit 即 \(\log\frac{P(Y=1|x)}{P(Y=0|x)}\)，模型假设它是特征的线性函数——这也解释了 sigmoid 的来源。`
        },
        {
          q: '最大熵模型的解为什么具有指数族形式？',
          options: ['因为指数函数便于计算', '因为熵最大化问题的拉格朗日对偶解就是指数族', '因为特征必须是二值的'],
          answer: 1,
          explain: String.raw`在“经验期望匹配 + 归一化”的约束下最大化熵，驻点必然是指数族分布 \(P(y|x)\propto e^{\sum w f(x,y)}\)。`
        }
      ]
    },

    /* ================= 07 ================= */
    {
      n: 7,
      id: 'svm',
      part: '方法篇',
      title: '支持向量机',
      en: 'Support Vector Machine',
      short: '最大间隔分类器：对偶问题、支持向量、软间隔与核技巧。',
      tags: ['最大间隔', '对偶', '核方法'],
      minutes: 20,
      labName: 'SVM 训练场',
      body: String.raw`
<p>如果存在许多张能把数据分开的超平面，该选哪一张？支持向量机（SVM）的答案是：<strong>选离两类样本都最远的那一张</strong>。这带来更好的泛化能力，也让解唯一。</p>

<h2><span class="h-num">7.1</span>间隔与硬间隔最大化</h2>
<p>点 \((x_i,y_i)\) 到超平面 \((w,b)\) 的几何间隔是 \(\gamma_i=\frac{y_i(w\cdot x_i+b)}{\|w\|}\)。最大间隔问题可以写成：</p>
<div class="formula"><div class="formula-body">\[ \max_{w,b}\ \gamma \quad \text{s.t.}\quad y_i\frac{w\cdot x_i+b}{\|w\|}\ge\gamma,\ i=1,\dots,N \]</div><span class="formula-label">式 7.1</span></div>
<p>令函数间隔为 1（缩放不影响超平面），问题等价于一个凸二次规划：</p>
<div class="formula"><div class="formula-body">\[ \min_{w,b}\ \frac{1}{2}\|w\|^2 \quad \text{s.t.}\quad y_i(w\cdot x_i+b)\ge 1,\ i=1,\dots,N \]</div><span class="formula-label">式 7.2</span></div>
<p>使约束取等号的样本，就是<strong>支持向量</strong>——它们决定间隔，其余样本挪动一点不影响解。</p>

<h2><span class="h-num">7.2</span>对偶问题与 KKT 条件</h2>
<p>用拉格朗日对偶求解，得到只涉及样本内积的形式：</p>
<div class="formula"><div class="formula-body">\[ \min_{\alpha}\ \frac{1}{2}\sum_{i=1}^{N}\sum_{j=1}^{N}\alpha_i\alpha_j y_i y_j (x_i\cdot x_j)-\sum_{i=1}^{N}\alpha_i \quad \text{s.t.}\quad \sum_i\alpha_i y_i=0,\ \alpha_i\ge 0 \]</div><span class="formula-label">式 7.3</span></div>
<p>KKT 条件给出直观结论：\(\alpha_i\big(y_i(w\cdot x_i+b)-1\big)=0\)。因此<strong>只有支持向量的 \(\alpha_i>0\)</strong>，决策函数只需存储支持向量：</p>
<div class="formula"><div class="formula-body">\[ f(x)=\mathrm{sign}\Big(\sum_{i\in SV}\alpha_i y_i (x_i\cdot x)+b\Big) \]</div><span class="formula-label">式 7.4</span></div>

<h2><span class="h-num">7.3</span>核技巧：把内积换成核函数</h2>
<p>对偶形式中样本只以内积出现。若用映射 \(\phi(x)\) 把数据送到高维空间，只需知道核函数 \(K(x,z)=\phi(x)\cdot\phi(z)\)：</p>
<div class="formula"><div class="formula-body">\[ K(x,z)=\exp\big(-\gamma\|x-z\|^2\big)\quad(\text{高斯核}),\qquad K(x,z)=(\gamma\, x\cdot z+r)^d\quad(\text{多项式核}) \]</div><span class="formula-label">式 7.5</span></div>
<p>Mercer 定理告诉我们：只要核矩阵半正定，就存在某个特征空间与映射，使 \(K\) 是其中的内积。核方法让线性模型拥有了非线性表达能力。</p>

<h2><span class="h-num">7.4</span>软间隔：允许犯一点错</h2>
<p>数据不可分时，引入松弛变量 \(\xi_i\ge 0\) 和惩罚参数 \(C\)：</p>
<div class="formula"><div class="formula-body">\[ \min_{w,b,\xi}\ \frac{1}{2}\|w\|^2+C\sum_i\xi_i \quad \text{s.t.}\quad y_i(w\cdot x_i+b)\ge 1-\xi_i,\ \xi_i\ge 0 \]</div><span class="formula-label">式 7.6</span></div>
<p>对偶问题只需把约束改成 \(0\le\alpha_i\le C\)。这相当于合页损失 \(\max(0,1-y f(x))\) 加 L2 正则。<strong>C 越大越接近硬间隔，越小则容忍更多间隔内样本。</strong></p>

<aside class="callout"><span class="callout-label">SMO 算法</span><p>支持向量机对偶问题的求解常用序列最小最优化（SMO）：每次只挑两个变量 \(\alpha_i,\alpha_j\)，固定其余变量，解析地求这两个变量的最优值并更新。子问题有闭式解，整体迭代直到 KKT 条件满足。</p></aside>

<div class="lab" data-demo="svm" data-kicker="LAB 07" data-title="SVM 训练场：线性核、RBF 核与软间隔" data-prompt="换成「月亮」或「圆环」数据，先看线性核的无力；切到 RBF 核，再调 γ 与 C，观察间隔边界与支持向量数量的变化。"></div>

<div class="takeaway"><p>SVM = <strong>最大间隔</strong> + <strong>对偶与 KKT</strong> + <strong>核技巧</strong>。解的稀疏性来自 KKT：只有支持向量留在模型里。</p></div>
`,
      quiz: [
        {
          q: String.raw`对偶问题中 \(\alpha_i>0\) 的样本具有什么性质？`,
          options: ['都是离群点', '是支持向量，落在间隔边界或间隔内部', '一定被分错'],
          answer: 1,
          explain: String.raw`KKT 互补条件要求 \(\alpha_i>0\) 时 \(y_i(w\cdot x_i+b)=1\)；软间隔下也可能落在间隔内（\(\alpha_i=C\)）。`
        },
        {
          q: 'RBF 核 SVM 中 γ 变大，决策边界通常会怎样？',
          options: ['更弯曲、更贴合局部样本', '更接近线性', '完全不变'],
          answer: 0,
          explain: 'γ 控制高斯核的作用半径，γ 越大每个支持向量影响范围越小，边界更容易围绕样本弯曲，过拟合风险上升。'
        }
      ]
    },

    /* ================= 08 ================= */
    {
      n: 8,
      id: 'adaboost',
      part: '方法篇',
      title: '提升方法',
      en: 'Boosting',
      short: '把弱分类器组合成强分类器：AdaBoost、前向分步算法与指数损失。',
      tags: ['集成学习', 'AdaBoost', '前向分步'],
      minutes: 16,
      labName: 'AdaBoost 训练场',
      body: String.raw`
<p>弱学习器只要求比随机猜测略好（错误率小于 1/2）。提升方法的核心问题是：<strong>怎样把一串弱分类器组合成强分类器？</strong>AdaBoost 给出的答案是：改变样本权重，让后续分类器专注前面的错误。</p>

<h2><span class="h-num">8.1</span>AdaBoost 算法</h2>
<ol class="step-list">
<li><strong>初始化</strong><span>训练数据均匀加权：\(w_{1i}=1/N\)。</span></li>
<li><strong>训练弱分类器</strong><span>第 \(m\) 轮在权重 \(w_m\) 下最小化加权误差 \(e_m=\sum_i w_{mi}I(G_m(x_i)\ne y_i)\)，得到 \(G_m\)。</span></li>
<li><strong>计算系数</strong><span>\(\alpha_m=\frac{1}{2}\log\frac{1-e_m}{e_m}\)。误差越小，话语权越大；误差为 1/2 时权重为 0。</span></li>
<li><strong>更新权重</strong><span>\(w_{m+1,i}=\frac{w_{mi}}{Z_m}\exp(-\alpha_m y_i G_m(x_i))\)，被分错的样本权重被放大。</span></li>
</ol>
<p>最终分类器是加权投票：\(G(x)=\mathrm{sign}\big(\sum_{m=1}^{M}\alpha_m G_m(x)\big)\)。</p>

<h2><span class="h-num">8.2</span>为什么训练误差会指数下降</h2>
<p>归一化因子满足</p>
<div class="formula"><div class="formula-body">\[ Z_m=\sum_i w_{mi}\exp(-\alpha_m y_i G_m(x_i))=2\sqrt{e_m(1-e_m)} \]</div><span class="formula-label">式 8.1</span></div>
<p>于是训练误差有上界</p>
<div class="formula"><div class="formula-body">\[ \frac{1}{N}\sum_i I\big(G(x_i)\ne y_i\big)\le\prod_{m=1}^{M}Z_m=\prod_{m=1}^{M}2\sqrt{e_m(1-e_m)}\le\exp\Big(-2\sum_{m=1}^{M}\gamma_m^2\Big) \]</div><span class="formula-label">式 8.2</span></div>
<p>其中 \(\gamma_m=\frac{1}{2}-e_m>0\)。只要每轮都比随机猜测好一点，误差就以指数速度趋近 0。</p>

<h2><span class="h-num">8.3</span>前向分步算法：AdaBoost 从哪里来</h2>
<p>把加法模型 \(f_M(x)=\sum_m \alpha_m G_m(x)\) 逐项贪心优化，最小化<strong>指数损失</strong> \(\exp(-y f(x))\)，得到的正是 AdaBoost 的权重更新公式。这解释了为什么 AdaBoost 对噪声敏感——指数损失对负间隔的惩罚是无界的。</p>

<aside class="callout"><span class="callout-label">提升树与 GBDT</span><p>以决策树为基学习器：回归问题拟合残差，就是提升树；把残差推广为损失函数的负梯度，就是梯度提升（GBDT）。这是表格数据上最强的一类经典模型之一。</p></aside>

<div class="lab" data-demo="adaboost" data-kicker="LAB 08" data-title="AdaBoost 训练场：权重如何改变决策区域" data-prompt="每训练一轮，注意圆点大小的变化——被分错的样本会变大。悬停式观察：为什么决策区域会越来越贴合月亮形状？"></div>

<div class="takeaway"><p>提升方法 = <strong>弱学习器 + 重加权 + 加权投票</strong>。在偏差与方差之间，它主要减小偏差。</p></div>
`,
      quiz: [
        {
          q: String.raw`AdaBoost 中系数 \(\alpha_m=\frac{1}{2}\log\frac{1-e_m}{e_m}\) 有什么含义？`,
          options: ['弱分类器的学习率', '弱分类器的权重：误差越小权重越大', '样本被分错的概率'],
          answer: 1,
          explain: 'e_m<0.5 时 α_m>0，且误差越小 α_m 越大；e_m=0.5 时 α_m=0，说明该分类器没有信息量。'
        },
        {
          q: 'AdaBoost 每轮结束后，样本权重如何变化？',
          options: ['分错的样本权重增加，分对的减少', '所有样本权重保持不变', '随机重新分配'],
          answer: 0,
          explain: '权重乘以 exp(−α·y·G(x))：分错时指数为正，权重被放大；分对时权重被缩小。'
        }
      ]
    },

    /* ================= 09 ================= */
    {
      n: 9,
      id: 'em',
      part: '进阶篇',
      title: 'EM 算法及其推广',
      en: 'Expectation–Maximization',
      short: '含隐变量时的极大似然：Jensen 不等式、Q 函数与高斯混合模型。',
      tags: ['隐变量', 'ELBO', '高斯混合'],
      minutes: 18,
      labName: '高斯混合与 EM 迭代',
      body: String.raw`
<p>如果数据里有观测不到的变量 \(Z\)，对数似然会变成 \(\log\sum_z P(Y,z\mid\theta)\)——和号在 log 里面，直接求导很困难。EM 算法用“猜测 Z 的分布 + 最大化期望”两步交替，绕开了这个障碍。</p>

<h2><span class="h-num">9.1</span>困难在哪里</h2>
<p>观测数据的对数似然为</p>
<div class="formula"><div class="formula-body">\[ L(\theta)=\log P(Y\mid\theta)=\log\sum_{Z}P(Y,Z\mid\theta) \]</div><span class="formula-label">式 9.1</span></div>
<p>对任意分布 \(Q(Z)\)，用 Jensen 不等式可得下界（证据下界 ELBO）：</p>
<div class="formula"><div class="formula-body">\[ L(\theta)\ge\sum_Z Q(Z)\log\frac{P(Y,Z\mid\theta)}{Q(Z)}=L(\theta)+KL\big(Q(Z)\,\|\,P(Z\mid Y,\theta)\big) \]</div><span class="formula-label">式 9.2</span></div>
<p>当 \(Q(Z)=P(Z\mid Y,\theta)\) 时等号成立——这就是 E 步的理论依据。</p>

<h2><span class="h-num">9.2</span>EM 算法：E 步与 M 步</h2>
<ol class="step-list">
<li><strong>E 步</strong><span>固定当前参数 \(\theta^{(i)}\)，计算隐变量后验 \(P(Z\mid Y,\theta^{(i)})\)，写出 Q 函数 \(Q(\theta,\theta^{(i)})=\sum_Z P(Z\mid Y,\theta^{(i)})\log P(Y,Z\mid\theta)\)。</span></li>
<li><strong>M 步</strong><span>最大化 Q 函数：\(\theta^{(i+1)}=\arg\max_\theta Q(\theta,\theta^{(i)})\)。</span></li>
<li><strong>迭代</strong><span>重复直到收敛。可以证明每次迭代后 \(L(\theta^{(i+1)})\ge L(\theta^{(i)})\)。</span></li>
</ol>
<aside class="callout callout--warn"><span class="callout-label">局部最优</span><p>EM 只保证对数似然单调不减，不保证到达全局最优。初值不同可能收敛到不同解，实践中常多跑几次取似然最高的结果。</p></aside>

<h2><span class="h-num">9.3</span>高斯混合模型：EM 的标准应用</h2>
<p>假设数据由 \(K\) 个高斯成分混合生成：</p>
<div class="formula"><div class="formula-body">\[ P(x\mid\theta)=\sum_{k=1}^{K}\pi_k\,\mathcal{N}(x\mid\mu_k,\Sigma_k) \]</div><span class="formula-label">式 9.3</span></div>
<p>E 步计算<strong>责任度</strong>（样本 \(i\) 属于成分 \(k\) 的后验）：</p>
<div class="formula"><div class="formula-body">\[ \gamma_{ik}=\frac{\pi_k\mathcal{N}(x_i\mid\mu_k,\Sigma_k)}{\sum_{j}\pi_j\mathcal{N}(x_i\mid\mu_j,\Sigma_j)} \]</div><span class="formula-label">式 9.4</span></div>
<p>M 步用责任度做加权统计，更新三个参数：</p>
<div class="formula"><div class="formula-body">\[ \pi_k=\frac{\sum_i\gamma_{ik}}{N},\qquad \mu_k=\frac{\sum_i\gamma_{ik}x_i}{\sum_i\gamma_{ik}},\qquad \Sigma_k=\frac{\sum_i\gamma_{ik}(x_i-\mu_k)(x_i-\mu_k)^\top}{\sum_i\gamma_{ik}} \]</div><span class="formula-label">式 9.5</span></div>

<div class="lab" data-demo="em" data-kicker="LAB 09" data-title="高斯混合与 EM 迭代" data-prompt="点「一次迭代」看椭圆与颜色如何逐渐对齐数据；换 K 或点「重新初始化」，体会不同初值收敛到不同局部最优。"></div>

<div class="takeaway"><p>EM = <strong>E 步猜隐变量后验</strong> + <strong>M 步最大化期望似然</strong>。它把“含隐变量的极大似然”变成一串可解的子问题。</p></div>
`,
      quiz: [
        {
          q: String.raw`E 步计算的 \(Q(\theta,\theta^{(i)})\) 是什么？`,
          options: ['对数似然关于隐变量后验的期望', '隐变量的边缘分布', '参数的梯度'],
          answer: 0,
          explain: String.raw`E 步固定参数，用隐变量后验 \(P(Z|Y,\theta^{(i)})\) 对完全数据对数似然求期望，得到 Q 函数。`
        },
        {
          q: 'EM 算法每次迭代对观测数据对数似然做了什么保证？',
          options: ['一定找到全局最大', '单调不减', '先增后减'],
          answer: 1,
          explain: '每轮 E 步与 M 步都使对数似然不下降，所以曲线单调；但只保证局部收敛。'
        }
      ]
    },

    /* ================= 10 ================= */
    {
      n: 10,
      id: 'hmm',
      part: '进阶篇',
      title: '隐马尔可夫模型',
      en: 'Hidden Markov Model',
      short: '状态链与观测链的生成模型：前向-后向、Baum-Welch 与 Viterbi。',
      tags: ['序列模型', '动态规划', '无监督学习'],
      minutes: 19,
      labName: '天气与活动',
      body: String.raw`
<p>隐马尔可夫模型（HMM）描述一条隐藏的状态链如何生成我们看到的一串观测。天气看不见，但“散步 / 购物 / 打扫”的活动能透露一点线索——这就是典型的 HMM 场景。</p>

<h2><span class="h-num">10.1</span>模型定义与两个假设</h2>
<p>模型 \(\lambda=(A,B,\pi)\) 包含：状态转移矩阵 \(A=[a_{ij}]\)、观测发射矩阵 \(B=[b_j(o)]\)、初始状态分布 \(\pi\)。两个基本假设是：</p>
<ul>
  <li><strong>齐次马尔可夫假设</strong>：未来只依赖当前状态，\(P(i_{t+1}\mid i_t,\dots,i_1)=P(i_{t+1}\mid i_t)\)。</li>
  <li><strong>观测独立性假设</strong>：观测只依赖当前状态，\(P(o_t\mid i_t,\dots,o_t,\dots)=P(o_t\mid i_t)\)。</li>
</ul>

<h2><span class="h-num">10.2</span>三个基本问题</h2>
<div class="card-grid card-grid--three">
  <div class="mini-card"><h4>概率计算</h4><p>给定 \(\lambda\) 与观测序列 \(O\)，求 \(P(O\mid\lambda)\)。用前向算法动态规划，复杂度从 \(O(TN^T)\) 降到 \(O(TN^2)\)。</p></div>
  <div class="mini-card"><h4>参数学习</h4><p>只给观测序列，估计 \(\lambda\)。用 Baum-Welch 算法（即 EM），以 \(\gamma,\xi\) 作期望计数。</p></div>
  <div class="mini-card"><h4>状态解码</h4><p>求最可能的状态序列 \(I^*=\arg\max_I P(I\mid O,\lambda)\)。用 Viterbi 算法。</p></div>
</div>

<div class="formula"><div class="formula-body">\[ \alpha_{t+1}(j)=b_j(o_{t+1})\sum_{i=1}^{N}\alpha_t(i)a_{ij},\qquad \beta_t(i)=\sum_{j=1}^{N}a_{ij}b_j(o_{t+1})\beta_{t+1}(j) \]</div><span class="formula-label">式 10.1</span></div>
<p>前向与后向概率相乘并归一化，就得到状态后验：</p>
<div class="formula"><div class="formula-body">\[ \gamma_t(i)=\frac{\alpha_t(i)\beta_t(i)}{P(O\mid\lambda)},\qquad P(O\mid\lambda)=\sum_{i=1}^{N}\alpha_T(i) \]</div><span class="formula-label">式 10.2</span></div>

<h2><span class="h-num">10.3</span>Viterbi 解码</h2>
<p>Viterbi 把“求和”换成“取最大”，同样用动态规划：</p>
<div class="formula"><div class="formula-body">\[ \delta_{t+1}(j)=\max_{1\le i\le N}\big[\delta_t(i)a_{ij}\big]\,b_j(o_{t+1}),\qquad \psi_{t+1}(j)=\arg\max_i\big[\delta_t(i)a_{ij}\big] \]</div><span class="formula-label">式 10.3</span></div>
<p>回溯 \(\psi\) 得到全局最优路径。注意：<strong>Viterbi 路径不等于每个时刻的 \(\gamma\) 最大状态</strong>，前者优化整条路径的联合概率。</p>

<div class="lab" data-demo="hmm" data-kicker="LAB 10" data-title="天气与活动：前向概率与 Viterbi 解码" data-prompt="添加或删除观测，切换「前向算法 / Viterbi」：注意节点里的数字（α 或 δ）与节点深浅（后验 γ）分别代表什么。"></div>

<div class="takeaway"><p>HMM = <strong>状态马尔可夫链</strong> + <strong>观测发射</strong>。前向-后向求和解决概率，Viterbi 取最大解决解码，Baum-Welch 用 EM 解决学习。</p></div>
`,
      quiz: [
        {
          q: 'Viterbi 算法与前向算法的主要区别是？',
          options: ['Viterbi 用动态规划，前向算法不用', 'Viterbi 对转移取最大、求一条最优路径；前向算法求和、求所有路径总概率', '两者完全相同'],
          answer: 1,
          explain: '结构一样但算子不同：求和给出 P(O|λ)，取最大给出联合概率最大的状态序列。'
        },
        {
          q: 'Baum-Welch 算法本质上是？',
          options: ['一种梯度下降', 'EM 算法在 HMM 上的具体实现', 'Viterbi 的变体'],
          answer: 1,
          explain: '隐状态是隐变量，E 步用 γ、ξ 计算期望计数，M 步更新 A、B、π，正是 EM 的框架。'
        }
      ]
    },

    /* ================= 11 ================= */
    {
      n: 11,
      id: 'crf',
      part: '进阶篇',
      title: '条件随机场',
      en: 'Conditional Random Field',
      short: '全局归一化的判别式序列模型：特征函数、前向后向与 Viterbi 解码。',
      tags: ['无向图模型', '序列标注', '全局归一化'],
      minutes: 18,
      labName: '序列标注格',
      body: String.raw`
<p>条件随机场（CRF）直接建模条件分布 \(P(y\mid x)\)，不假设观测之间独立，也不做局部归一化。它在序列标注任务（如命名实体识别）上长期占据主导地位。</p>

<h2><span class="h-num">11.1</span>从无向图到线性链 CRF</h2>
<p>给定观测序列 \(x\)，标签序列 \(y\) 的联合概率由特征函数的指数加权给出：</p>
<div class="formula"><div class="formula-body">\[ P(y\mid x)=\frac{1}{Z(x)}\exp\Big(\sum_{k=1}^{K}w_k f_k(y,x)\Big),\qquad Z(x)=\sum_{y}\exp\Big(\sum_{k=1}^{K}w_k f_k(y,x)\Big) \]</div><span class="formula-label">式 11.1</span></div>
<p>在线性链 CRF 中，特征只涉及相邻位置：</p>
<div class="formula"><div class="formula-body">\[ f_k(y,x)=\sum_{t=1}^{T}s_k(y_t,x,t)+\sum_{t=1}^{T-1}t_k(y_{t-1},y_t,x,t) \]</div><span class="formula-label">式 11.2</span></div>
<p>\(s_k\) 是状态特征（如“当前词是‘北京’且标签为 B-LOC”），\(t_k\) 是转移特征（如“B-LOC 之后是 I-LOC”）。</p>

<h2><span class="h-num">11.2</span>全局归一化：CRF、HMM 与 MEMM 的分野</h2>
<div class="table-wrap"><table class="data-table">
<thead><tr><th></th><th>归一化方式</th><th>特点</th></tr></thead>
<tbody>
<tr><td><strong>HMM</strong></td><td>生成模型，联合分布 \(P(x,y)\)</td><td>需要观测独立假设，训练简单</td></tr>
<tr><td><strong>MEMM</strong></td><td>每一步局部归一化 \(P(y_t\mid y_{t-1},x)\)</td><td>存在标注偏置（label bias）问题</td></tr>
<tr><td><strong>CRF</strong></td><td>对整条路径统一归一化 \(Z(x)\)</td><td>不存在标签偏置，特征可自由设计</td></tr>
</tbody></table></div>

<h2><span class="h-num">11.3</span>学习与推断</h2>
<p>参数学习用条件对数似然最大化（常加 L2 正则）：</p>
<div class="formula"><div class="formula-body">\[ L(w)=\sum_{i=1}^{N}\log P(y^{(i)}\mid x^{(i)})-\frac{\|w\|^2}{2\sigma^2} \]</div><span class="formula-label">式 11.3</span></div>
<p>梯度中的期望项需要用前向-后向算法在格上高效计算；解码则用 Viterbi，把求和换成取最大。注意 \(Z(x)\) 依赖整条序列，所以任意一个局部权重变化都<strong>全局地</strong>影响所有路径概率——这正是它相比 MEMM 更稳健的原因。</p>

<div class="lab" data-demo="crf" data-kicker="LAB 11" data-title="序列标注格：权重如何决定最优路径" data-prompt="拖动三个权重：节点深浅是每个位置的边缘概率，红色路径是当前最优标注。低 B→I 权重时，模型会回避 I-LOC。"></div>

<div class="takeaway"><p>CRF = <strong>无向图上的对数线性模型</strong> + <strong>全局归一化</strong> + <strong>前向后向推断</strong>。它为序列标注提供了灵活且无偏置的建模方式。</p></div>
`,
      quiz: [
        {
          q: 'CRF 与 MEMM 的关键区别是什么？',
          options: ['CRF 是生成模型', 'CRF 对整条序列做全局归一化，避免局部归一化带来的标注偏置', 'CRF 不需要特征函数'],
          answer: 1,
          explain: 'MEMM 在每个位置归一化，会把概率质量“锁”在局部，导致 label bias；CRF 只对整条路径归一化。'
        },
        {
          q: String.raw`线性链 CRF 中计算配分函数 \(Z(x)\) 使用的是？`,
          options: ['枚举全部路径（规模太大）', '前向-后向算法（与 HMM 结构相同，用矩阵形式）', '梯度下降'],
          answer: 1,
          explain: '把权重写成转移-发射矩阵后，Z(x) 就是矩阵连乘求和，前向递推可得，复杂度对序列长度线性。'
        }
      ]
    },

    /* ================= 12 ================= */
    {
      n: 12,
      id: 'summary',
      part: '总结篇',
      title: '监督学习方法总结',
      en: 'Putting It All Together',
      short: '把十一类方法放回一张表：模型、策略、算法，以及什么时候用哪个。',
      tags: ['横向对比', '方法选择', '结业'],
      minutes: 14,
      labName: '方法罗盘',
      body: String.raw`
<p>单独看每个方法都很清楚，合在一起容易迷失。这一章只做一件事：<strong>把方法放回同一张坐标系里</strong>——用模型、策略、算法三要素对齐它们。</p>

<h2><span class="h-num">12.1</span>一张表看完全书</h2>
<p>所有方法都可以回答三个问题：模型是什么样（假设空间）、按什么准则挑（损失 + 正则）、用什么算法求解。下表把 11 类方法并排放在一起。</p>
<p>试试按条件筛选：如果你只有无标签数据，或者需要序列输出，表里还剩哪些方法？</p>

<div class="lab" data-demo="compass" data-kicker="LAB 12" data-title="方法罗盘：按数据与任务筛选模型" data-prompt="先点「无监督」「序列」，再点回「全部」，体会方法选择的约束来自数据形态，而不是模型本身的强弱。"></div>

<h2><span class="h-num">12.2</span>方法选择的几条经验</h2>
<ol class="step-list">
<li><strong>先看数据形态</strong><span>有标签用监督，无标签考虑 EM/聚类；输出是序列就进入 HMM / CRF 的地盘。</span></li>
<li><strong>再看可解释性要求</strong><span>需要规则就从决策树或线性模型开始；只追求精度可以上核方法或集成方法。</span></li>
<li><strong>最后看样本量</strong><span>小样本、高维：朴素贝叶斯、SVM、正则化线性模型；大样本：k 近邻、提升树、神经网络。</span></li>
<li><strong>别忽略基线</strong><span>逻辑斯谛回归和朴素贝叶斯训练快、易诊断，先跑通它们再上复杂模型。</span></li>
</ol>

<h2><span class="h-num">12.3</span>从公式到实践</h2>
<div class="card-grid">
  <div class="mini-card"><h4>学完之后的下一步</h4><p>亲手实现一遍感知机、k 近邻、逻辑斯谛回归与决策树，比再看十遍公式都有用。</p></div>
  <div class="mini-card"><h4>把评估做对</h4><p>划分验证集、交叉验证、报告置信区间；警惕用测试集反复调参。</p></div>
  <div class="mini-card"><h4>关注假设而非技巧</h4><p>每个模型的强弱都来自它的假设：条件独立、线性、马尔可夫、高斯……假设越贴合问题，模型越简单有效。</p></div>
  <div class="mini-card"><h4>继续向前</h4><p>统计学习是深度学习的语法。理解了风险、正则化、最大似然与 EM，再读神经网络会顺得多。</p></div>
</div>

<div class="takeaway"><p>模型没有绝对优劣，只有<strong>与数据、任务、代价的匹配程度</strong>。三要素，就是拿来对齐它们的坐标系。</p></div>
`,
      quiz: [
        {
          q: '只有无标签数据、希望发现潜在分组，最适合先考虑？',
          options: ['SVM', 'EM / 高斯混合（或 k-means）', 'AdaBoost'],
          answer: 1,
          explain: '没有标签时无法直接做判别式监督学习；EM 处理隐变量模型，聚类是典型的无监督任务。'
        },
        {
          q: '需要为序列中每个词打标签，且特征包含丰富的上下文，优先考虑？',
          options: ['逻辑斯谛回归', '条件随机场', '感知机'],
          answer: 1,
          explain: 'CRF 专为序列标注设计，使用转移与状态特征并做全局归一化，比逐位置分类更合适。'
        }
      ]
    }
  ];

  /* 入门模式的讲解与符号小抄 */
  SL.beginner = {
    intro: {
      oneLine: '统计学习就是“看例子 → 找规律 → 猜新情况”。',
      analogyTitle: '教小孩认猫',
      analogy: '你不需要告诉他“猫有 32 块骨骼”，只要给他看很多猫的照片；看多了，他见到没见过的猫也能认出来。模型就是从例子里学到的“认猫规则”。',
      mustKnow: [
        '模型是一个带旋钮的函数：输入特征，输出预测。',
        '训练就是不断微调旋钮，让预测和答案的差距变小。',
        '在没见过的数据上表现好，才叫真的学会了（泛化）。'
      ],
      symbols: [
        ['x', '一个样本的输入，比如一套房子的面积、房龄'],
        ['y', '这个样本的正确答案，比如房价'],
        ['f(x)', '模型给出的预测值'],
        ['误差 / 损失', '预测和答案差多少，越小越好']
      ],
      labSteps: [
        '把“多项式阶数”从 1 拖到 12，同时盯住训练误差和测试误差两个数。',
        '找到测试误差最低的阶数，再继续调高，看它怎样变差。',
        '把 L2 正则化 λ 调大，观察模型从“神经质”变回“平滑”。'
      ],
      notes: [
        { h: '机器是怎么“学”的', p: '先随便定一个规则，拿训练样本试；错得多就调整规则，错得少就保留。所有监督学习都在重复这个循环。' },
        { h: '为什么背题不等于会做题', p: '模型太复杂时，会把训练集里的噪声也背下来。训练分数很高，换一批新题就露馅——这就是过拟合。' },
        { h: '先记住这三个词', p: '模型（拿什么猜）、策略（怎么算错）、算法（怎么调）。后面每一章，都只是这三件事的不同组合。' }
      ],
      quiz: {
        q: '训练时表现很好、见到新数据却很差，这种现象叫什么？',
        options: ['欠拟合', '过拟合', '没有收敛'],
        answer: 1,
        explain: '模型把训练集的细节甚至噪声也背下来了，换一批新数据就失效，这就是过拟合。'
      }
    },

    perceptron: {
      oneLine: '感知机就是“画一条直线把两类点分开，分错了就转一下”。',
      analogyTitle: '用直尺分开红豆和绿豆',
      analogy: '桌上红豆和绿豆混在一起，你拿一把直尺把它们隔开。每发现一颗放错边的豆子，就把直尺稍微转一点，直到两边都干净。',
      mustKnow: [
        '模型是一条直线（高维时叫超平面），由 w 和 b 决定位置。',
        '只有分错的点会推动直线；分对的点不产生作用。',
        '两类点能被直线分开时，它一定能在有限步内停下。'
      ],
      symbols: [
        ['w', '直线的方向：往哪边倾斜'],
        ['b', '直线的偏移：离原点多远'],
        ['η', '学习率：每次调整的步子大小'],
        ['sign(...)', '取符号：括号里是正数输出 +1，负数输出 −1']
      ],
      labSteps: [
        '先点几次“单步更新”，注意哪颗点被圈了出来——它一定被分错了。',
        '点“自动训练”，看直线停下时还有没有误分类点。',
        '切到“对偶形式”，样本旁的 α 表示它被用来调整了多少次。'
      ],
      notes: [
        { h: '为什么只看错题', p: '分对的点已经不需要改；分错的点才告诉你“该往哪边推”。这就是“误分类驱动”。' },
        { h: '它有什么局限', p: '只能画直线。如果数据像两个互相套住的圆环，它永远分不开；而且能分开时，答案也不唯一。' },
        { h: '下一步', p: '既然有很多条线都能分开，能不能挑一条“最中间”的？这就是第 7 章的支持向量机。' }
      ],
      quiz: {
        q: '感知机每次更新参数时，使用的是哪些样本？',
        options: ['全部样本', '被分错的样本', '离直线最远的样本'],
        answer: 1,
        explain: '分对的点损失为 0，不产生梯度；只有误分类点会推动参数更新。'
      }
    },

    knn: {
      oneLine: 'k 近邻就是“看看附近 k 个邻居是谁，少数服从多数”。',
      analogyTitle: '问邻居哪家早餐店好',
      analogy: '刚搬到一个新小区，想知道哪家早餐店好。你问离自己最近的 5 户邻居：3 户推荐 A、2 户推荐 B，那就选 A。',
      mustKnow: [
        '它几乎不训练，只把训练数据存起来，预测时现算距离。',
        'k 太小容易被个别噪声带偏；k 太大又会把远处的意见也算进来。',
        '“距离怎么定义”会直接改变结果，常用欧氏距离和曼哈顿距离。'
      ],
      symbols: [
        ['k', '参考几个邻居'],
        ['d(x,z)', '两个样本之间的距离'],
        ['投票', '邻居里哪类多就判哪类；也可以按距离远近加权'],
        ['留一误差', '每次留一个样本不参与，用它检验预测对不对']
      ],
      labSteps: [
        '先把 k 调到 1，观察边界是否碎成一块块。',
        '再把 k 拉到 15，看边界变平滑，留一误差怎样变化。',
        '点击画布添加几个点，或切换距离度量，看预测区域怎样重画。'
      ],
      notes: [
        { h: '为什么说它“懒”', p: '训练阶段什么都不做，预测时才和所有样本算距离。样本多时预测会慢，所以才有 kd 树来加速。' },
        { h: 'k 怎么选', p: '没有万能值。类别边界复杂就用小一点的 k；噪声多就用大一点的 k，并用交叉验证来挑。' },
        { h: '维度灾难', p: '维度越高，点与点之间越“一样远”，邻居的含义变弱。这不是 kNN 独有的问题。' }
      ],
      quiz: {
        q: 'k 从 1 增加到 15，决策边界通常会怎样变化？',
        options: ['更破碎', '更平滑', '完全不变'],
        answer: 1,
        explain: 'k 越大，参考的邻居越多，投票结果越平滑，对噪声更稳健。'
      }
    },

    naivebayes: {
      oneLine: '朴素贝叶斯把“每个词提供的证据”加起来，判断这封邮件更像哪一类。',
      analogyTitle: '医生根据症状判断感冒',
      analogy: '医生看到发烧、咳嗽、流鼻涕，会分别给“感冒”加一点分。每个症状都不是决定性的，但合起来就很有说服力。',
      mustKnow: [
        '用贝叶斯公式：后验 ∝ 先验 × 似然。',
        '“朴素”指假设各个特征在给定类别下互不影响；这个假设通常不真，但计算很省。',
        '平滑是救命稻草：某个词没见过，不等于它不可能出现。'
      ],
      symbols: [
        ['P(A)', 'A 发生的概率，取值在 0 到 1 之间'],
        ['P(A|B)', '已知 B 发生时，A 的概率'],
        ['先验', '还没看邮件内容时，对垃圾邮件的初始判断'],
        ['α', '平滑参数：给没见过的词留一点保底概率']
      ],
      labSteps: [
        '点“正常邮件”和“垃圾邮件”预设，对比后验概率条。',
        '把 α 拖到 0，再选一个某类里没出现过的词，看零概率陷阱。',
        '把先验 P(spam) 拉高或拉低，观察判定怎样变化。'
      ],
      notes: [
        { h: '为什么用“概率乘积”', p: '条件独立假设把“同时出现很多词”拆成每个词概率相乘。取对数后变成相加，既好算又不容易数值下溢。' },
        { h: '零概率陷阱', p: '只要有一个词在某一类里从未出现，连乘就变成 0。加 α 相当于给每个词一次“保底出场机会”。' },
        { h: '它适合什么', p: '文本、垃圾邮件、小样本高维数据。训练快，常常是很强的基线。' }
      ],
      quiz: {
        q: '拉普拉斯平滑（加上 α）主要解决什么问题？',
        options: ['先验概率估计不准', '没见过的特征让概率变成 0', '特征数量太多'],
        answer: 1,
        explain: '给所有特征值加一个正数，避免“没见过就判死刑”，这就是平滑的作用。'
      }
    },

    tree: {
      oneLine: '决策树就是一连串 if-else 问题，每次都挑“最能排除可能性”的问题来问。',
      analogyTitle: '猜人物游戏',
      analogy: '先问“是男是女”，再问“戴不戴眼镜”。问题问得好，几下就能猜到答案。决策树自动挑这种“性价比最高”的问题。',
      mustKnow: [
        '熵表示当前有多混乱；信息增益表示问完问题后混乱减少了多少。',
        '每次选信息增益最大（或基尼指数下降最多）的特征来分裂。',
        '树太深会把训练集背下来，所以要限制深度或剪枝。'
      ],
      symbols: [
        ['H(D)', '数据集 D 的混乱程度（熵）'],
        ['g(D,A)', '用特征 A 提问后混乱减少的量（信息增益）'],
        ['Gini', '另一种衡量混乱的指标，越小越纯'],
        ['剪枝', '把没用的分支砍掉，防止死记硬背']
      ],
      labSteps: [
        '依次点 ID3、C4.5、CART，看根节点选的特征有没有变化。',
        '把“最大深度”从 4 调到 1，观察树变简单、准确率怎样变化。',
        '改底部天气/温度等取值，看红色路径走到哪个叶子、得到什么预测。'
      ],
      notes: [
        { h: '熵的直觉', p: '如果一筐球全是红色，熵是 0（完全不混乱）；红蓝各一半，熵最大（最混乱）。我们希望分完组后每组都尽量纯。' },
        { h: '信息增益 vs 增益率', p: '信息增益偏爱取值多的特征（把数据切得很碎，看起来纯）。增益率除以“切分本身的代价”，把这种偏好压下去。' },
        { h: '为什么它好解释', p: '每个预测都能写成一条“如果…那么…”的路径，这是树模型最大的优点。' }
      ],
      quiz: {
        q: '决策树选择分裂特征时，希望信息增益怎样？',
        options: ['越大越好', '越小越好', '等于 0'],
        answer: 0,
        explain: '信息增益越大，说明问完这个问题后混乱减少得越多，这个特征越值得先问。'
      }
    },

    logistic: {
      oneLine: '逻辑回归先把特征加总成一个分数，再用 S 形曲线把它变成 0 到 1 的概率。',
      analogyTitle: '考试总分与通过概率',
      analogy: '考试先算总分，再根据分数线给出“通过的概率”。总分越高，通过概率越接近 1，但永远不会超过 1。',
      mustKnow: [
        'sigmoid 把任意实数压到 0 和 1 之间，适合表示概率。',
        '训练目标是让“正确答案的概率”越大越好，等价于最小化交叉熵。',
        '最大熵是另一个视角：在满足已知约束的前提下选最不偏心的分布。'
      ],
      symbols: [
        ['σ(z)', 'sigmoid 函数：把分数 z 变成概率'],
        ['w·x+b', '线性得分：每个特征乘权重再相加'],
        ['交叉熵', '衡量预测概率和真实答案差多少'],
        ['exp / log', '指数与对数，用来把乘除变成加减']
      ],
      labSteps: [
        '在第一个页签点几次“单步梯度下降”，看直线怎样转向。',
        '点“直接训练至收敛”，观察背景概率从模糊变清晰。',
        '切到“最大熵”页签，拖动骰子期望 μ，看分布从均匀变成一边倒。'
      ],
      notes: [
        { h: '为什么不用直线直接输出概率', p: '直线会跑到 0 以下或 1 以上，没法解释成概率。S 形曲线正好把范围压住。' },
        { h: '训练在做什么', p: '调 w 和 b，让训练样本的“正确类别概率”连乘最大。取对数后，就变成交叉熵最小。' },
        { h: '最大熵的一句话', p: '除了已知信息，不要额外假设。骰子只知道平均点数是 5，那就在所有满足这个条件的分布里，选最均匀的那个。' }
      ],
      quiz: {
        q: 'sigmoid 函数的输出范围是？',
        options: ['任意实数', '0 到 1 之间', '−1 到 1 之间'],
        answer: 1,
        explain: 'sigmoid 把整个实数轴映射到 (0, 1)，正好可以当作概率使用。'
      }
    },

    svm: {
      oneLine: 'SVM 在所有能分开两类的线里，挑一条离两边都最远的；分不开时用核函数换个视角再切。',
      analogyTitle: '在两军营地之间画边界',
      analogy: '最安全的位置是正中间：两边都留出尽量宽的缓冲带。只有最靠近边界的哨兵（支持向量）决定边界画在哪。',
      mustKnow: [
        '最大化间隔，而不是随便找一条能分开的线。',
        '只有支持向量真正影响结果，其他样本挪动一点没关系。',
        '核函数让“直线”在高维空间里变弯，从而处理圆环、月亮形数据。'
      ],
      symbols: [
        ['间隔', '边界到最近样本的距离，越大越稳'],
        ['支持向量', '离边界最近、真正决定边界的样本'],
        ['C', '容忍度：越大越不容忍分错'],
        ['γ (gamma)', 'RBF 核的作用范围：越大越关注局部的点'],
        ['K(x,z)', '核函数：不算高维坐标，只算高维内积']
      ],
      labSteps: [
        '在“线性可分”数据上保持线性核，观察间隔带和支持向量圈。',
        '切到“月亮”或“圆环”，先看线性核无能为力，再切 RBF 核。',
        '调大或调小 C 与 γ，观察边界从平滑到弯曲、支持向量数量变化。'
      ],
      notes: [
        { h: '为什么最中间的线更好', p: '边界离样本越远，新样本稍微偏一点也不会越界，泛化更稳。这就是“最大间隔”的直觉。' },
        { h: '支持向量是什么', p: '想象把其他点全部删掉，只留下贴着间隔带的几个点，边界仍然不变。它们是解的全部依据。' },
        { h: '核技巧的魔法', p: '不用真的把数据送到高维，只要知道高维里的内积，就能训练。RBF 核相当于把每个点变成一座小山。' }
      ],
      quiz: {
        q: 'SVM 希望最大化什么？',
        options: ['训练误差', '间隔（两类之间的缓冲带宽度）', '支持向量的数量'],
        answer: 1,
        explain: '最大间隔让决策边界离两类样本都尽量远，从而对新样本更稳健。'
      }
    },

    adaboost: {
      oneLine: 'AdaBoost 让一群“比瞎猜略强”的小模型轮流补错题，最后按水平加权投票。',
      analogyTitle: '同学互相检查作业',
      analogy: '几个成绩一般的同学互相检查作业。每个人都重点看前面的人做错的题，最后把大家的答案按可信度综合起来，往往比单个人强。',
      mustKnow: [
        '弱分类器只要比 50% 好一点就够用。',
        '每轮把分错的样本权重调大，逼下一个分类器关注它们。',
        '每个弱分类器按错误率获得话语权：错得越少，说话越算数。'
      ],
      symbols: [
        ['ε', '当前弱分类器的加权错误率'],
        ['α', '它的投票权重，错误率越低越大'],
        ['w', '每个训练样本的权重，分错的会被调大'],
        ['G(x)', '最终的加权投票结果']
      ],
      labSteps: [
        '点“训练一轮”，看哪些圆点变大——它们刚被分错。',
        '点“连续 5 轮”，观察背景决策区域怎样从简单变得贴合数据。',
        '继续训练到 15 到 20 轮，看集成误差曲线降到接近 0。'
      ],
      notes: [
        { h: '为什么关注错题', p: '如果每次都只看已经会的题，进步会很慢。调大错题权重，相当于让下一个模型专门补短板。' },
        { h: '会不会过拟合', p: '理论上只要弱分类器比随机好一点，训练误差就指数下降；但噪声太大时，AdaBoost 也会把噪声当重点，需要控制轮数。' },
        { h: '和随机森林有什么不同', p: '随机森林是很多棵树各自独立再平均，主要降方差；AdaBoost 是串行补错，主要降偏差。' }
      ],
      quiz: {
        q: 'AdaBoost 每轮结束后，被分错的样本权重会怎样？',
        options: ['变大', '变小', '保持不变'],
        answer: 0,
        explain: '权重乘以 exp(−α·y·G(x))：分错时指数为正，权重被放大，下一个分类器就会更关注它。'
      }
    },

    em: {
      oneLine: '当数据背后有看不见的分组时，EM 先猜分组，再根据猜测更新参数，如此反复。',
      analogyTitle: '两袋混在一起的糖果',
      analogy: '两袋不同口味的糖混在一起，你不知道每颗属于哪袋。先按当前猜测把糖分开，再分别估计两袋的口味比例，然后再重新分……反复几次就稳定了。',
      mustKnow: [
        '隐变量是看不到、但会影响数据的量，比如每颗糖属于哪一袋。',
        'E 步：固定参数，猜每个样本属于各组的“责任度”。',
        'M 步：固定责任度，重新估计每组的中心、形状和比例。'
      ],
      symbols: [
        ['z', '隐变量：看不见的分组或状态'],
        ['γ', '责任度：这个样本有多大可能属于某一组'],
        ['π', '每组的混合比例'],
        ['θ', '模型参数（均值、方差/协方差等）']
      ],
      labSteps: [
        '点一次“一次迭代”，看椭圆和圆点颜色是否开始对齐。',
        '连点十几次，观察对数似然曲线上升并逐渐变平。',
        '把 K 改成 2 或 4，或点“重新初始化”，体会初值对结果的影响。'
      ],
      notes: [
        { h: '鸡生蛋的问题', p: '知道分组就能估参数，知道参数就能分组，但两个都不知道。EM 的做法是先随便猜一个，然后交替修正。' },
        { h: '为什么似然只升不降', p: 'E 步和 M 步都在优化同一个下界，数学上保证每轮观测数据的似然不减。但不保证到达全局最高点。' },
        { h: '初值为什么重要', p: 'EM 容易停在局部最优。换个初始化，可能得到不同的分组结果，所以实践中常多跑几次取最好的。' }
      ],
      quiz: {
        q: 'EM 的 E 步主要在做什么？',
        options: ['更新模型参数', '估计隐变量的后验（责任度）', '计算测试误差'],
        answer: 1,
        explain: 'E 步固定当前参数，用隐变量后验作为“软分组”，M 步再据此更新参数。'
      }
    },

    hmm: {
      oneLine: 'HMM 认为你看到的活动背后，有一条看不见的天气链在变化；天气决定活动，也会自己转移。',
      analogyTitle: '看不见的天气',
      analogy: '朋友每天发“跑步/购物/打扫”的朋友圈，你据此猜他那里是晴、阴还是雨。天气看不见，但活动会透露线索。',
      mustKnow: [
        '有两层：隐藏状态（天气）和观测（活动）。',
        '两条规则：天气按转移概率变化；当前活动只由当前天气决定。',
        '求总概率用前向算法（求和），求最可能天气链用 Viterbi（取最大）。'
      ],
      symbols: [
        ['A', '状态转移矩阵：今天晴，明天各天气的概率'],
        ['B', '发射矩阵：某种天气下做某项活动的概率'],
        ['π', '初始状态概率'],
        ['α / δ', '前向概率 / Viterbi 的部分最优得分']
      ],
      labSteps: [
        '点“散步/购物/打扫”添加观测，观察格子上各状态的颜色变化。',
        '先在“前向算法”页签看 P(O|λ)，再切到 Viterbi 看最优路径。',
        '对比节点里的百分比（后验）与 Viterbi 路径：它们不是一回事。'
      ],
      notes: [
        { h: '为什么要用动态规划', p: '直接枚举所有天气链是指数级的。前向算法把“到当前时刻为止的所有路径”压成一个数，复杂度降到与序列长度成正比。' },
        { h: '求和 vs 取最大', p: '前向算法问“所有可能天气链加起来，出现这串活动的总概率是多少”；Viterbi 问“哪一条天气链最可能”。' },
        { h: '三个基本问题', p: '算概率（前向）、学参数（Baum-Welch，即 EM）、解状态（Viterbi）。这就是 HMM 的全部主线。' }
      ],
      quiz: {
        q: 'Viterbi 算法求的是？',
        options: ['观测序列的总概率', '最可能的状态序列', '模型参数'],
        answer: 1,
        explain: 'Viterbi 把求和换成取最大，找的是整条路径联合概率最大的隐藏状态序列。'
      }
    },

    crf: {
      oneLine: 'CRF 给整条标注序列打一个总分，再和所有合法序列的总分比较，挑分数最高的一条。',
      analogyTitle: '翻译整句话',
      analogy: '翻译一整句话时，你不是每个词单独打分，而是看整句是否通顺。词与词之间的搭配会影响整句得分。',
      mustKnow: [
        '每个位置有“发射特征”（这个词像什么标签），相邻位置有“转移特征”（这个标签后面能接什么标签）。',
        '所有特征加权求和，就得到一条路径的分数。',
        '用配分函数 Z 把分数变成概率；解码时用 Viterbi 找最高分路径。'
      ],
      symbols: [
        ['f(y,x)', '特征函数：描述某个标签和输入是否匹配'],
        ['w', '特征权重，由训练学到'],
        ['Z(x)', '所有合法路径的指数分数之和，用来归一化'],
        ['y | x', '给定输入序列 x 时，输出的标签序列 y']
      ],
      labSteps: [
        '先把“北京→B-LOC”拉高，看最优路径变成 B-LOC。',
        '把“B-LOC→I-LOC”拉低，观察模型是否回避 I-LOC。',
        '看节点百分比（边缘概率）和红色路径（联合最优）是否一致。'
      ],
      notes: [
        { h: '为什么不能每个词单独分类', p: '标签之间有搭配约束（I-LOC 前面通常应该是 B-LOC）。逐位置分类容易产生不合法的序列。' },
        { h: '全局归一化好在哪', p: '逐位置局部归一化会把概率“锁死”在局部，产生 label bias；CRF 只对整条路径归一化，局部证据可以互相补偿。' },
        { h: '和 HMM 的关系', p: 'HMM 是生成模型，要建模输入；CRF 是判别模型，直接建模 P(y|x)，特征可以自由设计。' }
      ],
      quiz: {
        q: 'CRF 中配分函数 Z(x) 的作用是？',
        options: ['把各条路径的分数归一化成概率', '增加合法路径的数量', '计算梯度'],
        answer: 0,
        explain: 'Z(x) 是所有合法路径指数分数之和，除以它之后，每条路径的分数才成为概率。'
      }
    },

    summary: {
      oneLine: '没有最好的模型，只有最适合当前数据、任务和代价的模型。',
      analogyTitle: '选交通工具',
      analogy: '近路走路，赶时间坐地铁，搬家具开车。不是谁最先进，而是谁最合适。模型也一样。',
      mustKnow: [
        '先看数据形态：有标签还是无标签，输出是类别、数值还是序列。',
        '再看约束：可解释性、样本量、训练和预测的成本。',
        '先跑简单基线（逻辑回归、朴素贝叶斯），再考虑复杂模型。'
      ],
      symbols: [
        ['监督', '有标准答案的学习'],
        ['无监督', '没有答案，自己找结构'],
        ['判别模型', '直接学“怎么分”'],
        ['生成模型', '先学数据怎么产生，再反推类别']
      ],
      labSteps: [
        '点“无监督”，看还剩哪些方法。',
        '点“序列”，看 HMM 和 CRF 出现。',
        '点回“全部”，把这张表当作速查卡。'
      ],
      notes: [
        { h: '三要素再复习', p: '模型（假设空间）、策略（损失与风险）、算法（怎么优化）。任何新模型都可以用这三问拆解。' },
        { h: '学习顺序建议', p: '感知机 → 逻辑回归 → 决策树 → 朴素贝叶斯 → SVM → 提升 → EM/HMM/CRF。先把线性模型和概率基础打牢，后面会轻松很多。' },
        { h: '怎么算学会', p: '能用自己的话解释它解决什么问题、假设是什么、什么时候会失败，比会背公式更重要。' }
      ],
      quiz: {
        q: '只有无标签数据时，优先考虑哪类方法？',
        options: ['监督分类', '无监督方法（如聚类、EM）', '结业测验'],
        answer: 1,
        explain: '没有标签就无法直接做监督分类；聚类和 EM 这类无监督方法才是合适的起点。'
      }
    }
  };

  /* 术语表 */
  SL.glossary = [
    { group: '数据与任务', term: '样本', en: 'sample', def: '一条记录：一个用户、一封邮件、一天的数据。', eg: '例：客户 A 的这条记录。' },
    { group: '数据与任务', term: '特征', en: 'feature', def: '描述样本的各个属性，是模型的输入。', eg: '例：面积、房龄、楼层。' },
    { group: '数据与任务', term: '标签', en: 'label', def: '我们想预测的答案。', eg: '例：房价、是否垃圾邮件。' },
    { group: '数据与任务', term: '监督学习', en: 'supervised learning', def: '训练数据带标签，目标是学会从特征到标签的映射。', eg: '例：给一堆带价格的房子，学预测房价。' },
    { group: '数据与任务', term: '无监督学习', en: 'unsupervised learning', def: '没有标签，目标是发现数据里的结构或分组。', eg: '例：把用户按行为自动分成几群。' },
    { group: '数据与任务', term: '分类', en: 'classification', def: '输出是离散类别。', eg: '例：判断邮件是垃圾还是正常。' },
    { group: '数据与任务', term: '回归', en: 'regression', def: '输出是连续数值。', eg: '例：预测明天的气温。' },
    { group: '数据与任务', term: '序列标注', en: 'sequence labeling', def: '输入输出都是序列，给每个位置打一个标签。', eg: '例：给句子里的每个词标“地名/人名/其他”。' },
    { group: '数据与任务', term: '训练集 / 测试集', en: 'train / test set', def: '前者用来学，后者用来考。考试题不能提前看。', eg: '例：80% 数据训练，20% 数据测试。' },
    { group: '模型与训练', term: '模型', en: 'model', def: '从输入到输出的规则，通常是一个带参数的函数。', eg: '例：房价 ≈ w × 面积 + b。' },
    { group: '模型与训练', term: '参数', en: 'parameter', def: '模型里可以调整的旋钮，比如权重 w 和偏置 b。', eg: '例：直线的斜率和截距。' },
    { group: '模型与训练', term: '假设空间', en: 'hypothesis space', def: '所有候选模型的集合；选模型就是在这个集合里挑一个。', eg: '例：所有直线构成一个假设空间。' },
    { group: '模型与训练', term: '损失函数', en: 'loss function', def: '给预测打分的规则，越小说明预测越准。', eg: '例：预测 320，真实 300，误差 20。' },
    { group: '模型与训练', term: '训练', en: 'training', def: '调整参数，让训练集上的损失变小。', eg: '例：不断微调 w 和 b。' },
    { group: '模型与训练', term: '梯度下降', en: 'gradient descent', def: '沿着损失下降最快的方向小步走，反复迭代。', eg: '例：下山时每一步都朝最陡的方向。' },
    { group: '模型与训练', term: '过拟合', en: 'overfitting', def: '训练集表现很好、新数据表现很差，像在背题。', eg: '例：把训练集里的噪声也学会了。' },
    { group: '模型与训练', term: '欠拟合', en: 'underfitting', def: '模型太简单，连训练集都没学好。', eg: '例：用一条直线去拟合一条明显弯曲的曲线。' },
    { group: '模型与训练', term: '正则化', en: 'regularization', def: '给复杂模型加惩罚，防止它把训练集背下来。', eg: '例：L2 正则让参数不要太大。' },
    { group: '模型与训练', term: '泛化', en: 'generalization', def: '在没见过的数据上表现好的能力，这才是学习的目标。', eg: '例：会做题，而不是背答案。' },
    { group: '概率与统计', term: '概率', en: 'probability', def: '0 到 1 之间的数，表示事情发生的可能性。', eg: '例：明天下雨的概率是 0.8。' },
    { group: '概率与统计', term: '条件概率 P(A|B)', en: 'conditional probability', def: '已知 B 发生时，A 发生的概率。', eg: '例：已知下雨，路上堵车的概率。' },
    { group: '概率与统计', term: '独立', en: 'independence', def: '一个事件发生不影响另一个事件的概率。', eg: '例：两次掷骰子的结果互相独立。' },
    { group: '概率与统计', term: '先验 / 后验', en: 'prior / posterior', def: '看数据之前的判断，和看完数据之后的更新判断。', eg: '例：先验 40% 是垃圾邮件，看到“中奖”后后验升到 99%。' },
    { group: '概率与统计', term: '似然', en: 'likelihood', def: '给定参数时，观察到当前数据的可能性。', eg: '例：如果硬币是公平的，连续 10 次正面有多不可能。' },
    { group: '概率与统计', term: '期望', en: 'expectation', def: '长期平均结果，按概率加权平均。', eg: '例：掷骰子的期望点数是 3.5。' },
    { group: '概率与统计', term: '方差', en: 'variance', def: '结果围绕平均值的波动大小。', eg: '例：成绩方差大，说明分数忽高忽低。' },
    { group: '概率与统计', term: '隐变量', en: 'latent variable', def: '数据背后看不见、但会影响观测的量。', eg: '例：每颗糖属于哪一袋。' },
    { group: '概率与统计', term: '马尔可夫性', en: 'Markov property', def: '未来只依赖现在，不依赖更早的历史。', eg: '例：明天的天气只和今天有关。' },
    { group: '概率与统计', term: 'EM 算法', en: 'EM algorithm', def: '含隐变量时，交替“猜隐变量”和“更新参数”的算法。', eg: '例：高斯混合模型的训练。' },
    { group: '几何与代数', term: '超平面', en: 'hyperplane', def: '高维空间里的“平面”；二维时就是一条直线。', eg: '例：w·x + b = 0。' },
    { group: '几何与代数', term: '内积', en: 'inner product', def: '两个向量对应相乘再相加，衡量方向有多一致。', eg: '例：x·z 越大，两个向量越同向。' },
    { group: '几何与代数', term: '核函数', en: 'kernel function', def: '不显式升维，却能直接算出高维内积的函数。', eg: '例：RBF 核 K(x,z)=exp(−γ‖x−z‖²)。' },
    { group: '几何与代数', term: '凸函数', en: 'convex function', def: '形状像碗：局部最低点就是全局最低点，优化起来很省心。', eg: '例：逻辑回归的损失是凸的。' },
    { group: '几何与代数', term: '支持向量', en: 'support vector', def: '离分类边界最近、真正决定边界的样本。', eg: '例：删掉其他样本，SVM 的解不变。' }
  ];

  /* 结业测验附加题 */
  SL.examExtra = [
    {
      q: '把经验风险最小化直接用在很大的假设空间上，最典型的风险是？',
      options: ['欠拟合', '过拟合', '梯度消失'],
      answer: 1,
      explain: '假设空间越大，越容易把训练集的噪声也拟合进去，测试误差反而上升。'
    },
    {
      q: 'k 近邻法中，k = 1 与 k = N 相比，一般会？',
      options: ['k=1 方差更大、偏差更小', 'k=1 偏差更大', '两者等价'],
      answer: 0,
      explain: '邻居越少，决策越依赖局部细节，方差大；邻居越多越平滑，偏差上升。'
    },
    {
      q: '逻辑斯谛回归的损失函数（交叉熵）对参数是？',
      options: ['非凸的，只能用 EM', '凸的，可用梯度下降或拟牛顿法', '不可导的'],
      answer: 1,
      explain: '对数似然是凹函数，取负号后为凸函数，不存在坏的局部最优。'
    },
    {
      q: '哪一对方法的关系可以概括为“生成模型 vs 判别模型”？',
      options: ['HMM vs CRF', '感知机 vs k 近邻', 'ID3 vs C4.5'],
      answer: 0,
      explain: 'HMM 建模联合分布 P(x,y)，CRF 直接建模条件分布 P(y|x)，是序列建模中生成/判别的典型对照。'
    },
    {
      q: 'SVM 对偶问题中，松弛变量上界 C 的主要作用是？',
      options: ['控制模型复杂度与容忍度，平衡间隔与误分类', '决定核函数类型', '保证数据线性可分'],
      answer: 0,
      explain: 'C 是惩罚系数：越大越不容忍间隔内样本（接近硬间隔），越小则允许更多违反间隔的样本。'
    },
    {
      q: 'EM 算法可以应用到 HMM 的参数学习，是因为？',
      options: ['HMM 的隐状态等价于隐变量，Baum-Welch 就是 EM', 'HMM 是判别模型', 'Viterbi 算法需要 EM 初始化'],
      answer: 0,
      explain: '在 HMM 中隐状态序列不可观测，Baum-Welch 用 E 步的 γ、ξ 作期望计数、M 步更新参数，正是 EM 框架。'
    }
  ];
})();
