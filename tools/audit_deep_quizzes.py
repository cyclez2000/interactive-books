#!/usr/bin/env python3
"""深度教程 30 本四选一题库公平性审计工具。

检查每本多页深度教程（chapters/*.html）的 .quiz[data-answer] 四选一题：
- 按去掉选项字母与全部空白后的字符数（保留标点）排序，并列按原选项顺序 A→D；
- 统计正确项严格最长次数、按“选最长（并列选前）”的命中率，以及四个长度名次分布；
- 支持 --book 筛选单本、--detail 输出具体高偏置题目、--check 按门限退出。

用法：
  python tools/audit_deep_quizzes.py
  python tools/audit_deep_quizzes.py --book 创新者的窘境-交互式教程 --detail
  python tools/audit_deep_quizzes.py --check
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path
from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "books"


def clean_opt_text(el) -> str:
    clone = LH.fromstring(LH.tostring(el, encoding="unicode"))
    for k in clone.xpath(
        './/*[@class="k" or @class="opt-k" or @class="opt-key" or @class="key" or @class="letter" or @class="quiz-key"]'
    ):
        k.drop_tree()
    txt = "".join(clone.itertext())
    txt = re.sub(r"\s+", "", txt)
    txt = re.sub(r"^[A-Da-d][\.、:：]?", "", txt)
    return txt


def audit_book(book_dir: Path) -> dict | None:
    ch_dir = book_dir / "chapters"
    if not ch_dir.is_dir():
        return None
    total = strict = hit = 0
    ranks = [0, 0, 0, 0]
    ans_pos = [0, 0, 0, 0]
    details = []
    for f in sorted(ch_dir.glob("*.html")):
        tree = LH.fromstring(f.read_text(encoding="utf-8"))
        q_idx = 0
        for q in tree.xpath('//*[contains(concat(" ", normalize-space(@class), " "), " quiz ") and @data-answer]'):
            ans_raw = (q.get("data-answer") or "").strip().lower()
            opts = q.xpath('.//button[contains(concat(" ", normalize-space(@class), " "), " opt ") or @data-k or @data-key or @data-opt]')
            if len(opts) != 4:
                continue
            q_idx += 1
            keys, texts, lens = [], [], []
            for idx, o in enumerate(opts):
                k = (o.get("data-k") or o.get("data-key") or o.get("data-opt") or "abcd"[idx]).strip().lower()
                t = clean_opt_text(o)
                keys.append(k)
                texts.append(t)
                lens.append(len(t))
            if ans_raw in keys:
                ans_idx = keys.index(ans_raw)
            elif ans_raw.isdigit() and 0 <= int(ans_raw) < 4:
                ans_idx = int(ans_raw)
            else:
                continue
            total += 1
            ans_pos[ans_idx] += 1
            order = sorted(range(4), key=lambda i: (-lens[i], i))
            rk = order.index(ans_idx)
            ranks[rk] += 1
            is_hit = rk == 0
            is_strict = lens[ans_idx] > max(lens[i] for i in range(4) if i != ans_idx)
            if is_hit:
                hit += 1
            if is_strict:
                strict += 1
            details.append({
                "file": f.name,
                "qno": q_idx,
                "ans": ans_idx,
                "lens": lens,
                "rank": rk,
                "hit": is_hit,
                "strict": is_strict,
                "texts": texts,
            })
    if not total:
        return None
    return {
        "dir": book_dir.name,
        "total": total,
        "strict": strict,
        "hit": hit,
        "rate": hit / total,
        "ranks": ranks,
        "ans_pos": ans_pos,
        "details": details,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--book", action="append", help="仅审计指定书目目录名（可多次传入）")
    parser.add_argument("--detail", action="store_true", help="输出命中最长项的具体题目")
    parser.add_argument("--check", action="store_true", help="检查每本命中率 ≤ 35% 且 ≥ 15%，全库在 20%–32%")
    args = parser.parse_args()

    targets = [BOOKS_DIR / b for b in args.book] if args.book else sorted(p for p in BOOKS_DIR.iterdir() if p.is_dir())
    rows = []
    for d in targets:
        if not d.is_dir():
            print(f"ERROR: 目录不存在 {d.name}")
            return 2
        res = audit_book(d)
        if res:
            rows.append(res)

    rows.sort(key=lambda r: (-r["rate"], r["dir"]))
    tot_q = sum(r["total"] for r in rows)
    tot_strict = sum(r["strict"] for r in rows)
    tot_hit = sum(r["hit"] for r in rows)
    tot_ranks = [sum(r["ranks"][i] for r in rows) for i in range(4)]

    print(
        f"深度教程题库审计：{len(rows)} 本 / {tot_q} 题 | "
        f"严格最长 {tot_strict} ({tot_strict / tot_q * 100:.1f}%) | "
        f"选最长命中 {tot_hit} ({tot_hit / tot_q * 100:.1f}%) | "
        f"长度名次(长→短) {tot_ranks}"
    )
    issues = []
    for r in rows:
        pct = r["rate"] * 100
        short_pct = r["ranks"][3] / r["total"] * 100
        flag = ""
        if args.check:
            if pct > 35.0:
                issues.append(f"{r['dir']}: 选最长命中率 {pct:.1f}% > 35.0% ({r['hit']}/{r['total']}, ranks={r['ranks']})")
                flag = " [HIGH]"
            elif pct < 15.0:
                issues.append(f"{r['dir']}: 选最长命中率 {pct:.1f}% < 15.0%（避免反向过短规律）({r['hit']}/{r['total']}, ranks={r['ranks']})")
                flag = " [LOW]"
            if short_pct > 42.0:
                issues.append(f"{r['dir']}: 最短项占比 {short_pct:.1f}% > 42.0%（避免选最短规律）(ranks={r['ranks']})")
                flag += " [SHORT-BIAS]"
        print(
            f"  {r['dir']:24s} | 严格最长 {r['strict']:2d}/{r['total']:2d} | "
            f"选最长 {r['hit']:2d}/{r['total']:2d} ({pct:5.1f}%) | 名次 {r['ranks']} | 答案位 {r['ans_pos']}{flag}"
        )
        if args.detail:
            for item in r["details"]:
                if item["hit"]:
                    ans_letter = "ABCD"[item["ans"]]
                    print(f"    - {item['file']} Q{item['qno']} ans={ans_letter} lens={item['lens']} strict={item['strict']}")
                    for idx, t in enumerate(item["texts"]):
                        mark = "*" if idx == item["ans"] else " "
                        print(f"        {mark}{'ABCD'[idx]} ({item['lens'][idx]:2d}): {t}")

    if args.check:
        if not args.book:
            full_pct = tot_hit / tot_q * 100
            if not (20.0 <= full_pct <= 32.0):
                issues.append(f"全库选最长命中率 {full_pct:.1f}% 不在 20.0%–32.0% 目标区间")
        if issues:
            print(f"\nAUDIT FAILED ({len(issues)} issues):")
            for msg in issues:
                print("  -", msg)
            return 1
        print("\nAUDIT PASSED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
