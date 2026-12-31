#!/usr/bin/env python3
"""Build the eight-chapter "通识精读" tutorials from JSON sources.

Each source lives in tools/commons_content/<slug>.json and describes one
book: metadata plus eight in-depth chapters, each with a deep-dive note, a
boundary note and one understanding check.
The generated book is a single static HTML page with inline CSS/JS and the
usual shared shelf assets supplied afterwards by tools/sync_experience.py.

Usage:
    python tools/build_commons_books.py
    python tools/build_commons_books.py --check
    python tools/build_commons_books.py --validate-only [--only SLUG]
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
from learning_schema import validate_commons_upgrade

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "tools" / "commons_content"
LABS_DIR = ROOT / "tools" / "commons_labs"
BOOKS_DIR = ROOT / "books"
INDEX_FILE = ROOT / "index.html"
README_FILE = ROOT / "README.md"
EXPECTED_BOOKS = 35
EXPECTED_CHAPTERS = 8
EXPECTED_MINUTES = 35
QUIZ_BANNED_CUE_TERMS = (
    # 绝对化断言
    "只要", "必然", "一定", "永远", "完全", "所有", "从不", "不可能", "绝对", "任何", "总是", "绝不",
    # 只在“正确项”里常见的谨慎模糊语
    "可能", "也许", "或许", "大概", "未必", "不一定", "往往", "通常", "有时", "并非",
    # 只在“干扰项”里常见的因果连接、解释口吻与轻率让步
    "所以", "因此", "因为", "就能", "即可", "足以", "说明", "只是", "已经", "没有",
    "不会", "可以", "不必", "无须", "直接", "主要", "属于", "无关", "决定", "显然",
    "当然", "肯定", "必须", "只能", "便可", "便会", "便能", "便是", "便不", "无需",
    "既然", "仅是", "似乎", "就会", "都会", "都能", "其实", "表明", "代表", "可见",
    "自动", "不用", "显示", "才能", "并无", "足够", "意味", "随之", "毫无",
)
ALLOWED_CATEGORIES = {
    "概率与复杂系统",
    "习惯、成长与健康",
    "心理学与沟通",
    "商业与投资",
    "社会与制度",
    "经济与公共事务",
    "历史与生命科学",
    "哲学与思辨",
    "文学与艺术",
}

# 不同学科使用不同的“透镜”措辞：保留八站精读结构，但让深挖、例子与提问的入口各有侧重。
CATEGORY_LENS = {
    "概率与复杂系统": {"deep": "再推一层", "example": "数字现场", "boundary": "证据边界", "quiz": "数据核验"},
    "习惯、成长与健康": {"deep": "机制拆解", "example": "身体观察", "boundary": "适用边界", "quiz": "证据判断"},
    "心理学与沟通": {"deep": "再推一层", "example": "情境实验", "boundary": "反例与边界", "quiz": "先猜后看"},
    "商业与投资": {"deep": "推演一步", "example": "算一笔账", "boundary": "风险边界", "quiz": "取舍推演"},
    "社会与制度": {"deep": "结构透视", "example": "制度现场", "boundary": "争议边界", "quiz": "案例辨析"},
    "经济与公共事务": {"deep": "进一步推演", "example": "取舍现场", "boundary": "条件与代价", "quiz": "政策推演"},
    "历史与生命科学": {"deep": "证据链", "example": "材料现场", "boundary": "解释边界", "quiz": "证据推理"},
    "哲学与思辨": {"deep": "追问一层", "example": "思想实验", "boundary": "反对意见", "quiz": "立场辨析"},
    "文学与艺术": {"deep": "细读一步", "example": "作品细读", "boundary": "别读过头", "quiz": "观察推断"},
}


CSS = r"""
:root {
  color-scheme: light;
  --paper: #f5f1e8;
  --surface: #fffdf8;
  --ink: #22272e;
  --muted: #555f6b;
  --line: #e4dccd;
  --accent-base: #8a5a2b;
  --accent: color-mix(in srgb, var(--accent-base) 89%, var(--ink));
  --accent-soft: color-mix(in srgb, var(--accent-base) 10%, var(--surface));
  --ok: #256b4a;
  --ok-soft: #e7f3ec;
  --bad: #a33a35;
  --bad-soft: #fbeceb;
  --shadow: 0 12px 36px rgba(40, 32, 22, 0.07);
  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif;
  --sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}
[data-ib-theme="dark"] {
  color-scheme: dark;
  --paper: #14181d;
  --surface: #1c2128;
  --ink: #e8eaed;
  --muted: #9ca7b3;
  --line: #303844;
  --accent: color-mix(in srgb, var(--accent-base) 46%, white);
  --accent-soft: color-mix(in srgb, var(--accent-base) 20%, var(--surface));
  --ok: #6acb99;
  --ok-soft: #173126;
  --bad: #f08a83;
  --bad-soft: #351f21;
  --shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background:
    radial-gradient(circle at 8% -5%, var(--accent-soft), transparent 36rem),
    var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 1rem;
  line-height: 1.8;
  -webkit-font-smoothing: antialiased;
}
button, input, textarea { font: inherit; }
a { color: var(--accent); }
[hidden] { display: none !important; }
.skip-link {
  position: fixed;
  left: 12px;
  top: -60px;
  z-index: 100;
  padding: 8px 14px;
  border-radius: 8px;
  background: var(--accent);
  color: var(--paper);
}
.skip-link:focus { top: 12px; }
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  background: color-mix(in srgb, var(--paper) 88%, transparent);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  max-width: 1120px;
  margin: 0 auto;
  padding: 11px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--ink);
  font-weight: 700;
  text-decoration: none;
  letter-spacing: 0.01em;
}
.brand-mark {
  width: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--accent);
  color: var(--paper);
  font-family: var(--serif);
  font-size: 16px;
  font-weight: 700;
}
.crumb {
  color: var(--muted);
  font-size: 13px;
  padding-left: 14px;
  border-left: 1px solid var(--line);
}
.top-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.progress-chip {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}
.ghost-btn {
  appearance: none;
  min-height: 36px;
  padding: 5px 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
  font-size: 13px;
}
.ghost-btn:hover { border-color: var(--accent); }
.ghost-btn:focus-visible,
.primary-btn:focus-visible,
.text-btn:focus-visible,
.toc a:focus-visible,
.choice:focus-within,
textarea:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.hero {
  max-width: 1120px;
  margin: 38px auto 30px;
  padding: 0 20px;
  display: grid;
  grid-template-columns: 136px minmax(0, 1fr);
  grid-template-areas:
    "cover main"
    "cover brief";
  column-gap: 32px;
  row-gap: 0;
  align-items: center;
}
.hero-main {
  grid-area: main;
  min-width: 0;
}
.cover {
  grid-area: cover;
  align-self: center;
  position: relative;
  width: 136px;
  height: 178px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px 14px 14px 10px;
  background:
    linear-gradient(135deg, rgba(255,255,255,0.16), transparent 45%),
    linear-gradient(150deg, var(--accent), color-mix(in srgb, var(--accent) 70%, #1c1612));
  color: var(--paper);
  box-shadow: 0 18px 34px color-mix(in srgb, var(--accent) 22%, transparent);
  font-family: var(--serif);
  font-size: 68px;
  font-weight: 700;
  line-height: 1;
}
.cover::before {
  content: "";
  position: absolute;
  left: 9px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(255,255,255,0.28);
}
.cover::after {
  content: "通识精读";
  position: absolute;
  right: 10px;
  bottom: 9px;
  font-family: var(--sans);
  font-size: 10px;
  letter-spacing: 0.12em;
  opacity: 0.78;
}
.eyebrow {
  margin: 0 0 6px;
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.13em;
  text-transform: uppercase;
}
.hero h1 {
  margin: 0;
  font-family: var(--serif);
  font-size: clamp(2rem, 4.4vw, 3.15rem);
  line-height: 1.25;
  letter-spacing: 0.01em;
  text-wrap: balance;
}
.byline {
  margin: 10px 0 0;
  color: var(--muted);
  font-size: 14px;
}
.subtitle {
  margin: 8px 0 0;
  font-size: 1.06rem;
  font-weight: 650;
}
.desc {
  margin: 8px 0 0;
  max-width: 760px;
  color: var(--muted);
  font-size: 15px;
  line-height: 1.75;
}
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 0;
  margin: 8px 0 0;
  color: var(--accent);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
}
.hero-meta span { white-space: nowrap; }
.hero-meta span + span::before {
  content: "·";
  margin: 0 6px;
  color: var(--muted);
  font-weight: 400;
}
.layout {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 20px 64px;
  display: grid;
  grid-template-columns: 246px minmax(0, 1fr);
  gap: 34px;
  align-items: start;
}
.toc {
  position: sticky;
  top: 84px;
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface);
  box-shadow: var(--shadow);
}
.toc-box > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
  margin: 0 0 10px;
  list-style: none;
  cursor: pointer;
  color: var(--muted);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.toc-box > summary::-webkit-details-marker { display: none; }
