#!/usr/bin/env python3
"""站点完整性检查：本地链接、JS 语法、首页 BOOKS 数据、共享资源与 PWA 清单。

只读。用法：
    python tools/verify_site.py
"""

from __future__ import annotations

import json
import os
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote, urlparse

from lxml import html as LH

ROOT = Path(__file__).resolve().parent.parent
BOOKS_DIR = ROOT / "books"
EXPECTED_BOOKS = 66
EXPECTED_BOOK_HTML = 398
MASTER_ASSETS = {
    "voice-notes.js": ROOT / "tools" / "voice-notes.js",
    "ib-bridge.js": ROOT / "tools" / "ib-bridge.js",
    "ib-experience.css": ROOT / "tools" / "ib-experience.css",
    "ib-learning.js": ROOT / "tools" / "ib-learning.js",
    "ib-learning.css": ROOT / "tools" / "ib-learning.css",
}


def find_node() -> str | None:
    """优先 NODE_BIN / PATH，最后检查常见 Node 安装位置，不再硬编码个人目录。"""
    candidates = [os.environ.get("NODE_BIN"), shutil.which("node"), shutil.which("nodejs")]
    for c in candidates:
        if c and Path(c).exists():
            return str(c)
    home = Path.home()
    common = [
        home / ".dsh" / "dsh-runtimes" / "dsh-primary-runtime" / "dependencies" / "node" / "bin" / "node.exe",
        Path(r"C:\Program Files\nodejs\node.exe"),
        Path(r"C:\Program Files (x86)\nodejs\node.exe"),
        Path("/usr/local/bin/node"),
        Path("/opt/homebrew/bin/node"),
    ]
    for p in common:
        if p.exists():
            return str(p)
    return None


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


def book_html_files() -> list[Path]:
    # 快车道与全部通识精读都已接入统一书房体验，全部纳入完整校验。
    return sorted(BOOKS_DIR.rglob("*.html"))


def check_links() -> list[str]:
    errs: list[str] = []
    html_files = book_html_files()
    html_files.extend([ROOT / "index.html", ROOT / "learn.html"])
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
                parsed = urlparse(raw.strip())
                if parsed.scheme in ("http", "https", "mailto", "tel", "data", "javascript"):
                    continue
                if unquote(parsed.path).startswith(("/", "\\")):
                    errs.append(f"ABS_LINK {f.relative_to(ROOT)} -> {raw}")
                    continue
                t = local_target(f, raw)
                if t is None:
                    continue
                if not t.exists():
                    errs.append(f"MISSING {f.relative_to(ROOT)} -> {raw} (resolved {t})")
    return errs


def check_js() -> list[str]:
    node = find_node()
    if not node:
        return ["NODE_NOT_FOUND: 未找到 Node.js，请设置 NODE_BIN 或安装 node"]
    errs: list[str] = []

    def run_check(path: Path, label: str) -> None:
        r = subprocess.run([node, "--check", str(path)], capture_output=True, text=True, encoding="utf-8", errors="ignore")
        if r.returncode != 0:
            last = r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "syntax error"
            errs.append(f"JS {label}: {last}")

    js_files: list[Path] = []
    for p in sorted(BOOKS_DIR.rglob("*.js")):
        js_files.append(p)
    for rel in ("sw.js", "sw-manifest.js", "assets/ib-qr.js", "assets/ib-note-index.js", "assets/ib-bridge.js",
                "tools/voice-notes.js", "tools/ib-bridge.js"):
        p = ROOT / rel
        if p.exists():
            js_files.append(p)
    for p in js_files:
        run_check(p, str(p.relative_to(ROOT)))

    # 内联脚本（首页 BOOKS、各章实验脚本）也做语法检查
    html_files = book_html_files()
    html_files.extend([ROOT / "index.html", ROOT / "learn.html"])
    import tempfile
    tmp_root = ROOT / "_build"
    tmp_root.mkdir(exist_ok=True)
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
            # 只创建临时文件，不创建子目录：某些受限 Windows 沙箱禁止新建目录。
            fd, tmp_name = tempfile.mkstemp(prefix="ib-inline-", suffix=suffix, dir=str(tmp_root))
            tp = Path(tmp_name)
            try:
                with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as handle:
                    handle.write(code)
                r = subprocess.run([node, "--check", str(tp)], capture_output=True, text=True, encoding="utf-8", errors="ignore")
                if r.returncode != 0:
                    last = r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "syntax error"
                    errs.append(f"INLINE JS {f.relative_to(ROOT)} script#{i}: {last}")
            finally:
                try:
                    tp.unlink()
                except OSError:
                    pass
    return errs


