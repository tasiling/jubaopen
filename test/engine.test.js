// 用法：bun test/engine.test.js
const { Room, demoSongs, melodyRef } = require("../src/engine.js");

let timers = [];
const opts = (demo = true) => ({
  demo,
  schedule: (ms, fn) => { const h = { ms, fn, done: false }; timers.push(h); return h; },
  cancel: (h) => { h.done = true; },
});
function fire() { const live = timers.filter((t) => !t.done); timers = []; for (const t of live) { t.done = true; t.fn(); } }
let passed = 0;
function ok(cond, msg) { if (!cond) throw new Error("失敗：" + msg); passed++; }
function expectErr(fn, msg) { let e = null; try { fn(); } catch (x) { e = x; } ok(e && e.name !== "TypeError", msg + "（應該要報錯）" + (e ? "：" + e.message : "")); }

function give(room, p, type, n = 1) { for (let i = 0; i < n; i++) p.hand.push({ id: "t" + Math.random(), type }); }
function cardOf(p, type) { return p.hand.find((c) => c.type === type); }
function setup(n = 3) {
  timers = [];
  const r = new Room("1234", opts());
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(r.addPlayer("玩家" + i));
  r.start(ps[0].id, []);
  // 固定座位與手牌，方便測試
  r.players.forEach((p) => (p.hand = []));
  return r;
}

// 開局
{
  const r = setup(3);
  ok(r.status === "playing", "開局後狀態為 playing");
  ok(r.deck.length + r.players.length * 4 + 2 === 64, "牌堆總數 64 張");
  ok(r.round === 1 && r.phase === "warm", "第一輪暖身期");
}

// 音樂卡 → 閃
{
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "music"); give(r, b, "dodge");
  r.play(a.id, cardOf(a, "music").id, b.id);
  ok(r.pending.kind === "music", "音樂卡產生互動");
  expectErr(() => r.play(a.id, "x", b.id), "互動中不能再出牌");
  r.act(b.id, "dodge");
  ok(!r.pending && b.hp === 3, "出閃後不扣血");
}

// 音樂卡 → 唱歌 → 投票唱錯 → 扣血
{
  const r = setup(3);
  const [a, b, c] = r.players;
  give(r, a, "music");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  ok(r.pending.options.length === 5, "五選一有五首歌");
  const v = r.view(b.id);
  ok(v.pending.options[0].title && !("answer" in v.pending.options[0]), "選項不洩漏歌詞");
  r.act(b.id, "choose", { songId: r.pending.options[0].id });
  ok(r.pending.step === "sing", "進入演唱");
  ok(r.view(b.id).pending.sing.answer === null, "唱的人看不到答案");
  ok(!!r.view(c.id).pending.sing.answer, "其他人看得到答案");
  r.act(b.id, "done");
  ok(r.pending.step === "vote" && r.pending.voters.length === 2, "兩位投票者");
  expectErr(() => r.act(b.id, "vote", { ok: true }), "唱的人不能投票");
  r.act(a.id, "vote", { ok: false });
  r.act(c.id, "vote", { ok: false });
  ok(!r.pending && b.hp === 2, "投票唱錯扣一滴血");
}

// 投票平手算唱對、逾時自動結算
{
  const r = setup(3);
  const [a, b, c] = r.players;
  give(r, a, "music");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  r.act(b.id, "choose", { songId: r.pending.options[1].id });
  fire(); // 演唱逾時 → 投票
  ok(r.pending.step === "vote", "演唱逾時自動進入投票");
  r.act(a.id, "vote", { ok: false });
  r.act(c.id, "vote", { ok: true });
  ok(!r.pending && b.hp === 3, "一比一平手算唱對");
}

// 桃
{
  const r = setup(2);
  const [a] = r.players;
  give(r, a, "peach");
  expectErr(() => r.play(a.id, cardOf(a, "peach").id), "滿血不能用桃");
  a.hp = 2;
  r.play(a.id, cardOf(a, "peach").id);
  ok(a.hp === 3, "桃回一滴血");
}

