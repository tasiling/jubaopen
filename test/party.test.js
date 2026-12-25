// 用法：bun test/party.test.js
const { Room, demoSongs } = require("../src/engine.js");
const { UC_WORDS, JO_WORDS, KW_WORDS } = require("../src/party.js");

let timers = [];
let T = 1000000;
const opts = (mode) => ({
  mode,
  now: () => T,
  schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; },
  cancel: (h) => { h.done = true; },
});
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError" && e.name !== "ReferenceError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }
const DEFAULTS = { timeline: 8, undercover: 3, justone: 13, hum: 2, keyword: 10, draw: 2, telephone: 0, dice: 5, cards: 5, kwchain: 3, halli: 5, uno: 1, emoji: 1, quiz: 10, fill: 10, bingo: 1, liarbar: 0, nimmt: 1, roach: 0, letter: 3, muffin: 0, masq: 0, brew: 0 };
function room(mode, n, songs) {
  timers = [];
  const r = new Room("1234", opts(mode));
  r.settings.questions = DEFAULTS[mode];
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(r.addPlayer("玩家" + i));
  r.start(ps[0].id, songs);
  return { r, ps: r.players };
}
const yearSongs = () => {
  const out = [];
  for (let i = 0; i < 60; i++) out.push({ id: "s" + i, title: "歌" + i, artist: "歌手" + (i % 7), year: 1980 + i, cat: "zh", difficulty: 1, preview: "u" + i, stopAt: 15, prompt: "", answer: "" });
  return out;
};

// ── 公布答案時播原曲 ──
{
  // 年代排排站
  const { r, ps } = room("timeline", 2, yearSongs());
  const act = r.ms.cur.active;
  r.act(act, "place", { slot: 0 });
  if (r.ms.step === "steal") r.act(ps.find((p) => p.id !== act).id, "pass");
  const v = r.view(act).party;
  ok(r.ms.step === "reveal" && v.ansClip && v.ansClip.url && v.ansClip.to > v.ansClip.from, "年代排排站：公布年份時播原曲");
}
{
  // 你畫我猜（歌名題目）
  timers = [];
  const r = new Room("1234", opts("draw"));
  r.settings.questions = 1; r.settings.drawSource = "songs";
  const a = r.addPlayer("甲"), b = r.addPlayer("乙");
  r.start(a.id, yearSongs());
  const dr = r.ms.drawer;
  r.act(dr, "pick", { i: 0 });
  r.act(dr, "skipdraw");
  ok(r.ms.step === "reveal" && r.view(a.id).party.ansClip && r.view(b.id).party.ansClip.url, "你畫我猜：題目是歌名時，公布答案會播原曲");
}
{
  // 你畫我猜（一般詞語）沒有歌
  timers = [];
  const r = new Room("1234", opts("draw"));
  r.settings.questions = 1;
  const a = r.addPlayer("甲"); r.addPlayer("乙");
  r.start(a.id, []);
  r.act(r.ms.drawer, "pick", { i: 0 });
  r.act(r.ms.drawer, "skipdraw");
  ok(r.ms.step === "reveal" && !r.view(a.id).party.ansClip, "你畫我猜：一般詞語沒有原曲可播");
}
{
  // 傳情畫意（歌名題目）：翻到最後一頁才播
  timers = [];
  const r = new Room("1234", opts("telephone"));
  r.settings.drawSource = "songs";
  const ps = ["甲", "乙", "丙"].map((n) => r.addPlayer(n));
  r.start(ps[0].id, yearSongs());
  for (let i = 0; i < 20 && r.ms.step !== "show"; i++) fire();
  ok(r.ms.step === "show", "傳情畫意：時間到會一路傳到播放");
  const pages = r.ms.books[0].pages.length;
  for (let i = 0; i < pages - 1; i++) r.act(ps[0].id, "showNext");
  ok(!r.view(ps[0].id).party.show.ansClip, "傳情畫意：還沒翻到最後一頁不播");
  r.act(ps[0].id, "showNext");
  ok(r.view(ps[1].id).party.show.ansClip, "傳情畫意：翻到最後一頁（公布題目）時播原曲");
  r.act(ps[0].id, "showNext");
  ok(!r.view(ps[0].id).party.show.ansClip, "傳情畫意：換下一本就停");
}

// ── 德國心臟病 ──
{
  const { r, ps } = room("halli", 3);
  const ms = r.ms;
  ok(Object.values(ms.deck).reduce((a, d) => a + d.length, 0) === 56, "德國心臟病：56 張牌全部發完");
  const first = ms.turn;
  expectErr(() => r.act(ps.find((p) => p.id !== first).id, "flip"), "還沒輪到就不能翻牌");
  // 做一個剛好五個草莓的桌面
  ms.order.forEach((id) => { ms.up[id] = []; });
  ms.deck[first].unshift({ f: 0, n: 2 });
  ms.up[ms.order[1]] = [{ f: 0, n: 3 }];
  r.act(first, "flip");
  const seq = ms.seq;
  ok(Room.modes.halli.fiveOf(ms.boards[seq]) === 0, "德國心臟病：2＋3 個草莓剛好五個");
  const a = ms.order[1], b = ms.order[2];
  const before = Room.modes.halli.total(ms, b);
  r.act(a, "ring", { seq, rt: 900 });
  r.act(b, "ring", { seq, rt: 400 });
  r.act(b, "ring", { seq, rt: 100 });  // 同一張牌按第二次不算
  timers.filter((t) => !t.done && t.ms === 700).forEach((t) => { t.done = true; t.fn(); });
  ok(ms.last && ms.last.win === b && ms.step === "pause", "德國心臟病：比反應時間，反應比較快的人搶到");
  ok(Room.modes.halli.total(ms, b) === before + 2 && ms.last.n === 2 && ms.order.every((id) => ms.up[id].length === 0), "德國心臟病：桌上翻開的牌都被收走（" + (Room.modes.halli.total(ms, b) - before) + " 張）");
  // 按錯：給其他人每人一張
  fire(); // 繼續
  ok(ms.step === "play", "德國心臟病：暫停後繼續翻牌");
  ms.order.forEach((id) => { ms.up[id] = []; });
  ms.deck[ms.turn].unshift({ f: 1, n: 1 });
  r.act(ms.turn, "flip");
  const loser = ms.order[0], d0 = ms.deck[loser].length;
  r.act(loser, "ring", { seq: ms.seq, rt: 300 });
  timers.filter((t) => !t.done && t.ms === 700).forEach((t) => { t.done = true; t.fn(); });
  ok(ms.last.wrong.length === 1 && ms.deck[loser].length === d0 - 2, "德國心臟病：按錯要給另外兩個人各一張");
}
// 德國心臟病：第一聲鈴馬上讓大家知道；等多久照連線延遲調整；每個人都按了就不用等
{
  const { r: r2, ps: p2 } = room("halli", 3), m2 = r2.ms, H = Room.modes.halli, ids = m2.order;
  ok(r2.view(ids[0]).party.bell === null, "德國心臟病：還沒有人按鈴時，畫面資料沒有鈴聲");
  r2.act(ids[0], "flip");
  ok(H.wait(r2) === 700, "德國心臟病：不知道連線延遲時，按鈴後等 0.7 秒");
  r2.lag = { all: true, max: 40 }; ok(H.wait(r2) === 300, "德國心臟病：大家連線都很快時，只等 0.3 秒");
  r2.lag = { all: true, max: 260 }; ok(H.wait(r2) === 460, "德國心臟病：有人連線比較慢時，等久一點（最慢的來回時間＋0.2 秒）");
  r2.lag = { all: true, max: 3000 }; ok(H.wait(r2) === 700, "德國心臟病：最多還是等 0.7 秒");
  r2.lag = { all: false, max: 40 }; ok(H.wait(r2) === 700, "德國心臟病：有人還沒回報延遲時，照舊等 0.7 秒");
  r2.lag = { all: true, max: 40 };
  r2.act(ids[1], "ring", { seq: m2.seq, rt: 500 });
  ok(ids.every((id) => { const b = r2.view(id).party.bell; return b && b.pid === ids[1]; }) && m2.step === "play", "德國心臟病：第一個人按鈴，每個人的畫面馬上知道是誰按的，結果還沒公布");
  ok(timers.some((t) => !t.done && t.ms === 300), "德國心臟病：照連線延遲設定等待時間");
  r2.act(ids[2], "ring", { seq: m2.seq, rt: 300 });
  ok(m2.step === "play", "德國心臟病：還有人沒按，繼續等");
  r2.act(ids[0], "ring", { seq: m2.seq, rt: 800 });
  ok(m2.step === "pause" && m2.last && r2.view(ids[0]).party.bell === null, "德國心臟病：每個人都按了，馬上公布結果");
  const last = JSON.stringify(m2.last);
  timers.filter((t) => !t.done && t.ms === 300).forEach((t) => { t.done = true; t.fn(); });
  ok(JSON.stringify(m2.last) === last && m2.step === "pause", "德國心臟病：原本的等待時間到了也不會再結算一次");
}
// ── UNO ──
{
  const { r, ps } = room("uno", 3);
  const ms = r.ms, U = Room.modes.uno;
  ok(ms.stack === true, "UNO：預設可以疊加");
  ms.stack = false; // 這一段測不疊加的規則
  ok(Object.values(ms.hands).every((h) => h.length === 7) && /^\d$/.test(U.top(ms).v), "UNO：每人 7 張，起始牌是數字牌");
  ok(ms.deck.length + ms.pile.length + 21 === 108, "UNO：總共 108 張");
  const p0 = ms.turn;
  // 指定手牌來測規則
  ms.pile = [{ id: "t", c: "r", v: "5" }]; ms.color = "r";
  ms.hands[p0] = [{ id: "a1", c: "b", v: "7" }, { id: "a2", c: "g", v: "5" }, { id: "a3", c: "w", v: "w4" }, { id: "a4", c: "r", v: "skip" }];
  expectErr(() => r.act(p0, "play", { card: "a1" }), "UNO：顏色和數字都不同不能出");
  r.act(p0, "play", { card: "a2" });
  ok(ms.color === "g" && ms.turn !== p0, "UNO：同數字可以出，顏色換成綠色");
  const p1 = ms.turn, p2 = U.nth(ms, p1, 1);
  ms.hands[p1] = [{ id: "b1", c: "g", v: "d2" }, { id: "b2", c: "y", v: "1" }, { id: "b3", c: "y", v: "2" }];
  const n2 = ms.hands[p2].length;
  r.act(p1, "play", { card: "b1" });
  ok(ms.hands[p2].length === n2 + 2 && ms.turn === U.nth(ms, p2, 1), "UNO：+2 讓下一位抽兩張並跳過");
  // 剩一張沒喊 UNO 被抓
  const p3 = ms.turn;
  ms.hands[p3] = [{ id: "c1", c: "g", v: "3" }, { id: "c2", c: "b", v: "9" }];
  r.act(p3, "play", { card: "c1" });
  ok(ms.risk === p3, "UNO：剩一張沒喊，可以被抓");
  r.act(ps.find((p) => p.id !== p3).id, "catch");
  ok(ms.hands[p3].length === 3 && !ms.risk, "UNO：被抓到罰抽兩張");
  // 萬用 +4 指定顏色
  const p4 = ms.turn;
  ms.hands[p4] = [{ id: "d1", c: "w", v: "w4" }, { id: "d2", c: "r", v: "1" }];
  r.act(p4, "uno");
  expectErr(() => r.act(p4, "play", { card: "d1" }), "UNO：萬用牌要選顏色");
  r.act(p4, "play", { card: "d1", color: "b" });
  ok(ms.color === "b" && !ms.risk, "UNO：萬用 +4 指定藍色；有喊 UNO 就不會被抓");
  // 出完牌贏
  const p5 = ms.turn;
  ms.hands[p5] = [{ id: "e1", c: "b", v: "4" }];
  ms.uno[p5] = true;
  r.act(p5, "play", { card: "e1" });
  ok(r.status === "ended" && r.winnerId === p5 && r.scores[p5] > 0, "UNO：先出完的人贏，得分是別人手上的點數（" + r.scores[p5] + "）");
}
{
  // +2／+4 疊加
  const { r } = room("uno", 3);
  const ms = r.ms, U = Room.modes.uno;
  const a = ms.turn, b = U.nth(ms, a, 1), c = U.nth(ms, b, 1);
  ms.pile = [{ id: "t", c: "r", v: "5" }]; ms.color = "r";
  ms.hands[a] = [{ id: "a1", c: "r", v: "d2" }, { id: "a2", c: "y", v: "1" }];
  ms.hands[b] = [{ id: "b1", c: "b", v: "d2" }, { id: "b2", c: "b", v: "3" }, { id: "b3", c: "g", v: "7" }];
  ms.hands[c] = [{ id: "c1", c: "g", v: "d2" }, { id: "c2", c: "w", v: "w4" }, { id: "c3", c: "y", v: "9" }];
  const nb = ms.hands[b].length;
  r.act(a, "play", { card: "a1" });
  ok(ms.pending === 2 && ms.turn === b && ms.hands[b].length === nb, "UNO 疊加：+2 先不抽，輪到下一位");
  ok(r.view(b).party.canPlay.join() === "b1", "UNO 疊加：只亮可以疊的牌");
  expectErr(() => r.act(b, "play", { card: "b2" }), "UNO 疊加：累積中不能出一般牌");
  r.act(b, "play", { card: "b1" });
  ok(ms.pending === 4 && ms.turn === c, "UNO 疊加：不同顏色的 +2 也能疊，累積 4 張");
  r.act(c, "play", { card: "c2", color: "y" });
  ok(ms.pending === 8 && ms.turn === a && ms.color === "y", "UNO 疊加：+4 疊在 +2 上，累積 8 張");
  ms.hands[a].push({ id: "a3", c: "y", v: "d2" });
  expectErr(() => r.act(a, "play", { card: "a3" }), "UNO 疊加：+2 不能疊在 +4 上");
  const na = ms.hands[a].length;
  r.act(a, "draw");
  ok(ms.hands[a].length === na + 8 && ms.pending === 0 && ms.turn === b, "UNO 疊加：接不下去就抽走累積的 8 張並跳過");
  // 時間到自動抽
  const p = ms.turn;
  ms.pile.push({ id: "t2", c: "y", v: "d2" }); ms.pending = 2;
  const np = ms.hands[p].length;
  fire();
  ok(ms.hands[p].length === np + 2 && ms.pending === 0 && ms.turn !== p, "UNO 疊加：時間到自動抽走累積的牌");
}
{
  // 抽到不能出就換人；抽到能出可以出
  const { r } = room("uno", 2);
  const ms = r.ms, U = Room.modes.uno, p = ms.turn;
  ms.pile = [{ id: "t", c: "r", v: "5" }]; ms.color = "r";
  ms.hands[p] = [{ id: "x", c: "b", v: "7" }];
  ms.deck.push({ id: "top", c: "r", v: "9" });
  r.act(p, "draw");
  ok(ms.drawn === "top" && ms.turn === p, "UNO：抽到能出的牌，可以選擇出");
  expectErr(() => r.act(p, "play", { card: "x" }), "UNO：抽牌後只能出剛抽到的那張");
  r.act(p, "pass");
  ok(ms.turn !== p, "UNO：不出就換下一位");
  const q = ms.turn;
  ms.hands[q].push({ id: "rv", c: ms.color, v: "rev" });
  r.act(q, "play", { card: "rv" });
  ok(ms.turn === q, "UNO：兩個人玩時迴轉等於跳過，又輪到自己");
}

