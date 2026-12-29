#!/usr/bin/env node
/**
 * 轻量浏览器冒烟测试：不依赖第三方包。
 * - 内置静态服务器 + 本机 Chrome / Edge headless（CDP，CHROME_BIN 可覆盖）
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
function findBrowser() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.BROWSER_BIN,
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/opt/google/chrome/chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "msedge"]) {
    try {
      const found = spawnSync("which", [name], { encoding: "utf8" }).stdout?.trim();
      if (found && fs.existsSync(found)) return found;
    } catch {}
  }
  return null;
}
const BROWSER = findBrowser();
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
      if (r.ok) {
        const targets = await r.json();
        // Chrome may expose /json/list before the initial tab exists.
        if (targets.some(target => target.type === "page")) return targets;
      }
    } catch {}
    await sleep(250);
  }
  throw new Error("Browser DevTools endpoint did not start: " + url);
}

function wipeDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {}
}

async function main() {
  if (!BROWSER) throw new Error("未找到 Chrome/Edge；请设置 CHROME_BIN");
  const port = await startServer();
  const base = `http://127.0.0.1:${port}`;
  const dbgPort = await freePort();
  const profile = path.join(os.tmpdir(), `ib-browser-qa-${process.pid}-${Date.now()}`);
  wipeDir(profile);
  const browser = spawn(
    BROWSER,
    [
      "--headless=new",
      "--disable-gpu",
      "--disable-extensions",
      "--no-first-run",
      "--hide-scrollbars",
      "--disable-background-networking",
      `--remote-debugging-port=${dbgPort}`,
      `--user-data-dir=${profile}`,
      ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true }
  );

  let ws;
  const errors = [];
  const environmentNotes = [];
  const results = [];
  let pendingErrors = [];
  let loadWaiters = [];
  let nextId = 1;

  try {
    const targets = await waitJson(`http://127.0.0.1:${dbgPort}/json/list`);
    const page = targets.find((t) => t.type === "page" && t.url === "about:blank");
    if (!page) throw new Error("Browser did not expose a page target");
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });
    const pending = new Map();
    /* Linux 无头 runner 可能没有可用的 WebGL；只忽略 Three.js 明确报告“无法创建上下文”的环境报错，
       其他页面异常、脚本错误仍照常阻断。 */
    const isHeadlessWebGLUnavailable = (text) => /THREE\.WebGLRenderer/.test(text) && /(WebGL context could not be created|Error creating WebGL context)/.test(text);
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
        const message = "console.error: " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300);
        if (isHeadlessWebGLUnavailable(message)) {
          if (!environmentNotes.includes(message)) environmentNotes.push(message);
        } else {
          pendingErrors.push(message);
        }
      } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
        const ent = m.params.entry;
        // 无 favicon 的书会让浏览器自动请求 /favicon.ico；这是浏览器默认行为，不算页面脚本错误。
        const message = `${ent.text}${ent.url ? " @ " + ent.url : ""}`.slice(0, 300);
        if (isHeadlessWebGLUnavailable(message)) {
          if (!environmentNotes.includes(message)) environmentNotes.push(message);
        } else if (!(ent.url || "").endsWith("/favicon.ico")) {
          pendingErrors.push("log: " + message);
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
    const openAuxPage = async (url) => {
      const resp = await fetch(`http://127.0.0.1:${dbgPort}/json/new?about:blank`, { method: "PUT" });
      if (!resp.ok) throw new Error(`无法创建第二标签页：HTTP ${resp.status}`);
      const target = await resp.json();
      const sock = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        sock.addEventListener("open", resolve, { once: true });
        sock.addEventListener("error", reject, { once: true });
      });
      let seq = 1;
      const map = new Map();
      const auxErrors = [];
      sock.addEventListener("message", (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id && map.has(m.id)) {
          const { resolve, reject } = map.get(m.id);
          map.delete(m.id);
          if (m.error) reject(new Error(m.error.message));
          else resolve(m.result);
          return;
        }
        if (m.method === "Runtime.exceptionThrown") {
          auxErrors.push("exception: " + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || "unknown"));
        } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
          auxErrors.push("console.error: " + m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 240));
        }
      });
      const auxSend = (method, params = {}) => new Promise((resolve, reject) => {
        const id = seq++;
        map.set(id, { resolve, reject });
        sock.send(JSON.stringify({ id, method, params }));
      });
      await auxSend("Page.enable");
      await auxSend("Runtime.enable");
      await auxSend("Emulation.setFocusEmulationEnabled", { enabled: true });
      await auxSend("Emulation.setDeviceMetricsOverride", { width: 1280, height: 950, deviceScaleFactor: 1, mobile: false });
      await auxSend("Page.navigate", { url });
      await sleep(1100);
      const auxEval = async (expression) => {
        const r = await auxSend("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || "aux evaluate failed");
        return r.result?.value;
      };
      const close = async () => {
        try { await fetch(`http://127.0.0.1:${dbgPort}/json/close/${target.id}`, { method: "PUT" }); } catch {}
        try { sock.close(); } catch {}
      };
      return { eval: auxEval, close, errors: auxErrors };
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
        // 升级前 schema 3：ch1 曾错 2 次后第 3 次答对，ch3 首次答对，ch2 答错。
        // 新版题面已变，历史只能作为「待复习」保留，绝不能伪造新题 attempts=1 / firstChoice=正确。
        await evalJs(`(() => {
          const qs = window.COMMONS_BOOK.chapters;
          const wrong1 = (qs[0].answer + 1) % 4;
          localStorage.setItem('${key}', JSON.stringify({
            schema: 3, done: ['ch1', 'ch3'],
            answers: {
              ch1: { choice: qs[0].answer, correct: true, attempts: 3, firstChoice: wrong1, revealed: false },
              ch2: { choice: 1, correct: false, attempts: 2, firstChoice: 1, revealed: true },
              ch3: { choice: 2, correct: true, attempts: 1, firstChoice: 2, revealed: false }
            }
          }));
          sessionStorage.setItem('__migrationWrong1', String(wrong1));
          return true;
        })()`);
        await send("Page.reload", { ignoreCache: true });
        await sleep(1000);
        const migrated = await evalJs(`(() => {
          const state = JSON.parse(localStorage.getItem('${key}') || '{}');
          const legacy = state.history && state.history['legacy-schema-3'];
          return {
            chip: document.getElementById('progressChip')?.textContent || '',
            schema: state.schema,
            quizVersion: state.quizVersion,
            liveQuizVersion: window.COMMONS_BOOK.quizVersion,
            done: state.done || [],
            currentAnswers: Object.keys(state.answers || {}),
            completed: legacy?.completed || [],
            oldCh1: legacy?.answers?.ch1 || null,
            oldCh2: legacy?.answers?.ch2 || null,
            wrong1: Number(sessionStorage.getItem('__migrationWrong1')),
            expectedAnswer1: window.COMMONS_BOOK.chapters[0].answer,
            mastery: document.getElementById('masteryNote')?.textContent || '',
            reviewTick: document.querySelector('.toc a[data-toc="ch1"] .tick')?.textContent || '',
            reviewClass: document.querySelector('.toc a[data-toc="ch1"]')?.classList.contains('is-review') || false,
            ch1FormAnswered: document.querySelector('.quickcheck[data-chapter="ch1"]')?.classList.contains('answered') || false
          };
        })()`);
        check("通识精读题目换版：旧答对只迁入历史待复习，不伪造新版作答", migrated.schema === 4 && migrated.quizVersion === migrated.liveQuizVersion && migrated.done.length === 0 && migrated.currentAnswers.length === 0 && migrated.completed.length === 2 && migrated.completed.includes("ch1") && migrated.completed.includes("ch3") && !migrated.completed.includes("ch2") && migrated.oldCh1?.attempts === 3 && migrated.oldCh1?.firstChoice === migrated.wrong1 && migrated.oldCh1?.firstChoice !== migrated.expectedAnswer1 && migrated.oldCh2?.attempts === 2, JSON.stringify(migrated));
        check("通识精读历史进度提示为待复习，首次答对率不计入旧记录", migrated.chip.includes("待复习 2 章") && migrated.reviewTick === "↻" && migrated.reviewClass && !migrated.ch1FormAnswered && migrated.mastery.includes("首次提交答对 0 题") && migrated.mastery.includes("历史进度已保留") && migrated.mastery.includes("2 章待复习"), JSON.stringify({ chip: migrated.chip, tick: migrated.reviewTick, mastery: migrated.mastery }));
        await navigate(`${base}/index.html`, 900);
        const shelfReview = await evalJs(`(() => {
          const card = [...document.querySelectorAll('#bookGrid .card')].find(a => a.querySelector('h2')?.textContent.includes('统计数字会撒谎'));
          return { count: card?.querySelector('.ch-count')?.textContent || '', foot: card?.querySelector('.card-foot')?.textContent || '' };
        })()`);
        check("通识精读待复习状态同步到书架", shelfReview.count.includes("待复习 2 章") && shelfReview.foot.includes("从待复习开始"), JSON.stringify(shelfReview));
        await navigate(url, 900);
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
            deepFilled: [...document.querySelectorAll('.deep-dive')].every(section => {
              const paragraphs = [...section.querySelectorAll('p')].map(el => el.textContent.trim());
              return paragraphs.every(Boolean) && paragraphs.join('').replace(/\\s/g, '').length >= 100;
            }),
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
            liveQuizVersion: window.COMMONS_BOOK.quizVersion,
            tocDone: document.querySelector('.toc a[data-toc="ch1"]')?.classList.contains('done'),
            mastery: document.getElementById('masteryNote')?.textContent || '',
            explainHidden: form.querySelector('.explanation').hidden
          };
        })()`);
        check("通识精读答对记进度并持久化（含首次选择/提交次数）", passed.cls.includes("correct") && passed.feedback.includes("答对了") && passed.chip.includes("1 / 8") && passed.tocDone && passed.stored.schema === 4 && passed.stored.quizVersion === passed.liveQuizVersion && (passed.stored.done || []).includes("ch1") && passed.stored.answers?.ch1?.correct === true && passed.stored.answers?.ch1?.quizVersion === passed.liveQuizVersion && passed.stored.answers?.ch1?.attempts === 3 && passed.stored.answers?.ch1?.firstChoice === initial.wrongIndex && passed.mastery.includes("首次提交答对 0 题") && passed.explainHidden, JSON.stringify({ chip: passed.chip, answer: passed.stored.answers?.ch1, mastery: passed.mastery }));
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
        await evalJs(`document.querySelector('.toc a[data-toc="notes"]').click(); true`);
        await sleep(220);
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-refit-note-clear]').click(); return true; })()`);
        const noteToken = "通识精读手记第一版 " + Date.now();
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.focus(); ta.value = ${JSON.stringify(noteToken)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await sleep(550);
        await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
        await sleep(900);
        await navigate(url, 900);
        await evalJs(`document.querySelector('.toc a[data-toc="notes"]').click(); true`);
        await sleep(220);
        const noteRestored = await evalJs(`document.querySelector('textarea[data-refit-note]')?.value || ''`);
        check("通识精读手记正常防抖保存并在返回后恢复", noteRestored === noteToken, `restored=${noteRestored === noteToken}`);
        const noteToken2 = "通识精读手记第二版-最后几个字 " + Date.now();
        await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); ta.focus(); ta.value = ${JSON.stringify(noteToken2)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        await sleep(80);
        await evalJs(`document.querySelector('a[data-ib-shelf-link]').click(); true`);
        await sleep(900);
        await navigate(url, 900);
        await evalJs(`document.querySelector('.toc a[data-toc="notes"]').click(); true`);
        await sleep(220);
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
        await evalJs(`document.querySelector('.toc a[data-toc="notes"]').click(); true`);
        await sleep(220);
        const afterClear = await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); return { value: ta.value, stored: localStorage.getItem(window.VoiceNotes.keyOf(ta)) }; })()`);
        await sleep(600);
        const afterClearLater = await evalJs(`(() => { const ta = document.querySelector('textarea[data-refit-note]'); return { value: ta.value, stored: localStorage.getItem(window.VoiceNotes.keyOf(ta)) }; })()`);
        check("通识精读手记清空后立即返回不会复活", afterClear.value === '' && afterClear.stored === null && afterClearLater.stored === null && afterClearLater.value === '', JSON.stringify({ afterClear, afterClearLater }));

        // 继续阅读：点目录进站 / 连续换站 / 进手记站（移动端一站一屏）
        await evalJs(`localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); window.scrollTo(0, 0); true`);
        await sleep(500);
        await evalJs(`document.querySelector('.toc a[data-toc="ch8"]').click(); true`);
        await sleep(700);
        const read4 = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读从目录进入第 8 章：续读记录写入 #ch8 与章节名", !!read4 && read4.relativeHref.endsWith("#ch8") && String(read4.chapterTitle).includes("第 8 章"), JSON.stringify(read4 && { href: read4.relativeHref, title: read4.chapterTitle }));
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
        await evalJs(`document.querySelector('.toc a[data-toc="ch8"]').click(); true`);
        await sleep(500);
        const read4b = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读点第 2 章后再进第 8 章：续读更新为 #ch8", !!read4b && read4b.relativeHref.endsWith("#ch8") && String(read4b.chapterTitle).includes("第 8 章"), JSON.stringify(read4b && { href: read4b.relativeHref, title: read4b.chapterTitle }));
        await evalJs(`document.querySelector('.toc a[data-toc="notes"]').click(); true`);
        await sleep(350);
        const readNotes = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读进入手记站：续读记录写入 #notes 与手记标题", !!readNotes && readNotes.relativeHref.endsWith("#notes") && readNotes.chapterTitle === "合上书写三句话", JSON.stringify(readNotes && { href: readNotes.relativeHref, title: readNotes.chapterTitle }));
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

        // 切站后立刻离页：同步写入目标站，320ms 防抖尚未触发也不丢失
        await navigate(url, 900);
        await evalJs(`localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); window.scrollTo(0, 0); true`);
        await sleep(450);
        const fastLeaveLoad = waitLoad();
        try {
          await evalJs(`(() => {
            document.querySelector('.toc a[data-toc="ch3"]').click();
            location.href = ${JSON.stringify(`${base}/index.html`)};
            return true;
          })()`);
        } catch {}
        await fastLeaveLoad;
        await sleep(850);
        const fastLeave = await evalJs(`JSON.parse(localStorage.getItem('ib-last-read') || 'null')`);
        check("通识精读切到第 3 章后立即离页（不足 320ms），续读仍指向目标章节", !!fastLeave && fastLeave.relativeHref.endsWith("#ch3") && String(fastLeave.chapterTitle).includes("第 3 章"), JSON.stringify(fastLeave && { href: fastLeave.relativeHref, title: fastLeave.chapterTitle }));

        // 切到后台：visibilitychange(hidden) 时保存当前站，不等滚动防抖
        await navigate(url, 900);
        await evalJs(`localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); window.scrollTo(0, 0); true`);
        await sleep(450);
        const hiddenSave = await evalJs(`(() => {
          document.querySelector('.toc a[data-toc="ch4"]').click();
          try { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); } catch (_) {}
          document.dispatchEvent(new Event('visibilitychange'));
          const rec = JSON.parse(localStorage.getItem('ib-last-read') || 'null');
          return { href: rec?.relativeHref || '', title: rec?.chapterTitle || '' };
        })()`);
        check("通识精读切到后台立即保存阅读位置，不等滚动防抖", hiddenSave.href.endsWith("#ch4") && hiddenSave.title.includes("第 4 章"), JSON.stringify(hiddenSave));
        await send("Page.reload", { ignoreCache: true });
        await sleep(900);

        // 两个标签页：A 完成 ch2 后，B 仍从旧内存完成 ch3；不得覆盖 ch2
        await evalJs(`localStorage.removeItem('${key}'); true`);
        await send("Page.reload", { ignoreCache: true });
        await sleep(900);
        await evalJs(`(() => {
          const q = window.COMMONS_BOOK.chapters[0];
          const f = document.querySelector('.quickcheck[data-chapter="ch1"]');
          f.querySelector('input[value="' + q.answer + '"]').click();
          f.requestSubmit();
          return true;
        })()`);
        await sleep(200);
        const aux = await openAuxPage(url);
        try {
          const bInitial = await aux.eval(`(() => {
            const s = JSON.parse(localStorage.getItem('${key}') || '{}');
            return { done: s.done || [], chip: document.getElementById('progressChip')?.textContent || '', tried: s.answers?.ch1?.attempts || 0 };
          })()`);
          check("第二标签页载入共享进度（ch1）", bInitial.done.length === 1 && bInitial.done.includes("ch1") && bInitial.tried === 1 && bInitial.chip.includes("1 / 8"), JSON.stringify(bInitial));
          await evalJs(`(() => {
            const q = window.COMMONS_BOOK.chapters[1];
            const f = document.querySelector('.quickcheck[data-chapter="ch2"]');
            f.querySelector('input[value="' + q.answer + '"]').click();
            f.requestSubmit();
            return true;
          })()`);
          await sleep(350);
          const bAfterA = await aux.eval(`(() => {
            const s = JSON.parse(localStorage.getItem('${key}') || '{}');
            const f2 = document.querySelector('.quickcheck[data-chapter="ch2"]');
            return { memoryDone: window.__unused || null, storedDone: s.done || [], chip: document.getElementById('progressChip')?.textContent || '', ch2Correct: f2?.classList.contains("correct") || false };
          })()`);
          check("A 标签页提交 ch2 后经 storage 事件同步到 B 标签页", bAfterA.storedDone.includes("ch2") && bAfterA.chip.includes("2 / 8") && bAfterA.ch2Correct, JSON.stringify(bAfterA));
          const bSubmit = await aux.eval(`(() => {
            const q = window.COMMONS_BOOK.chapters[2];
            const f = document.querySelector('.quickcheck[data-chapter="ch3"]');
            f.querySelector('input[value="' + q.answer + '"]').click();
            f.requestSubmit();
            const s = JSON.parse(localStorage.getItem('${key}') || '{}');
            return { done: s.done || [], chip: document.getElementById('progressChip')?.textContent || '', attempts3: s.answers?.ch3?.attempts || 0 };
          })()`);
          await sleep(350);
          const merged = await evalJs(`(() => {
            const s = JSON.parse(localStorage.getItem('${key}') || '{}');
            return {
              done: s.done || [],
              chip: document.getElementById('progressChip')?.textContent || '',
              ch2Correct: document.querySelector('.quickcheck[data-chapter="ch2"]')?.classList.contains("correct") || false,
              ch3Correct: document.querySelector('.quickcheck[data-chapter="ch3"]')?.classList.contains("correct") || false,
              bDone: ${JSON.stringify(bSubmit.done)}
            };
          })()`);
          const mergedOk = ["ch1", "ch2", "ch3"].every(id => merged.done.includes(id)) && merged.done.length === 3 && merged.bDone.length === 3 && ["ch1", "ch2", "ch3"].every(id => merged.bDone.includes(id)) && merged.chip.includes("3 / 8") && merged.ch2Correct && merged.ch3Correct && aux.errors.length === 0;
          check("B 标签页提交 ch3 后只合并当前章节，ch2 不丢失且 A 同步刷新", mergedOk, JSON.stringify({ merged, auxErrors: aux.errors }));
        } finally {
          await aux.close();
        }
        await sleep(150);
        await evalJs(`localStorage.removeItem('${key}'); true`);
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

      // 五门学科特色动手实验：各自加载、交互改变读数/反馈
      {
        const labUrl = (dir) => `${base}/books/${encodeURIComponent(dir)}/index.html`;
        {
          const r = await navigate(labUrl("统计数字会撒谎-交互式教程"), 900);
          const lab = await evalJs(`(() => {
            const slider = document.getElementById('axis-baseline');
            const readout = document.getElementById('axis-readout');
            const initial = readout?.textContent || '';
            slider.value = '0';
            slider.dispatchEvent(new Event('input', { bubbles: true }));
            const zero = { label: document.getElementById('axis-baseline-out')?.textContent || '', barA: document.getElementById('axis-bar-a')?.style.height || '', barB: document.getElementById('axis-bar-b')?.style.height || '', text: readout?.textContent || '' };
            document.querySelector('[data-axis-preset="50"]').click();
            const back = { value: slider.value, text: readout?.textContent || '' };
            return { initial, zero, back };
          })()`);
          check("实验·统计数字会撒谎：拖动纵轴起点，柱高与视觉倍数实时变化", r.errs.length === 0 && lab.initial.includes("3.00 倍") && lab.initial.includes("1.33 倍") && lab.zero.label === "0" && parseFloat(lab.zero.barA) === 75 && parseFloat(lab.zero.barB) === 100 && lab.zero.text.includes("1.33 倍") && !lab.zero.text.includes("3.00 倍") && lab.back.value === "50" && lab.back.text.includes("3.00 倍"), JSON.stringify(lab));
        }
        {
          const r = await navigate(labUrl("思考，快与慢-交互式教程"), 900);
          const lab = await evalJs(`(() => {
            const root = document.getElementById('lab-intuition');
            const form = root?.querySelector('form.intuition-card');
            const choices = form ? [...form.querySelectorAll('input[type="radio"]')] : [];
            if (choices[0]) choices[0].click();
            document.getElementById('intuition-reveal')?.click();
            const result = document.getElementById('intuition-result');
            const first = { hidden: result?.hidden, text: result?.textContent || '', disabled: choices.every(x => x.disabled) };
            document.getElementById('intuition-next')?.click();
            return { count: choices.length, first, progress: document.getElementById('intuition-progress')?.textContent || '', secondQuestion: root?.querySelector('legend')?.textContent || '' };
          })()`);
          check("实验·思考，快与慢：先选直觉再揭晓，并可进入下一题", r.errs.length === 0 && lab.count === 3 && lab.first.hidden === false && lab.first.disabled && lab.first.text.includes("直觉答对了") && lab.first.text.includes("替代问题") && lab.progress.includes("第 2 / 3 题") && lab.secondQuestion.includes("硬币"), JSON.stringify(lab));
        }
        {
          const r = await navigate(labUrl("经济学原理-交互式教程"), 900);
          const lab = await evalJs(`(() => {
            const before = { p: document.getElementById('econ-price')?.textContent || '', q: document.getElementById('econ-qty')?.textContent || '' };
            const demand = document.getElementById('econ-demand');
            demand.value = '1'; demand.dispatchEvent(new Event('input', { bubbles: true }));
            const afterD = { p: document.getElementById('econ-price')?.textContent || '', q: document.getElementById('econ-qty')?.textContent || '', text: document.getElementById('econ-explain')?.textContent || '', dots: document.querySelectorAll('#econ-svg .econ-dot').length };
            const supply = document.getElementById('econ-supply');
            supply.value = '1'; supply.dispatchEvent(new Event('input', { bubbles: true }));
            const afterBoth = { p: document.getElementById('econ-price')?.textContent || '', q: document.getElementById('econ-qty')?.textContent || '', demandLine: document.getElementById('econ-demand-line')?.getAttribute('points') || '', supplyLine: document.getElementById('econ-supply-line')?.getAttribute('points') || '' };
            return { before, afterD, afterBoth };
          })()`);
          check("实验·经济学原理：移动供需曲线，均衡价格、数量与 SVG 曲线同步更新", r.errs.length === 0 && lab.before.p === "50" && lab.before.q === "40" && lab.afterD.p === "55" && lab.afterD.q === "45" && lab.afterD.dots === 1 && lab.afterD.text.includes("价格上升 5 元") && lab.afterBoth.p === "50" && lab.afterBoth.q === "50" && lab.afterBoth.demandLine !== lab.afterBoth.supplyLine, JSON.stringify(lab));
        }
        {
          const r = await navigate(labUrl("洞穴奇案-交互式教程"), 900);
          const lab = await evalJs(`(() => {
            const step = document.getElementById('bench-step');
            const firstButtons = [...step.querySelectorAll('button.bench-option')];
            firstButtons[0]?.click();
            const step2 = step.querySelector('.bench-prompt')?.textContent || '';
            const secondButtons = [...step.querySelectorAll('button.bench-option')];
            secondButtons[1]?.click();
            const resultEl = document.getElementById('bench-result');
            const result = resultEl?.textContent || '';
            return { firstCount: firstButtons.length, step2, secondCount: secondButtons.length, hidden: resultEl?.hidden, result };
          })()`);
          check("实验·洞穴奇案：法理路径映射到原案法官与投票", r.errs.length === 0 && lab.firstCount === 4 && lab.step2.includes("请求减刑或赦免") && lab.secondCount === 2 && lab.hidden === false && lab.result.includes("基恩法官") && lab.result.includes("有罪"), JSON.stringify(lab));
        }
        {
          const r = await navigate(labUrl("艺术的故事-交互式教程"), 900);
          const lab = await evalJs(`(() => {
            const obs = document.getElementById('art-observation');
            const profile = { hidden: document.querySelector('.art-piece[data-art="profile"]')?.hidden, text: obs?.textContent || '' };
            document.querySelector('[data-art-tab="depth"]')?.click();
            const depth = { profileHidden: document.querySelector('.art-piece[data-art="profile"]')?.hidden, depthHidden: document.querySelector('.art-piece[data-art="depth"]')?.hidden, text: obs?.textContent || '' };
            const hotspot = [...document.querySelectorAll('.art-hotspot[data-art="depth"]')].find(x => !x.hidden);
            hotspot?.click();
            const afterHotspot = obs?.textContent || '';
            const guides = document.getElementById('art-guides');
            guides.checked = true; guides.dispatchEvent(new Event('change', { bubbles: true }));
            return { profile, depth, afterHotspot, guides: document.getElementById('art-stage')?.getAttribute('data-guides') || '' };
          })()`);
          check("实验·艺术的故事：切换构图、点击观察点与辅助线", r.errs.length === 0 && lab.profile.hidden === false && lab.profile.text.includes("侧面叙事") && lab.depth.profileHidden === true && lab.depth.depthHidden === false && lab.depth.text.includes("纵深透视") && lab.afterHotspot.includes("所有斜线在远处会合") && lab.guides === "on", JSON.stringify(lab));
        }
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
          const offlineCardNav = await navigate(`${base}/learn.html?card=commons-from-the-soil-ch5`, 1100);
          const offlineCardRead = await evalJs(`({
            isLearn: document.body.classList.contains('learn-page'),
            q: document.querySelector('.review-question')?.textContent || '',
            meta: document.querySelector('.review-card-meta')?.textContent || ''
          })`);
          const offlineRouteNav = await navigate(`${base}/learn.html?route=think-clear`, 1100);
          const offlineRouteRead = await evalJs(`({
            isLearn: document.body.classList.contains('learn-page'),
            openRoute: document.querySelector('.route-block[open]')?.dataset.route || '',
            focus: document.querySelector('.route-block[open]')?.classList.contains('is-focus') || false
          })`);
          await send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
          check("断网后仍可从缓存打开全库书籍", offlineNav.errs.length === 0 && offlineRead.bridge && offlineRead.textLen > 200, JSON.stringify(offlineRead));
          check("断网后首次打开带 ?card= 参数的复习卡仍进入复习中心", offlineCardNav.errs.length === 0 && offlineCardRead.isLearn && offlineCardRead.meta.includes('乡土中国') && offlineCardRead.q.length > 10, JSON.stringify(offlineCardRead));
          check("断网后首次打开带 ?route= 参数的学习路线仍定位对应路线", offlineRouteNav.errs.length === 0 && offlineRouteRead.isLearn && offlineRouteRead.openRoute === 'think-clear' && offlineRouteRead.focus, JSON.stringify(offlineRouteRead));
        }
      }

      // 2026 学习闭环：通识精读先猜后学、三选一、迁移与四层状态；学习单；复习中心与目标路线
      await setViewport(390, 844, true);
      await navigate(`${base}/index.html`, 800);
      await evalJs(`localStorage.removeItem('ib-learning-v1'); localStorage.removeItem('commons-stats-lies-progress'); localStorage.removeItem('ib-last-read'); localStorage.removeItem('ib-last-book'); true`);
      const commonsLearnUrl = `${base}/books/${encodeURIComponent("统计数字会撒谎-交互式教程")}/index.html`;
      const cl = await navigate(commonsLearnUrl, 1100);
      const mobileEntry = await evalJs(`(() => {
        const opening = document.querySelector('#ch1 .opening');
        const q = opening.querySelector('.opening-question');
        const qr = q.getBoundingClientRect();
        const toc = document.getElementById('tocBox');
        const visible = [...document.querySelectorAll('.chapter')].filter(el => el.getClientRects().length > 0).map(el => el.id);
        const choices = [...opening.querySelectorAll('.opening-choice')];
        choices[0].click();
        const reveal = opening.querySelector('.opening-reveal');
        const example = document.querySelector('#ch1 .layer-first');
        const topbar = document.querySelector('.topbar');
        return {
          exampleClearance: parseFloat(getComputedStyle(example).scrollMarginTop) - topbar.getBoundingClientRect().height,
          found: !!opening, qTop: Math.round(qr.top), vh: window.innerHeight, tocOpen: toc.open, visible,
          choiceCount: choices.length, revealShown: !reveal.hidden,
          plain: opening.querySelector('.opening-plain')?.textContent || '',
          overflow: document.documentElement.scrollWidth - window.innerWidth
        };
      })()`);
      check("390px 通识精读首屏：一个问题三选一、目录收起、只聚焦一站且问题在首屏", cl.errs.length === 0 && mobileEntry.found && mobileEntry.qTop < mobileEntry.vh && mobileEntry.choiceCount === 3 && mobileEntry.revealShown && mobileEntry.plain.length > 15 && !mobileEntry.tocOpen && mobileEntry.visible.length === 1 && mobileEntry.visible[0] === 'ch1' && mobileEntry.overflow <= 0, JSON.stringify(mobileEntry));

      check("接着看例子：首行与吸顶导航之间保留空隙", mobileEntry.exampleClearance >= 11, JSON.stringify(mobileEntry));
      const commonState = await evalJs(`(() => {
        const q = window.COMMONS_BOOK.chapters[0];
        const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
        form.querySelector('input[value="' + q.answer + '"]').click();
        form.requestSubmit();
        const apply = document.querySelector('.apply-task[data-apply-task]');
        apply.open = true;
        const ta = apply.querySelector('.apply-input');
        ta.value = '我认为这张图夸大了差距，因为纵轴起点被截断，柱高比例并不等于销量比例；如果从零起画，两家店其实很接近。';
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        const checks = apply.querySelectorAll('[data-apply-check]');
        checks[0].click(); checks[1].click();
        apply.querySelector('.apply-save').click();
        document.querySelector('#ch1 .compare-reveal').click();
        const compareAnswer = document.getElementById('ch1-compare-answer');
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const app = store.applications && store.applications[window.COMMONS_BOOK.dir + '#ch1'];
        const card = store.cards && store.cards[window.COMMONS_BOOK.chapters[0].cardId];
        return {
          applied: !!app, textLen: app ? app.text.length : 0, criteria: app ? app.criteria : [],
          cardDueIn: card ? card.due - Date.now() : null, cardReviews: card ? card.reviews : null,
          stages: {
            read: document.getElementById('stageRead').textContent,
            understood: document.getElementById('stageUnderstood').textContent,
            apply: document.getElementById('stageApply').textContent,
            solid: document.getElementById('stageSolid').textContent
          },
          saveStatus: apply.querySelector('.apply-status').textContent,
          compareShown: !compareAnswer.hidden, compareText: compareAnswer.textContent,
          understoodChip: document.getElementById('progressChip').textContent
        };
      })()`);
      check("通识精读：答对理解题记为已理解，提交迁移练习记为能应用", commonState.applied && commonState.textLen >= 20 && commonState.criteria.filter(Boolean).length === 2 && commonState.stages.understood === '1' && commonState.stages.apply === '1' && commonState.stages.read === '0' && commonState.stages.solid === '0' && commonState.understoodChip.includes('1 / 8') && commonState.saveStatus.includes('已保存'), JSON.stringify(commonState));
      check("通识精读：辨析判准可展开，答对后复习卡排到次日且不冒充已巩固", commonState.compareShown && commonState.compareText.startsWith('判断依据：') && commonState.compareText.length > 30 && commonState.cardReviews === 0 && commonState.cardDueIn > 20 * 3600 * 1000 && commonState.cardDueIn < 28 * 3600 * 1000, JSON.stringify({ compareShown: commonState.compareShown, dueIn: commonState.cardDueIn, reviews: commonState.cardReviews }));

      const readStep = await evalJs(`(() => {
        document.querySelector('#ch1 .station-next').click();
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const visible = [...document.querySelectorAll('.chapter, .closing')].filter(el => el.getClientRects().length > 0).map(el => el.id);
        return {
          reading: !!(store.reading && store.reading[window.COMMONS_BOOK.dir + '#ch1']),
          visible, stageRead: document.getElementById('stageRead').textContent,
          ch2Current: document.getElementById('ch2').classList.contains('is-current'),
          hash: location.hash
        };
      })()`);
      check("通识精读：读完一站进入下一站，记录已阅读并更新锚点", readStep.reading && readStep.visible.length === 1 && readStep.visible[0] === 'ch2' && readStep.ch2Current && readStep.stageRead === '1' && readStep.hash === '#ch2', JSON.stringify(readStep));

      await evalJs(`(() => { const s = JSON.parse(localStorage.getItem('ib-learning-v1')); s.cards['commons-stats-lies-ch1'].due = Date.now() - 1000; localStorage.setItem('ib-learning-v1', JSON.stringify(s)); return true; })()`);
      const lr = await navigate(`${base}/learn.html`, 1000);
      const reviewBefore = await evalJs(`(() => {
        const book = IB_LEARNING_CATALOG.books['统计数字会撒谎-交互式教程'];
        const card = book.cards.find(c => c.chapterId === 'ch1');
        return {
          title: document.getElementById('reviewTitle')?.textContent || '',
          due: document.getElementById('countDue')?.textContent || '',
          firstQ: document.querySelector('.review-question')?.textContent || '',
          optionCount: document.querySelectorAll('.review-option').length,
          routes: document.querySelectorAll('.route-block').length,
          answer: card.answer
        };
      })()`);
      check("复习中心：到期卡片排入 5 分钟一组，显示原题与四选项", lr.errs.length === 0 && reviewBefore.title.includes('3 个知识点') && Number(reviewBefore.due) >= 1 && reviewBefore.firstQ.length > 12 && reviewBefore.optionCount === 4 && reviewBefore.routes === 6, JSON.stringify(reviewBefore));
      const reviewGraded = await evalJs(`(() => {
        const book = IB_LEARNING_CATALOG.books['统计数字会撒谎-交互式教程'];
        const card = book.cards.find(c => c.chapterId === 'ch1');
        document.querySelector('.review-option[data-option="' + card.answer + '"]').click();
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const c = store.cards[card.id];
        return {
          ok: !!document.querySelector('.review-feedback.is-right'),
          box: c?.box, lastResult: c?.lastResult, solid: document.getElementById('statSolid')?.textContent || '',
          hasNext: !!document.querySelector('[data-action="next"]')
        };
      })()`);
      check("间隔复习：到期答对后进入下一档排期并计入已巩固", reviewGraded.ok && reviewGraded.box === 1 && reviewGraded.lastResult === 'correct' && reviewGraded.solid === '1' && reviewGraded.hasNext, JSON.stringify(reviewGraded));
      const reviewSummary = await evalJs(`(() => {
        document.querySelector('[data-action="next"]').click();
        const profile = document.getElementById('profileContent')?.textContent || '';
        return {
          stage: document.getElementById('reviewStage').textContent || '',
          profileHasBook: profile.includes('统计数字会撒谎'),
          profileHasApplication: profile.includes('纵轴起点被截断')
        };
      })()`);
      check("复习小结与学习档案：回看本组结果，并记录按书进度与个人迁移应用", reviewSummary.stage.includes('这一组完成') && reviewSummary.stage.includes('答对 1') && reviewSummary.profileHasBook && reviewSummary.profileHasApplication, JSON.stringify(reviewSummary));

      const routeNav = await navigate(`${base}/learn.html?route=think-clear`, 900);
      const routeFocus = await evalJs(`(() => {
        const open = document.querySelector('.route-block[open]');
        return {
          route: open?.dataset.route || '',
          steps: [...(open?.querySelectorAll('.route-step h4') || [])].map(x => x.textContent || ''),
          focusClass: open?.classList.contains('is-focus') || false
        };
      })()`);
      check("按目标路线：六条路线中的「更清晰地思考」按顺序给出三本书", routeNav.errs.length === 0 && routeFocus.route === 'think-clear' && routeFocus.focusClass && routeFocus.steps.length === 3 && routeFocus.steps[0].includes('学会提问'), JSON.stringify(routeFocus));

      await navigate(`${base}/index.html`, 900);
      const shelfLearn = await evalJs(`(() => {
        const today = [...document.querySelectorAll('#todayCards .today-card')];
        const routes = [...document.querySelectorAll('#routeGrid .route-card')];
        const card = [...document.querySelectorAll('#bookGrid .card')].find(a => a.querySelector('h2')?.textContent.includes('乡土中国'));
        return {
          today: today.length, routes: routes.length,
          todayTitle: document.getElementById('todayTitle')?.textContent || '',
          meta: card ? [...card.querySelectorAll('.card-learn-meta p')].map(p => p.textContent || '') : []
        };
      })()`);
      check("书架首页：今日 3 个复习问题、六条目标路线、每本书三行学习信息", shelfLearn.today === 3 && shelfLearn.routes === 6 && shelfLearn.todayTitle.includes('5 分钟') && shelfLearn.meta.length === 3 && shelfLearn.meta[0].includes('学完能') && shelfLearn.meta[1].includes('开始前') && shelfLearn.meta[2].includes('15 分钟'), JSON.stringify(shelfLearn));

      await setViewport(1366, 920, false);
      const atomic = await navigate(`${base}/books/${encodeURIComponent("原子习惯-交互式教程")}/chapters/ch01-fuli.html`, 900);
      await evalJs(`(() => { const d = document.getElementById('ib-learn-sheet'); if (!d) return false; d.open = true; d.dispatchEvent(new Event('toggle')); return true; })()`);
      await sleep(150);
      const deepFlow = await evalJs(`(() => {
        const d = document.getElementById('ib-learn-sheet');
        const body = d?.querySelector('.ib-l-sheet-body');
        if (!body) return { found: false };
        const q = body.querySelector('.ib-l-question')?.textContent || '';
        const choices = [...body.querySelectorAll('.ib-l-choice')];
        choices[0]?.click();
        const reveal = body.querySelector('.ib-l-reveal');
        const ta = body.querySelector('[data-transfer]');
        ta.value = '我会把每天读两页书改成睡前把书放到枕边，只读一页就合上；连续七天记录是否做到，再根据被打断的原因调整环境。';
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        const checks = [...body.querySelectorAll('[data-criterion]')];
        checks[0]?.click(); checks[1]?.click();
        body.querySelector('[data-save-transfer]')?.click();
        body.querySelector('[data-answer-toggle]')?.click();
        body.querySelector('[data-rate="correct"]')?.click();
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const dir = '原子习惯-交互式教程';
        const app = store.applications && store.applications[dir + '#ch01'];
        const card = store.cards && store.cards[dir + ':ch01'];
        return {
          found: true, summary: d.querySelector('summary')?.textContent || '', q,
          choices: choices.length, revealShown: !reveal.hidden,
          saved: !!app, savedLen: app ? app.text.length : 0,
          read: !!(store.reading && store.reading[dir + '#ch01']),
          cardBox: card ? card.box : null, lastResult: card ? card.lastResult : null,
          readLabel: body.querySelector('[data-mark-read]')?.textContent || '',
          transferStatus: body.querySelector('[data-transfer-status]')?.textContent || '',
          rateStatus: body.querySelector('[data-rate-status]')?.textContent || ''
        };
      })()`);
      check("深度教程章节页：内嵌学习单、三选一、迁移保存与提前练习不误判已巩固", atomic.errs.length === 0 && deepFlow.found && deepFlow.summary.includes('本课学习单') && deepFlow.q.length > 10 && deepFlow.choices === 3 && deepFlow.revealShown && deepFlow.saved && deepFlow.savedLen >= 20 && deepFlow.read && deepFlow.cardBox === 0 && deepFlow.rateStatus.includes('提前练习') && deepFlow.readLabel.includes('已读') && deepFlow.transferStatus.includes('已保存'), JSON.stringify(deepFlow));

      // 回归测试：原子习惯第 1 课复利实验台动态缩放、小倍数精度与坐标切换
      const labCheck = await evalJs(`(() => {
        const daily = document.getElementById('c01-daily');
        const days = document.getElementById('c01-days');
        daily.value = '1'; days.value = '30';
        daily.dispatchEvent(new Event('input', { bubbles: true }));
        days.dispatchEvent(new Event('input', { bubbles: true }));
        const gap30 = document.getElementById('c01-gap').textContent;
        const note30 = document.getElementById('c01-note').textContent;

        daily.value = '2'; days.value = '365';
        daily.dispatchEvent(new Event('input', { bubbles: true }));
        days.dispatchEvent(new Event('input', { bubbles: true }));
        const good2 = document.getElementById('c01-good').textContent;
        const note2 = document.getElementById('c01-note').textContent;
        const pathGood = document.querySelector('#c01-svg path[data-curve="good"]')?.getAttribute('d') || '';
        const ys = pathGood.slice(1).split('L').map(pt => Number(pt.split(',')[1]));
        const flatTop = ys.slice(-10).every(y => Math.abs(y - ys[ys.length - 1]) < 0.2);

        document.querySelector('.c01-scale-btn[data-scale="linear"]')?.click();
        const noteLin = document.getElementById('c01-note').textContent;
        return { gap30, note30, good2, note2, flatTop, noteLin };
      })()`);
      check("原子习惯复利实验台：30天保留两位小数、±2%×365天不截平且说明同步", labCheck.gap30 === '1.82×' && labCheck.note30.includes('30 天') && labCheck.note30.includes('1.82×') && labCheck.good2.includes('1,377') && labCheck.note2.includes('2.0%') && !labCheck.note2.includes('37.78') && !labCheck.flatTop && labCheck.noteLin.includes('普通坐标'), JSON.stringify(labCheck));

      const nvc = await navigate(`${base}/books/${encodeURIComponent("非暴力沟通-交互式教程")}/index.html`, 1100);
      const appFlow = await evalJs(`(() => {
        const fab = document.querySelector('.ib-l-fab');
        if (!fab) return { found: false };
        fab.click();
        const dlg = document.getElementById('ib-learn-dialog');
        const sel = dlg?.querySelector('.ib-l-select');
        const body = dlg?.querySelector('.ib-l-dialog-body');
        const ta = body?.querySelector('[data-transfer]');
        const draftText = '这是尚未提交的观察练习草稿，用来验证切换章节再切回后不会被清空。';
        if (ta) {
          ta.value = draftText;
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
        sel.value = '1';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        const otherVal = body?.querySelector('[data-transfer]')?.value || '';
        sel.value = '0';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        const restoredVal = body?.querySelector('[data-transfer]')?.value || '';
        return {
          found: true, open: !!dlg && (dlg.open || dlg.hasAttribute('open')),
          options: sel ? sel.options.length : 0,
          q: body?.querySelector('.ib-l-question')?.textContent || '',
          choices: body?.querySelectorAll('.ib-l-choice').length || 0,
          otherVal, restoredVal, draftKept: restoredVal === draftText
        };
      })()`);
      check("单页应用书：提供学习单入口、8 站选择器且切章保留未提交草稿", nvc.errs.length === 0 && appFlow.found && appFlow.open && appFlow.options === 8 && appFlow.q.length > 10 && appFlow.choices === 3 && appFlow.otherVal === '' && appFlow.draftKept, JSON.stringify(appFlow));

      // 回归测试：两设备备份合并（不覆盖他书 + 冲突留双份 + 重复导入幂等 + 写入中断自动回滚）
      await navigate(`${base}/index.html`, 800);
      const mergeRegression = await evalJs(`(() => {
        localStorage.removeItem('ib-learning-v1');
        localStorage.removeItem('atom-progress');
        const baseTs = 1770000000000;
        const devA = {
          version: 1,
          cards: {
            'commons-from-the-soil-ch1': {
              box: 1, due: baseTs + 3 * 86400000, lastAt: baseTs, lastResult: 'correct',
              seen: true, seededAt: baseTs - 86400000, reviews: 2, lapses: 0, weak: false,
              history: [{ at: baseTs - 86400000, correct: true, kind: 'initial' }, { at: baseTs, correct: true, kind: 'due' }]
            }
          },
          applications: {
            '乡土中国-交互式教程#ch1': { text: '甲设备判断：应分领域考察该村乡土条件是否保留。', criteria: [true, false], at: '2026-12-20T08:00:00.000Z' }
          },
          reading: { '乡土中国-交互式教程#ch1': { at: '2026-12-20T07:00:00.000Z' } }
        };
        localStorage.setItem('ib-learning-v1', JSON.stringify(devA));

        const devBPayload = {
          'ib-learning-v1': JSON.stringify({
            version: 1,
            cards: {
              '原子习惯-交互式教程:ch02': {
                box: 0, due: baseTs + 86400000, lastAt: null, lastResult: null,
                seen: true, seededAt: baseTs, reviews: 0, lapses: 0, weak: false, history: []
              }
            },
            applications: {
              '乡土中国-交互式教程#ch1': { text: '乙设备判断：熟人往来与市场交易在同一村庄可以并存。', criteria: [false, true], at: '2026-12-21T08:00:00.000Z' }
            },
            reading: { '原子习惯-交互式教程#ch02': { at: '2026-12-21T07:00:00.000Z' } }
          })
        };
        const preview = IBExperiment.previewImport(devBPayload, 'merge');
        const r1 = IBExperiment.applyImportData(devBPayload, 'merge');
        const after1 = JSON.parse(localStorage.getItem('ib-learning-v1'));
        const r2 = IBExperiment.applyImportData(devBPayload, 'merge');
        const after2 = JSON.parse(localStorage.getItem('ib-learning-v1'));

        // 测试写入中断自动回滚
        const snapBeforeFail = localStorage.getItem('ib-learning-v1');
        const failPayload = {
          'voice-refit-note:rollback-test': 'should-not-stick',
          'ib-learning-v1': JSON.stringify({ version: 1, cards: {}, applications: {}, reading: { '测试#ch1': { at: '2026-12-22T00:00:00.000Z' } } })
        };
        const origSet = Storage.prototype.setItem;
        let writes = 0;
        let failCaught = false;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'ib-learning-v1' && writes++ === 0) throw new Error('SimulatedQuotaError');
          return origSet.call(this, k, v);
        };
        try {
          IBExperiment.applyImportData(failPayload, 'merge');
        } catch (_) {
          failCaught = true;
        } finally {
          Storage.prototype.setItem = origSet;
        }
        const rolledBackOk = failCaught && localStorage.getItem('ib-learning-v1') === snapBeforeFail && localStorage.getItem('voice-refit-note:rollback-test') === null;

        // 验收书架与复习中心口径一致：原子习惯 ch02 已读应使书架显示在读 >= 1 且总进度 >= 2
        renderOverview();
        renderGrid();
        const shelfStatDone = Number(document.getElementById('statDone').textContent);
        const shelfReading = Number(document.getElementById('statReading').textContent);
        return {
          conflicts: preview.conflicts.length,
          hasBothBooks: !!(after1.cards['commons-from-the-soil-ch1'] && after1.cards['原子习惯-交互式教程:ch02']),
          hasBothApps: after1.applications['乡土中国-交互式教程#ch1'].text.includes('甲设备判断') && after1.applications['乡土中国-交互式教程#ch1'].text.includes('乙设备判断'),
          idempotentReviews: after1.cards['commons-from-the-soil-ch1'].reviews === 2 && after2.cards['commons-from-the-soil-ch1'].reviews === 2,
          idempotentAppText: after1.applications['乡土中国-交互式教程#ch1'].text === after2.applications['乡土中国-交互式教程#ch1'].text,
          rolledBackOk,
          shelfStatDone, shelfReading
        };
      })()`);
      check("备份合并：跨书不覆盖、冲突保留双份文本、重复导入幂等且写入中断自动回滚", mergeRegression.conflicts === 1 && mergeRegression.hasBothBooks && mergeRegression.hasBothApps && mergeRegression.idempotentReviews && mergeRegression.idempotentAppText && mergeRegression.rolledBackOk, JSON.stringify(mergeRegression));
      check("书架与复习中心统计一致：深度教程点已读后书架同步计入在读与总进度", mergeRegression.shelfStatDone >= 2 && mergeRegression.shelfReading >= 1, JSON.stringify({ done: mergeRegression.shelfStatDone, reading: mergeRegression.shelfReading }));

      // 回归测试：存储写入失败不伪造“已保存”，恢复后点重试成功并自动建复习卡
      const soilUrl = `${base}/books/${encodeURIComponent("乡土中国-交互式教程")}/index.html`;
      await navigate(soilUrl, 900);
      const writeFailRes = await evalJs(`(() => {
        localStorage.removeItem('ib-learning-v1');
        localStorage.removeItem('commons-from-the-soil-progress');
        const apply = document.querySelector('#ch2 .apply-task');
        apply.open = true;
        const ta = apply.querySelector('.apply-input');
        const txt = '这是一个至少二十字的迁移判断测试文本，用来确认存储失败时不会提示已保存。';
        ta.value = txt;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        apply.querySelector('[data-apply-check="0"]').click();
        const origSet = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'ib-learning-v1') throw new DOMException('QuotaExceeded', 'QuotaExceededError');
          return origSet.call(this, k, v);
        };
        apply.querySelector('.apply-save').click();
        const failStatus = apply.querySelector('.apply-status').textContent;
        const recoveryShown = !apply.querySelector('.apply-recovery').hidden;
        const textKept = ta.value === txt;
        Storage.prototype.setItem = origSet;
        apply.querySelector('[data-apply-recover="retry"]').click();
        const retryStatus = apply.querySelector('.apply-status').textContent;
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const hasCard = !!(store.cards && store.cards['commons-from-the-soil-ch2']);
        return { failStatus, recoveryShown, textKept, retryStatus, hasCard };
      })()`);
      check("存储写入失败：绝不提示已保存，保留输入并提供重试；恢复后重试落盘且自动建卡", !writeFailRes.failStatus.includes('已保存') && writeFailRes.failStatus.includes('失败') && writeFailRes.recoveryShown && writeFailRes.textKept && writeFailRes.retryStatus.includes('已保存') && writeFailRes.hasCard, JSON.stringify(writeFailRes));

      // 回归测试：初答错入薄弱点、1秒内提前重答不进已巩固、到期后逐步恢复再巩固 + 回读直达原章节 + 选项洗牌
      const spacedClock = await evalJs(`(() => {
        const q1 = window.COMMONS_BOOK.chapters[0];
        const wrongChoice = (q1.answer + 1) % 4;
        const form = document.querySelector('.quickcheck[data-chapter="ch1"]');
        form.querySelector('input[value="' + wrongChoice + '"]').click();
        form.requestSubmit();
        const store = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const c = store.cards[q1.cardId];
        return {
          weak: c?.weak, lapses: c?.lapses, box: c?.box,
          understood: document.getElementById('stageUnderstood').textContent,
          solid: document.getElementById('stageSolid').textContent
        };
      })()`);
      check("初答错立即记入薄弱点且未巩固", spacedClock.weak === true && spacedClock.lapses === 1 && spacedClock.box === 0 && spacedClock.understood === '0' && spacedClock.solid === '0', JSON.stringify(spacedClock));

      await navigate(`${base}/learn.html?card=commons-from-the-soil-ch1`, 900);
      const earlyRetryRes = await evalJs(`(() => {
        const weakBefore = Number(document.getElementById('countWeak').textContent);
        const card = IB_LEARNING_CATALOG.books['乡土中国-交互式教程'].cards.find(c => c.chapterId === 'ch1');
        const order1 = [...document.querySelectorAll('.review-option')].map(b => Number(b.dataset.option));
        document.querySelector('.review-option[data-option="' + card.answer + '"]').click();
        const fbEarly = document.querySelector('.review-feedback')?.textContent || '';
        const storeAfterEarly = JSON.parse(localStorage.getItem('ib-learning-v1') || '{}');
        const cEarly = storeAfterEarly.cards[card.id];
        const solidAfterEarly = document.getElementById('statSolid').textContent;

        // 模拟 10 分钟到期后答对：移出薄弱点并排到明天，仍未直接进入已巩固
        storeAfterEarly.cards[card.id].due = Date.now() - 1000;
        localStorage.setItem('ib-learning-v1', JSON.stringify(storeAfterEarly));
        const cRecovered = IBLearning.grade(card.id, true);

        // 模拟次日到期后再答对：正式晋级为已巩固（box === 1）
        const s2 = JSON.parse(localStorage.getItem('ib-learning-v1'));
        s2.cards[card.id].due = Date.now() - 1000;
        localStorage.setItem('ib-learning-v1', JSON.stringify(s2));
        const cPromoted = IBLearning.grade(card.id, true);

        // 检查单卡小结的“再读一遍相关章节”链接指向 #ch1，且 ch5 单卡指向 #ch5
        document.querySelector('[data-action="next"]').click();
        const rereadHref = document.querySelector('#reviewStage a[href*="#ch1"]')?.getAttribute('href') || '';
        return {
          weakBefore, order1, fbEarly, solidAfterEarly,
          earlyBox: cEarly.box, earlyWeak: cEarly.weak,
          recoveredOutcome: cRecovered.outcome, recoveredBox: cRecovered.box, recoveredWeak: cRecovered.weak,
          promotedOutcome: cPromoted.outcome, promotedBox: cPromoted.box,
          rereadHref
        };
      })()`);
      check("刚答错后立即重答不计已巩固；到期恢复再经次日回忆才进入已巩固", earlyRetryRes.weakBefore >= 1 && earlyRetryRes.earlyBox === 0 && earlyRetryRes.earlyWeak === true && earlyRetryRes.solidAfterEarly === '0' && earlyRetryRes.fbEarly.includes('提前练习') && earlyRetryRes.recoveredOutcome === 'recovered' && earlyRetryRes.recoveredBox === 0 && earlyRetryRes.recoveredWeak === false && earlyRetryRes.promotedOutcome === 'promoted' && earlyRetryRes.promotedBox === 1 && earlyRetryRes.rereadHref.endsWith('#ch1'), JSON.stringify(earlyRetryRes));

      await navigate(`${base}/learn.html?card=commons-from-the-soil-ch5`, 800);
      const rereadCh5 = await evalJs(`(() => {
        const card = IB_LEARNING_CATALOG.books['乡土中国-交互式教程'].cards.find(c => c.chapterId === 'ch5');
        const orderA = [...document.querySelectorAll('.review-option')].map(b => b.dataset.option).join(',');
        document.querySelector('.review-option[data-option="' + card.answer + '"]').click();
        document.querySelector('[data-action="next"]').click();
        const rereadHref = document.querySelector('#reviewStage a.ghost')?.getAttribute('href') || '';
        const routeLink = document.querySelector('.route-step a.learn-btn')?.getAttribute('href') || '';
        return { orderA, rereadHref, routeLink };
      })()`);
      check("复习回读与 15 分钟建议直达原章节，不再退回书目首页", rereadCh5.rereadHref.endsWith('#ch5') && (rereadCh5.routeLink.includes('#') || rereadCh5.routeLink.includes('/chapters/')), JSON.stringify(rereadCh5));

      const routeLabels = await evalJs(`(() => {
        const links = [...document.querySelectorAll('.route-step a.learn-btn:not(.ghost)')];
        return ['light', 'dark'].map(theme => {
          document.documentElement.dataset.theme = theme;
          return links.filter(a => {
            const style = getComputedStyle(a);
            return a.textContent.trim() && style.color !== style.backgroundColor;
          }).length;
        });
      })()`);
      check("六条路线的 18 个起点链接在日夜主题下均有文字且与底色不同", routeLabels.every(n => n === 18), JSON.stringify(routeLabels));

      // 回归测试：书架首页移动端 (390x844) 与桌面端 (1440x900) 首屏可见搜索框与首张书卡
      await setViewport(390, 844, true);
      await navigate(`${base}/index.html`, 800);
      await evalJs(`localStorage.clear(); true`);
      await navigate(`${base}/index.html`, 800);
      const mobileShelfFold = await evalJs(`(() => {
        const sr = document.getElementById('searchInput').getBoundingClientRect();
        const card = document.querySelector('#bookGrid .card')?.getBoundingClientRect();
        const todayOpen = document.getElementById('todayDetails')?.open;
        const routesOpen = document.getElementById('routesDetails')?.open;
        return {
          searchTop: Math.round(sr.top), cardTop: card ? Math.round(card.top) : 9999,
          vh: window.innerHeight, overflow: document.documentElement.scrollWidth - window.innerWidth,
          todayOpen, routesOpen
        };
      })()`);
      check("390×844 手机首屏：搜索框与首张书卡均在首屏内，热身与路线默认收起", mobileShelfFold.searchTop < 420 && mobileShelfFold.cardTop < mobileShelfFold.vh && mobileShelfFold.overflow <= 0 && !mobileShelfFold.todayOpen && !mobileShelfFold.routesOpen, JSON.stringify(mobileShelfFold));

      await setViewport(1440, 900, false);
      await navigate(`${base}/index.html`, 800);
      const desktopShelfFold = await evalJs(`(() => {
        const sr = document.getElementById('searchInput').getBoundingClientRect();
        const card = document.querySelector('#bookGrid .card')?.getBoundingClientRect();
        return { searchTop: Math.round(sr.top), cardTop: card ? Math.round(card.top) : 9999, vh: window.innerHeight };
      })()`);
      check("1440×900 桌面首屏：搜索框与首行书卡均在首屏内", desktopShelfFold.searchTop < 380 && desktopShelfFold.cardTop < 650, JSON.stringify(desktopShelfFold));

      await navigate(`${base}/index.html`, 800);
      await evalJs(`localStorage.removeItem('ib-learning-v1'); true`);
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
  if (environmentNotes.length) {
    console.log(`已忽略 ${environmentNotes.length} 条无头环境无法创建 WebGL 上下文的提示（仅 Three.js 环境报错，非页面逻辑异常）。`);
  }
  if (errors.length) {
    console.log(errors.slice(0, 30).join("\n"));
  }
  process.exit(failed.length || errors.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
