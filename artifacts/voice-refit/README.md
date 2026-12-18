# 文字改造验收证据索引

本目录是 [VOICE-REFIT-REPORT.md](../../VOICE-REFIT-REPORT.md) 引用的精简证据包，随仓库提交；各编辑会话的中间草稿、浏览器临时 profile 与原始扫描日志留在本地 `artifacts/` 工作目录，不纳入版本库。

| 文件 | 内容 |
|---|---|
| [`metrics.md`](./metrics.md) | 改造前 / 后逐项指标与逐本结果 |
| [`voice-audit-before.json`](./voice-audit-before.json) · [`voice-audit-before.txt`](./voice-audit-before.txt) | 初始基线：29 本 / 272 章，0 章通过，章节阻断 5,283、表面阻断 99 |
| [`voice-audit-after.json`](./voice-audit-after.json) · [`voice-audit-after.txt`](./voice-audit-after.txt) | 终态：272/272 章 PASS，29 本整本通过，0 阻断 0 警告；3 本单页应用按专项验收 |
| [`verify-after.txt`](./verify-after.txt) | 站点完整性：本地链接 / JS 语法 / 首页 33 本书数据 / 共享资源 / 快车道未动，TOTAL ISSUES 0 |
| [`browser-smoke-final.txt`](./browser-smoke-final.txt) | 终态 headless Edge 冒烟：68/68 通过，0 console/page 错误 |
| [`qa-final/report.md`](./qa-final/report.md) | 独立终检报告（审稿人只读；含已修复问题的原始记录与终态更新） |
| [`qa-final/quiz-audit.md`](./qa-final/quiz-audit.md) | 113 道测验逐题证据（34 道详证 + 79 道范围 + 统计 30 题） |
| [`qa-final/RESOLUTIONS.md`](./qa-final/RESOLUTIONS.md) | Lead 对终检问题的逐条处理记录；含审稿后新增的 72 章 `.self-check` 回归说明 |
| [`screenshots/`](./screenshots/) | 终态截图：书架首页、万历 / 随机漫步 / 复杂首章、统计首页、NVC 首页与剧场反馈、大问题首页、自检清单示例 |

> 复验命令（在仓库根目录）：
> ```powershell
> python tools/voice_audit.py --json artifacts/voice-refit/voice-audit-after.json
> python tools/verify_site.py
> node tools/browser_smoke.mjs
> ```
> 注：`voice_audit.py --json` 会写回该 JSON；若只想看结果，可省略 `--json`。