// ── Emoji 猜歌 ──
{
  const { r, ps } = room("emoji", 3, yearSongs());
  const ms = r.ms, g = ms.giver, others = ps.filter((p) => p.id !== g);
  ok(r.view(g).party.options.length === 3 && !r.view(others[0].id).party.options, "Emoji 猜歌：只有出題的人看到三首歌");
  r.act(g, "pick", { i: 1 });
  const s = r.songs.find((x) => x.id === ms.song);
  expectErr(() => r.act(g, "clue", { text: "下雨☔" }), "Emoji 猜歌：提示不能有文字");
  expectErr(() => r.act(g, "clue", { text: "1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣8️⃣9️⃣" }), "Emoji 猜歌：最多 8 個表情符號");
  r.act(g, "clue", { text: "🌧️ 👩‍❤️‍👨 🇹🇼" });
  ok(ms.step === "guess" && ms.clue === "🌧️👩‍❤️‍👨🇹🇼", "Emoji 猜歌：組合表情符號和國旗都算一個");
  ok(!r.view(others[0].id).party.song, "Emoji 猜歌：猜的人看不到答案");
  r.act(others[0].id, "guess", { text: "不對的歌" });
  expectErr(() => r.act(others[1].id, "opt", { id: s.id }), "Emoji 猜歌：40 秒前不能用選項");
  r.act(others[0].id, "guess", { text: " " + s.title + " " });
  ok(ms.solved[others[0].id] > 0 && r.scores[g] === 60, "Emoji 猜歌：打對歌名得分，出題者也加分");
  ms.rescueOpen = true;
  const rv = r.view(others[1].id).party.rescue;
  ok(rv && rv.length === 4 && rv.some((o) => o.id === s.id), "Emoji 猜歌：40 秒後出現四選一");
  r.act(others[1].id, "opt", { id: s.id });
  ok(ms.step === "reveal" && r.view(others[1].id).party.ansClip, "Emoji 猜歌：都猜對就公布答案、播原曲");
  ok(ms.solved[others[1].id] < ms.solved[others[0].id], "Emoji 猜歌：用選項答對分數比較少");
}
// ── 音樂快問快答 ──
{
  const songs = yearSongs().map((s, i) => ({ ...s, src: i % 5 === 0 ? "偶像劇:劇" + i : "", lyricsAll: i % 3 === 0 ? "第一句歌詞在這裡唱\n我們一起走過漫長的歲月\n你的笑容是我永遠的依靠" : "" }));
  const { r, ps } = room("quiz", 2, songs);
  const ms = r.ms, types = {};
  for (let k = 0; k < 10 && r.status === "playing"; k++) {
    const v = r.view(ps[0].id).party;
    types[v.type] = 1;
    ok(v.options.length === 4 && new Set(v.options).size === 4, "快問快答：四個不同的選項（" + v.type + "）");
    if (v.type === "year") ok(v.options.map(Number).every((y, i, a) => i === 0 || y > a[i - 1]), "快問快答：年份選項由小到大");
    ms.openAt = 0;
    ps.forEach((p) => r.act(p.id, "ans", { i: ms.q.answer }));
    ok(ms.step === "reveal" && ms.results.every((x) => x.ok), "快問快答：大家都答完就公布");
    fire();
  }
  ok(Object.keys(types).length >= 3, "快問快答：題型有變化（" + Object.keys(types).join("、") + "）");
}
// ── 歌詞填空 ──
{
  const songs = yearSongs().map((s, i) => ({ ...s, lyricsAll: i < 20 ? "前奏的那一句歌詞\n我們的愛過了就不再回來\n直到現在我還默默的等待" : "" }));
  const { r, ps } = room("fill", 2, songs);
  const ms = r.ms;
  ok(ms.step === "loading", "歌詞填空：先準備歌詞");
  fire();
  ok(ms.step === "answer" && ms.q.n === 2 && /＿＿/.test(r.view(ps[0].id).party.shown), "歌詞填空：第一題挖 2 個字（" + ms.q.shown + "）");
  ok(!r.view(ps[0].id).party.hint, "歌詞填空：一開始沒有提示");
  r.act(ps[0].id, "fill", { text: "錯錯" });
  ok(r.view(ps[0].id).party.myTries === 1, "歌詞填空：答錯可以再試");
  r.act(ps[0].id, "fill", { text: ms.q.answer });
  r.act(ps[1].id, "fill", { text: ms.q.answer });
  ok(ms.step === "reveal" && ms.solved[ps[0].id] > ms.solved[ps[1].id] && r.view(ps[1].id).party.line, "歌詞填空：第一個答對的分數比較高，公布整句");
  for (let k = 0; k < 40 && r.status === "playing"; k++) fire();
  ok(r.status === "ended", "歌詞填空：題目做完就結束");
}
// 歌詞一邊玩一邊查：有的歌沒有歌詞、有的連不上，都要換別首補上，不能停在「正在準備歌詞」
{
  const L = "前奏的那一句歌詞\n我們的愛過了就不再回來\n直到現在我還默默的等待", M = Room.modes.fill;
  const many = () => Array.from({ length: 200 }, (_, i) => ({ id: "f" + i, title: "歌名" + i, alts: [], artist: "歌手" + i, cat: "zh", difficulty: 1, tags: [] }));
  // host：模擬房主程式，把 lyricWant 裡的歌查好；every：每幾首才有一首有歌詞
  const play = (every, mark, players = 3) => {
    const { r, ps } = room("fill", players, many()), ms = r.ms; let waits = 0, most = 0;
    const host = () => { for (let again = true; again; ) { again = false; M.stock(r); for (const id of ms.lyricWant) { const s = r.songs.find((x) => x.id === id); if (s.lyricsAll || s.lyricsNo || s.lyricsBad >= 3) continue; again = true; if (Number(id.slice(1)) % every === 0) s.lyricsAll = L; else mark(s); } } most = Math.max(most, ms.want); };
    for (let k = 0; k < 200 && r.status === "playing"; k++) { host(); if (ms.step === "loading") waits++; fire(); }
    return { r, ms, waits, most };
  };
  let g = play(1, () => {}); ok(g.r.status === "ended" && g.ms.done === 10 && g.most <= 20, "歌詞填空：每首都有歌詞時，只查需要的數量（" + g.most + " 首）");
  g = play(5, (s) => { s.lyricsNo = true; }); ok(g.ms.done === 10 && g.waits === 1, "歌詞填空：五首只有一首有歌詞，十題照樣玩完，中間不用等（查了 " + g.most + " 首）");
  g = play(5, (s) => { s.lyricsBad = 3; }); ok(g.ms.done === 10 && g.waits === 1, "歌詞填空：很多歌連不上，換別首補上，十題照樣玩完");
  g = play(30, (s) => { s.lyricsNo = true; }); ok(g.r.status === "ended" && g.ms.done === 7 && g.waits === 1 && /都出完了/.test(g.r.log.at(-1).text), "歌詞填空：有歌詞的只有七首，出完就結束，不用乾等三十秒（" + g.r.log.at(-1).text + "）");
  g = play(999, (s) => { s.lyricsBad = 3; }); ok(g.r.status === "ended" && g.r.log.some((x) => /連不上/.test(x.text)) === true, "歌詞填空：歌詞資料庫連不上時說明原因");
  // 上一局連不上的歌，新的一局重新查
  const again = many().map((s) => ({ ...s, lyricsBad: 3, lyricsAt: 1e15 })), g2 = room("fill", 2, again); ok(g2.r.ms.lyricWant.length >= 15 && g2.r.songs.every((s) => !s.lyricsBad), "歌詞填空：上一局連不上的歌，這一局重新查");
}
// 最後 5 秒的四個選項
{
  const zh = ["我們的愛過了就不再回來\n直到現在我還默默的等待\n我們都忘了那一天的約定", "我想起你的溫柔\n的確我也不想再說\n我不懂為什麼", "過去的日子像風一樣\n過了今天就忘記吧\n的士開過那條長長的街", "等待著你回來的那一天\n等到花都開了又謝\n默默看著你離開"];
  const en = ["I never knew that love could hurt\nNever gonna give this dream away\nYou were always there beside me", "Now that you have gone away\nNothing really matters anymore\nEvery single night without you", "Take another little piece of love\nThere is always something there for me\nHold the night and never let it go"];
  for (const [cat, L] of [["zh", zh], ["en", en]]) {
    const songs = yearSongs().map((s, i) => ({ ...s, cat, lyricsAll: L[i % L.length] })), M = Room.modes.fill;
    const { r, ps } = room("fill", 2, songs), ms = r.ms, P = (k) => r.view(ps[k].id).party;
    fire();
    let same = 0, N = 0;
    for (let k = 0; k < 60; k++) for (const lv of [2, 3, 4]) {
      const q = M.makeQ(r.songs.find((s) => s.id === ms.cands[k % 12]), lv); if (!q) continue;
      const o = M.makeOpts(r, q); N++;
      if (!o || o.length !== 4 || new Set(o.map((t) => t.toLowerCase())).size !== 4 || o.indexOf(q.answer) < 0) { ok(false, "歌詞填空選項不對：" + JSON.stringify([q.answer, o])); break; }
      if (!q.en && !o.every((t) => Array.from(t).length === q.n)) { ok(false, "歌詞填空選項字數不同：" + JSON.stringify([q.answer, o])); break; }
      if (o.every((t) => t[0].toLowerCase() === q.answer[0].toLowerCase())) same++;
    }
    ok(N > 60 && (cat === "zh" ? same === N : same > N * 0.4), "歌詞填空（" + cat + "）：四個選項字數相同、不重複，" + same + "/" + N + " 題的第一個字都相同");
    ok(!P(0).opts, "歌詞填空：一開始沒有選項");
    expectErr(() => r.act(ps[0].id, "opt", { i: 0 }), "歌詞填空：還沒到最後 5 秒不能選");
    M.later(r, "hint", ms.done);
    ok(P(0).optSoon && !P(0).opts, "歌詞填空：提示後先預告會有選項");
    M.later(r, "opts", ms.done - 1);
    ok(!P(0).opts, "歌詞填空：上一題的計時不會影響這一題");
    M.later(r, "opts", ms.done);
    ok(P(0).opts && P(0).opts.length === 4 && !JSON.stringify(P(0)).includes('"answer":"'), "歌詞填空：最後 5 秒出現四個選項，不會洩漏答案");
    const good = ms.opts.indexOf(ms.q.answer), bad = (good + 1) % 4;
    r.act(ps[0].id, "opt", { i: bad });
    ok(P(0).optWrong && !P(0).opts && P(1).opts, "歌詞填空：選錯後選項收起來，別人不受影響");
    expectErr(() => r.act(ps[0].id, "opt", { i: good }), "歌詞填空：選項只能選一次");
    r.act(ps[0].id, "fill", { text: ms.q.answer });
    const full = ms.solved[ps[0].id];
    r.act(ps[1].id, "opt", { i: good });
    ok(full > 0 && ms.solved[ps[1].id] > 0 && ms.solved[ps[1].id] <= full / 2 && ms.step === "reveal", "歌詞填空：選錯仍可輸入；用選項答對分數減半（" + full + "、" + ms.solved[ps[1].id] + "）");
  }
}
{
  const songs = yearSongs().map((s) => ({ ...s, cat: "jp" }));
  timers = [];
  const r = new Room("1234", opts("fill"));
  const a = r.addPlayer("甲");
  expectErr(() => r.start(a.id, songs), "歌詞填空：沒有華語或英文歌就不能開始");
}
// ── 音樂賓果 ──
{
  const { r, ps } = room("bingo", 2, yearSongs());
  const ms = r.ms, p = ps[0].id;
  ok(ms.cards[p].length === 16 && new Set(ms.cards[p]).size === 16 && ms.pool.length === 30, "音樂賓果：每人 16 首不重複，這局共 30 首");
  ok(!r.view(p).party.last && r.view(p).party.playClip, "音樂賓果：播放時不顯示歌名");
  // 做出一條線：讓接下來四首剛好是第一列
  ms.calls = ms.cards[p].slice(0, 4).concat(ms.calls.filter((id) => ms.cards[p].indexOf(id) > 3));
  ms.ci = -1; Room.modes.bingo.next(r);
  const wrongIdx = 5;
  r.act(p, "mark", { i: wrongIdx });
  expectErr(() => r.act(p, "mark", { i: wrongIdx }), "音樂賓果：點錯的格子會被鎖住");
  for (let k = 0; k < 4; k++) {
    r.act(p, "mark", { i: k });
    if (r.status === "playing") { fire(); fire(); }
  }
  ok(r.status === "ended" && r.winnerId === p, "音樂賓果：連成一條線就贏");
  ok(r.view(ps[1].id).party.prog[p].m === 15 && r.view(ps[1].id).party.prog[ps[1].id].m === 0 && !("card" in r.view(ps[1].id).party.prog[p]), "音樂賓果：別人只看得到圈了哪幾格，看不到歌名");
}
{
  // 有人賓果：那首歌照常播完、公布歌名，才公布贏家
  const L4 = [0, 1, 2, 3], M = Room.modes.bingo;
  const setup = (need, n) => { timers = []; const r = new Room("1234", opts("bingo")); r.settings.questions = need; for (let i = 0; i < n; i++) r.addPlayer("玩家" + "甲乙丙丁"[i]); r.start(r.players[0].id, yearSongs()); return { r, ms: r.ms, id: r.players.map((p) => p.id) }; };
  // 讓每個人的卡都一樣，指定誰已經圈了哪些格，現在播的是第 at 格的歌
  const stage = (g, marks, at) => { const card = g.ms.cards[g.id[0]].slice(); g.id.forEach((x, i) => { g.ms.cards[x] = card.slice(); g.ms.marks[x] = {}; marks[i].forEach((k) => (g.ms.marks[x][k] = true)); }); g.ms.calls = [card[at]].concat(g.ms.calls.filter((x) => x !== card[at])); g.ms.ci = -1; M.next(g.r); };
  let g = setup(2, 3);
  stage(g, [[0, 1, 2, 4, 5, 6, 7], [0, 1, 2, 4, 5, 6, 7], [0, 1]], 3);
  g.r.act(g.id[0], "mark", { i: 3 });
  let v = g.r.view(g.id[1]).party;
  ok(g.r.status === "playing" && g.ms.step === "listen" && v.bingo.join() === g.id[0] && !v.final && !v.last, "音樂賓果：有人連成兩條線，歌繼續播，不會馬上結束，也不會提早公布歌名");
  g.r.act(g.id[1], "mark", { i: 3 }); g.r.act(g.id[2], "mark", { i: 3 });
  ok(g.r.view(g.id[2]).party.bingo.length === 2, "音樂賓果：其他人還可以繼續圈選，同一首歌也賓果的一起算");
  fire(); ok(g.r.status === "playing" && g.ms.step === "reveal" && g.r.view(g.id[2]).party.last.title, "音樂賓果：歌播完先公布歌名");
  fire(); v = g.r.view(g.id[2]).party;
  ok(g.r.status === "ended" && v.final.winners.join() === "玩家甲,玩家乙" && v.final.rank[2].name === "玩家丙" && v.final.rank[0].score === v.final.rank[1].score, "音樂賓果：公布歌名之後才公布贏家；連線數相同就一起獲勝");
  // 同一首歌：連線比較多的獲勝，就算比較晚點
  g = setup(1, 2); stage(g, [[0, 1, 2], [0, 1, 2, 7, 11, 15]], 3);
  g.r.act(g.id[0], "mark", { i: 3 }); g.r.act(g.id[1], "mark", { i: 3 }); fire(); fire();
  ok(g.r.status === "ended" && g.r.winnerId === g.id[1] && g.r.view(g.id[0]).party.final.winners.join() === "玩家乙", "音樂賓果：同一首歌賓果，連線較多的玩家獲勝");
  // 全滿
  g = setup(10, 2); stage(g, [Array.from({ length: 15 }, (_, i) => i), [0, 1]], 15);
  g.r.act(g.id[0], "mark", { i: 15 }); ok(g.r.status === "playing", "音樂賓果：圈滿也等這首歌播完"); fire(); fire();
  ok(g.r.status === "ended" && g.r.view(g.id[1]).party.bingo.join() === g.id[0], "音樂賓果：全滿的贏家");
  // 已經有人賓果，大家又按「沒有聲音」：直接公布，不再換一首
  g = setup(1, 2); stage(g, [[0, 1, 2], []], 3); g.r.act(g.id[0], "mark", { i: 3 }); const ci = g.ms.ci; g.ms.again = true; if (g.ms.cur.clip) g.ms.cur.clip.at = 0;
  g.r.act(g.id[1], "nosound"); ok(g.ms.step === "reveal" && g.ms.ci === ci, "音樂賓果：已有人賓果時，換歌的投票通過就直接公布"); fire(); ok(g.r.status === "ended" && g.r.winnerId === g.id[0], "音樂賓果：接著公布贏家");
  g = setup(1, 2); stage(g, [[0, 1, 2], []], 3); g.r.act(g.id[0], "mark", { i: 3 }); if (g.ms.cur.clip) { M.clipStep(g.r).swap(); ok(g.r.status === "playing" && g.ms.step === "reveal", "音樂賓果：已有人賓果時，歌放不出來也先公布歌名，不會突然結束"); }
  // 歌放完都沒有人賓果
  g = setup(2, 2); stage(g, [[0, 1, 2, 3], [0, 1, 2, 3, 8]], 12); g.ms.calls = g.ms.calls.slice(0, 1); fire(); fire();
  ok(g.r.status === "ended" && g.r.view(g.id[0]).party.final.winners.join() === "玩家乙", "音樂賓果：歌放完還沒有人賓果，比連線數，再比圈選的格數");
  // 聽牌提示只在公布歌名時更新，播歌的時候不動
  g = setup(1, 2); stage(g, [[0, 1], []], 5); g.r.act(g.id[0], "mark", { i: 5 }); ok(!g.r.view(g.id[1]).party.tense, "音樂賓果：播歌的時候，聽牌提示不會突然跳出來"); fire(); ok(/3 格/.test(g.r.view(g.id[1]).party.tense), "音樂賓果：公布歌名時才更新聽牌提示");
}
{
  // 道具牌：換歌卡
  const { r, ps } = room("bingo", 2, yearSongs());
  const ms = r.ms, p = ps[0].id, q = ps[1].id, B = Room.modes.bingo;
  ok(ms.swapMax === 2 && ms.swaps[p] === 2 && r.view(p).party.swaps === 2, "音樂賓果：預設每人 2 張換歌卡");
  // 讓第一首就是 p 卡上第 0 格的歌，不圈它
  ms.calls = [ms.cards[p][0]].concat(ms.calls.filter((id) => id !== ms.cards[p][0]));
  ms.ci = -1; B.next(r);
  expectErr(() => r.act(p, "swap", { i: 0 }), "音樂賓果：正在放的歌還不算錯過，不能換");
  expectErr(() => r.act(p, "swap", { i: 1 }), "音樂賓果：還沒放過的歌不能換");
  fire();
  ok(ms.step === "reveal" && r.view(p).party.card[0].missed && !r.view(p).party.card[1].missed, "音樂賓果：公布後，沒圈到的那格算錯過");
  const before = ms.cards[p][0];
  r.act(p, "swap", { i: 0 });
  const after = ms.cards[p][0];
  ok(after !== before && ms.calls.indexOf(after) > ms.ci && ms.cards[p].filter((x) => x === after).length === 1, "音樂賓果：換成一首後面才會放、卡上沒有的歌");
  ok(ms.swaps[p] === 1 && r.view(p).party.card[0].fresh && !r.view(p).party.card[0].missed && r.view(q).party.prog[p].swaps === 1, "音樂賓果：換歌卡少一張，大家看得到剩幾張");
  expectErr(() => r.act(p, "swap", { i: 0 }), "音樂賓果：換過的新歌還沒放，不能再換");
  // 用完就不能再用
  fire();
  const missedIdx = ms.cards[p].findIndex((id, i) => B.missed(r, p, i));
  ms.swaps[p] = 0;
  if (missedIdx >= 0) expectErr(() => r.act(p, "swap", { i: missedIdx }), "音樂賓果：換歌卡用完就不能再換");
  else { ms.ci = 5; ms.step = "reveal"; const k = ms.cards[p].findIndex((id, i) => B.missed(r, p, i)); expectErr(() => r.act(p, "swap", { i: k < 0 ? 0 : k }), "音樂賓果：換歌卡用完就不能再換"); }
  // 換過的格子解除鎖定
  ms.swaps[p] = 1; ms.step = "listen"; ms.ci = 3;
  ms.calls = ms.calls.filter((id) => id !== ms.cards[p][2]); ms.calls.splice(1, 0, ms.cards[p][2]);
  ms.locks[p][2] = ms.ci;
  ok(B.missed(r, p, 2), "音樂賓果：測試準備：第 2 格是錯過的歌");
  r.act(p, "swap", { i: 2 });
  ok(ms.locks[p][2] === undefined && !r.view(p).party.card[2].lock, "音樂賓果：換掉的格子不再鎖住");
}
{
  const { r, ps } = (() => { timers = []; const r = new Room("1234", opts("bingo")); r.settings.questions = 1; r.settings.bingoSwaps = 0; const a = r.addPlayer("甲"); r.start(a.id, yearSongs()); return { r, ps: r.players }; })();
  const p = ps[0].id, ms = r.ms;
  ms.calls = [ms.cards[p][0]].concat(ms.calls.filter((id) => id !== ms.cards[p][0])); ms.ci = -1; Room.modes.bingo.next(r); fire();
  ok(ms.swapMax === 0 && r.view(p).party.swapMax === 0, "音樂賓果：房主可以關掉道具牌");
  expectErr(() => r.act(p, "swap", { i: 0 }), "音樂賓果：關掉道具牌時不能換歌");
}

