#!/usr/bin/env node
/**
 * 轻量浏览器冒烟测试：不依赖第三方包。
 * - 内置静态服务器 + 本机 Edge headless（CDP）
 * - 逐本加载首页与首章，收集 JS 异常 / console.error / log error
 * - 验证首页卡片、四选一小测交互、手记保存与刷新恢复
 *
 * 用法：node tools/browser_smoke.mjs [--quick] [--screenshots]
 */

import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const EXCLUDE = "百万富翁快车道-交互式教程";
const quick = process.argv.includes("--quick");
const wantShots = process.argv.includes("--screenshots");
const totalBooks = fs.readdirSync(path.join(ROOT, "books"), { withFileTypes: true }).filter((d) => d.isDirectory()).length;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    // 模拟 GitHub Pages 项目子路径：/interactive-books/...
    if (p === "/interactive-books") p = "/interactive-books/";
    if (p.startsWith("/interactive-books/")) p = p.slice("/interactive-books".length);
    if (p.endsWith("/")) p += "index.html";
    const fp = path.normalize(path.join(ROOT, p));
    if (!fp.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end("forbidden");
    }
    const data = await fsp.readFile(fp);
    res.writeHead(200, {
      "content-type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
  }
});

function startServer() {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = http.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const port = probe.address().port;
      probe.close(() => resolve(port));
    });
  });
}

async function waitJson(url, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(250);
  }
  throw new Error("Edge DevTools endpoint did not start: " + url);
}

function wipeDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
}