.toc-box > summary::after {
  content: "展开";
  color: var(--accent);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0;
}
.toc-box[open] > summary::after { content: "收起"; }
.toc h2 {
  margin: 0 0 10px;
  font-size: 12px;
  color: var(--muted);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
.toc ol {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 3px;
}
.toc a {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 8px;
  border-radius: 10px;
  color: var(--ink);
  font-size: 13.5px;
  line-height: 1.45;
  text-decoration: none;
}
.toc a:hover { background: color-mix(in srgb, var(--accent-soft) 65%, transparent); }
.toc a.active { background: var(--accent-soft); color: var(--accent); }
.toc .num {
  color: var(--muted);
  font-family: var(--serif);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.toc .toc-title { flex: 1; min-width: 0; }
.toc .tick {
  flex: none;
  width: 1.2em;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
}
.toc a.done .tick { color: var(--ok); font-weight: 800; }
.toc a.is-review .tick { color: var(--accent); font-weight: 800; }
.toc-note {
  margin: 12px 0 0;
  padding-top: 11px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 0.8125rem;
  line-height: 1.65;
}
.reading {
  min-width: 0;
  --reading-size: clamp(1rem, 0.94rem + 0.2vw, 1.0625rem);
}
/* 通识本机保存失败提示：位于 .reading 顶部、全部 .chapter 之外，翻页后依然可见；不遮挡正文/目录。 */
.ib-commons-save-alert {
  position: sticky;
  top: calc(var(--ib-topbar-height, 64px) + 10px);
  z-index: 15;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 12px;
  margin: 0 0 14px;
  padding: 10px 14px;
  border: 1px solid color-mix(in srgb, var(--bad) 42%, var(--line));
  border-radius: 12px;
  background: var(--bad-soft);
  color: var(--ink);
  font-size: 0.9375rem;
  line-height: 1.65;
  box-shadow: var(--shadow);
}
.ib-commons-save-alert[hidden] { display: none !important; }
.ib-commons-save-alert-text { margin: 0; }
.ib-commons-save-alert-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
}
.chapter :is(.layer, .takeaway, .opening-reveal, .apply-body) {
  font-size: var(--reading-size);
  overflow-wrap: anywhere;
}
.chapter :is(.layer, .apply-task, .quickcheck) {
  scroll-margin-top: calc(var(--ib-topbar-height, 64px) + 12px);
}
.chapter :is(.lead, .takeaway p, h2, h3) { text-wrap: pretty; }
.chapter {
  margin: 0 0 24px;
  padding: clamp(22px, 4vw, 42px);
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
  box-shadow: var(--shadow);
  scroll-margin-top: 88px;
}
.chapter.is-done { border-color: color-mix(in srgb, var(--ok) 28%, var(--line)); }
.chapter.needs-review { border-color: color-mix(in srgb, var(--accent) 32%, var(--line)); }
.stations-ready .chapter:not(.is-current),
.stations-ready .closing:not(.is-current) { display: none; }
.chapter-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 18px;
}
.chapter-num {
  flex: none;
  min-width: 48px;
  color: color-mix(in srgb, var(--accent) 76%, var(--muted));
  font-family: var(--serif);
  font-size: 40px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.chapter-kicker {
  margin: 0;
  color: var(--accent);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}
.chapter h2 {
  margin: 3px 0 0;
  font-family: var(--serif);
  font-size: clamp(1.45rem, 2.8vw, 2rem);
  line-height: 1.35;
}
.chapter-source {
  margin: 6px 0 0;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--muted);
}
.chapter-source b {
  color: var(--accent);
  font-weight: 700;
}
.hero-stages {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 0;
}
.hero .mastery-note {
  margin: 8px 0 0;
  font-size: 0.875rem;
  line-height: 1.7;
  color: var(--muted);
}
.hero .mastery-note b { color: var(--ink); }
.hero-start { margin-top: 11px; text-decoration: none; display: inline-flex; align-items: center; }
.hero-brief {
  grid-area: brief;
  min-width: 0;
  margin: 9px 0 0;
  padding: 8px 11px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: color-mix(in srgb, var(--surface) 72%, transparent);
}
.hero-brief > summary {
  min-height: 30px;
  cursor: pointer;
  color: var(--accent);
  font-size: 0.875rem;
  font-weight: 700;
}
.hero-brief .mastery-note { margin: 6px 0 0; }
.evidence-block {
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px dashed var(--line);
}
.evidence-title {
  margin: 0 0 5px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 750;
}
.evidence-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 5px;
}
.evidence-list li {
  display: grid;
  grid-template-columns: 5.2em minmax(0, 1fr);
  gap: 8px;
  font-size: 0.875rem;
  line-height: 1.7;
  color: var(--muted);
}
.evidence-list b { color: var(--ink); font-weight: 700; }
.evidence-list span { min-width: 0; }
.stage-chip {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 5px 11px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: color-mix(in srgb, var(--surface) 76%, transparent);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}
.stage-chip b {
  color: var(--ink);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
.stage-chip.is-on {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
  background: var(--accent-soft);
  color: var(--accent);
}
.stage-chip.is-on b { color: var(--accent); }
.opening {
  margin: 0 0 20px;
  padding: clamp(18px, 2.8vw, 26px);
  border: 1px solid color-mix(in srgb, var(--accent) 34%, var(--line));
  border-radius: 16px;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--accent-soft) 92%, transparent), transparent 72%),
    var(--surface);
}
.opening-kicker {
  margin: 0 0 6px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.11em;
}
.opening-question {
  margin: 0;
  font-family: var(--serif);
  font-size: clamp(1.16rem, 2.3vw, 1.42rem);
  line-height: 1.65;
  text-wrap: pretty;
}
.opening-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin: 15px 0 0;
}
.opening-choice {
  appearance: none;
  min-height: 42px;
  padding: 7px 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--line));
  border-radius: 999px;
  background: var(--surface);
  color: var(--ink);
  font-size: 0.9375rem;
  font-weight: 650;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}