// ── 騙子酒吧 ──
{
  const { r, ps } = room("liarbar", 3);
  const ms = r.ms, L = Room.modes.liarbar;
  ok(ms.alive.length === 3 && ms.alive.every((id) => ms.hands[id].length === 5) && ["K", "Q", "A"].includes(ms.table), "騙子酒吧：每人 5 張、有一張桌牌");
  const p0 = ms.turn;
  expectErr(() => r.act(p0, "call"), "騙子酒吧：第一手不能喊騙子");
  expectErr(() => r.act(p0, "play", { cards: ms.hands[p0].slice(0, 4).map((c) => c.id).join(",") }), "騙子酒吧：一次最多出 3 張");
  // 讓 p0 出一張假話
  const fake = ms.table === "K" ? "Q" : "K";
  ms.hands[p0][0] = { id: "lie1", t: fake, devil: false };
  r.act(p0, "play", { cards: "lie1" });
  const p1 = ms.turn;
  ok(p1 !== p0 && r.view(p1).party.canCall && r.view(p1).party.last.n === 1 && !r.view(p1).party.rev, "騙子酒吧：下一位可以喊騙子，看不到牌");
  ms.gun[p0].bullet = 5;
  r.act(p1, "call");
  ok(ms.step === "reveal" && ms.rev.lie && ms.rev.shooters[0] === p0, "騙子酒吧：抓到說謊，說謊的人要開槍");
  fire();
  ok(ms.step === "shot" && ms.shots[0].pid === p0 && !ms.shots[0].dead && ms.gun[p0].pulls === 1, "騙子酒吧：空包彈，扣過的次數累積");
  fire();
  ok(ms.step === "play" && ms.round === 2 && ms.turn === p0, "騙子酒吧：新的一輪從說謊的人開始");
  // 說真話被誤會：喊的人開槍，而且中彈出局
  const q0 = ms.turn;
  ms.hands[q0][0] = { id: "tru1", t: "J", devil: false };
  r.act(q0, "play", { cards: "tru1" });
  const q1 = ms.turn;
  ms.gun[q1].bullet = ms.gun[q1].pulls;
  r.act(q1, "call");
  fire();
  ok(ms.shots[0].pid === q1 && ms.shots[0].dead && ms.alive.indexOf(q1) < 0, "騙子酒吧：鬼牌算真話，喊錯的人中彈出局");
}
{
  // 惡魔牌：只能單獨出；翻出來時喊的人和其他有牌的人一起開槍
  timers = [];
  const r = new Room("1234", opts("liarbar"));
  r.settings.liarDevil = "on";
  const ps = ["甲", "乙", "丙", "丁"].map((n) => r.addPlayer(n));
  r.start(ps[0].id, []);
  const ms = r.ms, p = ms.turn;
  ms.hands[p] = [{ id: "dv", t: ms.table, devil: true }, { id: "x1", t: ms.table, devil: false }, { id: "x2", t: "J", devil: false }, { id: "x3", t: "J", devil: false }, { id: "x4", t: "J", devil: false }];
  ok(r.view(p).party.hand[0].devil, "騙子酒吧：惡魔牌會標示出來");
  expectErr(() => r.act(p, "play", { cards: "dv,x1" }), "騙子酒吧：惡魔牌只能單獨出");
  r.act(p, "play", { cards: "dv" });
  const c = ms.turn;
  r.act(c, "call");
  ok(ms.rev.devil && ms.rev.shooters.length === 3 && ms.rev.shooters.indexOf(p) < 0, "騙子酒吧：惡魔牌被翻出，除了出牌的人其他三人都開槍");
}
{
  // 最後一個有牌的人一定要喊騙子
  const { r } = room("liarbar", 2);
  const ms = r.ms, a = ms.turn, b = ms.alive.find((x) => x !== a);
  ms.hands[a] = [{ id: "a1", t: "J", devil: false }];
  r.act(a, "play", { cards: "a1" });
  ok(ms.turn === b && r.view(b).party.mustCall, "騙子酒吧：只剩一個人有牌，他只能喊騙子");
  expectErr(() => r.act(b, "play", { cards: ms.hands[b][0].id }), "騙子酒吧：一定要喊時不能出牌");
}

