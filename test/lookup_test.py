"""試聽查詢的比對規則（簡繁、商店順序、歌手名對不上、連線失敗）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import json, sys
from playwright.sync_api import sync_playwright
import hall  # 主介面分頁：按設定、遊戲櫃的按鈕前先切過去

JS = r"""
async () => {
  const MAP = {"飞":"飛","鸟":"鳥","蝉":"蟬","电":"電","视":"視","剧":"劇","难":"難","动":"動","儿":"兒","歌":"歌"};
  mkS2T = Promise.resolve(s => String(s).split("").map(c => MAP[c] || c).join(""));
  const R = {}; Object.keys(MAP).forEach(k => R[MAP[k]] = k);
  mkT2S = Promise.resolve(s => String(s).split("").map(c => R[c] || c).join(""));
  window.MK_CONFIG.resolveGapMs = 5;
  const calls = [], paths = [];
  let reply = () => ({ results: [] });
  mkJsonp = (url) => { const u = new URL(url); paths.push(u.pathname); calls.push(u.searchParams.get("country") + ":" + u.searchParams.get("term")); const r = reply(u); return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); };
  const h = Object.create(MKHost.prototype);
  const song = (title, artist, cat, extra) => Object.assign({ title, alts: [], artist, cat, search: { kw: "" } }, extra || {});
  const out = {};
  // 中國的歌：先查中國商店，用簡體查，簡體歌名也要對得上
  calls.length = 0;
  reply = (u) => u.searchParams.get("country") === "CN" ? { results: [{ trackName: "飞鸟和蝉", artistName: "任然", previewUrl: "u-cn" }] } : { results: [] };
  out.cn = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh", { store: "CN" })), calls: calls.slice() };
  // 台灣商店找不到，再去中國商店
  calls.length = 0;
  out.fallback = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")), calls: calls.slice() };
  // 歌手顯示成英文名：歌名完全一樣就接受
  calls.length = 0;
  reply = () => ({ results: [{ trackName: "像晴天像雨天（电视剧《难哄》心动曲）", artistName: "Silence Wang", previewUrl: "u-weak" }] });
  out.weak = { r: await h.findPreview(song("像晴天像雨天", "汪蘇瀧", "zh", { store: "CN" })) };
  // 同名的別首歌、歌手也不對：歌名只有一個字時不接受
  reply = () => ({ results: [{ trackName: "晴", artistName: "Someone", previewUrl: "u-bad" }] });
  out.short = { r: await h.findPreview(song("晴", "汪蘇瀧", "zh")) };
  // 兒歌：要在「兒歌」專輯裡，不能拿到汪蘇瀧的〈小星星〉
  reply = () => ({ results: [{ trackName: "小星星", artistName: "汪蘇瀧", collectionName: "風箏", previewUrl: "u-pop" }, { trackName: "小星星", artistName: "Kids", collectionName: "經典儿歌", previewUrl: "u-kids" }] });
  out.kids = { r: await h.findPreview(song("小星星", "童謠", "zh", { search: { kw: "兒歌" } })) };
  // 連不上 Apple：回報錯誤，不當成找不到
  reply = () => new Error("連線被拒");
  mkAppleReset();
  calls.length = 0;
  out.err = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")), calls: calls.slice(), down: mkAppleDown() };
  // 停查期間：直接問 Deezer，不再等 Apple
  calls.length = 0; paths.length = 0;
  await h.findPreview(song("飛鳥和蟬", "任然", "zh"));
  out.paused = { apple: paths.filter(p => p.indexOf("deezer") < 0).length, dz: paths.filter(p => p.indexOf("deezer") >= 0).length };
  mkAppleReset();
  // iPhone：/search 被轉走（失敗），換 //search 就有資料，之後記住用這一種
  mkAm.way = 0; paths.length = 0;
  reply = (u) => u.pathname.indexOf("/deezer") >= 0 ? { data: [] } : u.pathname.endsWith("//search") ? { results: [{ trackName: "飛鳥和蟬", artistName: "任然", previewUrl: "u-ip" }] } : new Error("連線被拒");
  const ip1 = await h.findPreview(song("飛鳥和蟬", "任然", "zh")), n1 = paths.length; await h.findPreview(song("飛鳥和蟬", "任然", "zh"));
  out.iphone = { r: ip1, n1, n2: paths.length - n1, way: mkAm.way, last: paths[paths.length - 1] };
  // 同名的別首歌：歌手寫的是別人的中文名，不要；知道英文名的歌手要對得上英文名
  mkAppleReset();
  reply = (u) => u.pathname.indexOf("/deezer") >= 0 ? { data: [] } : { results: [{ trackName: "情書", artistName: "張學友", previewUrl: "u-wrong" }] };
  out.other = { r: await h.findPreview(song("情書", "薛之謙", "zh")), r2: await h.findPreview(song("情書", "任然", "zh")) };
  reply = (u) => u.pathname.indexOf("/deezer") >= 0 ? { data: [{ id: 1, title: "情書", artist: { name: "Jacky Cheung" }, album: {}, preview: "p" }, { id: 2, title: "情書", artist: { name: "Joker Xue" }, album: {}, preview: "p" }] } : { results: [] };
  out.alias = { r: await h.findPreview(song("情書", "薛之謙", "zh")) };
  // 有回應但沒有這首：找不到
  reply = () => ({ results: [{ trackName: "別首歌", artistName: "任然", previewUrl: "x" }] });
  out.nf = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
  // Apple 沒有、Deezer 有：存 Deezer 的歌曲編號
  const isDz = (u) => u.pathname.indexOf("/deezer") >= 0;
  calls.length = 0;
  reply = (u) => isDz(u) ? { data: [{ id: 42, title: "七彩的微風", artist: { name: "真珠美人魚" }, album: { title: "真珠美人魚 中文版", cover_medium: "c" }, preview: "p" }] } : { results: [] };
  out.dz = { r: await h.findPreview(song("七彩的微風", "真珠美人魚", "zh", { search: { kw: "真珠美人魚" } })), calls: calls.slice() };
  // 卡拉OK、鋼琴版、音樂盒、混音：不採用；同一批裡有原唱就用原唱。歌名、歌手本來就有這些字的不受影響
  const bad = [["はいよろこんで (原曲歌手:こっちのけんと)", "歌っちゃ王", "はいよろこんで(ガイド無しカラオケ)"], ["BADモード (Piano Ver.)", "鋼琴迴聲", "宇多田ヒカル - ピアノで聴きたい"], ["夜空ノムコウ", "リラクシング・ピアノ", "リラクシング・ピアノ〜SMAPコレクション"], ["夜空ノムコウ (オルゴール)", "Relaxing Orgel", "SMAP精選集"], ["夜空ノムコウ (Instrumental)", "SMAP", "x"], ["夜空ノムコウ (Night Remix)", "SMAP", "x"], ["夜空ノムコウ [Karaoke]", "SMAP", "x"], ["Hero", "クリスタルメロディー", "Crystal Merody 安室奈美恵 作品集Ⅱ"], ["一個紅蛋 / 孤女的願望 / 人客的要求 / 水車姑娘 (Live)", "江蕙", "初登場 (Live)"], ["電火王 - CcozZ Remix", "美秀集團 & CcozZ", "E美整首"], ["Boulevard of Broken Dreams", "Lullaby Rock!", "Lullaby Versions of Green Day Songs"]];
  const asSong = (b) => ({ trackName: b[0], artistName: b[1], collectionName: b[2], previewUrl: "u-cover" });
  out.cover = [];
  for (const b of bad) { const t = b[0].indexOf("Boulevard") === 0 ? b[0] : b[0].split(" ")[0]; reply = (u) => isDz(u) ? { data: [{ id: 9, title: b[0], artist: { name: b[1] }, album: { title: b[2] }, preview: "p" }] } : { results: [asSong(b)] }; mkAppleReset(); out.cover.push(await h.findPreview(song(t, t === "電火王" ? "美秀集團" : t.length > 20 ? "Green Day" : t === "一個紅蛋" ? "江蕙" : t === "Hero" ? "安室奈美恵" : t[0] === "B" ? "宇多田ヒカル" : t[0] === "は" ? "こっちのけんと" : "SMAP", "jp"))); }
  reply = (u) => isDz(u) ? { data: [] } : { results: [asSong(bad[4]), { trackName: "夜空ノムコウ", artistName: "SMAP", collectionName: "x", previewUrl: "u-real" }] };
  out.coverskip = await h.findPreview(song("夜空ノムコウ", "SMAP", "jp"));
  reply = (u) => isDz(u) ? { data: [] } : { results: [{ trackName: "Ignition (Remix)", artistName: "Someone", collectionName: "x", previewUrl: "u-own" }] };
  out.owntitle = await h.findPreview(song("Ignition (Remix)", "Someone", "en"));
  reply = (u) => isDz(u) ? { data: [] } : { results: [{ trackName: "The Truth That You Leave", artistName: "Pianoboy", collectionName: "x", previewUrl: "u-pb" }] };
  out.ownartist = await h.findPreview(song("The Truth That You Leave", "Pianoboy", "en"));
  // Apple 有就不用 Deezer
  reply = (u) => isDz(u) ? { data: [{ id: 43, title: "飛鳥和蟬", artist: { name: "任然" }, album: {}, preview: "p" }] } : { results: [{ trackName: "飛鳥和蟬", artistName: "任然", previewUrl: "u-apple" }] };
  out.applefirst = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
  // Apple 連不上、Deezer 找不到：先不算找不到
  reply = (u) => isDz(u) ? { data: [] } : new Error("連線被拒");
  mkAppleReset();
  out.halferr = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
  // Apple 和 Deezer 都說沒有：找不到
  mkAppleReset();
  reply = (u) => isDz(u) ? { data: [] } : { results: [] };
  out.bothnf = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
  // 播放前換成新連結；快過期才重抓
  let n = 0;
  reply = (u) => { n++; return { preview: "https://x/p.mp3?hdnea=exp=" + (Math.floor(Date.now() / 1000) + 600) }; };
  const u1 = await mkResolveAudio("dz:42"), u2 = await mkResolveAudio("dz:42");
  out.resolve = { u1, same: u1 === u2, n, plain: await mkResolveAudio("https://a/b.m4a") };
  // ── 歌詞：排隊、分清楚「沒有這首」和「連不上」、連不上的會重查 ──
  const realFetch = window.fetch, keep = Object.assign({}, LY), gap = mkLrcQ.gap; LY.rest = 20; mkLrcQ.gap = 5;
  mkCC = Promise.resolve({ s2t: (s) => String(s).split("").map((c) => MAP[c] || c).join(""), t2s: (s) => String(s).split("").map((c) => R[c] || c).join("") });
  const lrc = { now: 0, peak: 0, n: {}, fail: {} };
  window.fetch = async (u) => {
    const q = new URL(u).searchParams, name = (q.get("track_name") || q.get("q")).split(" ")[0]; lrc.n[name] = (lrc.n[name] || 0) + 1;
    lrc.peak = Math.max(lrc.peak, ++lrc.now); await new Promise((r) => setTimeout(r, 15)); lrc.now--;
    if (lrc.fail[name] > 0) { lrc.fail[name]--; throw new TypeError("Failed to fetch"); }
    if (/壞/.test(name)) return { ok: false, status: 500, headers: new Headers(), json: async () => ({}) };
    if (/忙/.test(name) && lrc.n[name] === 1) { lrc.at = Date.now(); return { ok: false, status: 429, headers: new Headers({ "retry-after": "1" }), json: async () => ({}) }; }
    if (/忙/.test(name)) lrc.wait = Date.now() - lrc.at;
    if (name === "蟬") return { ok: true, status: 200, headers: new Headers(), json: async () => [] };
    return { ok: true, status: 200, headers: new Headers(), json: async () => (/無/.test(name) ? [] : [{ trackName: "別首歌", artistName: "甲", plainLyrics: "錯的" }, { trackName: name, artistName: "甲", plainLyrics: "作詞：某人\n" + name + "的歌詞" }]) };
  };
  const hl = Object.create(MKHost.prototype), S = (t) => ({ id: "x" + t, title: t, alts: [], artist: "甲", cat: "zh" });
  const list = Array.from({ length: 20 }, (_, i) => S("歌" + i)).concat([S("無一"), S("無二"), S("斷線"), S("壞掉"), S("很忙"), S("蟬")]); lrc.fail["斷線"] = 2; // 第一次兩個網址都連不上
  hl.room = { gid: "g1", mode: "quiz", status: "playing", songs: list, ms: { lyricWant: list.map((s) => s.id) }, pending: null };
  hl.prefetchLyrics();
  const t0 = Date.now(), byT = (t) => list.find((s) => s.title === t); while (Date.now() - t0 < 12000 && !(byT("斷線").lyricsAll && byT("壞掉").lyricsBad >= 3 && byT("很忙").lyricsAll && byT("蟬").lyricsAll)) await new Promise((r) => setTimeout(r, 30));
  out.lrc = { peak: lrc.peak, got: list.filter((s) => s.lyricsAll).length, once: list.slice(0, 20).every((s) => lrc.n[s.title] === 1), right: byT("歌3").lyricsAll, none: byT("無一").lyricsNo === true && lrc.n["無一"] === 2, back: byT("斷線").lyricsAll || "", bad: [byT("壞掉").lyricsBad, !!byT("壞掉").lyricsNo] };
  mkLrcQ.slow = 0; await new Promise((r) => setTimeout(r, 1200)); // 被擋過之後間隔會拉長到一秒，等它過去
  const before = lrc.n["壞掉"]; hl.prefetchLyrics(); await new Promise((r) => setTimeout(r, 200)); out.lrc.stop = lrc.n["壞掉"] === before;
  hl.room.gid = "g2"; hl.prefetchLyrics(); await new Promise((r) => setTimeout(r, 400)); out.lrc.newgame = lrc.n["壞掉"] > before;
  out.lrc.busy = [lrc.wait, byT("很忙").lyricsBad || 0]; out.lrc.cn = byT("蟬").lyricsAll || "";
  hl.stopped = true; Object.assign(LY, keep); mkLrcQ.gap = gap; window.fetch = realFetch;
  return out;
}
"""
fails = []
def check(c, label):
    print(("✔ " if c else "✘ ") + label)
    if not c: fails.append(label)

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    p = br.new_page()
    errs = []
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto("http://localhost:8800/")
    p.wait_for_function("typeof MKHost === 'function'")
    o = p.evaluate(JS)
    br.close()

check(o["cn"]["r"] and o["cn"]["r"]["u"] == "u-cn", "中國的歌：簡體歌名也對得上")
check(o["cn"]["calls"][0] == "CN:飞鸟和蝉 任然", "中國的歌：先到中國商店、用簡體查")
check(o["fallback"]["r"] and o["fallback"]["calls"] == ["TW:飛鳥和蟬 任然", "CN:飞鸟和蝉 任然"], "台灣商店找不到就換中國商店")
check(o["weak"]["r"] and o["weak"]["r"]["u"] == "u-weak", "歌手是英文名時，歌名一樣也接受")
check(o["short"]["r"] is None, "一個字的歌名不靠歌名猜")
check(o["kids"]["r"] and o["kids"]["r"]["u"] == "u-kids", "兒歌只從兒歌專輯找")
check(o["err"]["r"] and "連線被拒" in o["err"]["r"].get("err", ""), "連不上 Apple 時回報原因")
check(o["err"]["down"] and o["paused"]["apple"] == 0 and o["paused"]["dz"] >= 1, "Apple 兩種網址都不通就先停查，直接問 Deezer")
check(o["iphone"]["r"] and o["iphone"]["r"]["u"] == "u-ip" and o["iphone"]["way"] == 1, "iPhone：/search 被轉走時換 //search 查得到")
check(o["iphone"]["n1"] == 2 and o["iphone"]["n2"] == 1 and o["iphone"]["last"].endswith("//search"), "記住會通的網址，下一首直接用")
check(o["other"]["r"] is None and o["other"]["r2"] is None, "同名但歌手是別人：不採用")
check(o["alias"]["r"] and o["alias"]["r"].get("dz") == "2", "歌手寫英文名（Joker Xue）認得是薛之謙")
check(o["nf"]["r"] is None, "沒有這首歌就是找不到")
check(o["dz"]["r"] and o["dz"]["r"].get("dz") == "42", "Apple 沒有的歌改從 Deezer 找到")
check(len(o["dz"]["calls"]) == 3 and o["dz"]["calls"][-1].startswith("null"), "Apple 兩個商店找完才查 Deezer")
check(o["applefirst"]["r"] and o["applefirst"]["r"].get("u") == "u-apple", "Apple 有的歌優先用 Apple")
check(o["halferr"]["r"] and o["halferr"]["r"].get("err", "").startswith("Apple"), "有一邊連不上時下次再查")
check(o["bothnf"]["r"] is None, "兩邊都沒有才算找不到")
check(o["resolve"]["u1"].startswith("https://x/p.mp3") and o["resolve"]["same"] and o["resolve"]["n"] == 1, "Deezer 連結會暫存、不重複抓")
check(o["resolve"]["plain"] == "https://a/b.m4a", "一般的試聽連結照原樣播放")
check(len(o["cover"]) == 11 and all(x is None for x in o["cover"]), "卡拉OK、鋼琴版、音樂盒、伴奏、混音、組曲都不採用（Apple 和 Deezer）")
check(o["coverskip"] and o["coverskip"]["u"] == "u-real", "伴奏版排在前面也會略過，用原唱")
check(o["owntitle"] and o["owntitle"]["u"] == "u-own" and o["ownartist"] and o["ownartist"]["u"] == "u-pb", "歌名或歌手本來就有這些字：照常採用")
L = o["lrc"]
check(L["peak"] == 1 and L["got"] == 23 and L["once"], "歌詞：一次只查一個，每首查到就不再查（最多同時 %d 個，查到 %d 首）" % (L["peak"], L["got"]))
check(L["busy"][0] >= 1000 and L["busy"][1] == 0, "歌詞：對方說請求太多時，等到它說的時間再查，不算連不上（等了 %d 毫秒）" % L["busy"][0])
check(L["cn"] == "蟬的歌詞", "歌詞：繁體歌名查不到，改用簡體查，歌詞轉回繁體")
check(L["right"] == "歌3的歌詞", "歌詞：挑歌名對得上的那一筆，去掉作詞作曲")
check(L["none"], "歌詞：資料庫沒有這首歌就記下來，不再查")
check(L["back"] == "斷線的歌詞", "歌詞：第一次連不上，等一下再查就查到了")
check(L["bad"] == [3, False] and L["stop"] and L["newgame"], "歌詞：連不上三次先放棄，新的一局再試；不會當成「沒有這首歌」")
print("頁面錯誤：", errs or "沒有")
sys.exit(1 if fails or errs else 0)
