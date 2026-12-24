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
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "tools" / "commons_content"
BOOKS_DIR = ROOT / "books"
INDEX_FILE = ROOT / "index.html"
README_FILE = ROOT / "README.md"
EXPECTED_BOOKS = 32
EXPECTED_CHAPTERS = 8
EXPECTED_MINUTES = 35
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
  --muted: #67717d;
  --line: #e4dccd;
  --accent-base: #8a5a2b;
  --accent: var(--accent-base);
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
  --accent: color-mix(in srgb, var(--accent-base) 56%, white);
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
  font-size: 16px;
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
  gap: 32px;
  align-items: center;
}
.cover {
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
  margin: 8px 0 0;
  color: var(--accent);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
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
.toc-note {
  margin: 12px 0 0;
  padding-top: 11px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.65;
}
.reading { min-width: 0; }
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
.lead {
  margin: 0 0 14px;
  font-size: 1.1rem;
  font-weight: 650;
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
  font-size: 12px;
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
  font-size: 12px;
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
  font-size: 12px;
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
  font-size: 0.94rem;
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
  font-size: 0.94rem;
  line-height: 1.8;
}
.mastery-note {
  margin: -4px 0 12px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.7;
}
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
  .toc { position: static; }
  .toc ol { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
  .toc-note { margin-top: 10px; }
}
@media (max-width: 680px) {
  .topbar-inner { padding: 10px 14px; gap: 8px; }
  .crumb { display: none; }
  .brand { font-size: 14px; }
  .hero {
    margin-top: 26px;
    padding: 0 16px;
    grid-template-columns: 78px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
  }
  .cover { width: 78px; height: 106px; font-size: 40px; border-radius: 7px 10px 10px 7px; }
  .cover::before { left: 6px; }
  .cover::after { font-size: 8px; right: 6px; bottom: 6px; letter-spacing: 0.04em; }
  .hero h1 { font-size: clamp(1.35rem, 6.4vw, 1.9rem); }
  .subtitle { font-size: 0.98rem; }
  .desc { grid-column: 1 / -1; font-size: 14px; }
  .layout { padding: 0 14px 48px; }
  .toc { padding: 14px; }
  .toc ol { grid-template-columns: minmax(0, 1fr); }
  .toc a { min-height: 44px; }
  .chapter { padding: 22px 18px; border-radius: 16px; }
  .chapter-head { gap: 10px; }
  .chapter-num { min-width: 38px; font-size: 32px; }
  .quickcheck { padding: 16px; }
  .choice { min-height: 44px; }
  .primary-btn, .text-btn, .ghost-btn { min-height: 44px; }
  .closing { padding: 22px 18px; border-radius: 16px; }
  .site-footer { padding: 0 16px 30px; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { transition: none !important; }
}
"""


JS = r"""
(function () {
  "use strict";
  var data = window.COMMONS_BOOK;
  if (!data) return;
  var docEl = document.documentElement;
  var answers = {};
  data.chapters.forEach(function (item) { answers[item.id] = item; });
  var state = { schema: 3, done: [], answers: {} };

  function validChoice(value, id) {
    var n = Number(value);
    var total = answers[id].options.length;
    return isFinite(n) && Math.floor(n) === n && n >= 0 && n < total ? n : null;
  }

  /* done 始终由「最近一次已提交答案」推导，避免旧版本遗留的 done 与答案不一致。 */
  function computeDone() {
    return data.chapters.filter(function (item) {
      var saved = state.answers[item.id];
      return !!(saved && saved.correct === true && saved.choice === item.answer);
    }).map(function (item) { return item.id; });
  }

  function normalizeState() {
    var clean = {};
    data.chapters.forEach(function (item) {
      var saved = state.answers[item.id];
      if (!saved || typeof saved !== "object") return;
      var choice = validChoice(saved.choice, item.id);
      if (choice === null) return;
      var attempts = Number(saved.attempts);
      if (!isFinite(attempts) || attempts < 1) attempts = 1;
      attempts = Math.floor(attempts);
      var firstChoice = validChoice(saved.firstChoice, item.id);
      if (firstChoice === null) firstChoice = choice;
      clean[item.id] = {
        choice: choice,
        correct: choice === item.answer,
        attempts: attempts,
        firstChoice: firstChoice,
        revealed: saved.revealed === true
      };
    });
    state.answers = clean;
    state.done = computeDone();
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(data.progressKey);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (parsed.answers && typeof parsed.answers === "object") {
        if (parsed.schema === 3) {
          state.answers = parsed.answers;
        } else {
          /* 八站精读重写了题目与选项：旧版记录只保留曾答对章节的“已理解”，映射到新题正确答案。 */
          var migrated = {};
          data.chapters.forEach(function (item) {
            var old = parsed.answers[item.id];
            if (old && typeof old === "object" && old.correct === true) {
              migrated[item.id] = {
                choice: item.answer,
                correct: true,
                attempts: 1,
                firstChoice: item.answer,
                revealed: false
              };
            }
          });
          state.answers = migrated;
        }
      }
      state.schema = 3;
      normalizeState();
      saveState();
    } catch (e) { /* file:// or privacy mode: keep in-memory state */ }
  }

  function saveState() {
    try { localStorage.setItem(data.progressKey, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function formFor(id) {
    return document.querySelector('.quickcheck[data-chapter="' + id + '"]');
  }

  function choicesOf(form) {
    return Array.prototype.slice.call(form.querySelectorAll(".choice"));
  }

  function inputsOf(form) {
    return Array.prototype.slice.call(form.querySelectorAll('input[type="radio"]'));
  }

  function clearChoiceMarks(form) {
    choicesOf(form).forEach(function (label) {
      label.classList.remove("is-picked", "is-right", "is-wrong");
    });
  }

  function setFeedback(form, kind, text) {
    var fb = form.querySelector(".feedback");
    fb.className = "feedback" + (kind ? " " + kind : "");
    fb.textContent = text || "";
  }

  function showExplanationButton(form, show) {
    var btn = form.querySelector(".explain-btn");
    if (btn) btn.hidden = !show;
  }

  function setExplanation(form, text) {
    var box = form.querySelector(".explanation");
    if (!box) return;
    box.textContent = text || "";
    box.hidden = !text;
  }

  function renderProgress() {
    state.done = computeDone();
    var done = state.done.length;
    var total = data.chapters.length;
    var chip = document.getElementById("progressChip");
    if (chip) {
      chip.textContent = done === total ? "全部理解 ✓" : done + " / " + total + " 已理解";
      chip.classList.toggle("complete", done === total);
    }
    data.chapters.forEach(function (item) {
      var isDone = state.done.indexOf(item.id) !== -1;
      var toc = document.querySelector('.toc a[data-toc="' + item.id + '"]');
      if (toc) {
        toc.classList.toggle("done", isDone);
        var tick = toc.querySelector(".tick");
        if (tick) tick.textContent = isDone ? "✓" : "○";
        toc.setAttribute("aria-label", (isDone ? "已完成：" : "未完成：") + item.title);
      }
      var section = document.getElementById(item.id);
      if (section) section.classList.toggle("is-done", isDone);
    });
    var note = document.getElementById("masteryNote");
    if (note) {
      var firstTry = data.chapters.filter(function (item) {
        var saved = state.answers[item.id];
        return !!(saved && saved.correct === true && saved.choice === item.answer && saved.firstChoice === item.answer);
      }).length;
      note.textContent = "按最近一次提交计分：已理解 " + done + " / " + total +
        " 题，其中首次提交答对 " + firstTry + " 题。";
    }
  }

  function renderCorrect(form, id) {
    var item = answers[id];
    var saved = state.answers[id];
    var inputs = inputsOf(form);
    clearChoiceMarks(form);
    inputs.forEach(function (input) {
      var index = Number(input.value);
      input.disabled = true;
      input.checked = index === item.answer;
      var label = input.closest(".choice");
      if (label) label.classList.toggle("is-right", index === item.answer);
    });
    form.classList.remove("wrong");
    form.classList.add("correct", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = true;
    if (retry) retry.hidden = false;
    showExplanationButton(form, false);
    setExplanation(form, "");
    var lead = saved && saved.attempts > 1 ? "答对了，这是你第 " + saved.attempts + " 次提交。" : "答对了。";
    setFeedback(form, "ok", lead + item.explain);
  }

  function wrongFeedback(id) {
    var item = answers[id];
    var saved = state.answers[id];
    var per = Array.isArray(item.optionFeedback) ? item.optionFeedback[saved.choice] : "";
    var text = per || "这个选项不对。再想想，或换一个选项试试。";
    if (item.hint) text += " 提示：" + item.hint;
    if (saved.attempts >= 2 && !saved.revealed) text += " 可以点“查看解析”对照完整推理。";
    return text;
  }

  function renderWrong(form, id) {
    var item = answers[id];
    var saved = state.answers[id];
    var inputs = inputsOf(form);
    clearChoiceMarks(form);
    inputs.forEach(function (input) {
      input.disabled = false;
      input.checked = Number(input.value) === saved.choice;
      var label = input.closest(".choice");
      if (label) label.classList.toggle("is-wrong", Number(input.value) === saved.choice);
    });
    form.classList.remove("correct");
    form.classList.add("wrong", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = false;
    if (retry) retry.hidden = true;
    showExplanationButton(form, saved.attempts >= 2 && !saved.revealed);
    setExplanation(form, saved.revealed ? "解析：" + item.explain : "");
    setFeedback(form, "retry", wrongFeedback(id));
  }

  function renderAnswer(form, id) {
    var saved = state.answers[id];
    if (!saved) return;
    if (saved.correct === true && saved.choice === answers[id].answer) renderCorrect(form, id);
    else renderWrong(form, id);
  }

  function resetForm(form) {
    clearChoiceMarks(form);
    inputsOf(form).forEach(function (input) {
      input.disabled = false;
      input.checked = false;
    });
    form.classList.remove("correct", "wrong", "answered");
    var submit = form.querySelector(".primary-btn");
    var retry = form.querySelector(".retry-btn");
    if (submit) submit.hidden = false;
    if (retry) retry.hidden = true;
    showExplanationButton(form, false);
    setExplanation(form, "");
    setFeedback(form, "", "");
    /* 重做草稿不写入已提交答案；再次提交后才改变进度。 */
    var first = inputsOf(form)[0];
    if (first) { try { first.focus(); } catch (e) { /* ignore */ } }
  }

  document.querySelectorAll(".quickcheck").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var id = form.dataset.chapter;
      var picked = form.querySelector('input[type="radio"]:checked');
      if (!picked) {
        setFeedback(form, "hint", "先选一个答案，再检查理解。");
        return;
      }
      var choice = Number(picked.value);
      var prev = state.answers[id];
      var attempts = (prev && prev.attempts ? prev.attempts : 0) + 1;
      var firstChoice = prev && typeof prev.firstChoice === "number" ? prev.firstChoice : choice;
      state.answers[id] = {
        choice: choice,
        correct: choice === answers[id].answer,
        attempts: attempts,
        firstChoice: firstChoice,
        revealed: !!(prev && prev.revealed)
      };
      state.done = computeDone();
      saveState();
      renderProgress();
      renderAnswer(form, id);
    });
    form.addEventListener("change", function (event) {
      if (!event.target || event.target.type !== "radio") return;
      clearChoiceMarks(form);
      var label = event.target.closest(".choice");
      if (label) label.classList.add("is-picked");
      form.classList.remove("correct", "wrong", "answered");
      var submit = form.querySelector(".primary-btn");
      var retry = form.querySelector(".retry-btn");
      if (submit) submit.hidden = false;
      if (retry) retry.hidden = true;
      showExplanationButton(form, false);
      setExplanation(form, "");
      setFeedback(form, "", "");
      /* 临时选择不删除 state.answers：已提交的答案保持有效，直到下一次提交。 */
    });
    var retryBtn = form.querySelector(".retry-btn");
    if (retryBtn) retryBtn.addEventListener("click", function () { resetForm(form); });
    var explainBtn = form.querySelector(".explain-btn");
    if (explainBtn) explainBtn.addEventListener("click", function () {
      var id = form.dataset.chapter;
      var saved = state.answers[id];
      if (!saved) return;
      saved.revealed = true;
      saveState();
      renderWrong(form, id);
    });
  });

  function restore() {
    data.chapters.forEach(function (item) {
      var saved = state.answers[item.id];
      if (!saved) return;
      var form = formFor(item.id);
      if (!form) return;
      renderAnswer(form, item.id);
    });
  }

  function syncThemeButton() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    var dark = docEl.getAttribute("data-ib-theme") === "dark";
    btn.textContent = dark ? "☀ 日间" : "☾ 夜读";
    btn.setAttribute("aria-label", dark ? "切换到日间主题" : "切换到夜读主题");
    btn.setAttribute("title", dark ? "切换到日间主题" : "切换到夜读主题");
  }

  var themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = docEl.getAttribute("data-ib-theme") === "dark" ? "light" : "dark";
      // 通识精读未在 ib-bridge 的旧书配置表中：先自己写回全局主题，再通知桥接层同步 DOM。
      try { localStorage.setItem("ib-theme", next); } catch (e) { /* ignore */ }
      docEl.setAttribute("data-ib-theme", next);
      if (window.IBBridge && typeof window.IBBridge.applyGlobalTheme === "function") {
        window.IBBridge.applyGlobalTheme(next);
      }
      syncThemeButton();
    });
  }
  window.addEventListener("storage", function (event) {
    if (event.key === "ib-theme" && (event.newValue === "dark" || event.newValue === "light")) {
      docEl.setAttribute("data-ib-theme", event.newValue);
      syncThemeButton();
    }
  });

  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".toc a[data-toc]"));
  function setActive(id) {
    tocLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.toc === id); });
  }
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      var visible = entries.filter(function (entry) { return entry.isIntersecting; });
      if (visible.length) {
        visible.sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
        setActive(visible[0].target.id);
      }
    }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
    document.querySelectorAll(".chapter").forEach(function (section) { observer.observe(section); });
  }
  tocLinks.forEach(function (a) {
    a.addEventListener("click", function () { setActive(a.dataset.toc); });
  });

  loadState();
  restore();
  renderProgress();
  syncThemeButton();
})();
"""


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def text_len(value: str) -> int:
    return len(re.sub(r"\s+", "", value))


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
            correct_len = lengths[answer]
            if correct_len > max(lengths[j] for j in range(len(lengths)) if j != answer):
                warnings.append(f"{prefix} 正确项是最长选项（{correct_len} 字），容易被长度线索猜中")
            elif correct_len == max(lengths) and answer == lengths.index(max(lengths)):
                warnings.append(f"{prefix} 最长项优先猜会命中正确项，请调整选项长度或顺序")
            if max(lengths) - min(lengths) > 24:
                warnings.append(f"{prefix} 选项长度差 {max(lengths) - min(lengths)} 字偏大，建议压缩到相近长度")
    positions = []
    for chapter in chapters:
        quiz = chapter.get("quiz") if isinstance(chapter, dict) else None
        answer = quiz.get("answer") if isinstance(quiz, dict) else None
        if isinstance(answer, int) and not isinstance(answer, bool):
            positions.append(answer)
    if len(positions) == EXPECTED_CHAPTERS:
        counts = {pos: positions.count(pos) for pos in sorted(set(positions))}
        if len(counts) < 4 or max(counts.values()) > 4:
            warnings.append(f"正确答案位置分布不够均衡：{counts}")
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


def quiz_length_stats(books: list[dict]) -> str:
    """编辑复核信号：只按选项长度猜（并列取第一项）时的命中率。"""
    total = 0
    hits = 0
    rows: list[str] = []
    for book in books:
        book_hits = 0
        chapters = book.get("chapters") or []
        for chapter in chapters:
            quiz = chapter.get("quiz") or {}
            options = quiz.get("options") or []
            answer = quiz.get("answer")
            if not options or not isinstance(answer, int) or not (0 <= answer < len(options)):
                continue
            lengths = [text_len(str(option).strip()) for option in options]
            winner = lengths.index(max(lengths))
            total += 1
            if winner == answer:
                hits += 1
                book_hits += 1
        rows.append(f"  {book.get('name', '?')}: {book_hits}/{len(chapters)}")
    percent = (hits / total * 100) if total else 0.0
    return "\n".join(rows + [f"最长项命中率（并列取第一项）：{hits}/{total} = {percent:.1f}%"])


def render_toc(book: dict) -> str:
    items = []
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
    option_letters = "ABCD"
    lens = CATEGORY_LENS.get(
        category,
        {"deep": "再深一层", "example": "例子", "boundary": "边界与误读", "quiz": "理解题"},
    )
    options = []
    for j, option in enumerate(chapter["quiz"]["options"]):
        input_id = f'q-{cid}-{j}'
        options.append(
            f'            <label class="choice" for="{input_id}">'
            f'<input type="radio" id="{input_id}" name="q-{cid}" value="{j}">'
            f'<span><b>{option_letters[j]}.</b>{esc(option)}</span></label>'
        )
    return f'''        <section class="chapter" id="{cid}" data-chapter="{cid}" aria-labelledby="{cid}-title">
          <header class="chapter-head">
            <span class="chapter-num" aria-hidden="true">{index:02d}</span>
            <div>
              <p class="chapter-kicker">深读 {index} / {total}</p>
              <h2 id="{cid}-title">{esc(chapter["title"])}</h2>
            </div>
          </header>
          <p class="lead">{esc(chapter["lead"])}</p>
          <p class="body-text">{esc(chapter["body"])}</p>
          <div class="deep-dive"><span class="deep-dive-tag">{esc(lens["deep"])}</span><p>{esc(chapter["deepDive"])}</p></div>
          <aside class="example"><span class="example-tag">{esc(lens["example"])}</span><p>{esc(chapter["example"])}</p></aside>
          <aside class="boundary"><span class="boundary-tag">{esc(lens["boundary"])}</span><p>{esc(chapter["boundary"])}</p></aside>
          <div class="takeaway"><span>带走一句</span><p>{esc(chapter["takeaway"])}</p></div>
          <form class="quickcheck" data-chapter="{cid}" novalidate>
            <fieldset>
              <legend><span>{esc(lens["quiz"])}</span>{esc(chapter["quiz"]["question"])}</legend>
{chr(10).join(options)}
            </fieldset>
            <div class="check-actions">
              <button class="primary-btn" type="submit">检查理解</button>
              <button class="text-btn retry-btn" type="button" hidden>再试一次</button>
              <button class="text-btn explain-btn" type="button" hidden>查看解析</button>
            </div>
            <p class="feedback" role="status" aria-live="polite"></p>
            <p class="explanation" hidden></p>
          </form>
        </section>'''


def render_html(book: dict) -> str:
    chapters = "\n\n".join(
        render_chapter(chapter, i, len(book["chapters"]), book["category"])
        for i, chapter in enumerate(book["chapters"], 1)
    )
    toc = render_toc(book)
    quiz_data = {
        "progressKey": book["progressKey"],
        "chapters": [
            {
                "id": c["id"],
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
    meta_description = (
        f"《{book['name']}》通识精读：{book['subtitle']}。"
        f"{n_chapters} 个深读章节、{n_chapters} 道理解题和 1 页三句话手记，约 {EXPECTED_MINUTES} 分钟读透一个主题。"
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
{CSS}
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

<script src="assets/ib-bridge.js"></script>
<link rel="stylesheet" href="assets/ib-experience.css">
</head>
<body>
<a class="skip-link" href="#main">跳到正文</a>
<header class="topbar" role="banner">
  <div class="topbar-inner">
    <a class="brand" href="../../index.html"><span class="brand-mark" aria-hidden="true">书</span><span>交互式书房</span></a>
    <span class="crumb">通识精读 · {esc(book["category"])}</span>
    <div class="top-actions">
      <span class="progress-chip" id="progressChip" aria-live="polite">0 / {len(book["chapters"])} 已理解</span>
      <button class="ghost-btn" id="themeToggle" type="button" aria-label="切换深浅色主题">☾ 夜读</button>
    </div>
  </div>
</header>
<main id="main">
  <section class="hero" aria-labelledby="book-title">
    <div class="cover" aria-hidden="true">{esc(book["glyph"])}</div>
    <div>
      <p class="eyebrow">通识精读 · 八站深读笔记</p>
      <h1 id="book-title">《{esc(book["name"])}》</h1>
      <p class="byline">{esc(book["author"])} 著{(' · ' + esc(book["authorEn"])) if book.get("authorEn") else ''}</p>
      <p class="subtitle">{esc(book["subtitle"])}</p>
      <p class="hero-meta">{n_chapters} 站深读 · {n_chapters} 道理解题 · 约 {EXPECTED_MINUTES} 分钟</p>
      <p class="desc">{esc(book["desc"])} 每站先读机制、再辨边界，读完留三句话；不替代原著。</p>
    </div>
  </section>
  <div class="layout">
    <aside class="toc" aria-label="章节目录">
      <h2>八站深读</h2>
      <ol>
{toc}
        <li><a href="#notes" data-toc="notes"><span class="num">✎</span><span class="toc-title">合上书写三句话</span><span class="tick" aria-hidden="true">·</span></a></li>
      </ol>
      <p class="toc-note">每站含机制正文、{esc(CATEGORY_LENS.get(book["category"], {}).get("deep", "再深一层"))}、{esc(CATEGORY_LENS.get(book["category"], {}).get("boundary", "边界与误读"))}与 1 道理解题。按最近一次提交计分：答对记为已理解，重答答错会取消该章进度；首次答错先看提示，再错可查看解析。手记自动保存在本机。</p>
    </aside>
    <article class="reading">
{chapters}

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
      </section>
    </article>
  </div>
</main>
<footer class="site-footer">
  <span>非官方学习笔记，不含原书正文；先建立直觉，再回到原著。</span>
  <span><a href="../../index.html">← 返回交互式书房</a> · {n_chapters} 个深读章节 / {n_chapters} 道理解题</span>
</footer>
<script>window.COMMONS_BOOK = {quiz_json};</script>
<script>
{JS}
</script>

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

这是面向原著精读的交互式导读笔记，不是原书替代品，也不含原书正文。每一站先给核心机制，再用「再深一层」拆开因果与条件，用「边界与误读」标出适用范围，最后配一道情境理解题：答错先看针对该误区的反馈与提示，再次答错可查看解析；答对记为已理解，最后用自己的话留三句话。进度按最近一次提交的答案计分，并与手记一起保存在本机浏览器。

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
        "## 通识书单精读：32 本八站深读教程",
        "",
        f"面向 2027 的「人类常识与通识」书单中，核对已有 34 本后，为清单里尚未覆盖的 32 本书各做一本通识精读教程。它们复用总书架、夜读、进度与手记能力，每本 {n_chapters} 个深读章节、{n_chapters} 道情境理解题和 1 页三句话手记，约 {EXPECTED_MINUTES} 分钟读完；不替代原著。每站由核心机制、「再深一层」和「边界与误读」组成，理解题按学科设计情境，答错先给针对该误区的反馈与提示，再次答错可查看解析；进度按最近一次提交的答案计分。",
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
    parser.add_argument("--stats", action="store_true", help="输出只按选项长度作答的命中率，作为编辑复核信号")
    args = parser.parse_args()

    books, errors, warnings = load_books(args.only)
    if args.stats:
        print(quiz_length_stats(books))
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