// 兩軍對決：輪流唱，唱錯的人扣血
{
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "duel");
  r.play(a.id, cardOf(a, "duel").id, b.id);
  ok(r.pending.turn === b.id, "被指定者先挑歌");
  expectErr(() => r.act(a.id, "pick", { songId: r.pending.options[0].id }), "還沒輪到出牌者");
  r.act(b.id, "pick", { songId: r.pending.options[0].id });
  r.act(b.id, "done");
  r.act(a.id, "vote", { ok: true });
  ok(r.pending.step === "pick" && r.pending.turn === a.id, "唱對後換對方");
  expectErr(() => r.act(a.id, "pick", { songId: r.pending.options[0].id }), "唱過的歌不能再選");
  r.act(a.id, "pick", { songId: r.pending.options[1].id });
  r.act(a.id, "giveup");
  ok(!r.pending && a.hp === 2 && b.hp === 3, "放棄的一方扣血");
}

// 搶歌：先搶到的人唱，唱對由對手扣血
{
  const r = setup(3);
  const [a, b, c] = r.players;
  give(r, a, "grab");
  r.play(a.id, cardOf(a, "grab").id, b.id);
  expectErr(() => r.act(c.id, "grab", { songId: r.pending.options[0].id }), "旁觀者不能搶");
  r.act(b.id, "grab", { songId: r.pending.options[2].id });
  expectErr(() => r.act(a.id, "grab", { songId: r.pending.options[2].id }), "已經被搶走");
  r.act(b.id, "done");
  r.act(a.id, "vote", { ok: true });
  r.act(c.id, "vote", { ok: true });
  ok(!r.pending && a.hp === 2 && b.hp === 3, "搶到並唱對，對手扣血");
}

// 搶歌逾時沒人搶
{
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "grab");
  r.play(a.id, cardOf(a, "grab").id, b.id);
  fire();
  ok(!r.pending && a.hp === 3 && b.hp === 3, "沒人搶就沒有效果");
}

// 歌手對決：輸入歌名、不能重複
{
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "singer");
  r.play(a.id, cardOf(a, "singer").id, b.id);
  const artist = r.pending.artist;
  const songs = demoSongs().filter((s) => s.artist === artist);
  expectErr(() => r.act(b.id, "name", { title: "不存在的歌" }), "曲庫外的歌不算");
  r.act(b.id, "name", { title: " " + songs[0].title + "！" });
  ok(r.pending.step === "sing" && r.view(a.id).pending.sing.prompt === null, "歌手對決不顯示提示歌詞");
  r.act(b.id, "done");
  r.act(a.id, "vote", { ok: true });
  ok(r.pending.turn === a.id && r.pending.step === "name", "換對方");
  expectErr(() => r.act(a.id, "name", { title: songs[0].title }), "唱過的歌不能重複");
  r.act(a.id, "name", { title: songs[1].title });
  r.act(a.id, "done");
  r.act(b.id, "vote", { ok: false });
  ok(!r.pending && a.hp === 2, "唱錯的一方扣血");
}

// 瀕死：有人出桃救、沒人救就淘汰、勝負
{
  const r = setup(3);
  const [a, b, c] = r.players;
  b.hp = 1;
  give(r, c, "peach");
  give(r, a, "music", 2);
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  r.act(b.id, "giveup");
  ok(r.pending && r.pending.kind === "dying" && r.pending.order[0] === c.id, "瀕死時只詢問有桃的人");
  r.act(c.id, "peach");
  ok(!r.pending && b.hp === 1 && b.alive, "出桃救回一滴血");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  r.act(b.id, "giveup");
  ok(!b.alive && r.phase === "heat", "沒人救就淘汰，並進入升溫期");
  ok(r.status === "playing", "還剩兩人，遊戲繼續");
  c.hp = 1;
  give(r, a, "duel");
  r.play(a.id, cardOf(a, "duel").id, c.id);
  r.act(c.id, "giveup");
  ok(r.status === "ended" && r.winnerId === a.id, "最後存活者獲勝");
}