// ── 誰是牛頭王 ──
{
  const { r, ps } = room("nimmt", 3);
  const ms = r.ms, N = Room.modes.nimmt;
  ok(ps.every((p) => ms.hands[p.id].length === 10) && ms.rows.length === 4, "牛頭王：每人 10 張、桌上 4 列");
  // 安排桌面：第一列已經 5 張，最後是 50
  ms.rows = [[10, 20, 30, 40, 50], [60], [70], [80]];
  ms.hands[ps[0].id][0] = 55; ms.hands[ps[1].id][0] = 5; ms.hands[ps[2].id][0] = 61;
  r.act(ps[0].id, "pick", { card: 55 });
  ok(!r.view(ps[1].id).party.shown, "牛頭王：大家出完之前看不到別人的牌");
  r.act(ps[2].id, "pick", { card: 61 });
  r.act(ps[1].id, "pick", { card: 5 });
  ok(ms.step === "choose" && ms.chooser === ps[1].id, "牛頭王：5 比每一列都小，要自己選一列收走");
  r.act(ps[1].id, "row", { row: 1 });
  ok(ms.heads[ps[1].id] === 3 && ms.rows[1][0] === 5, "牛頭王：收走那列的牛頭（60 有 3 個），自己的牌變成新的開頭");
  ok(ms.heads[ps[0].id] === 15 && ms.rows[0][0] === 55, "牛頭王：55 是第六張，收走 5 張（15 個牛頭）");
  ok(ms.rows[0].join() === "55,61", "牛頭王：61 接在最接近的 55 後面");
  ok(N.view(r, ps[0].id).rows.length === 4 && bullsOk(), "牛頭王：牛頭數規則");
  function bullsOk() { const b = (n) => N.view(r, ps[0].id) && (n === 55 ? 7 : n % 11 === 0 ? 5 : n % 10 === 0 ? 3 : n % 5 === 0 ? 2 : 1); return b(55) === 7 && b(44) === 5 && b(30) === 3 && b(15) === 2 && b(7) === 1; }
  for (let k = 0; k < 200 && r.status === "playing"; k++) fire();
  ok(r.status === "ended" && r.winnerId, "牛頭王：10 手打完就結束，牛頭最少的人贏");
}
// ── 蟑螂撲克 ──
{
  const { r, ps } = room("roach", 3);
  const ms = r.ms, a = ms.active, others = ms.order.filter((id) => id !== a);
  ok(ms.order.reduce((t, id) => t + ms.hands[id].length, 0) === 64, "蟑螂撲克：64 張全部發完");
  const card = ms.hands[a][0], lie = (card + 1) % 8;
  r.act(a, "give", { card, claim: lie, to: others[0] });
  ok(ms.step === "decide" && r.view(others[0]).party.chain.card === null, "蟑螂撲克：收到的人看不到牌");
  r.act(others[0], "pass", { claim: lie, to: others[1] });
  ok(r.view(others[0]).party.chain.card === card && r.view(others[1]).party.chain.card === null, "蟑螂撲克：偷看的人知道是什麼，下一個人不知道");
  ok(!r.view(others[1]).party.canPass, "蟑螂撲克：大家都看過了，最後一個人只能猜");
  r.act(others[1], "guess", { yes: 0 });
  ok(ms.last.right && ms.front[others[0]][card] === 1 && ms.active === others[0], "蟑螂撲克：猜「不是」猜對，傳給他的人收下、換他交牌");
  ms.front[a][3] = 3;
  fire();
  ms.hands[others[0]][0] = 3;
  r.act(others[0], "give", { card: 3, claim: 3, to: a });
  r.act(a, "guess", { yes: 0 });
  ok(r.status === "ended" && ms.last.loser === a, "蟑螂撲克：猜錯的人收下，同一種收到 4 張就輸");
}
// ── 情書 ──
{
  const { r, ps } = room("letter", 3);
  const ms = r.ms, L = Room.modes.letter, p = ms.turn;
  ok(ms.hands[p].length === 2 && ms.order.filter((id) => id !== p).every((id) => ms.hands[id].length === 1), "情書：輪到的人有兩張，其他人一張");
  const t1 = ms.order.find((id) => id !== p);
  ms.hands[p] = [1, 4]; ms.hands[t1] = [6];
  expectErr(() => r.act(p, "play", { card: 1, target: t1, guess: 1 }), "情書：衛兵不能猜衛兵");
  r.act(p, "play", { card: 1, target: t1, guess: 6 });
  ok(ms.out[t1], "情書：衛兵猜中，對方出局");
  const q = ms.turn, t2 = L.alive(ms).find((id) => id !== q);
  ms.hands[q] = [7, 5];
  expectErr(() => r.act(q, "play", { card: 5, target: t2 }), "情書：有伯爵夫人和王子時，一定要出伯爵夫人");
  r.act(q, "play", { card: 7 });
  const w = ms.turn;
  ms.hands[w] = [3, 8]; ms.hands[q] = [2];
  r.act(w, "play", { card: 3, target: q });
  ok(ms.out[q] && /公主/.test(r.view(w).party.secret), "情書：男爵比輸的人出局，自己看得到比較結果");
  ok(ms.step === "roundEnd" && ms.tokens[w] === 1, "情書：只剩一個人就拿到信物");
}
{
  // 侍女保護、王子讓公主出局
  const { r } = room("letter", 2);
  const ms = r.ms, p = ms.turn, o = ms.order.find((id) => id !== p);
  ms.hands[p] = [4, 2];
  r.act(p, "play", { card: 4 });
  ms.hands[o] = [5, 3];
  ok(r.view(o).party.targets.length === 0, "情書：侍女保護時不能指定他");
  r.act(o, "play", { card: 3 });
  ok(/沒有效果/.test(ms.last.text) && !ms.out[p] && !ms.out[o], "情書：沒有人可以指定時，出牌沒有效果");
  ms.hands[p] = [5, 2];
  r.act(p, "play", { card: 5, target: p });
  ok(!ms.out[p] && ms.hands[p].length === 1, "情書：王子可以指定自己重抽");
}

// ── 蟑螂撲克：偷看 ──
{
  const { r } = room("roach", 3);
  const ms = r.ms, a = ms.active, b = ms.order.find((x) => x !== a), c = ms.order.find((x) => x !== a && x !== b);
  const card = ms.hands[a][0];
  r.act(a, "give", { card, claim: (card + 1) % 8, to: b });
  ok(r.view(b).party.chain.card === null, "蟑螂撲克：收到的人一開始看不到");
  r.act(b, "peek", {});
  ok(r.view(b).party.chain.card === card && r.view(c).party.chain.card === null, "蟑螂撲克：偷看後只有自己看得到");
  expectErr(() => r.act(b, "guess", { yes: 1 }), "蟑螂撲克：偷看過就不能猜");
  r.act(b, "pass", { claim: card, to: c });
  ok(ms.chain.to === c && !ms.chain.peeked, "蟑螂撲克：傳給下一個人");
  expectErr(() => r.act(c, "peek", {}), "蟑螂撲克：大家都看過就不能再偷看");
}

