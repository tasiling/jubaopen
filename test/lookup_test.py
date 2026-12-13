"""試聽查詢的比對規則（簡繁、商店順序、歌手名對不上、連線失敗）。先執行：bun test/fakefb.js 8800 /tmp/mk2dist"""
import json, sys
from playwright.sync_api import sync_playwright

JS = r"""
async () => {
  const MAP = {"飞":"飛","鸟":"鳥","蝉":"蟬","电":"電","视":"視","剧":"劇","难":"難","动":"動","儿":"兒","歌":"歌"};
  mkS2T = Promise.resolve(s => String(s).split("").map(c => MAP[c] || c).join(""));
  const R = {}; Object.keys(MAP).forEach(k => R[MAP[k]] = k);
  mkT2S = Promise.resolve(s => String(s).split("").map(c => R[c] || c).join(""));
  window.MK_CONFIG.resolveGapMs = 5;
  const calls = [];
  let reply = () => ({ results: [] });
  mkJsonp = (url) => { const u = new URL(url); calls.push(u.searchParams.get("country") + ":" + u.searchParams.get("term")); const r = reply(u); return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); };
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
  out.err = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
  // 有回應但沒有這首：找不到
  reply = () => ({ results: [{ trackName: "別首歌", artistName: "任然", previewUrl: "x" }] });
  out.nf = { r: await h.findPreview(song("飛鳥和蟬", "任然", "zh")) };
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
check(o["err"]["r"] and o["err"]["r"].get("err") == "連線被拒", "連不上 Apple 時回報原因")
check(o["nf"]["r"] is None, "沒有這首歌就是找不到")
print("頁面錯誤：", errs or "沒有")
sys.exit(1 if fails or errs else 0)