// 瀕死逾時自動視為不救
{
  const r = setup(2);
  const [a, b] = r.players;
  b.hp = 1;
  give(r, a, "peach"); give(r, a, "music");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  r.act(b.id, "giveup");
  ok(r.pending.kind === "dying", "對手有桃時進入詢問");
  fire();
  ok(r.status === "ended" && r.winnerId === a.id, "逾時視為不救");
}

// 棄牌與輪數、時期
{
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "dodge", 5);
  r.endPlay(a.id);
  ok(r.stage === "discard", "手牌多於血量要棄牌");
  expectErr(() => r.discard(a.id, [a.hand[0].id]), "棄牌張數不對");
  r.discard(a.id, a.hand.slice(0, 2).map((c) => c.id));
  ok(r.current().id === b.id && b.hand.length === 2, "換下一位並抽兩張");
  // 跑到第七輪
  for (let k = 0; k < 11; k++) { const p = r.current(); p.hand = []; r.endPlay(p.id); }
  ok(r.round === 7 && r.phase === "final", "第七輪進入決戰期，目前第 " + r.round + " 輪 " + r.phase);
}

// 曲庫不足
{
  const r = new Room("9999", opts(false));
  const a = r.addPlayer("甲"); r.addPlayer("乙");
  expectErr(() => r.start(a.id, []), "曲庫不足五首不能開局");
}


// ───── 自動判定 ─────
function melodyFrames(notes, shift = 0, tempo = 1) { const out = []; for (const n of notes) { for (let k = 0; k < Math.round(6 * tempo); k++) out.push(n + shift + (k % 2 ? 0.2 : -0.2)); out.push(null); } return out; }
const MEL = [60, 62, 64, 65, 67, 65, 64, 62, 60, 67, 69, 67, 65, 64];
function singSetup(phase) {
  const r = setup(3);
  const [a, b, c] = r.players;
  r.phase = phase;
  give(r, a, "music");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  const song = r.pending.options[0];
  r.act(b.id, "choose", { songId: song.id });
  return { r, a, b, c, song };
}
{
  const { r, b, song } = singSetup("warm");
  r.act(b.id, "done", { analysis: { contour: [], transcript: song.answer, stt: true } });
  ok(!r.pending && b.hp === 3 && r.lastResult.verdict === "pass" && r.lastResult.by === "auto", "暖身期歌詞全對直接判定唱對");
}
{
  const { r, b } = singSetup("warm");
  r.act(b.id, "done", { analysis: { contour: [], transcript: "完全無關的內容", stt: true } });
  ok(!r.pending && b.hp === 2 && r.lastResult.verdict === "fail", "歌詞完全不同直接判定唱錯");
}
{
  const { r, b, song } = singSetup("warm");
  const half = Array.from(song.answer.replace(/[\s\p{P}]/gu, "")).slice(0, Math.ceil(Array.from(song.answer.replace(/[\s\p{P}]/gu, "")).length * 0.4)).join("");
  r.act(b.id, "done", { analysis: { contour: [], transcript: half, stt: true } });
  ok(r.pending && r.pending.step === "vote" && r.view(b.id).pending.scores.lyric != null, "分數接近門檻時交給投票並顯示分數");
}
{
  const { r, b } = singSetup("warm");
  r.act(b.id, "done", { analysis: { contour: [], transcript: null, stt: false } });
  ok(r.pending && r.pending.step === "vote", "沒有語音辨識也沒有參考旋律時改用投票");
}
{
  // 旋律：有參考旋律時，正確旋律在決戰期還需要歌詞也過關
  const { r, b, song } = singSetup("final");
  const s = r.songs.find((x) => x.id === song.id);
  s.melody = melodyRef(melodyFrames(MEL));
  r.pending.sing.song = s;
  r.act(b.id, "done", { analysis: { contour: melodyFrames(MEL, 5, 1.2), transcript: "完全無關的內容唱別的歌", stt: true } });
  ok(!r.pending && b.hp === 2, "決戰期旋律對但歌詞錯，判定唱錯");
}
{
  const { r, b, song } = singSetup("final");
  const s = r.songs.find((x) => x.id === song.id);
  s.melody = melodyRef(melodyFrames(MEL));
  r.pending.sing.song = s;
  r.act(b.id, "done", { analysis: { contour: melodyFrames(MEL, -3, 0.9), transcript: song.answer, stt: true } });
  ok(!r.pending && b.hp === 3 && r.lastResult.melody > 0.8, "決戰期旋律和歌詞都對，判定唱對（旋律 " + r.lastResult.melody + "）");
}
{
  const { r, b, song } = singSetup("warm");
  const learned = [];
  r.onLearn = (id, ref) => learned.push(id);
  r.act(b.id, "done", { analysis: { contour: melodyFrames(MEL), transcript: song.answer, stt: true } });
  ok(learned[0] === song.id && r.songs.find((x) => x.id === song.id).melody, "第一次唱對時自動建立參考旋律");
}
{
  // 歌手對決：自動比對不會直接判錯
  const r = setup(2);
  const [a, b] = r.players;
  give(r, a, "singer");
  r.play(a.id, cardOf(a, "singer").id, b.id);
  const songs = demoSongs().filter((x) => x.artist === r.pending.artist);
  r.act(b.id, "name", { title: songs[0].title });
  r.act(b.id, "done", { analysis: { contour: [], transcript: "唱了別的東西", stt: true } });
  ok(r.pending && r.pending.step === "vote", "歌手對決分數低時交給投票，不直接判錯");
}