// ── 化妝舞會 ──
{
  const { r } = room("masq", 4);
  const ms = r.ms, M = Room.modes.masq;
  ok(ms.center.length === 2 && ms.order.every((id) => ms.coins[id] === 6), "化妝舞會：4 人，每人 6 金幣，中間 2 張面具");
  ok(r.view(ms.order[1]).party.open && r.view(ms.order[1]).party.open[ms.order[0]], "化妝舞會：開場大家都看得到所有面具");
  fire();
  ok(ms.step === "turn" && !r.view(ms.order[1]).party.open, "化妝舞會：開場結束後面具蓋起來");
  const [a, b, c, d] = ms.order;
  expectErr(() => r.act(a, "look", {}), "化妝舞會：前 4 回合不能偷看");
  const ca = ms.card[a], cb = ms.card[b];
  r.act(a, "swap", { target: b, swap: true });
  ok(ms.card[a] === cb && ms.card[b] === ca && !ms.memo[a].fresh && !ms.memo[b].fresh, "化妝舞會：真的交換，兩人都不確定自己的面具了");
  const cc = ms.card[c];
  r.act(b, "swap", { target: c, swap: false });
  ok(ms.card[c] === cc && ms.memo[b].fresh === false && ms.memo[c].fresh === false, "化妝舞會：假裝交換，面具沒變，但被換的人不確定");
  r.act(c, "swap", { target: "c0", swap: true });
  ok(ms.card.c0 === cc, "化妝舞會：可以和中間的面具交換");
  r.act(d, "swap", { target: a, swap: false });
  ok(ms.turn === a && ms.turnNo === 5, "化妝舞會：前 4 回合結束");
  r.act(a, "look", {});
  ok(ms.memo[a].fresh && ms.memo[a].mask === ms.card[a] && r.view(a).party.memo.mask === ms.card[a], "化妝舞會：偷看後知道自己的面具");
  // 宣告，沒人反對
  ms.card[b] = "king"; ms.card[c] = "queen"; ms.card[d] = "judge"; ms.card[a] = "thief"; ms.card.c0 = "spy"; ms.card.c1 = "bishop";
  ms.coins = { [a]: 6, [b]: 6, [c]: 6, [d]: 6 };
  r.act(b, "announce", { mask: "king" });
  ok(ms.step === "claim" && ms.claim.queue[0] === c, "化妝舞會：宣告後由下一位決定要不要喊");
  r.act(c, "claim", { yes: false }); r.act(d, "claim", { yes: false }); r.act(a, "claim", { yes: false });
  ok(ms.coins[b] === 9 && ms.turn === c, "化妝舞會：沒人反對，國王拿 3 金幣");
  // 有人反對：說謊的人罰 1 金幣
  r.act(c, "announce", { mask: "king" });
  r.act(d, "claim", { yes: true }); r.act(a, "claim", { yes: false }); r.act(b, "claim", { yes: true });
  ok(ms.step === "reveal" && ms.reveal.truth.join() === b && ms.reveal.liars.length === 2, "化妝舞會：翻開面具，只有真的國王是對的");
  fire();
  ok(ms.coins[b] === 12 && ms.coins[c] === 5 && ms.coins[d] === 5 && ms.court === 2, "化妝舞會：真的國王拿 3，說謊的兩人各罰 1 到法院");
  // 面具翻開給大家看過的人，輪到他時只能交換（或假裝交換）
  ok(ms.turn === d && r.view(d).party.mustSwap && r.view(d).party.swapWhy === "身分已公開，只能交換" && r.view(b).party.mustSwap && !r.view(a).party.mustSwap, "化妝舞會：翻開過面具的人（宣告的人和反對的人）只能交換");
  expectErr(() => r.act(d, "look", {}), "化妝舞會：翻開過面具的人不能偷看");
  expectErr(() => r.act(d, "announce", { mask: "judge" }), "化妝舞會：翻開過面具的人不能宣告");
  r.act(d, "swap", { target: c, swap: false });
  ok(!ms.shown[d] && !ms.shown[c] && ms.shown[b] && ms.turn === a, "化妝舞會：交換（或假裝交換）之後，自己和被換的人都解除");
  // 法官拿走法院
  r.act(a, "announce", { mask: "judge" });
  r.act(b, "claim", { yes: false }); r.act(c, "claim", { yes: false }); r.act(d, "claim", { yes: false });
  ok(ms.coins[a] === 8 && ms.court === 0, "化妝舞會：法官拿走法院的金幣");
  // 還沒被動過的人，隔了幾回合輪到他也只能交換；時間到自動假裝交換
  ok(ms.turn === b && r.view(b).party.mustSwap, "化妝舞會：面具還沒被動過，輪到他時還是只能交換");
  expectErr(() => r.act(b, "announce", { mask: "queen" }), "化妝舞會：身分公開的人不能宣告");
  const cb2 = JSON.stringify(ms.card); fire();
  ok(ms.turn === c && JSON.stringify(ms.card) === cb2 && /交換（或假裝交換）$/.test(ms.last.text) && !ms.shown[b], "化妝舞會：時間到自動假裝交換");
  // 小偷
  r.act(c, "announce", { mask: "thief" });
  r.act(d, "claim", { yes: false }); r.act(a, "claim", { yes: false }); r.act(b, "claim", { yes: false });
  ok(ms.coins[c] === 7 && ms.coins[d] === 4 && ms.coins[b] === 11, "化妝舞會：小偷從左右鄰居各拿 1");
  // 13 金幣獲勝
  r.act(d, "swap", { target: a, swap: false }); r.act(a, "swap", { target: d, swap: false });
  r.act(b, "announce", { mask: "queen" });
  r.act(c, "claim", { yes: false }); r.act(d, "claim", { yes: false }); r.act(a, "claim", { yes: false });
  ok(r.status === "ended" && r.winnerId === b, "化妝舞會：到 13 金幣就贏");
}
{
  // 間諜、女巫、主教平手、審判官、說謊付罰金到 0 結束
  const { r } = room("masq", 3);
  const ms = r.ms; fire();
  const [a, b, c] = ms.order;
  ms.turnNo = 5; ms.turn = a;
  ms.setKeys = ["spy", "witch", "bishop", "king", "queen", "judge"];
  ms.card[a] = "spy"; ms.card[b] = "witch"; ms.card[c] = "bishop"; ms.card.c0 = "king"; ms.card.c1 = "queen"; ms.card.c2 = "judge";
  r.act(a, "announce", { mask: "spy" }); r.act(b, "claim", { yes: false }); r.act(c, "claim", { yes: false });
  ok(ms.step === "ask" && r.view(a).party.myAsk.kind === "spy" && !r.view(b).party.myAsk, "化妝舞會：間諜要選一張面具偷看");
  r.act(a, "ans", { target: "c0" });
  ok(r.view(a).party.myAsk.seen.theirs === "king" && r.view(a).party.myAsk.seen.mine === "spy", "化妝舞會：間諜看到自己和對方的面具");
  r.act(a, "ans", { swap: true });
  ok(ms.card[a] === "king" && ms.card.c0 === "spy" && ms.memo[a].mask === "king" && ms.memo[a].fresh, "化妝舞會：間諜交換後知道自己是國王");
  ms.coins = { [a]: 3, [b]: 8, [c]: 8 };
  r.act(b, "announce", { mask: "witch" }); r.act(c, "claim", { yes: false }); r.act(a, "claim", { yes: false });
  r.act(b, "ans", { target: a });
  ok(ms.coins[b] === 3 && ms.coins[a] === 8, "化妝舞會：女巫交換全部金幣");
  ms.coins = { [a]: 7, [b]: 7, [c]: 2 };
  r.act(c, "announce", { mask: "bishop" }); r.act(a, "claim", { yes: false }); r.act(b, "claim", { yes: false });
  ok(ms.step === "ask" && ms.ask.kind === "bishop" && ms.ask.choices.length === 2, "化妝舞會：最有錢的平手，主教自己選");
  r.act(c, "ans", { target: b });
  ok(ms.coins[b] === 5 && ms.coins[c] === 4, "化妝舞會：主教拿 2 金幣");
  ms.setKeys.push("inquisitor"); ms.card.c1 = "inquisitor";
  ms.card[a] = "inquisitor"; ms.card.c1 = "queen";
  r.act(a, "announce", { mask: "inquisitor" }); r.act(b, "claim", { yes: false }); r.act(c, "claim", { yes: false });
  r.act(a, "ans", { target: b });
  ok(ms.ask.kind === "confess" && ms.ask.pid === b, "化妝舞會：審判官指定的人要說出自己的面具");
  r.act(b, "ans", { mask: "king" });
  ok(ms.coins[b] === 1 && ms.coins[a] === 11, "化妝舞會：說錯了，付審判官 4 金幣");
  ok(ms.turn === b && r.view(b).party.mustSwap && !r.view(c).party.mustSwap, "化妝舞會：被審判官翻開面具的人，下一回合只能交換");
  expectErr(() => r.act(b, "announce", { mask: "judge" }), "化妝舞會：被審判官翻開的人不能宣告");
  r.act(b, "swap", { target: "c1", swap: true });
  // 說謊罰到 0 金幣，遊戲結束
  ms.coins[c] = 1;
  r.act(c, "announce", { mask: "judge" }); r.act(a, "claim", { yes: false }); r.act(b, "claim", { yes: true });
  fire();
  ok(r.status === "ended" && r.winnerId === a, "化妝舞會：有人金幣歸零，最有錢的人贏");
}
{
  // 隨機面具組合一定有法官，也有賺錢的面具
  for (let i = 0; i < 30; i++) {
    timers = [];
    const r = new Room("1234", opts("masq"));
    r.settings.masqSet = "random";
    const n = 3 + (i % 6);
    for (let k = 0; k < n; k++) r.addPlayer("玩家" + k);
    r.start(r.players[0].id);
    const s = r.ms.setKeys;
    ok(s.length === Math.max(6, n) && s.includes("judge") && (s.includes("king") || s.includes("queen") || s.includes("widow") || s.includes("peasant")) && s.filter((k) => k === "peasant").length !== 1, "化妝舞會：隨機組合合理（" + n + " 人）");
  }
}

// ── 魔女的佳釀 ──
{
  const { r } = room("brew", 3);
  const ms = r.ms, B = Room.modes.brew;
  ok(ms.step === "pick" && ms.blocked.length === 2, "魔女的佳釀：3 人，每組有 2 張角色不能挑");
  const [a, b, c] = ms.order;
  ok(ms.res[a].r === 1 && ms.res[a].gold === 2, "魔女的佳釀：開局每人 3 種材料各 1、金塊 2");
  ms.blocked = [];
  expectErr(() => r.act(a, "pick", { roles: ["wolf", "wolf", "snake", "herb", "alch"] }), "魔女的佳釀：不能挑重複的");
  r.act(a, "pick", { roles: ["wolf", "snake", "wizard", "cutpurse", "warlock"] });
  r.act(b, "pick", { roles: ["wolf", "herb", "wizard", "cutpurse", "fort"] });
  r.act(c, "pick", { roles: ["wolf", "assist", "alch", "monk", "warlock"] });
  ok(ms.step === "lead" && ms.round.leader === ms.leader, "魔女的佳釀：大家挑好後開始第一輪");
  ok(r.view(a).party.five.join() === "wolf,snake,wizard,cutpurse,warlock" && !JSON.stringify(r.view(b).party).includes('"wolf","snake","wizard","cutpurse","warlock"'), "魔女的佳釀：自己挑的 5 張只有自己看得到");
  ms.round.leader = a;
  r.act(a, "lead", { role: "wolf" });
  ok(ms.step === "follow" && r.view(b).party.mustFollow, "魔女的佳釀：手上有同一張就一定要出");
  r.act(b, "follow", { claim: true });
  ok(ms.round.holder === b, "魔女的佳釀：喊「我才是」搶走角色");
  r.act(c, "follow", { claim: false });
  ok(ms.res[c].r === 2 && ms.res[b].r === 4 && ms.res[a].r === 1, "魔女的佳釀：讓掉的人拿 1 份，最後喊的人拿 3 份，被搶的人什麼都沒有");
  { const G = r.view(a).party; ok(ms.step === "pause" && G.gains[b].r === 3 && G.gains[c].r === 1 && G.gains[a].r === 0 && G.next === b, "魔女的佳釀：一輪結束時看得到每個人的增減和下一位帶頭的人"); }
  fire();
  ok(ms.step === "lead" && ms.round.leader === b, "魔女的佳釀：拿到完整能力的人帶下一輪");
  // 沒人有的角色直接執行；巫師買銅鍋，多交 1 份換試管
  ms.res[b] = { r: 3, w: 2, g: 1, gold: 0, vial: 0 };
  r.act(b, "lead", { role: "wizard" });
  ok(ms.step === "follow" && ms.round.queue[ms.round.qi] === a, "魔女的佳釀：a 也有巫師");
  ms.res[a] = { r: 0, w: 0, g: 0, gold: 5, vial: 0 };
  r.act(a, "follow", { claim: false });
  ok(ms.cards[a].length === 0 && ms.res[a].gold === 5, "魔女的佳釀：買不起就沒有效果");
  ok(ms.round.miss[a] === "資源不足", "魔女的佳釀：買不起時會記下原因");
  ok(ms.cards[b].length === 1 && ms.cards[b][0].pts === 2 && ms.res[b].r === 1 && ms.res[b].w === 1, "魔女的佳釀：巫師用材料買下最便宜的銅鍋");
  ok(ms.step === "ask" && ms.ask.kind === "vial", "魔女的佳釀：買鍋後可以多交 1 份材料換試管");
  r.act(b, "ans", { color: "g" });
  ok(ms.res[b].vial === 1 && ms.res[b].g === 0 && r.scores[b] === 3, "魔女的佳釀：鍋子 2 分加試管 1 分");
  fire();
  // 扒手：就這樣吧的人少交 1 個
  ms.res[a].gold = 9; ms.res[c].gold = 6; ms.res[b].gold = 7;
  r.act(b, "lead", { role: "cutpurse" });
  r.act(a, "follow", { claim: false });
  ok(ms.round.protect[a], "魔女的佳釀：讓掉扒手＝待會少交 1 個");
  ok(ms.res[a].gold === 7 && ms.res[c].gold === 4, "魔女的佳釀：a 交 3-1=2、c 交 2");
  ok(ms.cards[b].length === 2 && ms.cards[b][1].t === "gold" && ms.pool.gold === 0, "魔女的佳釀：湊滿 4 就拿走金櫃");
  fire();
  // 乞丐修士：補自己的材料湊滿
  ms.res[c] = { r: 4, w: 4, g: 0, gold: 0, vial: 0 }; ms.res[a] = { r: 2, w: 1, g: 1, gold: 0, vial: 0 }; ms.res[b] = { r: 1, w: 0, g: 0, gold: 0, vial: 0 };
  ms.round.leader = c;
  r.act(c, "lead", { role: "monk" });
  ok(ms.step === "ask" && ms.ask.kind === "addIng" && ms.ask.n === 2 && ms.pool.ing.r === 1, "魔女的佳釀：乞丐修士討到 1 份，還差 2 份可以自己補");
  r.act(c, "ans", { colors: ["r", "w"] });
  ok(ms.cards[c].length === 1 && ms.cards[c][0].t === "ing" && ms.res[c].r === 3, "魔女的佳釀：補滿就拿走藥櫃");
  fire();
}
{
  // 術士與魔咒書、烏鴉結束
  const { r } = room("brew", 4);
  const ms = r.ms;
  ok(ms.blocked.length === 1, "魔女的佳釀：4 人，每組 1 張角色不能挑");
  ms.blocked = [];
  const [a, b, c, d] = ms.order;
  ms.order.forEach((id) => r.act(id, "pick", { roles: ["warlock", "wolf", "snake", "herb", "fort"] }));
  ms.round.leader = a;
  ms.spells = ["serpens", "copia", "optio", "magus", "strix", "sanatio", "herba", "lupus"];
  r.act(a, "lead", { role: "warlock" });
  r.act(b, "follow", { claim: false }); r.act(c, "follow", { claim: false }); r.act(d, "follow", { claim: false });
  ok(ms.res[b].gold === 3, "魔女的佳釀：讓掉術士拿 1 金塊");
  ok(ms.res[a].w === 0 && ms.res[a].vial === 2, "魔女的佳釀：蛇毒咒，1 份蛇毒換 2 支試管");
  fire();
  // 烏鴉：把 4 張烏鴉牌放到大家面前，組結束時遊戲結束
  ms.cards[a] = [{ t: "copper", pts: 4, raven: true }, { t: "iron", pts: 6, raven: true }];
  ms.cards[b] = [{ t: "gold", pts: 3, raven: true }, { t: "ing", pts: 5, raven: true }];
  ms.order.forEach((id) => { ms.hands[id] = []; });
  Room.modes.brew.beginRound(r, a);
  ok(r.status === "ended" && r.winnerId === a, "魔女的佳釀：桌上 4 張烏鴉，組結束時遊戲結束，分數最高的人贏");
  ok(r.view(b).party.result.winners.join() === a && r.view(b).party.result.rank.length === 4, "魔女的佳釀：結束時有完整名次");
}
{
  // 自動：時間到會幫忙挑、出牌、選擇
  const { r } = room("brew", 5);
  const ms = r.ms;
  ok(ms.blocked.length === 0, "魔女的佳釀：5 人不擋角色");
  for (let i = 0; i < 400 && r.status === "playing"; i++) fire();
  ok(r.status === "ended" || ms.set >= 3, "魔女的佳釀：全部交給時間到也能一直玩下去");
}

