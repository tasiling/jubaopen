// 關鍵字接唱的歌詞索引（給「直接唱、系統自己認歌」用）
//
// 到 LRCLIB（公開的歌詞資料庫）查內建歌單裡每首華語／台語／粵語歌的歌詞，
// 找出含有每個關鍵字的那幾句（連同前後各一句），把裡面「相鄰兩個字」做成 16 位元雜湊存起來。
// 只存雜湊，看不出原本的歌詞；歌詞本身不會存進網站。
// 遊戲時房主的瀏覽器用這份索引找出最像的幾首歌，再到 LRCLIB 查那幾首的歌詞確認。
//
// 用法：node tools/build_kw_index.js [--base https://lrclib.net] [--bank docs/bank.json] [--out data/kwidx] [--max 0] [--conc 3]
// 關鍵字或比對方式改了就把 VERSION 加一，GitHub Actions 會重建索引。
const VERSION = 1;
const fs = require("fs"), path = require("path");
const E = require("../src/engine.js");
const { KW_WORDS } = require("../src/party.js");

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

const loose = (s) => String(s || "").toLowerCase().replace(/[\s\-_.,，。！!？?、'’"()（）\[\]【】《》〈〉~～♪℃…:：]/g, "");
function lrcText(rec) {
  const txt = rec.plainLyrics || (rec.syncedLyrics || "").replace(/\[[^\]]*\]/g, "");
  return txt.split(/\n/).map((l) => l.trim()).filter((l) => l && !/^(作詞|作曲|編曲|製作|監製|词|曲|编曲|制作|lyrics|composer|written)\s*[:：]/i.test(l));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url) {
  for (let t = 0; t < 4; t++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "jubaopen-kwidx/" + VERSION + " (https://github.com/tasiling/jubaopen)" } });
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (t + 1)); continue; }
      if (!r.ok) return [];
      return await r.json();
    } catch (e) { await sleep(1500 * (t + 1)); }
  }
  return [];
}
// 和遊戲裡查歌詞的方式一樣：歌名（含別名）＋第一位歌手，再用歌名＋歌手整串搜尋
async function lyricsOf(song) {
  const titles = [song.t].concat(song.x || []), artist = String(song.a || "").split(/[、&,]/)[0];
  const want = titles.map((t) => loose(s2t(t))), who = loose(s2t(artist));
  const urls = [];
  for (const t of titles) {
    urls.push(BASE + "/api/search?track_name=" + encodeURIComponent(t) + "&artist_name=" + encodeURIComponent(artist));
    if (t2s(t) !== t || t2s(artist) !== artist) urls.push(BASE + "/api/search?track_name=" + encodeURIComponent(t2s(t)) + "&artist_name=" + encodeURIComponent(t2s(artist)));
  }
  urls.push(BASE + "/api/search?q=" + encodeURIComponent(titles[0] + " " + artist));
  for (const u of urls) {
    const list = await getJSON(u);
    const rec = (Array.isArray(list) ? list : []).find((r) => {
      if (r.instrumental || !(r.plainLyrics || r.syncedLyrics)) return false;
      const tn = loose(s2t(r.trackName)), an = loose(s2t(r.artistName));
      return want.some((w) => w && (tn.indexOf(w) >= 0 || w.indexOf(tn) >= 0)) && (!who || an.indexOf(who) >= 0 || who.indexOf(an) >= 0);
    });
    if (rec) return lrcText(rec).map((l) => s2t(l));
  }
  return null;
}
function has(tokens, W) {
  for (let i = 0; i + W.length <= tokens.length; i++) {
    let ok = true;
    for (let k = 0; k < W.length; k++) if (tokens[i + k] !== W[k]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

(async () => {
  const bank = JSON.parse(fs.readFileSync(BANK, "utf8"));
  let songs = bank.songs.filter((s) => ["zh", "tw", "yue"].indexOf(s.c || "zh") >= 0 && s.k && !/(^|,)score(,|$)/.test(s.g || ""));
  if (MAX) songs = songs.slice(0, MAX);
  const words = KW_WORDS.map((w) => ({ w, T: E.lyricTokens(w), list: [] }));
  let done = 0, found = 0, i = 0;
  async function worker() {
    while (i < songs.length) {
      const s = songs[i++];
      const lines = await lyricsOf(s);
      done++;
      if (done % 100 === 0) console.log(`已查 ${done}/${songs.length} 首，找到歌詞 ${found} 首`);
      if (!lines) continue;
      found++;
      const toks = lines.map((l) => E.lyricTokens(l));
      for (const W of words) {
        if (!W.T.length) continue;
        const set = new Set();
        toks.forEach((t, li) => {
          if (!has(t, W.T)) return;
          const win = (toks[li - 1] || []).concat(t, toks[li + 1] || []);
          E.kwBigrams(win).forEach((h) => set.add(h));
        });
        if (set.size) W.list.push([s.k, Buffer.from(Uint16Array.from(Array.from(set).sort((a, b) => a - b)).buffer).toString("base64")]);
      }
      if (CONC > 1) await sleep(120);
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const meta = { v: VERSION, built: new Date().toISOString(), songs: songs.length, found, files: {} };
  words.forEach((W, n) => {
    if (!W.list.length) return;
    const f = "w" + n + ".json";
    meta.files[W.w] = { f, n: W.list.length };
    fs.writeFileSync(path.join(OUT, f), JSON.stringify({ w: W.w, s: W.list }));
  });
  fs.writeFileSync(path.join(OUT, "meta.json"), JSON.stringify(meta));
  console.log(`完成：${songs.length} 首裡找到 ${found} 首的歌詞，${Object.keys(meta.files).length} 個關鍵字有索引`);
})();
