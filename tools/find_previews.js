// 補齊歌單的試聽連結：把 docs/bank.json 裡還沒有原曲片段的歌到 Apple 查好，存進 data/previews.json。
// 補好的歌一開房就能用，不用等房主的手機一首一首查（iPhone 查 Apple 還會被轉去「音樂」App）。
//
// 不會自動執行：加歌時由幫忙加歌的人（Claude）順手跑一次（要先 npm install --no-save opencc-js@1.0.5；走代理時加 NODE_USE_ENV_PROXY=1）。
// 卡拉OK、純伴奏、鋼琴、音樂盒、混音、加速版不採用（src/host.js 的 mkIsCover）；跑完仍要核對對到的歌手是不是原唱。比對規則直接用遊戲的 src/host.js，兩邊一定一樣。
// 用法：node tools/find_previews.js --out found.json [--base https://itunes.apple.com] [--gap 3300] [--max 0] [--prefix 試聽網址的開頭，測試用]
//       node tools/find_previews.js --apply found.json      把查到的結果併進 data/previews.json
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const PRE = path.join(ROOT, "data", "previews.json");
const readPre = () => JSON.parse(fs.readFileSync(PRE, "utf8"));

if (arg("apply")) {
  const got = JSON.parse(fs.readFileSync(arg("apply"), "utf8")), pre = readPre();
  Object.assign(pre.p, got.p);
  pre.nf = Object.assign(pre.nf || {}, got.nf);
  for (const k of Object.keys(got.p)) delete pre.nf[k];
  pre.log = got.log;
  fs.writeFileSync(PRE, JSON.stringify(pre));
  console.log("併入", Object.keys(got.p).length, "首");
  process.exit(0);
}

const BASE = arg("base", "https://itunes.apple.com").replace(/\/$/, ""), GAP = Number(arg("gap", 3300)), MAX = Number(arg("max", 0)), OUT = arg("out", "found.json");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESK = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";
let last = 0, blocked = 0, asked = 0;
const seen = {}; // 試聽網址 → 歌名 / 歌手 / 專輯，最後印出來核對
async function slow() { const w = last + GAP - Date.now(); if (w > 0) await sleep(w); last = Date.now(); asked++; }

// 遊戲的 host.js 在瀏覽器裡跑：給它一個最小的假視窗，JSONP 換成 fetch
function loadHost() {
  let s2t = (x) => x, t2s = (x) => x;
  try { const O = require("opencc-js"); s2t = O.Converter({ from: "cn", to: "tw" }); t2s = O.Converter({ from: "tw", to: "cn" }); }
  catch (e) { console.warn("沒有安裝 opencc-js：不做簡繁轉換（只適合測試）"); }
  const box = { console, setTimeout, clearTimeout, URL, navigator: { userAgent: "node" }, localStorage: { getItem: () => null, setItem() {}, length: 0 } };
  box.window = box; box.MK_CONFIG = { itunesBase: BASE, resolveGapMs: 1 };
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "src", "host.js"), "utf8"), box);
  box.mkS2T = Promise.resolve(s2t); box.mkT2S = Promise.resolve(t2s);
  box.mkLoadS2T = () => box.mkS2T; box.mkLoadT2S = () => box.mkT2S;
  box.mkDeezerFind = () => Promise.resolve({ weak: null, err: "" }); // 只存 Apple 的（Deezer 的連結會過期）
  box.mkJsonp = async (url) => {
    for (let t = 0; ; t++) {
      await slow();
      const r = await fetch(url, { headers: { "User-Agent": DESK } }).catch((e) => ({ ok: false, status: String(e.message) }));
      if (r.ok) { // 有沒有包成 JSONP 都可以
        blocked = 0;
        const d = JSON.parse((await r.text()).replace(/^\s*[\w$]*\(/, "").replace(/\);?\s*$/, ""));
        (d.results || []).forEach((x) => { if (x.previewUrl && !seen[x.previewUrl]) seen[x.previewUrl] = [x.trackName, x.artistName, x.collectionName].join(" / "); });
        return d;
      }
      if (t >= 2) { blocked++; throw new Error("Apple 回應 " + r.status); }
      await sleep(GAP * 15 * (t + 1)); // 查太快：等久一點再試
    }
  };
  return box;
}