// ───── 接歌模式 ─────
function relaySetup(n = 3) {
  timers = [];
  const songs = demoSongs().map((s, i) => (i < 8 ? { ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 } : s));
  const r = new Room("5555", { ...opts(false), mode: "relay" });
  const ps = [];
  for (let i = 0; i < n; i++) ps.push(r.addPlayer("玩家" + i));
  r.settings.questions = 3;
  r.start(ps[0].id, songs);
  return { r, ps };
}
{
  const { r, ps } = relaySetup(3);
  const [a, b, c] = r.players;
  ok(r.mode === "relay" && r.pending.kind === "relay" && r.pending.step === "listen", "接歌開局進入聽歌階段");
  ok(r.pending.clip && r.pending.clip.to === 15 && r.pending.clip.from === 8, "有試聽的歌優先出題，片段停在停點");
  expectErr(() => r.act(a.id, "grab"), "片段播完前不能搶");
  fire();
  ok(r.pending.step === "grab", "片段播完開放搶唱");
  r.act(b.id, "grab");
  expectErr(() => r.act(c.id, "grab"), "已經有人搶到");
  ok(r.pending.step === "sing" && r.pending.sing.singerId === b.id && !r.pending.sing.clip, "搶到的人開始唱，不再重播片段");
  ok(r.view(c.id).pending.sing.title === "" && !r.view(c.id).pending.sing.answer, "接歌唱的時候，其他人看不到歌名和答案");
  r.act(b.id, "done", { analysis: { contour: [], transcript: "完全不相干的內容亂唱一通", stt: true } });
  ok(r.scores[b.id] === -200 && r.pending.step === "grab" && r.pending.tried.includes(b.id), "唱錯扣 200 分並重新開放搶唱");
  expectErr(() => r.act(b.id, "grab"), "唱錯的人這題不能再搶");
  r.act(c.id, "grab");
  r.act(c.id, "done", { analysis: { contour: [], transcript: r.pending.song.answer, stt: true } });
  ok(r.pending.step === "reveal" && r.scores[c.id] >= 500 && r.view(a.id).pending.relay.reveal.title, "唱對得分並公布答案");
  fire();
  ok(r.qIdx === 2 && r.pending.step === "listen", "換下一題");
  fire(); fire();
  ok(r.pending.step === "reveal", "沒有人搶唱就公布答案");
  // 房主交接：存檔再還原
  const snap = JSON.parse(JSON.stringify(r.snapshot()));
  const r2 = new Room("5555", opts(false));
  r2.restore(snap, r.songs);
  ok(r2.mode === "relay" && r2.qIdx === 2 && r2.timerKind === "reveal" && r2.scores[c.id] === r.scores[c.id], "還原後狀態與計時器都接得上");
  fire();
  ok(r2.qIdx === 3 && r2.pending.step === "listen", "還原後的計時器照常運作");
  fire(); r2.act(a.id, "grab");
  const before = r2.scores[a.id];
  r2.act(a.id, "done", { analysis: { contour: [], transcript: r2.pending.song.answer, stt: true } });
  ok(r2.scores[a.id] - before >= 1000, "最後一題分數加倍");
  fire();
  ok(r2.status === "ended" && r2.winnerId, "題目出完後結束並排名");
}
// 接歌：投票時大家看過答案，唱錯就直接公布，不再重新搶
{
  const { r } = relaySetup(3);
  const [a, b, c] = r.players;
  fire(); r.act(a.id, "grab");
  r.act(a.id, "done", { analysis: { contour: [], transcript: "", stt: false } });
  ok(r.pending.step === "vote" && r.view(b.id).pending.sing.answer, "無法自動比對時投票，投票時評審看得到答案");
  r.act(b.id, "vote", { ok: false }); r.act(c.id, "vote", { ok: false });
  ok(r.pending.step === "reveal" && r.scores[a.id] === -200, "投票判錯後直接公布答案");
}
// 接歌一個人也能玩
{
  timers = [];
  const r = new Room("5556", { ...opts(false), mode: "relay" });
  const a = r.addPlayer("獨唱");
  r.start(a.id, demoSongs());
  ok(r.status === "playing" && r.pending.kind === "relay", "接歌一個人也能開局");
}
// 音樂殺：有試聽的歌，唱之前先播片段
{
  const r = setup(2);
  const [a, b] = r.players;
  r.songs = r.songs.map((s) => ({ ...s, preview: "https://example.com/x.m4a", stopAt: 20 }));
  give(r, a, "music");
  r.play(a.id, cardOf(a, "music").id, b.id);
  r.act(b.id, "accept");
  r.act(b.id, "choose", { songId: r.pending.options[0].id });
  const clip = r.view(a.id).pending.sing.clip;
  ok(clip && clip.from === 13 && clip.to === 20 && clip.url, "音樂殺唱歌前會播原曲片段");
  // 音樂殺也能存檔還原
  const snap = JSON.parse(JSON.stringify(r.snapshot()));
  const r2 = new Room("1234", opts());
  r2.restore(snap, r.songs);
  ok(r2.pending.step === "sing" && r2.timerKind === "sing", "音樂殺存檔還原");
}

