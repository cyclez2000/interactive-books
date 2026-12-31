#!/usr/bin/env python3
"""将全站共享脚本/样式幂等同步并注入全部书籍，同时生成手记定位索引。

用法：python tools/sync_experience.py [--check]
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS = Path(__file__).resolve().parent
BOOKS_DIR = ROOT / "books"
MASTER_JS = TOOLS / "voice-notes.js"
MASTER_BRIDGE = TOOLS / "ib-bridge.js"
MASTER_CSS = TOOLS / "ib-experience.css"
MASTER_LEARNING_JS = TOOLS / "ib-learning.js"
MASTER_LEARNING_CSS = TOOLS / "ib-learning.css"
NOTE_INDEX = ROOT / "assets" / "ib-note-index.js"
ROOT_LEARNING_JS = ROOT / "assets" / "ib-learning.js"
ROOT_BRIDGE_JS = ROOT / "assets" / "ib-bridge.js"
ROOT_EXPERIENCE_CSS = ROOT / "assets" / "ib-experience.css"

# 各书原有手记/档案在本机 localStorage 中的键。
NOTE_STORES = {
    "从0到1-交互式教程": "zero-notes",
    "创新者的窘境-交互式教程": "dilemma-notes",
    "商业冒险-交互式教程": "ba-notes",
    "商业的本质-交互式教程": "nb-notes",
    "漫步华尔街-交互式教程": "rw-notes",
    "聪明的投资者-交互式教程": "ii-notes",
    "财富的代数-交互式教程": "algebra-notes",
    "百万富翁快车道-交互式教程": "fastlane-v2-notes",
    "心智的10大模型-交互式教程": "mm-notes",
    "文心-交互式教程": "wenxin-notes",
    "重新理解批判性思维-交互式教程": "ct-tour-portfolio",
    "金字塔原理-交互式教程": "pyramid-notes",
    "对伪心理学说不-交互式教程": "psi-lab-notes",
    "成瘾-交互式教程": "balance-notes",
    "原子习惯-交互式教程": "atom-notes",
    "慢生产力-交互式教程": "slow-notes",
    "超越百岁-交互式教程": "outlive-notes",
    "远见-交互式教程": "longview-notes",
    "随他们去-交互式教程": "let-them-tour-portfolio",
    "隐藏的潜能-交互式教程": "potential-notes",
    "万历十五年-交互式教程": "wanli-notes",
    "枪炮病菌与钢铁-交互式教程": "ggs-notes",
    "透过地理看历史-交互式教程": "yutu-notes",
    "国家的视角-交互式教程": "legibility-notes",
}

BRIDGE_RE = re.compile(r"\s*<script\b[^>]*\bsrc=[\"'][^\"']*ib-bridge\.js(?:\?[^\"']*)?[\"'][^>]*>\s*</script>", re.I)
CSS_RE = re.compile(r"\s*<link\b[^>]*ib-experience\.css[^>]*>", re.I)
VOICE_RE = re.compile(r"\s*<script\b[^>]*\bsrc=[\"'][^\"']*voice-notes\.js(?:\?[^\"']*)?[\"'][^>]*>\s*</script>", re.I)
LEARNING_PACK_RE = re.compile(r"\s*<script\b[^>]*\bsrc=[\"'][^\"']*learning-pack\.js(?:\?[^\"']*)?[\"'][^>]*>\s*</script>", re.I)
LEARNING_JS_RE = re.compile(r"\s*<script\b[^>]*\bsrc=[\"'][^\"']*ib-learning\.js(?:\?[^\"']*)?[\"'][^>]*>\s*</script>", re.I)
LEARNING_CSS_RE = re.compile(r"\s*<link\b[^>]*ib-learning\.css[^>]*>", re.I)


def relative_prefix(file_path: Path, book_dir: Path) -> str:
    depth = len(file_path.relative_to(book_dir).parts) - 1
    return "../" * depth + "assets/"


def transform_html(text: str, prefix: str) -> str:
    text = BRIDGE_RE.sub("", text)
    text = CSS_RE.sub("", text)
    text = VOICE_RE.sub("", text)
    text = LEARNING_PACK_RE.sub("", text)
    text = LEARNING_JS_RE.sub("", text)
    text = LEARNING_CSS_RE.sub("", text)
    head_idx = text.lower().rfind("</head>")
    if head_idx < 0:
        raise ValueError("missing </head>")
    head_block = (
        f'\n<script src="{prefix}learning-pack.js"></script>\n'
        f'<script src="{prefix}ib-learning.js"></script>\n'
        f'<link rel="stylesheet" href="{prefix}ib-learning.css">\n'
        f'\n<script src="{prefix}ib-bridge.js"></script>\n'
        f'<link rel="stylesheet" href="{prefix}ib-experience.css">\n'
    )
    text = text[:head_idx] + head_block + text[head_idx:]
    body_idx = text.lower().rfind("</body>")
    if body_idx < 0:
        raise ValueError("missing </body>")
    body_block = f'\n<script src="{prefix}voice-notes.js"></script>\n'
    return text[:body_idx] + body_block + text[body_idx:]


def build_note_index() -> str:
    data: dict[str, dict[str, str]] = {}
    for book in sorted(BOOKS_DIR.iterdir()):
        if not book.is_dir() or book.name not in NOTE_STORES:
            continue
        store_key = NOTE_STORES[book.name]
        bucket = data.setdefault(store_key, {})
        for page in sorted(book.rglob("*.html")):
            text = page.read_text(encoding="utf-8", errors="ignore")
            rel = page.relative_to(ROOT).as_posix()
            for attr in ("data-note", "data-portfolio"):
                for m in re.finditer(rf'\b{attr}=["\']([^"\']+)["\']', text):
                    note_id = m.group(1).strip()
                    if note_id and note_id not in bucket:
                        bucket[note_id] = rel
    clean = {k: dict(sorted(v.items())) for k, v in sorted(data.items()) if v}
    return "/* 自动生成，请勿手改。来源：tools/sync_experience.py */\n" + \
        "window.IB_NOTE_INDEX = " + json.dumps(clean, ensure_ascii=False, indent=2) + ";\n"


def main() -> int:
    check = "--check" in sys.argv
    planned: dict[Path, str] = {}
    planned[NOTE_INDEX] = build_note_index()
    planned[ROOT_LEARNING_JS] = MASTER_LEARNING_JS.read_text(encoding="utf-8")
    # 根共享资产：首页（index.html）与复习中心（learn.html）通过 ./assets/ 复用同一份桥接脚本与体验样式。
    planned[ROOT_BRIDGE_JS] = MASTER_BRIDGE.read_text(encoding="utf-8")
    planned[ROOT_EXPERIENCE_CSS] = MASTER_CSS.read_text(encoding="utf-8")

    masters = {
        "voice-notes.js": MASTER_JS.read_text(encoding="utf-8"),
        "ib-bridge.js": MASTER_BRIDGE.read_text(encoding="utf-8"),
        "ib-experience.css": MASTER_CSS.read_text(encoding="utf-8"),
        "ib-learning.js": MASTER_LEARNING_JS.read_text(encoding="utf-8"),
        "ib-learning.css": MASTER_LEARNING_CSS.read_text(encoding="utf-8"),
    }
    html_count = 0
    for book in sorted(BOOKS_DIR.iterdir()):
        if not book.is_dir():
            continue
        assets = book / "assets"
        for name, content in masters.items():
            planned[assets / name] = content
        for page in sorted(book.rglob("*.html")):
            text = page.read_text(encoding="utf-8")
            prefix = relative_prefix(page, book)
            new_text = transform_html(text, prefix)
            planned[page] = new_text
            html_count += 1

    changed = []
    for path, content in planned.items():
        old = path.read_text(encoding="utf-8") if path.exists() else None
        if old != content:
            changed.append(path)
            if not check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8", newline="\n")

    if check:
        if changed:
            print(f"shared assets/HTML out of sync ({len(changed)} files); run python tools/sync_experience.py")
            for p in changed[:20]:
                print("  -", p.relative_to(ROOT))
            return 1
        print(f"shared assets/HTML in sync ({html_count} book HTML files)")
        return 0

    print(f"synced shared assets into {len(list(BOOKS_DIR.iterdir()))} books; transformed {html_count} HTML files; changed {len(changed)} files")
    print(f"wrote {NOTE_INDEX.relative_to(ROOT)} ({NOTE_INDEX.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
