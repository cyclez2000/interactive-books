# 《心智的10大模型》· 心智模型实验室

本教程基于计算神经科学家格蕾丝·林赛（Grace Lindsay）所著《心智的10大模型：物理学、工程学和数学如何塑造我们对大脑的理解》（*Models of the Mind*），将全书核心思想制作成纯本地、零外部依赖的多页交互式实验教程。

## 如何打开使用

- 直接用现代浏览器打开 `index.html` 即可离线运行（无需任何构建步骤、服务器或网络连接）。
- 章节完成进度与实验批注会自动保存在浏览器的 `localStorage`（命名空间 `mm-`），并可在 `glossary.html` 汇总导出为 Markdown 文件。

## 页面结构

- `index.html`：全书四尺度概览、3 题直觉自测、十章交互地图与阅读路线。
- `toolkit.html`：「球形奶牛抽象度标尺」交互器与十台模拟器总索引。
- `glossary.html`：20 个核心概念与公式速查、演化时间线与实验日志归档导出。
- `chapters/ch01-spike.html` ～ `chapters/ch10-rl.html`：十个独立交互实验台与深度导读：
  1. `ch01-spike.html` — 电生理示波台（LIF 与霍奇金-赫胥黎模型）
  2. `ch02-logic.html` — 感知机决策线台（麦卡洛克-皮茨与感知机）
  3. `ch03-memory.html` — 霍普菲尔德联想恢复台（赫布学习、霍普菲尔德与环形网络）
  4. `ch04-balance.html` — E/I 天平与振荡台（平衡神经网络与神经振荡）
  5. `ch05-vision.html` — 视觉卷积滤波台（新认知机与卷积神经网络）
  6. `ch06-coding.html` — 神经信道与高效编码台（神经编码与香农信息论）
  7. `ch07-dynamics.html` — 神经群体降维台（动力学与低维流形）
  8. `ch08-connectome.html` — 小世界重构实验台（图论与连接组）
  9. `ch09-bayes.html` — 贝叶斯感知融合台（概率论与贝叶斯大脑）
  10. `ch10-rl.html` — 多巴胺 TD 误差实验台（时间差分学习与强化学习）

## 校验方式

运行以下命令可执行全站静态与结构检查：

```bash
python _build/validate.py --verbose
```