async function main() {
  if (!fs.existsSync(EDGE)) throw new Error("未找到 Edge：" + EDGE);
  const port = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const dbgPort = await freePort();
  const profile = path.join(os.tmpdir(), `ib-browser-qa-${process.pid}-${Date.now()}`);
  wipeDir(profile);
  const browser = spawn(
    EDGE,
    [
      "--headless=new",
      "--disable-gpu",
      "--disable-extensions",
      "--no-first-run",
      "--hide-scrollbars",
      "--disable-background-networking",
      `--remote-debugging-port=${dbgPort}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true }
  );

  let ws;
  const errors = [];
  const results = [];
  let pendingErrors = [];
  let loadWaiters = [];
  let nextId = 1;

  try {
    const targets = await waitJson(`http://127.0.0.1:${dbgPort}/json/list`);
    const page = targets.find((t) => t.type === "page");
    if (!page) throw new Error("Edge did not expose a page target");
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    const pending = new Map();
    ws.addEventListener("message", (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
        return;
      }
      if (m.method === "Page.loadEventFired") {
        const wsLoad = loadWaiters.splice(0);
        wsLoad.forEach((fn) => fn());
      } else if (m.method === "Runtime.exceptionThrown") {
        const ex = m.params.exceptionDetails;
        pendingErrors.push(`exception: ${ex.exception?.description || ex.text || "unknown"}`);
      } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
        pendingErrors.push("console.error: " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 240));
      } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
        const ent = m.params.entry;
        // 无 favicon 的书会让浏览器自动请求 /favicon.ico；这是浏览器默认行为，不算页面脚本错误。
        if (!(ent.url || "").endsWith("/favicon.ico")) {
          pendingErrors.push(`log: ${ent.text}${ent.url ? " @ " + ent.url : ""}`.slice(0, 300));
        }
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    const evalJs = async (expression, awaitPromise = true) => {
      const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "evaluate failed");
      return r.result?.value;
    };
    const waitLoad = (ms = 12000) =>
      new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        loadWaiters.push(finish);
        setTimeout(finish, ms);
      });
    const navigate = async (url, settle = 900) => {
      const before = pendingErrors.splice(0);
      if (before.length) errors.push(...before.map((e) => `interaction before ${url}: ${e}`));
      const p = waitLoad();
      await send("Page.navigate", { url });
      await p;
      await sleep(settle);
      const info = await evalJs(`(() => ({
        title: document.title,
        h1: (document.querySelector('h1')?.innerText || '').replace(/\\s+/g, ' ').slice(0, 80),
        textLen: (document.body?.innerText || '').length,
        quizzes: document.querySelectorAll('.quiz').length,
        cards: document.querySelectorAll('.book-card, .card, [data-book], .toc-card').length
      }))()`);
      const errs = pendingErrors.splice(0);
      if (errs.length) errors.push(...errs.map((e) => `${url}: ${e}`));
      return { ...info, errs };
    };
    const check = (name, ok, detail = "") => {
      results.push({ name, ok, detail });
      console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
    };

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Log.enable");
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

    // 首页
    {
      const r = await navigate(`${base}/index.html`, 1200);
      const cardCount = await evalJs(`document.querySelectorAll('#bookGrid > *').length`);
      check("书架首页加载", r.errs.length === 0 && r.textLen > 500, `cards=${cardCount}, errors=${r.errs.length}`);
      check(`书架显示 ${totalBooks} 本书`, cardCount === totalBooks, `cards=${cardCount}`);
      if (r.errs.length) errors.push(...r.errs.map((e) => "index: " + e));
    }

    // 每本书首页 + 首章
    const bookDirs = (await fsp.readdir(path.join(ROOT, "books"), { withFileTypes: true }))
      .filter((d) => d.isDirectory() && d.name !== EXCLUDE)
      .map((d) => d.name)
      .sort();
    for (const dir of bookDirs) {
      const enc = encodeURIComponent(dir);
      const idx = await navigate(`${base}/books/${enc}/index.html`, quick ? 500 : 800);
      const okIdx = idx.errs.length === 0 && idx.textLen > 150 && idx.title.length > 0;
      check(`首页 ${dir}`, okIdx, `len=${idx.textLen} errors=${idx.errs.length}`);
      if (!okIdx) errors.push(...idx.errs.map((e) => `${dir}/index: ${e}`));

      const chaptersDir = path.join(ROOT, "books", dir, "chapters");
      if (fs.existsSync(chaptersDir)) {
        const first = fs.readdirSync(chaptersDir).filter((f) => f.endsWith(".html")).sort()[0];
        if (first) {
          const ch = await navigate(`${base}/books/${enc}/chapters/${encodeURIComponent(first)}`, quick ? 500 : 900);
          const okCh = ch.errs.length === 0 && ch.textLen > 150;
          check(`首章 ${dir}/${first}`, okCh, `len=${ch.textLen} quiz=${ch.quizzes} errors=${ch.errs.length}`);
          if (!okCh) errors.push(...ch.errs.map((e) => `${dir}/${first}: ${e}`));
        }
      }
    }

    if (!quick) {
      // 互动测验：从0到1 第 1 课
      {
        const url = `${base}/books/${encodeURIComponent("从0到1-交互式教程")}/chapters/ch01-fangxiang.html`;
        await navigate(url);
        const r = await evalJs(`(() => {
          const q = document.querySelector('.quiz');
          if (!q) return {err: 'no quiz'};
          const ans = q.dataset.answer;
          q.querySelector('.opt[data-k="' + ans + '"]').click();
          return {
            answered: q.classList.contains('answered'),
            right: !!q.querySelector('.opt.right'),
            mark: q.querySelector('.mark')?.textContent || '',
            explainDisplay: getComputedStyle(q.querySelector('.explain')).display
          };
        })()`);
        check("小测点击与解析显示", r.answered && r.right && r.explainDisplay !== "none", JSON.stringify(r));
        await sleep(160);
        const retry = await evalJs(`(() => {
          const q = document.querySelector('.quiz');
          const b = q && q.querySelector('.ib-quiz-retry');
          if (!b) return {present: false};
          b.click();
          return {
            present: true,
            answered: q.classList.contains('answered'),
            disabled: [...q.querySelectorAll('.opt')].some(x => x.disabled),
            rightWrong: [...q.querySelectorAll('.opt')].some(x => x.classList.contains('right') || x.classList.contains('wrong')),
            remaining: !!q.querySelector('.ib-quiz-retry')
          };
        })()`);
        check("测验「重做本题」清除作答状态", retry.present && !retry.answered && !retry.disabled && !retry.rightWrong && !retry.remaining, JSON.stringify(retry));
      }

      // 手记保存与刷新恢复：随机漫步第 1 章（改造后新增 data-refit-note）
      {
        const url = `${base}/books/${encodeURIComponent("随机漫步的傻瓜-交互式教程")}/chapters/ch01-rich.html`;
        const r0 = await navigate(url);
        const hasNote = await evalJs(`!!document.querySelector('textarea[data-refit-note]')`);
        if (hasNote) {
          const token = "冒烟测试 · 手记 " + Date.now();
          await evalJs(`(() => {
            const ta = document.querySelector('textarea[data-refit-note]');
            ta.value = ${JSON.stringify(token)};
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          })()`);
          await sleep(800);
          const saved = await evalJs(`Object.keys(localStorage).filter(k => k.includes('voice-refit-note')).length`);
          await send("Page.reload", { ignoreCache: true });
          await sleep(1300);
          const restored = await evalJs(`document.querySelector('textarea[data-refit-note]')?.value || ''`);
          check("手记自动保存与刷新恢复", restored === token && saved > 0, `savedKeys=${saved}, restored=${restored === token}`);
          const quickToken = "旧书快速返回 · 最后几个字 " + Date.now();
          await evalJs(`(() => {
            const ta = document.querySelector('textarea[data-refit-note]');
            ta.focus();
            ta.value = ${JSON.stringify(quickToken)};
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          })()`);
          await sleep(80);
          await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
          await sleep(900);
          await navigate(url, 1000);
          const quickRestored = await evalJs(`document.querySelector('textarea[data-refit-note]')?.value || ''`);
          check("旧书手记输入后 80ms 返回书架仍保存最后修改", quickRestored === quickToken, `restored=${quickRestored === quickToken}`);
        } else {
          check("手记自动保存与刷新恢复", false, "未找到 data-refit-note 输入框");
        }
      }

      // 通识精读：8 章 8 题、定向反馈/提示、最近一次提交计分、重答回退、刷新与书架一致性、手记即时保存、滚动续读
      {
        const dir = "统计数字会撒谎-交互式教程";
        const url = `${base}/books/${encodeURIComponent(dir)}/index.html`;
        const key = "commons-stats-lies-progress";
        await navigate(url, 1000);
        await evalJs(`localStorage.removeItem('${key}'); localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); true`);
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        // 旧版记录（无 schema/attempts）与“done 含已答错章节”的历史不一致记录：加载时修正
        await evalJs(`localStorage.setItem('${key}', JSON.stringify({ done: ['ch1','ch2','ch3'], answers: { ch1: { choice: 0, correct: true }, ch2: { choice: 1, correct: false }, ch3: { choice: 2, correct: true } } })); true`);
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        const migrated = await evalJs(`(() => {
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return { chip: document.getElementById('progressChip')?.textContent || '', schema: state.schema, done: state.done || [], ch1: state.answers?.ch1, ch2: state.answers?.ch2, answer1: window.COMMONS_BOOK.chapters[0].answer };
        })()`);
        check("通识精读加载时迁移旧版正确进度并修正不一致记录", migrated.chip.includes("2 / 8") && migrated.schema === 3 && migrated.done.length === 2 && migrated.done.includes("ch1") && migrated.done.includes("ch3") && !migrated.done.includes("ch2") && migrated.ch1?.correct === true && migrated.ch1?.choice === migrated.answer1 && migrated.ch2 === undefined, JSON.stringify(migrated));
        await evalJs(`localStorage.removeItem('${key}'); true`);
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        const initial = await evalJs(`(() => {
          const q = window.COMMONS_BOOK.chapters[0];
          const wrongIndex = (q.answer + 1) % q.options.length;
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          form.querySelector('input[value="' + wrongIndex + '"]').click();
          form.requestSubmit();
          const fb = form.querySelector('.feedback').textContent;
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return {
            chapters: document.querySelectorAll('.chapter').length,
            checks: document.querySelectorAll('.quickcheck').length,
            deepDives: document.querySelectorAll('.deep-dive').length,
            boundaries: document.querySelectorAll('.boundary').length,
            deepFilled: [...document.querySelectorAll('.deep-dive p')].every(el => el.textContent.trim().length >= 80),
            boundaryFilled: [...document.querySelectorAll('.boundary p')].every(el => el.textContent.trim().length >= 30),
            chip: document.getElementById('progressChip')?.textContent || '',
            shelf: !!document.querySelector('[data-ib-shelf-link]'),
            wrong: {
              cls: form.className, feedback: fb,
              hasOptionFeedback: fb.includes(q.optionFeedback[wrongIndex]),
              hasHint: fb.includes(q.hint),
              explainHidden: form.querySelector('.explanation').hidden,
              explainBtnHidden: form.querySelector('.explain-btn').hidden
            },
            chipAfterWrong: document.getElementById('progressChip')?.textContent || '',
            saved: state.answers?.ch1 || null,
            done: state.done || [],
            wrongIndex
          };
        })()`);
        check("通识精读首屏：8 章 / 8 题 / 8 层深挖与边界 / 返回书架", initial.chapters === 8 && initial.checks === 8 && initial.deepDives === 8 && initial.boundaries === 8 && initial.deepFilled && initial.boundaryFilled && initial.shelf && initial.chip.includes("0 / 8"), JSON.stringify({ chapters: initial.chapters, checks: initial.checks, deepDives: initial.deepDives, boundaries: initial.boundaries, deepFilled: initial.deepFilled, boundaryFilled: initial.boundaryFilled, chip: initial.chip }));
        check("通识精读首次答错：定向反馈 + 章节提示，不直接给解析", initial.wrong.cls.includes("wrong") && initial.wrong.hasOptionFeedback && initial.wrong.hasHint && initial.wrong.explainHidden && initial.wrong.explainBtnHidden && initial.chipAfterWrong.includes("0 / 8"), JSON.stringify(initial.wrong));
        check("通识精读记录首次选择与提交次数", initial.saved && initial.saved.choice === initial.wrongIndex && initial.saved.correct === false && initial.saved.attempts === 1 && initial.saved.firstChoice === initial.wrongIndex && !initial.done.includes("ch1"), JSON.stringify(initial.saved));
        const secondWrong = await evalJs(`(() => {
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          form.requestSubmit();
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return { attempts: state.answers?.ch1?.attempts, explainBtnHidden: form.querySelector('.explain-btn').hidden, revealed: state.answers?.ch1?.revealed === true, explainHidden: form.querySelector('.explanation').hidden };
        })()`);
        check("通识精读再次答错：可查看解析但仍不泄露解析", secondWrong.attempts === 2 && secondWrong.explainBtnHidden === false && secondWrong.revealed === false && secondWrong.explainHidden === true, JSON.stringify(secondWrong));
        const revealed = await evalJs(`(() => {
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          form.querySelector('.explain-btn').click();
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          const box = form.querySelector('.explanation');
          return { hidden: box.hidden, text: box.textContent, revealed: state.answers?.ch1?.revealed === true, btnHidden: form.querySelector('.explain-btn').hidden };
        })()`);
        check("通识精读点击查看解析后展示完整推理并持久化", !revealed.hidden && revealed.text.includes("解析：") && revealed.revealed && revealed.btnHidden, JSON.stringify({ hidden: revealed.hidden, len: revealed.text.length }));
        const passed = await evalJs(`(() => {
          const q = window.COMMONS_BOOK.chapters[0];
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          form.querySelector('input[value="' + q.answer + '"]').click();
          form.requestSubmit();
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return {
            feedback: form.querySelector('.feedback').textContent,
            cls: form.className,
            chip: document.getElementById('progressChip')?.textContent || '',
            stored: state,
            tocDone: document.querySelector('.toc a[data-toc="ch1"]')?.classList.contains('done'),
            mastery: document.getElementById('masteryNote')?.textContent || '',
            explainHidden: form.querySelector('.explanation').hidden
          };
        })()`);
        check("通识精读答对记进度并持久化（含首次选择/提交次数）", passed.cls.includes("correct") && passed.feedback.includes("答对了") && passed.chip.includes("1 / 8") && passed.tocDone && (passed.stored.done || []).includes("ch1") && passed.stored.answers?.ch1?.correct === true && passed.stored.answers?.ch1?.attempts === 3 && passed.stored.answers?.ch1?.firstChoice === initial.wrongIndex && passed.mastery.includes("首次提交答对 0 题") && passed.explainHidden, JSON.stringify({ chip: passed.chip, answer: passed.stored.answers?.ch1, mastery: passed.mastery }));
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        const restoredQuiz = await evalJs(`(() => {
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          return {
            correct: form.classList.contains("correct"),
            disabled: [...form.querySelectorAll('input[type="radio"]')].every(x => x.disabled),
            chip: document.getElementById('progressChip')?.textContent || '',
            feedback: form.querySelector('.feedback').textContent
          };
        })()`);
        check("通识精读刷新后恢复作答与进度", restoredQuiz.correct && restoredQuiz.disabled && restoredQuiz.chip.includes("1 / 8") && restoredQuiz.feedback.includes("答对了"), JSON.stringify(restoredQuiz));

        // 八题全对 → 重做第 1 题答错 → 进度应回退且书架同步
        const allDone = await evalJs(`(() => {
          for (let i = 1; i < 8; i++) {
            const q = window.COMMONS_BOOK.chapters[i];
            const f = document.querySelector('.quickcheck[data-chapter="' + q.id + '"]');
            f.querySelector('input[value="' + q.answer + '"]').click();
            f.requestSubmit();
          }
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return { chip: document.getElementById('progressChip')?.textContent || '', done: state.done || [] };
        })()`);
        check("通识精读八题全对显示全部理解", allDone.chip.includes("全部理解") && allDone.done.length === 8, JSON.stringify(allDone));
        await navigate(`${base}/index.html`, 1000);
        const shelfAll = await evalJs(`(() => {
          const card = [...document.querySelectorAll('#bookGrid .card')].find(a => a.querySelector('h2')?.textContent.includes('统计数字会撒谎'));
          return { count: card?.querySelector('.ch-count')?.textContent || '', foot: card?.querySelector('.card-foot')?.textContent || '', complete: card?.querySelector('.card-foot')?.classList.contains('complete') || false };
        })()`);
        check("通识精读全对时书架显示已完成", shelfAll.count.includes("已理解 8 / 8") && shelfAll.foot.includes("已完成") && shelfAll.complete, JSON.stringify(shelfAll));
        await navigate(url, 1000);
        const retakeWrong = await evalJs(`(() => {
          const q = window.COMMONS_BOOK.chapters[0];
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          form.querySelector('.retry-btn').click();
          const afterResetChip = document.getElementById('progressChip')?.textContent || '';
          const wrongIndex = (q.answer + 1) % q.options.length;
          form.querySelector('input[value="' + wrongIndex + '"]').click();
          form.requestSubmit();
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          return {
            chip: document.getElementById('progressChip')?.textContent || '',
            afterResetChip,
            cls: form.className,
            done: state.done || [],
            correct: state.answers?.ch1?.correct,
            attempts: state.answers?.ch1?.attempts,
            tocDone: document.querySelector('.toc a[data-toc="ch1"]')?.classList.contains('done')
          };
        })()`);
        check("通识精读重答草稿不改进度，重答答错后回退为 7 / 8", retakeWrong.afterResetChip.includes("全部理解") && retakeWrong.chip.includes("7 / 8") && !retakeWrong.chip.includes("全部") && retakeWrong.correct === false && retakeWrong.attempts === 4 && !retakeWrong.done.includes("ch1") && !retakeWrong.tocDone, JSON.stringify(retakeWrong));
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        const restoredWrong = await evalJs(`(() => {
          const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
          return { wrong: form.classList.contains("wrong"), correct: form.classList.contains("correct"), chip: document.getElementById('progressChip')?.textContent || '' };
        })()`);
        check("通识精读刷新后仍为最近一次答错（不回到全部理解）", restoredWrong.wrong && !restoredWrong.correct && restoredWrong.chip.includes("7 / 8"), JSON.stringify(restoredWrong));
        await navigate(`${base}/index.html`, 1000);
        const shelfPartial = await evalJs(`(() => {
          const card = [...document.querySelectorAll('#bookGrid .card')].find(a => a.querySelector('h2')?.textContent.includes('统计数字会撒谎'));
          return { count: card?.querySelector('.ch-count')?.textContent || '', foot: card?.querySelector('.card-foot')?.textContent || '', complete: card?.querySelector('.card-foot')?.classList.contains('complete') || false };
        })()`);
        check("通识精读重答答错后书架进度同步为 7 / 8", shelfPartial.count.includes("已理解 7 / 8") && !shelfPartial.complete && shelfPartial.foot.includes("继续学习"), JSON.stringify(shelfPartial));

        // 手记：正常防抖、80ms 内快速返回、失焦、清空后返回
        await navigate(url, 900);
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-refit-note-clear]').click(); return true; })()`);
        const noteToken = "通识精读手记第一版 " + Date.now();
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.focus(); ta.value = ${JSON.stringify(noteToken)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await sleep(550);
        await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
        await sleep(900);
        await navigate(url, 900);
        const noteRestored = await evalJs(`document.querySelector('textarea[data-refit-note]')?.value || ''`);
        check("通识精读手记正常防抖保存并在返回后恢复", noteRestored === noteToken, `restored=${noteRestored === noteToken}`);
        const noteToken2 = "通识精读手记第二版-最后几个字 " + Date.now();
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.focus(); ta.value = ${JSON.stringify(noteToken2)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await sleep(80);
        await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
        await sleep(900);
        await navigate(url, 900);
        const noteRestored2 = await evalJs(`document.querySelector('textarea[data-refit-note]')?.value || ''`);
        check("通识精读手记输入后 80ms 返回书架仍保存最后修改", noteRestored2 === noteToken2, `restored=${noteRestored2 === noteToken2}`);
        // 真实点击书架链接后，无头浏览器会丢失页面焦点；重新开启焦点模拟以验证 blur/focusout 路径。
        await send("Emulation.setFocusEmulationEnabled", { enabled: false });
        await send("Emulation.setFocusEmulationEnabled", { enabled: true });
        await sleep(100);
        const noteToken3 = "通识精读手记失焦立即保存 " + Date.now();
        const blurSave = await evalJs(`(async () => {
          const ta = document.querySelector('textarea[data-refit-note]');
          ta.focus();
          ta.value = ${JSON.stringify(noteToken3)};
          ta.dispatchEvent(new Event('input', { bubbles: true }));
          ta.blur();
          await new Promise(r => setTimeout(r, 40));
          return { stored: localStorage.getItem(window.VoiceNotes.keyOf(ta)) };
        })()`);
        check("通识精读手记失焦立即落盘（不等防抖）", blurSave.stored === noteToken3, `saved=${blurSave.stored === noteToken3}`);
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.value = ${JSON.stringify(noteToken3 + " 清空前")}; ta.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-refit-note-clear]').click(); return true; })()`);
        await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
        await sleep(900);
        await navigate(url, 900);
        const afterClear = await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); return { value: ta.value, stored: localStorage.getItem(window.VoiceNotes.keyOf(ta)) }; })()`);
        await sleep(600);
        const afterClearLater = await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); return { value: ta.value, stored: localStorage.getItem(window.VoiceNotes.keyOf(ta)) }; })()`);
        check("通识精读手记清空后立即返回不会复活", afterClear.value === '' && afterClear.stored === null && afterClearLater.stored === null && afterClearLater.value === '', JSON.stringify({ afterClear, afterClearLater }));

        // 继续阅读：纯滚动 / 点目录后再滚 / 滚到手记
        await evalJs(`localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); window.scrollTo(0, 0); true`);
        await sleep(500);
        await evalJs(`document.getElementById('ch8').scrollIntoView({ behavior: 'instant', block: 'start' }); true`);
        await sleep(700);
        const read4 = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读直接滚到第 8 章：续读记录写入 #ch8 与章节名", !!read4 && read4.relativeHref.endsWith("#ch8") && String(read4.chapterTitle).includes("第 8 章"), JSON.stringify(read4 && { href: read4.relativeHref, title: read4.chapterTitle }));
        await navigate(`${base}/index.html`, 1000);
        const cont4 = await evalJs(`(() => { const b = document.getElementById('continueBtn'); return { href: b.getAttribute('href'), text: b.textContent, display: b.style.display }; })()`);
        check("书架继续阅读指向第 8 章锚点", cont4.display !== "none" && String(cont4.href).endsWith("#ch8") && cont4.text.includes("第 8 章"), JSON.stringify(cont4));

        await navigate(url, 900);
        await evalJs(`localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); window.scrollTo(0, 0); true`);
        await sleep(400);
        await evalJs(`document.querySelector('.toc a[data-toc="ch2"]').click(); true`);
        await sleep(1500);
        const read2 = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读点击目录第 2 章：续读记录写入 #ch2", !!read2 && read2.relativeHref.endsWith("#ch2") && String(read2.chapterTitle).includes("第 2 章"), JSON.stringify(read2 && { href: read2.relativeHref, title: read2.chapterTitle }));
        await evalJs(`document.getElementById('ch8').scrollIntoView({ behavior: 'instant', block: 'start' }); true`);
        await sleep(800);
        const read4b = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读点第 2 章后再滚到第 8 章：续读更新为 #ch8", !!read4b && read4b.relativeHref.endsWith("#ch8") && String(read4b.chapterTitle).includes("第 8 章"), JSON.stringify(read4b && { href: read4b.relativeHref, title: read4b.chapterTitle }));
        await evalJs(`document.getElementById('notes').scrollIntoView({ behavior: 'instant', block: 'start' }); true`);
        await sleep(800);
        const readNotes = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读滚到手记区：续读记录写入 #notes 与手记标题", !!readNotes && readNotes.relativeHref.endsWith("#notes") && readNotes.chapterTitle === "合上书写三句话", JSON.stringify(readNotes && { href: readNotes.relativeHref, title: readNotes.chapterTitle }));
        await navigate(`${base}/index.html`, 1000);
        const contNotes = await evalJs(`(() => { const b = document.getElementById('continueBtn'); return { href: b.getAttribute('href'), text: b.textContent }; })()`);
        check("书架继续阅读可定位到手记区", String(contNotes.href).endsWith("#notes") && contNotes.text.includes("合上书写三句话"), JSON.stringify(contNotes));

        await navigate(url, 900);
        const themeResult = await evalJs(`(() => {
          const before = document.documentElement.getAttribute('data-ib-theme');
          document.getElementById('themeToggle').click();
          const after = document.documentElement.getAttribute('data-ib-theme');
          return { before, after, stored: localStorage.getItem('ib-theme'), label: document.getElementById('themeToggle').textContent };
        })()`);
        check("通识精读夜读切换并写回全局主题", themeResult.before !== themeResult.after && themeResult.stored === themeResult.after, JSON.stringify(themeResult));
      }

      // 三本单页应用深链
      {
        const r1 = await navigate(`${base}/books/${encodeURIComponent("统计学习方法-交互式教程")}/index.html#/ch/1`, 1600);
        check("统计学习方法 · 第 1 章路由", r1.errs.length === 0 && r1.textLen > 800, `len=${r1.textLen} errors=${r1.errs.length}`);
        if (r1.errs.length) errors.push(...r1.errs.map((e) => "统计:#/ch/1 " + e));
        const r2 = await navigate(`${base}/books/${encodeURIComponent("非暴力沟通-交互式教程")}/index.html#lab/1`, 1600);
        check("非暴力沟通 · 第 1 站路由", r2.errs.length === 0 && r2.textLen > 500, `len=${r2.textLen} errors=${r2.errs.length}`);
        if (r2.errs.length) errors.push(...r2.errs.map((e) => "NVC:#lab/1 " + e));
        const r3 = await navigate(`${base}/books/${encodeURIComponent("大问题-交互式教程")}/index.html`, 1600);
        check("大问题 · 首页加载", r3.errs.length === 0 && r3.textLen > 500, `len=${r3.textLen} errors=${r3.errs.length}`);
        if (r3.errs.length) errors.push(...r3.errs.map((e) => "大问题: " + e));
      }

      /* ================= 全站体验升级专项回归 ================= */
      const drainErrors = (label) => {
        const errs = pendingErrors.splice(0);
        if (errs.length) errors.push(...errs.map((e) => label + ": " + e));
        return errs;
      };
      const setViewport = async (width, height, mobile) => {
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: !!mobile });
        await send("Emulation.setTouchEmulationEnabled", { enabled: !!mobile, maxTouchPoints: 1 });
        await sleep(180);
      };

      // 全新状态：书架检索 / 夜读同步 / 导航闭环
      await navigate(`${base}/index.html`, 900);
      await evalJs(`localStorage.clear(); true`);
      await navigate(`${base}/index.html`, 900);

      const runSearch = (term) => evalJs(`(() => {
        const el = document.getElementById('searchInput');
        el.value = ${JSON.stringify(term)};
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return {
          names: [...document.querySelectorAll('#bookGrid .card h2')].map(x => x.textContent.trim()),
          authors: [...document.querySelectorAll('#bookGrid .card-author')].map(x => x.textContent.trim())
        };
      })()`);
      for (const [term, expected] of [["黄仁宇", "《万历十五年》"], ["彼得·蒂尔", "《从0到1》"], ["拉姆·查兰", "《财富的代数》"]]) {
        const rr = await runSearch(term);
        check(`作者/别名检索：${term}`, rr.names.includes(expected), `结果=${rr.names.slice(0, 4).join("、")}`);
      }
      await runSearch("");

      await evalJs(`(() => {
        if (document.documentElement.getAttribute('data-theme') !== 'dark') document.getElementById('themeBtn').click();
        return true;
      })()`);
      await sleep(150);
      const rootNight = await evalJs(`({ theme: document.documentElement.getAttribute('data-theme'), token: localStorage.getItem('ib-theme') })`);
      check("总书架切换夜读", rootNight.theme === "dark" && rootNight.token === "dark", JSON.stringify(rootNight));

      const fromZero = "从0到1-交互式教程";
      let rr = await navigate(`${base}/books/${encodeURIComponent(fromZero)}/chapters/ch01-fangxiang.html`, 900);
      const stdNight = await evalJs(`(() => {
        const raw = localStorage.getItem('zero-theme');
        let local = raw; try { local = JSON.parse(raw); } catch (_) {}
        return { theme: document.documentElement.getAttribute('data-theme'), ib: document.documentElement.getAttribute('data-ib-theme'), token: localStorage.getItem('ib-theme'), local };
      })()`);
      check("夜读同步：标准分章书无闪白", rr.errs.length === 0 && stdNight.theme === "night" && stdNight.ib === "dark" && stdNight.token === "dark" && stdNight.local === "night", JSON.stringify(stdNight));

      for (const [name, hash] of [["统计学习方法-交互式教程", "#/ch/1"], ["非暴力沟通-交互式教程", "#lab/1"], ["大问题-交互式教程", ""]]) {
        const sr = await navigate(`${base}/books/${encodeURIComponent(name)}/index.html${hash}`, 1500);
        const info = await evalJs(`({ theme: document.documentElement.getAttribute('data-theme'), ib: document.documentElement.getAttribute('data-ib-theme'), token: localStorage.getItem('ib-theme') })`);
        check(`夜读同步：${name}`, sr.errs.length === 0 && info.theme === "dark" && info.ib === "dark" && info.token === "dark", JSON.stringify(info));
      }

      await navigate(`${base}/books/${encodeURIComponent(fromZero)}/chapters/ch01-fangxiang.html`, 900);
      await evalJs(`document.querySelector('[data-theme-toggle]').click(); true`);
      await sleep(180);
      const toggled = await evalJs(`({ theme: document.documentElement.getAttribute('data-theme'), token: localStorage.getItem('ib-theme') })`);
      await navigate(`${base}/index.html`, 900);
      const backLight = await evalJs(`({ theme: document.documentElement.getAttribute('data-theme'), token: localStorage.getItem('ib-theme') })`);
      check("书内切换日间回传总书架", toggled.theme === "paper" && toggled.token === "light" && backLight.theme === "light" && backLight.token === "light", `${JSON.stringify(toggled)} -> ${JSON.stringify(backLight)}`);

      // 章节级继续阅读：SPA Hash 深链也需精准回到具体章节
      await navigate(`${base}/books/${encodeURIComponent("统计学习方法-交互式教程")}/index.html#/ch/1`, 1500);
      await navigate(`${base}/index.html`, 900);
      const continueInfo = await evalJs(`(() => {
        const a = document.getElementById('continueBtn');
        return { text: a.textContent, href: a.getAttribute('href') || '', shown: getComputedStyle(a).display !== 'none' };
      })()`);
      check("继续阅读直达具体章节（含单页 Hash 应用）", continueInfo.shown && continueInfo.text.includes("统计学习方法") && continueInfo.text.includes("第 01 章") && continueInfo.href.endsWith("#/ch/1"), JSON.stringify(continueInfo));

      // 390×844 移动端：全库目录 + 首章（含快车道）：返回入口与横向溢出
      await setViewport(390, 844, true);
      const allBookDirs = (await fsp.readdir(path.join(ROOT, "books"), { withFileTypes: true }))
        .filter((d) => d.isDirectory()).map((d) => d.name).sort();
      const overflowPages = [];
      const missingShelf = [];
      const wrongShelf = [];
      let mobilePagesChecked = 0;
      for (const dir of allBookDirs) {
        const rels = ["index.html"];
        const cdir = path.join(ROOT, "books", dir, "chapters");
        if (fs.existsSync(cdir)) {
          const first = fs.readdirSync(cdir).filter((f) => f.endsWith(".html")).sort()[0];
          if (first) rels.push("chapters/" + first);
        }
        for (const rel of rels) {
          const url = `${base}/books/${encodeURIComponent(dir)}/${rel.split("/").map(encodeURIComponent).join("/")}`;
          const nr = await navigate(url, 430);
          if (nr.errs.length) errors.push(...nr.errs.map((e) => `mobile ${dir}/${rel}: ${e}`));
          const info = await evalJs(`(() => {
            const a = document.querySelector('[data-ib-shelf-link]');
            return {
              overflow: document.documentElement.scrollWidth - window.innerWidth,
              shelf: !!a,
              href: a ? new URL(a.getAttribute('href'), location.href).href : ''
            };
          })()`);
          mobilePagesChecked++;
          if (info.overflow > 0) overflowPages.push(`${dir}/${rel} (+${info.overflow}px)`);
          if (!info.shelf) missingShelf.push(`${dir}/${rel}`);
          else if (info.href.split("#")[0] !== `${base}/index.html`) wrongShelf.push(`${dir}/${rel} -> ${info.href}`);
        }
      }
      check("390px 视口全库目录与首章无横向溢出", overflowPages.length === 0, overflowPages.length ? overflowPages.slice(0, 8).join("; ") : `checked ${mobilePagesChecked} pages`);
      check(`${totalBooks} 本书目录与章节均有返回总书架入口`, missingShelf.length === 0 && wrongShelf.length === 0, `missing=${missingShelf.slice(0, 4).join(",")} wrong=${wrongShelf.slice(0, 2).join(",")}`);

      await navigate(`${base}/books/${encodeURIComponent(fromZero)}/chapters/ch01-fangxiang.html`, 800);
      const mobileStyle = await evalJs(`(() => {
        const range = document.querySelector('input[type="range"]');
        const ta = document.querySelector('textarea');
        const opt = [...document.querySelectorAll('.opt')].find(e => e.getBoundingClientRect().height > 0);
        const pager = [...document.querySelectorAll('.pager a')].find(e => e.getBoundingClientRect().height > 0);
        return {
          rangeHeight: range ? Math.round(range.getBoundingClientRect().height) : 0,
          rangeTouchAction: range ? getComputedStyle(range).touchAction : '',
          textareaFont: ta ? parseFloat(getComputedStyle(ta).fontSize) : 0,
          optHeight: opt ? Math.round(opt.getBoundingClientRect().height) : 0,
          pagerHeight: pager ? Math.round(pager.getBoundingClientRect().height) : 0
        };
      })()`);
      check("移动端滑杆热区 / 输入字号 / 44px 触控目标", mobileStyle.rangeHeight >= 38 && mobileStyle.rangeTouchAction.includes("pan-y") && mobileStyle.textareaFont >= 16 && (!mobileStyle.optHeight || mobileStyle.optHeight >= 44) && (!mobileStyle.pagerHeight || mobileStyle.pagerHeight >= 44), JSON.stringify(mobileStyle));

      // 画布专项：涌现 CGP 与生命进化的跃升时间轴在触屏下可点选且不撑破 390px
      await navigate(`${base}/books/${encodeURIComponent("涌现-交互式教程")}/chapters/ch06-cgp.html`, 900);
      const cgpMobile = await evalJs(`(() => {
        const cv = document.querySelector('canvas');
        if (!cv) return { found: false };
        const r = cv.getBoundingClientRect();
        const p = { bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.45 };
        cv.dispatchEvent(new PointerEvent('pointerdown', p));
        cv.dispatchEvent(new PointerEvent('pointermove', p));
        cv.dispatchEvent(new MouseEvent('click', p));
        return { found: true, touch: getComputedStyle(cv).touchAction, overflow: document.documentElement.scrollWidth - window.innerWidth, width: Math.round(r.width) };
      })()`);
      check("涌现 CGP 画布触屏点选与窄屏适配", cgpMobile.found && cgpMobile.touch.includes("pan-y") && cgpMobile.overflow <= 0 && cgpMobile.width <= 390, JSON.stringify(cgpMobile));

      await navigate(`${base}/books/${encodeURIComponent("生命进化的跃升-交互式教程")}/index.html`, 900);
      const lifeMobile = await evalJs(`(() => {
        const cv = document.getElementById('coreSample');
        const now = document.getElementById('coreNow');
        if (!cv) return { found: false };
        const r = cv.getBoundingClientRect();
        const p = { bubbles: true, pointerType: 'touch', clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.5 };
        cv.dispatchEvent(new PointerEvent('pointerdown', p));
        return { found: true, touch: getComputedStyle(cv).touchAction, overflow: document.documentElement.scrollWidth - window.innerWidth, now: now ? now.textContent : '', width: Math.round(r.width) };
      })()`);
      check("生命进化的跃升时间轴触屏高亮与读数", lifeMobile.found && lifeMobile.touch.includes("pan-y") && lifeMobile.overflow <= 0 && lifeMobile.now.includes("● 第") && lifeMobile.width <= 390, JSON.stringify(lifeMobile));

      // voice-notes：不同 URL 前缀同键、旧键迁移、self-check 刷新恢复
      await setViewport(1366, 920, false);
      await navigate(`${base}/index.html`, 800);
      await evalJs(`localStorage.clear(); true`);
      const noteToken = "前缀同步手记 " + Date.now();
      const rwDir = "随机漫步的傻瓜-交互式教程";
      const rel = "chapters/ch01-rich.html";
      const encDir = encodeURIComponent(rwDir);
      let nr = await navigate(`${base}/books/${encDir}/${rel}`, 900);
      await evalJs(`(() => {
        const ta = document.querySelector('textarea[data-refit-note]');
        ta.value = ${JSON.stringify(noteToken)};
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      })()`);
      await sleep(800);
      const noteA = await evalJs(`(() => {
        const ta = document.querySelector('textarea[data-refit-note]');
        const key = VoiceNotes.keyOf(ta);
        return { key, logical: VoiceNotes.logicalPath(), stored: localStorage.getItem(key) };
      })()`);
      check("voice-notes 使用规范化 books 相对路径键", nr.errs.length === 0 && noteA.key.startsWith(`voice-refit-note:books/${rwDir}/${rel}:`) && noteA.logical === `books/${rwDir}/${rel}` && noteA.stored === noteToken, noteA.key);

      nr = await navigate(`${base}/interactive-books/books/${encDir}/${rel}`, 900);
      const noteB = await evalJs(`(() => {
        const ta = document.querySelector('textarea[data-refit-note]');
        return { key: VoiceNotes.keyOf(ta), value: ta.value, logical: VoiceNotes.logicalPath() };
      })()`);
      check("不同 URL 路径前缀下手记键一致且内容恢复", nr.errs.length === 0 && noteB.key === noteA.key && noteB.value === noteToken && noteB.logical === `books/${rwDir}/${rel}`, `keySame=${noteB.key === noteA.key}, restored=${noteB.value === noteToken}`);

      await evalJs(`(() => {
        const ta = document.querySelector('textarea[data-refit-note]');
        const id = ta.getAttribute('data-refit-note') || ta.id;
        localStorage.removeItem(VoiceNotes.keyOf(ta));
        const legacy = 'voice-refit-note:' + location.pathname + ':' + id;
        localStorage.setItem(legacy, '旧版兼容手记');
        return legacy;
      })()`);
      await send("Page.reload", { ignoreCache: true });
      await sleep(1300);
      const legacyNote = await evalJs(`(() => {
        const ta = document.querySelector('textarea[data-refit-note]');
        const key = VoiceNotes.keyOf(ta);
        const legacy = 'voice-refit-note:' + location.pathname + ':' + (ta.getAttribute('data-refit-note') || ta.id);
        return { value: ta.value, newVal: localStorage.getItem(key), legacyStill: localStorage.getItem(legacy) };
      })()`);
      check("旧版 location.pathname 键自动迁移", legacyNote.value === "旧版兼容手记" && legacyNote.newVal === "旧版兼容手记" && legacyNote.legacyStill === "旧版兼容手记", JSON.stringify(legacyNote));

      // 自检复选框位于 8 本商业/社科书的 72 个章节中，改用含复选框的章节验证。
      await navigate(`${base}/books/${encodeURIComponent(fromZero)}/chapters/ch01-fangxiang.html`, 900);
      const selfBefore = await evalJs(`(() => {
        const box = document.querySelector('.self-check input[type="checkbox"]');
        if (!box) return { found: false };
        box.click();
        const idx = [...document.querySelectorAll('.self-check input[type="checkbox"]')].indexOf(box);
        const key = VoiceNotes.selfCheckKey(idx);
        return { found: true, checked: box.checked, idx, key, val: localStorage.getItem(key) };
      })()`);
      await send("Page.reload", { ignoreCache: true });
      await sleep(1300);
      const selfAfter = await evalJs(`(() => {
        const box = document.querySelector('.self-check input[type="checkbox"]');
        if (!box) return { found: false };
        const idx = [...document.querySelectorAll('.self-check input[type="checkbox"]')].indexOf(box);
        const key = VoiceNotes.selfCheckKey(idx);
        return { found: true, checked: box.checked, key, val: localStorage.getItem(key) };
      })()`);
      check("章末 .self-check 按页码与序号持久化并刷新恢复", selfBefore.found && selfBefore.checked && selfAfter.found && selfAfter.checked && selfAfter.val === "1" && selfBefore.key === selfAfter.key, `${selfBefore.key || ""} -> ${selfAfter.val || ""}`);

      // 白名单备份 / 恢复模式 / 跨设备口令 / QR / 手记聚合 Markdown / 离线缓存
      await navigate(`${base}/index.html`, 900);
      await evalJs(`localStorage.clear(); true`);
      const seedDir = fromZero;
      const refitKey = `voice-refit-note:books/${seedDir}/chapters/ch01-fangxiang.html:ch01-note`;
      const seed = {
        "ib-theme": "light",
        "ib-last-book": seedDir,
        "ib-last-read": JSON.stringify({ dir: seedDir, bookName: "从0到1", chapterTitle: "第 01 课", relativeHref: `books/${seedDir}/chapters/ch01-fangxiang.html`, updatedAt: new Date().toISOString() }),
        "zero-progress": JSON.stringify({ ch01: 1, ch02: 1 }),
        [refitKey]: "冒烟手记 Alpha",
        "wanli-notes": JSON.stringify({ "ch01-note": "旧版手记 Beta" }),
        "nvc-v2-state": JSON.stringify({ version: 2, note: "NVC 冒烟手记 Gamma", cards: [{ id: "card-1", title: "测试卡", tag: "练习", text: "对话卡片 Epsilon", source: "第 1 站" }] }),
        "bq-studio-state": JSON.stringify({ notes: { q1: "哲学手记 Delta" } }),
        [`voice-selfcheck:books/${seedDir}/chapters/ch01-fangxiang.html:0`]: "1",
        "other-app-secret": "must-not-export",
        "unrelated-token": "keep-me",
        "not-ib-data": "keep-me-too"
      };
      const seedKeys = Object.keys(seed).filter((k) => !["other-app-secret", "unrelated-token", "not-ib-data"].includes(k));
      await evalJs(`(() => { const d = ${JSON.stringify(seed)}; Object.keys(d).forEach(k => localStorage.setItem(k, d[k])); return true; })()`);
      await navigate(`${base}/index.html`, 900);

      const exportRes = await evalJs(`(async () => {
        let blob = null;
        const orig = URL.createObjectURL;
        URL.createObjectURL = function (b) { blob = b; return orig.call(URL, b); };
        document.getElementById('exportBtn').click();
        await new Promise(r => setTimeout(r, 80));
        URL.createObjectURL = orig;
        if (!blob) return null;
        const payload = JSON.parse(await blob.text());
        return {
          keys: Object.keys(payload.data),
          allAllowed: Object.keys(payload.data).every(k => IBExperiment.isAllowedKey(k)),
          hasForeign: Object.keys(payload.data).some(k => ['other-app-secret', 'unrelated-token', 'not-ib-data'].includes(k)),
          allExpected: ${JSON.stringify(seedKeys)}.every(k => Object.prototype.hasOwnProperty.call(payload.data, k))
        };
      })()`);
      check("备份导出仅包含白名单键", exportRes && exportRes.allAllowed && !exportRes.hasForeign && exportRes.allExpected, exportRes ? `keys=${exportRes.keys.length}` : "no blob");

      const modePreview = await evalJs(`(() => {
        const imp = { 'ib-last-read': '{"dir":"x"}', 'voice-refit-note:new': 'new', 'other-app-secret': 'z' };
        const exp = IBExperiment;
        return { merge: exp.previewImport(imp, 'merge'), overwrite: exp.previewImport(imp, 'overwrite') };
      })()`);
      check("合并 / 覆盖恢复预览记录数准确", modePreview.merge.keys.length === 2 && modePreview.merge.removed === 0 && modePreview.overwrite.keys.length === 2 && modePreview.overwrite.removed > 0 && modePreview.overwrite.affected >= modePreview.overwrite.keys.length, `merge=${modePreview.merge.affected}, overwrite=${modePreview.overwrite.affected}`);

      const syncRes = await evalJs(`(async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        document.getElementById('backupBtn').click();
        await wait(80);
        document.getElementById('syncExportBtn').click();
        for (let i = 0; i < 40 && !document.getElementById('syncText').value; i++) await wait(50);
        const token = document.getElementById('syncText').value;
        const decoded = await IBExperiment.decodeSyncToken(token);
        const origZero = localStorage.getItem('zero-progress');
        const origNote = localStorage.getItem(${JSON.stringify(refitKey)});
        localStorage.removeItem('zero-progress');
        localStorage.setItem(${JSON.stringify(refitKey)}, 'changed');
        document.getElementById('syncRestoreBtn').click();
        await wait(240);
        return {
          token, decodedKeys: Object.keys(decoded.data || {}).length,
          hasForeign: decoded.data && Object.prototype.hasOwnProperty.call(decoded.data, 'other-app-secret'),
          restoredZero: localStorage.getItem('zero-progress') === origZero,
          restoredNote: localStorage.getItem(${JSON.stringify(refitKey)}) === origNote,
          foreignKept: localStorage.getItem('other-app-secret') === 'must-not-export',
          status: document.getElementById('backupStatus').textContent
        };
      })()`);
      check("跨设备接力同步口令（gzip）生成与合并恢复", syncRes.token.startsWith("IB1.") && syncRes.decodedKeys >= 8 && !syncRes.hasForeign && syncRes.restoredZero && syncRes.restoredNote && syncRes.foreignKept, syncRes.status);

      const plainToken = await evalJs(`(async () => {
        const exp = IBExperiment;
        const token = await exp.encodeSyncToken({ app: 'interactive-books', version: 2, kind: 'test', data: { 'ib-theme': 'dark' } }, false);
        const parsed = await exp.decodeSyncToken(token);
        return { token, prefix: token.slice(0, 4), ok: parsed.data && parsed.data['ib-theme'] === 'dark' };
      })()`);
      check("不支持 gzip 时降级 UTF-8 Base64 口令", plainToken.prefix === "IB0." && plainToken.ok, plainToken.prefix);

      const qrRes = await evalJs(`(async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        document.getElementById('backupBtn').click();
        await wait(80);
        document.getElementById('syncText').value = '';
        document.getElementById('progressQrBtn').click();
        for (let i = 0; i < 80 && !document.querySelector('#qrWrap svg'); i++) await wait(50);
        return {
          hasSvg: !!document.querySelector('#qrWrap svg'),
          token: document.getElementById('syncText').value,
          status: document.getElementById('backupStatus').textContent
        };
      })()`);
      check("仅阅读进度生成离线 SVG 二维码", qrRes.hasSvg && qrRes.token.startsWith("IB1.") && qrRes.status.includes("进度"), qrRes.status);

      await navigate(`${base}/index.html#sync=${encodeURIComponent(qrRes.token)}`, 1300);
      const hashPrompt = await evalJs(`({ open: document.getElementById('backupDialog').open, status: document.getElementById('backupStatus').textContent, hash: location.hash })`);
      check("扫码 #sync 打开即提示是否合并进度", hashPrompt.open && hashPrompt.status.includes("跨设备") && hashPrompt.hash.startsWith("#sync="), hashPrompt.status.slice(0, 70));
      await evalJs(`document.getElementById('syncRestoreBtn').click(); true`);
      await sleep(350);
      const afterHash = await evalJs(`({ hash: location.hash, zero: !!localStorage.getItem('zero-progress'), progressToken: localStorage.getItem('ib-theme'), foreign: localStorage.getItem('other-app-secret') })`);
      check("从 #sync 导入后立即清除 URL hash", afterHash.hash === "" && afterHash.zero && afterHash.foreign === "must-not-export", JSON.stringify(afterHash));

      await navigate(`${base}/index.html`, 900);
      const notesRes = await evalJs(`(async () => {
        const wait = (ms) => new Promise(r => setTimeout(r, ms));
        document.getElementById('notesBtn').click();
        for (let i = 0; i < 50 && document.getElementById('notesBody').textContent.includes('正在汇总'); i++) await wait(80);
        await wait(300);
        const body = document.getElementById('notesBody');
        return {
          open: document.getElementById('notesDrawer').classList.contains('open'),
          badge: document.getElementById('notesCount').textContent,
          text: body.textContent,
          links: [...body.querySelectorAll('.note-entry-open')].map(a => a.getAttribute('href') || '')
        };
      })()`);
      const noteTexts = ["冒烟手记 Alpha", "旧版手记 Beta", "NVC 冒烟手记 Gamma", "对话卡片 Epsilon", "哲学手记 Delta"];
      check("「我的手记」聚合多书多来源并直达原章节", notesRes.open && notesRes.badge !== "0" && noteTexts.every((t) => notesRes.text.includes(t)) && notesRes.links.some((h) => h.includes("chapters/ch01-fangxiang.html")), `badge=${notesRes.badge}, links=${notesRes.links.length}`);

      const mdRes = await evalJs(`(async () => {
        let blob = null;
        const orig = URL.createObjectURL;
        URL.createObjectURL = function (b) { blob = b; return orig.call(URL, b); };
        document.getElementById('exportNotesBtn').click();
        for (let i = 0; i < 80 && !blob; i++) await new Promise(r => setTimeout(r, 80));
        URL.createObjectURL = orig;
        return blob ? await blob.text() : '';
      })()`);
      check("手记 Markdown 导出按书名→章节→内容排版", mdRes.includes("# 交互式书房 · 我的手记") && mdRes.includes("## 《从0到1》") && mdRes.includes("## 《万历十五年》") && mdRes.includes("## 《非暴力沟通》") && mdRes.includes("## 《大问题》") && mdRes.includes("冒烟手记 Alpha") && !mdRes.includes("other-app-secret"), `length=${mdRes.length}`);

      // 轻量 PWA：SW 注册 + 一键离线缓存全库
      await navigate(`${base}/index.html`, 900);
      const swInfo = await evalJs(`(async () => {
        if (!('serviceWorker' in navigator)) return { supported: false };
        const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 6000))]);
        for (let i = 0; i < 40 && (document.getElementById('offlineBtn').disabled || document.getElementById('offlineBtn').hidden); i++) await new Promise(r => setTimeout(r, 100));
        return {
          supported: true,
          ready: !!reg,
          scope: reg ? reg.scope : '',
          sectionHidden: document.getElementById('offlineSection').hidden,
          btnHidden: document.getElementById('offlineBtn').hidden,
          btnDisabled: document.getElementById('offlineBtn').disabled
        };
      })()`);
      check("PWA Service Worker 注册与离线入口可用", swInfo.supported && swInfo.ready && !swInfo.sectionHidden && !swInfo.btnHidden && !swInfo.btnDisabled, JSON.stringify(swInfo));
      if (swInfo.ready && !swInfo.btnDisabled) {
        await evalJs(`document.getElementById('offlineBtn').click(); true`);
        let offlineFinal = "";
        for (let i = 0; i < 180; i++) {
          await sleep(500);
          offlineFinal = await evalJs(`document.getElementById('offlineStatus').textContent`);
          if (offlineFinal.includes("✓ 全库") || offlineFinal.includes("失败")) break;
        }
        check("一键离线缓存全库并报告真实进度", offlineFinal.includes(`✓ 全库 ${totalBooks} 本`), offlineFinal);
        if (offlineFinal.includes(`✓ 全库 ${totalBooks} 本`)) {
          await send("Network.enable");
          await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
          const offlineNav = await navigate(`${base}/books/${encodeURIComponent("百万富翁快车道-交互式教程")}/index.html`, 1100);
          const offlineRead = await evalJs(`({ bridge: !!window.IBBridge, textLen: (document.body.innerText || '').length, title: document.title })`);
          await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
          check("断网后仍可从缓存打开全库书籍", offlineNav.errs.length === 0 && offlineRead.bridge && offlineRead.textLen > 200, JSON.stringify(offlineRead));
        }
      }
      const tailErrs = drainErrors("advanced-tail");
      if (tailErrs.length) errors.push(...tailErrs);
    }
  } finally {
    try {
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ id: 9999999, method: "Browser.close" }));
    } catch {}
    await sleep(350);
    try { ws?.close(); } catch {}
    try { spawnSync("taskkill", ["/pid", String(browser.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
    try { server.close(); } catch {}
    await sleep(300);
    wipeDir(profile);
  }

  const finalLeftover = pendingErrors.splice(0);
  if (finalLeftover.length) errors.push(...finalLeftover.map((e) => "final: " + e));
  const failed = results.filter((r) => !r.ok);
  console.log(`\n=== 浏览器冒烟：${results.length - failed.length}/${results.length} 通过；捕获错误 ${errors.length} ===`);
  if (errors.length) {
    console.log(errors.slice(0, 30).join("\n"));
  }
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