// 猜歌
{
  timers = [];
  let T = 1000000;
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7777", { ...opts(false), mode: "guess", now: () => T });
  const a = r.addPlayer("甲"), b = r.addPlayer("乙");
  r.settings.questions = 3;
  r.start(a.id, songs);
  const pd = r.pending;
  ok(r.status === "playing" && pd.kind === "guess" && pd.options.length === 4, "猜歌開局，暖身期四選一");
  ok(pd.options.some((o) => o.id === pd.song.id), "選項裡有正確答案");
  ok(r.view(a.id).timerStartsAt === pd.openAt && r.view(a.id).timerEndsAt - pd.openAt === 16000, "倒數從片段開始播算起");
  ok(new Set(pd.options.map((o) => o.title)).size === 4, "選項歌名不重複");
  ok(!JSON.stringify(r.view(b.id).pending).includes('"correctId"'), "作答時看不到答案");
  expectErr(() => r.act(a.id, "answer", { optId: pd.song.id }), "片段還沒開始播就作答");
  T += 2500 + 3000;
  r.act(a.id, "answer", { optId: pd.song.id });
  expectErr(() => r.act(a.id, "answer", { optId: pd.song.id }), "同一題選第二次");
  ok(r.view(b.id).pending.guess.answered.length === 1 && r.view(b.id).pending.guess.mine === null, "其他人只看到有人答了");
  const wrong = pd.options.find((o) => o.id !== pd.song.id);
  r.act(b.id, "answer", { optId: wrong.id });
  ok(r.pending.step === "reveal", "全部人答完就公布答案");
  ok(r.scores[a.id] > 500 && r.scores[a.id] < 1000 && r.scores[b.id] === 0, "答對依速度得分，答錯不扣分");
  ok(r.view(b.id).pending.guess.reveal.correctId === pd.song.id, "公布時看得到正確答案");
  fire(); // 下一題
  ok(r.qIdx === 2 && r.pending.kind === "guess", "進入第二題");
  fire(); // 時間到，沒人作答
  ok(r.pending.step === "reveal" && r.streak[a.id] === 0, "時間到沒作答，連對中斷");
  fire(); fire(); fire(); fire();
  ok(r.status === "ended" && r.winnerId === a.id, "題目出完後排名");
}
// 猜歌：前三首暖身期，10 題時第 4–7 題升溫期、第 8–10 題決戰期
{
  timers = [];
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7779", { ...opts(false), mode: "guess" });
  const a = r.addPlayer("甲");
  r.settings.questions = 10;
  r.start(a.id, songs);
  const seen = {};
  for (let i = 0; i < 60 && r.status === "playing"; i++) { seen[r.qIdx] = r.phase; fire(); }
  ok(seen[3] === "warm" && seen[4] === "heat" && seen[7] === "heat" && seen[8] === "final", "猜歌暖身期三首：" + JSON.stringify(seen));
}
// 猜歌直接選困難：第一題就是六選一、只聽 5 秒，整局不變
{
  timers = [];
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7780", { ...opts(false), mode: "guess" });
  const a = r.addPlayer("甲");
  r.settings.questions = 5;
  r.settings.guessLevel = "hard";
  r.start(a.id, songs);
  const phases = new Set();
  let first = null;
  for (let i = 0; i < 40 && r.status === "playing"; i++) {
    phases.add(r.phase);
    if (!first && r.pending && r.pending.options) first = r.pending;
    fire();
  }
  ok(phases.size === 1 && phases.has("final") && first && first.options.length === 6 && r.banner.text === "困難模式", "困難模式整局都是決戰期、六選一");
}
// 公布答案時播原曲：猜歌
{
  timers = [];
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7781", { ...opts(false), mode: "guess" });
  const a = r.addPlayer("甲");
  r.settings.questions = 3;
  r.start(a.id, songs);
  const pd = r.pending;
  fire(); // 作答時間到
  const c = r.view(a.id).answerClip;
  ok(r.pending.step === "reveal" && c && c.sid === pd.song.id && c.to - c.from >= 8, "猜歌：公布答案時播原曲");
}
// 公布答案時播原曲：接歌（沒人搶唱就公布）
{
  timers = [];
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7782", { ...opts(false), mode: "relay" });
  const a = r.addPlayer("甲");
  r.settings.questions = 3;
  r.start(a.id, songs);
  const song = r.pending.song;
  fire(); fire();
  const c = r.view(a.id).answerClip;
  ok(r.pending.step === "reveal" && c && c.sid === song.id && c.from === 15, "接歌：公布答案時從停下的地方接著播");
}
// 猜歌決戰期：六選一、多是同歌手
{
  timers = [];
  const songs = demoSongs().map((s, i) => ({ ...s, preview: "https://example.com/" + i + ".m4a", stopAt: 15 }));
  const r = new Room("7778", { ...opts(false), mode: "guess" });
  const a = r.addPlayer("甲");
  r.settings.questions = 10;
  r.start(a.id, songs);
  for (let i = 0; i < 14 && r.phase !== "final"; i++) fire();
  while (r.pending && r.pending.step !== "answer") fire();
  const pd = r.pending;
  const same = pd.options.filter((o) => o.artist === pd.song.artist).length;
  ok(r.phase === "final" && pd.options.length === 6 && same >= 5, "決戰期六選一，大多是同歌手（" + same + " 首）");
}
// 只有整首歌詞（內建歌單從歌詞庫查到的）：唱的字要依序出現在歌詞某一段
{
  const { lyricWithin } = require("../src/engine.js");
  const lyr = "天空好想下雨\n我好想住你隔壁\n傻站在你家樓下\n抬起頭數烏雲";
  ok(lyricWithin("我好想住你隔壁傻站在你家樓下", lyr) > 0.9, "唱出歌詞裡的句子，分數高");
  ok(lyricWithin("今天天氣很好我們去公園散步", lyr) < 0.4, "唱別首歌，分數低");
  ok(lyricWithin("好想", lyr) === null, "字太少不判定");
  timers = [];
  const songs = demoSongs().map((s) => ({ ...s, prompt: "", answer: "", lyricsAll: lyr, preview: "u", stopAt: 15 }));
  const r = new Room("8888", { ...opts(false), mode: "relay" });
  const a = r.addPlayer("甲"), b = r.addPlayer("乙");
  r.start(a.id, songs);
  fire(); r.act(a.id, "grab");
  ok(r.view(a.id).pending.sing.hasLyrics, "有整首歌詞時算有歌詞");
  r.act(a.id, "done", { analysis: { contour: [], transcript: "我好想住你隔壁傻站在你家樓下", stt: true } });
  ok(r.pending.step === "reveal" && r.scores[a.id] > 0, "接歌：唱出整首歌詞裡的句子，自動判定唱對");
}
// ── 歌詞比對：扣掉歌名、只算連續對上的字（用自己編的假歌詞）──
{
  const { lyricScore, verdict, melodySim, melodyRef } = require("../src/engine.js");
  const title = "星星點燈的夜晚";
  const lyr = "風吹過窗外的小巷\n我數著星星點燈的夜晚\n口袋裡藏著舊車票\n等一班不會來的公車\n星星點燈的夜晚\n你說要去很遠的地方";
  const r1 = lyricScore("星星點燈的夜晚", lyr, [title]);
  ok(r1.short && r1.titleOnly && r1.score === 0, "只唱歌名：太短，不算分");
  const r2 = lyricScore("星星點燈的夜晚啦啦好開心", lyr, [title]);
  ok(r2.short, "歌名加幾個亂唱的字：還是太短");
  const r3 = lyricScore("口袋裡藏著舊車票等一班不會來的公車", lyr, [title]);
  ok(!r3.short && r3.score >= 0.9, "唱出歌詞裡的句子：高分（" + r3.score + "）");
  const r4 = lyricScore("口袋裡藏著就車票等一般不會來的公車", lyr, [title]);
  ok(r4.score >= 0.5, "有幾個辨識錯字還是過（" + r4.score + "）");
  const r5 = lyricScore("我愛你你愛我我們一起去看海吧", lyr, [title]);
  ok(r5.score < 0.3, "亂唱常用字：低分（" + r5.score + "）");
  const r6 = lyricScore("星星點燈的夜晚我們一起去吃飯吧好不好", lyr, [title]);
  ok(r6.score < 0.3, "歌名加一堆別的話：低分（" + r6.score + "）");
  // 判定：歌詞明顯不對時，旋律再好也不能直接過
  ok(verdict("warm", { lyric: 0.1, melody: 0.9 }) === "vote", "歌詞明顯不對、旋律很好 → 投票");
  ok(verdict("warm", { lyric: 0, melody: 0.9, short: true }) === "vote", "只唱歌名、旋律很好 → 投票");
  ok(verdict("warm", { lyric: 0, melody: 0.2, short: true }) === "fail", "只唱歌名、旋律也不對 → 唱錯");
  ok(verdict("warm", { lyric: null, melody: 0.9 }) === "pass", "沒有語音辨識、旋律很好 → 唱對");
  ok(verdict("warm", { lyric: 0.6, melody: null }) === "pass", "歌詞過關 → 唱對");
  ok(verdict("final", { lyric: 0.6, melody: 0.2 }) === "fail", "決戰期旋律明顯不對 → 唱錯");
  // 舊的自動旋律（沒有版本）不再使用
  const ref = melodyRef(melodyFrames(MEL));
  ok(ref.v === 2 && melodySim(melodyFrames(MEL), ref) > 0.8, "新的參考旋律可以用");
  ok(melodySim(melodyFrames(MEL), { arr: ref.arr, voiced: ref.voiced }) === null, "舊的參考旋律（可能是亂唱學來的）不用");
}
{
  // 音樂殺：有整首歌詞時，唱歌名加亂唱不會直接過
  const lyr = "風吹過窗外的小巷\n我數著星星點燈的夜晚\n口袋裡藏著舊車票\n等一班不會來的公車";
  const { r, b, song } = singSetup("warm");
  const s = r.songs.find((x) => x.id === song.id);
  Object.assign(s, { title: "星星點燈的夜晚", prompt: "", answer: "", lyricsAll: lyr });
  r.pending.sing.song = s;
  r.act(b.id, "done", { analysis: { contour: [], transcript: "星星點燈的夜晚啊", stt: true } });
  ok(r.pending && r.pending.step === "vote" && r.pending.scores.note === "只聽到歌名", "只唱歌名：交給投票，並顯示「只聽到歌名」");
  fire();
  ok(!r.pending && b.hp === 2, "有人可以投票卻都沒投：算唱錯");
}
{
  const lyr = "風吹過窗外的小巷\n我數著星星點燈的夜晚\n口袋裡藏著舊車票\n等一班不會來的公車";
  const { r, b, song } = singSetup("warm");
  const s = r.songs.find((x) => x.id === song.id);
  Object.assign(s, { title: "星星點燈的夜晚", prompt: "", answer: "", lyricsAll: lyr, melody: null });
  r.pending.sing.song = s;
  const learned = [];
  r.onLearn = (id, ref) => learned.push(ref);
  r.act(b.id, "done", { analysis: { contour: melodyFrames(MEL), transcript: "口袋裡藏著舊車票等一班不會來的公車", stt: true } });
  ok(!r.pending && b.hp === 3 && r.lastResult.verdict === "pass", "唱出真的歌詞：判定唱對");
  ok(learned.length === 1 && learned[0].v === 2, "歌詞確定過關才存參考旋律（新版）");
}
// ── 關鍵字接唱的歌詞索引比對 ──
{
  const E2 = require("../src/engine.js");
  const set = (txt) => new Set(E2.kwBigrams(E2.lyricTokens(txt)));
  const songs = [
    { key: "a", set: set("你是我心中最美的玫瑰 每天為你澆水 看你綻放的樣子") },
    { key: "b", set: set("玫瑰花的葬禮 埋葬關於你的回憶 感覺雙手麻痺") },
    { key: "c", set: set("一朵玫瑰送給你 代表我愛你的心意") },
  ];
  ok(E2.kwBigrams(["我", "愛"]).length === 1 && E2.kwBigrams(["我", "愛"])[0] === E2.kwBigrams(["我", "愛"])[0], "雙字雜湊固定");
  let r = E2.kwRank("玫瑰花的葬禮埋葬關於你的回憶", songs);
  ok(r[0] && r[0].key === "b" && r[0].cov === 1, "唱得完整：認出正確的歌");
  r = E2.kwRank("玫瑰花得葬禮埋葬關於妳的回億", songs);
  ok(r[0] && r[0].key === "b" && r[0].cov >= 0.3, "辨識有幾個錯字：還是認得出來");
  r = E2.kwRank("我今天看到一朵玫瑰覺得很漂亮", songs);
  ok(!r.length || r[0].cov < 0.45, "隨便講一句含玫瑰的話：不會很像任何一首");
}
console.log("全部通過：" + passed + " 項檢查");
