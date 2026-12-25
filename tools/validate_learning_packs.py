#!/usr/bin/env python3
"""独立校验 66 本书的学习升级内容（与生成脚本使用同一套规则）。"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_learning import build_all  # noqa: E402


def main() -> int:
    _outputs, errors, n_commons, n_deep = build_all()
    if errors:
        for error in errors:
            print("ERROR", error)
        print(f"未通过：{len(errors)} 个问题")
        return 1
    print(f"通过：{n_commons} 本通识精读 + {n_deep} 本深度教程")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
