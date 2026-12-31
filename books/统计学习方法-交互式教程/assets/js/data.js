/* 统计学习方法 · 交互式教程
 * 全书内容数据：章节正文、交互实验占位、自测题
 */
(function () {
  'use strict';
  const SL = window.SL;

  SL.book = {
      "title": "统计学习方法",
      "subtitle": "从公式到直觉的十二堂交互课",
      "author": "李航",
      "edition": "第 2 版",
      "parts": [
          {
              "key": "基础篇",
              "range": "01 – 03",
              "desc": "建立监督学习的语言：模型、策略、算法"
          },
          {
              "key": "方法篇",
              "range": "04 – 08",
              "desc": "分类与回归的主力模型"
          },
          {
              "key": "进阶篇",
              "range": "09 – 11",
              "desc": "含隐变量与序列结构的概率模型"
          },
          {
              "key": "总结篇",
              "range": "12",
              "desc": "把方法放回地图里看"
          }
      ]
  };

  SL.chapters = [
    /* ================= 01 ================= */
    {
      n: 1,
      id: "intro",
      part: "基础篇",
      title: "统计学习概论",
      en: "Statistical Learning",
      short: "模型、策略、算法三要素，经验风险与结构风险，过拟合与评估。",
      tags: ["三要素", "风险最小化", "过拟合"],
      minutes: 16,
      labName: "过拟合观察台",
      body: String.raw`<p class="chapter-lede">把过拟合观察台的阶数 d 从 1 拖到 11：训练误差一路下降，测试误差却先降后升；再把 λ 调大，高次模型的尖峰被压平。训练误差低到 0，为什么反而不是好事？一条样本均值与期望之间的差距，怎样被模型复杂度放大成过拟合？</p>
<p>统计学习研究的是：<strong>如何从数据中归纳出规律，并用它做预测</strong>。当输入是特征向量 \(x\)、输出是标签 \(y\) 时，就是监督学习；学习系统由三样东西组成——模型，是候选函数的集合 \(\mathcal{F}\)，也就是假设空间；策略，是衡量模型好坏的风险准则；算法，是求解最优化问题的步骤。先拖一下阶数 d，看“学过头”长什么样，再回来给这三样东西填上定义。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认 <b>d = 5</b>、<b>λ = 0.001</b> 时的训练误差与测试误差读数。先猜：把 d 从 5 推到 <b>11</b>，训练误差与测试误差各往哪走？把 λ 从 0.001 拉大，测试误差会改善还是变差？先记下预测，再拖滑杆与点「重新采样噪声」核对。</p>
</div>

<div class="lab" data-demo="overview" data-kicker="LAB 01" data-title="过拟合观察台：多项式阶数与泛化误差" data-prompt="先猜：把阶数 d 从 1 拖到 11，训练误差会一直降，测试误差是先降后升还是一直降？写下猜测再拖滑杆；然后把 λ 调大，看高次模型的尖峰能否被压平。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">训练误差降到零，测试误差却先降后升；选模型要看泛化。</p></div>

<h2><span class="h-num">1.1</span>监督学习的三要素：从观察台的读数说起</h2>
<p>回到刚才的观察台：d 从 1 拖到 11，训练误差读数一路下降，测试误差先降后升，诊断在「高偏差 · 欠拟合」与「高方差 · 过拟合」之间切换；把 L2 正则 λ 往右推，高次模型的尖峰被压平，两条误差的差距收窄。换一条噪声样本重采样，最优的 d 还可能挪动一两个档位。</p>
<p>两套误差的分离不能只怪优化没做好。经验风险只是样本均值，它和真实期望风险之间隔着估计误差；同一个训练集上可以选出训练误差最低的函数，可它换一批样本就未必好——模型越复杂，可供挑选的假设越多，这份估计误差就越容易被放大。</p>

<p>训练数据 \(T=\{(x_1,y_1),\dots,(x_N,y_N)\}\) 被看作从联合分布 \(P(X,Y)\) 独立同分布地采样得到。学习的目标是找到假设空间 \(\mathcal{F}\) 中泛化能力最好的模型 \(f\)，而非记住训练集。</p>

<div class="card-grid card-grid--three">
  <div class="mini-card"><h4>模型</h4><p>假设空间 \(\mathcal{F}\)：是全体线性函数，还是全体决策树？这决定了模型能表达什么。</p></div>
  <div class="mini-card"><h4>策略</h4><p>按什么标准挑模型：经验风险最小、结构风险最小，还是极大似然？</p></div>
  <div class="mini-card"><h4>算法</h4><p>如何求解最优化问题：梯度下降、SMO、EM、动态规划？</p></div>
</div>

<p>给定损失函数 \(L(y,f(x))\)，模型在真实分布上的平均损失称为<strong>期望风险</strong>：</p>
<div class="formula"><div class="formula-body">\[ R_{\exp}(f)=\mathbb{E}_{P}\big[L(Y,f(X))\big]=\int_{\mathcal{X}\times\mathcal{Y}} L(y,f(x))\,P(x,y)\,\mathrm{d}x\,\mathrm{d}y \]</div><span class="formula-label">式 1.1</span></div>

<p>真实分布 \(P\) 不知道，于是用训练集上的平均损失替代：</p>
<div class="formula"><div class="formula-body">\[ R_{\mathrm{emp}}(f)=\frac{1}{N}\sum_{i=1}^{N}L\big(y_i,f(x_i)\big) \]</div><span class="formula-label">式 1.2</span></div>

<aside class="callout callout--key"><span class="callout-label">关键区分</span><p>经验风险最小（ERM）在假设空间足够大时可能选出训练误差为零、但测试误差很差的模型。原因在于<strong>用样本均值估计期望本身有误差</strong>，且这个误差随模型复杂度放大；优化算法本身并没有算错。</p></aside>

<h2><span class="h-num">1.2</span>结构风险、正则化与模型评估</h2>
<p>为复杂度付出代价，就得到结构风险最小化：在经验风险之外加上惩罚项 \(\lambda J(f)\)。\(J(f)\) 越大表示模型越复杂，\(\lambda\) 控制惩罚的轻重，二者一起把“拟合得好”和“够简单”折中成一个目标：</p>
<div class="formula"><div class="formula-body">\[ R_{\mathrm{srm}}(f)=\frac{1}{N}\sum_{i=1}^{N}L\big(y_i,f(x_i)\big)+\lambda J(f),\qquad \lambda\ge 0 \]</div><span class="formula-label">式 1.3</span></div>
<p>\(J(f)\) 衡量模型复杂度，\(\lambda\) 是折扣系数。L2 正则、L1 正则、决策树的叶节点数惩罚，都是这个思想的不同实现。</p>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>经验风险最小化只保证训练集拟合；结构风险最小化在经验风险之外加上复杂度惩罚 \(\lambda J(f)\)，用可计算的泛化上界约束模型选择。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 1 章关于经验风险、结构风险与泛化误差上界的论述整理，非逐字引文；本页观察台为简化演示，数据由合成函数加噪声生成。</p>

<div class="reveal"><summary>泛化误差上界长什么样？</summary>
<div><p>对于大小为 \(d\) 的有限假设空间，以至少 \(1-\delta\) 的概率，任意 \(f\in\mathcal{F}\) 满足</p>
\[ R(f)\le R_{\mathrm{emp}}(f)+\sqrt{\frac{\log d+\log(1/\delta)}{2N}}. \]
<p>它把泛化误差拆成“经验误差 + 复杂度项”：样本量 \(N\) 越大、假设空间越小，第二项越小。这解释了为什么奥卡姆剃刀是统计上的保守选择，而非审美偏好。</p></div></div>

<p>把数据分为训练集与测试集；数据紧张时用 \(k\) 折交叉验证重复“划分—训练—验证”。比较模型时，泛化误差的估计比训练误差可靠得多。</p>
<div class="card-grid">
  <div class="mini-card"><h4>训练误差</h4><p>乐观，反映拟合能力上限，不能用于选模型。</p></div>
  <div class="mini-card"><h4>测试误差</h4><p>对未知数据预测能力的估计，是选模型的依据。</p></div>
</div>

<h2><span class="h-num">1.3</span>生成模型与判别模型</h2>
<p>监督学习可以按“学谁的分布”分成两派：</p>
<div class="table-wrap"><table class="data-table">
<thead><tr><th></th><th>生成模型</th><th>判别模型</th></tr></thead>
<tbody>
<tr><td><strong>学什么</strong></td><td>联合分布 \(P(X,Y)\)，再用贝叶斯公式求 \(P(Y|X)\)</td><td>直接学决策函数 \(f(X)\) 或条件分布 \(P(Y|X)\)</td></tr>
<tr><td><strong>代表</strong></td><td>朴素贝叶斯、隐马尔可夫模型、高斯混合</td><td>感知机、k 近邻、决策树、逻辑斯谛回归、SVM、提升方法、条件随机场</td></tr>
<tr><td><strong>特点</strong></td><td>能生成样本，收敛更快，但需要更强的分布假设</td><td>通常更准、更直接，但依赖函数形式与优化</td></tr>
</tbody></table></div>

<h2><span class="h-num">1.4</span>全书地图</h2>
<p>监督学习按输出空间可分为四类，本书的模型大多落在前三类：</p>
<ol class="step-list">
<li><strong>分类问题</strong><span>输出离散类别：感知机、k 近邻、朴素贝叶斯、决策树、逻辑斯谛回归、SVM、提升方法。</span></li>
<li><strong>标注问题</strong><span>输入输出都是序列：隐马尔可夫模型、条件随机场。</span></li>
<li><strong>回归问题</strong><span>输出连续值：回归树、提升树、逻辑斯谛回归的连续推广。</span></li>
<li><strong>无监督问题</strong><span>没有标签，如聚类：EM 算法与高斯混合模型。</span></li>
</ol>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 单次测试误差最低的阶数，能信吗</span>
  <p><b>情形：</b>设想你在过拟合观察台连点五次「重新采样噪声」：每次测试误差最低的阶数在 3、5、9、11 之间跳，最低值彼此相差不到 0.01；而 11 阶模型的训练误差每次都贴近 0。</p>
  <p><b>难点：</b>只看一次划分，测试误差最低点本身带着抽样随机性；选 11 阶怕过拟合，选 3 阶又可能欠拟合，单次最低分不足以定案。两条标准在这里拉扯：训练集上越复杂越拟合，独立测试集上却要拿方差换偏差。</p>
  <p><b>怎样判断：</b>把选择标准从「单次最低」换成「交叉验证均值 ± 标准误」，或采用一倍标准误内选最简模型的规则；同时报告重采样下最优阶数的波动范围，并检查 λ 正则化路径能否让选择变稳。可以这样检验：别用一次测试集的最低点给复杂度盖章，也别因为曲线抖就放弃验证、只凭训练误差挑模型。</p>
</div>

<div class="takeaway"><p>统计学习 = <strong>在假设空间里</strong>，<strong>按风险准则</strong>，<strong>用算法</strong>找泛化最好的模型。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 1 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下一次你亲手拖出的过拟合读数，以及下一次准备怎样确认模型选择不是偶然。</p>
  <textarea class="memo" data-refit-note="ch01" rows="4" aria-label="第 1 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch01">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>\(d=11\)、λ=0.001 时训练误差接近 0，测试误差比 d=5 时更高；把 λ 拉大后拟合曲线变平，测试误差回落。下一步用「重新采样噪声」连跑三次，看最优 d 是否总在同一个值；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>模型太复杂会过拟合，所以要用结构风险最小化和正则化。</p><p class="ne-why">病在哪：只有结论，没写你拖过哪个 d 与 λ、看到哪两个误差读数，也没定下一次验证与回看的时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "训练误差降到 0 但测试误差很高，最可能的原因是？",
                      "options": [
                              "学习率太大导致优化不收敛，参数在最优解附近来回震荡",
                              "模型复杂度超出数据所能支撑的规模，把训练集噪声也背了进去",
                              "测试集与训练集来自同一个分布，所以测试误差本应高于训练误差",
                              "损失函数选错了，换成 0-1 损失就能消除训练与测试的差距"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把训练误差为 0、测试误差高当成优化没调好，想靠调小学习率或换损失函数解决。</span><span class=\"ex-step\"><b>判准｜</b>训练误差是经验风险，测试误差估计泛化误差。样本量 \\(N\\) 固定时，模型越复杂、假设空间越大，用样本均值估计期望的误差随复杂度放大；把训练噪声也拟合进去，训练误差降到 0，测试误差反而上升。</span><span class=\"ex-step\"><b>回看｜</b>在过拟合观察台把 \\(d\\) 从 5 拖到 11：训练误差读数趋近 0，测试误差读数掉头上升，诊断切到「高方差 · 过拟合」；把 λ 调大后测试误差才回落。</span>"
              },
              {
                      "q": "结构风险最小化相比经验风险最小化，多做了什么？",
                      "options": [
                              "在经验风险外加复杂度惩罚 λJ(f)，权衡拟合与泛化",
                              "不再使用训练数据，只根据先验知识直接指定模型参数与复杂度",
                              "把损失函数从平方损失换成 0-1 损失，使训练误差的估计更乐观",
                              "先让训练误差降到零，再用测试集反复调参直到测试误差最低"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把结构风险最小化当成换损失函数或换训练集，忘了它改的是「选模型的标准」。</span><span class=\"ex-step\"><b>判准｜</b>结构风险 = 经验风险 + \\(\\lambda J(f)\\)。\\(J(f)\\) 衡量模型复杂度（L2/L1 范数、叶节点数等），λ 控制惩罚强度；它对应泛化误差上界里随复杂度增大的那一项，用正则化把模型往简单处拉。</span><span class=\"ex-step\"><b>回看｜</b>在观察台把 λ 从 0.001 往右推：高次模型的红色拟合曲线被压平，泛化差距读数缩小；但 λ 太大时训练误差与测试误差会一起升高，诊断转向高偏差。</span>"
              }
      ]
    },

    /* ================= 02 ================= */
    {
      n: 2,
      id: "perceptron",
      part: "基础篇",
      title: "感知机",
      en: "Perceptron",
      short: "最简单的线性分类模型：误分类驱动的随机梯度下降，对偶形式与收敛性。",
      tags: ["线性分类", "误分类驱动", "对偶形式"],
      minutes: 15,
      labName: "感知机学习算法",
      body: String.raw`<p class="chapter-lede">先点一次「单步更新」：被选中的误分类点把超平面往自己该在的一侧推；切到对偶形式，样本旁出现 α 计数；再点「自动训练」，迭代与误分类读数降到 0。数据线性可分时，感知机为什么一定停得下来？停下来的那条线，又为什么换一组初始值就换一条？</p>
<p>感知机（perceptron）是 1957 年由 Rosenblatt 提出的线性分类模型，也是神经网络的起点。它只做一件朴素的事：<strong>找到一张把两类点分开的超平面</strong>。先用实验看清“误分类就改直线”这件小事，再回到模型、策略、算法三件套。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认数据与当前超平面，记下迭代与误分类读数。先猜：点一次「单步更新」后，误分类数会增加、不变还是减少？把学习率 η 调大或调小，收敛会更快还是震荡？切到「对偶形式」后，猜哪些样本旁的 α 计数涨得最快？写下预测，再动手核对。</p>
</div>

<div class="lab" data-demo="perceptron" data-kicker="LAB 02" data-title="感知机学习算法：单步更新与对偶形式" data-prompt="先猜：点一次「单步更新」，被选中的误分类点会把超平面往哪边推？连点几次，猜迭代几轮后误分类读数能降到 0？再切到「对偶形式」，猜 α 计数在哪些样本旁涨得最快？最后点「自动训练」核对。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">误分类点逼着超平面转向；线性可分时必停，停在哪条线看初值。</p></div>

<h2><span class="h-num">2.1</span>模型：一条分界线，与每次改动的一小步</h2>
<p>回头看刚才的实验：每点一次「单步更新」，只挑一个被分错的点，超平面就朝它被分错的方向挪动，状态栏的误分类读数随之下降；点「自动训练」，迭代读数上升后停住，状态变为「已收敛」。切到「对偶形式」，样本旁出现 α 计数：被反复误判的点，α<sub>i</sub> 越积越大。</p>
<p>整个过程只用到一个局部规则：误分类就按 η y<sub>i</sub>x<sub>i</sub> 改权重。这个规则收敛到什么程度、又缺了什么，正是这一章要拆开的两件事。</p>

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

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>感知机是线性分类模型：策略为误分类点到超平面的距离之和最小，算法为随机梯度下降。数据线性可分时有限步收敛，但解依赖初值与更新顺序，并不唯一。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 2 章感知机的模型、策略、算法与 Novikoff 收敛定理整理，非逐字引文；本页实验为简化演示，点集与更新过程由页面实时计算。</p>

<aside class="callout callout--key"><span class="callout-label">收敛定理（Novikoff）</span><p>若训练集线性可分，存在 \(\gamma>0\) 与 \(\|w_{\mathrm{opt}}\|=1\) 使 \(y_i(w_{\mathrm{opt}}\cdot x_i+b_{\mathrm{opt}})\ge\gamma\)，且 \(\|x_i\|\le R\)，则误分类次数 \(k\) 满足 \(k\le (R/\gamma)^2\)。算法必定在有限步内停下——但停下时得到的解<strong>不唯一</strong>，取决于初始值与更新顺序。</p></aside>

<div class="callout callout--warn"><span class="callout-label">注意</span><p>数据不可分时，感知机算法会一直震荡，不会收敛：误分类点数不会降到零，迭代在边界附近来回摆动。这正是后来最大间隔与软间隔 SVM 要解决的问题——前者在两个可分的超平面里挑离两类都最远的那个，后者用松弛变量 \(\xi_i\) 与惩罚 \(C\) 允许少量点越界，两者都要求解一个有明确目标函数的最优化问题。</p></div>

<h2><span class="h-num">2.4</span>对偶形式：用样本的内积看问题</h2>
<p>设初始 \(w=0,b=0\)，每次更新都在累加样本。若第 \(i\) 个样本共被更新 \(n_i\) 次，取 \(\alpha_i=\eta n_i\)，则</p>
<div class="formula"><div class="formula-body">\[ w=\sum_{i=1}^{N}\alpha_i y_i x_i,\qquad b=\sum_{i=1}^{N}\alpha_i y_i \]</div><span class="formula-label">式 2.4</span></div>
<p>判断误分类只需计算 \(y_j\big(\sum_i \alpha_i y_i (x_i\cdot x_j)+b\big)\)。把训练样本两两内积预先算成 <strong>Gram 矩阵</strong> \(G=[x_i\cdot x_j]\)，每次更新只需查表与累加；权重向量的范数随样本线性组合增长，后来 SVM 的对偶形式与核技巧正是从这里长出来的。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 两条都收敛的直线，该选哪条</span>
  <p><b>情形：</b>设想同一组线性可分数据，换一次初始权重或打乱样本顺序，感知机收敛到两条不同的分离直线：它们在训练集上都是 4/4 正确，但留出的验证集上一条错 1 个、一条错 5 个。</p>
  <p><b>难点：</b>Novikoff 定理只承诺「有限步停住」，没有承诺「停在最好的那条」。感知机经验风险为 0 的解有一整片，解不唯一是模型的性质，不是代码写错；可如果只看训练误差，两条线无从区分。</p>
  <p><b>怎样判断：</b>若任务只要求把训练集分开，任何收敛解都合格；若要泛化，就得在验证集上比较，或换一个带间隔准则的目标（硬间隔 SVM 选离两类都最远的超平面），让解唯一且对边界更稳健。可以这样检验：先记录初值与更新顺序，重跑几次看解是否稳定；不要拿一次收敛的直线当唯一答案，也别把「训练误差为 0」说成「泛化已解决」。</p>
</div>

<div class="takeaway"><p>感知机 = <strong>线性模型</strong> + <strong>误分类距离损失</strong> + <strong>随机梯度下降</strong>。简单、可收敛，但解不唯一。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 2 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下一次你亲手推过的超平面：从哪一步到哪一步、误分类读数怎么变，以及下次怎样确认解不是偶然。</p>
  <textarea class="memo" data-refit-note="ch02" rows="4" aria-label="第 2 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch02">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>线性可分数据上点「自动训练」，迭代 6 次后状态显示已收敛、误分类为 0；点「重置」重跑，收敛到的是另一条角度略不同的直线，验证集准确率也不同。下一步切到对偶形式记下 α 最大的两个样本，再对照 SVM 的间隔；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>感知机用随机梯度下降，只对误分类点更新，线性可分时收敛但解不唯一。</p><p class="ne-why">病在哪：背出了三条结论，没写你点过什么、迭代与误分类读数如何变，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "感知机更新规则 \\(w\\leftarrow w+\\eta y_i x_i\\) 中，选中的点 \\(x_i\\) 满足什么条件？",
                      "options": [
                              "当前被超平面误分类的样本，满足 yᵢ(w·xᵢ+b)≤0",
                              "离当前超平面最远的那些样本，对损失贡献最大，应优先更新",
                              "所有负类样本，因为它们的标签为 \\(-1\\)，不会产生梯度贡献",
                              "所有标签为 \\(+1\\) 的正类样本，更新时只朝正类一侧推动"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>以为感知机按距离最远、按类别或按历史错误次数挑点，把随机梯度下降的触发条件记混。</span><span class=\"ex-step\"><b>判准｜</b>损失 \\(L(w,b)=-\\sum_{x_i\\in M}y_i(w\\cdot x_i+b)\\) 只对误分类点求和；正确分类点损失为 0，不产生梯度。随机梯度下降每步只取一个误分类点，沿负梯度更新 \\(w\\leftarrow w+\\eta y_i x_i\\)、\\(b\\leftarrow b+\\eta y_i\\)，前提是 \\(y_i(w\\cdot x_i+b)\\le 0\\)。</span><span class=\"ex-step\"><b>回看｜</b>在感知机实验点「单步更新」：被选中的点一定落在当前超平面错误的一侧；切到对偶形式，每更新一次，该样本的 α<sub>i</sub> 加 η。把学习率拖大或拖小，看误分类读数下降速度怎么变。</span>"
              },
              {
                      "q": "关于感知机的收敛性，正确的是？",
                      "options": [
                              "只要学习率取 1，任何数据都能在有限步内收敛且解唯一",
                              "数据线性可分时有限步收敛，并且最终得到的直线由数据唯一决定",
                              "数据线性可分时有限步收敛，但解不唯一，取决于初值与更新顺序",
                              "数据线性不可分时也会收敛，只是收敛速度变慢、间隔变窄"
                      ],
                      "answer": 2,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把「收敛」读成「解唯一」或「任何数据都收敛」，忽略线性可分前提与初值依赖。</span><span class=\"ex-step\"><b>判准｜</b>Novikoff 定理：若存在单位向量 \\(w_{\\mathrm{opt}}\\) 使 \\(y_i(w_{\\mathrm{opt}}\\cdot x_i+b_{\\mathrm{opt}})\\ge\\gamma>0\\) 且 \\(\\|x_i\\|\\le R\\)，误分类次数 \\(k\\le(R/\\gamma)^2\\)，因此线性可分时有限步停住。但感知机只要求经验风险为 0，任一分离超平面都可能是终点；初值与样本顺序不同，终点就不同；数据不可分时会一直震荡。</span><span class=\"ex-step\"><b>回看｜</b>在实验里点「自动训练」到状态显示「已收敛」，记下超平面位置；点「重置」或换学习率后重跑，看终点是否移动；再对照第 7 章最大间隔 SVM，问为什么需要唯一解。</span>"
              }
      ]
    },

    /* ================= 03 ================= */
    {
      n: 3,
      id: "knn",
      part: "基础篇",
      title: "k 近邻法",
      en: "k-Nearest Neighbors",
      short: "不训练模型，只按邻居投票：距离度量、k 的选择与 kd 树加速。",
      tags: ["非参数方法", "距离度量", "kd 树"],
      minutes: 14,
      labName: "k 与决策区域",
      body: String.raw`<p class="chapter-lede">在 k 近邻实验里把 k 从 1 拉到 15：k 小时决策区域破碎、边界追着每个点跑；k 大时区域被抹平，异类点也被卷进多数票。留一法误差读数会先降后升。邻居数到底在权衡什么？为什么仅凭最近邻投票，错误率也至多是贝叶斯最优的两倍？</p>
<p>k 近邻法（k-NN）几乎不“学习”：把训练集存下来，新样本来了就找最近的 \(k\) 个邻居投票。<strong>模型即数据本身</strong>，这被称为懒惰学习（lazy learning）。先拖两下滑杆看清“邻居数”带来的边界变化，再回到公式。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先保持默认样本、<b>k = 1</b> 与欧氏距离，记下留一法误差与决策区域形状。先猜：把 k 拖到 <b>15</b>，边界会更破碎还是更平滑，留一法误差会升还是降？再切到「曼哈顿距离」与「1/距离 加权」，猜哪些区域的预测会翻转？最后点「清空重来」后添一个离群点，看 k=1 与 k=9 谁被它带偏。</p>
</div>

<div class="lab" data-demo="knn" data-kicker="LAB 03" data-title="决策区域实验：k、距离度量与投票权重" data-prompt="先猜：把 k 从 1 拉到 15，决策区域会更破碎还是更平滑？留一法误差会一直降、一直升，还是先降后升？切到「曼哈顿距离」与「1/距离 加权」，猜哪些点的预测会翻转？写下猜测，再拖动滑杆与悬停画布核对。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">k 小追噪声，k 大抹边界；距离与票权决定区域形状。</p></div>

<h2><span class="h-num">3.1</span>模型与决策规则：边界为什么这个样子</h2>
<p>回到刚才的实验：k 从 1 往 15 拉，k=1 时决策区域被每个样本切成碎片，边界追着噪声跑；k 增大后区域变平滑，留一法误差读数先降后升。悬停画布任一点，状态栏给出预测类别、置信度与最近邻距离；切到曼哈顿距离或 1/距离加权，边界形状随之改变。</p>
<p>所有变化都来自两个选择：用什么距离量、听几个邻居的票。前者决定“谁算邻居”，后者决定“邻居们怎样投票”，背后是偏差-方差与渐近误差上界两笔账。</p>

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
<p>维度很高时 kd 树的剪枝几乎失效：高维空间里样本越来越稀，最近邻与最远邻的距离趋于相等，切分平面两侧都可能藏着更近的点，此时更适合用球树或近似最近邻方法。</p>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>k 近邻没有训练阶段，模型就是训练集；它用距离度量与多数表决逼近贝叶斯决策。Cover–Hart 上界说明最近邻错误率至多为最优的两倍，而 kd 树把邻居搜索从线性扫描降到对数级。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 3 章 k 近邻法、Cover–Hart 误差上界与 kd 树算法整理，非逐字引文；本页实验为简化演示，数据点由页面生成。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 九成样本是一类，准确率还说明什么</span>
  <p><b>情形：</b>设想一个二分类数据集，A 类占 90%、B 类占 10%。k=5 的等权投票把几乎整个画布都划给 A 类，整体准确率仍有 90%，但 B 类召回率接近 0；把投票改成 1/距离加权、k 降到 3，B 类召回上来了，整体准确率却掉了两个点。</p>
  <p><b>难点：</b>「准确率高」与「少数类识别得出来」是两个目标。k 变大能压低方差，却会把少数类淹没在多数票里；k 变小能保住局部边界，却对噪声与采样偏差更敏感。留一法给出的总体误差读数，无法单独告诉你少数类正在被牺牲。</p>
  <p><b>怎样判断：</b>先问任务代价：漏掉 B 类和误报 A 类哪个更贵？再按类别分别报告召回与精确率、看混淆矩阵，必要时用加权投票、距离加权或分层抽样。可以这样检验：不要只报一个总体准确率就宣布 k 选好了，也不要为了少数类召回把噪声全放进来；把 k、距离度量、票权与分类阈值一起写进验证方案。</p>
</div>

<div class="takeaway"><p>k 近邻 = <strong>距离度量 + 多数表决</strong>。没有训练阶段，但预测代价高；kd 树用空间划分把它降下来。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 3 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你拖过的 k、读到的留一法误差与边界形状，再写清下次准备用哪组验证指标确认 k。</p>
  <textarea class="memo" data-refit-note="ch03" rows="4" aria-label="第 3 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch03">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>k=1 时边界追着每个点跑，留一法误差偏高；拖到 k=5 附近误差最低，k=15 时边界被抹平、误差又回升。切到 1/距离加权后，靠近边界的 B 类点预测翻转。下一步清空重来添一个离群点，看 k=1 与 k=9 谁被带偏；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>k 太小会过拟合，k 太大欠拟合，所以 k 要选合适的，距离也很重要。</p><p class="ne-why">病在哪：只有一般原则，没写你拖到哪一档、留一法误差怎么变、哪个点的预测翻转，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "把 k 从 1 增加到 15，决策边界通常会怎样变化？",
                      "options": [
                              "边界更破碎，能拟合更多局部噪声，方差随之变大",
                              "边界更平滑，方差减小，但偏差可能增大",
                              "完全不变，因为 k 只改变搜索邻居所需的时间",
                              "先变得更破碎；超过某个 k 后突然变成一条直线"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 k 当成搜索速度的开关，或者以为 k 越大越能贴合训练样本；这恰好把偏差与方差的方向弄反了。</span><span class=\"ex-step\"><b>判准｜</b>k 越大，参与投票的邻域越大，决策边界被更多样本平均，方差减小、对噪声更稳健；但邻域里会卷入更远的异类点，偏差上升。k 越小越贴近局部样本，边界破碎、方差大。</span><span class=\"ex-step\"><b>回看｜</b>在 k 近邻实验里把 k 从 1 拖到 15：k=1 时边界碎片化，k=15 时边界被抹平；对照留一法误差读数，看它随 k 先降后升，而不是单调下降。</span>"
              },
              {
                      "q": "kd 树在什么情况下加速效果最差？",
                      "options": [
                              "样本量很大、特征维度也很高，距离区分度下降",
                              "样本只有一维，并且各维特征的取值分布比较均匀",
                              "数据线性可分，两类样本之间的间隔很宽",
                              "k 取 1，并且使用欧氏距离做等权投票"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>以为 kd 树只在低维或小样本上才有效，或者把它与「数据是否线性可分」「k 取多少」绑在一起。</span><span class=\"ex-step\"><b>判准｜</b>kd 树靠「目标点到切分平面的距离小于当前最近距离才回溯另一侧」来剪枝。维度升高后，点与点之间的距离越来越集中，切分平面两侧都可能藏着更近邻，剪枝几乎失效，复杂度退化为接近线性扫描，这是维度灾难的典型表现。</span><span class=\"ex-step\"><b>回看｜</b>回看 3.2 节的递推与实验里的决策区域：k 与距离度量改变的是预测结果，kd 树的回溯剪枝决定的是搜索代价；当维数升高，同一套回溯规则的收益被距离集中吞掉。</span>"
              }
      ]
    },

    /* ================= 04 ================= */
    {
      n: 4,
      id: "naivebayes",
      part: "方法篇",
      title: "朴素贝叶斯法",
      en: "Naive Bayes",
      short: "用条件独立假设把联合分布拆开：生成模型、极大似然与拉普拉斯平滑。",
      tags: ["生成模型", "贝叶斯公式", "平滑"],
      minutes: 15,
      labName: "垃圾邮件分类器",
      body: String.raw`<p class="chapter-lede">朴素贝叶斯实验里，选「正常邮件」预设后验倒向 ham；点上「免费」「中奖」几个词，对数似然比一根根偏向 spam；把 α 拖到 0，某词在 spam 从未出现，后验立刻被判成 0 或 1。条件独立明明粗糙，为什么又快又稳？零计数为何要用平滑补救？</p>
<p>朴素贝叶斯是一类<strong>生成模型</strong>：先学 \(P(X,Y)\)，再用贝叶斯公式算 \(P(Y|X)\)。它的“朴素”之处在于一个很强的假设——<strong>特征在给定类别下条件独立</strong>。先往邮件里点几个词看看后验怎么动，再回来拆这个假设。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先选「正常邮件」预设，记下后验读数，再猜：往邮件里加入「免费」「中奖」「优惠」后，后验会越过 50% 吗？把平滑参数 α 拖到 <b>0</b>，猜 log 后验会变成多少？最后切回 α = 1 并拖大 α，猜后验是更像先验，还是更像单个词的证据？写下预测，再点词与拖滑杆核对。</p>
</div>

<div class="lab" data-demo="naivebayes" data-kicker="LAB 04" data-title="垃圾邮件分类器：对数似然比与平滑" data-prompt="先选「垃圾邮件」或「模糊边界」预设，记下后验与 log 后验读数。先猜：再点一个红色词（如「免费」），后验会升还是会降？把 α 拖到 0，猜哪个词会让 log 后验直接变成 −∞？再点「正常邮件」预设，猜先验与似然谁把结果拉回 ham。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">词证按对数似然比累加；α=0 遇未登录词即判零，平滑把后验拉回。</p></div>

<h2><span class="h-num">4.1</span>学习与分类：后验是怎么累出来的</h2>
<p>回到刚才的实验：选「正常邮件」预设，后验判为 ham；点「免费」「中奖」「点击」加入邮件，每个词的对数似然比依次画出，红色条越多、后验越偏向 spam。把 α 从默认值拖到 0：只要选中词在某一类里计数为 0，那条 log 后验直接变成 −∞，零概率陷阱出现。</p>
<p>整个分类器只有两步：用贝叶斯公式把先验与似然乘起来，再用条件独立假设把似然拆成每个词的乘积。乘积让连乘变成对数上的连加，也意味着某个词计数为 0 就能一票否决整类——便利与代价都写在实验读数里。</p>

<p>由条件独立假设，后验概率可以拆成乘积：</p>
<div class="formula"><div class="formula-body">\[ P(Y=c_k\mid X=x)=\frac{P(Y=c_k)\prod_{j=1}^{n}P(X^{(j)}=x^{(j)}\mid Y=c_k)}{\sum_{l}P(Y=c_l)\prod_{j=1}^{n}P(X^{(j)}=x^{(j)}\mid Y=c_l)} \]</div><span class="formula-label">式 4.1</span></div>
<p>分母对所有类别相同，于是分类规则只取分子最大者。取对数后，连乘变成连加，避免数值下溢：</p>
<div class="formula"><div class="formula-body">\[ y=\arg\max_{c_k}\Big[\log P(Y=c_k)+\sum_{j=1}^{n}\log P(X^{(j)}=x^{(j)}\mid Y=c_k)\Big] \]</div><span class="formula-label">式 4.2</span></div>
<p>可以证明：<strong>后验概率最大化等价于 0-1 损失下的期望风险最小化</strong>。</p>

<h2><span class="h-num">4.2</span>极大似然估计与零概率陷阱</h2>
<p>极大似然直接用频率估计：</p>
<div class="formula"><div class="formula-body">\[ P(X^{(j)}=a_{jl}\mid Y=c_k)=\frac{\sum_{i=1}^{N}I(x_i^{(j)}=a_{jl},\,y_i=c_k)}{\sum_{i=1}^{N}I(y_i=c_k)} \]</div><span class="formula-label">式 4.3</span></div>
<p>问题在于：若某个特征值从未在某个类别中出现，分子为 0，整个乘积被判成 0——<strong>零概率陷阱</strong>。</p>
<h2><span class="h-num">4.3</span>贝叶斯估计与拉普拉斯平滑：给零计数留后路</h2>
<p>贝叶斯估计在每个计数上加 \(\lambda>0\)（常取 1，即拉普拉斯平滑）：</p>
<div class="formula"><div class="formula-body">\[ P_\lambda(X^{(j)}=a_{jl}\mid Y=c_k)=\frac{\sum_i I(\cdot)+\lambda}{\sum_i I(y_i=c_k)+S_j\lambda} \]</div><span class="formula-label">式 4.4</span></div>
<p>从贝叶斯视角看，这相当于给参数加了 Dirichlet 先验：\(\lambda\) 是每个取值的“虚拟计数”，\(\lambda\to 0\) 退化为极大似然，\(\lambda\) 越大条件分布越接近均匀。</p>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>朴素贝叶斯用条件独立假设把联合似然拆成乘积，后验最大化等价于 0-1 损失下经验风险最小化；平滑给每个计数加 λ，把零概率陷阱变成可控的先验修正。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 4 章朴素贝叶斯法的学习与分类、贝叶斯估计整理，非逐字引文；本页实验为简化演示，语料与词表为页面内置的小样本。</p>

<aside class="callout callout--teal"><span class="callout-label">与逻辑斯谛回归的关系</span><p>朴素贝叶斯假设的模型族是逻辑斯谛回归的子集：条件独立会给线性判别函数“戴上参数约束”。所以 NB 参数少、收敛快，但假设不成立时误差更大；LR 更灵活，需要更多数据。</p></aside>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 两个词总一起出现，后验还能当概率读吗</span>
  <p><b>情形：</b>设想垃圾邮件的词表里，「免费」和「中奖」几乎总是成对出现。朴素贝叶斯把二者当作独立证据，各自贡献一份对数似然比，后验迅速被推到 99% 以上；可若只保留其中一个词，后验会明显回落。</p>
  <p><b>难点：</b>条件独立假设在这里被违背，重复计票让后验概率过度自信。但分类边界未必立刻错：只要 spam 一侧的总分仍高于 ham，分类结果照样稳定；可如果要把 99% 当作「校准后的概率」去设阈值、算期望损失，就会出问题。</p>
  <p><b>怎样判断：</b>把「分类决策」与「概率校准」分开评估：排序与分类看混淆矩阵，概率质量看校准曲线或对数损失。若需要可信概率，可做去冗余、校准或换用能建模特征相关的模型；若只要快而稳的基线，朴素贝叶斯仍可用，但别把它的后验数值当精确把握。可以这样检验：检查特征相关性与共现结构，报告校准结果，不用一句「朴素假设太强」否定整个模型，也不把 99% 直接当真实概率。</p>
</div>

<div class="takeaway"><p>朴素贝叶斯 = <strong>贝叶斯公式 + 条件独立假设 + 平滑</strong>。计算极快，是文本分类的可靠基线。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 4 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你选过的邮件预设、后验与对数似然比读数，再写下下次准备怎样区分「分类对」与「概率准」。</p>
  <textarea class="memo" data-refit-note="ch04" rows="4" aria-label="第 4 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch04">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>选「模糊边界」加入会议、免费、报告、优惠后，后验停在 50% 附近；把 α 拖到 0，因「会议」在 spam 中计数为 0，log 后验变成 −∞。拉回 α=1 后恢复，拖到 5 后验更靠近先验。下一步只保留「免费」与「中奖」两个相关词，看后验是否仍被推到很高；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>朴素贝叶斯假设特征条件独立，用拉普拉斯平滑解决零概率问题，计算很快。</p><p class="ne-why">病在哪：只复述了定义，没写你点过哪些词、后验读到多少、α 拖到 0 时哪一类被判零，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "“朴素”假设具体指什么？",
                      "options": [
                              "所有类别的先验概率都相等，因此可以省略先验项",
                              "给定类别下各特征条件独立，联合似然可拆成乘积",
                              "损失函数固定为 0-1 损失，所以不需要估计概率",
                              "所有特征都服从高斯分布，且彼此之间互不相关"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把「朴素」理解成先验均匀、特征服从高斯，或以为它只关损失函数；这些都把假设的对象弄错了。</span><span class=\"ex-step\"><b>判准｜</b>朴素贝叶斯假设 \\(P(X=x\\mid Y=c_k)=\\prod_j P(X^{(j)}=x^{(j)}\\mid Y=c_k)\\)，由此后验可拆成先验乘各特征条件概率的乘积；取对数后连乘变连加，分类取分子最大者。后验最大化等价于 0-1 损失下期望风险最小化。</span><span class=\"ex-step\"><b>回看｜</b>在实验里选「模糊边界」预设：后验由每个词的对数似然比逐项累加决定，并非只由单个词说了算；把「会议」或「免费」移除，看总分少掉哪一项、后验往哪边移动。</span>"
              },
              {
                      "q": "拉普拉斯平滑（λ = 1）主要解决什么问题？",
                      "options": [
                              "训练样本中未出现的特征值让条件概率为 0，连乘后整类被一票否决",
                              "先验概率估计得不准，导致后验结果过于接近均匀分布，无法区分两类",
                              "特征之间相关性太强，条件独立假设把后验似然乘得过大，偏离真实分布",
                              "学习率设置得太小，参数在最大似然解附近收敛得太慢，后验迟迟不更新"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把拉普拉斯平滑当成调先验、修特征相关或调学习率；它修补的其实是连乘里的那个 0。</span><span class=\"ex-step\"><b>判准｜</b>若某词 \\(w\\) 在类别 \\(c\\) 的语料中计数为 0，极大似然给 \\(P(w\\mid c)=0\\)，整个乘积为 0，后验被一票否决。加 λ 后每个计数 +λ、分母 +λ|V|，所有词概率非零；λ→0 回到极大似然，λ 越大越接近均匀。</span><span class=\"ex-step\"><b>回看｜</b>在实验里把 α 拖到 0，选含未登录词的邮件：状态栏报「零概率陷阱」，log 后验变 −∞；把 α 拉回 1，后验恢复有限值；再拖大 α，后验向先验靠近。</span>"
              }
      ]
    },

    /* ================= 05 ================= */
    {
      n: 5,
      id: "tree",
      part: "方法篇",
      title: "决策树",
      en: "Decision Tree",
      short: "递归划分特征空间：信息增益、增益率、基尼指数与剪枝。",
      tags: ["ID3 / C4.5 / CART", "熵与基尼", "剪枝"],
      minutes: 16,
      labName: "打球决策树",
      body: String.raw`<p class="chapter-lede">在打球决策树实验里切到 ID3、C4.5、CART：根节点选中的特征与得分随之变化，红色预测路径也会走到不同的叶节点。信息增益、增益率、基尼指数都在问同一件事：先问哪个特征最划算？树长到把训练集全分对，为什么还要剪枝？</p>
<p>决策树用一系列 if–then 规则把特征空间切成矩形区域。它的可解释性是天然优势：一次预测就是一条从根到叶的路径。先切几套准则，看根节点怎么换，再回来读熵与增益。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认 ID3 的根节点特征与不纯度读数。先猜：切到 <b>C4.5</b> 与 <b>CART</b>，根节点还会选中同一个特征吗？把最大深度从默认拉到 <b>1</b>，训练准确率会掉到多少？再在底部改「天气」或「风」的取值，猜红色路径会走到哪个叶节点、预测会不会翻转。写下预测，再切换与拖动核对。</p>
</div>

<div class="lab" data-demo="tree" data-kicker="LAB 05" data-title="打球决策树：不同准则会选出什么分裂" data-prompt="先猜：切到 C4.5 与 CART，根节点还会选中同一个特征吗？把最大深度从默认拉到 1，训练准确率会掉到多少？再在底部改「天气」或「风」的取值，猜红色路径会落到哪个叶节点、预测会不会翻转。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">熵、增益率与基尼指数换根节点；剪枝给叶节点数付账。</p></div>

<h2><span class="h-num">5.1</span>特征选择：哪个特征最值得先问？</h2>
<p>回到刚才的实验：默认用 ID3，根节点按信息增益选出得分最高的特征；切到 C4.5，得分栏换成增益率，根节点特征可能改变；切到 CART，用基尼指数二分。把最大深度拉到 1，树只剩一次分裂，训练准确率下降；调回更深，训练准确率升高但叶节点变碎。底部改天气、温度、湿度、风，红色路径走到不同叶节点与预测。</p>
<p>根节点选谁、树长多深，背后是两笔账：一次分裂换取多少不纯度下降，以及叶节点数要不要付费。</p>

<p>随机变量的不确定性用熵衡量：</p>
<div class="formula"><div class="formula-body">\[ H(D)=-\sum_{k=1}^{K}\frac{|C_k|}{|D|}\log_2\frac{|C_k|}{|D|} \]</div><span class="formula-label">式 5.1</span></div>
<p>用特征 \(A\) 划分后，各子集熵的加权平均就是条件熵：</p>
<div class="formula"><div class="formula-body">\[ H(D\mid A)=\sum_{i=1}^{n}\frac{|D_i|}{|D|}H(D_i) \]</div><span class="formula-label">式 5.2</span></div>
<p>两者之差称为<strong>信息增益</strong>：</p>
<div class="formula"><div class="formula-body">\[ g(D,A)=H(D)-H(D\mid A) \]</div><span class="formula-label">式 5.3</span></div>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>决策树用递归划分把特征空间切成矩形区域：ID3 用信息增益、C4.5 用增益率、CART 用基尼指数选择分裂，再用叶节点罚项 \(\alpha|T|\) 剪枝控制复杂度。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 5 章决策树的特征选择、生成与剪枝整理，非逐字引文；本页实验为简化演示，数据为教材打球例子的子集。</p>

<h2><span class="h-num">5.2</span>三套准则：ID3、C4.5 与 CART 的分工</h2>
<p>同一份数据，换一个不纯度准则，根节点与整棵树都会换。三者都在「用一次提问换来多少纯度」上做文章，但惩罚方式不同。</p>

<div class="card-grid card-grid--three">
  <div class="mini-card"><h4>ID3</h4><p>用信息增益选特征。偏向取值多的特征：取值越多，子集切得越碎，条件熵往往越低，增益的“水分”就越大。</p></div>
  <div class="mini-card"><h4>C4.5</h4><p>用增益率 \(g_R=g(D,A)/H_A(D)\) 校正，其中 \(H_A(D)=-\sum_i \frac{|D_i|}{|D|}\log_2\frac{|D_i|}{|D|}\)。</p></div>
  <div class="mini-card"><h4>CART</h4><p>用基尼指数 \( \mathrm{Gini}(p)=1-\sum_k p_k^2 \) 衡量不纯度，每次二分。</p></div>
</div>

<h2><span class="h-num">5.3</span>剪枝：给树“减肥”</h2>
<p>树越深越容易过拟合：叶节点越多，模型越能记住训练集里的偶然噪声。剪枝的做法是极小化整棵树的损失——经验风险与叶节点罚项之和，\(\alpha\) 控制“多一个叶节点要付多少代价”：</p>
<div class="formula"><div class="formula-body">\[ C_\alpha(T)=\sum_{t=1}^{|T|}N_t H_t(T)+\alpha|T| \]</div><span class="formula-label">式 5.4</span></div>
<p>其中 \(N_t\) 是叶节点 \(t\) 的样本数，\(H_t(T)\) 是该叶的熵，\(|T|\) 是叶节点数。第一项鼓励拟合，第二项惩罚复杂度。</p>
<ul>
  <li><strong>预剪枝</strong>：边建树边判断是否值得分裂，快但可能欠拟合。</li>
  <li><strong>后剪枝</strong>：先长成完整树，再自底向上把子树替换成叶节点，效果通常更好。</li>
</ul>

<aside class="callout"><span class="callout-label">回归树</span><p>输出连续值时，用平方误差代替熵：叶节点取样本均值，分裂时选择使两个子集合方差和最小的切分点。</p></aside>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 编号特征信息增益最大，该不该用</span>
  <p><b>情形：</b>设想你在数据表里误把「样本编号」留作特征：每个编号只出现一次，按它划分后每个子集都纯，信息增益冲到最高，ID3 会毫不犹豫选它当根节点；可换一批新样本，编号与标签毫无关系，树立刻失效。</p>
  <p><b>难点：</b>信息增益偏向取值多的特征，在这里把「切得碎」误当成「分得纯」；C4.5 的增益率用分裂熵 \(H_A(D)\) 惩罚多取值，通常会压低编号特征，但如果编号恰好与标签偶然相关，增益率也未必可靠。准则的偏好不是对错判决，数据里有没有可用信息、验证集上是否泛化才是。</p>
  <p><b>怎样判断：</b>先把不可用于新样本的标识类特征剔除；再看交叉验证误差与剪枝后的叶节点纯度，必要时对多取值特征做惩罚或分组。可以这样检验：不靠「哪个指标分数最高」直接选根节点，也不因为增益率理论上更公平就把它当万能；记录特征可得性与验证表现，让选择能被新数据复核。</p>
</div>

<div class="takeaway"><p>决策树 = <strong>递归划分</strong> + <strong>不纯度准则</strong> + <strong>剪枝</strong>。可解释、能处理混合特征，但单棵树方差大。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 5 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你切过的准则、根节点特征与深度读数，再写下下次准备用哪项验证来确认这棵树没有过拟合。</p>
  <textarea class="memo" data-refit-note="ch05" rows="4" aria-label="第 5 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch05">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>ID3 下根节点选「天气」，切到 C4.5 后得分换成增益率、根节点仍是天气但得分下降；CART 的基尼减少给出不同排序。最大深度拉到 1 时训练准确率明显下降，回到默认深度后树变深、叶节点变多。下一步在底部把「天气」改成雨、风改成强，看路径落到哪个叶、预测是否翻转；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>决策树用信息增益、增益率或基尼指数选特征，深了会过拟合所以要剪枝。</p><p class="ne-why">病在哪：没有写你点过哪个准则、根节点特征怎么变、深度与准确率读数是多少，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "信息增益偏向取值较多的特征，C4.5 用什么来校正？",
                      "options": [
                              "基尼指数，因为它不需要计算对数，对取值多的特征更公平",
                              "增益率：用信息增益除以该特征的熵，惩罚切得太碎的特征",
                              "误分类率，按验证集上错误最多的样本来替换根节点",
                              "特征取值的个数，取值越少的特征越优先被选为根节点"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>只记住「ID3 用信息增益、C4.5 改增益率」，却说不清增益率除的是什么、为何能校正；或者把 CART 的基尼指数当成 C4.5 的修正项。</span><span class=\"ex-step\"><b>判准｜</b>信息增益 \\(g(D,A)=H(D)-H(D\\mid A)\\) 偏向取值多的特征，因为切得越碎，条件熵往往越低。C4.5 用增益率 \\(g_R=g(D,A)/H_A(D)\\)，其中 \\(H_A(D)\\) 是特征 A 自身的分裂熵，取值越多通常 \\(H_A\\) 越大，相当于对「切得太碎」征税。</span><span class=\"ex-step\"><b>回看｜</b>在决策树实验里切 ID3 与 C4.5：根节点得分栏从「信息增益」换成「增益率」，若某个特征取值特别多，看它的排名是否被压低；再切 CART，读数换成基尼减少，根节点可能再次改变。</span>"
              },
              {
                      "q": "后剪枝相比预剪枝通常有什么特点？",
                      "options": [
                              "建树更快，但更容易把训练噪声保留下来，导致过拟合",
                              "先建完整树再自底向上剪枝，欠拟合风险小，但更耗时",
                              "只能用于回归树，分类树无法使用后剪枝，否则会欠拟合",
                              "一定会比预剪枝得到更浅、更简单的树，因此计算更快"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>以为后剪枝只是「剪得更狠」，或把所有剪枝都当成同一种操作，甚至把它和回归树绑定。</span><span class=\"ex-step\"><b>判准｜</b>预剪枝在生长时提前停，快但可能欠拟合；后剪枝先生成完整树，再自底向上比较「保留子树」与「替换为叶节点」的损失。目标函数 \\(C_\\alpha(T)=\\sum_t N_tH_t(T)+\\alpha|T|\\) 中第二项惩罚叶节点数，α 控制剪枝强度。后剪枝通常保留更多有效分支、泛化更好，但计算更贵。</span><span class=\"ex-step\"><b>回看｜</b>在实验里把最大深度拉回 1，相当于强预剪枝：训练准确率与路径立刻变短；恢复深度看完整树，再对照 \\(C_\\alpha(T)\\) 的叶节点罚项，理解为什么「先长全再剪」比「边建边停」更稳。</span>"
              }
      ]
    },

    /* ================= 06 ================= */
    {
      n: 6,
      id: "logistic",
      part: "方法篇",
      title: "逻辑斯谛回归与最大熵模型",
      en: "Logistic Regression & Maximum Entropy",
      short: "对数几率线性模型与最大熵原理：两者都是对数线性模型，用极大似然求解。",
      tags: ["对数几率", "最大熵", "对数线性"],
      minutes: 17,
      labName: "概率边界与最大熵骰子",
      body: String.raw`<p class="chapter-lede">逻辑斯谛回归页签连点「单步梯度下降」：背景下预测为 +1 的概率分界由平直变陡，交叉熵损失下降；切到最大熵骰子，把 μ 从 3.5 拖到 5，λ 变正、分布右倾，熵跌破 ln 6。分类模型与骰子为何写出同一种分布？</p>
<p>逻辑斯谛回归（logistic regression）是最常用的分类基线；最大熵模型（maximum entropy model）为它提供了一般化的框架。两者共享同一个核心：<strong>对数线性 + 极大似然</strong>。先点几步梯度和骰子，再回来把这两条线接上。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先记下逻辑斯谛回归页签里的交叉熵损失、训练准确率与参数读数。先猜：连点「单步梯度下降」，损失会先快后慢地降，还是一条直线下降？把 L2 正则 λ 拉大，分界会变陡还是变缓？切到最大熵骰子，把约束 μ 从 3.5 拖到 5，猜 λ 的符号与熵 H(p) 各往哪走？先写下预测再操作。</p>
</div>

<div class="lab" data-demo="logistic" data-kicker="LAB 06" data-title="概率边界与最大熵骰子" data-prompt="先猜：点两三次「单步梯度下降」，交叉熵损失会先快后慢下降，还是直线下降？把 L2 正则 λ 拉大，训练准确率与参数范数谁先变？切到最大熵骰子，把约束 μ 从 3.5 拖到 5，猜 λ 的符号与熵 H(p) 各往哪走？写下预测再操作。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">对数几率线性、似然最大；约束下熵最大，同解为指数族。</p></div>

<h2><span class="h-num">6.1</span>逻辑斯谛回归：从几率到 sigmoid</h2>
<p>回到刚才的页签：点「单步梯度下降」或「自动训练」，背景颜色表示预测为 +1 的概率；随着迭代增加，概率分界从平缓变得陡峭，交叉熵损失读数沿曲线下降。把 L2 正则 λ 拉大，参数范数被压小，分界重新变缓。切到「最大熵：约束下的骰子」，把期望 μ 从 3.5 拖到 5，λ 变成正数，分布向右倾斜，熵 H(p) 低于均匀分布的 1.792。</p>
<p>一个在最小化交叉熵，一个在约束下把熵撑到最大，最后却写出同一族指数形式。关键在两者的参数化：逻辑斯谛回归假设若干特征对对数几率线性，最大熵在经验特征期望与观测一致的约束下取熵最大的分布，二者用同一组特征函数，解也相同。要看清这层对偶，先把 logit 与极大似然接上。</p>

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

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>逻辑斯谛回归假设对数几率为特征的线性函数，用极大似然（等价于最小化交叉熵）估计参数；最大熵模型在经验期望约束下把熵最大化，其解正是指数族，二分类时退化为逻辑斯谛回归。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 6 章逻辑斯谛回归与最大熵模型整理，非逐字引文；本页实验为简化演示，数据与骰子约束由页面生成。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 训练损失趋近 0，概率还能信吗</span>
  <p><b>情形：</b>设想一组线性可分数据，逻辑斯谛回归不加正则、一直训练：交叉熵损失读数趋近 0，训练准确率 100%，但权重范数持续增大，预测概率越来越贴近 0 或 1；换一批带噪声的新样本，验证损失反而回升。</p>
  <p><b>难点：</b>可分数据上极大似然解并不存在——权重会趋向无穷，让每个样本的间隔都尽量大。训练损失降低与概率校准是两件事：模型越自信，错的样本被罚得越重，概率输出也越极端；可若不训练到可分，训练误差又下不来。</p>
  <p><b>怎样判断：</b>用 L2 正则或高斯先验把权重拉回有限值，强度由验证集选；同时看参数范数、验证损失与校准曲线，而不只看训练准确率。若只要分类边界，早停也可；若要报告概率，必须检验校准。可以这样检验：先确认数据是否接近可分，再决定「训到收敛」是否合适；不把训练损失趋 0 当成模型更可信，也不因概率极端就直接否定逻辑斯谛回归。</p>
</div>

<div class="takeaway"><p>逻辑斯谛回归 = <strong>sigmoid 线性模型 + 交叉熵</strong>；最大熵模型 = <strong>约束下的指数族 + 极大似然</strong>。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 6 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你按过哪个页签、损失或熵读数怎么变，再写下下次准备怎样区分「拟合得好」与「概率可信」。</p>
  <textarea class="memo" data-refit-note="ch06" rows="4" aria-label="第 6 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch06">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>逻辑斯谛回归页签连点 5 次单步梯度下降，交叉熵损失从较高值降到较低值，分界明显变陡；把 L2 正则 λ 拉大后参数范数变小、分界变缓。切到骰子页签，把 μ 从 3.5 拖到 5，λ 变为正、分布右倾，熵 H(p) 从 1.792 降到更低。下一步把 μ 拖到 2，看 λ 符号与倾斜方向是否镜像反转；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>逻辑斯谛回归用极大似然，最大熵在约束下熵最大，解是指数族。</p><p class="ne-why">病在哪：只抄了结论，没写你点过哪个按钮、损失或熵读数怎么变、λ 的符号如何，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "逻辑斯谛回归中，\\(w\\cdot x+b\\) 等于什么？",
                      "options": [
                              "事件发生的概率本身，因此取值始终严格落在 0 与 1 之间",
                              "事件发生与不发生的对数几率 log(P/(1−P))，可正可负",
                              "样本点到决策超平面的欧氏距离，符号表示它被分到哪侧",
                              "训练集上的误分类率，取对数后就是交叉熵损失，用于评估"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 \\(w\\cdot x+b\\) 当成概率本身或误分类率，忘了模型先线性预测对数几率，再经 sigmoid 压回 \\((0,1)\\)。</span><span class=\"ex-step\"><b>判准｜</b>逻辑斯谛回归假设 \\(\\log\\frac{P(Y=1\\mid x)}{P(Y=0\\mid x)}=w\\cdot x+b\\)，解得 \\(P(Y=1\\mid x)=\\sigma(w\\cdot x+b)\\)。因此 \\(w\\cdot x+b\\) 是 logit，可正可负；经过 sigmoid 才成为概率。</span><span class=\"ex-step\"><b>回看｜</b>在逻辑斯谛回归实验里点「单步梯度下降」：背景概率分界随参数更新变陡，参数读数给出 \\(w\\) 与 \\(b\\)；把某个权重拉大，看分界两侧概率分别趋近 1 与 0，验证线性变化的是对数几率。</span>"
              },
              {
                      "q": "最大熵模型的解为什么具有指数族形式？",
                      "options": [
                              "因为指数函数求导方便，工程师从一开始就偏好这种形式",
                              "因为约束下最大化熵的拉格朗日对偶解，必然写成指数族",
                              "因为特征函数只能取 0 或 1，指数形式是其唯一选择",
                              "因为指数族分布必然满足各特征之间的条件独立假设"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>以为指数族形式是为了求导方便、因为特征只能取 0/1，或与条件独立混为一谈，都是倒果为因。</span><span class=\"ex-step\"><b>判准｜</b>最大熵问题在「经验期望匹配 + 概率归一化」约束下最大化 \\(H(P)\\)。拉格朗日函数对 \\(P\\) 求驻点得到 \\(P_w(y\\mid x)\\propto\\exp(\\sum_i w_i f_i(x,y))\\)；对偶问题等价于条件对数似然最大化，所以解必然是指数族。取 \\(f_j=x_j\\cdot I(y=1)\\) 即退化为逻辑斯谛回归。</span><span class=\"ex-step\"><b>回看｜</b>在最大熵骰子页签把 μ 从 3.5 拖到 5：λ 变为正，分布 \\(p_i\\propto e^{\\lambda i}\\) 向右倾斜，熵低于均匀值；再把 μ 拖回 3.5，λ 回零、分布恢复均匀。这条指数倾斜正是约束下熵最大的解。</span>"
              }
      ]
    },

    /* ================= 07 ================= */
    {
      n: 7,
      id: "svm",
      part: "方法篇",
      title: "支持向量机",
      en: "Support Vector Machine",
      short: "最大间隔分类器：对偶问题、支持向量、软间隔与核技巧。",
      tags: ["最大间隔", "对偶", "核方法"],
      minutes: 20,
      labName: "SVM 训练场",
      body: String.raw`<p class="chapter-lede">在 SVM 训练场切到「月亮」或「圆环」，线性核的准确率上不去；换 RBF 核，调大 γ，决策边界开始绕每个点弯曲，支持向量读数上升；把 C 调大，间隔收窄、越界点被严惩。最大间隔为什么带来稀疏解？核函数又怎样把线性模型送进高维？</p>
<p>如果存在许多张能把数据分开的超平面，该选哪一张？支持向量机（SVM）的做法是：<strong>选离两类样本都最远的那一张</strong>——几何间隔最大的超平面。它把“分对”这个胜负判定换成“分得开多宽”的几何量：样本到超平面的距离写成分数 \(\frac{y_i(w\cdot x_i+b)}{\|w\|}\)，把函数间隔缩放固定为 1 后，最大化这个间隔就等价于最小化 \(\frac{1}{2}\|w\|^2\) 的凸二次规划，最大化间隔换来的是解唯一与更小的泛化误差上界。先在训练场把几种核与参数都摸一遍。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先在线性可分数据 + 线性核上记下支持向量数、间隔宽度与训练准确率。先猜：切到「月亮」数据集，线性核准确率会升还是降？切 RBF 核并把 γ 调大，支持向量数会变多还是变少、边界会更平滑还是更弯？把 C 拉高，间隔会变宽还是变窄？先写下预测，再切换与拖动核对。</p>
</div>

<div class="lab" data-demo="svm" data-kicker="LAB 07" data-title="SVM 训练场：线性核、RBF 核与软间隔" data-prompt="先选「线性可分」与线性核，记下支持向量数与间隔宽度。先猜：切到「月亮」后线性核准确率会怎样？再切 RBF 核，把 γ 从小到大拖，猜支持向量数与边界弯曲程度怎么变？把 C 拉高，猜间隔变宽还是变窄？"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">最大间隔只由支持向量决定；核函数把内积换成高维相似度。</p></div>

<h2><span class="h-num">7.1</span>间隔与硬间隔最大化</h2>
<p>回到刚才的训练场：在线性可分数据上，实线是决策边界、虚线是间隔边界，间隔宽度与支持向量个数显示在读数栏；切到「月亮」或「圆环」，线性核仍只能画一条直线，训练准确率上不去；切 RBF 核后边界可以弯曲，γ 调大时边界绕点变碎、支持向量变多，C 调大时间隔收窄、训练准确率抬高但间隔宽度变小。</p>
<p>边界怎么画、支持向量有几个，分别由对偶的 KKT 条件与核函数决定；先回到间隔最大化的原始问题。</p>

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

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>SVM 以最大间隔为目标；对偶问题只依赖样本内积，KKT 条件让 \(\alpha_i>0\) 的样本恰是支持向量；核函数把内积换成 \(K(x,z)\)，使线性模型获得非线性边界，软间隔用 \(C\) 与松弛变量容忍噪声。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 7 章支持向量机的间隔最大化、对偶与 KKT、核技巧、软间隔整理，非逐字引文；本页实验为简化演示，SMO 为页面内的小规模实现。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 训练准确率 100%，边界就一定好吗</span>
  <p><b>情形：</b>设想一份带噪声标签的二维数据，RBF 核 SVM 把 γ 调得很大、C 也拉高，训练准确率读数达到 100%：边界绕每个样本弯成小岛，支持向量个数接近样本总数，间隔宽度很窄；换验证集一测，准确率却明显更低。</p>
  <p><b>难点：</b>训练准确率只看拟合，不看间隔与支持向量比例。γ 大意味着每个支持向量影响范围小，C 大意味着不容忍越界；两者一起拉高，模型可以把噪声点也围进自己的小岛，却失去对邻域的平滑外推。可若把 γ、C 都压得很小，边界又可能欠拟合、把两类都划错。</p>
  <p><b>怎样判断：</b>同时读四个量：训练准确率、间隔宽度、支持向量占比、验证或交叉验证误差；支持向量过多且间隔窄，往往是过拟合信号。用验证集在 (C, γ) 网格上选参数，并保留「间隔最大化」的几何直觉。可以这样检验：别只看训练准确率 100% 就宣布模型好，也别因为支持向量多就一律判过拟合；把超参数与验证误差一起报告。</p>
</div>

<div class="takeaway"><p>SVM = <strong>最大间隔</strong> + <strong>对偶与 KKT</strong> + <strong>核技巧</strong>。解的稀疏性来自 KKT：只有支持向量留在模型里。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 7 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你切换过的数据集、核与 (C, γ) 读数，再写下下次准备用哪组验证证据判断边界是否过拟合。</p>
  <textarea class="memo" data-refit-note="ch07" rows="4" aria-label="第 7 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch07">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>线性可分数据上线性核很快收敛，支持向量数不多、间隔较宽；切到月亮后线性核准确率明显低，改 RBF 核后边界能弯。把 γ 拉大，边界绕点变碎、支持向量读数上升；C 拉大时间隔变窄。下一步固定 C、在 γ 几个档位记录验证准确率，找过拟合起点；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>SVM 用最大间隔，支持向量决定边界，RBF 核的 γ 越大越容易过拟合。</p><p class="ne-why">病在哪：没写你切过哪个数据集、核函数与 C/γ 读数，也没看到支持向量与间隔如何变，没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "对偶问题中 \\(\\alpha_i>0\\) 的样本具有什么性质？",
                      "options": [
                              "都是被噪声污染的离群点，离决策边界越远越容易被选中",
                              "是支持向量，落在间隔边界上或间隔内部，决定最终决策函数",
                              "一定被当前模型分错，所以它们的 α<sub>i</sub> 才会大于零",
                              "只在软间隔中出现，硬间隔中所有样本的 α<sub>i</sub> 都相等"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 \\(\\alpha_i>0\\) 的样本当成离群点或误分类点；其实软间隔里支持向量可以在间隔内部甚至被分错，决定它的是 KKT 互补条件与 \\(0\\le\\alpha_i\\le C\\)。</span><span class=\"ex-step\"><b>判准｜</b>KKT 条件要求 \\(\\alpha_i[y_i(w\\cdot x_i+b)-1+\\xi_i]=0\\)。\\(\\alpha_i>0\\) 时括号内为 0：硬间隔下落 \\(y_i(w\\cdot x_i+b)=1\\)，软间隔下可落在间隔内或分错（此时 \\(\\alpha_i=C\\)）。决策函数 \\(f(x)=\\mathrm{sign}(\\sum\\alpha_i y_i K(x_i,x)+b)\\) 只用到这些支持向量，所以解是稀疏的。</span><span class=\"ex-step\"><b>回看｜</b>在 SVM 训练场读「支持向量」个数：切 RBF 核、把 γ 调大，边界变碎、支持向量读数上升；这与对偶里只有 \\(\\alpha_i>0\\) 的样本留在决策函数中一致。</span>"
              },
              {
                      "q": "RBF 核 SVM 中 γ 变大，决策边界通常会怎样？",
                      "options": [
                              "更弯曲、更贴合局部样本，支持向量通常变多，过拟合风险上升",
                              "更接近一条直线，间隔变宽，支持向量的个数明显变少",
                              "完全不变，γ 只影响 SMO 的迭代速度，不改变边界位置",
                              "先变弯曲，再突然变回直线，对边界形状呈 U 形影响"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 RBF 的 γ 当成正则强度或间隔宽度，以为越大越平滑；实际它控制单个支持向量影响半径的倒数。</span><span class=\"ex-step\"><b>判准｜</b>\\(K(x,z)=\\exp(-\\gamma\\|x-z\\|^2)\\)。γ 越大，样本间相似度衰减越快，每个支持向量的影响范围越小，边界被迫围绕局部样本弯曲；支持向量变多、间隔边界变复杂，过拟合风险上升。γ 越小，核越平缓，边界越接近线性。</span><span class=\"ex-step\"><b>回看｜</b>在训练场选「月亮」+ RBF，把 γ 从小到大拖：看虚线间隔边界从平滑弧线变成围绕每个点的小岛，同时支持向量读数上升；再调 C，看间隔宽度与训练准确率的权衡。</span>"
              }
      ]
    },

    /* ================= 08 ================= */
    {
      n: 8,
      id: "adaboost",
      part: "方法篇",
      title: "提升方法",
      en: "Boosting",
      short: "把弱分类器组合成强分类器：AdaBoost、前向分步算法与指数损失。",
      tags: ["集成学习", "AdaBoost", "前向分步"],
      minutes: 16,
      labName: "AdaBoost 训练场",
      body: String.raw`<p class="chapter-lede">AdaBoost 训练场点「训练一轮」：被分错的圆点半径立刻变大，下一轮树桩被迫去切它们；加权误差 ε 越小，系数 α 越大；连点 5 轮，树桩拼出月亮边界。为何弱分类器加权投票能让训练误差指数下降？又为何对噪声标签格外敏感？</p>
<p>弱学习器只要求比随机猜测略好（错误率小于 1/2）。提升方法的核心问题是：<strong>怎样把一串弱分类器组合成强分类器？</strong>AdaBoost 给出的做法是：每轮按加权误差 \(e_m\) 给弱分类器一个系数 \(\alpha_m=\frac{1}{2}\log\frac{1-e_m}{e_m}\)，再把误分类样本的权重乘 \(e^{\alpha_m}\)、正确样本乘 \(e^{-\alpha_m}\)；被分错的样本在下一轮获得更大的话语权，后续的弱学习器就被迫专门纠正前面的错误。先点几轮训练看清权重怎样被改写。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看初始画布与读数。先猜：点「训练一轮」后，哪些圆点半径会变大，下一轮树桩会切在哪里？若加权误差 ε 接近 0.5，系数 α 会接近多少？连点「连续 5 轮」，集成误差会一直下降，还是降一段后停住？把预测写下来，再点按钮核对。</p>
</div>

<div class="lab" data-demo="adaboost" data-kicker="LAB 08" data-title="AdaBoost 训练场：权重如何改变决策区域" data-prompt="先保持默认数据，记下初始轮数与集成误差。先猜：点「训练一轮」后，哪些圆点会变大，下一轮树桩切在哪里？加权误差 ε 若接近 0.5，系数 α 会接近多少？连点 5 轮，集成误差会一直降还是先降后升？"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">错点被放大权重，弱桩按 α 加权投票；训练误差指数降，噪声也被放大。</p></div>

<h2><span class="h-num">8.1</span>AdaBoost 算法</h2>
<p>回到刚才的训练场：每点一次「训练一轮」，圆点大小按样本权重重绘——刚才被分错的点半径变大，下一轮深度为 1 的决策树桩朝它们切；读数栏给出本轮加权误差 ε 与系数 α（ε 越小 α 越大），集成误差随轮数下降；连点「连续 5 轮」，多段树桩拼出月亮形状。</p>
<p>样本权重、弱分类器系数与集成误差三条读数，对应同一个指数损失的前向分步优化。先把算法四步写清。</p>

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
<p>把加法模型 \(f_M(x)=\sum_m \alpha_m G_m(x)\) 逐项贪心优化，最小化<strong>指数损失</strong> \(\exp(-y f(x))\)，得到的正是 AdaBoost 的权重更新公式：每一轮的前向分步，只是在已有模型的基础上追加一项 \(\alpha_m G_m\)，并令它使指数损失最小。这也解释了为什么 AdaBoost 对噪声敏感——负间隔 \(y f(x)<0\) 越大，\(\exp(-y f(x))\) 增长得越快，指数损失对错标点的惩罚没有上界。</p>

<aside class="callout"><span class="callout-label">提升树与 GBDT</span><p>以决策树为基学习器：回归问题拟合残差，就是提升树；把残差推广为损失函数的负梯度，就是梯度提升（GBDT）。这是表格数据上最强的一类经典模型之一。</p></aside>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>AdaBoost 是加法模型在指数损失下的前向分步算法：每轮提高被分错样本的权重、按误差给弱分类器系数，最终加权投票；训练误差上界随轮数指数下降，但指数损失对离群点与标签噪声没有上界惩罚。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 8 章提升方法、AdaBoost 算法与前向分步算法整理，非逐字引文；本页实验为简化演示，弱分类器为深度 1 的决策树桩。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 带 5% 噪声，还要不要训到训练误差为 0</span>
  <p><b>情形：</b>设想一份二分类数据里混入约 5% 的标签噪声。AdaBoost 连点 5 轮、10 轮，训练误差读数一路降到 0，加权误差 ε 的曲线却开始波动；验证集误差先降后升，被噪声点带偏的树桩越来越多。</p>
  <p><b>难点：</b>训练误差指数下降的上界只说明优化在训练集上收敛，不保证泛化。指数损失 \(\exp(-y f(x))\) 对负间隔的惩罚没有上界：噪声点的权重会被轮轮放大，逼着后续弱学习器专门去拟合它们。可若提前停，训练误差上界还没压紧，模型又可能欠拟合。</p>
  <p><b>怎样判断：</b>用验证误差或早停决定轮数，而不是盯训练误差到 0；对已知噪声可降学习率、限制树桩复杂度、改用带鲁棒损失的梯度提升；报告训练与验证误差两条曲线，并查看被放大的权重集中在哪些样本。可以这样检验：别把「训练误差为 0」当作提升完成的证据，也别因噪声存在就放弃提升；用验证集与数据清洗共同决定停在哪一轮。</p>
</div>

<div class="takeaway"><p>提升方法 = <strong>弱学习器 + 重加权 + 加权投票</strong>。在偏差与方差之间，它主要减小偏差。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 8 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你点过几轮、被放大的点是哪些、集成误差怎么变，再写下下次准备怎样判断该停在哪一轮。</p>
  <textarea class="memo" data-refit-note="ch08" rows="4" aria-label="第 8 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch08">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>第 1 轮树桩切错了月亮上沿的几个点，那几个圆点半径明显变大；ε 较小、α 较大，集成误差从初始值下降。连续 5 轮后训练误差继续降，但噪声点半径越来越大，验证误差开始回升。下一步在训练误差接近 0 前后各停一次，对比验证误差；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>AdaBoost 每轮放大错分样本的权重，按加权误差给弱分类器系数 α，训练误差指数下降。</p><p class="ne-why">病在哪：没有写你点到第几轮、哪些点变大、ε/α/集成误差读数是多少，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "AdaBoost 中系数 \\(\\alpha_m=\\frac{1}{2}\\log\\frac{1-e_m}{e_m}\\) 有什么含义？",
                      "options": [
                              "弱分类器的学习率，决定每一轮梯度下降时步长的大小",
                              "弱分类器的权重：ε 越小 α 越大，ε = 0.5 时 α = 0",
                              "样本被分错的概率，取值范围一定在 0 到 1 之间",
                              "集成误差的下界，由它决定训练何时可以提前停止"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 \\(\\alpha_m\\) 当成学习率、错误率或停止阈值；三者都和「弱分类器话语权」有关，但公式给的是投票权重。</span><span class=\"ex-step\"><b>判准｜</b>\\(\\alpha_m=\\frac{1}{2}\\log\\frac{1-e_m}{e_m}\\)。\\(e_m<0.5\\) 时 \\(\\alpha_m>0\\)，误差越小 \\(\\alpha_m\\) 越大；\\(e_m=0.5\\) 时 \\(\\alpha_m=0\\)，该分类器在投票中无效；\\(e_m>0.5\\) 时 \\(\\alpha_m<0\\)，需翻转使用或弃用。</span><span class=\"ex-step\"><b>回看｜</b>在训练场点「训练一轮」，对照读数栏的加权误差 ε 与系数 α：误差一低，α 立刻变大；看后续轮次的决策区域是否更听这个树桩的话。</span>"
              },
              {
                      "q": "AdaBoost 每轮结束后，样本权重如何变化？",
                      "options": [
                              "分错的样本权重被放大，分对的样本权重被缩小",
                              "所有样本权重保持不变，只更新弱分类器的系数 α",
                              "随机重新分配，使每轮训练集都与上一轮无关",
                              "分对的样本权重被放大，让后续弱分类器继续巩固它们"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>以为样本权重不变或随机重抽；其实权重更新是确定性的指数放大与缩小。</span><span class=\"ex-step\"><b>判准｜</b>\\(w_{m+1,i}\\propto w_{m,i}\\exp(-\\alpha_m y_iG_m(x_i))\\)。若 \\(y_iG_m(x_i)=-1\\)（分错），指数为 \\(+\\alpha_m\\)，权重被放大；分对时指数为 \\(-\\alpha_m\\)，权重被缩小；归一化因子 \\(Z_m\\) 只做整体缩放。</span><span class=\"ex-step\"><b>回看｜</b>在训练场看圆点半径：被分错的点下一轮半径更大，树桩转向它们；连点 5 轮，看 α 与集成误差读数如何变化，并留意噪声点是否被放得越来越大。</span>"
              }
      ]
    },

    /* ================= 09 ================= */
    {
      n: 9,
      id: "em",
      part: "进阶篇",
      title: "EM 算法及其推广",
      en: "Expectation–Maximization",
      short: "含隐变量时的极大似然：Jensen 不等式、Q 函数与高斯混合模型。",
      tags: ["隐变量", "ELBO", "高斯混合"],
      minutes: 18,
      labName: "高斯混合与 EM 迭代",
      body: String.raw`<p class="chapter-lede">高斯混合迭代台先看初始椭圆与散点错位：点一次「一次迭代（E→M）」，椭圆被拉向各簇、对数似然读数上升；自动迭代到收敛；再点「重新初始化」，同样的 K 可能收敛到另一组椭圆与另一个峰。EM 凭什么保证似然不降？又为何只保证局部最优？</p>
<p>如果数据里有观测不到的变量 \(Z\)，对数似然会变成 \(\log\sum_z P(Y,z\mid\theta)\)——和号在 log 里面，求导时梯度要按 Z 的每个取值加权，直接最大化往往没有闭式解。EM 的出发点是用 Jensen 不等式把 \(\log\) 外面的和号换成里面：在当前参数处取 Z 的后验分布，\(\log\sum_z P(Y,z\mid\theta)\) 的增幅被一个关于新参数的“完全数据对数似然期望”包住，E 步算这个后验权重，M 步把这个下界抬到最高。先让椭圆动起来，再回来看它为什么只能停在山腰。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认 <b>K = 2</b> 的初始椭圆、散点与对数似然读数。先猜：点一次「一次迭代（E→M）」，对数似然会先大涨、几乎不动，还是下降？连点到收敛大约要几次？点「重新初始化」，猜新收敛点的对数似然会一样、更高还是更低？把 K 改成 <b>3</b>，猜对数似然会升多少？写下预测，再点按钮核对。</p>
</div>

<div class="lab" data-demo="em" data-kicker="LAB 09" data-title="高斯混合与 EM 迭代" data-prompt="先看 K=2 的初始椭圆与对数似然读数。先猜：点一次「一次迭代」，对数似然会先大涨、几乎不动，还是下降？连点到收敛大约要几次？点「重新初始化」，猜新的收敛点对数似然会一样、更高还是更低？把 K 从 2 改成 3，猜对数似然会升多少？"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">E 步猜后验、M 步最大化期望；似然单调不降，却可能停在局部最优。</p></div>

<h2><span class="h-num">9.1</span>困难在哪里</h2>
<p>回到刚才的迭代台：K=2 的初始椭圆随手一放，与散点明显错位；点「一次迭代（E→M）」，椭圆被责任度拉向各簇，对数似然读数上升；点「自动迭代」，迭代读数增加，直到状态栏显示「已收敛」；点「重新初始化」，同一份数据与 K 可能收敛到另一组椭圆、停在另一个对数似然值。</p>
<p>E 步固定参数求隐变量后验，M 步固定后验求使 Q 最大的参数；两条更新为何都不会让对数似然下降，是这一章要拆的核心。</p>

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

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>EM 每轮先以隐变量后验构造 Q 函数，再最大化 Q；它保证观测数据对数似然不下降，但只保证收敛到局部最优，初值与模型设置会改变终点。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 9 章 EM 算法及其在高斯混合模型上的应用整理，非逐字引文；本页实验为简化演示，二维数据与初值由页面生成。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · 一个成分塌成一个点，训练似然创新高</span>
  <p><b>情形：</b>设想 K=3 的高斯混合在某个初值下，第三个小成分只「认领」了一个离群点：它的协方差越缩越小、椭圆塌成一点，对数似然读数一路冲到很高；可换一批同分布新样本，这个成分对任何点都几乎不给概率，验证似然并不好。</p>
  <p><b>难点：</b>若一个高斯成分只对应一个样本，协方差 \(\Sigma_k\to 0\) 会让密度发散，观测似然没有上界；EM 的单调上升反而会把它推向这个奇点。可若强行给协方差设一个很大的下界，又会把真实的小簇糊掉，训练似然回落。</p>
  <p><b>怎样判断：</b>看每个成分的有效样本数（\(\sum_i\gamma_{ik}\)）与协方差最小特征值，对 \(\Sigma_k\) 加正则或下界，多跑几组初值，并用验证似然或 BIC 选 K。可以这样检验：别把训练对数似然最高当成模型最好；奇异解在提醒你模型假设与数据不匹配，不是 EM 算错了。报告成分权重是否塌缩、是否有离群点被单独塞进一个成分。</p>
</div>

<div class="takeaway"><p>EM = <strong>E 步猜隐变量后验</strong> + <strong>M 步最大化期望似然</strong>。它把“含隐变量的极大似然”变成一串可解的子问题。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 9 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你用的 K、初值、迭代次数与对数似然读数，再写下下次准备怎样判断停在局部最优还是已够用。</p>
  <textarea class="memo" data-refit-note="ch09" rows="4" aria-label="第 9 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch09">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>K=2 初始椭圆错位，点「一次迭代」后对数似然从较低值明显上升，连续迭代 8 次左右趋平；点「重新初始化」再跑，似然停在另一个略低的值。把 K 改成 3，训练似然更高，但有一个成分只贴着两个点。下一步用验证集比较 K=2 与 K=3，并对协方差加下界；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>EM 分 E 步和 M 步，似然单调不降，但只能到局部最优，初值很重要。</p><p class="ne-why">病在哪：只背了性质，没写你用的 K、初值、迭代与似然读数，也没看到不同初值的终点差异，没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "E 步计算的 \\(Q(\\theta,\\theta^{(i)})\\) 是什么？",
                      "options": [
                              "对数似然关于隐变量后验的期望，E 步据此构造下界",
                              "隐变量的边缘分布，M 步可以直接对它求导并更新",
                              "参数在当前点的梯度，方向指向对数似然最大处",
                              "观测数据的真实对数似然，等于完全数据似然之和"
                      ],
                      "answer": 0,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 Q 函数当成隐变量边缘分布、参数梯度或已算出的真实似然；它其实是「在旧参数下对完全数据对数似然求后验期望」。</span><span class=\"ex-step\"><b>判准｜</b>E 步固定 \\(\\theta^{(i)}\\)，用隐变量后验 \\(P(Z\\mid Y,\\theta^{(i)})\\) 计算 \\(Q(\\theta,\\theta^{(i)})=\\sum_Z P(Z\\mid Y,\\theta^{(i)})\\log P(Y,Z\\mid\\theta)\\)。它把难解的 \\(\\log\\sum_Z\\) 换成对完全数据似然的加权和；M 步再对 θ 最大化 Q。</span><span class=\"ex-step\"><b>回看｜</b>在 EM 迭代台点一次「一次迭代」：椭圆被责任度 γ 拉向各簇，每一步都对应「固定旧参数算责任度 → 用责任度更新均值、协方差与权重」；对数似然读数随之上升。</span>"
              },
              {
                      "q": "EM 算法每次迭代对观测数据对数似然做了什么保证？",
                      "options": [
                              "一定找到观测数据对数似然的全局最大值并立即停止",
                              "每轮迭代后对数似然单调不减，但可能只到局部最优",
                              "先增后减，最终回到初始参数附近的对数似然值",
                              "在整个迭代过程中始终保持不变，只更新隐变量后验"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把「单调不降」读成「一定到全局最大」，或以为似然会先升后降、或全程不变。</span><span class=\"ex-step\"><b>判准｜</b>Jensen 不等式给出下界：\\(L(\\theta)\\ge Q(\\theta,\\theta^{(i)})+H\\)。E 步令下界在 \\(\\theta^{(i)}\\) 处与 L 相等，M 步再把下界抬高，因此 \\(L(\\theta^{(i+1)})\\ge L(\\theta^{(i)})\\)。但目标非凹、可行域复杂时，EM 只保证收敛到局部最优或鞍点，初值不同终点可能不同。</span><span class=\"ex-step\"><b>回看｜</b>在实验里点「自动迭代」：对数似然曲线单调上升后趋平，状态变「已收敛」；点「重新初始化」再跑，曲线仍单调，却可能停在另一个更低的似然值。这正是局部最优的现场。</span>"
              }
      ]
    },

    /* ================= 10 ================= */
    {
      n: 10,
      id: "hmm",
      part: "进阶篇",
      title: "隐马尔可夫模型",
      en: "Hidden Markov Model",
      short: "状态链与观测链的生成模型：前向-后向、Baum-Welch 与 Viterbi。",
      tags: ["序列模型", "动态规划", "无监督学习"],
      minutes: 19,
      labName: "天气与活动",
      body: String.raw`<p class="chapter-lede">天气与活动实验里切换「前向算法」与「Viterbi」：节点数字从 α 变成 δ，深浅是后验 γ；增删一条观测，前向概率与最优路径同时改道。同一条隐状态链，为何求和与取最大给出两种答案？参数未知时，Baum-Welch 怎样把它变成 EM？</p>
<p>隐马尔可夫模型（HMM）描述一条隐藏的状态链如何生成我们看到的一串观测。天气看不见，但“散步 / 购物 / 打扫”的活动能透露一点线索——这就是典型的 HMM 场景。它的两个假设是齐次马尔可夫性（下一状态只看当前状态）和观测独立性（当前观测只看当前状态），由此把整条序列的概率写成“初始分布 × 转移 × 发射”的连乘；先在格子上加减几条观测，看两种读数怎么一起变。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认观测序列与当前读数。先猜：再加一条「购物」观测，前向概率会变大还是变小？切到 <b>Viterbi</b>，猜最优路径会不会与每步 γ 最大的状态完全一致？把某条转移关系调低后，猜红色路径会继续走原路还是改道？写下预测，再添加观测与切换核对。</p>
</div>

<div class="lab" data-demo="hmm" data-kicker="LAB 10" data-title="天气与活动：前向概率与 Viterbi 解码" data-prompt="先保留默认观测序列，记下当前前向概率读数。先猜：再加一条「购物」观测，序列概率会变大还是变小？切到 Viterbi，猜最优路径会不会与每步 γ 最大的状态完全一致？把某条转移概率调低，最优路径会立刻改道吗？写下猜测再切换／添加观测核对。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">前向求和给序列概率，Viterbi 取最大给路径；解码路径不等于逐刻最优。</p></div>

<h2><span class="h-num">10.1</span>模型定义与两个假设</h2>
<p>回到刚才的实验：添加几条「散步／购物／打扫」观测，节点里显示前向概率 α 或 Viterbi δ，节点深浅是后验 γ，红色路径是 Viterbi 最优解码；切到「前向算法」，末时刻所有状态的概率求和得到序列概率；切回「Viterbi」，数字改为 δ，路径在每步取最大后回溯。删掉一条观测，两种读数一起重算。</p>
<p>求和得到「这条观测序列出现的机会」，取最大得到「最可能的状态路径」，参数学习则把隐状态当隐变量用 EM。三者共用两个假设与同一套递推骨架。</p>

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
<p>Viterbi 把“求和”换成“取最大”，同样用动态规划。格点上的每个 \(\delta_t(j)\) 记录“到 t 时刻为止、以状态 j 结尾的最优路径概率”，\(\psi\) 记下取到最大值的上一状态，解码时从终点沿指针回溯：</p>
<div class="formula"><div class="formula-body">\[ \delta_{t+1}(j)=\max_{1\le i\le N}\big[\delta_t(i)a_{ij}\big]\,b_j(o_{t+1}),\qquad \psi_{t+1}(j)=\arg\max_i\big[\delta_t(i)a_{ij}\big] \]</div><span class="formula-label">式 10.3</span></div>
<p>回溯 \(\psi\) 得到全局最优路径。注意：<strong>Viterbi 路径不等于每个时刻的 \(\gamma\) 最大状态</strong>，前者优化整条路径的联合概率。</p>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>HMM 由状态转移矩阵 A、观测发射矩阵 B 与初始分布 π 定义；在齐次马尔可夫与观测独立假设下，前向-后向求和算序列概率与后验，Viterbi 取最大解码路径，Baum-Welch 以 EM 估计参数。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 10 章隐马尔可夫模型的定义、概率计算、学习与解码整理，非逐字引文；本页实验为简化演示，状态、观测与转移参数由页面内置。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · Viterbi 路径与逐刻后验最大，报哪一条</span>
  <p><b>情形：</b>设想给出一段「散步、购物、打扫」观测，前向-后向算出每时刻的状态后验 γ：逐时刻取 γ 最大的状态，拼出的序列联合概率并非最高；Viterbi 给出联合概率最高的路径，却在某个时刻选了 γ 次高的状态。两条解码结果不一致。</p>
  <p><b>难点：</b>Viterbi 优化整条路径的联合概率 \(P(I\mid O,\lambda)\)；逐时刻取 γ 最大最小化逐位错误率，却可能拼出一条联合概率低、甚至不合理的路径。真实状态序列不可观测，二者都只是推断，各有各的最优标准。</p>
  <p><b>怎样判断：</b>要一条最可能的完整状态轨迹（如异常段定位、词性序列），用 Viterbi；要每个时刻的边缘后验、或最小化逐状态错误，用 γ 做后验解码；报告时说明用的是哪一种，并在高歧义段给出后验不确定度。可以这样检验：不把 Viterbi 路径叫作「真实状态」，也不因两种解码分歧就认为模型错；回到分歧位置的观测似然与转移概率，看是哪一侧把路径拉过去。</p>
</div>

<div class="takeaway"><p>HMM = <strong>状态马尔可夫链</strong> + <strong>观测发射</strong>。前向-后向求和解决概率，Viterbi 取最大解决解码，Baum-Welch 用 EM 解决学习。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 10 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你添加的观测、读到的前向概率或最优路径，再写下下次准备用哪种解码标准与什么证据来核对。</p>
  <textarea class="memo" data-refit-note="ch10" rows="4" aria-label="第 10 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch10">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>默认观测下前向概率读数较低；加一条「购物」后，末时刻 γ 偏向阴天，序列概率读数随之变化。切到 Viterbi，红色路径与每步 γ 最大并非完全一致，分歧出现在中间时刻。下一步删掉「打扫」再比一次两条解码路径；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>HMM 有两个假设，前向算法求和算概率，Viterbi 取最大解码，Baum-Welch 是 EM。</p><p class="ne-why">病在哪：没有写你加过哪条观测、前向概率或路径如何变、γ 与 Viterbi 在哪个时刻分歧，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "Viterbi 算法与前向算法的主要区别是？",
                      "options": [
                              "Viterbi 用动态规划，而前向算法逐条枚举全部状态路径再相加",
                              "Viterbi 取最大求最优路径，前向算法求和求所有路径的总概率",
                              "两者完全相同，只是把符号 α 换成了 δ，算出的结果数值相等",
                              "Viterbi 只能处理可观测状态，前向算法才能处理隐状态"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 Viterbi 当成「另一种枚举」或「只是换了符号」，忽略它把求和换成取最大；两者都不是逐条枚举。</span><span class=\"ex-step\"><b>判准｜</b>前向算法 \\(\\alpha_{t+1}(j)=b_j(o_{t+1})\\sum_i\\alpha_t(i)a_{ij}\\)，对上一层所有状态求和，末时刻再求和得 \\(P(O\\mid\\lambda)\\)；Viterbi 把求和换成 \\(\\max_i\\)，递推 \\(\\delta\\)，并记下回溯指针 \\(\\psi\\)，得到联合概率最大的状态序列。结构相同，算子不同。</span><span class=\"ex-step\"><b>回看｜</b>在实验里切「前向算法」与「Viterbi」：节点数字一个是 α、一个是 δ，红色路径只在该模式下出现；切回前向，看末时刻各状态 γ 与总和如何用来算序列概率。</span>"
              },
              {
                      "q": "Baum-Welch 算法本质上是？",
                      "options": [
                              "一种梯度下降，每步沿着对数似然梯度更新 A、B、π",
                              "EM 在 HMM 上的实现：E 步用 γ、ξ 算期望计数，M 步更新参数",
                              "Viterbi 的变体，通过反复回溯最优状态路径来学习参数",
                              "一种精确的全局优化算法，保证每次都能得到全局最大似然解"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 Baum-Welch 当成梯度下降、Viterbi 变体，或以为它能保证全局最优。</span><span class=\"ex-step\"><b>判准｜</b>HMM 的隐状态序列是隐变量。E 步用前向-后向算 γ（状态占用概率）与 ξ（相邻转移占用概率）作为期望计数；M 步按这些计数更新 A、B、π；这就是 EM 的 E/M 交替，对数似然单调不降但只到局部最优。</span><span class=\"ex-step\"><b>回看｜</b>在实验里添加观测后看 γ 深浅变化，再对照教材 Baum-Welch 的更新式；前方算法与后向算法给出的 γ 正是 E 步的输入，Viterbi 的 δ/ψ 只用于解码，不参与参数学习。</span>"
              }
      ]
    },

    /* ================= 11 ================= */
    {
      n: 11,
      id: "crf",
      part: "进阶篇",
      title: "条件随机场",
      en: "Conditional Random Field",
      short: "全局归一化的判别式序列模型：特征函数、前向后向与 Viterbi 解码。",
      tags: ["无向图模型", "序列标注", "全局归一化"],
      minutes: 18,
      labName: "序列标注格",
      body: String.raw`<p class="chapter-lede">标注格拖三个权重：节点深浅是各位置边缘概率，红色路径是当前最优标注；把「B-LOC→I-LOC」权重拖低，路径立刻回避 I-LOC。为何 MEMM 局部归一化带来标注偏置，CRF 对整条路径归一化一次就能避开？全局归一化又让训练与推断多付什么代价？</p>
<p>条件随机场（CRF）直接建模条件分布 \(P(y\mid x)\)，不假设观测之间独立，也不做局部归一化。它在序列标注任务（如命名实体识别）上长期占据主导地位。先拖权重看路径怎么改道，再回来问全局归一化到底换了什么。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看默认三个权重与红色路径，记下最优路径得分、log Z(x) 与合法路径数。先猜：把「B-LOC → I-LOC」权重拖到很低，最优路径会继续走 I-LOC 还是改道？log Z(x) 会跟着降，还是几乎不变？再把「大学→I-LOC」权重调高，猜路径与 log Z 各怎么变？写下预测，再拖滑块核对。</p>
</div>

<div class="lab" data-demo="crf" data-kicker="LAB 11" data-title="序列标注格：权重如何决定最优路径" data-prompt="先看默认三个权重与红色路径，记下最优路径得分、log Z(x) 与合法路径数。先猜：把「B-LOC → I-LOC」权重从默认值拖到很低，最优路径会继续走 I-LOC 还是改道？log Z(x) 会跟着降，还是几乎不变？再把「大学→I-LOC」权重调高，猜路径与 log Z 各怎么变？"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">全局归一化一次，路径分数不再被局部概率锁死；代价是前向-后向算 Z。</p></div>

<h2><span class="h-num">11.1</span>从无向图到线性链 CRF</h2>
<p>回到刚才的序列标注格：三个滑块分别控制「北京→B-LOC」「B-LOC→I-LOC」「大学→I-LOC」的权重；节点深浅表示由前向-后向算出的位置边缘概率 P(y<sub>t</sub>|x)，红色路径是枚举全部合法路径后得分最高的一条。把中间那条转移权重拖低，状态提示「转移权重过低，最优路径回避了 I-LOC」，红色路径改走 O 类，最优路径得分、log Z(x) 与合法路径数读数随之更新。</p>
<p>每个节点都有局部分数，但最终概率只在整条路径上归一化一次。这个选择正是 CRF 与 MEMM、HMM 的分水岭：MEMM 在每一步对转移归一化，某个状态若只有很少的合法去向，概率质量就被“锁”在局部；CRF 把整条序列的分数求和成 \(Z(x)\)，转移权重再低也只会让某些路径的得分相对变小，而不是直接被锁死。</p>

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

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>CRF 直接建模条件分布 \(P(y\mid x)\)，对整条路径全局归一化；特征可同时依赖观测与相邻标签，因此避免了 MEMM 的标注偏置，代价是配分函数 \(Z(x)\) 与边缘概率需要前向-后向计算。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 11 章条件随机场的定义、线性链、学习与预测整理，非逐字引文；本页实验为简化演示，标签集与特征权重由页面内置。</p>

<div class="grey-case">
  <span class="gc-label">灰区案例 · CRF 一定比 MEMM 好吗</span>
  <p><b>情形：</b>设想一支团队要在 200 词长的医学文本上做命名实体识别：MEMM 训练一轮不到一分钟、验证 F1 略低；线性链 CRF 训练慢十倍、F1 高约两个点，但序列一长、特征一多，内存就吃紧。项目只有一块旧显卡，还要支持在线增量更新。</p>
  <p><b>难点：</b>MEMM 的局部归一化会在「当前观测很弱、又几乎必然转移」的位置产生标注偏置，可能压住观测证据；CRF 的全局归一化避开这一偏差，却要为整条序列计算 Z(x) 与梯度，训练成本高。数据里偏置有多严重、序列多长、算力多少，都会改变答案，并不是「越先进越该选」。</p>
  <p><b>怎样判断：</b>先在验证集上按转移主导与观测主导的样本分层比较 F1 与校准，判断标注偏置是否真的伤到当前任务；再测训练/推断时间与内存，算在线更新成本。若偏置明显且离线训练可行，选 CRF；若算力紧、偏置影响小，MEMM 或更强的局部模型可能更划算。可以这样检验：不靠「CRF 理论更优」直接拍板，也不因为 MEMM 有偏置就判它出局；用分层误差、成本预算与可维护性共同决定。</p>
</div>

<div class="takeaway"><p>CRF = <strong>无向图上的对数线性模型</strong> + <strong>全局归一化</strong> + <strong>前向后向推断</strong>。它为序列标注提供了灵活且无偏置的建模方式。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 11 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下你拖过的权重、最优路径与 log Z(x) 读数，再写下下次准备怎样判断全局归一化是否真的改变了决策。</p>
  <textarea class="memo" data-refit-note="ch11" rows="4" aria-label="第 11 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch11">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>默认发射权重较高时，红色最优路径给出 B-LOC → I-LOC → I-LOC 这类标注；把「B-LOC → I-LOC」权重拖低后，路径改走 O 类，状态栏提示回避 I-LOC，log Z(x) 也随之下降。把「大学→I-LOC」权重调高，路径在末词回到 I-LOC，节点深浅改变。下一步只调发射权重、保持转移很低，看路径能否被观测证据拉回；明晚回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>CRF 用全局归一化避免标注偏置，用前向-后向算 Z(x)，用 Viterbi 解码。</p><p class="ne-why">病在哪：只有定义与结论，没写你拖过哪条权重、红色路径怎么改道、log Z(x) 与节点深浅读数如何变，也没有下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "CRF 与 MEMM 的关键区别是什么？",
                      "options": [
                              "CRF 是生成模型，需要为观测序列建模联合分布 P(x,y)",
                              "CRF 对整条序列做全局归一化，避免局部归一化带来的标注偏置",
                              "CRF 不需要定义任何特征函数，所有转移概率都是固定值",
                              "CRF 在每个位置分别归一化，因此推断速度比 MEMM 更快"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把 CRF 与 HMM 的生成模型身份混在一起，或以为 CRF 不做归一化、或在每个位置局部归一化；这恰好把 MEMM 的做法安到了 CRF 头上。</span><span class=\"ex-step\"><b>判准｜</b>MEMM 在每一步做局部归一化 \\(P(y_t\\mid y_{t-1},x)\\)，当某个状态只有很少的转移去向时，概率质量会被「锁」在局部，观测证据被压低，即标注偏置。CRF 对整条路径统一归一化 \\(P(y\\mid x)=\\exp(\\sum w_k f_k(y,x))/Z(x)\\)，每个局部权重通过 \\(Z(x)\\) 全局影响所有路径，不存在逐位置概率锁死。</span><span class=\"ex-step\"><b>回看｜</b>在序列标注格里把「B-LOC → I-LOC」权重拖低：红色最优路径改走 O 类，而节点边缘概率 \\(P(y_t\\mid x)\\) 由所有路径加权得到；读 log Z(x) 与最优路径得分的变化，体会全局归一化如何让局部权重影响整条序列。</span>"
              },
              {
                      "q": "线性链 CRF 中计算配分函数 \\(Z(x)\\) 使用的是？",
                      "options": [
                              "枚举全部合法路径，逐条计算分数后再相加，规模可控",
                              "前向-后向算法：用矩阵形式递推，与 HMM 的计算结构相同",
                              "对权重做梯度下降，直接优化配分函数 Z(x) 的值",
                              "用 Viterbi 取最大路径，以最大路径分数近似 Z(x)"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把配分函数当成「枚举所有路径」或「用 Viterbi 最大路径近似」，或者把梯度下降这种优化算法当成计算 Z 的方法。</span><span class=\"ex-step\"><b>判准｜</b>线性链上局部因子只涉及相邻位置，把转移与发射写成矩阵后，\\(Z(x)\\) 就是这些矩阵连乘再求和的标量；前向递推逐位置求向量-矩阵乘积，复杂度对序列长度线性，和 HMM 前向算法同构。Viterbi 只是把求和换成取最大，不能给出 Z(x)。</span><span class=\"ex-step\"><b>回看｜</b>在实验里拖滑块：最优路径得分只是所有路径中的最大值，而 log Z(x) 由整个格子的合法路径共同贡献；看红色路径切换时 log Z(x) 仍在连续变化，说明它不是最大路径分数。</span>"
              }
      ]
    },

    /* ================= 12 ================= */
    {
      n: 12,
      id: "summary",
      part: "总结篇",
      title: "监督学习方法总结",
      en: "Putting It All Together",
      short: "把十一类方法放回一张表：模型、策略、算法，以及什么时候用哪个。",
      tags: ["横向对比", "方法选择", "结业"],
      minutes: 14,
      labName: "方法罗盘",
      body: String.raw`<p class="chapter-lede">方法罗盘先点「无监督」，12 种方法只剩 EM、HMM 等少数几行；再点「序列」，HMM 与 CRF 留下；点回「全部」，各方法在模型、策略、算法三列各归其位。面对一份 300 行的表格数据，线性模型、提升树、SVM 都能跑，你凭什么选？</p>
<p>单独看每个方法都很清楚，合在一起容易迷失。这一章只回答一个问题：<strong>怎样把方法放回同一张坐标系里</strong>——每个方法都写成“模型、策略、算法”三行：假设空间是什么，经验风险加不加惩罚项、加哪一种，用什么算法求解最优化。先在罗盘上点几下筛选芯片，看候选清单怎样缩到只剩几行。</p>

<div class="predict-prompt">
  <span class="pp-label">先猜后拉</span>
  <p>先看罗盘默认「全部」下的 12 行与计数读数。先猜：点「无监督」后还剩几种方法？再叠加「序列」后剩哪几种？点「生成」或「判别」各会留下多少行？把预测写下来，再点筛选芯片核对表格与计数。</p>
</div>

<div class="lab" data-demo="compass" data-kicker="LAB 12" data-title="方法罗盘：按数据与任务筛选模型" data-prompt="先看方法罗盘默认「全部」下的 12 行。先猜：点「无监督」后还剩几种方法？再点「序列」后剩哪几种？如果把「可解释」也当筛选条件，哪些方法会被留下？写下预测，再点筛选芯片核对计数与表格行。"></div>

<div class="wb-conclusion"><span class="wc-label">观察结论</span><p class="wc-text">先按数据形态缩小候选，再用假设、样本量与代价定方案。</p></div>

<h2><span class="h-num">12.1</span>一张表看完全书</h2>
<p>回到刚才的罗盘：初始表格列出 12 类方法的模型、策略、算法与典型场景；点「无监督」，只剩 EM、HMM 等无监督可用的条目；再点「序列」，留下 HMM 与 CRF；点「判别」或「生成」，两派分开。计数读数显示当前筛选后还剩多少种方法。每点一次筛选，都在用数据形态缩小候选集。</p>
<p>方法选择先被数据形态约束，再被假设、样本量、可解释性与算力约束：同一个假设空间，样本量越大、\(\lambda\) 越小，模型越敢拟合细节；把这一章当成一次复盘，用同一套三要素去读每一行。</p>

<p>所有方法都可以回答三个问题：模型是什么样（假设空间）、按什么准则挑（损失 + 正则）、用什么算法求解。下表把 11 类方法并排放在一起。</p>
<p>试试按条件筛选：如果你只有无标签数据，或者需要序列输出，表里还剩哪些方法？</p>

<div class="key-thesis">
  <span class="kt-label">核心命题</span>
  <p>模型没有绝对优劣，只有与数据形态、假设、样本量、可解释性与代价的匹配程度；模型、策略、算法三要素，是横向比较 12 类方法时同一把尺子。</p>
</div>
<p class="provenance"><b>出处与口径：</b>据李航《统计学习方法（第 2 版）》第 12 章监督学习方法总结与全书各章整理，非逐字引文；本页罗盘为简化筛选器，只按标签、任务与模型族做粗筛。</p>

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

<div class="grey-case">
  <span class="gc-label">灰区案例 · 集成模型高 4 个点，但业务要能解释</span>
  <p><b>情形：</b>设想一份 300 行的信贷表格数据：逻辑斯谛回归交叉验证准确率 0.82，梯度提升树 0.86；但风控团队要求每一笔拒贷都能给客户一条可读的理由，且数据每季度更新、样本量不大。</p>
  <p><b>难点：</b>0.86 看起来更高，可 4 个点的差距在 300 行上可能落在交叉验证标准误内；提升树的特征重要性与 SHAP 解释不等于逐笔规则，维护与重训成本也更高。选线性模型，可能牺牲真实精度；选集成模型，又可能无法满足合规解释与稳定性。</p>
  <p><b>怎样判断：</b>先算验证分数的标准误与置信区间，看 4 个点是否显著；再按「可解释性、稳定性、维护成本、上线延迟」列约束。若解释是硬约束，可从逻辑斯谛回归或单棵浅树起步，把提升树作为挑战者；只有当精度增益稳定超过解释代价时，才考虑用可解释代理或受限集成。可以这样检验：不把交叉验证最高分当唯一标准，也不用「可解释」一句话拒绝所有复杂模型；把误差棒、业务代价与回退方案一起写进决策。</p>
</div>

<div class="takeaway"><p>模型没有绝对优劣，只有<strong>与数据、任务、代价的匹配程度</strong>。比较时问清三件事：假设空间多大、目标函数怎么选、优化算法付多少代价。</p></div>

<div class="refit-note voice-note">
  <div class="refit-note-head">
    <span class="refit-note-label">手记</span>
    <b>把第 12 章的做法带回下一次判断</b>
    <span class="refit-note-status" data-refit-note-status aria-live="polite">自动保存在本机</span>
  </div>
  <p class="refit-note-guide">记下一个你真正要做的方法选择，把数据形态、候选清单与取舍依据写清，下次用验证误差核对。</p>
  <textarea class="memo" data-refit-note="ch12" rows="4" aria-label="第 12 章手记" placeholder="① 我卡住的读数：&#10;② 下一步回拉：&#10;③ 何时回看："></textarea>
  <div class="refit-note-actions"><button class="btn btn--ghost btn--small" type="button" data-refit-note-clear="ch12">清空这条手记</button></div>
  <details class="note-example">
    <summary>对比两种写法</summary>
    <div class="ne-grid">
      <div class="ne-good"><b>合格范例</b><p>在罗盘点「无监督」只剩 EM、HMM 等几行；叠加「序列」后只剩 HMM 与 CRF。回到自己的 300 行信贷表：先试逻辑斯谛回归做基线，交叉验证 0.82；再试提升树看能否稳定高出 2 个点以上，同时算解释与维护成本。下一步把验证集重复五次看误差棒；周五回看。</p></div>
      <div class="ne-bad"><b>有待改进的写法</b><p>没有最好的模型，只有最合适的模型；要按数据、任务和代价来选，先做基线再上复杂模型。</p><p class="ne-why">病在哪：只有口号，没有你筛出的候选、验证分数或代价，也没有具体的下一步与回看时间。</p></div>
    </div>
  </details>
</div>
`,
      quiz: [
              {
                      "q": "只有无标签数据、希望发现潜在分组，最适合先考虑？",
                      "options": [
                              "支持向量机，因为它有最大间隔，适合找不到标签的数据",
                              "EM 算法或高斯混合：把隐变量当未观测标签，做无监督聚类",
                              "AdaBoost，因为它能逐轮放大被分错的样本并纠正",
                              "逻辑斯谛回归，只要把正则化强度调大就能自动聚类"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>没有标签时还去挑判别式监督模型，或以为调大正则、换损失就能让监督模型「无师自通」地分组。</span><span class=\"ex-step\"><b>判准｜</b>无标签时无法直接做判别式监督学习。EM 把隐变量视为缺失标签，交替估计后验与参数；高斯混合与 k-means 都是典型的无监督聚类。SVM、AdaBoost、逻辑斯谛回归都需要标签来定义损失或间隔。</span><span class=\"ex-step\"><b>回看｜</b>在方法罗盘点「无监督」：EM、HMM 等行被保留，SVM、AdaBoost、逻辑斯谛回归被筛掉；再看「典型场景」栏，聚类与密度估计的目标是发现潜在分组，而非预测已知类别。</span>"
              },
              {
                      "q": "需要为序列中每个词打标签，且特征包含丰富的上下文，优先考虑？",
                      "options": [
                              "逻辑斯谛回归，因为它输出校准概率并且可解释性强",
                              "条件随机场：直接建模整条标签序列，特征可含上下文",
                              "感知机，因为它对序列数据天然具有全局归一化的优势",
                              "朴素贝叶斯，因为条件独立假设最适合相邻标签之间的强依赖"
                      ],
                      "answer": 1,
                      "explain": "<span class=\"ex-step\"><b>误判｜</b>把「输出类别」当成序列标注的全部，忽略相邻标签之间的转移依赖与整条路径的归一化；或者把朴素贝叶斯的条件独立假设当成优点。</span><span class=\"ex-step\"><b>判准｜</b>序列标注的决策是整条标签序列。CRF 用状态特征与转移特征直接建模 \\(P(y\\mid x)\\)，对整条路径全局归一化，特征可包含丰富上下文；比逐位置独立分类更稳健。HMM 是生成模型、需观测独立假设；MEMM 局部归一化有标注偏置。</span><span class=\"ex-step\"><b>回看｜</b>在方法罗盘点「序列」：HMM 与 CRF 留下；再回看第 11 章实验，把 B→I 权重拖低后最优路径改道，说明转移约束直接参与全局解码，而不是每个词独立投票。</span>"
              }
      ]
    }

  ];

  SL.beginner = {
      "intro": {
          "oneLine": "统计学习就是“看例子 → 找规律 → 猜新情况”。",
          "analogyTitle": "教小孩认猫",
          "analogy": "你不需要告诉他“猫有 32 块骨骼”，只要给他看很多猫的照片；看多了，他见到没见过的猫也能认出来。模型就是从例子里学到的“认猫规则”。",
          "mustKnow": [
              "模型是一个带旋钮的函数：输入特征，输出预测。",
              "训练就是不断微调旋钮，让预测和答案的差距变小。",
              "在没见过的数据上表现好，才叫真的学会了（泛化）。"
          ],
          "symbols": [
              [
                  "x",
                  "一个样本的输入，比如一套房子的面积、房龄"
              ],
              [
                  "y",
                  "这个样本的正确答案，比如房价"
              ],
              [
                  "f(x)",
                  "模型给出的预测值"
              ],
              [
                  "误差 / 损失",
                  "预测和答案差多少，越小越好"
              ]
          ],
          "labSteps": [
              "把“多项式阶数”从 1 拖到 12，同时盯住训练误差和测试误差两个数。",
              "找到测试误差最低的阶数，再继续调高，看它怎样变差。",
              "把 L2 正则化 λ 调大，观察模型从“神经质”变回“平滑”。"
          ],
          "notes": [
              {
                  "h": "机器是怎么“学”的",
                  "p": "先随便定一个规则，拿训练样本试；错得多就调整规则，错得少就保留。所有监督学习都在重复这个循环。"
              },
              {
                  "h": "为什么背题不等于会做题",
                  "p": "模型太复杂时，会把训练集里的噪声也背下来。训练分数很高，换一批新题就露馅——这就是过拟合。"
              },
              {
                  "h": "先记住这三个词",
                  "p": "模型（拿什么猜）、策略（怎么算错）、算法（怎么调）。后面每一章，都只是这三件事的不同组合。"
              }
          ],
          "quiz": {
              "q": "训练时表现很好、见到新数据却很差，这种现象叫什么？",
              "options": [
                  "欠拟合",
                  "过拟合",
                  "没有收敛"
              ],
              "answer": 1,
              "explain": "模型把训练集的细节甚至噪声也背下来了，换一批新数据就失效，这就是过拟合。"
          }
      },
      "perceptron": {
          "oneLine": "感知机就是“画一条直线把两类点分开，分错了就转一下”。",
          "analogyTitle": "用直尺分开红豆和绿豆",
          "analogy": "桌上红豆和绿豆混在一起，你拿一把直尺把它们隔开。每发现一颗放错边的豆子，就把直尺稍微转一点，直到两边都干净。",
          "mustKnow": [
              "模型是一条直线（高维时叫超平面），由 w 和 b 决定位置。",
              "只有分错的点会推动直线；分对的点不产生作用。",
              "两类点能被直线分开时，它一定能在有限步内停下。"
          ],
          "symbols": [
              [
                  "w",
                  "直线的方向：往哪边倾斜"
              ],
              [
                  "b",
                  "直线的偏移：离原点多远"
              ],
              [
                  "η",
                  "学习率：每次调整的步子大小"
              ],
              [
                  "sign(...)",
                  "取符号：括号里是正数输出 +1，负数输出 −1"
              ]
          ],
          "labSteps": [
              "先点几次“单步更新”，注意哪颗点被圈了出来——它一定被分错了。",
              "点“自动训练”，看直线停下时还有没有误分类点。",
              "切到“对偶形式”，样本旁的 α 表示它被用来调整了多少次。"
          ],
          "notes": [
              {
                  "h": "为什么只看错题",
                  "p": "分对的点已经不需要改；分错的点才告诉你“该往哪边推”。这就是“误分类驱动”。"
              },
              {
                  "h": "它有什么局限",
                  "p": "只能画直线。如果数据像两个互相套住的圆环，它永远分不开；而且能分开时，答案也不唯一。"
              },
              {
                  "h": "下一步",
                  "p": "既然有很多条线都能分开，能不能挑一条“最中间”的？这就是第 7 章的支持向量机。"
              }
          ],
          "quiz": {
              "q": "感知机每次更新参数时，使用的是哪些样本？",
              "options": [
                  "全部样本",
                  "被分错的样本",
                  "离直线最远的样本"
              ],
              "answer": 1,
              "explain": "分对的点损失为 0，不产生梯度；只有误分类点会推动参数更新。"
          }
      },
      "knn": {
          "oneLine": "k 近邻就是“看看附近 k 个邻居是谁，少数服从多数”。",
          "analogyTitle": "问邻居哪家早餐店好",
          "analogy": "刚搬到一个新小区，想知道哪家早餐店好。你问离自己最近的 5 户邻居：3 户推荐 A、2 户推荐 B，那就选 A。",
          "mustKnow": [
              "它几乎不训练，只把训练数据存起来，预测时现算距离。",
              "k 太小容易被个别噪声带偏；k 太大又会把远处的意见也算进来。",
              "“距离怎么定义”会直接改变结果，常用欧氏距离和曼哈顿距离。"
          ],
          "symbols": [
              [
                  "k",
                  "参考几个邻居"
              ],
              [
                  "d(x,z)",
                  "两个样本之间的距离"
              ],
              [
                  "投票",
                  "邻居里哪类多就判哪类；也可以按距离远近加权"
              ],
              [
                  "留一误差",
                  "每次留一个样本不参与，用它检验预测对不对"
              ]
          ],
          "labSteps": [
              "先把 k 调到 1，观察边界是否碎成一块块。",
              "再把 k 拉到 15，看边界变平滑，留一误差怎样变化。",
              "点击画布添加几个点，或切换距离度量，看预测区域怎样重画。"
          ],
          "notes": [
              {
                  "h": "为什么说它“懒”",
                  "p": "训练阶段什么都不做，预测时才和所有样本算距离。样本多时预测会慢，所以才有 kd 树来加速。"
              },
              {
                  "h": "k 怎么选",
                  "p": "没有万能值。类别边界复杂就用小一点的 k；噪声多就用大一点的 k，并用交叉验证来挑。"
              },
              {
                  "h": "维度灾难",
                  "p": "维度越高，点与点之间越“一样远”，邻居的含义变弱。这不是 kNN 独有的问题。"
              }
          ],
          "quiz": {
              "q": "k 从 1 增加到 15，决策边界通常会怎样变化？",
              "options": [
                  "更破碎",
                  "更平滑",
                  "完全不变"
              ],
              "answer": 1,
              "explain": "k 越大，参考的邻居越多，投票结果越平滑，对噪声更稳健。"
          }
      },
      "naivebayes": {
          "oneLine": "朴素贝叶斯把“每个词提供的证据”加起来，判断这封邮件更像哪一类。",
          "analogyTitle": "医生根据症状判断感冒",
          "analogy": "医生看到发烧、咳嗽、流鼻涕，会分别给“感冒”加一点分。每个症状都不是决定性的，但合起来就很有说服力。",
          "mustKnow": [
              "用贝叶斯公式：后验 ∝ 先验 × 似然。",
              "“朴素”指假设各个特征在给定类别下互不影响；这个假设通常不真，但计算很省。",
              "平滑是救命稻草：某个词没见过，不等于它不可能出现。"
          ],
          "symbols": [
              [
                  "P(A)",
                  "A 发生的概率，取值在 0 到 1 之间"
              ],
              [
                  "P(A|B)",
                  "已知 B 发生时，A 的概率"
              ],
              [
                  "先验",
                  "还没看邮件内容时，对垃圾邮件的初始判断"
              ],
              [
                  "α",
                  "平滑参数：给没见过的词留一点保底概率"
              ]
          ],
          "labSteps": [
              "点“正常邮件”和“垃圾邮件”预设，对比后验概率条。",
              "把 α 拖到 0，再选一个某类里没出现过的词，看零概率陷阱。",
              "把先验 P(spam) 拉高或拉低，观察判定怎样变化。"
          ],
          "notes": [
              {
                  "h": "为什么用“概率乘积”",
                  "p": "条件独立假设把“同时出现很多词”拆成每个词概率相乘。取对数后变成相加，既好算又不容易数值下溢。"
              },
              {
                  "h": "零概率陷阱",
                  "p": "只要有一个词在某一类里从未出现，连乘就变成 0。加 α 相当于给每个词一次“保底出场机会”。"
              },
              {
                  "h": "它适合什么",
                  "p": "文本、垃圾邮件、小样本高维数据。训练快，常常是很强的基线。"
              }
          ],
          "quiz": {
              "q": "拉普拉斯平滑（加上 α）主要解决什么问题？",
              "options": [
                  "先验概率估计不准",
                  "没见过的特征让概率变成 0",
                  "特征数量太多"
              ],
              "answer": 1,
              "explain": "给所有特征值加一个正数，避免“没见过就判死刑”，这就是平滑的作用。"
          }
      },
      "tree": {
          "oneLine": "决策树就是一连串 if-else 问题，每次都挑“最能排除可能性”的问题来问。",
          "analogyTitle": "猜人物游戏",
          "analogy": "先问“是男是女”，再问“戴不戴眼镜”。问题问得好，几下就能猜到答案。决策树自动挑这种“性价比最高”的问题。",
          "mustKnow": [
              "熵表示当前有多混乱；信息增益表示问完问题后混乱减少了多少。",
              "每次选信息增益最大（或基尼指数下降最多）的特征来分裂。",
              "树太深会把训练集背下来，所以要限制深度或剪枝。"
          ],
          "symbols": [
              [
                  "H(D)",
                  "数据集 D 的混乱程度（熵）"
              ],
              [
                  "g(D,A)",
                  "用特征 A 提问后混乱减少的量（信息增益）"
              ],
              [
                  "Gini",
                  "另一种衡量混乱的指标，越小越纯"
              ],
              [
                  "剪枝",
                  "把没用的分支砍掉，防止死记硬背"
              ]
          ],
          "labSteps": [
              "依次点 ID3、C4.5、CART，看根节点选的特征有没有变化。",
              "把“最大深度”从 4 调到 1，观察树变简单、准确率怎样变化。",
              "改底部天气/温度等取值，看红色路径走到哪个叶子、得到什么预测。"
          ],
          "notes": [
              {
                  "h": "熵的直觉",
                  "p": "如果一筐球全是红色，熵是 0（完全不混乱）；红蓝各一半，熵最大（最混乱）。我们希望分完组后每组都尽量纯。"
              },
              {
                  "h": "信息增益 vs 增益率",
                  "p": "信息增益偏爱取值多的特征（把数据切得很碎，看起来纯）。增益率除以“切分本身的代价”，把这种偏好压下去。"
              },
              {
                  "h": "为什么它好解释",
                  "p": "每个预测都能写成一条“如果…那么…”的路径，这是树模型最大的优点。"
              }
          ],
          "quiz": {
              "q": "决策树选择分裂特征时，希望信息增益怎样？",
              "options": [
                  "越大越好",
                  "越小越好",
                  "等于 0"
              ],
              "answer": 0,
              "explain": "信息增益越大，说明问完这个问题后混乱减少得越多，这个特征越值得先问。"
          }
      },
      "logistic": {
          "oneLine": "逻辑回归先把特征加总成一个分数，再用 S 形曲线把它变成 0 到 1 的概率。",
          "analogyTitle": "考试总分与通过概率",
          "analogy": "考试先算总分，再根据分数线给出“通过的概率”。总分越高，通过概率越接近 1，但永远不会超过 1。",
          "mustKnow": [
              "sigmoid 把任意实数压到 0 和 1 之间，适合表示概率。",
              "训练目标是让“正确答案的概率”越大越好，等价于最小化交叉熵。",
              "最大熵是另一个视角：在满足已知约束的前提下选最不偏心的分布。"
          ],
          "symbols": [
              [
                  "σ(z)",
                  "sigmoid 函数：把分数 z 变成概率"
              ],
              [
                  "w·x+b",
                  "线性得分：每个特征乘权重再相加"
              ],
              [
                  "交叉熵",
                  "衡量预测概率和真实答案差多少"
              ],
              [
                  "exp / log",
                  "指数与对数，用来把乘除变成加减"
              ]
          ],
          "labSteps": [
              "在第一个页签点几次“单步梯度下降”，看直线怎样转向。",
              "点“直接训练至收敛”，观察背景概率从模糊变清晰。",
              "切到“最大熵”页签，拖动骰子期望 μ，看分布从均匀变成一边倒。"
          ],
          "notes": [
              {
                  "h": "为什么不用直线直接输出概率",
                  "p": "直线会跑到 0 以下或 1 以上，没法解释成概率。S 形曲线正好把范围压住。"
              },
              {
                  "h": "训练在做什么",
                  "p": "调 w 和 b，让训练样本的“正确类别概率”连乘最大。取对数后，就变成交叉熵最小。"
              },
              {
                  "h": "最大熵的一句话",
                  "p": "除了已知信息，不要额外假设。骰子只知道平均点数是 5，那就在所有满足这个条件的分布里，选最均匀的那个。"
              }
          ],
          "quiz": {
              "q": "sigmoid 函数的输出范围是？",
              "options": [
                  "任意实数",
                  "0 到 1 之间",
                  "−1 到 1 之间"
              ],
              "answer": 1,
              "explain": "sigmoid 把整个实数轴映射到 (0, 1)，正好可以当作概率使用。"
          }
      },
      "svm": {
          "oneLine": "SVM 在所有能分开两类的线里，挑一条离两边都最远的；分不开时用核函数换个视角再切。",
          "analogyTitle": "在两军营地之间画边界",
          "analogy": "最安全的位置是正中间：两边都留出尽量宽的缓冲带。只有最靠近边界的哨兵（支持向量）决定边界画在哪。",
          "mustKnow": [
              "最大化间隔，而不是随便找一条能分开的线。",
              "只有支持向量真正影响结果，其他样本挪动一点没关系。",
              "核函数让“直线”在高维空间里变弯，从而处理圆环、月亮形数据。"
          ],
          "symbols": [
              [
                  "间隔",
                  "边界到最近样本的距离，越大越稳"
              ],
              [
                  "支持向量",
                  "离边界最近、真正决定边界的样本"
              ],
              [
                  "C",
                  "容忍度：越大越不容忍分错"
              ],
              [
                  "γ (gamma)",
                  "RBF 核的作用范围：越大越关注局部的点"
              ],
              [
                  "K(x,z)",
                  "核函数：不算高维坐标，只算高维内积"
              ]
          ],
          "labSteps": [
              "在“线性可分”数据上保持线性核，观察间隔带和支持向量圈。",
              "切到“月亮”或“圆环”，先看线性核无能为力，再切 RBF 核。",
              "调大或调小 C 与 γ，观察边界从平滑到弯曲、支持向量数量变化。"
          ],
          "notes": [
              {
                  "h": "为什么最中间的线更好",
                  "p": "边界离样本越远，新样本稍微偏一点也不会越界，泛化更稳。这就是“最大间隔”的直觉。"
              },
              {
                  "h": "支持向量是什么",
                  "p": "想象把其他点全部删掉，只留下贴着间隔带的几个点，边界仍然不变。它们是解的全部依据。"
              },
              {
                  "h": "核技巧的魔法",
                  "p": "不用真的把数据送到高维，只要知道高维里的内积，就能训练。RBF 核相当于把每个点变成一座小山。"
              }
          ],
          "quiz": {
              "q": "SVM 希望最大化什么？",
              "options": [
                  "训练误差",
                  "间隔（两类之间的缓冲带宽度）",
                  "支持向量的数量"
              ],
              "answer": 1,
              "explain": "最大间隔让决策边界离两类样本都尽量远，从而对新样本更稳健。"
          }
      },
      "adaboost": {
          "oneLine": "AdaBoost 让一群“比瞎猜略强”的小模型轮流补错题，最后按水平加权投票。",
          "analogyTitle": "同学互相检查作业",
          "analogy": "几个成绩一般的同学互相检查作业。每个人都重点看前面的人做错的题，最后把大家的答案按可信度综合起来，往往比单个人强。",
          "mustKnow": [
              "弱分类器只要比 50% 好一点就够用。",
              "每轮把分错的样本权重调大，逼下一个分类器关注它们。",
              "每个弱分类器按错误率获得话语权：错得越少，说话越算数。"
          ],
          "symbols": [
              [
                  "ε",
                  "当前弱分类器的加权错误率"
              ],
              [
                  "α",
                  "它的投票权重，错误率越低越大"
              ],
              [
                  "w",
                  "每个训练样本的权重，分错的会被调大"
              ],
              [
                  "G(x)",
                  "最终的加权投票结果"
              ]
          ],
          "labSteps": [
              "点“训练一轮”，看哪些圆点变大——它们刚被分错。",
              "点“连续 5 轮”，观察背景决策区域怎样从简单变得贴合数据。",
              "继续训练到 15 到 20 轮，看集成误差曲线降到接近 0。"
          ],
          "notes": [
              {
                  "h": "为什么关注错题",
                  "p": "如果每次都只看已经会的题，进步会很慢。调大错题权重，相当于让下一个模型专门补短板。"
              },
              {
                  "h": "会不会过拟合",
                  "p": "理论上只要弱分类器比随机好一点，训练误差就指数下降；但噪声太大时，AdaBoost 也会把噪声当重点，需要控制轮数。"
              },
              {
                  "h": "和随机森林有什么不同",
                  "p": "随机森林是很多棵树各自独立再平均，主要降方差；AdaBoost 是串行补错，主要降偏差。"
              }
          ],
          "quiz": {
              "q": "AdaBoost 每轮结束后，被分错的样本权重会怎样？",
              "options": [
                  "变大",
                  "变小",
                  "保持不变"
              ],
              "answer": 0,
              "explain": "权重乘以 exp(−α·y·G(x))：分错时指数为正，权重被放大，下一个分类器就会更关注它。"
          }
      },
      "em": {
          "oneLine": "当数据背后有看不见的分组时，EM 先猜分组，再根据猜测更新参数，如此反复。",
          "analogyTitle": "两袋混在一起的糖果",
          "analogy": "两袋不同口味的糖混在一起，你不知道每颗属于哪袋。先按当前猜测把糖分开，再分别估计两袋的口味比例，然后再重新分……反复几次就稳定了。",
          "mustKnow": [
              "隐变量是看不到、但会影响数据的量，比如每颗糖属于哪一袋。",
              "E 步：固定参数，猜每个样本属于各组的“责任度”。",
              "M 步：固定责任度，重新估计每组的中心、形状和比例。"
          ],
          "symbols": [
              [
                  "z",
                  "隐变量：看不见的分组或状态"
              ],
              [
                  "γ",
                  "责任度：这个样本有多大可能属于某一组"
              ],
              [
                  "π",
                  "每组的混合比例"
              ],
              [
                  "θ",
                  "模型参数（均值、方差/协方差等）"
              ]
          ],
          "labSteps": [
              "点一次“一次迭代”，看椭圆和圆点颜色是否开始对齐。",
              "连点十几次，观察对数似然曲线上升并逐渐变平。",
              "把 K 改成 2 或 4，或点“重新初始化”，体会初值对结果的影响。"
          ],
          "notes": [
              {
                  "h": "鸡生蛋的问题",
                  "p": "知道分组就能估参数，知道参数就能分组，但两个都不知道。EM 的做法是先随便猜一个，然后交替修正。"
              },
              {
                  "h": "为什么似然只升不降",
                  "p": "E 步和 M 步都在优化同一个下界，数学上保证每轮观测数据的似然不减。但不保证到达全局最高点。"
              },
              {
                  "h": "初值为什么重要",
                  "p": "EM 容易停在局部最优。换个初始化，可能得到不同的分组结果，所以实践中常多跑几次取最好的。"
              }
          ],
          "quiz": {
              "q": "EM 的 E 步主要在做什么？",
              "options": [
                  "更新模型参数",
                  "估计隐变量的后验（责任度）",
                  "计算测试误差"
              ],
              "answer": 1,
              "explain": "E 步固定当前参数，用隐变量后验作为“软分组”，M 步再据此更新参数。"
          }
      },
      "hmm": {
          "oneLine": "HMM 认为你看到的活动背后，有一条看不见的天气链在变化；天气决定活动，也会自己转移。",
          "analogyTitle": "看不见的天气",
          "analogy": "朋友每天发“跑步/购物/打扫”的朋友圈，你据此猜他那里是晴、阴还是雨。天气看不见，但活动会透露线索。",
          "mustKnow": [
              "有两层：隐藏状态（天气）和观测（活动）。",
              "两条规则：天气按转移概率变化；当前活动只由当前天气决定。",
              "求总概率用前向算法（求和），求最可能天气链用 Viterbi（取最大）。"
          ],
          "symbols": [
              [
                  "A",
                  "状态转移矩阵：今天晴，明天各天气的概率"
              ],
              [
                  "B",
                  "发射矩阵：某种天气下做某项活动的概率"
              ],
              [
                  "π",
                  "初始状态概率"
              ],
              [
                  "α / δ",
                  "前向概率 / Viterbi 的部分最优得分"
              ]
          ],
          "labSteps": [
              "点“散步/购物/打扫”添加观测，观察格子上各状态的颜色变化。",
              "先在“前向算法”页签看 P(O|λ)，再切到 Viterbi 看最优路径。",
              "对比节点里的百分比（后验）与 Viterbi 路径：它们不是一回事。"
          ],
          "notes": [
              {
                  "h": "为什么要用动态规划",
                  "p": "直接枚举所有天气链是指数级的。前向算法把“到当前时刻为止的所有路径”压成一个数，复杂度降到与序列长度成正比。"
              },
              {
                  "h": "求和 vs 取最大",
                  "p": "前向算法问“所有可能天气链加起来，出现这串活动的总概率是多少”；Viterbi 问“哪一条天气链最可能”。"
              },
              {
                  "h": "三个基本问题",
                  "p": "算概率（前向）、学参数（Baum-Welch，即 EM）、解状态（Viterbi）。这就是 HMM 的全部主线。"
              }
          ],
          "quiz": {
              "q": "Viterbi 算法求的是？",
              "options": [
                  "观测序列的总概率",
                  "最可能的状态序列",
                  "模型参数"
              ],
              "answer": 1,
              "explain": "Viterbi 把求和换成取最大，找的是整条路径联合概率最大的隐藏状态序列。"
          }
      },
      "crf": {
          "oneLine": "CRF 给整条标注序列打一个总分，再和所有合法序列的总分比较，挑分数最高的一条。",
          "analogyTitle": "翻译整句话",
          "analogy": "翻译一整句话时，你把每个词单独打分并不能刻画上下文，真正要做的是看整句是否通顺。词与词之间的搭配会影响整句得分。",
          "mustKnow": [
              "每个位置有“发射特征”（这个词像什么标签），相邻位置有“转移特征”（这个标签后面能接什么标签）。",
              "所有特征加权求和，就得到一条路径的分数。",
              "用配分函数 Z 把分数变成概率；解码时用 Viterbi 找最高分路径。"
          ],
          "symbols": [
              [
                  "f(y,x)",
                  "特征函数：描述某个标签和输入是否匹配"
              ],
              [
                  "w",
                  "特征权重，由训练学到"
              ],
              [
                  "Z(x)",
                  "所有合法路径的指数分数之和，用来归一化"
              ],
              [
                  "y | x",
                  "给定输入序列 x 时，输出的标签序列 y"
              ]
          ],
          "labSteps": [
              "先把“北京→B-LOC”拉高，看最优路径变成 B-LOC。",
              "把“B-LOC→I-LOC”拉低，观察模型是否回避 I-LOC。",
              "看节点百分比（边缘概率）和红色路径（联合最优）是否一致。"
          ],
          "notes": [
              {
                  "h": "为什么不能每个词单独分类",
                  "p": "标签之间有搭配约束（I-LOC 前面通常应该是 B-LOC）。逐位置分类容易产生不合法的序列。"
              },
              {
                  "h": "全局归一化好在哪",
                  "p": "逐位置局部归一化会把概率“锁死”在局部，产生 label bias；CRF 只对整条路径归一化，局部证据可以互相补偿。"
              },
              {
                  "h": "和 HMM 的关系",
                  "p": "HMM 是生成模型，要建模输入；CRF 是判别模型，直接建模 P(y|x)，特征可以自由设计。"
              }
          ],
          "quiz": {
              "q": "CRF 中配分函数 Z(x) 的作用是？",
              "options": [
                  "把各条路径的分数归一化成概率",
                  "增加合法路径的数量",
                  "计算梯度"
              ],
              "answer": 0,
              "explain": "Z(x) 是所有合法路径指数分数之和，除以它之后，每条路径的分数才成为概率。"
          }
      },
      "summary": {
          "oneLine": "没有最好的模型，只有最适合当前数据、任务和代价的模型。",
          "analogyTitle": "选交通工具",
          "analogy": "近路走路，赶时间坐地铁，搬家具开车。关键不在谁最先进，而在谁最合适。模型也一样。",
          "mustKnow": [
              "先看数据形态：有标签还是无标签，输出是类别、数值还是序列。",
              "再看约束：可解释性、样本量、训练和预测的成本。",
              "先跑简单基线（逻辑回归、朴素贝叶斯），再考虑复杂模型。"
          ],
          "symbols": [
              [
                  "监督",
                  "有标准答案的学习"
              ],
              [
                  "无监督",
                  "没有答案，自己找结构"
              ],
              [
                  "判别模型",
                  "直接学“怎么分”"
              ],
              [
                  "生成模型",
                  "先学数据怎么产生，再反推类别"
              ]
          ],
          "labSteps": [
              "点“无监督”，看还剩哪些方法。",
              "点“序列”，看 HMM 和 CRF 出现。",
              "点回“全部”，把这张表当作速查卡。"
          ],
          "notes": [
              {
                  "h": "三要素再复习",
                  "p": "模型（假设空间）、策略（损失与风险）、算法（怎么优化）。任何新模型都可以用这三问拆解。"
              },
              {
                  "h": "学习顺序建议",
                  "p": "感知机 → 逻辑回归 → 决策树 → 朴素贝叶斯 → SVM → 提升 → EM/HMM/CRF。先把线性模型和概率基础打牢，后面会轻松很多。"
              },
              {
                  "h": "怎么算学会",
                  "p": "能用自己的话解释它解决什么问题、假设是什么、什么时候会失败，比会背公式更重要。"
              }
          ],
          "quiz": {
              "q": "只有无标签数据时，优先考虑哪类方法？",
              "options": [
                  "监督分类",
                  "无监督方法（如聚类、EM）",
                  "结业测验"
              ],
              "answer": 1,
              "explain": "没有标签就无法直接做监督分类；聚类和 EM 这类无监督方法才是合适的起点。"
          }
      }
  };

  SL.glossary = [
      {
          "group": "数据与任务",
          "term": "样本",
          "en": "sample",
          "def": "一条记录：一个用户、一封邮件、一天的数据。",
          "eg": "例：客户 A 的这条记录。"
      },
      {
          "group": "数据与任务",
          "term": "特征",
          "en": "feature",
          "def": "描述样本的各个属性，是模型的输入。",
          "eg": "例：面积、房龄、楼层。"
      },
      {
          "group": "数据与任务",
          "term": "标签",
          "en": "label",
          "def": "我们想预测的答案。",
          "eg": "例：房价、是否垃圾邮件。"
      },
      {
          "group": "数据与任务",
          "term": "监督学习",
          "en": "supervised learning",
          "def": "训练数据带标签，目标是学会从特征到标签的映射。",
          "eg": "例：给一堆带价格的房子，学预测房价。"
      },
      {
          "group": "数据与任务",
          "term": "无监督学习",
          "en": "unsupervised learning",
          "def": "没有标签，目标是发现数据里的结构或分组。",
          "eg": "例：把用户按行为自动分成几群。"
      },
      {
          "group": "数据与任务",
          "term": "分类",
          "en": "classification",
          "def": "输出是离散类别。",
          "eg": "例：判断邮件是垃圾还是正常。"
      },
      {
          "group": "数据与任务",
          "term": "回归",
          "en": "regression",
          "def": "输出是连续数值。",
          "eg": "例：预测明天的气温。"
      },
      {
          "group": "数据与任务",
          "term": "序列标注",
          "en": "sequence labeling",
          "def": "输入输出都是序列，给每个位置打一个标签。",
          "eg": "例：给句子里的每个词标“地名/人名/其他”。"
      },
      {
          "group": "数据与任务",
          "term": "训练集 / 测试集",
          "en": "train / test set",
          "def": "前者用来学，后者用来考。考试题不能提前看。",
          "eg": "例：80% 数据训练，20% 数据测试。"
      },
      {
          "group": "模型与训练",
          "term": "模型",
          "en": "model",
          "def": "从输入到输出的规则，通常是一个带参数的函数。",
          "eg": "例：房价 ≈ w × 面积 + b。"
      },
      {
          "group": "模型与训练",
          "term": "参数",
          "en": "parameter",
          "def": "模型里可以调整的旋钮，比如权重 w 和偏置 b。",
          "eg": "例：直线的斜率和截距。"
      },
      {
          "group": "模型与训练",
          "term": "假设空间",
          "en": "hypothesis space",
          "def": "所有候选模型的集合；选模型就是在这个集合里挑一个。",
          "eg": "例：所有直线构成一个假设空间。"
      },
      {
          "group": "模型与训练",
          "term": "损失函数",
          "en": "loss function",
          "def": "给预测打分的规则，越小说明预测越准。",
          "eg": "例：预测 320，真实 300，误差 20。"
      },
      {
          "group": "模型与训练",
          "term": "训练",
          "en": "training",
          "def": "调整参数，让训练集上的损失变小。",
          "eg": "例：不断微调 w 和 b。"
      },
      {
          "group": "模型与训练",
          "term": "梯度下降",
          "en": "gradient descent",
          "def": "沿着损失下降最快的方向小步走，反复迭代。",
          "eg": "例：下山时每一步都朝最陡的方向。"
      },
      {
          "group": "模型与训练",
          "term": "过拟合",
          "en": "overfitting",
          "def": "训练集表现很好、新数据表现很差，像在背题。",
          "eg": "例：把训练集里的噪声也学会了。"
      },
      {
          "group": "模型与训练",
          "term": "欠拟合",
          "en": "underfitting",
          "def": "模型太简单，连训练集都没学好。",
          "eg": "例：用一条直线去拟合一条明显弯曲的曲线。"
      },
      {
          "group": "模型与训练",
          "term": "正则化",
          "en": "regularization",
          "def": "给复杂模型加惩罚，防止它把训练集背下来。",
          "eg": "例：L2 正则让参数不要太大。"
      },
      {
          "group": "模型与训练",
          "term": "泛化",
          "en": "generalization",
          "def": "在没见过的数据上表现好的能力，这才是学习的目标。",
          "eg": "例：会做题，而不是背答案。"
      },
      {
          "group": "概率与统计",
          "term": "概率",
          "en": "probability",
          "def": "0 到 1 之间的数，表示事情发生的可能性。",
          "eg": "例：明天下雨的概率是 0.8。"
      },
      {
          "group": "概率与统计",
          "term": "条件概率 P(A|B)",
          "en": "conditional probability",
          "def": "已知 B 发生时，A 发生的概率。",
          "eg": "例：已知下雨，路上堵车的概率。"
      },
      {
          "group": "概率与统计",
          "term": "独立",
          "en": "independence",
          "def": "一个事件发生不影响另一个事件的概率。",
          "eg": "例：两次掷骰子的结果互相独立。"
      },
      {
          "group": "概率与统计",
          "term": "先验 / 后验",
          "en": "prior / posterior",
          "def": "看数据之前的判断，和看完数据之后的更新判断。",
          "eg": "例：先验 40% 是垃圾邮件，看到“中奖”后后验升到 99%。"
      },
      {
          "group": "概率与统计",
          "term": "似然",
          "en": "likelihood",
          "def": "给定参数时，观察到当前数据的可能性。",
          "eg": "例：如果硬币是公平的，连续 10 次正面有多不可能。"
      },
      {
          "group": "概率与统计",
          "term": "期望",
          "en": "expectation",
          "def": "长期平均结果，按概率加权平均。",
          "eg": "例：掷骰子的期望点数是 3.5。"
      },
      {
          "group": "概率与统计",
          "term": "方差",
          "en": "variance",
          "def": "结果围绕平均值的波动大小。",
          "eg": "例：成绩方差大，说明分数忽高忽低。"
      },
      {
          "group": "概率与统计",
          "term": "隐变量",
          "en": "latent variable",
          "def": "数据背后看不见、但会影响观测的量。",
          "eg": "例：每颗糖属于哪一袋。"
      },
      {
          "group": "概率与统计",
          "term": "马尔可夫性",
          "en": "Markov property",
          "def": "未来只依赖现在，不依赖更早的历史。",
          "eg": "例：明天的天气只和今天有关。"
      },
      {
          "group": "概率与统计",
          "term": "EM 算法",
          "en": "EM algorithm",
          "def": "含隐变量时，交替“猜隐变量”和“更新参数”的算法。",
          "eg": "例：高斯混合模型的训练。"
      },
      {
          "group": "几何与代数",
          "term": "超平面",
          "en": "hyperplane",
          "def": "高维空间里的“平面”；二维时就是一条直线。",
          "eg": "例：w·x + b = 0。"
      },
      {
          "group": "几何与代数",
          "term": "内积",
          "en": "inner product",
          "def": "两个向量对应相乘再相加，衡量方向有多一致。",
          "eg": "例：x·z 越大，两个向量越同向。"
      },
      {
          "group": "几何与代数",
          "term": "核函数",
          "en": "kernel function",
          "def": "不显式升维，却能直接算出高维内积的函数。",
          "eg": "例：RBF 核 K(x,z)=exp(−γ‖x−z‖²)。"
      },
      {
          "group": "几何与代数",
          "term": "凸函数",
          "en": "convex function",
          "def": "形状像碗：局部最低点就是全局最低点，优化起来很省心。",
          "eg": "例：逻辑回归的损失是凸的。"
      },
      {
          "group": "几何与代数",
          "term": "支持向量",
          "en": "support vector",
          "def": "离分类边界最近、真正决定边界的样本。",
          "eg": "例：删掉其他样本，SVM 的解不变。"
      }
  ];

  SL.examExtra = [
      {
          "q": "把经验风险最小化直接用在很大的假设空间上，最典型的风险是？",
          "options": [
              "欠拟合：模型过于简单，连训练样本的基本规律都没有学到",
              "过拟合：模型把训练集的噪声也当成规律，测试误差反而上升",
              "梯度消失：深层网络的梯度逐层衰减，参数几乎停止更新",
              "维度灾难：样本在高维空间变得稀疏，距离失去区分度"
          ],
          "answer": 1,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>把「训练误差越低越好」当成铁律；模型越复杂，越容易连噪声一起背下来。</span><span class=\"ex-step\"><b>判准｜</b>假设空间越大，样本均值对期望风险的估计越悲观，泛化误差往往先降后升。</span><span class=\"ex-step\"><b>回看｜</b>第 1 章「过拟合观察台」把多项式阶数拉高：训练误差贴着零，测试误差却重新抬头。</span>"
      },
      {
          "q": "k 近邻法中，k = 1 与 k = N 相比，一般会？",
          "options": [
              "k=1 方差更大、偏差更小，决策对局部噪声更敏感",
              "k=1 方差更小、偏差更大，决策被更多邻居平均得更平滑",
              "k=1 偏差更小、方差也更小，因为只参考最近的那个样本",
              "k=1 与 k=N 的偏差和方差相同，只是计算量不同"
          ],
          "answer": 0,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>很多人把「参考更多邻居」当成更准，把方差和偏差混在一起看。</span><span class=\"ex-step\"><b>判准｜</b>邻居越少，决策越随局部样本摆动（方差大），但受远邻影响小（偏差小）；k 变大则相反。</span><span class=\"ex-step\"><b>回看｜</b>第 3 章「k 近邻决策边界」：把 k 从 1 拉到 15，边界从锯齿变得平滑，训练集边缘的个别点也不再决定一切。</span>"
      },
      {
          "q": "逻辑斯谛回归的损失函数（交叉熵）对参数是？",
          "options": [
              "非凸的，只能靠 EM 反复重启来避开局部最优",
              "凸的，梯度下降或拟牛顿法都可收敛到全局最优",
              "不可导的，只能用次梯度法在拐点附近近似",
              "凹的，取负号后仍是凹函数，只能求局部最优"
          ],
          "answer": 1,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>看到「交叉熵」「最大似然」就以为优化一定非凸，或者以为取负号会让凹凸性翻转。</span><span class=\"ex-step\"><b>判准｜</b>逻辑斯谛回归的对数似然是凹函数，取负号后得到凸的交叉熵；海森矩阵半正定，局部最优即全局最优。</span><span class=\"ex-step\"><b>回看｜</b>第 6 章「梯度下降轨迹」把学习率调小：损失单调下降，不会卡在不同谷底；真正要调的是步长与特征尺度。</span>"
      },
      {
          "q": "哪一对方法的关系可以概括为“生成模型 vs 判别模型”？",
          "options": [
              "隐马尔可夫 vs 条件随机场：一个学联合分布，一个学条件分布",
              "感知机 vs k 近邻：一个在线学习，一个惰性学习，正好对应生成与判别",
              "ID3 vs C4.5：一个用信息增益，一个用增益率，正好对应生成与判别",
              "逻辑斯谛回归 vs 朴素贝叶斯：前者生成、后者判别，与序列模型同构"
          ],
          "answer": 0,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>把任何「成对算法」都当成生成与判别对照；看到分类模型就默认它学 P(Y|X)。</span><span class=\"ex-step\"><b>判准｜</b>生成模型学联合分布 P(X,Y) 再经贝叶斯求条件概率；判别模型直接学 P(Y|X) 或决策函数。HMM 与 CRF 是序列建模里的标准对照。</span><span class=\"ex-step\"><b>回看｜</b>第 10 章「HMM 解码」与第 11 章「CRF 标注」：前者需要状态转移与发射的联合参数，后者直接给条件标签打分。</span>"
      },
      {
          "q": "SVM 对偶问题中，松弛变量上界 C 的主要作用是？",
          "options": [
              "控制复杂度与容忍度：越大越接近硬间隔，越小允许越多越界",
              "决定核函数类型：越大越偏向多项式核，越小偏向 RBF 核",
              "保证数据线性可分：只要 C 足够大，任何数据都能无误差分开",
              "控制支持向量个数：C 越小支持向量一定越少，边界越简单"
          ],
          "answer": 0,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>把 C 当成「必须把训练集分干净」的开关，或把它和核函数的作用混为一谈。</span><span class=\"ex-step\"><b>判准｜</b>C 是违背间隔的惩罚系数：C 大，误分类代价高、间隔窄；C 小，允许更多样本落入间隔内，边界更平缓。</span><span class=\"ex-step\"><b>回看｜</b>第 7 章「软间隔调参台」把 C 从 0.1 拉到 100：训练误差下降，间隔变窄；核函数另由 kernel 参数控制。</span>"
      },
      {
          "q": "EM 算法可以应用到 HMM 的参数学习，是因为？",
          "options": [
              "隐状态不可观测，Baum–Welch 用 E 步期望计数、M 步更新参数",
              "HMM 是判别模型，EM 只是用来给 Viterbi 算法做初始化",
              "HMM 观测独立同分布，EM 只需对观测值做一次 K 均值聚类",
              "EM 直接最大化联合似然，不需要对隐状态求期望，收敛更快"
          ],
          "answer": 0,
          "explain": "<span class=\"ex-step\"><b>误判｜</b>把 EM 当成通用聚类工具，或者以为 Baum–Welch 只是给 Viterbi 做初始化。</span><span class=\"ex-step\"><b>判准｜</b>HMM 的隐状态序列不可观测，完全数据对数似然含隐变量；E 步用 γ、ξ 的期望计数补上，M 步做参数重估，恰是 EM 框架。</span><span class=\"ex-step\"><b>回看｜</b>第 10 章「Baum–Welch 迭代」每轮看 γ 与 ξ 如何更新转移/发射矩阵；Viterbi 只负责给定参数后的解码。</span>"
      }
  ];
})();