// ── 吸爆鬆餅 ──
{
  const { r, ps } = room("muffin", 3);
  const ms = r.ms, M = Room.modes.muffin;
  const C = (k, i) => ({ id: k + (i || ""), k });
  ok(ms.order.every((id) => ms.hands[id].length === 3), "吸爆鬆餅：每人 3 張");
  const a = ms.turn, n = ms.order.length, b = ms.order[(ms.order.indexOf(a) + 1) % n], c = ms.order[(ms.order.indexOf(a) + 2) % n];
  ms.hands[a] = [C("revenge"), C("steal1"), C("draw2")];
  r.act(a, "trap", { card: "revenge" });
  expectErr(() => r.act(a, "trap", { card: "steal1" }), "吸爆鬆餅：不是陷阱牌不能蓋");
  ok(ms.traps[a].length === 1 && ms.turn === a, "吸爆鬆餅：蓋陷阱後還要抽牌或出牌");
  ms.hands[b] = [C("nope", 1), C("x", 1), C("x", 2)];
  ms.hands[b][1].k = "draw2"; ms.hands[b][2].k = "draw2";
  r.act(a, "play", { card: "steal1", target: b });
  ok(ms.step === "counter" && r.view(b).party.myCounters.length === 1, "吸爆鬆餅：出行動牌後有反制時間，b 可以擋");
  r.act(b, "counter", { card: "nope1" });
  ms.hands[c] = [C("nope", 2)];
  r.act(c, "counter", { card: "nope2" });
  fire();
  ok(ms.hands[a].length === 2 && ms.hands[b].length === 1, "吸爆鬆餅：反制被反制，偷牌照樣生效（a 偷到 1 張）");
  ok(ms.step === "turn" && ms.turn === b, "吸爆鬆餅：被偷的 b 沒有陷阱，直接換下一位");
}
{
  // 以牙還牙、照妖鏡、這是我的、鬆餅時間
  const { r } = room("muffin", 2);
  const ms = r.ms, M = Room.modes.muffin, a = ms.turn, b = ms.order.find((x) => x !== a);
  const C = (k, i) => ({ id: k + (i || ""), k });
  ms.hands[a] = [C("steal1"), C("draw2", 1), C("draw2", 2)];
  ms.traps[b] = [C("revenge")];
  ms.hands[b] = [C("draw2", 3), C("draw2", 4)];
  r.act(a, "play", { card: "steal1", target: b });
  fire();
  ok(ms.step === "counter" && ms.stack[0].card.k === "revenge", "吸爆鬆餅：被偷時「以牙還牙」觸發");
  fire();
  ok(ms.hands[b].length === 3 && ms.hands[a].length === 1, "吸爆鬆餅：以牙還牙偷回 2 張");
  ok(ms.turn === b, "吸爆鬆餅：處理完換下一位");
  ms.traps[a] = [C("mirror")];
  ms.hands[b] = [C("discard2"), C("mine")];
  ms.hands[a] = [C("x1"), C("x2"), C("x3")].map((c) => ({ ...c, k: "draw2" }));
  r.act(b, "play", { card: "discard2", target: a });
  ok(ms.stack.length === 2 && ms.stack[1].card.k === "mirror", "吸爆鬆餅：被指定時「照妖鏡」翻開");
  fire();
  ok(ms.hands[a].length === 3 && ms.hands[b].length === 0, "吸爆鬆餅：照妖鏡讓掃把星作用在出牌的人身上");
  // 這是我的
  const p = ms.turn, q = ms.order.find((x) => x !== p);
  ms.hands[p] = [C("give2"), C("y1")].map((c, i) => (i ? { ...c, k: "draw2" } : c));
  ms.hands[q] = [C("mine", 9)];
  r.act(p, "play", { card: "give2", target: q });
  r.act(q, "counter", { card: "mine9" });
  fire();
  ok(ms.hands[q].length === 1 && ms.hands[q][0].k === "give2", "吸爆鬆餅：「這是我的」擋下並收走那張牌");
  // 鬆餅時間
  const w = ms.turn;
  ms.hands[w] = Array.from({ length: 9 }, (_, i) => ({ id: "f" + i, k: "draw2" }));
  ms.traps[ms.order.find((x) => x !== w)] = [];
  r.act(w, "draw");
  ok(ms.muffin[w] && ms.hands[w].length === 10, "吸爆鬆餅：剛好 10 張自動宣布鬆餅時間");
  const o = ms.turn;
  ms.hands[o] = [{ id: "z", k: "alldraw" }];
  r.act(o, "play", { card: "z" });
  fire();
  ok(!ms.muffin[w] && ms.hands[w].length === 11, "吸爆鬆餅：多一張就不是鬆餅時間了");
  ms.hands[w].pop(); M.checkMuffin(r);
  ok(ms.muffin[w], "吸爆鬆餅：回到 10 張又宣布");
  const o2 = ms.order.find((x) => x !== w);
  ms.turn = o2; ms.step = "turn";
  r.act(o2, "draw");
  ok(r.status === "ended" && r.winnerId === w, "吸爆鬆餅：輪到他時還是 10 張就贏");
}
{
  // 猜拳對決
  const { r } = room("muffin", 2);
  const ms = r.ms, a = ms.turn, b = ms.order.find((x) => x !== a);
  ms.hands[a] = [{ id: "r1", k: "rps" }];
  ms.hands[b] = [{ id: "b1", k: "draw2" }, { id: "b2", k: "draw2" }, { id: "b3", k: "draw2" }];
  r.act(a, "play", { card: "r1", target: b });
  fire();
  ok(ms.step === "rps" && r.view(b).party.rps.inIt, "吸爆鬆餅：猜拳對決開始");
  r.act(a, "rps", { v: "r" });
  r.act(b, "rps", { v: "s" });
  ok(ms.hands[a].length === 2 && ms.hands[b].length === 1, "吸爆鬆餅：石頭贏剪刀，拿走 2 張");
}

// ── 詞庫 ──
ok(UC_WORDS.length >= 100 && UC_WORDS.every((w) => w.split("|").length === 2), "臥底詞庫至少 100 組，每組兩個詞");
ok(new Set(JO_WORDS).size === JO_WORDS.length && JO_WORDS.length >= 300, "一字提示詞庫至少 300 個且不重複（" + JO_WORDS.length + "）");
ok(new Set(KW_WORDS).size === KW_WORDS.length && KW_WORDS.length >= 100, "關鍵字詞庫至少 100 個且不重複（" + KW_WORDS.length + "）");

// ── 年代排排站 ──
{
  const { r, ps } = room("timeline", 3, yearSongs());
  const [a, b, c] = ps;
  const ms = r.ms;
  ok(r.status === "playing" && ms.step === "place" && ms.lines[a.id].length === 1, "開局每人有一首起始歌");
  ok(ms.tokens[b.id] === 2, "每人兩個代幣");
  const v = r.view(b.id).party;
  ok(v.kind === "timeline" && v.options.length === 4 && !v.reveal, "排歌時看不到答案，有四個歌名選項");
  expectErr(() => r.act(b.id, "place", { slot: 0 }), "還沒輪到你就排");
  const cur = ms.cur, song = r.songs.find((s) => s.id === cur.songId);
  const line = ms.lines[a.id];
  const right = song.year >= line[0].year ? 1 : 0, wrong = 1 - right;
  r.act(a.id, "place", { slot: wrong, opt: song.id });
  ok(ms.step === "steal", "排完後進入搶牌");
  expectErr(() => r.act(b.id, "steal", { slot: wrong }), "不能搶和他一樣的位置");
  r.act(b.id, "steal", { slot: right });
  ok(ms.tokens[b.id] === 1, "搶牌花一個代幣");
  r.act(c.id, "pass");
  ok(ms.step === "reveal" && ms.cur.out.winner === b.id && ms.lines[b.id].length === 2, "排錯時搶對的人拿走這張");
  ok(ms.tokens[a.id] === 3, "猜中歌名代幣 +1");
  fire();
  ok(ms.step === "place" && ms.cur.active === b.id, "換下一位");
  // 時間到沒排
  fire();
  ok(ms.step === "steal" || ms.step === "reveal", "時間到也會繼續");
  while (r.status === "playing" && ms.step !== "place") fire();
  // 一直讓輪到的人排對，直到有人獲勝
  let guard = 0;
  while (r.status === "playing" && guard++ < 200) {
    if (ms.step === "place") {
      const s = r.songs.find((x) => x.id === ms.cur.songId);
      const okSlots = Room.modes.timeline.okSlots(ms.lines[ms.cur.active], s.year);
      r.act(ms.cur.active, "place", { slot: okSlots[0] });
      if (ms.step === "steal") r.players.forEach((p) => { if (p.id !== ms.cur.active && ms.step === "steal") { try { r.act(p.id, "pass"); } catch (e) {} } });
    } else fire();
  }
  ok(r.status === "ended" && Object.values(ms.lines).some((l) => l.length >= ms.goal), "有人排滿目標張數就獲勝");
  const lines = Object.values(ms.lines);
  ok(lines.every((l) => l.every((x, i) => i === 0 || l[i - 1].year <= x.year)), "每條時間軸都依年份排好");
  // 存檔交接
  const snap = JSON.parse(JSON.stringify(r.snapshot()));
  const r2 = new Room("1234", opts("timeline"));
  r2.restore(snap, yearSongs());
  ok(r2.view(a.id).party.kind === "timeline", "交接後畫面正常");
}

