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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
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
  const dbgPort = 9300 + (process.pid % 400);
  const profile = path.join(os.tmpdir(), `ib-browser-qa-${process.pid}`);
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
      pendingErrors = [];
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
      const errs = pendingErrors.slice();
      pendingErrors = [];
      return { ...info, errs };
    };
    const check = (name, ok, detail = "") => {
      results.push({ name, ok, detail });
      console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
    };

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Log.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

    // 首页
    {
      const r = await navigate(`${base}/index.html`, 1200);
      const cardCount = await evalJs(`document.querySelectorAll('#bookGrid > *').length`);
      check("书架首页加载", r.errs.length === 0 && r.textLen > 500, `cards=${cardCount}, errors=${r.errs.length}`);
      check("书架显示 33 本书", cardCount === 33, `cards=${cardCount}`);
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
        } else {
          check("手记自动保存与刷新恢复", false, "未找到 data-refit-note 输入框");
        }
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
    }
  } finally {
    try { ws?.close(); } catch {}
    try { spawnSync("taskkill", ["/pid", String(browser.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
    try { server.close(); } catch {}
    await sleep(300);
    wipeDir(profile);
  }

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