// 順便檢查 Apple 對 iPhone 的反應：/search 會不會被轉走、//search 有沒有資料
async function probe() {
  const out = {};
  for (const [who, ua] of [["電腦", DESK], ["iPhone", PHONE]]) for (const way of ["/search", "//search"]) {
    await slow();
    try {
      const r = await fetch(BASE + way + "?term=" + encodeURIComponent("薛之謙") + "&country=TW&media=music&entity=song&limit=5&callback=cb", { headers: { "User-Agent": ua }, redirect: "manual" });
      const body = r.status === 200 ? await r.text() : "";
      out[who + " " + way] = r.status + (r.headers.get("location") ? " → " + r.headers.get("location").slice(0, 40) : "") + (body ? (/^\s*cb\(/.test(body) ? " 有資料" : " 內容不對") + "（" + ((/"resultCount"\s*:\s*(\d+)/.exec(body) || [])[1] || "?") + " 筆）" : "");
    } catch (e) { out[who + " " + way] = "失敗 " + e.message; }
  }
  return out;
}

(async () => {
  const pre = readPre(), bank = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "bank.json"), "utf8")).songs;
  const old = Date.now() - 45 * 86400000, nf = pre.nf || {}, H = loadHost(), h = Object.create(H.MKHost.prototype);
  const key = (x) => x.t + "|" + x.a;
  let todo = bank.filter((x) => !x.p && !(nf[key(x)] > old));
  if (MAX) todo = todo.slice(0, MAX);
  const got = { p: {}, nf: {}, who: {}, log: { ts: Date.now(), todo: todo.length, probe: await probe() } };
  console.log("要查", todo.length, "首；Apple 的反應：", got.log.probe);
  const cut = (u, head) => (u && u.indexOf(head) === 0 ? u.slice(head.length) : "");
  function keep(x, f) {
    const p = cut(f.u, arg("prefix", pre.pre.u)), r = (/^https:\/\/is\d+-ssl\.mzstatic\.com\/image\/thumb\/(.+)\/200x200[a-z]*\.jpg$/.exec(f.a || "") || [])[1] || "";
    if (!p) return false;
    got.p[key(x)] = [p, r]; got.who[key(x)] = seen[f.u] || ""; return true;
  }
  const save = () => { got.log.found = Object.keys(got.p).length; got.log.nf = Object.keys(got.nf).length; got.log.asked = asked; fs.writeFileSync(OUT, JSON.stringify(got)); };
  const song = (x) => ({ title: x.t, alts: x.x || [], artist: x.a, cat: x.c, store: x.st || "", search: { kw: x.q || "" } });

  // 先看歌手自己的作品目錄：一般搜尋常漏掉本人的原版（例如熱狗、頑童MJ116、Green Day），目錄裡才有
  const s2t = await H.mkS2T, L = (t) => H.mkLoose(s2t(String(t || "")));
  async function catalog(a, st) {
    const q = await H.mkJsonp(BASE + "/search?term=" + encodeURIComponent(a) + "&country=" + st + "&media=music&entity=musicArtist&limit=5"), w = L(a), out = [];
    const same = (n) => { const x = L(n); return x === w || (/[\u4e00-\u9fff\uac00-\ud7af\u3040-\u30ff]/.test(w) && x.indexOf(w) >= 0 && /^[a-z0-9]*$/.test(x.replace(w, ""))); };
    for (const r of (q.results || []).filter((r) => r.artistId && same(r.artistName)).slice(0, 2)) out.push(...((await H.mkJsonp(BASE + "/lookup?id=" + r.artistId + "&country=" + st + "&entity=song&limit=200")).results || []).filter((s) => s.previewUrl));
    return out;
  }
  const mine = {};
  todo.forEach((x) => { if (!x.q) { const a = x.a.split("、")[0].trim(); (mine[a] = mine[a] || []).push(x); } });
  for (const a of Object.keys(mine)) for (const st of (H.MK_STORES[mine[a][0].c] || ["TW"]).slice(0, 2)) {
    const list = mine[a].filter((x) => !got.p[key(x)]);
    if (!list.length || blocked >= 3) continue;
    try {
      const songs = await catalog(a, st);
      list.forEach((x) => {
        const want = [x.t].concat(x.x || []).map(L);
        const s = songs.find((s) => { const t = H.mkAmClean(s.trackName); return t && want.indexOf(L(t)) >= 0 && !H.mkIsCover(s, song(x)); });
        if (s) keep(x, { u: s.previewUrl, a: (s.artworkUrl100 || "").replace("100x100", "200x200") });
      });
      save();
    } catch (e) { console.log(a, "目錄查不到：", e.message); }
  }
  // 同一位歌手缺兩首以上：整批查
  const by = {};
  todo.forEach((x) => { if (!x.q) x.a.split("、").forEach((a) => { (by[a.trim()] = by[a.trim()] || []).push(x); }); });
  for (const a of Object.keys(by).filter((n) => by[n].length >= 2)) {
    const list = by[a].filter((x) => !got.p[key(x)]);
    if (!list.length || blocked >= 3) continue;
    try {
      const r = await h.fetchArtistAM(a, list[0].c, list.map((x) => [x.t].concat(x.x || [])));
      const at = {};
      r.songs.forEach((s) => [s.title].concat(s.alts).forEach((t) => { at[H.mkLoose(t)] = at[H.mkLoose(t)] || s; }));
      let n = 0;
      list.forEach((x) => { const s = [x.t].concat(x.x || []).map((t) => at[H.mkLoose(t)]).find(Boolean); if (s && keep(x, { u: s.preview, a: s.art })) n++; });
      console.log(a, n + "/" + list.length); save();
    } catch (e) { console.log(a, "查不到：", e.message); H.mkAppleReset(); }
  }
  // 剩下的一首一首查
  for (const x of todo) {
    if (got.p[key(x)]) continue;
    if (blocked >= 3) { console.log("Apple 一直拒絕，先到這裡，下次再查"); break; }
    H.mkAppleReset();
    const f = await h.findPreview(song(x)).catch((e) => ({ err: e.message }));
    if (f && f.u && keep(x, f)) continue;
    if (!f) got.nf[key(x)] = Date.now(); else if (f.err) console.log(key(x), f.err);
    if (asked % 20 === 0) save();
  }
  save();
  console.log("核對是不是原唱原版：");
  Object.keys(got.who).forEach((k) => console.log("  " + k + " → " + got.who[k]));
  console.log("查到", got.log.found, "首，Apple 沒有的", got.log.nf, "首，共問了", asked, "次");
})();
