#!/usr/bin/env python3
"""共享校验：69 本书的学习升级内容（不依赖网络或第三方包）。"""
from __future__ import annotations

import re
from typing import Any

EVIDENCE_REQUIRED = ("作者主张", "支持依据", "适用条件")
EVIDENCE_ALLOWED = ("作者主张", "支持依据", "适用条件", "不同观点", "教学模拟")


def text_len(value: object) -> int:
    return len(re.sub(r"\s+", "", str(value or "")))


def _text(errors: list[str], where: str, value: object, lo: int, hi: int) -> None:
    if not isinstance(value, str) or not value.strip():
        errors.append(f"{where} 缺失或不是字符串")
        return
    n = text_len(value)
    if not (lo <= n <= hi):
        errors.append(f"{where} 长度 {n} 不在 {lo}–{hi} 字之间")
    if re.search(r"TODO|待补|占位|________", value):
        errors.append(f"{where} 含占位符")


def _no_evidence_label_prefix(errors: list[str], where: str, value: object) -> None:
    s = str(value or "").strip()
    for label in EVIDENCE_ALLOWED:
        if re.match(rf"^{re.escape(label)}\s*(?:[（(][^）)]*[）)])?\s*[：:]", s):
            errors.append(f"{where} 开头重复左列分类标签「{label}」")
            return


def validate_book_meta(data: dict[str, Any], errors: list[str], prefix: str = "") -> None:
    outcomes = data.get("outcomes")
    if not isinstance(outcomes, list) or len(outcomes) != 3:
        errors.append(f"{prefix}outcomes 必须是 3 条")
    else:
        for i, item in enumerate(outcomes, 1):
            _text(errors, f"{prefix}outcomes[{i}]", item, 12, 50)
        if len(set(outcomes)) != len(outcomes):
            errors.append(f"{prefix}outcomes 不得重复")
    prerequisites = data.get("prerequisites")
    if not isinstance(prerequisites, list) or len(prerequisites) != 2:
        errors.append(f"{prefix}prerequisites 必须是 2 条")
    else:
        for i, item in enumerate(prerequisites, 1):
            _text(errors, f"{prefix}prerequisites[{i}]", item, 8, 42)
    _text(errors, f"{prefix}first15", data.get("first15"), 30, 90)
    evidence = data.get("evidence")
    if not isinstance(evidence, list) or not (4 <= len(evidence) <= 5):
        errors.append(f"{prefix}evidence 必须是 4–5 条")
        return
    kinds: list[str] = []
    for i, item in enumerate(evidence, 1):
        if not isinstance(item, dict):
            errors.append(f"{prefix}evidence[{i}] 必须是对象")
            continue
        kind = item.get("kind")
        if kind not in EVIDENCE_ALLOWED:
            errors.append(f"{prefix}evidence[{i}].kind 不在允许值中：{kind!r}")
            continue
        kinds.append(kind)
        evidence_text = item.get("text")
        _text(errors, f"{prefix}evidence[{i}].text", evidence_text, 18, 95)
        _no_evidence_label_prefix(errors, f"{prefix}evidence[{i}].text", evidence_text)
    if len(set(kinds)) != len(kinds):
        errors.append(f"{prefix}evidence.kind 不得重复")
    for need in EVIDENCE_REQUIRED:
        if need not in kinds:
            errors.append(f"{prefix}evidence 缺少「{need}」")


def validate_hook(hook: object, errors: list[str], where: str) -> None:
    if not isinstance(hook, dict):
        errors.append(f"{where}.hook 缺失")
        return
    _text(errors, f"{where}.hook.question", hook.get("question"), 12, 62)
    choices = hook.get("choices")
    if not isinstance(choices, list) or len(choices) != 3:
        errors.append(f"{where}.hook.choices 必须是 3 项")
    else:
        for i, item in enumerate(choices, 1):
            _text(errors, f"{where}.hook.choices[{i}]", item, 2, 18)
        if len(set(choices)) != 3:
            errors.append(f"{where}.hook.choices 不得重复")
    _text(errors, f"{where}.hook.reveal", hook.get("reveal"), 30, 115)


def validate_compare(compare: object, errors: list[str], where: str) -> None:
    if not isinstance(compare, dict):
        errors.append(f"{where}.compare 缺失")
        return
    _text(errors, f"{where}.compare.aLabel", compare.get("aLabel"), 2, 14)
    _text(errors, f"{where}.compare.bLabel", compare.get("bLabel"), 2, 14)
    _text(errors, f"{where}.compare.aCase", compare.get("aCase"), 20, 74)
    _text(errors, f"{where}.compare.bCase", compare.get("bCase"), 20, 74)
    _text(errors, f"{where}.compare.distinction", compare.get("distinction"), 28, 105)


