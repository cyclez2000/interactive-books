#!/usr/bin/env python3
"""把 32 本通识精读与 34 本深度教程的学习升级内容编译成静态 JS 资源。

输入：
  tools/commons_content/*.json     通识精读（带 hook/plain/compare/apply）
  tools/learning_packs/*.json      深度教程学习包
  tools/learning_routes.json       按目标组织的学习路线
  books/ 与 index.html             书目元信息
输出：
  books/<dir>/assets/learning-pack.js   单书学习包
  assets/learning-catalog.js            书架/复习中心使用的全库目录

用法：
  python tools/build_learning.py
  python tools/build_learning.py --check
  python tools/build_learning.py --validate-only
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
from learning_schema import text_len, validate_commons_upgrade, validate_pack  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "books"
COMMONS_DIR = ROOT / "tools" / "commons_content"
PACKS_DIR = ROOT / "tools" / "learning_packs"
ROUTES_FILE = ROOT / "tools" / "learning_routes.json"
INDEX_FILE = ROOT / "index.html"
CATALOG_FILE = ROOT / "assets" / "learning-catalog.js"

APP_CHAPTER_COUNTS = {
    "大问题-交互式教程": 10,
    "学会提问-交互式教程": 12,
    "统计学习方法-交互式教程": 12,
    "非暴力沟通-交互式教程": 8,
}
EXPECTED_COMMONS = 32
EXPECTED_DEEP = 34

CN_NUM = {"一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10}


def parse_first15_index(first15: str, chapter_count: int) -> int:
    """从 15 分钟建议中提取首推章节序号（0-based），默认第 1 章。"""
    m = re.search(r"第\s*([0-9一二三四五六七八九十两]+)(?:[、，,和与及\-–]|[\s]*[站课章卷节讲问幕论回])", str(first15 or ""))
    if not m:
        return 0
    raw = m.group(1)
    if raw.isdigit():
        n = int(raw)
    elif raw in CN_NUM:
        n = CN_NUM[raw]
    elif raw.startswith("十") and len(raw) == 2 and raw[1] in CN_NUM:
        n = 10 + CN_NUM[raw[1]]
    else:
        n = 1
    if 1 <= n <= chapter_count:
        return n - 1
    return 0


def app_chapter_href(base_href: str, dir_name: str, idx: int) -> str:
    n = idx + 1
    if dir_name == "统计学习方法-交互式教程":
        return f"{base_href}#/ch/{n}"
    if dir_name == "非暴力沟通-交互式教程":
        return f"{base_href}#lab/{n}"
    if dir_name == "学会提问-交互式教程":
        return f"{base_href}#lenses/m{n:02d}"
    if dir_name == "大问题-交互式教程":
        return f"{base_href}#q{n}"
    return base_href


def encode_book_rel(dir_name: str, rel_posix: str) -> str:
    parts = [quote(p, safe="") for p in rel_posix.split("/")]
    return "./books/" + quote(dir_name, safe="") + "/" + "/".join(parts)


def load_index_rows() -> dict[str, dict[str, Any]]:
    raw = INDEX_FILE.read_text(encoding="utf-8")
    rows: dict[str, dict[str, Any]] = {}
    for line in raw.splitlines():
        s = line.strip().rstrip(",")
        if not s.startswith('{"dir"'):
            continue
        try:
            item = json.loads(s)
        except Exception:
            continue
        rows[item["dir"]] = item
    return rows


def read_routes() -> list[dict[str, Any]]:
    return json.loads(ROUTES_FILE.read_text(encoding="utf-8"))


def chapter_pages(book_dir: Path) -> list[Path]:
    if (book_dir / "chapters").is_dir():
        return sorted((book_dir / "chapters").glob("*.html"))
    return []


def expected_chapter_count(book_dir: Path) -> int:
    if book_dir.name in APP_CHAPTER_COUNTS:
        return APP_CHAPTER_COUNTS[book_dir.name]
    pages = chapter_pages(book_dir)
    if pages:
        return len(pages)
    raise ValueError(f"无法确定章节数：{book_dir.name}")


def build_commons_pack(book: dict[str, Any], meta: dict[str, Any]) -> dict[str, Any]:
    cards: list[dict[str, Any]] = []
    chapters: list[dict[str, Any]] = []
    base_href = meta["href"]
    for chapter in book["chapters"]:
        cid = chapter["id"]
        quiz = chapter["quiz"]
        card_id = f"commons-{book['slug']}-{cid}"
        chapter_href = f"{base_href}#{cid}"
        cards.append({
            "id": card_id,
            "chapterId": cid,
            "chapterHref": chapter_href,
            "type": "choice",
            "question": quiz["question"],
            "options": quiz["options"],
            "optionIds": [f"{card_id}:o{i}" for i in range(len(quiz["options"]))],
            "answer": quiz["answer"],
            "explain": quiz["explain"],
            "hint": quiz.get("hint", ""),
        })
        chapters.append({
            "id": cid,
            "title": chapter["title"],
            "chapterHref": chapter_href,
            "opening": chapter["hook"],
            "plain": chapter["plain"],
            "compare": chapter["compare"],
            "practice": {
                "transfer": chapter["apply"]["prompt"],
                "transferReference": chapter["apply"]["reference"],
                "criteria": chapter["apply"]["criteria"],
            },
            "apply": chapter["apply"],
            "cardId": card_id,
        })
    f15_idx = parse_first15_index(book["first15"], len(chapters))
    first15_href = chapters[f15_idx]["chapterHref"] if chapters else base_href
    return {
        "dir": book["dir"],
        "name": meta.get("name") or book["name"],
        "author": meta.get("author") or book.get("author", ""),
        "authorEn": meta.get("authorEn") or book.get("authorEn", ""),
        "category": meta.get("category") or book["category"],
        "kind": "commons",
        "progressKey": book["progressKey"],
        "quizVersion": meta.get("quizVersion", ""),
        "outcomes": book["outcomes"],
        "prerequisites": book["prerequisites"],
        "first15": book["first15"],
        "first15Href": first15_href,
        "evidence": book["evidence"],
        "chapterCount": len(book["chapters"]),
        "chapters": chapters,
        "cards": cards,
    }


def build_deep_pack(pack: dict[str, Any], meta: dict[str, Any], pages: list[Path]) -> dict[str, Any]:
    cards: list[dict[str, Any]] = []
    chapters: list[dict[str, Any]] = []
    page_map: dict[str, int] = {}
    base_href = meta["href"]
    dir_name = pack["dir"]
    for idx, chapter in enumerate(pack["chapters"]):
        cid = f"ch{idx + 1:02d}"
        card_id = f"{dir_name}:{cid}"
        if idx < len(pages):
            rel = pages[idx].relative_to(BOOKS_DIR / dir_name).as_posix()
            page_map[rel] = idx
            chapter_href = encode_book_rel(dir_name, rel)
        else:
            chapter_href = app_chapter_href(base_href, dir_name, idx)
        cards.append({
            "id": card_id,
            "chapterId": cid,
            "chapterHref": chapter_href,
            "type": "recall",
            "question": chapter["retrieval"]["q"],
            "answer": chapter["retrieval"]["a"],
            "explain": "",
        })
        item = dict(chapter)
        item["id"] = cid
        item["cardId"] = card_id
        item["chapterHref"] = chapter_href
        chapters.append(item)
    f15_idx = parse_first15_index(pack["first15"], len(chapters))
    first15_href = chapters[f15_idx]["chapterHref"] if chapters else base_href
    return {
        "dir": dir_name,
        "name": meta.get("name") or dir_name.replace("-交互式教程", ""),
        "author": meta.get("author", ""),
        "authorEn": meta.get("authorEn", ""),
        "category": meta.get("category", ""),
        "kind": "deep",
        "progressKey": meta.get("progressKey", ""),
        "outcomes": pack["outcomes"],
        "prerequisites": pack["prerequisites"],
        "first15": pack["first15"],
        "first15Href": first15_href,
        "evidence": pack["evidence"],
        "chapterCount": len(pack["chapters"]),
        "chapters": chapters,
        "cards": cards,
        "pageMap": page_map,
    }


def write_js(path: Path, global_name: str, data: Any) -> str:
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    return (
        "/* 自动生成，请勿手改。来源：tools/build_learning.py */\n"
        f"window.{global_name} = {payload};\n"
    )


def build_all() -> tuple[dict[Path, str], list[str], int, int]:
    errors: list[str] = []
    outputs: dict[Path, str] = {}
    rows = load_index_rows()
    routes = read_routes()
    goal_map: dict[str, list[str]] = {}
    for route in routes:
        for step in route["steps"]:
            goal_map.setdefault(step, []).append(route["id"])

    packs: dict[str, dict[str, Any]] = {}
    commons_files = sorted(COMMONS_DIR.glob("*.json"))
    if len(commons_files) != EXPECTED_COMMONS:
        errors.append(f"通识精读内容文件应为 {EXPECTED_COMMONS}，当前 {len(commons_files)}")
    for path in commons_files:
        try:
            book = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"{path.name}: JSON 无法解析：{exc}")
            continue
        if book.get("slug") != path.stem:
            errors.append(f"{path.name}: slug 与文件名不一致")
        book_errors = validate_commons_upgrade(book)
        errors.extend(f"{path.name}: {msg}" for msg in book_errors)
        dir_name = book.get("dir", "")
        meta = rows.get(dir_name)
        if not meta:
            errors.append(f"{path.name}: index.html 找不到书目 {dir_name!r}")
            continue
        try:
            pack = build_commons_pack(book, meta)
        except KeyError as exc:
            errors.append(f"{path.name}: 缺少生成复习卡所需的字段 {exc}")
            continue
        packs[dir_name] = pack

    pack_files = sorted(PACKS_DIR.glob("*.json")) if PACKS_DIR.is_dir() else []
    seen_dirs: set[str] = set()
    for path in pack_files:
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"{path.name}: JSON 无法解析：{exc}")
            continue
        dir_name = str(raw.get("dir") or "")
        seen_dirs.add(dir_name)
        book_dir = BOOKS_DIR / dir_name
        if not book_dir.is_dir():
            errors.append(f"{path.name}: 目录不存在 {dir_name!r}")
            continue
        if rows.get(dir_name, {}).get("progressKey", "").startswith("commons-"):
            errors.append(f"{path.name}: {dir_name} 是通识精读，不应另建深度学习包")
            continue
        try:
            expected = expected_chapter_count(book_dir)
        except ValueError as exc:
            errors.append(f"{path.name}: {exc}")
            continue
        if path.name != f"{dir_name}.json":
            errors.append(f"{path.name}: 文件名应与 dir 一致（{dir_name}.json）")
        pack_errors = validate_pack(raw, dir_name, expected)
        errors.extend(f"{path.name}: {msg}" for msg in pack_errors)
        meta = rows.get(dir_name)
        if not meta:
            errors.append(f"{path.name}: index.html 找不到书目 {dir_name!r}")
            continue
        packs[dir_name] = build_deep_pack(raw, meta, chapter_pages(book_dir))

    deep_dirs = sorted(d for d, row in rows.items() if not str(row.get("progressKey", "")).startswith("commons-"))
    if len(deep_dirs) != EXPECTED_DEEP:
        errors.append(f"深度教程书目应为 {EXPECTED_DEEP}，当前 {len(deep_dirs)}")
    for dir_name in deep_dirs:
        if dir_name not in seen_dirs:
            errors.append(f"缺少深度学习包：tools/learning_packs/{dir_name}.json")
        elif dir_name not in packs and not any(dir_name in e for e in errors):
            errors.append(f"深度学习包未生成：{dir_name}")

    if errors:
        return outputs, errors, len(commons_files), len(pack_files)

    catalog_books: dict[str, dict[str, Any]] = {}
    for dir_name in sorted(packs):
        pack = packs[dir_name]
        outputs[BOOKS_DIR / dir_name / "assets" / "learning-pack.js"] = write_js(
            BOOKS_DIR / dir_name / "assets" / "learning-pack.js", "IB_LEARNING_PACK", pack
        )
        catalog_books[dir_name] = {
            "dir": dir_name,
            "name": pack["name"],
            "author": pack["author"],
            "authorEn": pack.get("authorEn", ""),
            "category": pack["category"],
            "kind": pack["kind"],
            "href": rows[dir_name]["href"],
            "first15Href": pack.get("first15Href") or rows[dir_name]["href"],
            "progressKey": pack.get("progressKey", ""),
            "outcomes": pack["outcomes"],
            "prerequisites": pack["prerequisites"],
            "first15": pack["first15"],
            "evidence": pack["evidence"],
            "chapterCount": pack["chapterCount"],
            "goals": goal_map.get(dir_name, []),
            "cards": [
                dict(card, dir=dir_name, bookName=pack["name"], chapterTitle=next(
                    (ch.get("title", ch["id"]) for ch in pack["chapters"] if ch["id"] == card["chapterId"]),
                    card["chapterId"],
                ))
                for card in pack["cards"]
            ],
        }
    catalog = {
        "version": 1,
        "routes": [
            {
                **route,
                "steps": [
                    {
                        "dir": dir_name,
                        "name": catalog_books[dir_name]["name"],
                        "href": catalog_books[dir_name]["href"],
                        "first15Href": catalog_books[dir_name]["first15Href"],
                        "outcomes": catalog_books[dir_name]["outcomes"],
                        "first15": catalog_books[dir_name]["first15"],
                    }
                    for dir_name in route["steps"]
                    if dir_name in catalog_books
                ],
            }
            for route in routes
        ],
        "books": catalog_books,
    }
    outputs[CATALOG_FILE] = write_js(CATALOG_FILE, "IB_LEARNING_CATALOG", catalog)
    return outputs, errors, len(commons_files), len(pack_files)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="只检查生成物是否最新")
    parser.add_argument("--validate-only", action="store_true", help="只校验输入内容")
    args = parser.parse_args()

    outputs, errors, n_commons, n_deep = build_all()
    if errors:
        for err in errors:
            print("ERROR", err)
        print(f"学习内容校验未通过：{len(errors)} 个问题")
        return 1
    if args.validate_only:
        print(f"学习内容校验通过：{n_commons} 本通识精读 + {n_deep} 本深度教程")
        return 0
    changed: list[Path] = []
    for path, content in outputs.items():
        old = path.read_text(encoding="utf-8") if path.exists() else None
        if old != content:
            changed.append(path)
            if not args.check:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content, encoding="utf-8", newline="\n")
    if args.check:
        if changed:
            print(f"学习资源不是最新：{len(changed)} 个文件需要重建")
            for path in changed[:20]:
                print("  -", path.relative_to(ROOT))
            return 1
        print(f"学习资源已是最新：{len(outputs)} 个文件")
        return 0
    print(f"已生成 {n_commons} + {n_deep} 本书的学习包与全库目录；更新 {len(changed)} 个文件")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
