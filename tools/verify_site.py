#!/usr/bin/env python3
"""站点完整性检查：本地链接、资源引用、JS 语法、首页 BOOKS 数据。

只读。用法：
    python tools/verify_site.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlparse

from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
EXCLUDED = "百万富翁快车道-交互式教程"


def local_target(base_file: Path, raw: str) -> Path | None:
    raw = raw.strip()
    if not raw or raw.startswith("#") or raw.startswith("data:") or raw.startswith("javascript:"):
        return None
    u = urlparse(raw)
    if u.scheme in ("http", "https", "mailto", "tel"):
        return None
    path = unquote(u.path)
    if not path:
        return None
    if path.startswith("/"):
        # GitHub Pages project-site absolute paths are not portable to file://; flag them.
        return Path(path)
    target = (base_file.parent / path).resolve()
    if raw.endswith("/") or target.is_dir():
        target = target / "index.html"
    return target


def check_links() -> list[str]:
    errs: list[str] = []
    html_files = sorted(p for p in (ROOT / "books").rglob("*.html") if EXCLUDED not in p.parts)
    html_files.append(ROOT / "index.html")
    attr_re = re.compile(r"^(?:href|src)$", re.I)
    for f in html_files:
        try:
            tree = LH.fromstring(f.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            errs.append(f"PARSE {f.relative_to(ROOT)}: {exc}")
            continue
        for el in tree.xpath("//*[@href or @src]"):
            for attr in ("href", "src"):
                raw = el.get(attr)
                if not raw:
                    continue
                # ignore template strings inserted by JS
                if "${" in raw or "{{" in raw:
                    continue
                t = local_target(f, raw)
                if t is None:
                    continue
                if str(t).startswith(("/", "\\")):
                    errs.append(f"ABS_LINK {f.relative_to(ROOT)} -> {raw}")
                elif not t.exists():
                    errs.append(f"MISSING {f.relative_to(ROOT)} -> {raw} (resolved {t})")
    return errs


def check_js() -> list[str]:
    node = r"C:\Users\99366\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
    errs: list[str] = []
    js_files = []
    for p in sorted((ROOT / "books").rglob("*.js")):
        s = str(p.relative_to(ROOT)).replace("\\", "/")
        if "/vendor/" in s or "/fonts/" in s:
            continue
        js_files.append(p)
    # inline scripts in modified HTML are checked separately by extracting classic scripts (not JSON-LD)
    for p in js_files:
        r = subprocess.run([node, "--check", str(p)], capture_output=True, text=True, encoding="utf-8", errors="ignore")
        if r.returncode != 0:
            errs.append(f"JS {p.relative_to(ROOT)}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else 'syntax error'}")
    # 内联脚本（首页 BOOKS、各章实验脚本）也做语法检查
    html_files = sorted(p for p in (ROOT / "books").rglob("*.html") if EXCLUDED not in p.parts)
    html_files.append(ROOT / "index.html")
    with tempfile.TemporaryDirectory(prefix="ib-inline-") as td:
        for f in html_files:
            try:
                tree = LH.fromstring(f.read_text(encoding="utf-8"))
            except Exception:
                continue
            for i, sc in enumerate(tree.xpath("//script[not(@src)]")):
                typ = (sc.get("type") or "").lower()
                if typ in ("application/json", "application/ld+json", "text/template", "text/html"):
                    continue
                code = sc.text or ""
                if not code.strip():
                    continue
                suffix = ".mjs" if typ == "module" else ".js"
                tp = Path(td) / f"s{i}{suffix}"
                tp.write_text(code, encoding="utf-8")
                r = subprocess.run([node, "--check", str(tp)], capture_output=True, text=True, encoding="utf-8", errors="ignore")
                if r.returncode != 0:
                    errs.append(f"INLINE JS {f.relative_to(ROOT)} script#{i}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else 'syntax error'}")
    return errs


def check_bookshelf() -> list[str]:
    errs: list[str] = []
    s = (ROOT / "index.html").read_text(encoding="utf-8")
    rows = re.findall(r'^\s*(\{"dir".*\}),?\s*$', s, re.M)
    if len(rows) != 33:
        errs.append(f"BOOKS entries = {len(rows)} (expected 33)")
    for r in rows:
        try:
            o = json.loads(r)
        except Exception as exc:  # noqa: BLE001
            errs.append(f"BOOKS JSON: {exc}")
            continue
        href = o.get("href", "")
        if href.startswith("./"):
            p = (ROOT / unquote(href[2:])).resolve()
            if not p.exists():
                errs.append(f"BOOKS href missing: {o.get('dir')} -> {href}")
        for k in ("dir", "name", "desc", "category", "chapters"):
            if not o.get(k):
                errs.append(f"BOOKS missing {k}: {o.get('dir')}")
    return errs


def check_fastlane_untouched() -> list[str]:
    errs: list[str] = []
    r = subprocess.run(["git", "status", "--porcelain", "--", f"books/{EXCLUDED}"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if r.stdout.strip():
        errs.append(f"Fastlane has working-tree changes:\n{r.stdout.strip()}")
    return errs


def check_refit_assets() -> list[str]:
    errs: list[str] = []
    for book in sorted((ROOT / "books").iterdir()):
        if not book.is_dir() or book.name == EXCLUDED:
            continue
        css_candidates = [book / "assets" / "styles.css", book / "assets" / "css" / "style.css"]
        css = next((p for p in css_candidates if p.exists()), None)
        if css is None:
            errs.append(f"{book.name}: 找不到样式表")
        else:
            txt = css.read_text(encoding="utf-8", errors="ignore")
            if "VOICE REFIT SHARED · START" not in txt:
                errs.append(f"{book.name}: 样式表缺少共享 VOICE REFIT 块")
        if not (book / "assets" / "voice-notes.js").exists():
            errs.append(f"{book.name}: 缺少 assets/voice-notes.js")
    return errs


def main() -> int:
    groups = [
        ("本地链接与资源", check_links()),
        ("JavaScript 语法", check_js()),
        ("首页 BOOKS 数据", check_bookshelf()),
        ("共享改造资源", check_refit_assets()),
        ("《百万富翁快车道》未改动", check_fastlane_untouched()),
    ]
    total = 0
    for name, errs in groups:
        print(f"== {name}: {'OK' if not errs else str(len(errs)) + ' 个问题'}")
        for e in errs[:80]:
            print("  -", e)
        total += len(errs)
    print(f"\nTOTAL ISSUES: {total}")
    return 1 if total else 0


if __name__ == "__main__":
    raise SystemExit(main())