def validate_criteria(criteria: object, errors: list[str], where: str) -> None:
    if not isinstance(criteria, list) or not (2 <= len(criteria) <= 3):
        errors.append(f"{where}.criteria 必须是 2–3 条")
        return
    for i, item in enumerate(criteria, 1):
        _text(errors, f"{where}.criteria[{i}]", item, 8, 38)


def _no_redundant_prefix(errors: list[str], where: str, value: object, prefixes: tuple[str, ...]) -> None:
    s = str(value or "").strip()
    for p in prefixes:
        if s.startswith(p + "：") or s.startswith(p + ":"):
            errors.append(f"{where} 开头重复模板标签「{p}：」")
            return


def validate_commons_upgrade(book: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    name = str(book.get("name") or book.get("slug") or "?")
    validate_book_meta(book, errors, "")
    chapters = book.get("chapters")
    if not isinstance(chapters, list):
        return errors
    for chapter in chapters:
        if not isinstance(chapter, dict):
            continue
        where = f"{name}.{chapter.get('id', '?')}"
        validate_hook(chapter.get("hook"), errors, where)
        _text(errors, f"{where}.plain", chapter.get("plain"), 22, 95)
        _no_redundant_prefix(errors, f"{where}.plain", chapter.get("plain"), ("一句话先看懂", "先看懂"))
        validate_compare(chapter.get("compare"), errors, where)
        apply = chapter.get("apply")
        if not isinstance(apply, dict):
            errors.append(f"{where}.apply 缺失")
        else:
            _text(errors, f"{where}.apply.prompt", apply.get("prompt"), 24, 100)
            _text(errors, f"{where}.apply.reference", apply.get("reference"), 36, 135)
            _no_redundant_prefix(errors, f"{where}.apply.reference", apply.get("reference"), ("参考判断", "参考思路", "参考"))
            validate_criteria(apply.get("criteria"), errors, f"{where}.apply")
    return errors


def validate_pack(pack: dict[str, Any], expected_dir: str, expected_chapters: int) -> list[str]:
    errors: list[str] = []
    if not isinstance(pack, dict):
        return ["顶层必须是 JSON 对象"]
    if pack.get("dir") != expected_dir:
        errors.append(f"dir 必须为 {expected_dir!r}")
    validate_book_meta(pack, errors, "")
    chapters = pack.get("chapters")
    if not isinstance(chapters, list):
        errors.append("chapters 必须是数组")
        return errors
    if len(chapters) != expected_chapters:
        errors.append(f"chapters 数量为 {len(chapters)}，应为 {expected_chapters}")
    for i, chapter in enumerate(chapters, 1):
        if not isinstance(chapter, dict):
            errors.append(f"chapters[{i}] 必须是对象")
            continue
        where = f"chapters[{i}]"
        _text(errors, f"{where}.title", chapter.get("title"), 4, 42)
        validate_hook(chapter.get("opening"), errors, where.replace(".opening", "") + " (opening)")
        _text(errors, f"{where}.plain", chapter.get("plain"), 22, 95)
        _no_redundant_prefix(errors, f"{where}.plain", chapter.get("plain"), ("一句话先看懂", "先看懂"))
        validate_compare(chapter.get("compare"), errors, where)
        practice = chapter.get("practice")
        if not isinstance(practice, dict):
            errors.append(f"{where}.practice 缺失")
        else:
            _text(errors, f"{where}.practice.demo", practice.get("demo"), 35, 125)
            _no_redundant_prefix(errors, f"{where}.practice.demo", practice.get("demo"), ("完整示范", "示范"))
            _text(errors, f"{where}.practice.guided", practice.get("guided"), 25, 105)
            _no_redundant_prefix(errors, f"{where}.practice.guided", practice.get("guided"), ("半独立练习", "半独立"))
            _text(errors, f"{where}.practice.guidedReference", practice.get("guidedReference"), 30, 115)
            _no_redundant_prefix(errors, f"{where}.practice.guidedReference", practice.get("guidedReference"), ("参考补全", "参考答案", "参考"))
            _text(errors, f"{where}.practice.transfer", practice.get("transfer"), 28, 110)
            _no_redundant_prefix(errors, f"{where}.practice.transfer", practice.get("transfer"), ("独立挑战", "独立"))
            _text(errors, f"{where}.practice.transferReference", practice.get("transferReference"), 40, 135)
            _no_redundant_prefix(errors, f"{where}.practice.transferReference", practice.get("transferReference"), ("参考判断", "参考思路", "参考"))
            validate_criteria(practice.get("criteria"), errors, f"{where}.practice")
        retrieval = chapter.get("retrieval")
        if not isinstance(retrieval, dict):
            errors.append(f"{where}.retrieval 缺失")
        else:
            _text(errors, f"{where}.retrieval.q", retrieval.get("q"), 12, 70)
            _text(errors, f"{where}.retrieval.a", retrieval.get("a"), 25, 105)
    return errors
