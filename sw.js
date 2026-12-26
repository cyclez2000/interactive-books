/* 交互式书房 Service Worker
 * - 首屏壳预缓存
 * - 单书按访问自动缓存 + Stale-While-Revalidate（不阻塞首次加载）
 * - 一键离线全库（postMessage: IB_CACHE_ALL），回传真实进度
 * 资源清单由 tools/build_sw_manifest.py 生成到 sw-manifest.js。
 */
/* global importScripts, self, caches, fetch, Response, Request, URL */
importScripts("./sw-manifest.js");

const MANIFEST = self.IB_SW_MANIFEST || { version: "dev", shell: [], full: [] };
const VERSION = MANIFEST.version || "dev";
const SHELL_CACHE = "ib-shell-" + VERSION;
const RUNTIME_CACHE = "ib-runtime-" + VERSION;
const LIBRARY_CACHE = "ib-library-" + VERSION;
const KEEP = [SHELL_CACHE, RUNTIME_CACHE, LIBRARY_CACHE];
const SCOPE = self.registration.scope;

function abs(url) {
  return new URL(url, SCOPE).href;
}

const KNOWN_HTML_PATHS = new Set(
  [abs("./")].concat((MANIFEST.shell || []).concat(MANIFEST.full || []).map(abs))
    .map((href) => {
      try { return new URL(href).pathname; } catch (_) { return ""; }
    })
    .filter((p) => p && (p.endsWith(".html") || p.endsWith("/")))
);

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  await Promise.all((MANIFEST.shell || []).map(async (rel) => {
    try {
      const url = abs(rel);
      const res = await fetch(new Request(url, { cache: "reload" }));
      if (res && res.ok) {
        await cache.put(url, res.clone());
        if (rel === "./index.html") {
          await cache.put(abs("./"), res.clone());
        }
      }
    } catch (_) { /* 单个壳资源失败不阻塞安装 */ }
  }));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    await precacheShell();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith("ib-") && !KEEP.includes(n)).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function cacheFirstLookup(request) {
  const cachesToCheck = await Promise.all([caches.open(SHELL_CACHE), caches.open(RUNTIME_CACHE), caches.open(LIBRARY_CACHE)]);
  for (const cache of cachesToCheck) {
    const hit = await cache.match(request, { ignoreSearch: false });
    if (hit) return hit;
  }
  /* 仅对已知静态 HTML 页面在精确匹配失败后，按无查询参数的规范路径查缓存，
     浏览器地址栏保留 ?card= / ?route= 等参数供页面脚本读取。 */
  try {
    const url = new URL(request.url);
    if (url.search && KNOWN_HTML_PATHS.has(url.pathname)) {
      const stripped = url.origin + url.pathname;
      for (const cache of cachesToCheck) {
        const hit = await cache.match(stripped, { ignoreSearch: false });
        if (hit) return hit;
      }
    }
  } catch (_) { /* ignore malformed URL */ }
  return null;
}

async function rememberRuntime(request, response) {
  if (!response || !response.ok || response.type !== "basic") return;
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
    const url = new URL(request.url);
    if (url.search && KNOWN_HTML_PATHS.has(url.pathname)) {
      await cache.put(url.origin + url.pathname, response.clone());
    }
  } catch (_) { /* 忽略不可缓存响应 */ }
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) await rememberRuntime(request, response.clone());
    return response;
  } catch (err) {
    const hit = await cacheFirstLookup(request);
    if (hit) return hit;
    const shell = await caches.match(abs("./index.html"));
    if (shell) return shell;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;
  try { url = new URL(request.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // 导航：先取缓存保离线，再后台更新；首次访问仍直连网络。
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const hit = await cacheFirstLookup(request);
      if (hit) {
        event.waitUntil(fetch(request).then(async (res) => {
          if (res && res.ok) await rememberRuntime(request, res.clone());
          return res;
        }).catch(() => {}));
        return hit;
      }
      return networkFirstNavigation(request);
    })());
    return;
  }

  event.respondWith((async () => {
    const hit = await cacheFirstLookup(request);
    if (hit) {
      event.waitUntil(fetch(request).then(async (res) => {
        if (res && res.ok) await rememberRuntime(request, res.clone());
        return res;
      }).catch(() => {}));
      return hit;
    }
    try {
      const response = await fetch(request);
      if (response && response.ok) await rememberRuntime(request, response.clone());
      return response;
    } catch (err) {
      throw err;
    }
  })());
});

async function runFullCache(client) {
  const urls = Array.from(new Set(MANIFEST.full || []));
  const total = urls.length;
  let done = 0;
  let failed = 0;
  const queue = urls.slice();
  const cache = await caches.open(LIBRARY_CACHE);
  const post = (payload) => {
    try { client && client.postMessage(payload); } catch (_) { /* client 已关闭 */ }
  };
  post({ type: "IB_CACHE_PROGRESS", done: 0, total, failed: 0 });
  const worker = async () => {
    while (queue.length) {
      const rel = queue.shift();
      try {
        const url = abs(rel);
        const req = new Request(url, { cache: "no-cache" });
        const res = await fetch(req);
        if (!res || !res.ok) throw new Error("bad status");
        await cache.put(url, res);
      } catch (_) {
        failed += 1;
      }
      done += 1;
      post({ type: "IB_CACHE_PROGRESS", done, total, failed });
    }
  };
  await Promise.all(Array.from({ length: 6 }, () => worker()));
  post({ type: "IB_CACHE_DONE", done, total, failed, ok: failed === 0, books: MANIFEST.books || 66, version: VERSION });
}

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "IB_CACHE_ALL") {
    const client = event.source || event.ports && event.ports[0];
    const task = runFullCache(client);
    event.waitUntil(task);
  } else if (data.type === "IB_CACHE_STATUS") {
    const client = event.source;
    if (client) client.postMessage({ type: "IB_CACHE_INFO", version: VERSION, total: (MANIFEST.full || []).length, books: MANIFEST.books || 66 });
  }
});
