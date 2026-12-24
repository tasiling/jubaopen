// node serve.mjs <port> <static dir> <fake port> [think]
import { Miniflare, Log, LogLevel } from "miniflare"; import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path";
const [port, dir, fake, extra] = process.argv.slice(2), R = process.env.SERVER || path.resolve(import.meta.dirname, "../server");
const o = await build({ entryPoints: [R + "/index.js"], bundle: true, format: "esm", write: false, external: ["cloudflare:workers"], target: "es2022", nodePaths: [path.resolve(import.meta.dirname, "node_modules"), R + "/node_modules"], logLevel: "error" });
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".m4a": "audio/mp4", ".mp3": "audio/mpeg" };
const F = "http://localhost:" + fake, B = "http://localhost:" + port;
const cfg = Object.assign({ firebaseUrl: "https://lib.internal/?localhost", itunesBase: B + "/itunes", deezerBase: B + "/deezer", lrclibBase: "", think: 0.5, resolveGapMs: 200 }, JSON.parse(extra || "{}"));
// 網頁和圖片：照 Cloudflare 的做法送快取設定。沒有另外設定的檔案是「每次都要回來問有沒有更新」，dist/_headers 可以指定哪些路徑能久放。
// ASSET_LAG=毫秒：模擬手機網路的延遲；ASSET_LOG=檔案：記下每一次要求（測試用來數圖片被重新要求幾次）
const RULES = (() => { const f = path.join(dir, "_headers"), out = []; if (!fs.existsSync(f)) return out; let cur = null; for (const l of fs.readFileSync(f, "utf8").split("\n")) { if (!l.trim() || l.trim().startsWith("#")) continue; if (!/^\s/.test(l)) out.push(cur = { p: l.trim(), h: {} }); else if (cur) { const i = l.indexOf(":"); cur.h[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); } } return out; })();
const hit = (r, p) => (r.p.endsWith("*") ? p.startsWith(r.p.slice(0, -1)) : p === r.p);
async function assets(req) {
  let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(dir, p);
  if (!f.startsWith(dir) || p === "/_headers" || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("not found", { status: 404 });
  const st = fs.statSync(f), h = { "content-type": T[path.extname(f)] || "application/octet-stream", "cache-control": "public, max-age=0, must-revalidate", etag: '"' + st.size + "-" + Math.round(st.mtimeMs) + '"' };
  for (const r of RULES) if (hit(r, p)) Object.assign(h, r.h);
  const same = req.headers.get("if-none-match") === h.etag;
  if (process.env.ASSET_LOG) fs.appendFileSync(process.env.ASSET_LOG, (same ? 304 : 200) + " " + p + "\n");
  if (process.env.ASSET_LAG) await new Promise((ok) => setTimeout(ok, Number(process.env.ASSET_LAG)));
  return same ? new Response(null, { status: 304, headers: h }) : new Response(fs.readFileSync(f), { headers: h });
}
const mf = new Miniflare({
  port: Number(port), host: "0.0.0.0", log: new Log(LogLevel.WARN), modules: [{ type: "ESModule", path: "index.js", contents: o.outputFiles[0].text }], compatibilityDate: "2026-07-01",
  durableObjects: { ROOM: { className: "GameRoom", useSQLite: true }, LIB: { className: "Library", useSQLite: true } },
  bindings: { TEST: process.env.PROD ? "" : JSON.stringify(cfg), TEST_FAKE: F, FIREBASE_PROJECT: "music-kill", ADMIN_UID: "admin-uid", JWKS_URL: F + "/jwks", IMPORT_FROM: process.env.IMPORT_FROM || "" },
  unsafeEvalBinding: "EVAL",
  serviceBindings: { ASSETS: assets },
});
await mf.ready; console.log("ready", port, Math.round(o.outputFiles[0].text.length / 1024) + "KB");