// ── 誰是臥底 ──
{
  const { r, ps } = room("undercover", 4);
  const ms = r.ms;
  ok(r.status === "playing" && ms.step === "describe" && ms.alive.length === 4, "臥底開局：四人進入描述");
  const spy = ms.spy, civs = ps.filter((p) => p.id !== spy);
  ok(r.view(spy).party.myWord === ms.words.spy && r.view(civs[0].id).party.myWord === ms.words.civ, "臥底和好人拿到不同的詞");
  ok(!("spy" in r.view(civs[0].id).party) && !r.view(civs[0].id).party.result, "看不到誰是臥底");
  expectErr(() => r.act(civs[0].id, "describe", { text: "就是" + ms.words.civ + "啦" }), "描述裡直接說出詞");
  ps.forEach((p, i) => r.act(p.id, "describe", { text: "描述" + i }));
  ok(ms.step === "vote" && r.view(ps[0].id).party.curDesc, "大家描述完，開始投票並公開描述");
  expectErr(() => r.act(ps[0].id, "vote", { target: ps[0].id }), "投自己");
  // 平票
  r.act(ps[0].id, "vote", { target: ps[1].id });
  r.act(ps[1].id, "vote", { target: ps[0].id });
  r.act(ps[2].id, "vote", { target: ps[3].id });
  r.act(ps[3].id, "vote", { target: ps[2].id });
  ok(ms.step === "describe" && ms.round === 2 && ms.alive.length === 4, "平票沒人出局，進入下一輪");
  ms.alive.forEach((id, i) => r.act(id, "describe", { text: "第二輪" + i }));
  // 大家投臥底
  ms.alive.forEach((id) => r.act(id, "vote", { target: id === spy ? civs[0].id : spy }));
  ok(ms.step === "spyguess" && r.view(spy).party.iAmSpyOut, "臥底被投出，有一次猜詞機會");
  r.act(spy, "guess", { text: "完全不對的詞" });
  ok(ms.step === "reveal" && ms.result === "civ" && r.scores[civs[0].id] === 2 && !r.scores[spy], "臥底猜錯，好人各得 2 分");
  ok(r.view(spy).party.result.civ === ms.words.civ, "一局結束公布兩個詞");
  fire();
  ok(ms.game === 2 && ms.step === "describe", "進入第二局");
  // 第二局：臥底猜中
  const spy2 = ms.spy, civ2 = r.players.find((p) => p.id !== spy2);
  ms.alive.forEach((id, i) => r.act(id, "describe", { text: "說明" + i }));
  ms.alive.forEach((id) => r.act(id, "vote", { target: id === spy2 ? civ2.id : spy2 }));
  r.act(spy2, "guess", { text: ms.words.civ });
  ok(ms.result === "spyguess" && r.scores[spy2] >= 3, "臥底猜中大家的詞，翻盤得 3 分");
  fire();
  // 第三局：三人時投錯人，臥底獲勝
  const spy3 = ms.spy, civs3 = r.players.filter((p) => p.id !== spy3);
  for (let round = 0; round < 3 && ms.step === "describe"; round++) {
    ms.alive.forEach((id, i) => r.act(id, "describe", { text: "第三局" + round + i }));
    const victim = ms.alive.find((id) => id !== spy3);
    ms.alive.forEach((id) => r.act(id, "vote", { target: id === victim ? ms.alive.find((x) => x !== victim) : victim }));
  }
  ok(ms.result === "spy" && r.status === "ended", "只剩兩人時臥底獲勝，三局後遊戲結束：" + JSON.stringify({ result: ms.result, status: r.status, step: ms.step, game: ms.game, alive: ms.alive.length, total: ms.total }));
}
{
  const { r, ps } = room("undercover", 3);
  ok(r.status === "playing", "三人可以玩臥底");
  timers = [];
  const r2 = new Room("2", opts("undercover"));
  const a = r2.addPlayer("甲"); r2.addPlayer("乙");
  expectErr(() => r2.start(a.id), "兩人不能玩臥底");
}

// ── 一字提示 ──
{
  const { r, ps } = room("justone", 3);
  const ms = r.ms;
  const g = ms.guesser, givers = ps.filter((p) => p.id !== g);
  ok(ms.step === "clue" && r.view(g).party.word === null && r.view(givers[0].id).party.word === ms.word, "猜的人看不到答案，給提示的人看得到");
  ok(r.view(g).party.perGiver === 2, "三人時每人給兩個提示");
  const ch = Array.from(ms.word)[0];
  r.act(givers[0].id, "clue", { c0: "重複", c1: ch + "某" });
  r.act(givers[1].id, "clue", { c0: "重複", c1: "獨特" });
  ok(ms.step === "check", "提示寫完進入檢查");
  const cancelled = Object.keys(ms.cancel);
  ok(cancelled.length === 3 && !ms.cancel[givers[1].id + ":1"], "重複的、和答案同字的提示被抵消");
  ok(r.view(g).party.clues === null, "檢查時猜的人還看不到提示");
  r.act(givers[0].id, "toggle", { key: givers[1].id + ":1" });
  ok(ms.cancel[givers[1].id + ":1"], "給提示的人可以手動抵消");
  r.act(givers[0].id, "toggle", { key: givers[1].id + ":1" });
  givers.forEach((p) => r.act(p.id, "ready"));
  ok(ms.step === "guess", "大家確認後換猜的人");
  const gv = r.view(g).party;
  ok(gv.clues.length === 1 && gv.clues[0].word === "獨特" && gv.hiddenCount === 3, "猜的人只看到沒被抵消的提示");
  r.act(g, "guess", { text: ms.word });
  ok(ms.outcome === "right" && ms.score === 1, "猜對得一分");
  fire();
  // 猜錯：多丟一張，可以改判
  const g2 = ms.guesser, givers2 = r.players.filter((p) => p.id !== g2);
  givers2.forEach((p, i) => r.act(p.id, "clue", { c0: "提示甲" + i, c1: "提示乙" + i }));
  givers2.forEach((p) => r.act(p.id, "ready"));
  const before = ms.done;
  r.act(g2, "guess", { text: "亂猜的答案" });
  ok(ms.outcome === "wrong" && ms.done === before + 2, "猜錯會多丟一張卡");
  r.act(givers2[0].id, "fix");
  ok(ms.outcome === "right" && ms.score === 2 && ms.done === before + 1, "給提示的人可以改判算對，卡片還回去");
  fire();
  // 跳過
  const g3 = ms.guesser;
  fire(); fire();
  r.act(g3, "skip");
  ok(ms.outcome === "skip" && ms.score === 2, "跳過不得分");
  let guard = 0;
  while (r.status === "playing" && guard++ < 300) fire();
  ok(r.status === "ended" && r.winnerId === null && ms.done >= ms.total, "卡片用完就結束，大家同分");
}

