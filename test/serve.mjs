// node serve.mjs <port> <static dir> <fake port> [think]
import { Miniflare, Log, LogLevel } from "miniflare"; import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path";
const [port, dir, fake, extra] = process.argv.slice(2), R = process.env.SERVER || path.resolve(import.meta.dirname, "../server");
const o = await build({ entryPoints: [R + "/index.js"], bundle: true, format: "esm", write: false, external: ["cloudflare:workers"], target: "es2022", nodePaths: [path.resolve(import.meta.dirname, "node_modules"), R + "/node_modules"], logLevel: "error" });
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".m4a": "audio/mp4", ".mp3": "audio/mpeg" };
const F = "http://localhost:" + fake, B = "http://localhost:" + port;
const cfg = Object.assign({ firebaseUrl: "https://lib.internal/?localhost", itunesBase: B + "/itunes", deezerBase: B + "/deezer", lrclibBase: "", think: 0.5, resolveGapMs: 200 }, JSON.parse(extra || "{}"));
const mf = new Miniflare({
  port: Number(port), host: "0.0.0.0", log: new Log(LogLevel.WARN), modules: [{ type: "ESModule", path: "index.js", contents: o.outputFiles[0].text }], compatibilityDate: "2026-07-01",
  durableObjects: { ROOM: { className: "GameRoom", useSQLite: true }, LIB: { className: "Library", useSQLite: true } },
  bindings: { TEST: process.env.PROD ? "" : JSON.stringify(cfg), TEST_FAKE: F, FIREBASE_PROJECT: "music-kill", ADMIN_UID: "admin-uid", JWKS_URL: F + "/jwks", IMPORT_FROM: process.env.IMPORT_FROM || "" },
  unsafeEvalBinding: "EVAL",
  serviceBindings: { ASSETS: async (req) => { let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response("not found", { status: 404 }); return new Response(fs.readFileSync(f), { headers: { "content-type": T[path.extname(f)] || "application/octet-stream" } }); } },
});
await mf.ready; console.log("ready", port, Math.round(o.outputFiles[0].text.length / 1024) + "KB");
