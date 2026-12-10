# 《复杂》交互式教程

围绕 **Melanie Mitchell《Complexity: A Guided Tour》**（中译《复杂：一门新科学的诞生》，Oxford University Press, 2009）制作的交互式学习指南：11 章正文，每一章都配一台可以在浏览器里亲手摆弄的「实验仪器」。

## 如何打开

直接双击 `index.html`，用 Chrome / Edge / Firefox 打开即可。**无需联网、无需安装、无需服务器**（所有实验都是本地运行的纯静态页面）。

> 如果你的浏览器因安全策略限制了 `file://` 页面的本地存储，进度标记可能无法保存——但这不影响任何实验和测验的运行。

## 内容结构

| 章 | 主题 | 互动实验 | 原书对应 |
|---|---|---|---|
| 01 | 什么是复杂系统？ | 鸟群（Boids） | 第 1、7 章 |
| 02 | 混沌：确定却不可预测 | 逻辑斯谛映射（分岔图 / 蛛网图 / 双轨对照） | 第 2 章 |
| 03 | 信息与计算 | 熵的刻度盘 · 图灵机加法器 | 第 3、4 章 |
| 04 | 元胞自动机 | 初等 CA 探索器（256 条规则） | 第 10 章 |
| 05 | 生命游戏与人工生命 | 生命游戏（可绘制 / 滑翔机枪 / 种群曲线） | 第 10、8 章 |
| 06 | 进化与遗传算法 | 数字进化实验室（中文 / 英文目标句） | 第 5、9 章 |
| 07 | 网络：六度与枢纽 | 网络探索器（ER / WS / BA + BFS 扩散） | 第 15、16 章 |
| 08 | 幂律与标度 | 幂律生成器 · Kleiber 定律回归 | 第 17 章 |
| 09 | 蚁群与群体智能 | 蚁群觅食（信息素模拟） | 第 12 章 |
| 10 | 复杂系统的现实应用 | 网络疫情模拟（SIR + 疫苗策略） | 第 14、16 章 |
| 11 | 尾声：复杂性的边界 | 术语表 · 全教程总测验 | 第 19 章 |

每章页眉都标注了原书章节对应；章末有 2–3 道带解析的小测题。

## 文件结构

```
复杂-交互式教程/
├── index.html                 # 首页：目录 + 实时元胞自动机「雨幕」
├── README.md
├── assets/
│   ├── styles.css             # 全部样式（纸面 + 仪器面板设计系统）
│   └── app.js                 # 公共脚本：章节表 / 主题 / 测验判分 / 进度 / 画布工具
└── chapters/
    ├── ch01-intro.html        # … 到 ch11-future.html
    └── …
```

## 技术说明

- 纯静态：无构建步骤、无外部依赖、无网络请求；所有图形均为 Canvas 2D 实时计算。
- 所有实验以**逻辑坐标**绘制并自动适配高分屏（devicePixelRatio）与响应式宽度。
- 进度保存：每章的「标记本章完成」写入 `localStorage`（键：`complexity-tour-progress`），首页据此显示进度条。
- 深色 / 浅色主题切换记忆在 `localStorage`（键：`complexity-tour-theme`）。
- 尊重 `prefers-reduced-motion`：动画会降级为静态渲染。
- 如需二次修改：章节总表在 `assets/app.js` 顶部的 `CHAPTERS` 数组；每章实验代码都是该页面底部的独立 `<script>`，互不影响。

## 免责声明

本教程是**非官方学习材料**，为帮助读者理解原书概念而作。所有模拟均为简化模型，用于建立直觉，不能替代原书、原始论文或任何严谨的科学研究；涉及数据（如 Kleiber 定律物种数据、R₀ 近似值等）为教学用的近似值。原书的版权归作者与出版社所有。

## 主要参考

- Melanie Mitchell, *Complexity: A Guided Tour*, Oxford University Press, 2009.
- 各章正文内引用的经典工作（Shannon 1948；Turing 1936；Lorenz 1963；Conway 1970；Reynolds 1987；Langton 1990；Ray 1991；Dorigo 1991；Koza 1992；Watts & Strogatz 1998；Barabási & Albert 1999；Albert et al. 2000；Pastor-Satorras & Vespignani 2001；West, Brown & Enquist 1997；Kermack & McKendrick 1927 等）。
