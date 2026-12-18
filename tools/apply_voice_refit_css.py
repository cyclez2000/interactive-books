#!/usr/bin/env python3
"""把 VOICE REFIT 共享样式一次性追加到除快车道外的 32 本书样式表。

可重复运行：存在 VOICE REFIT 标记时会替换旧块，不会重复追加。
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS_FILE = Path(__file__).resolve().parent / "voice_refit.css"
EXCLUDED = "百万富翁快车道-交互式教程"
START = "/* ==== VOICE REFIT SHARED · START ==== */"
END = "/* ==== VOICE REFIT SHARED · END ==== */"


def main():
    block = CSS_FILE.read_text(encoding="utf-8").strip()
    # 《国家的视角》已有自己成熟的 .margin-note 设计，保留原样，只用通用 .provenance。
    block_for_state = block.replace(".margin-note", ".vr-unused-margin-note")
    injected = []
    for book in sorted((ROOT / "books").iterdir()):
        if not book.is_dir() or book.name == EXCLUDED:
            continue
        css = book / "assets" / "styles.css"
        if not css.exists():
            css = book / "assets" / "css" / "style.css"
        if not css.exists():
            print(f"SKIP no stylesheet: {book.name}")
            continue
        text = css.read_text(encoding="utf-8")
        use_block = block_for_state if book.name == "国家的视角-交互式教程" else block
        if START in text and END in text:
            pre, rest = text.split(START, 1)
            _old, post = rest.split(END, 1)
            text = pre.rstrip() + "\n\n" + START + "\n" + use_block + "\n" + END + post
        else:
            text = text.rstrip() + "\n\n" + START + "\n" + use_block + "\n" + END + "\n"
        css.write_text(text, encoding="utf-8")
        injected.append(str(css.relative_to(ROOT)))
    print(f"injected shared styles into {len(injected)} stylesheets")


if __name__ == "__main__":
    main()
