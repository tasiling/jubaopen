// 資料庫規則測試：陌生人、同房玩家、房主各能做什麼。
// 需要 targaryen（npm i targaryen@3），用法：TARGARYEN=<資料夾> bun test/dbrules.test.js
const T = require(process.env.TARGARYEN || "targaryen");
const RULES = require("../src/dbrules.js")("ADMIN");
const now = Date.now(), H = 3600000;
const room = (hb) => ({
  meta: { host: "HOST", hb, created: now - H }, engine: "{\"全部手牌\":1}", view: { HOST: "{}", AMY: "{}", BEN: "{}" },
  players: { HOST: { name: "全零", joined: 1, seen: now }, AMY: { name: "妹妹", joined: 2, seen: now }, BEN: { name: "弟弟", joined: 3, seen: now } },
  canvas: { k1: { s1: "a|#222|12|1,1 2,2" } }, actions: { x1: { t: "act", pid: "AMY", ts: 1 } },
});
const root = {
  rooms: { 123456: room(now - 2000), 567890: room(now - 20000), 432100: room(now - 7 * H), 777777: room(now - 25 * H), 7777: room(now - 25 * H) },
  songs: { c1: { title: "歌", artist: "人" }, c2: { title: "歌二", melody: "[1]" } }, previews: { v4_b213d83d: "nf3" }, melodies: { b213d83d_v2: "[1]" }, kwidx: { meta: { v: 1 } },
};
const db = T.database(RULES, root, now);
const as = (u) => db.as(u ? { uid: u } : null);
const rd = (u, p) => as(u).read(p, { now }).allowed;
const wr = (u, p, v) => as(u).write(p, v, { now }).allowed;
const up = (u, p, v) => as(u).update(p, v, { now }).allowed;
let bad = 0, n = 0;
const t = (label, got, want) => { n++; if (got !== want) { bad++; console.log("✘ " + label + "（得到 " + got + "）"); } else console.log("✔ " + label); };
const R = "rooms/123456", me = { name: "路人", joined: now, seen: now };