def check_bookshelf() -> list[str]:
    errs: list[str] = []
    s = (ROOT / "index.html").read_text(encoding="utf-8")
    rows = re.findall(r'^\s*(\{"dir".*\}),?\s*$', s, re.M)
    if len(rows) != EXPECTED_BOOKS:
        errs.append(f"BOOKS entries = {len(rows)} (expected {EXPECTED_BOOKS})")
    required_terms = [
        "黄仁宇", "彼得·蒂尔", "克里斯坦森", "詹姆斯·克利尔", "彼得·阿提亚", "拉姆·查兰",
        "马尔基尔", "格雷厄姆", "李航", "尼克·莱恩", "卡尼曼", "费孝通", "贡布里希", "罗翔", "博格",
    ]
    combined: list[str] = []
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
        for k in ("dir", "name", "desc", "category", "chapters", "author", "authorEn", "alias"):
            if not o.get(k):
                errs.append(f"BOOKS missing {k}: {o.get('dir')}")
        combined.append(" ".join(str(o.get(k, "")) for k in ("name", "author", "authorEn", "alias", "title", "desc")))
    for term in required_terms:
        if not any(term in text for text in combined):
            errs.append(f"BOOKS search metadata misses required author/alias: {term}")
    return errs


def check_refit_assets() -> list[str]:
    errs: list[str] = []
    books = sorted(p for p in BOOKS_DIR.iterdir() if p.is_dir())
    if len(books) != EXPECTED_BOOKS:
        errs.append(f"book directories = {len(books)} (expected {EXPECTED_BOOKS})")
    masters = {name: path.read_text(encoding="utf-8") for name, path in MASTER_ASSETS.items()}
    html_count = 0
    for book in books:
        for name, master in masters.items():
            dest = book / "assets" / name
            if not dest.exists():
                errs.append(f"{book.name}: 缺少 assets/{name}")
            elif dest.read_text(encoding="utf-8", errors="ignore") != master:
                errs.append(f"{book.name}: assets/{name} 与 tools/ 主本不一致")
        for page in sorted(book.rglob("*.html")):
            html_count += 1
            text = page.read_text(encoding="utf-8", errors="ignore")
            depth = len(page.relative_to(book).parts) - 1
            prefix = "../" * depth + "assets/"
            if f'{prefix}ib-bridge.js' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 ib-bridge.js 注入")
            if f'{prefix}ib-experience.css' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 ib-experience.css 注入")
            if f'{prefix}voice-notes.js' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 voice-notes.js 注入")
            if f'{prefix}learning-pack.js' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 learning-pack.js 注入")
            if f'{prefix}ib-learning.js' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 ib-learning.js 注入")
            if f'{prefix}ib-learning.css' not in text:
                errs.append(f"{page.relative_to(ROOT)}: 缺少 ib-learning.css 注入")
        pack_file = book / "assets" / "learning-pack.js"
        if not pack_file.exists() or pack_file.stat().st_size < 300:
            errs.append(f"{book.name}: 缺少学习包 assets/learning-pack.js")
    if html_count != EXPECTED_BOOK_HTML:
        errs.append(f"book HTML count = {html_count} (expected {EXPECTED_BOOK_HTML})")
    note_index = ROOT / "assets" / "ib-note-index.js"
    if not note_index.exists() or note_index.stat().st_size < 1000:
        errs.append("assets/ib-note-index.js 缺失或为空")
    errs.extend(check_root_shared_assets(masters))
    return errs


def check_root_shared_assets(masters: dict[str, str]) -> list[str]:
    """首页（index.html）与复习中心（learn.html）共用根 assets/ 下的桥接脚本与体验样式。"""
    errs: list[str] = []
    for name in ("ib-bridge.js", "ib-experience.css"):
        dest = ROOT / "assets" / name
        if not dest.exists():
            errs.append(f"根 assets/{name} 缺失（运行 python tools/sync_experience.py 同步）")
        elif dest.read_text(encoding="utf-8", errors="ignore") != masters[name]:
            errs.append(f"根 assets/{name} 与 tools/ 主本不一致")
    for rel in ("index.html", "learn.html"):
        p = ROOT / rel
        if not p.exists():
            errs.append(f"缺少 {rel}")
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        if "./assets/ib-bridge.js" not in text:
            errs.append(f"{rel}: 缺少 ib-bridge.js 引用")
        if "./assets/ib-experience.css" not in text:
            errs.append(f"{rel}: 缺少 ib-experience.css 引用")
        if "ib-reading-prefs-v1" not in text:
            errs.append(f"{rel}: 缺少阅读偏好首帧脚本（ib-reading-prefs-v1）")
    bridge = (ROOT / "tools" / "ib-bridge.js").read_text(encoding="utf-8", errors="ignore")
    for needle in ('ib-reading-prefs-v1', 'ib-last-read-map', 'ib-pref-btn', 'ib-pref-panel', 'ib-focus-exit',
                   'data-pref-size', 'data-pref-bg', 'data-pref-focus'):
        if needle not in bridge:
            errs.append(f"tools/ib-bridge.js 缺少阅读偏好/续读标记: {needle}")
    css = (ROOT / "tools" / "ib-experience.css").read_text(encoding="utf-8", errors="ignore")
    for needle in ('data-ib-bg="white"', 'data-ib-bg="warm"', 'data-ib-bg="green"', 'data-ib-bg="night"',
                   "ib-pref-panel", "ib-focus-exit", "data-ib-focus", "data-ib-size", "data-ib-font", "data-ib-leading"):
        if needle not in css:
            errs.append(f"tools/ib-experience.css 缺少标记: {needle}")
    # 不允许整体反色（会破坏公式 / 图表可读性）
    if re.search(r"filter\s*:\s*invert", css):
        errs.append("tools/ib-experience.css 不得使用 filter: invert()")
    root_index = (ROOT / "index.html").read_text(encoding="utf-8", errors="ignore")
    for needle in ('ib-last-read-map', 'ib-reading-prefs-v1', 'book-start-over', '?from=start'):
        if needle not in root_index:
            errs.append(f"index.html 缺少续读/偏好标记: {needle}")
    # 契约：ib-reading-prefs-v1 严格 5 字段；data-ib-bg 严格等于所选 bg；上次浅色记忆独立 key。
    if "ib-reading-last-light" not in bridge:
        errs.append("tools/ib-bridge.js 缺少独立上次浅色记忆 key: ib-reading-last-light")
    if re.search(r"\bout\.lastLight\b|displayBg", bridge) or re.search(r"displayBg|prefs\.lastLight", root_index):
        errs.append("阅读偏好契约被破坏：prefs 对象/首页首帧不得携带 lastLight 或 displayBg 视觉替换")
    for rel in ("index.html", "learn.html"):
        text = (ROOT / rel).read_text(encoding="utf-8", errors="ignore")
        if re.search(r"displayBg|prefs\.lastLight", text):
            errs.append(f"{rel}: 首帧脚本不得用 lastLight 替换 data-ib-bg（必须严格等于所选 bg）")
    return errs


