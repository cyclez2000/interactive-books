#!/usr/bin/env python3
"""全库验收器：按教程类型套用规则，同时保留共通文案质量检查。

- standard：标准分章的实验台/工作台书，按改造后的声纹与结构规则逐章验收；
- commons：32 本八站「通识精读」，验收八章、深挖、案例、边界、四选一、三句话手记；
- app：单页应用壳（含《学会提问》），只验应用壳/核心资源，不套标准分章 DOM，文案另扫。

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
    kind: str = "standard"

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
    "学会提问-交互式教程",
}

APP_ASSET_REQUIREMENTS = {
    "学会提问-交互式教程": ("assets/data.js", "assets/labs.js", "assets/app.js"),
    "大问题-交互式教程": ("assets/data-questions.js", "assets/labs.js", "assets/app.js"),
    "统计学习方法-交互式教程": ("assets/js/data.js", "assets/js/app.js", "assets/js/util.js"),
    "非暴力沟通-交互式教程": ("assets/data.js", "assets/labs-core.js", "assets/app.js"),
}


def chapter_pages(book_dir: Path) -> list[Path]:
    ch = sorted((book_dir / "chapters").glob("*.html")) if (book_dir / "chapters").is_dir() else []
    if ch:
        return ch
    idx = book_dir / "index.html"
    return [idx] if idx.exists() else []


def detect_kind(book_dir: Path) -> str:
    """按教程结构分流验收：commons（单页八站）/ app（单页应用）/ standard（标准分章）。"""
    idx = book_dir / "index.html"
    try:
        tree = LH.fromstring(idx.read_text(encoding="utf-8"))
        if tree.get("data-ib-kind") == "commons":
            return "commons"
    except Exception:
        pass
    if book_dir.name in SPECIAL_APP_BOOKS and not (book_dir / "chapters").is_dir():
        return "app"
    return "standard"


def compact_len(el) -> int:
    return len(compact(node_text(el))) if el is not None else 0


def audit_commons(book_dir: Path) -> ChapterResult:
    """通识精读专项验收：八站结构、机制/深挖/案例/边界、测验、手记与通用文案质量。"""
    f = book_dir / "index.html"
    res = ChapterResult(book=book_dir.name, file=str(f.relative_to(ROOT)).replace("\\", "/"), kind="commons")
    raw = f.read_text(encoding="utf-8")
    try:
        tree = LH.fromstring(raw)
    except Exception as exc:  # noqa: BLE001
        res.add("critical", "parse", f"HTML 解析失败：{exc}")
        return res
    h1 = tree.xpath("//h1")
    res.title = node_text(h1[0]) if h1 else ""

    main_tree = LH.fromstring(raw)
    strip_allowed_notes(main_tree)
    main_text = norm(main_tree.text_content())
    full_text = norm(tree.text_content())

    banned = [(p, full_text.count(p)) for p in BANNED_PHRASES if p in full_text]
    res.stats["banned"] = dict(banned)
    for phrase, count in banned:
        res.add("critical", "banned", f"模板话术「{phrase}」×{count}（可见文字中应为 0）")
    comp = compliance_hits(main_text)
    res.stats["compliance_main"] = len(comp)
    if comp:
        res.add("critical", "compliance", f"正文合规噪音 ×{len(comp)}：{comp[:3]}（移入 .margin-note/.provenance）")

    chapters = tree.xpath("//section[contains(concat(' ', normalize-space(@class), ' '), ' chapter ')]")
    res.stats["chapters"] = len(chapters)
    if len(chapters) != 8:
        res.add("critical", "commons_chapters", f"通识精读须有 8 个 .chapter，当前 {len(chapters)}")

    part_checks = (
        ("lead", ".//p[contains(concat(' ', normalize-space(@class), ' '), ' lead ')]", 20, "导语 .lead"),
        ("body", ".//p[contains(concat(' ', normalize-space(@class), ' '), ' body-text ')]", 220, "机制正文 .body-text"),
        ("deep", ".//div[contains(concat(' ', normalize-space(@class), ' '), ' deep-dive ')]//p", 100, "再深一层 .deep-dive"),
        ("example", ".//aside[contains(concat(' ', normalize-space(@class), ' '), ' example ')]//p", 50, "案例 .example"),
        ("boundary", ".//aside[contains(concat(' ', normalize-space(@class), ' '), ' boundary ')]//p", 40, "边界 .boundary"),
        ("takeaway", ".//div[contains(concat(' ', normalize-space(@class), ' '), ' takeaway ')]//p", 12, "带走一句 .takeaway"),
    )
    deep_count = example_count = boundary_count = quiz_count = 0
    total_not_but = 0
    for idx, sec in enumerate(chapters, 1):
        cid = sec.get("id") or f"#{idx}"
        title_el = sec.xpath("./header//h2")
        title = node_text(title_el[0]) if title_el else ""
        expected_id = f"ch{idx}"
        if cid != expected_id:
            res.add("critical", "commons_chapter_id", f"第 {idx} 个章节 id 应为 {expected_id}，当前 {cid}")
        if len(compact(title)) < 4:
            res.add("critical", "commons_chapter_title", f"{cid} 缺少章节标题")
        for key, xp, minimum, label in part_checks:
            nodes = sec.xpath(xp)
            # 通识长正文允许拆成多个 .body-text / .deep-dive 段落：累计该部件全部段落的去空白字数。
            if key in ("body", "deep") and len(nodes) > 1:
                n = sum(compact_len(node) for node in nodes)
            else:
                n = compact_len(nodes[0]) if nodes else 0
            if n < minimum:
                res.add("critical", "commons_part", f"{cid} 缺少或过短：{label}（{n} 字，至少 {minimum}）")
        deep_count += int(bool(sec.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' deep-dive ')]")))
        example_count += int(bool(sec.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' example ')]")))
        boundary_count += int(bool(sec.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' boundary ')]")))
        checks = sec.xpath(".//form[contains(concat(' ', normalize-space(@class), ' '), ' quickcheck ')]")
        quiz_count += len(checks)
        if len(checks) != 1:
            res.add("critical", "commons_quiz", f"{cid} 应有 1 个理解题表单，当前 {len(checks)}")
        for form in checks:
            if form.get("data-chapter") != cid:
                res.add("critical", "commons_quiz", f"{cid} 的测验 data-chapter 不匹配")
            legend = form.xpath(".//legend")
            if not legend or compact_len(legend[0]) < 12:
                res.add("critical", "commons_quiz", f"{cid} 缺少情境题干")
            choices = form.xpath(".//label[contains(concat(' ', normalize-space(@class), ' '), ' choice ')]")
            radios = form.xpath(".//input[@type='radio']")
            if len(choices) != 4 or len(radios) != 4:
                res.add("critical", "commons_quiz", f"{cid} 应有 4 个选项，当前选项 {len(choices)} / 单选 {len(radios)}")
            else:
                texts = [compact_len(c) for c in choices]
                if min(texts) < 4:
                    res.add("critical", "commons_quiz", f"{cid} 存在空选项：{texts}")
            if not form.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' feedback ')]") or not form.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' explanation ')]"):
                res.add("critical", "commons_quiz", f"{cid} 缺少反馈或解析容器")
            if not form.xpath(".//button[contains(concat(' ', normalize-space(@class), ' '), ' explain-btn ')]"):
                res.add("critical", "commons_quiz", f"{cid} 缺少「查看解析」按钮")

        sec_text = norm(sec.text_content())
        nb = NOT_BUT_RE.findall(sec_text)
        total_not_but += len(nb)
        if len(nb) > 2:
            res.add("critical", "not_but", f"第 {idx} 章《{title}》「不是…而是…」{len(nb)} 次（≤2）；例：{nb[0][:36]}")
        binary = BINARY_SHORT_RE.findall(sec_text)
        if len(binary) > 2:
            res.add("warning", "binary_short", f"第 {idx} 章《{title}》短二元「不是…，是…」{len(binary)} 次（建议 ≤2）")

    res.stats.update({
        "not_but": total_not_but,
        "deep_dives": deep_count,
        "examples": example_count,
        "boundaries": boundary_count,
        "quiz_count": quiz_count,
    })
    for key, n in (("deep_dives", deep_count), ("examples", example_count), ("boundaries", boundary_count)):
        if n != 8:
            res.add("critical", "commons_parts", f"{key} 应为 8，当前 {n}")
    if quiz_count != 8:
        res.add("critical", "commons_quiz", f"应有 8 道理解题，当前 {quiz_count}")

    notes = tree.xpath("//*[@id='notes']")
    if len(notes) != 1:
        res.add("critical", "commons_note", "缺少唯一的手记区 #notes")
    else:
        note = notes[0]
        prompt_box = note.xpath(".//*[contains(concat(' ', normalize-space(@class), ' '), ' note-prompt ')]")
        if not prompt_box or compact_len(prompt_box[0]) < 12:
            res.add("critical", "commons_note", "手记区缺少三句话提示 .note-prompt")
        tas = note.xpath(".//textarea[@data-refit-note]")
        if len(tas) != 1:
            res.add("critical", "commons_note", f"手记区应有 1 个三句话输入框，当前 {len(tas)}")
        else:
            lines = [ln.strip() for ln in (tas[0].get("placeholder") or "").split("\n") if ln.strip()]
            if len(lines) != 3:
                res.add("critical", "commons_note", f"手记 placeholder 应为 3 行，当前 {len(lines)}")
        if not note.xpath(".//*[@id='masteryNote']"):
            res.add("critical", "commons_note", "手记区缺少计分说明 #masteryNote")
    res.stats["handnotes"] = len(tree.xpath("//textarea[@data-refit-note]"))
    return res


def audit_app(book_dir: Path) -> ChapterResult:
    """单页应用壳验收：基础页面与数据资源可用，通用文案质量由 audit_surface 另查。"""
    f = book_dir / "index.html"
    res = ChapterResult(
        book=book_dir.name,
        file=str(f.relative_to(ROOT)).replace("\\", "/"),
        is_special_app=True,
        kind="app",
    )
    try:
        raw = f.read_text(encoding="utf-8")
        tree = LH.fromstring(raw)
    except Exception as exc:  # noqa: BLE001
        res.add("critical", "parse", f"HTML 解析失败：{exc}")
        return res
    h1 = tree.xpath("//h1")
    res.title = node_text(h1[0]) if h1 else node_text(tree.xpath("//title")[0]) if tree.xpath("//title") else ""
    if not tree.xpath("//main | //*[@role='main']"):
        res.add("critical", "app_main", "单页应用缺少 main 主区域")
    if not tree.xpath("//script[@src]"):
        res.add("critical", "app_script", "单页应用没有引用任何脚本资源")
    compact_raw = compact(raw)
    if len(compact_raw) < 3000:
        res.add("critical", "app_shell", f"单页应用壳过短（{len(compact_raw)} 字符）")
    for rel in APP_ASSET_REQUIREMENTS.get(book_dir.name, ()):
        p = book_dir / rel
        if not p.exists() or p.stat().st_size < 1000:
            res.add("critical", "app_asset", f"缺少核心应用资源或内容为空：{rel}")
    res.stats["kind"] = "app"
    return res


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
    ap = argparse.ArgumentParser(description="交互式书库分类型验收器（标准分章 / 通识精读 / 单页应用）")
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

    standard_results: list[ChapterResult] = []
    commons_results: list[ChapterResult] = []
    app_results: list[ChapterResult] = []
    surface_results: dict[str, dict] = {}
    surface_issues: dict[str, list[Issue]] = {}

    for book_dir in all_books:
        kind = detect_kind(book_dir)
        if kind == "commons":
            commons_results.append(audit_commons(book_dir))
            continue
        if kind == "app":
            app_results.append(audit_app(book_dir))
        else:
            for f in chapter_pages(book_dir):
                standard_results.append(audit_chapter(book_dir, f))
        if not args.no_surface:
            si, ss = audit_surface(book_dir)
            surface_issues[book_dir.name] = si
            surface_results[book_dir.name] = ss

    all_results = standard_results + commons_results + app_results
    chapter_crit = sum(len(r.critical) for r in standard_results)
    commons_crit = sum(len(r.critical) for r in commons_results)
    app_crit = sum(len(r.critical) for r in app_results)
    total_crit = chapter_crit + commons_crit + app_crit
    total_warn = sum(len(r.warnings) for r in all_results)
    surface_crit = sum(1 for v in surface_issues.values() for i in v if i.level == "critical")
    surface_warn = sum(1 for v in surface_issues.values() for i in v if i.level == "warning")
    failed_books = sorted({r.book for r in all_results if not r.passed} | {
        b for b, v in surface_issues.items() if any(i.level == "critical" for i in v)
    })
    passed_books = [b.name for b in all_books if b.name not in failed_books]
    app_books = sorted({r.book for r in app_results})

    print(f"=== 改造验收 · {len(all_books)} 本（不含快车道） · 标准章节 {len(standard_results)} · 通识精读 {len(commons_results)} · 单页应用 {len(app_results)} ===")
    print(f"标准章节通过：{sum(1 for r in standard_results if r.passed)}/{len(standard_results)}")
    print(f"通识精读通过：{sum(1 for r in commons_results if r.passed)}/{len(commons_results)}")
    print(f"单页应用通过：{sum(1 for r in app_results if r.passed)}/{len(app_results)}")
    print(f"阻断项：标准章节 {chapter_crit} + 通识精读 {commons_crit} + 单页应用 {app_crit} + 表面 {surface_crit}；警告：正文 {total_warn} + 表面 {surface_warn}")
    print(f"整本通过：{len(passed_books)}/{len(all_books)}；单页应用（另按应用壳清单）：{', '.join(app_books) or '无'}")
    print()

    standard_by_book: dict[str, list[ChapterResult]] = {}
    commons_by_book: dict[str, ChapterResult] = {}
    app_by_book: dict[str, ChapterResult] = {}
    for r in standard_results:
        standard_by_book.setdefault(r.book, []).append(r)
    for r in commons_results:
        commons_by_book[r.book] = r
    for r in app_results:
        app_by_book[r.book] = r

    def show_issues(show: list[Issue], with_stats: bool = True) -> None:
        for i in show:
            print(f"      {i.level[:4].upper():4} [{i.code}] {i.message}")

    def stats_display(stats: dict) -> str:
        keys = [
            "not_but", "binary_short", "banned", "compliance_main", "deep_dives", "examples",
            "boundaries", "quiz_count", "handnotes", "lede_len", "prose_sections",
        ]
        disp = {k: stats[k] for k in keys if k in stats and stats[k] not in ({}, [])}
        return json.dumps(disp, ensure_ascii=False) if disp else ""

    for book_dir in all_books:
        b = book_dir.name
        if b in commons_by_book:
            r = commons_by_book[b]
            if args.fail_only and r.passed:
                continue
            status = "PASS" if r.passed else "FAIL"
            print(f"[{status}] {b} — 通识精读：八站结构 / 8 站深读 / 8 题 / 手记；表面文案随正文检查")
            show = r.critical if args.fail_only else r.issues
            if show:
                print(f"  · {r.file.split('/')[-1]}")
                show_issues(show)
            if r.stats:
                disp = stats_display(r.stats)
                if disp:
                    print(f"      stats {disp}")
            continue

        if b in app_by_book:
            r = app_by_book[b]
            si = surface_issues.get(b, [])
            sc = [i for i in si if i.level == "critical"]
            warns = r.warnings + [i for i in si if i.level == "warning"]
            if args.fail_only and r.passed and not sc:
                continue
            status = "PASS" if r.passed and not sc else "FAIL"
            print(f"[{status}] {b} — 单页应用壳与数据资源；表面阻断 {len(sc)}")
            if r.issues:
                print(f"  · {r.file.split('/')[-1]}{(' · ' + r.title) if r.title else ''}")
                show_issues(r.critical if args.fail_only else r.issues)
            if not args.fail_only:
                for i in si:
                    if i.level == "warning" or (args.fail_only and i.level == "critical"):
                        print(f"  · SURFACE {i.message}")
            for i in sc:
                if args.fail_only:
                    print(f"  · SURFACE {i.message}")
            continue

        rs = standard_by_book.get(b, [])
        failed = [r for r in rs if not r.passed]
        warns = [r for r in rs if r.warnings]
        si = surface_issues.get(b, [])
        sc = [i for i in si if i.level == "critical"]
        if args.fail_only and not failed and not sc and not warns:
            continue
        status = "PASS" if not failed and not sc else "FAIL"
        print(f"[{status}] {b} — 章节 {len(rs) - len(failed)}/{len(rs)} 通过；表面阻断 {len(sc)}")
        for r in rs:
            show = r.critical if args.fail_only else r.issues
            if not show:
                continue
            short = r.file.split("/")[-1]
            print(f"  · {short}{(' · ' + r.title) if r.title else ''}")
            show_issues(show)
            if r.stats:
                disp = stats_display(r.stats)
                if disp:
                    print(f"      stats {disp}")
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
                "standard_chapters": len(standard_results),
                "commons_books": len(commons_results),
                "app_books": len(app_results),
                "special_books": app_books,
                "failed_books": failed_books,
                "passed_books": passed_books,
                "chapter_critical": chapter_crit,
                "commons_critical": commons_crit,
                "app_critical": app_crit,
                "total_critical": total_crit + surface_crit,
                "content_warnings": total_warn,
                "surface_critical": surface_crit,
                "surface_warnings": surface_warn,
            },
            "chapters": [
                {
                    "book": r.book,
                    "file": r.file,
                    "title": r.title,
                    "passed": r.passed,
                    "kind": r.kind,
                    "critical": [asdict(i) for i in r.critical],
                    "warnings": [asdict(i) for i in r.warnings],
                    "stats": r.stats,
                }
                for r in all_results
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