// ── 沒登入 ──
for (const p of ["", "rooms", R, R + "/meta", R + "/engine", R + "/players", R + "/view/AMY", R + "/actions", R + "/canvas/k1", "clock"]) t("沒登入：讀不到 /" + p, rd(null, p), false);
t("沒登入：不能刪房間", wr(null, R, null), false);
t("沒登入：不能開房間", wr(null, "rooms/222222", { meta: { host: "x", hb: now }, players: { x: me } }), false);
t("沒登入：曲庫、試聽、歌詞索引照常可以讀", rd(null, "songs") && rd(null, "previews") && rd(null, "melodies") && rd(null, "kwidx/meta"), true);
// ── 知道房號的陌生人（還沒加入）──
t("陌生人：查得到房間在不在", rd("EVE", R + "/meta"), true);
for (const p of ["rooms", R, R + "/engine", R + "/players", R + "/view/AMY", R + "/actions", R + "/canvas/k1"]) t("陌生人：讀不到 " + p, rd("EVE", p), false);
t("陌生人：不能刪房間", wr("EVE", R, null), false);
t("陌生人：不能蓋掉進行中的房間", wr("EVE", R, { meta: { host: "EVE", hb: now }, players: { EVE: me } }), false);
t("陌生人：不能搶房主", up("EVE", "rooms/567890/meta", { host: "EVE", hb: now }), false);
t("陌生人：不能冒充房主送動作", wr("EVE", R + "/actions/z", { t: "kick", pid: "HOST", target: "AMY", ts: now }), false);
t("陌生人：沒加入不能送動作", wr("EVE", R + "/actions/z", { t: "act", pid: "EVE", ts: now }), false);
t("陌生人：不能改別人的畫面", wr("EVE", R + "/view/AMY", "<img onerror=1>"), false);
t("陌生人：不能塗畫布", wr("EVE", R + "/canvas/k1/s9", "x"), false);
t("陌生人：不能塞垃圾到其他地方", wr("EVE", "junk", "x") || wr("EVE", "rooms/99999/meta", { host: "EVE", hb: now }) || wr("EVE", R + "/junk", "x") || wr("EVE", "clock/AMY", now) || wr("EVE", "clock/EVE", "垃圾"), false);
t("陌生人：可以用自己的名義加入", wr("EVE", R + "/players/EVE", me), true);
t("陌生人：不能用別人的代號加入", wr("EVE", R + "/players/AMY", me), false);
t("陌生人：不能加入不存在的房間", wr("EVE", "rooms/987654/players/EVE", me), false);
t("暱稱塞長文字：擋下", wr("EVE", R + "/players/EVE", { ...me, name: "長".repeat(500) }), false);
// ── 同房玩家 ──
t("玩家：讀得到自己的畫面、玩家名單、畫布", rd("AMY", R + "/view/AMY") && rd("AMY", R + "/players") && rd("AMY", R + "/canvas/k1"), true);
t("玩家：看不到別人的手牌", rd("AMY", R + "/view/BEN") || rd("AMY", R + "/engine") || rd("AMY", R + "/actions"), false);
t("玩家：用自己的名義送動作", wr("AMY", R + "/actions/z", { t: "act", pid: "AMY", a: "play", ids: [1, 2], ts: now }), true);
t("玩家：不能冒充別人送動作", wr("AMY", R + "/actions/z", { t: "act", pid: "BEN", ts: now }), false);
t("玩家：不能改別人送出的動作", wr("BEN", R + "/actions/x1", { t: "act", pid: "BEN", ts: now }), false);
t("玩家：回報在線", up("AMY", R + "/players/AMY", { seen: now }), true);
t("玩家：不能改別人的資料", up("AMY", R + "/players/BEN", { seen: now }), false);
t("玩家：畫畫、復原、清除", wr("AMY", R + "/canvas/k1/s2", "a|#222|12|1,1") && wr("AMY", R + "/canvas/k1/s1", null) && wr("AMY", R + "/canvas/k1", null), true);
t("玩家：不能寫自己的畫面（只能清掉）", wr("AMY", R + "/view/AMY", "{}"), false);
t("玩家：清掉自己的舊畫面", wr("AMY", R + "/view/AMY", null), true);
t("玩家：房主還在時不能搶房主", up("AMY", R + "/meta", { host: "AMY", hb: now }), false);
t("玩家：房主斷線 20 秒後可以接手", up("AMY", "rooms/567890/meta", { host: "AMY", hb: now }), true);
t("玩家：不能指定別人當房主", up("AMY", "rooms/567890/meta", { host: "BEN", hb: now }), false);
// ── 房主 ──
t("房主：更新整間房", up("HOST", R, { engine: "{}", "meta/hb": now, "view/AMY": "{}", "view/BEN": "{}" }), true);
t("房主：讀動作、讀玩家、清動作、清畫布、移除玩家", rd("HOST", R + "/actions") && rd("HOST", R + "/players") && up("HOST", R + "/actions", { x1: null }) && wr("HOST", R + "/canvas", null) && wr("HOST", R + "/players/BEN", null), true);
t("房主：交棒", up("HOST", R + "/meta", { host: "AMY", hb: now }), true);
t("房主：不能動別間房", up("HOST2", R, { engine: "{}" }), false);
t("房主：不能把時間填到未來霸佔房號", up("HOST", R, { "meta/hb": now + 9 * H }), false);
t("開新房間", wr("EVE", "rooms/222222", { meta: { host: "EVE", hb: now, created: now }, players: { EVE: me } }), true);
t("六小時沒動靜的房號可以重用", wr("EVE", "rooms/432100", { meta: { host: "EVE", hb: now, created: now }, players: { EVE: me } }), true);
t("超過一天沒人用的房間，誰都可以清掉（含舊的四位數房號）", wr("EVE", "rooms/777777", null) && wr("EVE", "rooms/7777", null), true);
t("還沒滿一天的房間，外人不能清掉", wr("EVE", "rooms/432100", null) || wr("EVE", "rooms/567890", null), false);
t("清房間的規則不能拿來改內容", wr("EVE", "rooms/777777/engine", "x") || up("EVE", "rooms/777777", { engine: "x" }), false);
t("不能再開四位數的房號", wr("EVE", "rooms/2345", { meta: { host: "EVE", hb: now, created: now }, players: { EVE: me } }), false);
// ── 共用的歌曲資料 ──
t("玩家：補還沒有的試聽、旋律", wr("AMY", "previews/v4_b99d83d1", '{"u":"https://audio-ssl.itunes.apple.com/x.m4a","a":""}') && wr("AMY", "previews/r2_b99d83d1", '{"dz":5}') && wr("AMY", "previews/bad1_b99d83d1", "1") && wr("AMY", "melodies/b99d83d1_v2", "[1]") && wr("AMY", "songs/c1/melody", "[1]"), true);
t("玩家：不能改已經有的", wr("AMY", "previews/v4_b213d83d", "1") || wr("AMY", "melodies/b213d83d_v2", "[2]") || wr("AMY", "songs/c2/melody", "[2]"), false);
t("玩家：試聽不能換成別的網址、不能塞垃圾", wr("AMY", "previews/v4_b99d83d1", '{"u":"https://evil.example/x"}') || wr("AMY", "previews/hello", "1") || wr("AMY", "songs/zzz/melody", "[1]") || wr("AMY", "melodies/zzz", "[1]"), false);
t("玩家：不能改曲庫、歌詞索引", wr("AMY", "songs/c1/title", "x") || wr("AMY", "songs/c9", { title: "x" }) || wr("AMY", "kwidx/meta", "x"), false);
t("沒登入：不能寫試聽、旋律", wr(null, "previews/v4_b99d83d1", "1") || wr(null, "melodies/b99d83d1_v2", "[1]"), false);
t("管理員：改曲庫、歌詞索引、清掉壞的試聽", wr("ADMIN", "songs/c1/title", "x") && wr("ADMIN", "kwidx/meta", { v: 2 }) && wr("ADMIN", "previews", null), true);
console.log(n + " 項，" + (bad ? bad + " 項沒過" : "全部通過"));
process.exit(bad ? 1 : 0);
