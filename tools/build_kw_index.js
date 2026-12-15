// 關鍵字接唱的歌詞索引（給「直接唱、系統自己認歌」用）——命令列版
//
// 平常請用曲庫管理頁的「建立歌詞索引」：在瀏覽器裡建好、存進資料庫。
// 這支程式建的是放在網站上的靜態檔（data/kwidx），測試和備用時用。兩邊用的是同一份程式（src/kwbuild.js）。
//
// 用法：node tools/build_kw_index.js [--base https://lrclib.net] [--bank docs/bank.json] [--out data/kwidx] [--max 0] [--conc 3]
const fs = require("fs"), path = require("path");
const K = require("../src/kwbuild.js");

const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg("base", "https://lrclib.net").replace(/\/$/, "");
const BANK = arg("bank", "docs/bank.json");
const OUT = arg("out", "data/kwidx");
const MAX = Number(arg("max", 0));
const CONC = Number(arg("conc", 3));

let s2t = (x) => x, t2s = (x) => x;
try {
  const OpenCC = require("opencc-js");
  s2t = OpenCC.Converter({ from: "cn", to: "tw" });
  t2s = OpenCC.Converter({ from: "tw", to: "cn" });
} catch (e) { console.warn("沒有安裝 opencc-js：不做簡繁轉換（只適合測試）"); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url) {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "jubaopen-kwidx/" + K.VERSION + " (https://github.com/tasiling/jubaopen)" } });
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (t + 1)); continue; }
      if (!r.ok) return [];
      return await r.json();
    } catch (e) { await sleep(1500 * (t + 1)); }
  }
  return [];
}

(async () => {
  const bank = JSON.parse(fs.readFileSync(BANK, "utf8"));
  let songs = K.pickSongs(bank.songs);
  if (MAX) songs = songs.slice(0, MAX);
  const entries = {};
  let done = 0, found = 0, i = 0;
  async function worker() {
    while (i < songs.length) {
      const s = songs[i++];
      const lines = await K.lyricsOf(s, { base: BASE, s2t, t2s, getJSON });
      done++;
      if (done % 100 === 0) console.log(`已查 ${done}/${songs.length} 首，找到歌詞 ${found} 首`);
      if (!lines) continue;
      found++;
      entries[s.k] = K.songEntry(lines);
      if (CONC > 1) await sleep(120);
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  const out = K.assemble(entries, { songs: songs.length, found });
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  Object.keys(out.files).forEach((f) => fs.writeFileSync(path.join(OUT, f + ".json"), JSON.stringify(out.files[f])));
  Object.keys(out.meta.files).forEach((w) => { out.meta.files[w].f += ".json"; });
  fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify(out.meta));
  console.log(`完成：${songs.length} 首裡找到 ${found} 首的歌詞，${Object.keys(out.meta.files).length} 個關鍵字有索引`);
})();
