#!/usr/bin/env python3
"""全库「有声纹的实验导学单」改造验收器。

用法：
    python tools/voice_audit.py                  # 全库扫描
    python tools/voice_audit.py --book 从0到1    # 单本（书名支持子串）
    python tools/voice_audit.py --book 随机漫步 --fail-only
    python tools/voice_audit.py --json artifacts/audit.json

本脚本只读，不改文件。退出码：0 = 无阻断项；1 = 仍有阻断项；2 = 参数或路径错误。
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Iterable

from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "books"
EXCLUDED_BOOK = "百万富翁快车道-交互式教程"

# ──────────────────────────────────────────────────────────────
# 规则常量
# ──────────────────────────────────────────────────────────────

BANNED_PHRASES = [
    "只练一个动作",
    "只做一件事",
    "只练一件事",
    "交给了你",
    "钉牢",
    "收束",
    "小测：检查一下",
    "小测：把",
    "别急着下结论",
    "这不丢人",
    "这不低人一等",
    "任何标准答案",
    "不背金句",
    "每课动手",
    "每章动手",
    "每卷动手",
    "检查一下",
]

NOT_BUT_RE = re.compile(r"(?:不是|并非)[^。！？；\n]{0,45}?[，,]?\s*而是")
BINARY_SHORT_RE = re.compile(r"不是[^。！？；\n]{1,24}?[，,]\s*是(?![不否由在否])")

# 这些是“合规括号噪音”。允许放在 .margin-note / .provenance / 页脚；
# 正文主干（去掉这些容器后）必须为 0。
COMPLIANCE_PATTERNS = [
    re.compile(r"[（(][^）)]{0,28}(?:大意|直译|意译|教学示例|教学简化|教学示意|教学概括)[^）)]{0,28}[）)]"),
    re.compile(r"(?:大意是|教学概括|教学示意|教学示例|教学简化)"),
    re.compile(r"(?:^|[。；！？\s])(?:大意|直译|意译)[：:，,]"),
    re.compile(r"[（(][^）)]{0,24}(?:作者概括|非逐字|非原文)[^）)]{0,24}[）)]"),
]
COMPLIANCE_RAW_TERMS = ["大意是", "教学示例", "教学简化", "教学示意", "教学概括", "（大意）", "（直译）"]

ALLOWED_NOTE_CLASSES = [
    "margin-note",
    "provenance",
    "source-note",
    "refit-foot",
    "footnote",
]

LAB_CALLBACK_RE = re.compile(
    r"实验|工作台|实验台|滑杆|拖动|拉动|拨动|读数|刚才|上方|这张图|台面|面板|沙盘|模拟|观察台|矩阵|量表|滑块|开关|天平|阀门|仪器|场景|预测|猜"
)
EXPLAIN_TRAP_RE = re.compile(r"误判|陷阱|误区|直觉")
EXPLAIN_RULE_RE = re.compile(r"判准|标准|关键|依据|核心|分辨")
EXPLAIN_CALLBACK_RE = re.compile(
    r"回看|实验|工作台|实验台|滑杆|读数|刚才|图|面板|模拟|观察台|沙盘|上方|台|预测"
)


def norm(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def compact(s: str) -> str:
    return re.sub(r"\s+", "", s)


def has_class(el, name: str) -> bool:
    return name in (el.get("class") or "").split()


def node_text(el) -> str:
    return norm("".join(el.itertext()))


def strip_allowed_notes(tree):
    """复制一份 DOM 语义：直接 drop 掉允许放口径说明的容器。"""
    for xp in [
        "//script",
        "//style",
        "//noscript",
        "//footer",
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' margin-note ')]",
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' provenance ')]",
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' source-note ')]",
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' refit-foot ')]",
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' footnote ')]",
    ]:
        for el in tree.xpath(xp):
            try:
                el.drop_tree()
            except Exception:
                pass


def compliance_hits(text: str) -> list[str]:
    hits: list[str] = []
    for rx in COMPLIANCE_PATTERNS:
        for m in rx.finditer(text):
            hits.append(m.group(0))
    return hits


def option_len(btn) -> int:
    """选项正文长度（去掉 A/B/C/D 标签、空白，标点计入）。"""
    spans = [
        s
        for s in btn.xpath(".//span")
        if "k" not in (s.get("class") or "").split()
    ]
    if spans:
        t = "".join(spans[-1].itertext())
    else:
        t = "".join(btn.itertext())
        t = re.sub(r"^\s*[A-DＡ-Ｄ][.、．:：]?\s*", "", t)
    return len(compact(t))


@dataclass
class Issue:
    level: str  # critical | warning
    code: str
    message: str


@dataclass
class ChapterResult:
    book: str
    file: str
    title: str = ""
    issues: list[Issue] = field(default_factory=list)
    stats: dict = field(default_factory=dict)
    is_special_app: bool = False

    @property
    def critical(self) -> list[Issue]:
        return [i for i in self.issues if i.level == "critical"]

    @property
    def warnings(self) -> list[Issue]:
        return [i for i in self.issues if i.level == "warning"]

    @property
    def passed(self) -> bool:
        return not self.critical

    def add(self, level: str, code: str, message: str):
        self.issues.append(Issue(level, code, message))


SPECIAL_APP_BOOKS = {
    "大问题-交互式教程",
    "统计学习方法-交互式教程",
    "非暴力沟通-交互式教程",
}


def chapter_pages(book_dir: Path) -> list[Path]:
    ch = sorted((book_dir / "chapters").glob("*.html")) if (book_dir / "chapters").is_dir() else []
    if ch:
        return ch
    idx = book_dir / "index.html"
    return [idx] if idx.exists() else []


def audit_chapter(book_dir: Path, f: Path) -> ChapterResult:
    book = book_dir.name
    res = ChapterResult(book=book, file=str(f.relative_to(ROOT)).replace("\\", "/"))
    raw = f.read_text(encoding="utf-8")
    try:
        tree = LH.fromstring(raw)
    except Exception as exc:  # noqa: BLE001
        res.add("critical", "parse", f"HTML 解析失败：{exc}")
        return res

    res.is_special_app = book in SPECIAL_APP_BOOKS and not (book_dir / "chapters").is_dir()
    h1 = tree.xpath("//h1")
    res.title = node_text(h1[0]) if h1 else ""

    # ── 文本层规则 ─────────────────────────────────────────────
    main_tree = LH.fromstring(raw)
    strip_allowed_notes(main_tree)
    main_text = norm(main_tree.text_content())
    full_text = norm(tree.text_content())

    nb = NOT_BUT_RE.findall(full_text)
    binary = BINARY_SHORT_RE.findall(full_text)
    res.stats["not_but"] = len(nb)
    res.stats["binary_short"] = len(binary)
    res.stats["not_but_samples"] = nb[:4]
    if len(nb) > 2:
        res.add("critical", "not_but", f"「不是…而是…」{len(nb)} 次（≤2）；例：{nb[0][:36]}")
    if len(binary) > 2:
        res.add("warning", "binary_short", f"短二元「不是…，是…」{len(binary)} 次（建议 ≤2）")

    banned = [(p, full_text.count(p)) for p in BANNED_PHRASES if p in full_text]
    res.stats["banned"] = dict(banned)
    if banned:
        for p, n in banned:
            res.add("critical", "banned", f"模板话术「{p}」×{n}（可见文字中应为 0）")

    comp = compliance_hits(main_text)
    res.stats["compliance_main"] = len(comp)
    if comp:
        res.add("critical", "compliance", f"正文合规噪音 ×{len(comp)}：{comp[:3]}（移入 .margin-note/.provenance）")

    # 主栏允许的口径说明容器是否存在（提醒用）
    allowed_cnt = len(tree.xpath(
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' margin-note ') "
        "or contains(concat(' ', normalize-space(@class), ' '), ' provenance ') "
        "or contains(concat(' ', normalize-space(@class), ' '), ' source-note ')]"
    ))
    res.stats["margin_notes"] = allowed_cnt

    # ── 伪引文 ─────────────────────────────────────────────────
    bqs = tree.xpath("//blockquote")
    pseudo = []
    for b in bqs:
        t = node_text(b)
        if has_class(b, "quote-block") or any(term in t for term in ("大意", "教学示", "直译", "教学概括")):
            pseudo.append(t[:36])
    qb_old = tree.xpath("//*[contains(concat(' ', normalize-space(@class), ' '), ' quote-block ')]")
    res.stats["pseudo_quotes"] = len(pseudo)
    res.stats["old_quote_blocks"] = len(qb_old)
    if pseudo:
        res.add("critical", "pseudo_quote", f"伪引文/旧引文框 ×{len(pseudo)}：{pseudo[0]}… → 改 .key-thesis，口径移 .margin-note")

    # ── 结构件 ─────────────────────────────────────────────────
    for cls, code, label in [
        ("key-thesis", "key_thesis", "核心命题卡 .key-thesis"),
        ("grey-case", "grey_case", "灰区案例 .grey-case"),
        ("predict-prompt", "predict", "先猜后拉 .predict-prompt"),
        ("wb-conclusion", "wb_conclusion", "实验短结论 .wb-conclusion"),
    ]:
        n = len(tree.xpath(f"//*[contains(concat(' ', normalize-space(@class), ' '), ' {cls} ')]"))
        res.stats[cls] = n
        if n < 1:
            res.add("critical", code, f"缺少{label}")

    wc_texts = tree.xpath(
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' wb-conclusion ')]"
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' wc-text ')]"
    )
    if wc_texts:
        n = len(compact("".join(wc_texts[0].itertext())))
        res.stats["wc_len"] = n
        if n > 42:
            res.add("critical", "wc_len", f"实验短结论 {n} 字（≤40 字，最多 42 字符）")
    elif res.stats.get("wb-conclusion", 0):
        res.add("warning", "wc_len", "有 .wb-conclusion 但无 .wc-text，无法核对 40 字上限")

    # ── opener lede ────────────────────────────────────────────
    ledes = tree.xpath(
        "//header[contains(concat(' ', normalize-space(@class), ' '), ' opener ')]"
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' lede ')]"
    )
    if not ledes:
        # 单页应用/不带 .opener 的章节，允许 header 下的首个 lede
        ledes = tree.xpath("//*[contains(concat(' ', normalize-space(@class), ' '), ' lede ')]")
    if not ledes:
        res.add("critical", "lede", "缺少 opener .lede（90–120 字）")
    else:
        n = len(compact("".join(ledes[0].itertext())))
        res.stats["lede_len"] = n
        if not (90 <= n <= 120):
            res.add("critical", "lede_len", f"导语 {n} 字（要求 90–120 字；含标点，不计空白）")

    # ── 正文节数与实验回指 ─────────────────────────────────────
    prose_secs = tree.xpath(
        "//section[contains(concat(' ', normalize-space(@class), ' '), ' prose ')]"
    )
    main_secs = []
    for sec in prose_secs:
        hs = sec.xpath("./h2")
        if not hs:
            continue
        h = hs[0]
        hno = h.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' h2no ')]")
        code = compact("".join(hno[0].itertext())) if hno else ""
        # 只有一个标题、没有正文的 section 是测验标题栏
        body_ps = sec.xpath("./p|./ul|./ol|./div|./blockquote|./aside")
        only_heading = not body_ps
        if only_heading or code.upper().endswith(".Q"):
            continue
        main_secs.append(sec)
    # 有的书每个 h2 单独包一个 section，有的书把 1.1–1.5 全放进一个 section；
    # 按正文 h2 数量统计节数，而不是按 section 数量。
    main_h2s = []
    for sec in main_secs:
        for h in sec.xpath("./h2"):
            code_el = h.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' h2no ')]")
            code = compact("".join(code_el[0].itertext())) if code_el else ""
            if code.upper().endswith(".Q"):
                continue
            main_h2s.append(h)
    nsec = len(main_h2s)
    res.stats["prose_sections"] = nsec
    if nsec and not (3 <= nsec <= 4):
        res.add("critical", "prose_sections", f"正文主节 {nsec} 节（要求 3–4 节，测验标题不计）")
    if main_secs:
        first_ps = main_secs[0].xpath("./p")
        first_text = " ".join(node_text(p) for p in first_ps[:2])
        cb = bool(LAB_CALLBACK_RE.search(first_text))
        res.stats["callback"] = cb
        if not cb:
            res.add("critical", "callback", "正文第 1 节开头未回指实验台（前两段须直接承接刚才的操作/读数/画面）")
    elif not res.is_special_app:
        res.add("critical", "prose_sections", "未识别到正文主节（section.prose > h2）")

    # ── 测验 ───────────────────────────────────────────────────
    quizzes = tree.xpath("//*[contains(concat(' ', normalize-space(@class), ' '), ' quiz ')]")
    q_stats = []
    answers = Counter()
    for qi, q in enumerate(quizzes, 1):
        opts = q.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' opt ')]")
        lens = [option_len(o) for o in opts]
        ans = (q.get("data-answer") or "").lower()
        if ans:
            answers[ans] += 1
        item = {"n": qi, "lens": lens, "answer": ans}
        if len(opts) != 4:
            res.add("critical", "quiz_opts", f"第 {qi} 题有 {len(opts)} 个选项（要求 4 个）")
        elif min(lens) <= 0:
            res.add("critical", "quiz_len", f"第 {qi} 题选项正文为空：{lens}")
        else:
            ratio = max(lens) / min(lens)
            top2 = sorted(lens, reverse=True)
            top2_ratio = top2[0] / max(top2[1], 1)
            item["ratio"] = round(ratio, 3)
            item["top2_ratio"] = round(top2_ratio, 3)
            if ratio > 1.25 or top2_ratio > 1.25:
                res.add(
                    "critical",
                    "quiz_len",
                    f"第 {qi} 题选项字数失衡 {lens}（最长/最短={ratio:.2f}，最长/次长={top2_ratio:.2f}；均须 ≤1.25）",
                )
        explain = q.xpath(
            ".//*[contains(concat(' ', normalize-space(@class), ' '), ' explain ')]"
        )
        if not explain:
            res.add("critical", "explain", f"第 {qi} 题缺少 .explain")
        else:
            steps = explain[0].xpath(
                ".//*[contains(concat(' ', normalize-space(@class), ' '), ' ex-step ')]"
            )
            step_texts = [node_text(s) for s in steps]
            item["steps"] = len(steps)
            if len(steps) != 3:
                res.add("critical", "explain_steps", f"第 {qi} 题解析有 {len(steps)} 个 .ex-step（要求 3：误判｜判准｜回看）")
            else:
                if not EXPLAIN_TRAP_RE.search(step_texts[0]):
                    res.add("warning", "explain_shape", f"第 {qi} 题解析第 1 步未见「误判/陷阱」提示")
                if not EXPLAIN_RULE_RE.search(step_texts[1]):
                    res.add("warning", "explain_shape", f"第 {qi} 题解析第 2 步未见「判准/关键」提示")
                if not EXPLAIN_CALLBACK_RE.search(step_texts[2]):
                    res.add("critical", "explain_callback", f"第 {qi} 题解析第 3 步未回指实验台现象")
        q_stats.append(item)
    res.stats["quiz_count"] = len(quizzes)
    res.stats["quizzes"] = q_stats
    res.stats["answers"] = dict(answers)
    if quizzes and len(answers) > 1:
        top = answers.most_common(1)[0]
        if top[1] / len(quizzes) > 0.5:
            res.add("warning", "answer_bias", f"答案分布偏斜：{dict(answers)}（单一选项 >50%）")

    # ── 手记 ───────────────────────────────────────────────────
    tas = tree.xpath("//textarea[@data-note or @data-portfolio or @data-refit-note]")
    if not tas:
        # 一些书的主手记以 class=memo、rows>=5 标识，没有 data 属性
        for ta in tree.xpath("//textarea[contains(concat(' ', normalize-space(@class), ' '), ' memo ')]"):
            try:
                rows = int(ta.get("rows") or 0)
            except ValueError:
                rows = 0
            if rows >= 5:
                tas.append(ta)
    res.stats["handnotes"] = len(tas)
    if not tas:
        res.add("warning", "note_missing", "本章没有手记输入框（建议补一个；至少应有手记引导）")
    else:
        for ni, ta in enumerate(tas, 1):
            ph = ta.get("placeholder") or ""
            lines = [ln.strip() for ln in ph.split("\n") if ln.strip()]
            item = {"n": ni, "lines": len(lines), "lens": [len(compact(ln)) for ln in lines]}
            if len(lines) != 3:
                res.add("critical", "note_placeholder", f"手记 {ni} placeholder 为 {len(lines)} 行（要求 3 行骨架）")
            elif any(len(compact(ln)) > 15 for ln in lines):
                res.add(
                    "critical",
                    "note_placeholder",
                    f"手记 {ni} placeholder 每行须 ≤15 字：{[len(compact(ln)) for ln in lines]}",
                )
            details = ta.xpath("following::details[contains(concat(' ', normalize-space(@class), ' '), ' note-example ')][1]")
            has_example = bool(details) and bool(details[0].xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' ne-good ')]")) and bool(details[0].xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' ne-bad ')]"))
            item["example"] = has_example
            if not has_example:
                res.add("critical", "note_example", f"手记 {ni} 后缺少可折叠范例（details.note-example，含 .ne-good 与 .ne-bad）")
            if item not in res.stats.setdefault("note_items", []):
                res.stats["note_items"].append(item)

    return res


def audit_surface(book_dir: Path) -> tuple[list[Issue], dict]:
    """扫描首页/术语馆/工具页以及 JS 文案里的残留套话。"""
    issues: list[Issue] = []
    stats = {"files": 0, "banned": {}, "compliance": 0, "not_but": 0}
    for f in sorted(book_dir.rglob("*.html")):
        if "chapters" in f.parts:
            continue
        stats["files"] += 1
        try:
            tree = LH.fromstring(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        strip_allowed_notes(tree)
        text = norm(tree.text_content())
        for p in BANNED_PHRASES:
            if p in text:
                issues.append(Issue("critical", "surface_banned", f"{f.relative_to(ROOT)} 可见文字残留「{p}」"))
        comp = compliance_hits(text)
        if comp:
            issues.append(Issue("critical", "surface_compliance", f"{f.relative_to(ROOT)} 残留合规括号噪音：{comp[:2]}"))
        n = len(NOT_BUT_RE.findall(text))
        stats["not_but"] += n
        if n > 2:
            issues.append(Issue("warning", "surface_not_but", f"{f.relative_to(ROOT)}「不是…而是…」{n} 次"))
    # JS 文案：不看 vendor、字体、纯逻辑文件；扫所有 JS 里的可见中文套话
    for f in sorted(book_dir.rglob("*.js")):
        rp = str(f.relative_to(ROOT)).replace("\\", "/")
        if "/vendor/" in rp or "/fonts/" in rp or "/demos/" in rp:
            continue
        raw = f.read_text(encoding="utf-8", errors="ignore")
        stats["files"] += 1
        for p in BANNED_PHRASES:
            if p in raw:
                issues.append(Issue("critical", "surface_banned_js", f"{f.relative_to(ROOT)} 残留「{p}」"))
        # JS 里的口径括号只扫常见形式，避免把普通代码注释误判
        comp = []
        for rx in COMPLIANCE_PATTERNS[:2]:
            comp += rx.findall(raw)
        if comp:
            issues.append(Issue("critical", "surface_compliance_js", f"{f.relative_to(ROOT)} 残留合规措辞：{comp[:2]}"))
        stats["compliance"] += len(comp)
        stats["not_but"] += len(NOT_BUT_RE.findall(raw))
    return issues, stats


def main() -> int:
    ap = argparse.ArgumentParser(description="交互式书库文字改造验收器")
    ap.add_argument("--book", default="", help="只扫描书名包含该子串的书")
    ap.add_argument("--fail-only", action="store_true", help="只输出有阻断项的书/章节")
    ap.add_argument("--json", default="", help="把结果写入 JSON 文件")
    ap.add_argument("--no-surface", action="store_true", help="跳过首页/JS 表面扫描")
    args = ap.parse_args()

    if not BOOKS_DIR.is_dir():
        print("找不到 books/ 目录", file=sys.stderr)
        return 2

    all_books = sorted(p for p in BOOKS_DIR.iterdir() if p.is_dir() and p.name != EXCLUDED_BOOK)
    if args.book:
        all_books = [p for p in all_books if args.book in p.name]
        if not all_books:
            print(f"没有匹配的书：{args.book}", file=sys.stderr)
            return 2

    chapter_results: list[ChapterResult] = []
    surface_results: dict[str, dict] = {}
    surface_issues: dict[str, list[Issue]] = {}
    special_books: list[str] = []

    for book_dir in all_books:
        pages = chapter_pages(book_dir)
        has_chapters = (book_dir / "chapters").is_dir() and bool(list((book_dir / "chapters").glob("*.html")))
        for f in pages:
            if not has_chapters and book_dir.name in SPECIAL_APP_BOOKS:
                # 单页/数据驱动应用：结构验收另列，不套用标准章节 DOM 检查
                special_books.append(book_dir.name)
                br = ChapterResult(book=book_dir.name, file=str(f.relative_to(ROOT)).replace("\\", "/"), is_special_app=True)
                h1 = LH.fromstring(f.read_text(encoding="utf-8")).xpath("//h1")
                br.title = node_text(h1[0]) if h1 else ""
                chapter_results.append(br)
                continue
            res = audit_chapter(book_dir, f)
            chapter_results.append(res)
        if not args.no_surface:
            si, ss = audit_surface(book_dir)
            surface_issues[book_dir.name] = si
            surface_results[book_dir.name] = ss

    standard = [r for r in chapter_results if not r.is_special_app]
    total_crit = sum(len(r.critical) for r in chapter_results)
    total_warn = sum(len(r.warnings) for r in chapter_results)
    surface_crit = sum(1 for v in surface_issues.values() for i in v if i.level == "critical")
    surface_warn = sum(1 for v in surface_issues.values() for i in v if i.level == "warning")
    failed_books = sorted({r.book for r in chapter_results if not r.passed} | {
        b for b, v in surface_issues.items() if any(i.level == "critical" for i in v)
    })
    passed_books = [b.name for b in all_books if b.name not in failed_books and b.name not in special_books]

    print(f"=== 改造验收 · {len(all_books)} 本（不含快车道） · {len(standard)} 个标准章节 ===")
    print(f"标准章节通过：{sum(1 for r in standard if r.passed)}/{len(standard)}")
    print(f"阻断项：章节 {total_crit} + 表面 {surface_crit}；警告：章节 {total_warn} + 表面 {surface_warn}")
    print(f"整本通过：{len(passed_books)}/{len(all_books)}；特殊应用书（另列）：{', '.join(special_books) or '无'}")
    print()

    by_book: dict[str, list[ChapterResult]] = {}
    for r in chapter_results:
        by_book.setdefault(r.book, []).append(r)

    for book_dir in all_books:
        b = book_dir.name
        rs = by_book.get(b, [])
        if b in special_books:
            print(f"[SPECIAL] {b} — 标准章节 DOM 不适用，另按专项清单验收")
            if b in surface_issues:
                for i in surface_issues[b]:
                    if not args.fail_only or i.level == "critical":
                        print(f"    {i.level.upper():8} {i.message}")
            continue
        failed = [r for r in rs if not r.passed]
        warns = [r for r in rs if r.warnings]
        si = surface_issues.get(b, [])
        sc = [i for i in si if i.level == "critical"]
        if args.fail_only and not failed and not sc and not warns:
            continue
        status = "PASS" if not failed and not sc else "FAIL"
        print(f"[{status}] {b} — 章节 {len(rs) - len(failed)}/{len(rs)} 通过；表面阻断 {len(sc)}")
        for r in rs:
            if args.fail_only:
                show = r.critical
            else:
                show = r.issues
            if not show:
                continue
            short = r.file.split("/")[-1]
            print(f"  · {short}{(' · ' + r.title) if r.title else ''}")
            for i in show:
                print(f"      {i.level[:4].upper():4} [{i.code}] {i.message}")
            if r.stats:
                keys = ["not_but", "binary_short", "compliance_main", "lede_len", "prose_sections", "quiz_count", "handnotes"]
                disp = {k: r.stats[k] for k in keys if k in r.stats}
                if disp:
                    print(f"      stats {json.dumps(disp, ensure_ascii=False)}")
        for i in sc:
            print(f"  · SURFACE {i.message}")
        if not args.fail_only and b in surface_issues:
            for i in surface_issues[b]:
                if i.level == "warning":
                    print(f"  · SURFACE {i.message}")

    if args.json:
        out = {
            "summary": {
                "books": len(all_books),
                "standard_chapters": len(standard),
                "special_books": special_books,
                "failed_books": failed_books,
                "passed_books": passed_books,
                "chapter_critical": total_crit,
                "chapter_warnings": total_warn,
                "surface_critical": surface_crit,
                "surface_warnings": surface_warn,
            },
            "chapters": [
                {
                    "book": r.book,
                    "file": r.file,
                    "title": r.title,
                    "passed": r.passed,
                    "critical": [asdict(i) for i in r.critical],
                    "warnings": [asdict(i) for i in r.warnings],
                    "stats": r.stats,
                }
                for r in chapter_results
            ],
            "surface": {
                b: {"stats": surface_results[b], "issues": [asdict(i) for i in v]}
                for b, v in surface_issues.items()
            },
        }
        p = Path(args.json)
        if not p.is_absolute():
            p = ROOT / p
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nJSON → {p}")

    return 0 if total_crit == 0 and surface_crit == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
