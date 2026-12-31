#!/usr/bin/env python3
"""生成全站离线资源清单 sw-manifest.js（供 sw.js 预缓存与一键离线全库使用）。

用法：
    python tools/build_sw_manifest.py          # 生成/更新
    python tools/build_sw_manifest.py --check  # 校验清单是否为最新
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "sw-manifest.js"
BOOK_ROOT = ROOT / "books"
ASSET_ROOT = ROOT / "assets"
TEXT_SUFFIXES = {".html", ".css", ".js", ".mjs", ".json", ".svg", ".txt", ".md", ".webmanifest", ".xml"}

SHELL = [
    "./assets/shelf-landscape.png",
    "./assets/three-css.min.js",
    "./assets/shelf.js",
    "./assets/shelf.css",
    "./index.html",
    "./learn.html",
    "./manifest.webmanifest",
    "./assets/ib-qr.js",
    "./assets/ib-note-index.js",
    "./assets/ib-learning.js",
    "./assets/ib-bridge.js",
    "./assets/ib-experience.css",
    "./assets/learning-catalog.js",
    "./assets/learn-hub.css",
    "./assets/icons/icon.svg",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/icons/apple-touch-icon.png",
]


def book_count() -> int:
    return sum(1 for p in BOOK_ROOT.iterdir() if p.is_dir())


def all_files() -> list[Path]:
    files: list[Path] = []
    for base in (BOOK_ROOT, ASSET_ROOT):
        for p in base.rglob("*"):
            if p.is_file() and not any(part.startswith(".") for part in p.relative_to(ROOT).parts):
                files.append(p)
    return sorted(files, key=lambda p: p.relative_to(ROOT).as_posix())


def rel_url(p: Path) -> str:
    return "./" + p.relative_to(ROOT).as_posix()


def build_manifest() -> dict:
    files = all_files()
    resources = [rel_url(p) for p in files]
    for s in SHELL:
        if s not in resources:
            resources.append(s)
    resources = sorted(set(resources))
    digest = hashlib.sha256()
    for r in resources:
        p = ROOT / r[2:]
        digest.update(r.encode("utf-8"))
        if p.exists():
            data = p.read_bytes()
            # 让版本哈希跨 Windows / Linux 的换行差异保持稳定。
            if p.suffix.lower() in TEXT_SUFFIXES:
                data = data.replace(b"\r\n", b"\n")
            digest.update(hashlib.sha256(data).digest())
    return {
        "version": digest.hexdigest()[:16],
        "books": book_count(),
        "shell": SHELL,
        "full": resources,
    }


def render(manifest: dict) -> str:
    return (
        "/* 自动生成，请勿手改。来源：tools/build_sw_manifest.py */\n"
        "self.IB_SW_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, indent=2)
        + ";\n"
    )


def main() -> int:
    check = "--check" in sys.argv
    manifest = build_manifest()
    content = render(manifest)
    old = OUT.read_text(encoding="utf-8") if OUT.exists() else None
    if check:
        if old != content:
            print("sw-manifest.js is out of date; run python tools/build_sw_manifest.py")
            return 1
        print(f"sw-manifest.js OK: {len(manifest['full'])} resources, {manifest['books']} books, version {manifest['version']}")
        return 0
    OUT.write_text(content, encoding="utf-8", newline="\n")
    print(f"wrote sw-manifest.js: {len(manifest['full'])} resources, {manifest['books']} books, version {manifest['version']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