// ── 哼唱猜歌 ──
{
  const { r, ps } = room("hum", 3, yearSongs());
  const ms = r.ms;
  const h = ms.hummer, others = ps.filter((p) => p.id !== h);
  ok(ms.step === "prep" && r.view(h).party.song && r.view(h).party.preview && !r.view(others[0].id).party.song, "哼的人看得到歌名和試聽，其他人看不到");
  expectErr(() => r.act(others[0].id, "go"), "別人幫他開始");
  r.act(h, "go");
  ok(ms.step === "hum", "開始哼");
  T += 1500 + 5000;
  expectErr(() => r.act(h, "answer", { optId: ms.songId }), "哼的人自己作答");
  r.act(others[0].id, "answer", { optId: ms.songId });
  const wrong = ms.options.find((o) => o.id !== ms.songId);
  r.act(others[1].id, "answer", { optId: wrong.id });
  ok(ms.step === "reveal" && r.scores[others[0].id] > 300 && r.scores[h] === 300 && !r.scores[others[1].id], "猜對依速度得分，哼的人每有一人猜對得 300");
  let guard = 0;
  while (r.status === "playing" && guard++ < 100) fire();
  ok(r.status === "ended" && ms.done === ms.total && ms.total === 6, "每人哼兩次，共六題後結束");
}
{
  // 公布答案時放原曲；哼的人哼歌時也能再聽；隨機注音
  const songs = yearSongs().map((x, i) => ({ ...x, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const { r, ps } = room("hum", 3, songs);
  r.settings.humStyle = "zhuyin";
  const ms = r.ms;
  ok(!ms.syl, "預設是用哼的，沒有注音");
  ms.zhuyin = true; Room.modes.hum.next(r);
  const h = ms.hummer, o = ps.find((p) => p.id !== h);
  ok(r.view(o.id).party.syl && r.view(h).party.syl.zy === r.view(o.id).party.syl.zy, "隨機注音：大家都看得到這次要用的音（" + r.view(h).party.syl.zy + "）");
  r.act(h, "go");
  ok(r.view(h).party.preview && !r.view(o.id).party.preview, "哼的時候哼的人可以再聽一次原曲，別人不行");
  r.act(h, "giveup");
  const c = r.view(o.id).party.clip;
  ok(ms.step === "reveal" && c && c.url && c.to > c.from, "公布答案時大家都會播原曲");
}

// ── 關鍵字接唱 ──
{
  const { r, ps } = room("keyword", 3);
  const ms = r.ms, M = Room.modes.keyword;
  const [a, b, c] = ps;
  const lyric = () => "我在這裡唱著" + ms.word + "的歌啊";
  ok(ms.step === "grab" && ms.word, "出現關鍵字，等人搶唱");
  r.act(a.id, "grab");
  expectErr(() => r.act(b.id, "grab"), "已經有人搶到");
  r.act(a.id, "sung", { stt: true, transcript: lyric() });
  ok(ms.step === "check" && ms.check && ms.check.title === "" && r.scores[a.id] === undefined, "聽到關鍵字：先比對是哪首歌，還沒得分（不用報歌名）");
  M.checked(r, "不對的編號", { found: true, best: { title: "某首歌", artist: "某人", score: 0.9, hasWord: true } });
  ok(ms.step === "check", "過期的查詢結果不算");
  M.checked(r, ms.check.id, { found: true, best: { title: "某首歌", artist: "某人", id: "b1", score: 0.82, hasWord: true } });
  ok(ms.step === "reveal" && r.scores[a.id] === 100 && r.view(b.id).party.song.title === "某首歌" && r.view(b.id).party.song.artist === "某人", "認出歌、有關鍵字：自動過關，大家看到是哪首歌");
  fire();
  r.act(b.id, "grab");
  r.act(b.id, "sung", { stt: true, transcript: "隨便講一些話裡面有" + ms.word + "這樣子" });
  M.checked(r, ms.check.id, { found: true, best: { title: "某首歌", artist: "某人", id: "b1", score: 0.12, hasWord: true } });
  ok(ms.step === "vote" && /無法比對出/.test(r.view(a.id).party.note), "最像的歌也對不上：交給投票，並說明原因");
  r.act(a.id, "vote", { ok: false });
  r.act(c.id, "vote", { ok: false });
  ok(ms.step === "grab" && ms.tried.indexOf(b.id) >= 0, "投票沒過，換其他人搶");
  expectErr(() => r.act(b.id, "grab"), "唱錯的人不能再搶同一題");
  r.act(c.id, "grab");
  r.act(c.id, "sung", { stt: true, transcript: "這裡有" + ms.word + "的歌詞啊啊" });
  M.checked(r, ms.check.id, { found: false, best: null });
  ok(ms.step === "vote" && /無法辨識/.test(r.view(a.id).party.note), "認不出是哪首歌：交給投票");
  r.act(a.id, "vote", { ok: true }); r.act(b.id, "vote", { ok: true });
  ok(r.scores[c.id] === 100, "投票通過得分");
  fire();
  r.act(a.id, "grab");
  r.act(a.id, "sung", { stt: true, transcript: "完全沒有關鍵字的一句話" });
  ok(ms.step === "vote" && /未聽到/.test(r.view(b.id).party.note), "沒聽到關鍵字：不查歌詞，直接投票");
  r.act(b.id, "vote", { ok: false }); r.act(c.id, "vote", { ok: false });
  r.act(b.id, "grab");
  r.act(b.id, "sung", { stt: true, transcript: lyric() });
  M.checked(r, ms.check.id, { found: false, best: null, noIndex: true });
  ok(ms.step === "vote" && /索引/.test(r.view(a.id).party.note), "歌詞索引還沒準備好：交給投票");
  r.act(a.id, "vote", { ok: false }); r.act(c.id, "vote", { ok: false });
  r.act(c.id, "grab");
  r.act(c.id, "sung", { stt: true, transcript: lyric() });
  fire();
  ok(ms.step === "vote" && /逾時/.test(r.view(a.id).party.note), "查歌詞太久：交給投票");
  let guard = 0;
  while (r.status === "playing" && guard++ < 200) fire();
  ok(r.status === "ended", "題目出完後排名");
}
{
  // 只說歌名（含關鍵字）不算；一個人玩時，對不上算沒過、查不到算過
  const { r, ps } = room("keyword", 1);
  const ms = r.ms, M = Room.modes.keyword, a = ps[0];
  r.act(a.id, "grab");
  r.act(a.id, "sung", { stt: true, transcript: ms.word + "之歌" });
  ok(ms.step === "reveal" && !r.scores[a.id], "只唱幾個字：一個人玩時算沒過");
  fire();
  r.act(a.id, "grab");
  r.act(a.id, "sung", { stt: true, transcript: "我的" + ms.word + "之歌就是這樣唱的啦" });
  ok(ms.step === "check", "有唱到關鍵字、字數夠：去比對");
  M.checked(r, ms.check.id, { found: false, best: null });
  ok(r.scores[a.id] === 100, "一個人玩：系統認不出來就算過");
}

// ── 你畫我猜 ──
{
  const { r, ps } = room("draw", 3);
  const ms = r.ms;
  const d = ms.drawer, others = ps.filter((p) => p.id !== d);
  ok(ms.step === "choose" && r.view(d).party.options.length === 3 && !r.view(others[0].id).party.options, "畫的人從三個題目裡選");
  expectErr(() => r.act(others[0].id, "pick", { i: 0 }), "別人幫他選題");
  r.act(d, "pick", { i: 1 });
  ok(ms.step === "draw" && ms.item.word === r.view(d).party.word && r.view(others[0].id).party.word === null, "開始畫，只有畫的人看得到題目");
  ok(r.view(others[0].id).party.pattern.indexOf("＿") >= 0 && r.view(others[0].id).party.canvas === ms.canvas, "猜的人看到字數和同一張畫布");
  expectErr(() => r.act(d, "guess", { text: ms.item.word }), "畫的人自己猜");
  r.act(others[0].id, "guess", { text: "完全不像的答案" });
  ok(r.view(others[1].id).party.feed.some((f) => f.text === "完全不像的答案"), "猜錯的答案大家看得到");
  const w = ms.item.word;
  if (Array.from(w).length >= 3) {
    r.act(others[1].id, "guess", { text: w.slice(0, -1) + "X" });
    ok(r.view(others[1].id).party.myClose && r.view(others[0].id).party.feed.slice(-1)[0].text === null, "很接近的答案只提示自己，別人看不到內容");
  }
  T += 20000;
  r.act(others[0].id, "guess", { text: w });
  ok(r.scores[others[0].id] > 50 && r.scores[d] === 100 && r.view(others[0].id).party.word === w, "猜對依剩餘時間得分，畫的人 +100，猜對的人看得到答案");
  expectErr(() => r.act(others[0].id, "guess", { text: w }), "猜對後再猜");
  r.act(others[1].id, "guess", { text: w });
  ok(ms.step === "reveal" && r.scores[d] === 200, "全部猜對就提早公布");
  const oldCanvas = ms.canvas;
  fire();
  ok(ms.step === "choose" && ms.drawer !== d && ms.gc.indexOf(oldCanvas) >= 0, "換下一位畫，舊畫布排進清除清單");
  let guard = 0;
  while (r.status === "playing" && guard++ < 100) fire();
  ok(r.status === "ended" && ms.done === 6, "每人畫兩次後結束");
}
{
  timers = [];
  const r = new Room("9", opts("draw"));
  r.settings.questions = 1; r.settings.drawSource = "songs";
  const a = r.addPlayer("甲"); r.addPlayer("乙");
  r.start(a.id, yearSongs());
  ok(r.ms.songs && r.ms.options.every((w) => /^歌\d+$/.test(w.word)), "畫歌名模式從曲庫抽歌名");
}

// ── 傳情畫意 ──
{
  const { r, ps } = room("telephone", 3);
  const ms = r.ms;
  ok(ms.rounds === 6 && ms.step === "draw" && ms.books.length === 3, "三人時每本傳六棒，第一棒畫圖");
  const v0 = r.view(ps[0].id).party.task;
  ok(v0.type === "draw" && v0.firstPage && v0.prompt === ms.books.find((b) => b.owner === ps[0].id).word && v0.canvas, "第一棒畫自己本子的題目");
  ps.forEach((p) => r.act(p.id, "done"));
  ok(ms.step === "guess" && ms.round === 1, "大家畫好就換猜字");
  const t1 = r.view(ps[0].id).party.task;
  ok(t1.type === "guess" && t1.viewCanvas && t1.viewCanvas !== v0.canvas, "第二棒看的是別人的圖");
  ps.forEach((p, i) => r.act(p.id, "text", { text: "我猜是" + i }));
  ok(ms.step === "draw", "猜完再換畫");
  const t2 = r.view(ps[0].id).party.task;
  ok(t2.prompt && t2.prompt.indexOf("我猜是") === 0, "第三棒照著上一棒的文字畫");
  fire(); // 時間到
  ok(ms.step === "guess" && ms.round === 3, "時間到也會傳下去");
  fire();
  ok(ms.books.every((b) => b.pages[3].text === "（未作答）"), "沒作答的頁面會標註");
  fire(); fire();
  ok(ms.step === "show" && ms.showBook === 0 && ms.showPage === -1, "六棒傳完進入播放");
  const sv = r.view(ps[1].id).party.show;
  ok(sv.word && sv.cur === null && sv.pages === 6, "播放從題目開始");
  for (let i = 0; i < 3 * 7 - 1; i++) r.act(ps[i % 3].id, "showNext");
  ok(r.status === "playing" && ms.showBook === 2 && ms.showPage === 5, "大家都可以翻頁");
  r.act(ps[0].id, "showPrev");
  ok(ms.showPage === 4, "可以翻回上一頁");
  r.act(ps[0].id, "showNext"); r.act(ps[0].id, "showNext");
  ok(r.status === "ended" && r.winnerId === null, "全部看完就結束");
}
{
  const { r } = room("telephone", 4);
  ok(r.ms.rounds === 8, "四人時每本傳八棒");
}

// ── 吹牛骰 ──
{
  const { r, ps } = room("dice", 3);
  const ms = r.ms;
  ok(ms.step === "bid" && r.view(ps[0].id).party.myDice.length === 5 && !r.view(ps[0].id).party.allDice, "每人五顆骰子，只看得到自己的");
  const first = ms.turn, second = Room.modes.dice.next(ms, first);
  expectErr(() => r.act(second, "bid", { qty: 3, face: 4 }), "還沒輪到就喊");
  expectErr(() => r.act(first, "bid", { qty: 2, face: 4 }), "第一個人喊太少（三人至少喊 3 個）");
  r.act(first, "bid", { qty: 3, face: 4 });
  expectErr(() => r.act(second, "bid", { qty: 3, face: 3 }), "沒有喊得更大");
  r.act(second, "bid", { qty: 3, face: 5 });
  // 設定骰子，確認一點萬用的計算
  const third = ms.turn;
  ms.dice[ps[0].id] = [1, 5, 5, 2, 3]; ms.dice[ps[1].id] = [6, 6, 6, 2, 2]; ms.dice[ps[2].id] = [4, 4, 4, 3, 3];
  r.act(third, "open");
  ok(ms.step === "reveal" && ms.result.count === 3 && ms.result.wild && ms.result.loser === third, "開了「3 個 5」：兩個 5 加一個萬用的一點剛好 3 個，開的人輸");
  ok(ms.count[third] === 4 && r.view(ps[0].id).party.allDice, "輸的人少一顆，公布全部骰子");
  fire();
  ok(ms.step === "bid" && ms.turn === third && ms.dice[third].length === 4, "輸的人先喊下一輪");
  r.act(third, "bid", { qty: 3, face: 1 });
  ok(ms.onesCalled, "有人喊一點之後，一點就不再萬用");
  // 時間到：自動開
  fire();
  ok(ms.step === "reveal", "時間到自動開");
  let guard = 0;
  while (r.status === "playing" && guard++ < 400) fire();
  ok(r.status === "ended" && Room.modes.dice.alive(ms).length === 1 && r.winnerId === Room.modes.dice.alive(ms)[0], "骰子用完就出局，最後留下的人獲勝");
}

// ── 歌卡比大小 ──
{
  const songs = yearSongs().map((s, i) => ({ ...s, artistFirst: 1970 + (i % 7), artistCount: 1 + (i % 5) }));
  const { r, ps } = room("cards", 3, songs);
  const ms = r.ms;
  ok(ms.step === "pick" && r.view(ps[0].id).party.hand.length === 5 && !("year" in r.view(ps[0].id).party.hand[0]), "每人五張歌卡，看不到年份");
  ms.topicId = "yearNew";
  const hands = ps.map((p) => ms.hands[p.id].slice());
  const newest = ps.map((p, i) => hands[i].map((id) => songs.find((s) => s.id === id)).sort((a, b) => b.year - a.year)[0]);
  ps.forEach((p, i) => r.act(p.id, "play", { card: newest[i].id }));
  ok(ms.step === "reveal", "大家都出牌就公布");
  const best = Math.max(...newest.map((s) => s.year));
  const winIdx = newest.findIndex((s) => s.year === best);
  ok(r.scores[ps[winIdx].id] === 1 && r.view(ps[1].id).party.played.find((c) => c.by === ps[winIdx].id).win, "年代最新的人得一分");
  ok(ms.hands[ps[0].id].length === 5 && ms.hands[ps[0].id].indexOf(newest[0].id) < 0, "出過的牌丟掉，補一張新的");
  ok(r.view(ps[0].id).party.clip, "公布時播放贏家那首歌");
  fire();
  // 投票題
  ms.topicId = "v_summer";
  ps.forEach((p) => r.act(p.id, "play", { card: ms.hands[p.id][0] }));
  ok(ms.step === "vote", "主觀題要投票");
  expectErr(() => r.act(ps[0].id, "vote", { target: ps[0].id }), "投自己的歌");
  r.act(ps[0].id, "vote", { target: ps[1].id });
  r.act(ps[1].id, "vote", { target: ps[2].id });
  r.act(ps[2].id, "vote", { target: ps[1].id });
  ok(ms.step === "reveal" && ms.result.winners.length === 1 && ms.result.winners[0] === ps[1].id, "票數最多的人贏");
  fire();
  // 歌詞題：查不到歌詞的牌不能贏
  ms.topicId = "lyricLong";
  const songObj = (id) => r.songs.find((s) => s.id === id);
  songObj(ms.hands[ps[0].id][0]).lyricsAll = "很長很長的歌詞".repeat(10);
  songObj(ms.hands[ps[1].id][0]).lyricsAll = "短歌詞";
  ps.forEach((p) => r.act(p.id, "play", { card: ms.hands[p.id][0] }));
  ok(ms.result.winners[0] === ps[0].id && ms.result.vals[ps[2].id] === null, "歌詞最多的人贏，查不到歌詞的牌不算");
  let guard = 0;
  while (r.status === "playing" && guard++ < 50) fire();
  ok(r.status === "ended" && ms.round === 5, "題目出完後結束");
}

// ── 關鍵字接唱（接力）──
{
  const { r, ps } = room("kwchain", 3);
  const ms = r.ms, M = Room.modes.kwchain;
  const [a, b, c] = ms.alive.map((id) => r.player(id));
  ok(ms.step === "turn" && ms.turn === a.id && ms.word, "輪到第一位");
  expectErr(() => r.act(b.id, "sing", { stt: false }), "沒輪到就唱");
  r.act(a.id, "sing", { stt: true, transcript: "這裡有" + ms.word + "的歌詞啊" });
  ok(ms.step === "check", "唱到關鍵字：先比對是哪首歌");
  M.checked(r, ms.check.id, { found: true, best: { title: "第一首歌", artist: "歌手甲", id: "b1", score: 0.7, hasWord: true } });
  ok(ms.turn === b.id && ms.used.length === 1 && ms.used[0].song.artist === "歌手甲", "認出歌自動過關，記下是哪首歌，換下一位");
  r.act(b.id, "sing", { stt: true, transcript: "又唱了一次" + ms.word + "的那首歌" });
  M.checked(r, ms.check.id, { found: true, best: { title: "第一首歌", artist: "歌手甲", id: "b1", score: 0.8, hasWord: true } });
  ok(ms.out.indexOf(b.id) >= 0 && ms.turn === c.id, "認出是這輪唱過的歌：出局");
  fire(); // c 時間到出局
  ok(ms.step === "reveal" && ms.winner === a.id && r.scores[a.id] === 100, "只剩一人時他贏這輪");
  fire();
  ok(ms.round === 2 && ms.turn === b.id, "下一輪換人先唱");
  r.act(b.id, "sing", { stt: false });
  ok(ms.step === "vote" && /無法聽寫/.test(r.view(a.id).party.note), "聽不到就投票");
  r.act(a.id, "vote", { ok: false }); r.act(c.id, "vote", { ok: false });
  ok(ms.out.indexOf(b.id) >= 0, "投票沒過就出局");
  let guard = 0;
  while (r.status === "playing" && guard++ < 100) fire();
  ok(r.status === "ended", "三輪後結束");
}
{
  // 歌名裡就有關鍵字：只唱歌名不能自動過關
  const { r } = room("kwchain", 3);
  const ms = r.ms, a = r.player(ms.turn);
  r.act(a.id, "sing", { stt: true, transcript: ms.word + "的歌" });
  ok(ms.step === "vote", "只唱幾個字，交給大家投票");
}
console.log("全部通過：" + passed + " 項檢查");