.opening-choice:hover { border-color: var(--accent); }
.opening-choice.is-picked {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--paper);
}
.opening-peek {
  margin: 6px 0 0;
  font-size: 0.875rem;
}
.opening-reveal {
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px dashed color-mix(in srgb, var(--accent) 34%, var(--line));
}
.opening-reveal > p {
  margin: 0 0 10px;
  line-height: 1.85;
}
.opening-plain {
  padding: 10px 12px;
  border-left: 3px solid var(--accent);
  border-radius: 0 9px 9px 0;
  background: color-mix(in srgb, var(--surface) 78%, transparent);
  font-weight: 650;
}
.opening-plain span,
.layer-label span {
  display: inline-block;
  margin-right: 7px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.06em;
}
.opening-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.layer { margin: 18px 0 0; }
.layer-first {
  padding: 0;
}
.layer-first .lead {
  margin-bottom: 0;
}
.layer-label {
  margin: 0 0 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.05em;
}
details.layer,
details.apply-task {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--paper) 42%, var(--surface));
}
details.layer > summary,
details.apply-task > summary {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 8px;
  min-height: 48px;
  padding: 13px 16px;
  cursor: pointer;
  font-weight: 700;
  line-height: 1.5;
}
details.layer > summary::after,
details.apply-task > summary::after {
  content: "";
  order: 1;
  margin-left: auto;
  align-self: center;
  width: 0.45em;
  height: 0.45em;
  border: solid var(--muted);
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}
details.layer[open] > summary::after,
details.apply-task[open] > summary::after { transform: rotate(225deg); }
.layer-badge,
.apply-badge {
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.08em;
}
.layer-hint {
  order: 2;
  flex: 1 1 100%;
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 400;
}
details.layer[open] > summary,
details.apply-task[open] > summary {
  border-bottom: 1px dashed var(--line);
}
.layer-second { margin-top: 18px; }
.layer-second .body-text {
  margin: 0;
  padding: 0 18px;
  line-height: 1.9;
}
.layer-second .body-text:first-of-type { padding-top: 16px; }
.layer-second .body-text:last-child { padding-bottom: 18px; }
.layer-second .body-text + .body-text,
.deep-dive p + p {
  margin-top: 0.85em;
}
.layer-third-body {
  padding: 4px 16px 18px;
}
.layer-third-body > .deep-dive:first-child { margin-top: 14px; }
.compare {
  margin: 16px 0 0;
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--accent) 30%, var(--line));
  border-radius: 12px;
  background: var(--surface);
}
.compare-kicker {
  margin: 0 0 10px;
  color: var(--accent);
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.02em;
}
.compare-cases {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.compare-case {
  padding: 11px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--paper);
}
.compare-label {
  display: block;
  margin-bottom: 4px;
  color: var(--accent);
  font-size: 0.875rem;
  font-weight: 800;
}
.compare-case p { margin: 0; font-size: 1rem; line-height: 1.75; }
.compare-reveal { margin-top: 8px; font-size: 0.875rem; }
.compare-answer {
  margin: 10px 0 0;
  padding: 10px 12px;
  border-left: 3px solid var(--ok);
  border-radius: 0 9px 9px 0;
  background: var(--ok-soft);
  font-size: 1rem;
  line-height: 1.8;
}
.compare-answer b { color: var(--ok); }
details.apply-task {
  margin-top: 18px;
  border-color: color-mix(in srgb, var(--ok) 32%, var(--line));
}
.apply-badge { color: var(--ok); }
.apply-body { padding: 2px 16px 16px; }
.apply-prompt {
  margin: 0 0 10px;
  font-weight: 650;
  line-height: 1.8;
}
.apply-input {
  display: block;
  width: 100%;
  min-height: 108px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  color: var(--ink);
  line-height: 1.8;
  resize: vertical;
}
/* 应用练习：提交前即显示的规则提示（至少 20 字 + 至少勾一项自检），附带实时字数。 */
.apply-rule-hint {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.7;
}
.apply-rule-hint.is-ready { color: var(--ok); }
.apply-rule-count {
  margin-left: auto;
  color: var(--bad);
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.apply-rule-count.is-ready { color: var(--ok); }
/* 应用练习保存失败后的恢复按钮组：显隐由 hidden 属性控制，避免内联 display 覆盖 [hidden]。 */
.apply-recovery {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.apply-recovery[hidden] { display: none !important; }
.apply-criteria {
  min-width: 0;
  margin: 12px 0 0;
  padding: 0;
  border: 0;
}
.apply-criteria legend {
  margin-bottom: 6px;
  padding: 0;
  color: var(--muted);
  font-size: 0.875rem;
}
.criteria-check {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-height: 36px;
  padding: 4px 0;
  font-size: 0.9375rem;
  line-height: 1.65;
  cursor: pointer;
}
.criteria-check input {
  flex: none;
  width: 16px;
  height: 16px;
  margin: 3px 0 0;
  accent-color: var(--ok);
}
.apply-status {
  min-height: 1.6em;
  margin: 8px 0 0;
  color: var(--ok);
  font-size: 0.875rem;
  line-height: 1.7;
}
.apply-reference {
  margin: 10px 0 0;
  padding: 11px 12px;
  border-left: 3px solid var(--accent);
  border-radius: 0 10px 10px 0;
  background: var(--accent-soft);
  font-size: 1rem;
  line-height: 1.8;
}
.apply-reference b { color: var(--accent); }
.quickcheck-kicker {
  margin: 22px 0 -8px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}
.quickcheck { margin-top: 18px; }
.station-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px dashed var(--line);
}
.station-nav .primary-btn {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1.4;
}
.station-nav .station-prev { margin-right: auto; }
.station-nav .station-next,
.station-nav .station-finish { margin-left: auto; }
.station-nav .ghost-btn { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
.closing .station-nav { margin-top: 20px; }
.lead {
  margin: 0 0 14px;
  font-size: 1.0625rem;
  font-weight: 500;
  line-height: 1.85;
}
.body-text {
  margin: 0 0 18px;
  line-height: 1.95;
}
.deep-dive {
  margin: 16px 0 18px;
  padding: 15px 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--line));
  border-radius: 12px;
  background: color-mix(in srgb, var(--accent-soft) 46%, var(--surface));
}
.deep-dive-tag,
.boundary-tag {
  display: block;
  margin-bottom: 4px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.08em;
}
.deep-dive p,
.boundary p {
  margin: 0;
  line-height: 1.9;
}
.example {
  margin: 18px 0;
  padding: 14px 18px;
  border-left: 3px solid var(--accent);
  border-radius: 0 10px 10px 0;
  background: color-mix(in srgb, var(--accent-soft) 72%, transparent);
}
.example-tag {
  display: block;
  margin-bottom: 4px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.08em;
}
.example p { margin: 0; line-height: 1.85; }
.boundary {
  margin: 16px 0 0;
  padding: 12px 16px;
  border-left: 3px dashed color-mix(in srgb, var(--accent) 58%, var(--line));
  border-radius: 0 10px 10px 0;
  background: color-mix(in srgb, var(--paper) 76%, var(--surface));
}
.boundary-tag { color: var(--muted); }
.takeaway {
  display: flex;
  gap: 12px;
  margin: 18px 0 0;
  padding-top: 15px;
  border-top: 1px dashed var(--line);
}
.takeaway span {
  flex: none;
  padding-top: 2px;
  color: var(--accent);
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.06em;
}
.takeaway p { margin: 0; font-weight: 650; line-height: 1.75; }
.quickcheck {
  margin: 24px 0 0;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: color-mix(in srgb, var(--paper) 64%, var(--surface));
}
.quickcheck.correct { border-color: color-mix(in srgb, var(--ok) 38%, var(--line)); }
.quickcheck.wrong { border-color: color-mix(in srgb, var(--bad) 34%, var(--line)); }
.quickcheck fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.quickcheck legend {
  width: 100%;
  margin: 0 0 10px;
  padding: 0;
  font-weight: 650;
  line-height: 1.75;
}
.quickcheck legend span {
  display: inline-block;
  margin-right: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--paper);
  font-size: 12px;
  font-weight: 800;
  vertical-align: 2px;
}
.choice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--surface);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.choice:hover { border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); }
.choice input {
  flex: none;
  width: 16px;
  height: 16px;
  margin: 5px 0 0;
  accent-color: var(--accent);
}
.choice span { line-height: 1.65; }
.choice b {
  display: inline-block;
  width: 1.3em;
  color: var(--muted);
  font-weight: 800;
}
.choice.is-picked {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.choice.is-right {
  border-color: var(--ok);
  background: var(--ok-soft);
}
.choice.is-right b { color: var(--ok); }
.choice.is-wrong {
  border-color: var(--bad);
  background: var(--bad-soft);
}
.choice.is-wrong b { color: var(--bad); }
.check-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.primary-btn {
  appearance: none;
  min-height: 38px;
  padding: 7px 18px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: var(--accent);
  color: var(--paper);
  font-weight: 700;
  cursor: pointer;
}
.primary-btn:hover { filter: brightness(1.04); }
.text-btn {
  appearance: none;
  min-height: 36px;
  padding: 5px 4px;
  border: 0;
  background: transparent;
  color: var(--accent);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.feedback {
  min-height: 1.6em;
  margin: 11px 0 0;
  font-size: 1rem;
  line-height: 1.75;
}
.feedback.ok { color: var(--ok); }
.feedback.retry { color: var(--bad); }
.feedback.hint { color: var(--muted); }
.explanation {
  margin: 10px 0 0;
  padding: 12px 14px;
  border-left: 3px solid var(--accent);
  border-radius: 0 10px 10px 0;
  background: color-mix(in srgb, var(--accent-soft) 70%, transparent);
  font-size: 1rem;
  line-height: 1.8;
}
.mastery-note {
  margin: -4px 0 12px;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.7;
}
.commons-lab {
  margin: 0 0 24px;
  padding: clamp(22px, 4vw, 38px);
  border: 1px solid color-mix(in srgb, var(--accent) 32%, var(--line));
  border-radius: 18px;
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--accent-soft) 68%, transparent), transparent 55%),
    var(--surface);
  box-shadow: var(--shadow);
  scroll-margin-top: 88px;
}
.lab-eyebrow {
  margin: 0 0 4px;
  color: var(--accent);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.1em;
}
.commons-lab h2 {
  margin: 0 0 8px;
  font-family: var(--serif);
  font-size: clamp(1.35rem, 2.7vw, 1.85rem);
  line-height: 1.4;
}
.lab-intro {
  margin: 0 0 18px;
  color: var(--muted);
  font-size: 0.9375rem;
  line-height: 1.8;
}
.commons-lab button,
.commons-lab input,
.commons-lab select { font: inherit; }
.commons-lab button:focus-visible,
.commons-lab input:focus-visible,
.commons-lab select:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.lab-note {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.7;
}
.toc a.lab-toc-link .num { color: var(--accent); }
.closing {
  margin-top: 8px;
  padding: clamp(22px, 4vw, 36px);
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
  box-shadow: var(--shadow);
  scroll-margin-top: 88px;
}
.closing h2 {
  margin: 4px 0 10px;
  font-family: var(--serif);
  font-size: clamp(1.4rem, 2.6vw, 1.9rem);
}
.note-prompt { margin: 0 0 14px; color: var(--muted); line-height: 1.8; }
.closing textarea {
  display: block;
  width: 100%;
  min-height: 168px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--paper);
  color: var(--ink);
  line-height: 1.8;
  resize: vertical;
}
.note-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
  color: var(--muted);
  font-size: 12px;
}
.note-meta .good-text { color: var(--ok); }
.site-footer {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 20px 38px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.7;
}
.site-footer a { color: inherit; }
@media (max-width: 900px) {
  .layout { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .toc { position: static; margin-top: 4px; }
  .toc ol { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
  .toc-note { margin-top: 10px; }
}
@media (max-width: 680px) {
  .topbar-inner { padding: 10px 14px; gap: 8px; }
  .crumb { display: none; }
  .brand { font-size: 14px; }
  .progress-chip { padding-inline: 8px; }
  .hero {
    margin-top: 16px;
    padding: 0 16px;
    grid-template-columns: 78px minmax(0, 1fr);
    grid-template-areas:
      "cover main"
      "brief brief";
    column-gap: 14px;
    row-gap: 10px;
    align-items: start;
  }
  .cover { grid-area: cover; align-self: start; width: 78px; height: 106px; font-size: 40px; border-radius: 7px 10px 10px 7px; }
  .cover::before { left: 6px; }
  .cover::after { font-size: 8px; right: 6px; bottom: 6px; letter-spacing: 0.04em; }
  .hero h1 { font-size: clamp(1.35rem, 6.4vw, 1.9rem); }
  .subtitle { font-size: 0.98rem; }
  .desc { grid-column: 1 / -1; font-size: 14px; }
  .hero .desc { display: none; }
  .hero .byline { margin-top: 5px; font-size: 12.5px; }
  .hero .subtitle { margin-top: 4px; }
  .hero .hero-meta { gap: 2px 10px; margin-top: 4px; font-size: 12px; }
  .hero-meta span + span::before { display: none; }
  .layout { padding: 0 14px 48px; gap: 12px; }
  .toc { padding: 10px 13px; }
  .toc-box:not([open]) { padding-bottom: 10px; }
  .toc-box > summary { margin-bottom: 0; min-height: 36px; }
  .toc-box[open] > summary { margin-bottom: 8px; }
  .toc ol { grid-template-columns: minmax(0, 1fr); }
  .toc a { min-height: 44px; }
  .chapter { padding: 20px clamp(10px, 3.6vw, 18px); border-radius: 16px; }
  .ib-commons-save-alert { padding: 9px 12px; font-size: 0.875rem; }
  .chapter-head { gap: 10px; }
  .chapter-num { min-width: 38px; font-size: 32px; }
  .hero { margin-bottom: 14px; }
  .hero-start { margin-top: 8px; min-height: 42px; padding: 6px 15px; font-size: 13px; }
  .hero-brief { margin-top: 0; padding: 4px 12px 12px; }
  .hero-brief > summary { min-height: 40px; padding: 6px 0; line-height: 1.6; }
  .hero-brief[open] > summary { margin-bottom: 2px; }
  .hero-brief .mastery-note { margin: 8px 0 0; line-height: 1.75; }
  .evidence-block { margin-top: 10px; padding-top: 10px; }
  .evidence-title { margin-bottom: 8px; }
  .evidence-list { gap: 9px; }
  .evidence-list li {
    grid-template-columns: minmax(0, 1fr);
    gap: 1px;
  }
  .evidence-list b { display: block; }
  .hero-stages {
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 9px;
  }
  .stage-chip { flex: none; padding: 3px 8px; font-size: 11px; }
  .opening { padding: 17px 15px; border-radius: 14px; }
  .opening-choices { flex-direction: column; align-items: stretch; }
  .opening-choice { width: 100%; min-height: 46px; text-align: center; }
  .opening-plain { padding: 10px; }
  details.layer > summary,
  details.apply-task > summary { padding: 13px 13px; min-height: 50px; }
  .layer-second .body-text { padding-inline: 13px; }
  .layer-third-body { padding: 2px 13px 14px; }
  .layer-third-body :is(.deep-dive, .compare, .boundary) {
    padding: 0;
    border: 0;
    background: none;
  }
  .layer-third-body :is(.compare, .boundary) {
    border-top: 1px solid var(--line);
    padding-top: 14px;
    border-radius: 0;
  }
  .example { padding: 12px 13px; margin-block: 10px 14px; }
  .takeaway { display: block; }
  .takeaway span { display: block; margin-bottom: 4px; }
  .compare-cases { grid-template-columns: minmax(0, 1fr); }
  .apply-body { padding: 2px 13px 14px; }
  .quickcheck-kicker { margin-top: 18px; }
  .quickcheck { padding: 16px; }
  .choice { min-height: 44px; }
  .primary-btn, .text-btn, .ghost-btn { min-height: 44px; }
  .station-nav { flex-wrap: wrap; }
  .station-nav .primary-btn { flex: 1 1 190px; }
  .station-nav .ghost-btn { flex: 0 1 auto; }
  .closing { padding: 22px 18px; border-radius: 16px; }
  .site-footer { padding: 0 16px 30px; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { transition: none !important; }
}
"""


JS = (ROOT / "tools" / "commons_runtime.js").read_text(encoding="utf-8")


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def render_paragraphs(value: str, indent: str = "            ", cls: str = "body-text") -> str:
    """把长正文按空行拆成多个 <p class="body-text">；单段输出与旧的单个 <p> 逐字节一致。"""
    parts = [part for part in split_paragraph_segments(value) if WHITESPACE_RE.sub("", part)]
    if not parts:
        parts = [value]
    if cls:
        return "\n".join(f'{indent}<p class="{cls}">{esc(part)}</p>' for part in parts)
    return "\n".join(f"{indent}<p>{esc(part)}</p>" for part in parts)


def text_len(value: str) -> int:
    return len(re.sub(r"\s+", "", value))


# 通识精读的长正文（body / deepDive）允许用空行分段：\n\n（含 \r\n\r\n）。
PARAGRAPH_FIELDS = ("body", "deepDive")
# 原有“去空白”定义：\s 含 \n、\r、空格、全角空格等；用它判空行/空段，分段与计长口径一致。
WHITESPACE_RE = re.compile(r"\s+")
# 非法控制符：C0 里除 \t、\n、\r 之外的字符（\x0b、\x0c 也按控制符拦截），以及 DEL、C1。
CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]")
PARAGRAPH_CONNECTIVE = "，。；：、！？,.;:!?）)」』”’》"


def _has_blank_line(value: str) -> bool:
    return any(WHITESPACE_RE.sub("", line) == "" for line in value.splitlines())


def split_paragraphs(value: str) -> list[str]:
    """把长正文按空行（连续两个及以上换行）拆成段落；单段时返回 [原值]，保证旧单段输出逐字节不变。"""
    if not _has_blank_line(value):
        return [value]
    parts: list[str] = []
    current: list[str] = []
    for line in value.splitlines(keepends=True):
        if WHITESPACE_RE.sub("", line) == "":
            if current:
                parts.append("".join(current))
                current = []
            continue
        current.append(line)
    if current:
        parts.append("".join(current))
    return parts or [value]


def _trim_block_edges(parts: list[str]) -> list[str]:
    """去掉段落与空行交界处的换行（段内软换行保留），仅用于确实分段的情况。"""
    out = [part.rstrip("\r\n") for part in parts]
    if out:
        out[0] = out[0].lstrip("\r\n")
        out[-1] = out[-1].rstrip("\r\n")
    return out


def split_paragraph_segments(value: str) -> list[str]:
    """渲染用：按空行分段后，去掉段落与空行交界处的换行符（进入 <p> 的文本更干净）。"""
    if len(split_paragraphs(value)) <= 1:
        return [value]
    return _trim_block_edges(split_paragraphs(value))


def paragraph_issues(value: str) -> list[str]:
    """分段与字符合法性：返回问题描述（空列表表示可用）。"""
    issues: list[str] = []
    if not isinstance(value, str) or not value:
        return ["内容为空"]
    lines = value.splitlines(keepends=True)
    blanks = [i for i, line in enumerate(lines) if WHITESPACE_RE.sub("", line) == ""]
    if blanks:
        first_nonblank = next(i for i, line in enumerate(lines) if WHITESPACE_RE.sub("", line) != "")
        last_nonblank = max(i for i, line in enumerate(lines) if WHITESPACE_RE.sub("", line) != "")
        if blanks[0] < first_nonblank or blanks[-1] > last_nonblank:
            issues.append("首尾存在多余空行（空行只能放在段落之间）")
        runs: list[int] = []
        run = 0
        for i in range(first_nonblank, last_nonblank + 1):
            if i in blanks:
                run += 1
            elif run:
                runs.append(run)
                run = 0
        if run:
            runs.append(run)
        if any(r > 1 for r in runs):
            issues.append("存在连续空行（段与段之间只能有一个空行）")
        if re.search(r"[ \t\u3000]+[\r\n]+[ \t\u3000]*[\r\n]+", value):
            issues.append("空行行内含多余空白（分隔行应为纯换行）")
    if not issues and CONTROL_CHAR_RE.search(value):
        issues.append("含异常控制符")
    return issues


def split_paragraph_spans(value: str) -> list[tuple[str, bool]]:
    """返回 [(段落文本, 该段与下一段之间是否隔着空行)]。"""
    lines = value.splitlines(keepends=True)
    spans: list[tuple[str, bool]] = []
    current: list[str] = []
    pending_break = False
    for line in lines:
        if WHITESPACE_RE.sub("", line) == "":
            if current:
                spans.append(("".join(current), False))
                current = []
            pending_break = True
            continue
        if pending_break and spans:
            spans[-1] = (spans[-1][0], True)
            pending_break = False
        current.append(line)
    if current:
        spans.append(("".join(current), False))
    return spans


PARAGRAPH_END = "。！？!?…—：；.”’」』）)》"


def paragraph_warnings(value: str, field: str) -> list[str]:
    """仅提示不拦截：段落接缝处像是一句话被空行断开。"""
    spans = split_paragraph_spans(value)
    if len(spans) < 2:
        return []
    warnings: list[str] = []
    for i, (text, _linked) in enumerate(spans[:-1]):
        body = text.strip()
        if not body:
            continue
        if not body.endswith(tuple(PARAGRAPH_END)):
            warnings.append(
                f"{field} 第 {i + 1} 段末尾「{body[-12:]}」没有句末标点：请确认是有意分段（该段请以标点收尾），"
                "还是软换行后误留了空行"
            )
    return warnings


def validate_book(book: dict) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    def need_text(key: str, lo: int, hi: int) -> None:
        value = book.get(key)
        if not isinstance(value, str) or not value.strip():
            errors.append(f"缺少文本字段 {key}")
            return
        n = text_len(value)
        if n < lo or n > hi:
            errors.append(f"{key} 长度 {n} 不在 {lo}–{hi} 字之间")

    for key, lo, hi in (
        ("slug", 2, 48),
        ("name", 2, 30),
        ("dir", 3, 48),
        ("author", 2, 40),
        ("authorEn", 2, 60),
        ("subtitle", 6, 42),
        ("desc", 24, 100),
        ("alias", 20, 400),
        ("notePrompt", 12, 180),
    ):
        need_text(key, lo, hi)

    slug = str(book.get("slug", ""))
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        errors.append("slug 只能使用小写字母、数字和连字符")
    if book.get("dir") != f"{book.get('name', '')}-交互式教程":
        errors.append("dir 必须等于 name + '-交互式教程'")
    if book.get("progressKey") != f"commons-{slug}-progress":
        errors.append("progressKey 必须为 commons-<slug>-progress")
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", str(book.get("accent", ""))):
        errors.append("accent 必须是 6 位十六进制颜色，如 #8a5a2b")
    if not isinstance(book.get("glyph"), str) or len(book["glyph"].strip()) != 1:
        errors.append("glyph 必须是单个汉字或字符")
    if book.get("category") not in ALLOWED_CATEGORIES:
        errors.append(f"category 不在允许的分类中：{book.get('category')!r}")
    if not isinstance(book.get("order"), int):
        errors.append("order 必须是整数")

    chapters = book.get("chapters")
    if not isinstance(chapters, list) or len(chapters) != EXPECTED_CHAPTERS:
        errors.append(f"chapters 必须恰好包含 {EXPECTED_CHAPTERS} 章")
        return errors, warnings

    seen_titles: set[str] = set()
    for i, chapter in enumerate(chapters, 1):
        prefix = f"第 {i} 章"
        if not isinstance(chapter, dict):
            errors.append(f"{prefix} 必须是对象")
            continue
        if chapter.get("id") != f"ch{i}":
            errors.append(f"{prefix} id 必须是 ch{i}")
        for key, lo, hi in (
            ("title", 6, 34),
            ("lead", 20, 100),
            ("body", 220, 560),
            ("deepDive", 100, 320),
            ("example", 50, 280),
            ("boundary", 40, 180),
            ("takeaway", 12, 60),
        ):
            value = chapter.get(key)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"{prefix} 缺少 {key}")
                continue
            n = text_len(value)
            if n < lo or n > hi:
                errors.append(f"{prefix} {key} 长度 {n} 不在 {lo}–{hi} 字之间")
            if key in PARAGRAPH_FIELDS:
                for issue in paragraph_issues(value):
                    errors.append(f"{prefix} {key} {issue}")
                for note in paragraph_warnings(value, key):
                    warnings.append(f"{prefix} {note}")
        title = str(chapter.get("title", ""))
        if title in seen_titles:
            errors.append(f"{prefix} 标题重复：{title}")
        seen_titles.add(title)
        quiz = chapter.get("quiz")
        if not isinstance(quiz, dict):
            errors.append(f"{prefix} 缺少 quiz")
            continue
        question = quiz.get("question")
        explain = quiz.get("explain")
        options = quiz.get("options")
        if not isinstance(question, str) or not question.strip():
            errors.append(f"{prefix} 缺少 quiz.question")
        else:
            n = text_len(question)
            if n < 18 or n > 120:
                errors.append(f"{prefix} question 长度 {n} 不在 18–120 字之间")
        hint = quiz.get("hint")
        if not isinstance(hint, str) or not hint.strip():
            errors.append(f"{prefix} 缺少 quiz.hint（首次答错提示）")
        else:
            n = text_len(hint)
            if n < 8 or n > 100:
                errors.append(f"{prefix} hint 长度 {n} 不在 8–100 字之间")
        if not isinstance(explain, str) or not explain.strip():
            errors.append(f"{prefix} 缺少 quiz.explain")
        else:
            n = text_len(explain)
            if n < 30 or n > 260:
                errors.append(f"{prefix} explain 长度 {n} 不在 30–260 字之间")
        if not isinstance(options, list) or len(options) not in (3, 4):
            errors.append(f"{prefix} quiz.options 必须是 3 或 4 个选项")
        else:
            cleaned = [str(option).strip() for option in options]
            if any(not option for option in cleaned):
                errors.append(f"{prefix} 存在空选项")
            if len(set(cleaned)) != len(cleaned):
                errors.append(f"{prefix} 选项不能重复")
            for j, option in enumerate(cleaned):
                n = text_len(option)
                if n < 4 or n > 70:
                    errors.append(f"{prefix} 选项 {j + 1} 长度 {n} 不在 4–70 字之间")
        answer = quiz.get("answer")
        if not isinstance(answer, int) or isinstance(answer, bool) or not isinstance(options, list) or not (0 <= answer < len(options)):
            errors.append(f"{prefix} quiz.answer 必须是有效选项下标（从 0 开始）")
        feedback = quiz.get("optionFeedback")
        if not isinstance(options, list):
            pass
        elif not isinstance(feedback, list) or len(feedback) != len(options):
            errors.append(f"{prefix} quiz.optionFeedback 必须与 options 等长")
        else:
            for j, item in enumerate(feedback):
                if not isinstance(item, str) or not item.strip():
                    errors.append(f"{prefix} 选项 {j + 1} 缺少 optionFeedback")
                    continue
                n = text_len(item)
                if n < 10 or n > 100:
                    errors.append(f"{prefix} optionFeedback[{j + 1}] 长度 {n} 不在 10–100 字之间")
            if isinstance(answer, int) and not isinstance(answer, bool) and 0 <= answer < len(options):
                wrong_feedback = [feedback[j] for j in range(len(options)) if j != answer]
                if any(isinstance(item, str) and "这个选项不对" in item for item in wrong_feedback):
                    warnings.append(f"{prefix} 干扰项反馈过于笼统，建议写出对应误区")
        if isinstance(options, list) and isinstance(answer, int) and not isinstance(answer, bool) and 0 <= answer < len(options):
            lengths = [text_len(str(option).strip()) for option in options]
            if max(lengths) - min(lengths) > 24:
                warnings.append(f"{prefix} 选项长度差 {max(lengths) - min(lengths)} 字偏大，建议压缩到相近长度")
    errors.extend(validate_commons_upgrade(book))
    return errors, warnings


def load_books(only: str | None = None) -> tuple[list[dict], list[str], list[str]]:
    files = sorted(CONTENT_DIR.glob("*.json"))
    books: list[dict] = []
    errors: list[str] = []
    warnings: list[str] = []
    if only:
        files = [CONTENT_DIR / f"{only}.json"]
        if not files[0].exists():
            return [], [f"找不到内容文件：{only}.json"], []
    elif len(files) != EXPECTED_BOOKS:
        errors.append(f"内容文件数量为 {len(files)}，应为 {EXPECTED_BOOKS}")
    for path in files:
        try:
            book = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{path.name}: JSON 无法解析：{exc}")
            continue
        if not isinstance(book, dict):
            errors.append(f"{path.name}: 顶层必须是对象")
            continue
        if book.get("slug") != path.stem:
            errors.append(f"{path.name}: slug 必须与文件名一致（{path.stem}）")
        book_errors, book_warnings = validate_book(book)
        errors.extend(f"{path.name}: {msg}" for msg in book_errors)
        warnings.extend(f"{path.name}: {msg}" for msg in book_warnings)
        books.append(book)
    books.sort(key=lambda b: (b.get("order", 999), b.get("slug", "")))
    seen_dirs: set[str] = set()
    seen_orders: set[int] = set()
    for book in books:
        directory = str(book.get("dir", ""))
        order = book.get("order")
        if directory in seen_dirs:
            errors.append(f"目录重复：{directory}")
        seen_dirs.add(directory)
        if isinstance(order, int):
            if order in seen_orders:
                errors.append(f"order 重复：{order}")
            seen_orders.add(order)
    return books, errors, warnings


def quiz_version(book: dict) -> str:
    """仅由会改变正确答案的题面字段生成版本；文案微调不会误伤当前成绩。"""
    payload = [
        {
            "id": chapter.get("id"),
            "question": chapter.get("quiz", {}).get("question"),
            "options": chapter.get("quiz", {}).get("options"),
            "answer": chapter.get("quiz", {}).get("answer"),
        }
        for chapter in book.get("chapters", [])
    ]
    raw = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:12]


def load_lab(book: dict) -> dict | None:
    """读取某本书的专属动手实验片段；没有配置则返回 None。"""
    manifest_path = LABS_DIR / "manifest.json"
    if not manifest_path.exists():
        return None
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception:
        return None
    meta = manifest.get(book.get("slug")) if isinstance(manifest, dict) else None
    if not isinstance(meta, dict):
        return None
    slug = book["slug"]
    html_path = LABS_DIR / f"{slug}.html"
    if not html_path.exists():
        return None
    css_path = LABS_DIR / f"{slug}.css"
    js_path = LABS_DIR / f"{slug}.js"
    return {
        "id": str(meta.get("id") or f"lab-{slug}"),
        "toc": str(meta.get("toc") or "动手实验"),
        "html": html_path.read_text(encoding="utf-8"),
        "css": css_path.read_text(encoding="utf-8") if css_path.exists() else "",
        "js": js_path.read_text(encoding="utf-8") if js_path.exists() else "",
    }


def quiz_quality_audit(books: list[dict], full_run: bool = True) -> tuple[str, list[str]]:
    """整套题库的统计公平性审计，不用逐题「正确项不能最长」制造反向规律。

    每本 8 题的要求：
    - 正确答案位置 0/1/2/3 各 2 题；
    - 按去空白字数从长到短（并列按原选项顺序）排名，正确项处于第 1/2/3/4 名各 2 题；
    - 选项不使用容易泄漏答案的口吻线索词（绝对化断言、只在正确项出现的模糊限定、
      只在干扰项出现的因果连接/解释口吻），完整词表见 QUIZ_BANNED_CUE_TERMS。
    """
    rows: list[str] = []
    issues: list[str] = []
    total = 0
    total_positions = {i: 0 for i in range(4)}
    total_ranks = {i: 0 for i in range(4)}
    total_term_hits = 0
    for book in books:
        positions = {i: 0 for i in range(4)}
        ranks = {i: 0 for i in range(4)}
        term_hits: list[str] = []
        chapters = book.get("chapters") or []
        for chapter in chapters:
            quiz = chapter.get("quiz") if isinstance(chapter, dict) else None
            if not isinstance(quiz, dict):
                continue
            options = quiz.get("options")
            answer = quiz.get("answer")
            if not isinstance(options, list) or len(options) != 4:
                continue
            if not isinstance(answer, int) or isinstance(answer, bool) or not (0 <= answer < 4):
                continue
            total += 1
            positions[answer] += 1
            lengths = [text_len(str(option).strip()) for option in options]
            order = sorted(range(4), key=lambda i: (-lengths[i], i))
            ranks[order.index(answer)] += 1
            for idx, option in enumerate(options):
                text = str(option)
                for term in QUIZ_BANNED_CUE_TERMS:
                    if term in text:
                        term_hits.append(f"{chapter.get('id')}:{idx + 1}:{term}")
        for idx in range(4):
            total_positions[idx] += positions[idx]
            total_ranks[idx] += ranks[idx]
        total_term_hits += len(term_hits)
        name = book.get("name", "?")
        rows.append(
            f"  {name}: 答案位 {list(positions.values())} | 长度名次（长→短）{list(ranks.values())} | 口吻线索词 {len(term_hits)}"
        )
        if len(chapters) == EXPECTED_CHAPTERS:
            if any(positions[i] != 2 for i in range(4)):
                issues.append(f"{name}: 答案位置须为 0/1/2/3 各 2 题，当前 {list(positions.values())}")
            if any(ranks[i] != 2 for i in range(4)):
                issues.append(f"{name}: 正确项长度名次须各 2 题，当前 {list(ranks.values())}")
            if term_hits:
                issues.append(f"{name}: 选项出现口吻线索词 {term_hits[:6]}（共 {len(term_hits)} 处）")
    if total and full_run:
        rows.append(
            f"  全库合计 {total} 题: 答案位 {list(total_positions.values())} | 长度名次 {list(total_ranks.values())} | 口吻线索词 {total_term_hits}"
        )
    return "\n".join(rows), issues


def render_toc(book: dict, lab: dict | None = None) -> str:
    items = []
    if lab:
        items.append(
            f'        <li><a class="lab-toc-link" href="#{esc(lab["id"])}">'
            f'<span class="num">✦</span>'
            f'<span class="toc-title">{esc(lab["toc"])}</span>'
            f'<span class="tick" aria-hidden="true">▶</span></a></li>'
        )
    for i, chapter in enumerate(book["chapters"], 1):
        items.append(
            f'        <li><a href="#{esc(chapter["id"])}" data-toc="{esc(chapter["id"])}">'
            f'<span class="num">{i:02d}</span>'
            f'<span class="toc-title">{esc(chapter["title"])}</span>'
            f'<span class="tick" aria-hidden="true">○</span></a></li>'
        )
    return "\n".join(items)


def render_chapter(chapter: dict, index: int, total: int, category: str = "") -> str:
    cid = esc(chapter["id"])
    cid_raw = chapter["id"]
    option_letters = "ABCD"
    lens = CATEGORY_LENS.get(
        category,
        {"deep": "再深一层", "example": "例子", "boundary": "边界与误读", "quiz": "理解题"},
    )
    hook = chapter["hook"]
    compare = chapter["compare"]
    apply = chapter["apply"]
    options = []
    for j, option in enumerate(chapter["quiz"]["options"]):
        input_id = f'q-{cid}-{j}'
        options.append(
            f'            <label class="choice" for="{input_id}">'
            f'<input type="radio" id="{input_id}" name="q-{cid}" value="{j}">'
            f'<span><b>{option_letters[j]}.</b>{esc(option)}</span></label>'
        )
    opening_choices = "\n".join(
        f'              <button class="opening-choice" type="button" data-choice="{j}" aria-pressed="false">{esc(choice)}</button>'
        for j, choice in enumerate(hook["choices"])
    )
    criteria = []
    for j, criterion in enumerate(apply["criteria"]):
        check_id = f"apply-{cid}-c{j}"
        criteria.append(
            f'                <label class="criteria-check" for="{esc(check_id)}">'
            f'<input type="checkbox" id="{esc(check_id)}" data-apply-check="{j}">'
            f'<span>{esc(criterion)}</span></label>'
        )
    prev_btn = ""
    if index > 1:
        prev_btn = f'            <button class="ghost-btn station-prev" type="button" data-go="ch{index - 1}">← 上一站</button>'
    if index < total:
        next_btn = (
            f'            <button class="primary-btn station-next" type="button" data-go="ch{index + 1}" '
            f'data-mark-read="{cid}">读完这一站，去下一站 →</button>'
        )
    else:
        next_btn = (
            f'            <button class="primary-btn station-next" type="button" data-go="notes" '
            f'data-mark-read="{cid}">去写三句话手记 →</button>'
        )
    plain_text = re.sub(r"^(?:一句话先看懂|先看懂)[：:]\s*", "", str(chapter["plain"]).strip())
    source_ref = str(chapter.get("sourceRef") or "").strip()
    source_html = f'\n              <p class="chapter-source"><b>原著对应：</b>{esc(source_ref)}</p>' if source_ref else ""
    return f'''        <section class="chapter" id="{cid}" data-chapter="{cid}" aria-labelledby="{cid}-title">
          <header class="chapter-head">
            <span class="chapter-num" aria-hidden="true">{index:02d}</span>
            <div>
              <p class="chapter-kicker">深读 {index} / {total}</p>
              <h2 id="{cid}-title">{esc(chapter["title"])}</h2>{source_html}
            </div>
          </header>
          <div class="opening" data-opening>
            <p class="opening-kicker">先凭直觉选一项，这题不计分</p>
            <h3 class="opening-question">{esc(hook["question"])}</h3>
            <div class="opening-choices" role="group" aria-label="凭直觉选一项，不计分">
{opening_choices}
            </div>
            <button class="text-btn opening-peek" type="button">跳过选择，直接看解释</button>
            <div class="opening-reveal" hidden>
              <p>{esc(hook["reveal"])}</p>
              <p class="opening-plain"><span>先抓住要点</span>{esc(plain_text)}</p>
              <div class="opening-actions">
                <button class="primary-btn opening-continue" type="button">接着看例子 ↓</button>
              </div>
            </div>
          </div>
          <div class="layer layer-first">
            <p class="layer-label"><span>第一层</span>从例子读起</p>
            <aside class="example"><span class="example-tag">{esc(lens["example"])}</span><p>{esc(chapter["example"])}</p></aside>
            <p class="lead">{esc(chapter["lead"])}</p>
          </div>
          <details class="layer layer-second" open>
            <summary><span class="layer-badge">第二层</span><b>理解背后的原因</b><span class="layer-hint">读完后收起正文，试着用自己的话讲一遍。</span></summary>
            {render_paragraphs(chapter["body"])}
          </details>
          <details class="layer layer-third">
            <summary><span class="layer-badge">第三层</span><b>再想一步</b><span class="layer-hint">对比两个例子，看看结论在什么条件下成立。</span></summary>
            <div class="layer-third-body">
              <div class="deep-dive"><span class="deep-dive-tag">{esc(lens["deep"])}</span>{render_paragraphs(chapter["deepDive"], indent="", cls=None)}</div>
              <div class="compare" data-compare>
                <p class="compare-kicker">对比下面两个例子</p>
                <div class="compare-cases">
                  <div class="compare-case"><span class="compare-label">{esc(compare["aLabel"])}</span><p>{esc(compare["aCase"])}</p></div>
                  <div class="compare-case"><span class="compare-label">{esc(compare["bLabel"])}</span><p>{esc(compare["bCase"])}</p></div>
                </div>
                <button class="text-btn compare-reveal" type="button" aria-expanded="false" aria-controls="{cid}-compare-answer">看看两者差在哪儿</button>
                <p class="compare-answer" id="{cid}-compare-answer" hidden><b>判断依据：</b>{esc(compare["distinction"])}</p>
              </div>
              <aside class="boundary"><span class="boundary-tag">{esc(lens["boundary"])}</span><p>{esc(chapter["boundary"])}</p></aside>
            </div>
          </details>
          <div class="takeaway"><span>本节要点</span><p>{esc(chapter["takeaway"])}</p></div>
          <form class="quickcheck" data-chapter="{cid}" novalidate>
            <fieldset>
              <legend><span>{esc(lens["quiz"])}</span>{esc(chapter["quiz"]["question"])}</legend>
{chr(10).join(options)}
            </fieldset>
            <div class="check-actions">
              <button class="primary-btn" type="submit">提交答案</button>
              <button class="text-btn retry-btn" type="button" hidden>再试一次</button>
              <button class="text-btn explain-btn" type="button" hidden>查看解析</button>
            </div>
            <p class="feedback" role="status" aria-live="polite"></p>
            <p class="explanation" hidden></p>
          </form>
          <details class="apply-task" data-apply-task>
            <summary><span class="apply-badge">应用练习</span><b>换个情境试试</b><span class="layer-hint">写下判断和理由，逐项检查后再保存。</span></summary>
            <div class="apply-body">
              <p class="apply-prompt">{esc(apply["prompt"])}</p>
              <label class="sr-only" for="apply-{cid}">我的独立判断</label>
              <p class="apply-rule-hint" id="apply-{cid}-rule" data-apply-rule-hint>至少 20 字，保存前请勾选一项自检内容。<span class="apply-rule-count" data-apply-rule-count aria-live="polite">还差 20 字</span></p>
              <textarea class="apply-input" id="apply-{cid}" data-apply="{cid}" rows="4" aria-describedby="apply-{cid}-rule" placeholder="我认为……理由是……这个判断成立的条件是……"></textarea>
              <fieldset class="apply-criteria">
                <legend>对照你的回答，至少勾选符合的一项。</legend>
{chr(10).join(criteria)}
              </fieldset>
              <div class="check-actions">
                <button class="primary-btn apply-save" type="button">保存我的判断</button>
                <button class="text-btn apply-reference-btn" type="button" aria-expanded="false" aria-controls="{cid}-apply-ref">对照参考思路</button>
              </div>
              <p class="apply-status" role="status" aria-live="polite"></p>
              <div class="apply-reference" id="{cid}-apply-ref" hidden><b>参考思路：</b>{esc(apply["reference"])}</div>
            </div>
          </details>
          <nav class="station-nav" aria-label="学习导航">
{prev_btn}
{next_btn}
          </nav>
        </section>'''


def join_goals(items: list[str]) -> str:
    return "；".join(item.strip().rstrip("。；") for item in items) + "。"


def render_html(book: dict) -> str:
    lab = load_lab(book)
    chapters = "\n\n".join(
        render_chapter(chapter, i, len(book["chapters"]), book["category"])
        for i, chapter in enumerate(book["chapters"], 1)
    )
    toc = render_toc(book, lab)
    lab_css = "\n" + lab["css"] if lab and lab["css"].strip() else ""
    lab_html = "\n" + lab["html"] + "\n" if lab else ""
    lab_script = (
        '\n<script>\n' + lab["js"] + '\n</script>\n'
        if lab and lab["js"].strip()
        else ""
    )
    quiz_data = {
        "dir": book["dir"],
        "slug": book["slug"],
        "progressKey": book["progressKey"],
        "quizVersion": quiz_version(book),
        "chapters": [
            {
                "id": c["id"],
                "cardId": f"commons-{book['slug']}-{c['id']}",
                "title": c["title"],
                "answer": c["quiz"]["answer"],
                "explain": c["quiz"]["explain"],
                "hint": c["quiz"]["hint"],
                "options": c["quiz"]["options"],
                "optionFeedback": c["quiz"]["optionFeedback"],
            }
            for c in book["chapters"]
        ],
    }
    quiz_json = json.dumps(quiz_data, ensure_ascii=False).replace("</", "<\\/")
    n_chapters = len(book["chapters"])
    evidence_items = "\n".join(
        f'              <li><b>{esc(item["kind"])}</b><span>{esc(item["text"])}</span></li>'
        for item in book["evidence"]
    )
    meta_description = (
        f"《{book['name']}》通识精读：{book['subtitle']}。"
        f"{n_chapters} 站从生活问题出发的三层精读、{n_chapters} 道理解题、{n_chapters} 个应用练习和 1 页三句话手记，约 {EXPECTED_MINUTES} 分钟读透一个主题。"
    )
    return f'''<!doctype html>
<html lang="zh-CN" data-ib-theme="light" data-ib-kind="commons" style="--accent-base: {esc(book["accent"])};">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{esc(meta_description)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="{esc(book["accent"])}">
<title>《{esc(book["name"])}》· 通识精读 — {esc(book["subtitle"])}</title>
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<style>
{CSS}{lab_css}
</style>
<script>
(function () {{
  try {{
    var t = localStorage.getItem("ib-theme");
    if (t !== "dark" && t !== "light") {{
      t = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }}
    document.documentElement.setAttribute("data-ib-theme", t);
  }} catch (e) {{
    document.documentElement.setAttribute("data-ib-theme", "light");
  }}
}})();
</script>

<script src="assets/learning-pack.js"></script>
<script src="assets/ib-learning.js"></script>
<link rel="stylesheet" href="assets/ib-learning.css">

<script src="assets/ib-bridge.js"></script>
<link rel="stylesheet" href="assets/ib-experience.css">
</head>
<body>
<a class="skip-link" href="#main">跳到正文</a>
<header class="topbar" role="banner">
  <div class="topbar-inner">
    <a class="brand" href="../../index.html"><span class="brand-mark" aria-hidden="true">书</span><span>交互式书房</span></a>
    <span class="crumb">通识精读 · {esc(book["name"])}</span>
    <div class="top-actions">
      <span class="progress-chip" id="progressChip" aria-live="polite">0 / {len(book["chapters"])} 已理解</span>
      <button class="ghost-btn" id="themeToggle" type="button" aria-label="切换深浅色主题">☾ 夜读</button>
    </div>
  </div>
</header>
<main id="main">
  <section class="hero" aria-labelledby="book-title">
    <div class="cover" aria-hidden="true">{esc(book["glyph"])}</div>
    <div class="hero-main">
      <p class="eyebrow">{esc(book["category"])}</p>
      <h1 id="book-title">《{esc(book["name"])}》</h1>
      <p class="byline">{esc(book["author"])} 著{(' · ' + esc(book["authorEn"])) if book.get("authorEn") else ''}</p>
      <p class="subtitle">{esc(book["subtitle"])}</p>
      <p class="hero-meta"><span>{n_chapters} 站深读</span><span>{n_chapters} 道理解题</span><span>{n_chapters} 个应用练习</span><span class="hero-time">约 {EXPECTED_MINUTES} 分钟</span></p>
      <p class="desc">{esc(book["desc"])}</p>
      <div class="hero-stages" id="masteryStages" aria-label="四层学习状态">
        <span class="stage-chip" data-stage="read">已阅读 <b id="stageRead">0</b> / {n_chapters}</span>
        <span class="stage-chip" data-stage="understood">已理解 <b id="stageUnderstood">0</b> / {n_chapters}</span>
        <span class="stage-chip" data-stage="apply">已交练习 <b id="stageApply">0</b> / {n_chapters}</span>
        <span class="stage-chip" data-stage="solid">已巩固 <b id="stageSolid">0</b> / {n_chapters}</span>
      </div>
      <button class="primary-btn hero-start" type="button" data-go="{esc(book["chapters"][0]["id"])}">从第一个问题开始 →</button>
    </div>
    <details class="hero-brief">
      <summary>阅读指南与 15 分钟入门建议</summary>
      <p class="mastery-note" id="heroGoal"><b>学完能做什么：</b>{esc(join_goals(book["outcomes"]))}</p>
      <p class="mastery-note"><b>开始前：</b>{esc(join_goals(book["prerequisites"]))}</p>
      <p class="mastery-note"><b>只有 15 分钟：</b>{esc(book["first15"])}</p>
      <div class="evidence-block">
        <p class="evidence-title">读的时候，分清这几种说法</p>
        <ul class="evidence-list">
{evidence_items}
        </ul>
      </div>
    </details>
  </section>
  <div class="layout">
    <aside class="toc" aria-label="章节目录">
      <details class="toc-box" id="tocBox" open>
        <summary>八站深读 · 目录</summary>
        <ol>
{toc}
          <li><a href="#notes" data-toc="notes"><span class="num">✎</span><span class="toc-title">合上书写三句话</span><span class="tick" aria-hidden="true">·</span></a></li>
        </ol>
        <p class="toc-note">理解题答错一次会有提示，第二次答错后可以查看解析。到期复习时答对，才算“已巩固”。手记和练习保存在本机。</p>
      </details>
    </aside>
    <article class="reading">
{chapters}{lab_html}

      <section class="closing voice-note" id="notes" aria-labelledby="notes-title">
        <p class="eyebrow">合上书，留三句话</p>
        <h2 id="notes-title">把理解变成自己的话</h2>
        <p class="note-prompt">{esc(book["notePrompt"])}</p>
        <p class="mastery-note" id="masteryNote"></p>
        <label class="sr-only" for="takeawayNote">三句话手记</label>
        <textarea id="takeawayNote" data-refit-note="commons-{esc(book["slug"])}-note" rows="7" placeholder="1. 核心观点……&#10;2. 最颠覆我的是……&#10;3. 明天可以试试……"></textarea>
        <div class="note-meta">
          <span data-refit-note-status aria-live="polite">手记只保存在本机浏览器</span>
          <button class="text-btn" type="button" data-refit-note-clear="commons-{esc(book["slug"])}-note">清空手记</button>
        </div>
        <nav class="station-nav" aria-label="完成阅读">
          <button class="ghost-btn station-prev" type="button" data-go="ch{n_chapters}">← 回到第 {n_chapters} 站</button>
          <a class="primary-btn station-finish" href="../../index.html">完成本轮，回书房 →</a>
        </nav>
      </section>
    </article>
  </div>
</main>
<footer class="site-footer">
  <span>非官方学习笔记，不含原书正文；先建立直觉，再回到原著。</span>
  <span><a href="../../index.html">← 返回交互式书房</a> · {n_chapters} 个深读章节 / {n_chapters} 道理解题 / {n_chapters} 个应用练习</span>
</footer>
<script>window.COMMONS_BOOK = {quiz_json};</script>
<script>
{JS}
</script>
{lab_script}
<script src="assets/voice-notes.js"></script>
</body>
</html>
'''


def render_readme(book: dict) -> str:
    n_chapters = len(book["chapters"])
    return f'''# 《{book["name"]}》· 通识精读

- 作者：{book["author"]}（{book.get("authorEn", "")}）
- 分类：{book["category"]}
- 主题：{book["subtitle"]}
- 形式：{n_chapters} 个深读章节 + {n_chapters} 道情境理解题 + 1 页三句话手记，约 {EXPECTED_MINUTES} 分钟读完

这是面向原著精读的交互式导读笔记，不是原书替代品，也不含原书正文。每一站先给核心机制，再用「再深一层」拆开因果与条件，用「边界与误读」标出适用范围，最后配一道情境理解题：答错先看针对该误区的反馈与提示，再次答错可查看解析；答对记为已理解，最后用自己的话留三句话。进度按当前题版最近一次提交的答案计分，并与手记一起保存在本机浏览器；题目改版时旧成绩保留为历史「待复习」，不冒充新版首次作答，多标签页提交只合并当前章节。

打开方式：直接访问本目录的 `index.html`，或从[交互式书房总书架](../../index.html)进入。

内容源文件：`tools/commons_content/{book["slug"]}.json`。修改后运行 `python tools/build_commons_books.py` 重新生成。
'''


def render_favicon(book: dict) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        f'<rect width="64" height="64" rx="13" fill="{esc(book["accent"])}"/>'
        '<text x="32" y="44" font-size="35" text-anchor="middle" fill="#fffaf0" '
        f'font-family="Songti SC, STSong, SimSun, serif">{esc(book["glyph"])}</text></svg>\n'
    )


def index_entry(book: dict) -> dict:
    alias_terms = []
    for term in (book["name"], book["author"], book.get("authorEn", ""), book.get("alias", "")):
        if term and term not in alias_terms:
            alias_terms.append(term)
    return {
        "dir": book["dir"],
        "name": book["name"],
        "author": book["author"],
        "authorEn": book.get("authorEn", ""),
        "alias": " ".join(alias_terms),
        "title": f'《{book["name"]}》· 通识精读 — {book["subtitle"]}',
        "subtitle": book["subtitle"],
        "desc": book["desc"],
        "category": book["category"],
        "chapters": len(book["chapters"]),
        "progressKey": book["progressKey"],
        "quizVersion": quiz_version(book),
        "href": "./books/" + quote(book["dir"], safe="") + "/index.html",
    }


def updated_index(original: str, books: list[dict]) -> str:
    match = re.search(r"(    const BOOKS = \[\n)(.*?)(\n    \];)", original, re.S)
    if not match:
        raise ValueError("index.html 中找不到 const BOOKS = [...] 区块")
    new_entries = [index_entry(book) for book in books]
    new_dirs = {entry["dir"] for entry in new_entries}
    kept: list[dict] = []
    for raw_line in match.group(2).splitlines():
        line = raw_line.strip().rstrip(",")
        if not line:
            continue
        entry = json.loads(line)
        if entry.get("dir") not in new_dirs:
            kept.append(entry)
    lines = [json.dumps(entry, ensure_ascii=False) for entry in kept + new_entries]
    block = "\n".join("      " + line + "," for line in lines)
    result = original[: match.start(2)] + block + original[match.end(2) :]
    return result


def updated_readme(original: str, books: list[dict]) -> str:
    def cell(value: str) -> str:
        return str(value).replace("|", "\\|").replace("\n", " ")

    n_chapters = len(books[0]["chapters"]) if books else EXPECTED_CHAPTERS
    rows = [
        "<!-- COMMONS-CATALOG:START -->",
        f"## 通识书单精读：{len(books)} 本八站深读教程",
        "",
        f"在原有 32 本通识精读的基础上，新增[工具与制度如何塑造人](./learn.html?route=technology-society#routes)哲学路线，从韩炳哲的《倦怠社会》读到海德格尔的〈技术的追问〉，再读哈耶克的《个人主义与经济秩序》。全套教程支持夜读、进度与手记，每本 {n_chapters} 个深读章节、{n_chapters} 道情境理解题和 1 页三句话手记，约 {EXPECTED_MINUTES} 分钟读完；不替代原著。每站由核心机制、「再深一层」和「边界与误读」组成，理解题按学科设计情境，答错先给针对该误区的反馈与提示，再次答错可查看解析；进度按最近一次提交的答案计分。",
        "",
        "> 清单中的纪录片、公开课与《民法典》《劳动合同法》高频条款属于影像、课程或法律文本自查，不按书籍制作交互教程。",
        "",
        "| 书名 | 作者 | 主题 | 简介 |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for book in books:
        href = "./books/" + quote(book["dir"], safe="") + "/index.html"
        rows.append(
            f'| [《{cell(book["name"])}》]({href}) | {cell(book["author"])} | '
            f'{cell(book["subtitle"])} | {cell(book["desc"])} |'
        )
    rows.append("<!-- COMMONS-CATALOG:END -->")
    section = "\n".join(rows)
    pattern = r"<!-- COMMONS-CATALOG:START -->.*?<!-- COMMONS-CATALOG:END -->"
    if not re.search(pattern, original, re.S):
        raise ValueError("README.md 中找不到 COMMONS-CATALOG 标记区块")
    return re.sub(pattern, lambda _match: section, original, flags=re.S)


def planned_outputs(books: list[dict], original_index: str) -> dict[Path, str]:
    outputs: dict[Path, str] = {}
    for book in books:
        book_dir = BOOKS_DIR / book["dir"]
        outputs[book_dir / "index.html"] = render_html(book)
        outputs[book_dir / "README.md"] = render_readme(book)
        outputs[book_dir / "favicon.svg"] = render_favicon(book)
    outputs[INDEX_FILE] = updated_index(original_index, books)
    outputs[README_FILE] = updated_readme(README_FILE.read_text(encoding="utf-8"), books)
    return outputs


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="只检查生成物是否最新，不写入")
    parser.add_argument("--validate-only", action="store_true", help="只校验内容 JSON，不生成页面")
    parser.add_argument("--only", help="配合 --validate-only，只校验指定 slug")
    parser.add_argument("--stats", action="store_true", help="输出整套题库的长度名次、正确位置与措辞偏差审计")
    args = parser.parse_args()

    books, errors, warnings = load_books(args.only)
    quality_report, quality_issues = quiz_quality_audit(books, full_run=args.only is None)
    errors.extend(quality_issues)
    if args.stats:
        print(quality_report)
        if not args.validate_only:
            return 0
    if args.validate_only:
        for warning in warnings:
            print("WARN", warning)
        if errors:
            for error in errors:
                print("ERROR", error)
            print(f"内容校验未通过：{len(errors)} 个问题")
            return 1
        print(f"内容校验通过：{len(books)} 本，{sum(len(b['chapters']) for b in books)} 章")
        return 0
    if args.only:
        print("--only 只能与 --validate-only 一起使用")
        return 2
    if errors:
        for error in errors:
            print("ERROR", error)
        for warning in warnings:
            print("WARN", warning)
        print(f"内容校验未通过：{len(errors)} 个问题")
        return 1
    for warning in warnings:
        print("WARN", warning)

    original_index = INDEX_FILE.read_text(encoding="utf-8")
    outputs = planned_outputs(books, original_index)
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
            print(f"生成物不是最新：{len(changed)} 个文件需要重建")
            for path in changed[:20]:
                print("  -", path.relative_to(ROOT))
            return 1
        print(f"生成物已是最新：{len(books)} 本书，{len(outputs)} 个文件")
        return 0
    print(f"已生成 {len(books)} 本通识精读，{sum(len(b['chapters']) for b in books)} 个深读章节，更新 {len(changed)} 个文件")
    print("下一步：python tools/sync_experience.py && python tools/build_sw_manifest.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
