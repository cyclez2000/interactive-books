#!/usr/bin/env python3
"""把改造前/后的 voice_audit JSON 汇总成 Markdown 指标。

用法：
    python tools/summarize_refit.py artifacts/voice-audit-before.json artifacts/voice-audit-after.json
"""

from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path


def load(p: str):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def aggregate(data):
    ch = data["chapters"]
    st = [c for c in ch if not c["file"].startswith("books/大问题") and not c["file"].startswith("books/统计学习方法") and not c["file"].startswith("books/非暴力沟通")]
    out = {"books": len(data["summary"]["failed_books"] + data["summary"]["passed_books"])}
    out["standard_chapters"] = len(st)
    out["passed_chapters"] = sum(1 for c in st if c["passed"])
    out["critical"] = sum(1 for c in ch for i in c["critical"])
    out["warnings"] = sum(1 for c in ch for i in c["warnings"])
    out["surface_critical"] = sum(1 for v in data["surface"].values() for i in v["issues"] if i["level"] == "critical")
    out["surface_warnings"] = sum(1 for v in data["surface"].values() for i in v["issues"] if i["level"] == "warning")
    out["not_but"] = sum(c["stats"].get("not_but", 0) for c in st)
    out["binary_short"] = sum(c["stats"].get("binary_short", 0) for c in st)
    out["compliance"] = sum(c["stats"].get("compliance_main", 0) for c in st)
    out["pseudo_quotes"] = sum(c["stats"].get("pseudo_quotes", 0) for c in st)
    out["ledes_ok"] = sum(1 for c in st if 90 <= c["stats"].get("lede_len", 0) <= 120)
    out["prose_ok"] = sum(1 for c in st if 3 <= c["stats"].get("prose_sections", 0) <= 4)
    out["callbacks"] = sum(1 for c in st if c["stats"].get("callback"))
    out["grey_case"] = sum(1 for c in st if c["stats"].get("grey-case", 0) >= 1)
    out["key_thesis"] = sum(1 for c in st if c["stats"].get("key-thesis", 0) >= 1)
    out["predict"] = sum(1 for c in st if c["stats"].get("predict-prompt", 0) >= 1)
    out["wb_conclusion"] = sum(1 for c in st if c["stats"].get("wb-conclusion", 0) >= 1)
    qs = [q for c in st for q in c["stats"].get("quizzes", [])]
    out["quizzes"] = len(qs)
    out["quizzes_balanced"] = sum(1 for q in qs if q.get("lens") and len(q["lens"]) == 4 and max(q["lens"]) / max(min(q["lens"]), 1) <= 1.25)
    out["explains_3step"] = sum(1 for q in qs if q.get("steps") == 3)
    notes = [n for c in st for n in c["stats"].get("note_items", [])]
    out["note_items"] = len(notes)
    out["notes_placeholder_ok"] = sum(1 for n in notes if n.get("lines") == 3 and all(x <= 15 for x in n.get("lens", [])))
    out["notes_examples"] = sum(1 for n in notes if n.get("example"))
    out["notes_chapters"] = sum(1 for c in st if c["stats"].get("handnotes", 0) > 0)
    return out


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    before = load(sys.argv[1])
    after = load(sys.argv[2])
    b = aggregate(before)
    a = aggregate(after)
    rows = [
        ("标准章节通过", "passed_chapters", "/"),
        ("全库阻断项（章节）", "critical", ""),
        ("末尾警告（章节）", "warnings", ""),
        ("可见文字「不是…而是…」", "not_but", ""),
        ("短二元「不是…，是…」", "binary_short", ""),
        ("正文主干合规括号噪音", "compliance", ""),
        ("旧引文框/伪引文", "pseudo_quotes", ""),
        ("导语 90–120 字", "ledes_ok", "/"),
        ("正文 3–4 节", "prose_ok", "/"),
        ("首节实验回指", "callbacks", "/"),
        ("灰区案例 .grey-case", "grey_case", "/"),
        ("核心命题 .key-thesis", "key_thesis", "/"),
        ("先猜后拉 .predict-prompt", "predict", "/"),
        ("短结论 .wb-conclusion", "wb_conclusion", "/"),
        ("选项字数合规测验", "quizzes_balanced", "/"),
        ("三段式解析", "explains_3step", "/"),
        ("手记框（已识别）", "note_items", ""),
        ("手记三行骨架合规", "notes_placeholder_ok", "/"),
        ("手记折叠范例", "notes_examples", "/"),
    ]
    print("| 指标 | 改造前 | 改造后 |")
    print("|---|---:|---:|")
    quiz_keys = {"quizzes_balanced", "explains_3step"}
    note_keys = {"notes_placeholder_ok", "notes_examples"}
    for label, key, suffix in rows:
        if key in quiz_keys:
            bden, aden = b["quizzes"], a["quizzes"]
        elif key in note_keys:
            bden, aden = b["note_items"], a["note_items"]
        elif suffix:
            bden, aden = b["standard_chapters"], a["standard_chapters"]
        else:
            bden = aden = None
        left = f"{b[key]}/{bden}" if bden else str(b[key])
        right = f"{a[key]}/{aden}" if aden else str(a[key])
        print(f"| {label} | {left} | {right} |")
    print()
    print(f"标准章节：{b['passed_chapters']}/{b['standard_chapters']} → {a['passed_chapters']}/{a['standard_chapters']}")
    print(f"测验：{b['quizzes']} 道，规范 {b['quizzes_balanced']} → {a['quizzes_balanced']}；三段解析 {b['explains_3step']} → {a['explains_3step']}")
    print(f"手记：{b['note_items']} 个，三行骨架合规 {b['notes_placeholder_ok']} → {a['notes_placeholder_ok']}；折叠范例 {b['notes_examples']} → {a['notes_examples']}")
    print(f"表面阻断：{b['surface_critical']} → {a['surface_critical']}；表面警告：{b['surface_warnings']} → {a['surface_warnings']}")

    # per-book table
    bm = {c["book"]: c for c in before["chapters"]}
    am = defaultdict(list)
    for c in after["chapters"]:
        am[c["book"]].append(c)
    print("\n| 书 | 前通过 | 后通过 | 前「不是…而是」 | 后「不是…而是」 | 后测验合规 |")
    print("|---|---:|---:|---:|---:|---:|")
    for book, cs in am.items():
        bcs = [c for c in before["chapters"] if c["book"] == book]
        if bcs and bcs[0]["file"].endswith("index.html") and len(bcs) == 1 and not bcs[0].get("stats"):
            print(f"| {book.replace('-交互式教程','')} | 特殊应用 | 特殊应用 | — | — | — |")
            continue
        qs = [q for c in cs for q in c["stats"].get("quizzes", [])]
        qok = sum(1 for q in qs if q.get("lens") and len(q["lens"]) == 4 and max(q["lens"]) / max(min(q["lens"]), 1) <= 1.25)
        print(
            f"| {book.replace('-交互式教程','')} | {sum(1 for c in bcs if c['passed'])}/{len(bcs)} | {sum(1 for c in cs if c['passed'])}/{len(cs)} | "
            f"{sum(c['stats'].get('not_but',0) for c in bcs)} | {sum(c['stats'].get('not_but',0) for c in cs)} | {qok}/{len(qs)} |"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