def png_size(path: Path) -> tuple[int, int] | None:
    try:
        head = path.read_bytes()[:24]
        if head[:8] != b"\x89PNG\r\n\x1a\n":
            return None
        return struct.unpack(">II", head[16:24])
    except Exception:  # noqa: BLE001
        return None


def check_pwa() -> list[str]:
    errs: list[str] = []
    manifest_path = ROOT / "manifest.webmanifest"
    if not manifest_path.exists():
        return ["缺少 manifest.webmanifest"]
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        return [f"manifest JSON 无效: {exc}"]
    if manifest.get("display") != "standalone":
        errs.append("manifest display 不是 standalone")
    for k in ("start_url", "scope"):
        if not str(manifest.get(k, "")).startswith("./"):
            errs.append(f"manifest {k} 不是相对 ./ 路径")
    for icon in manifest.get("icons", []):
        src = str(icon.get("src", ""))
        if not src.startswith("./"):
            errs.append(f"manifest icon 路径不相对: {src}")
        elif not (ROOT / src[2:]).exists():
            errs.append(f"manifest icon 缺失: {src}")
    icon_dir = ROOT / "assets" / "icons"
    for name, expected in (("icon-192.png", (192, 192)), ("icon-512.png", (512, 512)), ("apple-touch-icon.png", (180, 180))):
        p = icon_dir / name
        if not p.exists():
            errs.append(f"缺少图标 assets/icons/{name}")
        elif png_size(p) != expected:
            errs.append(f"图标尺寸不符: assets/icons/{name} -> {png_size(p)}")
    if not (icon_dir / "icon.svg").exists():
        errs.append("缺少矢量图标 assets/icons/icon.svg")
    for rel in ("sw.js", "sw-manifest.js"):
        if not (ROOT / rel).exists():
            errs.append(f"缺少 {rel}")
    # 根共享资产需进入 SW 预缓存清单（SHELL）
    manifest_js = (ROOT / "sw-manifest.js").read_text(encoding="utf-8", errors="ignore")
    for rel in ("./assets/ib-bridge.js", "./assets/ib-experience.css"):
        if rel not in manifest_js:
            errs.append(f"sw-manifest.js 未将 {rel} 纳入 SHELL 清单（运行 python tools/build_sw_manifest.py）")
    root_html = (ROOT / "index.html").read_text(encoding="utf-8", errors="ignore")
    for needle in ('rel="manifest"', 'assets/icons/icon.svg', 'apple-touch-icon.png', 'assets/ib-qr.js', 'assets/ib-note-index.js'):
        if needle not in root_html:
            errs.append(f"index.html 缺少 PWA/增强引用: {needle}")
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "build_sw_manifest.py"), "--check"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if r.returncode != 0:
        errs.append("sw-manifest.js 与当前站点资源不一致：" + (r.stdout.strip() or r.stderr.strip()))
    return errs


def main() -> int:
    groups = [
        ("本地链接与资源", check_links()),
        ("JavaScript 语法", check_js()),
        ("首页 BOOKS 数据与检索索引", check_bookshelf()),
        (f"共享体验资源（全部 {EXPECTED_BOOKS} 本）", check_refit_assets()),
        ("PWA 资产与离线清单", check_pwa()),
    ]
    total = 0
    for name, errs in groups:
        print(f"== {name}: {'OK' if not errs else str(len(errs)) + ' 个问题'}")
        for e in errs[:100]:
            print("  -", e)
        total += len(errs)
    print(f"\nTOTAL ISSUES: {total}")
    return 1 if total else 0


if __name__ == "__main__":
    raise SystemExit(main())
