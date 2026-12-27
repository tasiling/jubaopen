// 異變奇談：劇本產生器
// 把規則零件照「劇本原型」組成劇本骨架，替每種人數找出難度旋鈕的位置，再用電腦對打驗證，通過的才寫進劇本檔。
// 用法：
//   node tools/omen_gen.js tomb                 產生這個主題的全部劇本（每條故事線 10 個）
//   node tools/omen_gen.js tomb --only curse    只重做一條故事線（其他故事線沿用劇本檔裡現有的）
//   node tools/omen_gen.js tomb --ids tomb-36,tomb-44 --part c   只重做指定的劇本，存成暫存檔
//   node tools/omen_gen.js tomb --merge         把暫存檔合併，寫出劇本檔和總表
//   node tools/omen_gen.js tomb --reskin        只重新指定零件的名稱（規則和數字不動）
//   node tools/omen_gen.js tomb --table         只重寫總表（改了標題或前提文字之後）
//   node tools/omen_gen.js tomb --games 150     每次量測打幾局（預設 100，最後確認打 2 倍）
// 產出：
//   src/omen/<主題>.scn.js        劇本（遊戲讀這個檔）
//   dev/omen-<主題>-scenarios.md  劇本總表（每個劇本的故事線、類型、雙方目標、各人數的模擬結果）
// 劇情文字不在這裡產生：骨架通過後，照總表寫草稿，放進 src/omen/<主題>.text.js。
const fs = require("fs"), path = require("path");
const { OM, batch, play, SRC } = require("./omen_lib.js");

const args = require.main === module ? process.argv.slice(2) : [], theme = args[0] || process.env.OMEN_THEME || "tomb";
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const ONLY = opt("only", "").split(",").filter(Boolean), IDS = opt("ids", "").split(",").filter(Boolean), GAMES = Number(opt("games", 100));
const BAND = [0.3, 0.7]; // 電腦對打時探險隊勝率要落在這個範圍
const P = OM.packs[theme]; if (!P) { console.error("沒有這個主題：" + theme); process.exit(1); }
const XR = [0, 8]; // 難度旋鈕的範圍：數字越大對探險隊越難

// ── 劇本原型 ──
// c：{ th 故事線, s1/s2 這條故事線主要考的兩項屬性, where 零件優先放的板塊, harm 環境傷害種類, v 同一個原型第幾次使用（用來做出差異） }
// 數字寫成 { b, n, x }：基本值 + 每多一位隊員 + 旋鈕每一格
// 背叛者的加成：力量、速度、膽識，以及隊伍人多時每回合多攻擊 1 次
const strong = (m, s) => [{ gain: "m", n: m }, { gain: "s", n: s === undefined ? { b: 1, x: 0.25 } : s }, { gain: "w", n: 1 }, { xatk: 1, n: { b: -0.6, n: 0.4, max: 1 } }];
const far = (w) => Object.assign({ far: true }, w || {});
const V = (c, list) => list[c.v % list.length]; // 同一個原型每次使用換一種變化
const ARCH = {
  // 探險隊做儀式，背叛者一個人追殺
  rite: { kind: "traitor", picks: ["rev", "hi:m", "lo:w", "omen"], skins: { h1: "task" }, build: (c) => ({
    parts: [Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, where: far(c.where) }, V(c, [{ tn: 4, k: { b: 1, n: 1, x: 1 } }, { tn: 4, sites: 2, k: { b: 1, n: 0.4, x: 0.55 } }, { tn: 5, k: { b: 0, n: 0.75, x: 0.7, min: 2 }, miss: c.harm }, { tn: 3, sites: 3, k: { b: 1, n: 0.25, x: 0.4 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.9 }) } }) },
  // 探險隊做儀式，背叛者帶著怪物（第二種：分兩處進行，怪物比較慢但比較強）
  ritemon: { kind: "traitor", picks: ["hi:k", "rev"], skins: { h1: "task", t0: "mon" }, build: (c) => ({
    parts: [Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.5 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.3 } }])),
      Object.assign({ id: "t0", part: "monster", side: "T", count: { b: 0.5, n: 0.25, x: 0.2 } }, V(c, [{ m: { b: 4, x: 0.3, max: 7 }, s: 3 }, { m: { b: 5, x: 0.3, max: 8 }, s: 2 }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong(2, 1) } }) },
  // 先蒐集再繳交；背叛者拖時間。四種：直接拿、要檢定才拿得到、送到指定地點就好、分兩處繳交
  fetch: { kind: "traitor", picks: ["left", "omen", "lo:w", "hi:s"], skins: { h0: "tok", h1: "task", t1: "time" }, build: (c) => {
    const col = Object.assign({ id: "h0", part: "collect", side: "H", count: { b: 2, n: 1 }, need: { b: 1, n: 1 }, open: true }, V(c, [{}, { stat: c.s2, tn: 3 }, { deliver: far(c.where), stat: c.s2, tn: 4 }, {}]));
    const task = Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, tok: "h0", where: far(c.where) }, V(c, [{ k: { b: 1, n: 1 } }, { k: { b: 1, n: 1 } }, null, { sites: 2, k: { b: 0.5, n: 0.5 } }]));
    const two = c.v % 4 !== 2;
    return { parts: (two ? [col, task] : [col]).concat([{ id: "t1", part: "timer", side: "T", rounds: { b: 14, x: -1.4, min: 3 } }, { id: "t2", part: "hunt", side: "T", target: "H" }]),
      win: { H: { all: [two ? "h1" : "h0"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 0, x: 0.25 }, 1) } };
  } },
  // 背叛者有打得倒的怪物，探險隊要全部擊倒（第二種：只有一個，但很難倒）
  slay: { kind: "traitor", picks: ["rev", "hi:k"], skins: { t0: "mon" }, build: (c) => ({
    parts: [Object.assign({ id: "t0", part: "monster", side: "T" }, V(c, [{ count: { b: 0.4, n: 0.34 }, hp: { b: 1.75, x: 0.5 }, m: { b: 3.25, x: 0.5, max: 8 }, s: 2 }, { count: 1, hp: { b: 1, n: 1, x: 0.6 }, m: { b: 4, x: 0.4, max: 8 }, s: 3 }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["t0"] }, T: { any: ["t1"] } }, buff: { T: strong(1, 1) } }) },
  // 合作逃脫。三種：找齊開路的東西、先挖通出口、把東西送到出口才出得去
  flee: { kind: "coop", skins: { h0: "tok", h1: "esc", e1: "time", e2: "haz" }, skinsV: [null, { h0: "task" }, null], build: (c) => ({
    parts: [V(c, [{ id: "h0", part: "collect", side: "H", count: { b: 2, n: 1 }, need: { b: 1, n: 1 }, stat: c.s1, tn: 4, where: { far: true } },
        { id: "h0", part: "task", side: "H", stat: c.s1, tn: 4, k: { b: 2, n: 1.5, x: 0.3 }, where: { near: true } },
        { id: "h0", part: "collect", side: "H", count: { b: 2, n: 1 }, need: { b: 1, n: 1 }, deliver: { spawn: true }, where: { far: true } }]),
      { id: "h1", part: "escape", side: "H", need: "all", min: { b: 0, n: 0.5, min: 1 }, after: "h0" },
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1.1, min: 3 } },
      { id: "e2", part: "hazard", hits: "H", every: 2, stat: c.s2, tn: { b: 3, x: 0.35 }, kind: c.harm }],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 合作：分頭處理好幾處，怪物在後面追（第二種：處數多、每處一次，怪物慢但更強）
  purge: { kind: "coop", skins: { h1: "task", e0: "mon", e1: "time" }, build: (c) => ({
    parts: [Object.assign({ id: "h1", part: "task", side: "H", tn: 4, where: far(c.where) }, V(c, [{ sites: { b: 2, n: 0.5 }, k: { b: 2, x: 0.25 }, stat: c.s1 }, { sites: { b: 2, n: 0.75, x: 0.3 }, k: 1, stat: c.s2 }])),
      Object.assign({ id: "e0", part: "monster", side: "E", count: { b: 1, n: 0.2, x: 0.3 } }, V(c, [{ m: { b: 5, x: 0.2 }, s: 3 }, { m: { b: 6, x: 0.2, max: 8 }, s: 2 }])),
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1, min: 4 } }],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 隱藏身分：有人暗中破壞，其他人一邊做事一邊找人。三種：一處、兩處、失敗會受傷
  mole: { kind: "hidden", picks: ["rand"], skins: { t1: "hid", h1: "task" }, build: (c) => ({
    parts: [{ id: "t1", part: "hidden", side: "T", stat: c.s2, tn: 3, k: { b: 9, x: -0.8, min: 2 } },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, where: far(c.where) }, V(c, [{ tn: 4, k: { b: 3, n: 2, x: 0.25 } }, { tn: 4, sites: 2, k: { b: 2, n: 1, x: 0.15 } }, { tn: 5, k: { b: 2, n: 1.25, x: 0.2 }, miss: c.harm }]))],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }) },
  // 隱藏身分：大家要帶著東西離開（第二種：要合力把重物搬到出口）
  mole2: { kind: "hidden", picks: ["rand"], skins: { t1: "hid", h0: "tok", h1: "esc" }, skinsV: [null, { h0: "relic" }], build: (c) => ({
    parts: [{ id: "t1", part: "hidden", side: "T", stat: c.s2, tn: 3, k: { b: 9, x: -0.8, min: 2 } },
      V(c, [{ id: "h0", part: "collect", side: "H", count: { b: 3, n: 1 }, need: { b: 2, n: 1, x: 0.15 }, stat: c.s1, tn: 4, where: { far: true } },
        { id: "h0", part: "collect", side: "H", tok: "relic", count: { b: 1, n: 0.5 }, need: { b: 1, n: 0.5 }, burden: 2, deliver: { spawn: true }, where: { far: true } }]),
      { id: "h1", part: "escape", side: "H", need: "all", min: { b: 0, n: 0.5, min: 1 }, after: "h0" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }) },
  // 隱藏身分：要照順序解開機關（第二種：機關少一處，但順序更難解讀）
  moleseal: { kind: "hidden", picks: ["rand"], skins: { t1: "hid", h1: "seal" }, build: (c) => ({
    parts: [{ id: "t1", part: "hidden", side: "T", stat: c.s2, tn: 3, k: { b: 9, x: -0.8, min: 2 } },
      Object.assign({ id: "h1", part: "seal", side: "H", stat: c.s1, pen: 1, kind: c.harm, where: { far: true } }, V(c, [{ count: { b: 3, n: 0.5 }, tn: 4, dtn: 4 }, { count: { b: 2, n: 0.5 }, tn: 5, dtn: 5 }]))],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }) },
  // 被打敗的人會加入對方。四種：撐到時間到、時間到之後還要逃出去、要完成解除的儀式、對方另外帶著怪物
  plague: { kind: "traitor", picks: ["rev", "lo:w", "omen", "left"], skins: { t0: "inf", h1: "time" }, skinsV: [null, { h2: "esc" }, { h1: "task" }, { t3: "mon" }], build: (c) => {
    const inf = { id: "t0", part: "infect", side: "T", tn: { b: 3, x: 0.35 } }, v = c.v % 4;
    if (v === 1) return { parts: [inf, { id: "h1", part: "timer", side: "H", rounds: { b: 3, x: 0.5 } }, { id: "h2", part: "escape", side: "H", need: { b: 0, n: 0.5, min: 1 }, after: "h1" }], win: { H: { all: ["h2"] }, T: { any: ["t0"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } };
    if (v === 2) return { parts: [inf, { id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, k: { b: 2, n: 1.5, x: 0.5 }, where: far(c.where) }], win: { H: { all: ["h1"] }, T: { any: ["t0"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } };
    if (v === 3) return { parts: [inf, { id: "h1", part: "timer", side: "H", rounds: { b: 5, x: 0.5 } }, { id: "t3", part: "monster", side: "T", count: { b: 0.5, n: 0.25 }, m: { b: 3, x: 0.25 }, s: 3 }], win: { H: { any: ["h1"] }, T: { any: ["t0"] } }, buff: { T: strong({ b: 0, x: 0.4 }, 1) } };
    return { parts: [inf, { id: "h1", part: "timer", side: "H", rounds: { b: 5, x: 0.6 } }], win: { H: { any: ["h1"] }, T: { any: ["t0"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } };
  } },
  // 各自為政：先拿到足夠的東西並離開的人獲勝（第二種：數量很少，離開時還要檢定）
  race: { kind: "ffa", skins: { s0: "tok", s1: "esc" }, build: (c) => ({
    parts: [Object.assign({ id: "s0", part: "collect", side: "S", open: true, stat: c.s1, where: { far: true } }, V(c, [{ count: { b: 2, n: 1.5 }, need: 3, tn: 3 }, { count: { b: 1, n: 0.75 }, need: 2, tn: 4 }])),
      Object.assign({ id: "s1", part: "escape", side: "S", req: "s0" }, V(c, [{}, { stat: c.s2, tn: 4 }]))],
    win: { S: { all: ["s0", "s1"] } } }) },
  race3: { kind: "ffa", skins: { s0: "tok", s1: "esc", e2: "haz" }, build: (c) => ({
    parts: [{ id: "s0", part: "collect", side: "S", count: { b: 3, n: 2 }, need: 4, open: true },
      { id: "s1", part: "escape", side: "S", req: "s0" },
      { id: "e2", part: "hazard", hits: "all", every: 2, stat: c.s2, tn: 4, kind: c.harm }],
    win: { S: { all: ["s0", "s1"] } } }) },
  // 各自為政：只有一件，誰帶出去誰贏（第二種：有兩件，要兩件都在手上）
  ffarelic: { kind: "ffa", skins: { s0: "relic", s1: "esc" }, build: (c) => ({
    parts: [Object.assign({ id: "s0", part: "collect", side: "S", tok: "relic", open: true, where: { far: true } }, V(c, [{ count: 1, need: 1, burden: 1 }, { count: 2, need: 2 }])),
      { id: "s1", part: "escape", side: "S", req: "s0", stat: "s", tn: 4 }],
    win: { S: { all: ["s0", "s1"] } } }) },
  // 雙方搶同一件東西（第二種：背叛者不必送走，只要拖到時間到）
  relic: { kind: "traitor", picks: ["omen", "hi:s", "left"], skins: { h0: "relic", t0: "relic" }, skinsV: [null, { h0: "relic", t0: "time" }], build: (c) => ({
    parts: [{ id: "h0", part: "collect", side: "H", tok: "relic", count: 1, need: 1, burden: { b: 1, x: 0.2 }, open: true, deliver: { spawn: true }, where: { far: true } },
      V(c, [{ id: "t0", part: "collect", side: "T", tok: "relic", count: 0, need: 1, deliver: { far: true } }, { id: "t0", part: "timer", side: "T", rounds: { b: 12, x: -1, min: 4 } }]),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h0"] }, T: { any: ["t0", "t1"] } }, buff: { T: strong({ b: 0, x: 0.9 }, 1) } }) },
  // 探險隊要守住一個地方幾輪（第二種：對方沒有怪物，但本人更強）
  hold: { kind: "traitor", picks: ["hi:m", "rev", "lo:w"], skins: { h1: "hold", t0: "mon" }, skinsV: [null, { h1: "hold" }], build: (c) => {
    const hold = { id: "h1", part: "hold", side: "H", k: { b: 0.5, n: 0.34 }, rounds: { b: 2, x: 0.5 }, where: far(c.where) }, hunt = { id: "t1", part: "hunt", side: "T", target: "H" };
    if (c.v % 2) return { parts: [Object.assign(hold, { rounds: { b: 3, x: 0.75 } }), hunt], win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 3, x: 0.6 }, 2).concat([{ xatk: 1, n: 1 }]) } };
    return { parts: [hold, { id: "t0", part: "monster", side: "T", count: { b: 0.5, x: 0.3 }, m: 4, s: 3 }, hunt], win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong(1, 1) } };
  } },
  // 要照順序啟動機關；背叛者拖時間（第三種：背叛者不靠時間，改帶怪物）
  cipher: { kind: "traitor", picks: ["hi:k", "lo:w", "left"], skins: { h1: "seal", t1: "time" }, skinsV: [null, null, { h1: "seal", t1: "mon" }], build: (c) => {
    const seal = { id: "h1", part: "seal", side: "H", count: { b: 2 + (c.v % 2) * 0.5, n: 0.5 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }, hunt = { id: "t2", part: "hunt", side: "T", target: "H" };
    if (c.v % 3 === 2) return { parts: [seal, { id: "t1", part: "monster", side: "T", count: { b: 0.5, n: 0.25, x: 0.25 }, m: { b: 4, x: 0.25 }, s: 3 }, hunt], win: { H: { all: ["h1"] }, T: { any: ["t2"] } }, buff: { T: strong({ b: 1, x: 0.4 }, 1) } };
    return { parts: [seal, { id: "t1", part: "timer", side: "T", rounds: { b: 13, x: -1.25, min: 3 } }, hunt], win: { H: { all: ["h1"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 1, x: 0.4 }, 1) } };
  } },
  // 合作解機關（第二種：沒有環境傷害，改成有怪物在追）
  ciphercoop: { kind: "coop", skins: { h1: "seal", e1: "time", e2: "haz" }, skinsV: [null, { h1: "seal", e1: "time", e2: "mon" }], build: (c) => ({
    parts: [{ id: "h1", part: "seal", side: "H", count: { b: 2, n: 0.5 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } },
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1.25, min: 3 } },
      V(c, [{ id: "e2", part: "hazard", hits: "H", every: 2, stat: c.s2, tn: { b: 3, x: 0.2 }, kind: c.harm }, { id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25 }, m: { b: 4, x: 0.25 }, s: 3 }])],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 探險隊要逐一破壞好幾處，背叛者的怪物在巡（第二種：處數少、每處要做兩次，考的屬性不同）
  smash: { kind: "traitor", picks: ["hi:k", "rev"], skins: { h1: "task", t0: "mon" }, build: (c) => ({
    parts: [Object.assign({ id: "h1", part: "task", side: "H", tn: 4, where: far(c.where) }, V(c, [{ sites: { b: 2, n: 0.5 }, k: { b: 1, x: 0.25 }, stat: "m" }, { sites: { b: 1.5, n: 0.25 }, k: { b: 2, x: 0.3 }, stat: c.s1 }])),
      { id: "t0", part: "monster", side: "T", count: { b: 0.5, n: 0.25, x: 0.3 }, m: 5, s: 3 },
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong(1, 1) } }) },
  // 合作：把沉重的東西搬出去，怪物在後面追
  haul: { kind: "coop", skins: { h0: "relic", e0: "mon", e1: "time" }, build: (c) => ({
    parts: [Object.assign({ id: "h0", part: "collect", side: "H", tok: "relic", deliver: { spawn: true }, where: { far: true } }, V(c, [{ count: { b: 1, n: 0.34 }, need: { b: 1, n: 0.34 }, burden: 2 }, { count: { b: 2, n: 0.5 }, need: { b: 2, n: 0.5 }, burden: 1, stat: c.s1, tn: 4 }])),
      Object.assign({ id: "e0", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.35 } }, V(c, [{ m: 5, s: 3 }, { m: 6, s: 2 }])),
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1, min: 4 } }],
    win: { H: { all: ["h0"] }, E: { any: ["e1"] } } }) },
  // 背叛者要帶著東西逃走，探險隊要攔住他（第二種：他要帶走的是一件重物）
  thief: { kind: "traitor", picks: ["omen", "hi:s"], skins: { t0: "tok", t1: "esc", h2: "time" }, skinsV: [null, { t0: "relic", t1: "esc", h2: "time" }], build: (c) => ({
    parts: [V(c, [{ id: "t0", part: "collect", side: "T", count: { b: 4, n: 0.5 }, need: 4, open: true, stat: c.s2, tn: 4, where: { far: true } },
        { id: "t0", part: "collect", side: "T", tok: "relic", count: 1, need: 1, burden: 2, open: true, stat: c.s2, tn: 5, where: { far: true } }]),
      { id: "t1", part: "escape", side: "T", need: 1, after: "t0" },
      { id: "h1", part: "hunt", side: "H", target: "T" },
      { id: "h2", part: "timer", side: "H", rounds: { b: 13, x: -1, min: 4 } }],
    win: { H: { any: ["h1", "h2"] }, T: { all: ["t0", "t1"] } }, buff: { T: strong({ b: 0, x: 0.6 }, { b: 0, x: 0.3 }) } }) },
  // 雙方各做各的儀式，看誰先完成（第二種：背叛者要跑兩個地方，探險隊的檢定比較難）
  duel: { kind: "traitor", picks: ["lo:w", "hi:k"], skins: { h1: "task", t1: "dark" }, build: (c) => ({
    parts: [Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, where: far(c.where) }, V(c, [{ tn: 4, k: { b: 2, n: 2, x: 0.25 } }, { tn: 5, k: { b: 1, n: 1.25, x: 0.2 } }])),
      Object.assign({ id: "t1", part: "task", side: "T", stat: c.s2, tn: 3, where: { far: true } }, V(c, [{ k: { b: 9, x: -0.9, min: 2 } }, { sites: 2, k: { b: 5, x: -0.5, min: 1 } }])),
      { id: "t2", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 先搜出東西藏在哪裡，再到那個地點做事；背叛者先搜到會把它移走
  searchrite: { kind: "traitor", picks: ["left", "hi:k", "omen"], skins: { h0: "find", h1: "task", t1: "time" }, build: (c) => ({
    parts: [{ id: "h0", part: "search", side: "H", open: true, count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, where: { far: true } },
      Object.assign({ id: "h1", part: "task", side: "H", from: "h0", after: "h0" }, V(c, [{ stat: c.s2, tn: 4, k: { b: 1, n: 0.75 } }, { stat: c.s1, tn: 5, k: { b: 0, n: 0.75, min: 2 }, miss: c.harm }])),
      { id: "t1", part: "timer", side: "T", rounds: { b: 14, x: -1.25, min: 4 } },
      { id: "t2", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 0, x: 0.6 }, 1) } }) },
  // 合作：先搜出出口在哪裡，再全員從那裡離開
  searchflee: { kind: "coop", skins: { h0: "find", h1: "esc", e1: "time", e2: "haz" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "h0", part: "search", side: "H", count: { b: 4, n: 0.75, x: 0.25 }, stat: c.s1, tn: V(c, [4, 5]), where: { far: true } },
      { id: "h1", part: "escape", side: "H", need: "all", min: { b: 0, n: 0.5, min: 1 }, from: "h0", after: "h0" },
      { id: "e1", part: "timer", side: "E", rounds: { b: 12, x: -1.1, min: 3 } },
      V(c, [{ id: "e2", part: "hazard", hits: "H", every: 2, stat: c.s2, tn: { b: 3, x: 0.3 }, kind: c.harm }, { id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25 }, m: { b: 4, x: 0.25 }, s: 3 }])],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 隱藏身分：搜查的結果只有自己知道，內應可以說謊，也可以先搜到再把東西移走
  searchmole: { kind: "hidden", picks: ["rand"], skins: { t1: "hid", h0: "find", h1: "task" }, build: (c) => ({
    parts: [{ id: "t1", part: "hidden", side: "T", stat: c.s2, tn: 3, k: { b: 9, x: -0.8, min: 2 } },
      { id: "h0", part: "search", side: "H", open: true, priv: true, count: { b: 3, n: 0.5 }, stat: c.s1, tn: 4, where: { far: true } },
      { id: "h1", part: "task", side: "H", from: "h0", after: "h0", stat: c.s1, tn: 4, k: { b: 1, n: 1 } }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } } }) },
  // 合作：有個地方每一輪都要留人顧著、顧的人會受傷，其他人去把事情做完（第二種：要做的事換成照順序啟動機關，另外有怪物）
  watch: { kind: "coop", skins: { v0: "vig", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "v0", part: "vigil", side: "E", guard: "H", where: c.vig, max: { b: 4, x: -0.3, min: 2 }, stat: c.s2, tn: { b: 3, x: 0.3 }, kind: c.harm },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.3 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.15 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1, min: 4 } }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["v0", "e1"] } } }) },
  // 背叛者想讓那個地方沒人顧：他站在那裡時，顧的人要比他多才算數
  watchhunt: { kind: "traitor", picks: ["rev", "hi:m", "lo:w"], skins: { v0: "vig", h1: "task" }, build: (c) => ({
    parts: [{ id: "v0", part: "vigil", side: "T", guard: "H", where: c.vig, max: { b: 4, x: -0.3, min: 2 }, stat: c.s2, tn: 3, kind: c.harm },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["v0", "t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：每隔幾輪鐘響一次，響的時候不在指定地點的人受傷，要趁兩次鐘響之間把事情做完（第二種：照順序啟動機關，另外有怪物）
  toll: { kind: "coop", skins: { c0: "cur", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "c0", part: "curfew", hits: "H", where: c.cur, count: 2, every: 3, dmg: { b: 1, x: 0.2 }, kind: c.harm },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.5 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -0.7, min: 5 }, { b: 14, x: -1, min: 4 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 鐘聲只傷探險隊，背叛者趁大家回去避鐘聲的時候動手
  tollhunt: { kind: "traitor", picks: ["rev", "hi:k", "lo:w"], skins: { c0: "cur", h1: "task" }, build: (c) => ({
    parts: [{ id: "c0", part: "curfew", hits: "H", where: c.cur, count: 1, every: 3, dmg: { b: 1, x: 0.15 }, kind: c.harm },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：潮汐每一輪換一個區域，待在裡面的人可能受傷、但下一次檢定多擲骰（第二種：照順序啟動機關，另外有怪物）
  tide: { kind: "coop", skins: { d0: "tide", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "d0", part: "tide", hits: "H", stat: c.s2, tn: { b: 3, x: 0.35 }, kind: c.harm, boon: 1 },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.5 }, k: { b: 2, x: 0.4 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 12, x: -0.75, min: 4 }, { b: 13, x: -1, min: 4 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 潮汐只傷探險隊，多擲骰的好處背叛者也拿得到
  tidehunt: { kind: "traitor", picks: ["rev", "hi:k", "lo:w"], skins: { d0: "tide", h1: "task" }, build: (c) => ({
    parts: [{ id: "d0", part: "tide", hits: "H", stat: c.s2, tn: { b: 3, x: 0.25 }, kind: c.harm, boon: 1 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：做事失敗會讓警報上升，升滿就輸；可以派人去把警報降下來（第二種：只有一處、要做很多次、檢定比較難，另外有怪物）
  alarm: { kind: "coop", skins: { a0: "alarm", h1: "task", e1: "time" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "a0", part: "alarm", side: "E", guard: "H", where: c.alarm, max: V(c, [{ b: 3, n: 1, x: -0.4, min: 2 }, { b: 4, n: 1.5, x: -0.55, min: 3 }]), stat: c.s2, tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", alarm: "a0", stat: c.s1 }, V(c, [{ tn: 4, sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.3 }, where: Object.assign({ fill: true }, far(c.where)) }, { tn: 5, k: { b: 1, n: 0.75, x: 0.5 }, where: far(c.where) }])),
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -0.8, min: 4 } }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["a0", "e1"] } } }) },
  // 背叛者會去把警報推高，探險隊做事失敗也會讓它上升
  alarmhunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { a0: "alarm", h1: "task" }, build: (c) => ({
    parts: [{ id: "a0", part: "alarm", side: "T", guard: "H", open: true, where: c.alarm, max: { b: 4, n: 0.75, x: -0.35, min: 3 }, stat: c.s2, tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", alarm: "a0", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.5 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.3 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["a0", "t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：每個人各有一支燭火，每一輪短一截，燒完之後每輪受傷；要一邊回去點亮一邊把事情做完（第二種：照順序啟動機關，另外有怪物）
  candle: { kind: "coop", skins: { l0: "lamp", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "l0", part: "candle", guard: "H", where: c.lamp, count: 2, start: { b: 4, n: 0.25, x: -0.35, min: 2 }, dmg: 1, kind: c.harm },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.5 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -0.7, min: 5 }, { b: 14, x: -1, min: 4 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 背叛者公開後可以吹熄同一塊板塊上的人的燭火，再趁他回去點亮的路上動手
  candlehunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { l0: "lamp", h1: "task" }, build: (c) => ({
    parts: [{ id: "l0", part: "candle", guard: "H", open: true, where: c.lamp, count: 2, start: { b: 5, n: 0.25, x: -0.3, min: 2 }, dmg: 1, kind: c.harm, stat: c.s2, tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：聚光燈每一輪照一個人，被照到的人要檢定，同伴站在旁邊可以幫忙；一邊顧著被照到的人，一邊把事情做完（第二種：照順序啟動機關，另外有怪物）
  spot: { kind: "coop", skins: { p0: "spot", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "p0", part: "spot", guard: "H", stat: c.s2, tn: { b: 3, x: 0.3 }, dmg: { b: 1, x: 0.15 }, kind: c.harm },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.5 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -0.7, min: 5 }, { b: 14, x: -1, min: 4 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 背叛者公開後站到被照到的人旁邊，他的檢定就少擲 1 顆
  spothunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { p0: "spot", h1: "task" }, build: (c) => ({
    parts: [{ id: "p0", part: "spot", guard: "H", open: true, stat: c.s2, tn: { b: 3, x: 0.25 }, dmg: 1, kind: c.harm },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：每隔幾輪，要做事的地點之中有一處會被沙封住，要先挖開才能繼續（第二種：照順序啟動機關，另外有怪物）
  drift: { kind: "coop", skins: { d0: "drift", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal", e2: "mon" }], build: (c) => ({
    parts: [{ id: "d0", part: "drift", guard: "H", of: "h1", every: 2, stat: "m", tn: { b: 3, x: 0.25 } },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.34 }, k: { b: 2, x: 0.5 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.2 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -0.7, min: 5 }, { b: 14, x: -1, min: 4 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 背叛者公開後可以自己動手把要做事的地點封住
  drifthunt: { kind: "traitor", picks: ["rev", "hi:m", "lo:w"], skins: { d0: "drift", h1: "task" }, build: (c) => ({
    parts: [{ id: "d0", part: "drift", guard: "H", open: true, of: "h1", every: 3, stat: "m", tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.6 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.35 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：要做的事很多，但可以交出物品直接換進度，所以要一邊找東西一邊做事（第二種：檢定比較難、次數比較少，另外有怪物）
  barter: { kind: "coop", skins: { b0: "bar", h1: "task", e1: "time" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "b0", part: "barter", guard: "H", of: "h1" },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1 }, V(c, [{ tn: 4, sites: { b: 2, n: 0.34 }, k: 7, where: Object.assign({ fill: true }, far(c.where)) }, { tn: 5, sites: 2, k: { b: 2, n: 0.5, x: 0.5 }, where: far(c.where) }])),
      // 第一種的難度只靠時間調（每處固定 7 次，地點數跟著人數）：次數和時間一起變的話，旋鈕差一格勝率會差太多
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 12, x: -0.65, min: 5 }, { b: 14, x: -0.9, min: 5 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 背叛者公開後會來搶物品
  barterhunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { b0: "bar", h1: "task" }, build: (c) => ({
    parts: [{ id: "b0", part: "barter", guard: "H", open: true, of: "h1", stat: "s", tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 2, n: 1, x: 0.7 } }, { sites: 2, k: { b: 1, n: 0.6, x: 0.45 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：東西太大，要兩個人站在同一個地點才做得了，所以不能分頭行動（第二種：檢定比較難、另外有怪物）
  heave: { kind: "coop", skins: { v0: "heave", h1: "task", e1: "time" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "v0", part: "heave", guard: "H", of: "h1", need: 2 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1 }, V(c, [{ tn: 4, sites: 2, k: { b: 2, n: 0.8 }, where: Object.assign({ fill: true }, far(c.where)) }, { tn: 5, sites: 2, k: { b: 2, n: 0.7 }, where: far(c.where) }])),
      // 難度只靠時間調（次數跟著人數固定）
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -1, min: 4 }, { b: 14, x: -1, min: 5 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25 }, m: 4, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 探險隊要兩個人一起才做得了事，背叛者一個人追殺
  heavehunt: { kind: "traitor", picks: ["rev", "hi:m", "lo:w"], skins: { v0: "heave", h1: "task" }, build: (c) => ({
    parts: [{ id: "v0", part: "heave", guard: "H", of: "h1", need: 2 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 0.75, x: 0.5 } }, { sites: 2, k: { b: 1, n: 0.3, x: 0.3 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：每隔幾輪所有人交換位置，可以檢定站穩（第二種：檢定比較難、另外有怪物）。難度只靠時間調
  swap: { kind: "coop", skins: { w0: "swap", h1: "task", e1: "time" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "w0", part: "swap", guard: "H", of: "h1", every: 2, stat: "w", tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1 }, V(c, [{ tn: 4, sites: 2, k: { b: 2, n: 0.9 }, where: far(c.where) }, { tn: 5, sites: 2, k: { b: 2, n: 0.7 }, where: far(c.where) }])),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 13, x: -1, min: 4 }, { b: 14, x: -1, min: 5 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25 }, m: 4, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 每隔幾輪所有人（包含背叛者）交換位置；探險隊做事，背叛者追殺
  swaphunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { w0: "swap", h1: "task" }, build: (c) => ({
    parts: [{ id: "w0", part: "swap", guard: "H", of: "h1", every: V(c, [2, 3]), stat: "w", tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 2, n: 1, x: 0.7 } }, { sites: 2, k: { b: 1, n: 0.6, x: 0.45 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：收視率每一輪都在掉，掉到 0 就輸；做事失敗會讓它上升，也可以自願受傷換收視率（第二種：照順序啟動機關，另外有怪物）
  ratings: { kind: "coop", skins: { r0: "rate", h1: "task", e1: "time" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "r0", part: "ratings", side: "E", guard: "H", where: c.rate, start: V(c, [{ b: 3, n: 0.67, x: -0.2, min: 2 }, { b: 4, n: 0.5, x: -0.3, min: 2 }]), use: { b: 1, n: 0.34 }, amt: 3, kind: c.harm },
      Object.assign({ id: "h1", part: "task", side: "H", rate: "r0", stat: c.s1 }, V(c, [{ tn: 4, sites: { b: 2, n: 0.34 }, k: { b: 2.3, x: 0.45 }, where: Object.assign({ fill: true }, far(c.where)) }, { tn: 5, k: { b: 1, n: 0.75, x: 0.5 }, where: far(c.where) }])),
      { id: "e1", part: "timer", side: "E", rounds: V(c, [{ b: 12, x: -0.8, min: 4 }, { b: 14, x: -0.8, min: 5 }]) }]
      .concat(V(c, [[], [{ id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }]])),
    win: { H: { all: ["h1"] }, E: { any: ["r0", "e1"] } } }) },
  // 背叛者會去把收視率壓低
  ratingshunt: { kind: "traitor", picks: ["rev", "hi:k", "lo:w"], skins: { r0: "rate", h1: "task" }, build: (c) => ({
    parts: [{ id: "r0", part: "ratings", side: "T", guard: "H", open: true, where: c.rate, start: { b: 6, n: 0.34, x: -0.35, min: 2 }, use: { b: 1, n: 0.34 }, amt: 3, kind: c.harm, stat: c.s2, tn: 4 },
      Object.assign({ id: "h1", part: "task", side: "H", rate: "r0", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.5 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.3 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["r0", "t1"] } }, buff: { T: strong({ b: 1, x: 0.5 }, 1) } }) },
  // 合作：全隊共用的存量（氧氣）一直在掉，要一邊補充一邊把事情做完（第二種：要做的事換成照順序啟動機關）
  oxy: { kind: "coop", skins: { s0: "sup", h1: "task", e1: "time" }, skinsV: [null, { h1: "seal" }], build: (c) => ({
    parts: [{ id: "s0", part: "supply", side: "H", where: c.sup, start: { b: 5, x: -0.4, min: 2 }, use: { b: 1, n: 0.25 }, amt: 3, count: 2, stat: c.s2, tn: 4, kind: c.harm, dmg: { b: 1, x: 0.13 } },
      V(c, [{ id: "h1", part: "task", side: "H", sites: { b: 2, n: 0.5 }, k: { b: 2, x: 0.3 }, stat: c.s1, tn: 4, where: Object.assign({ fill: true }, far(c.where)) },
        { id: "h1", part: "seal", side: "H", count: { b: 3, n: 0.5, x: 0.15 }, stat: c.s1, tn: 4, dtn: 4, pen: 1, kind: c.harm, where: { far: true } }]),
      { id: "e1", part: "timer", side: "E", rounds: { b: 13, x: -1, min: 4 } }],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 背叛者會去把共用的存量放掉，再趁大家變弱的時候動手
  oxyhunt: { kind: "traitor", picks: ["hi:k", "rev", "omen"], skins: { s0: "sup", h1: "task" }, build: (c) => ({
    parts: [{ id: "s0", part: "supply", side: "H", where: c.sup, open: true, start: { b: 5, x: -0.4, min: 2 }, use: { b: 1, n: 0.25 }, amt: 3, count: 2, stat: c.s2, tn: 4, kind: c.harm, dmg: 1 },
      Object.assign({ id: "h1", part: "task", side: "H", stat: c.s1, tn: 4, where: far(c.where) }, V(c, [{ k: { b: 1, n: 1, x: 0.7 } }, { sites: 2, k: { b: 1, n: 0.4, x: 0.4 } }])),
      { id: "t1", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1"] } }, buff: { T: strong({ b: 1, x: 0.6 }, 1) } }) },
  // 合作：好幾個地點要同時有人守著（第二種：沒有怪物，改成環境傷害）
  sync: { kind: "coop", skins: { h1: "sync", e0: "mon", e1: "time" }, skinsV: [null, { e0: "haz" }], build: (c) => ({
    parts: [{ id: "h1", part: "hold", side: "H", multi: V(c, [{ b: 1, n: 0.34 }, { b: 1, n: 0.5 }]), k: 1, rounds: { b: 2, x: 0.5 }, where: far(c.where) },
      V(c, [{ id: "e0", part: "monster", side: "E", count: { b: 0.5, n: 0.25, x: 0.2 }, m: { b: 4, x: 0.25 }, s: 3 }, { id: "e0", part: "hazard", hits: "H", every: 1, stat: c.s2, tn: { b: 3, x: 0.4 }, kind: c.harm }]),
      { id: "e1", part: "timer", side: "E", rounds: { b: 12, x: -0.75, min: 4 } }],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 好幾個地點要同時有人守著，背叛者一個一個把人趕走
  synchunt: { kind: "traitor", picks: ["rev", "hi:m", "left"], skins: { h1: "sync", t1: "time" }, build: (c) => ({
    parts: [{ id: "h1", part: "hold", side: "H", multi: { b: 1, n: 0.34 }, k: 1, rounds: { b: 2, x: 0.4 }, where: far(c.where) },
      { id: "t1", part: "timer", side: "T", rounds: { b: 13, x: -1, min: 4 } },
      { id: "t2", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 1, x: 0.6 }, 1) } }) },
  // 合作：指定的地點每輪會換，輪結束時要有人在場（移動的佔領點）
  rollcall: { kind: "coop", skins: { h1: "roam", e1: "time", e2: "haz" }, skinsV: [null, { e2: "mon" }], build: (c) => ({
    parts: [{ id: "h1", part: "hold", side: "H", roam: true, far: { b: 2, x: 0.4 }, k: V(c, [{ b: 1, x: 0.15 }, { b: 0.5, n: 0.34, x: 0.1 }]), rounds: { b: 4, n: 0.25 } },
      { id: "e1", part: "timer", side: "E", rounds: { b: 10, n: 0.25, x: -0.75 } },
      V(c, [{ id: "e2", part: "hazard", hits: "H", every: 2, stat: c.s2, tn: { b: 3, x: 0.3 }, kind: c.harm }, { id: "e2", part: "monster", side: "E", count: { b: 0.5, n: 0.25 }, m: { b: 4, x: 0.25 }, s: 3 }])],
    win: { H: { all: ["h1"] }, E: { any: ["e1"] } } }) },
  // 指定的地點每輪會換，背叛者在路上攔人
  rollhunt: { kind: "traitor", picks: ["rev", "hi:s", "lo:w"], skins: { h1: "roam", t1: "time" }, build: (c) => ({
    parts: [{ id: "h1", part: "hold", side: "H", roam: true, far: { b: 2, x: 0.4 }, k: { b: 1, x: 0.15 }, rounds: { b: 4, n: 0.25 } },
      { id: "t1", part: "timer", side: "T", rounds: { b: 10, n: 0.25, x: -0.75 } },
      { id: "t2", part: "hunt", side: "T", target: "H" }],
    win: { H: { all: ["h1"] }, T: { any: ["t1", "t2"] } }, buff: { T: strong({ b: 1, x: 0.6 }, 2) } }) },
  // 合作：守住一個地方，怪物和環境一起來
  lastlight: { kind: "coop", skins: { h1: "hold", e0: "mon", e2: "haz" }, build: (c) => ({
    parts: [{ id: "h1", part: "hold", side: "H", k: { b: 1, n: 0.34 }, rounds: { b: 3, x: 0.5 }, where: far(c.where) },
      { id: "e0", part: "monster", side: "E", count: { b: 1, x: 0.4 }, m: 5, s: 3 },
      { id: "e2", part: "hazard", hits: "H", every: 2, stat: c.s2, tn: 3, kind: c.harm }],
    win: { H: { all: ["h1"] } } }) },
};
// 每條故事線用哪幾個原型：寫在主題包的 gen.plan（各主題不同）
const PLAN = P.gen.plan;


// 個別劇本指定名稱（自動挑的名稱和劇情對不上時指定）：寫在主題包的 gen.skinFix
const SKIN_FIX = P.gen.skinFix || {};

const used = {}, seenArch = {};
function pickSkin(cat, th) {
  const all = Object.keys(P.skins).filter((k) => k.indexOf(cat + ".") === 0);
  const fit = all.filter((k) => (P.skins[k].th || []).indexOf(th) >= 0);
  const pool = (fit.length ? fit : all).slice().sort((a, b) => (used[a] || 0) - (used[b] || 0));
  if (!pool.length) return null;
  used[pool[0]] = (used[pool[0]] || 0) + 1;
  return pool[0];
}
function skeleton(id, th, key) {
  const A = ARCH[key], v = (seenArch[key] = (seenArch[key] || 0) + 1) - 1, G = P.gen;
  const c = { th, v, s1: G.stat[th][v % 2], s2: G.stat[th][(v + 1) % 2], where: G.where[th], harm: G.harm[th], sup: (G.sup || {})[th] || { tag: "life", fill: true }, vig: (G.vig || {})[th] || { spawn: true }, cur: (G.cur || {})[th] || { near: true }, alarm: (G.alarm || {})[th] || { tag: "secure", fill: true }, rate: (G.rate || {})[th] || { near: true }, lamp: (G.lamp || {})[th] || { tag: "calm", fill: true } };
  const s = Object.assign({ id, th, arch: key, kind: A.kind, seats: P.seats.slice() }, A.build(c));
  if (A.picks) s.pick = A.picks[v % A.picks.length];
  s.skin = {};
  const relic = {};
  const cats = Object.assign({}, A.skins, (A.skinsV && A.skinsV[v % A.skinsV.length]) || {}), ids = s.parts.map((p) => p.id);
  const fix = SKIN_FIX[id] || {};
  Object.keys(cats).forEach((pid) => { if (ids.indexOf(pid) < 0) return; const cat = cats[pid]; s.skin[pid] = fix[pid] || (cat === "relic" ? (relic.k = relic.k || pickSkin(cat, th)) : pickSkin(cat, th)); });
  return s;
}

// ── 調整與驗證 ──
const heroRate = (r) => r.rate("H");
function tune(s, n) {
  if (s.kind === "ffa") { const r = batch(theme, s, n, GAMES * 2, 11); return { x: 0, r, ok: r.stuck === 0 && r.rate("S") >= 0.85 && r.limit < 0.15, rate: r.rate("S") }; }
  let lo = XR[0], hi = XR[1], best = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    s.scale = { [n]: mid };
    const r = batch(theme, s, n, GAMES, 3 + mid), rate = heroRate(r);
    if (!best || Math.abs(rate - 0.5) < Math.abs(best.rate - 0.5)) best = { x: mid, rate };
    if (rate > 0.5) lo = mid + 1; else hi = mid - 1;
  }
  // 用兩倍局數確認；落在範圍外就再試相鄰的旋鈕位置，取最接近五成的
  const good = (r, rate) => r.stuck === 0 && rate >= BAND[0] && rate <= BAND[1] && r.limit < 0.15 && r.hr >= 2 && r.hr <= 18;
  let pick = null;
  for (const x of [best.x, best.x + 1, best.x - 1]) {
    if (x < XR[0] || x > XR[1]) continue;
    s.scale = { [n]: x };
    const r = batch(theme, s, n, GAMES * 2, 77), rate = heroRate(r), o = { x, r, rate, ok: good(r, rate) };
    if (!pick || (o.ok && !pick.ok) || (o.ok === pick.ok && Math.abs(rate - 0.5) < Math.abs(pick.rate - 0.5))) pick = o;
    if (pick.ok && Math.abs(pick.rate - 0.5) <= 0.1) break;
  }
  s.scale = { [n]: pick.x };
  return pick;
}
function validate(s) {
  const out = {}, scale = {};
  for (let n = P.seats[0]; n <= P.seats[1]; n++) { const t = tune(s, n); out[n] = t; scale[n] = t.x; }
  // 只有最少或最多人數過不了，就縮小這個劇本適用的人數
  let lo = P.seats[0], hi = P.seats[1];
  while (lo < hi && !out[lo].ok) lo++;
  while (hi > lo && !out[hi].ok) hi--;
  // 中間的人數有一個稍微超出範圍（25%～75% 以內）也接受：整數的輪數和次數調不出更細的差距
  let ok = hi - lo >= 1, near = 0;
  for (let n = lo; n <= hi; n++) if (!out[n].ok) { const o = out[n]; if (o.r.stuck === 0 && o.rate >= 0.25 && o.rate <= 0.75 && o.r.limit < 0.15 && ++near <= 1) continue; ok = false; }
  s.seats = [lo, hi]; s.scale = {}; for (let n = lo; n <= hi; n++) s.scale[n] = scale[n];
  if (s.kind === "ffa") delete s.scale;
  return { ok, out };
}
// 規則文字：實際開一局到轉折，讀出畫面會顯示的目標和零件規則
function describe(s, n) {
  const saved = OM.scn[theme].slice(); OM.scenarios(theme, [s]);
  try {
    for (let seed = 1; seed < 40; seed++) {
      const g = OM.create(theme, Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "玩家" + (i + 1) })), { seed, force: s.id });
      let k = 0; while (g.phase === "explore" && k++ < 5000) { const who = g.pending ? g.pending.pid : g.order[g.turn]; OM.apply(g, who, OM.bot(g, who) || { a: "end" }); }
      if (g.phase !== "haunt") continue;
      const who = g.scn.traitor || g.order[0], v = OM.view(g, who);
      return { goals: v.scn.goals, buffs: v.scn.buffs, rules: v.scn.parts.filter((p) => ["hazard", "infect", "hidden", "monster", "supply", "curfew", "tide", "candle", "spot", "drift", "barter", "heave", "swap"].indexOf(p.part) >= 0).map((p) => p.rule) };
    }
  } finally { OM.scenarios(theme, saved); }
  return { goals: {}, buffs: {}, rules: [] };
}

const KIND_N = { traitor: "公開的背叛者", hidden: "隱藏身分", coop: "全員合作", ffa: "各自為政" };
const PICK_N = { rev: "觸發轉折的人", left: "觸發轉折者的下一位", omen: P.cards.o + "最多的人", rand: "隨機（不公開）", "hi:m": "力量最高的人", "hi:s": "速度最高的人", "hi:k": "學識最高的人", "hi:w": "膽識最高的人", "lo:m": "力量最低的人", "lo:w": "膽識最低的人" };

function main() {
  const file = path.join(SRC, "omen", theme + ".scn.js"), keep = {};
  (OM.scn[theme] || []).forEach((s) => { keep[s.id] = s; });
  const reportFile = path.join(__dirname, "../dev/omen-" + theme + "-report.json");
  const report = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, "utf8")) : {};
  const list = [], failed = [];
  let no = 0;
  Object.keys(PLAN).forEach((th) => {
    PLAN[th].forEach((key) => {
      const id = theme + "-" + String(++no).padStart(2, "0");
      const s = skeleton(id, th, key); // 每個都要建，名稱和變化的輪替才會固定
      if ((ONLY.length && ONLY.indexOf(th) < 0) || (IDS.length && IDS.indexOf(id) < 0)) { if (keep[id] && !opt("part", "")) list.push(keep[id]); return; }
      const t0 = Date.now(), v = validate(s);
      const line = Object.keys(v.out).map((n) => n + "人 " + Math.round(v.out[n].rate * 100) + "%" + (v.out[n].ok ? "" : "✗") + "（旋鈕 " + v.out[n].x + "，" + v.out[n].r.hr.toFixed(1) + " 輪）").join("  ");
      console.log((v.ok ? "通過 " : "未過 ") + id + " " + th + "/" + key + "  " + line + "  " + ((Date.now() - t0) / 1000).toFixed(0) + "s");
      report[id] = { ok: v.ok, th, arch: key, out: {} };
      Object.keys(v.out).forEach((n) => { const o = v.out[n]; report[id].out[n] = { ok: o.ok, x: o.x, rate: +o.rate.toFixed(3), hr: +o.r.hr.toFixed(1), dead: +o.r.dead.toFixed(1), limit: +o.r.limit.toFixed(3), stuck: o.r.stuck }; });
      if (v.ok) list.push(s); else failed.push(id);
    });
  });
  // 分批跑（兩個程序各跑幾條故事線）時，先各自存成暫存檔，最後用 --merge 合起來
  const PART = opt("part", "");
  if (PART) { fs.writeFileSync(path.join(require("os").tmpdir(), "omen-" + theme + "-part-" + PART + ".json"), JSON.stringify({ list, report, failed })); console.log("暫存 " + list.length + " 個劇本" + (failed.length ? "；未通過：" + failed.join("、") : "")); return; }
  finishUp(list, report, failed);
}
function finishUp(list, report, failed) {
  const file = path.join(SRC, "omen", theme + ".scn.js"), reportFile = path.join(__dirname, "../dev/omen-" + theme + "-report.json");
  list.sort((a, b) => (a.id < b.id ? -1 : 1));
  const sig = {}; list.forEach((s) => { const k = JSON.stringify([s.kind, s.parts, s.win, s.buff]); if (sig[k]) console.log("注意：" + s.id + " 和 " + sig[k] + " 的規則完全相同"); sig[k] = s.id; });
  fs.writeFileSync(file, "// 異變奇談・" + P.name + "的劇本。由 tools/omen_gen.js 產生並用電腦對打驗證過，數字不要手動改；\n// 要調整就改產生器裡的原型再重跑。劇情文字在 " + theme + ".text.js。\n(function (OM) {\n  OM.scenarios(" + JSON.stringify(theme) + ", [\n" +
    list.map((s) => "    " + JSON.stringify(s)).join(",\n") + ",\n  ]);\n  if (typeof module !== \"undefined\") module.exports = OM;\n})(typeof MK_OMEN !== \"undefined\" ? MK_OMEN : require(\"../omen.js\"));\n");
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 1));
  OM.scenarios(theme, list);
  writeTable(list, report);
  console.log("寫入 " + list.length + " 個劇本" + (failed.length ? "；未通過：" + failed.join("、") : ""));
}
function writeTable(list, report) {
  const L = ["# 異變奇談・" + P.name + "：劇本總表", "", "由 `tools/omen_gen.js` 產生。勝率是電腦對打的結果（探險隊一方；各自為政的劇本是「有人獲勝」的比例），真人玩起來會有出入。", ""];
  Object.keys(P.threads).forEach((th) => {
    L.push("## 故事線：" + P.threads[th], "");
    list.filter((s) => s.th === th).forEach((s) => {
      const d = describe(s, Math.min(s.seats[1], Math.max(s.seats[0], 4))), rp = (report[s.id] || {}).out || {};
      const title = (P.text["scn." + s.id + ".title"] || "").trim();
      L.push("### " + s.id + (title ? "　" + title : ""), "");
      if (P.text["scn." + s.id + ".premise"]) L.push(P.text["scn." + s.id + ".premise"].replace(/\n+/g, ""), "");
      L.push("- 類型：" + KIND_N[s.kind] + (s.pick ? "（" + P.sides.T + "是" + PICK_N[s.pick] + "）" : "") + "，" + s.seats[0] + "～" + s.seats[1] + " 人");
      Object.keys(d.goals).forEach((side) => L.push("- " + P.sides[side] + "的目標：" + d.goals[side]));
      Object.keys(d.buffs || {}).forEach((side) => { if (d.buffs[side]) L.push("- " + P.sides[side] + "的加成：" + d.buffs[side]); });
      d.rules.forEach((r) => L.push("- 特殊規則：" + r));
      const stat = []; for (let n = s.seats[0]; n <= s.seats[1]; n++) if (rp[n]) stat.push(n + " 人 " + Math.round(rp[n].rate * 100) + "%、轉折後 " + rp[n].hr + " 輪");
      if (stat.length) L.push("- 模擬：" + stat.join("；"));
      L.push("");
    });
  });
  fs.writeFileSync(path.join(__dirname, "../dev/omen-" + theme + "-scenarios.md"), L.join("\n"));
}
// 只換名稱：規則和數字不動，所以不用重新模擬
function reskin() {
  let no = 0; const cur = {}; (OM.scn[theme] || []).forEach((s) => { cur[s.id] = s; });
  Object.keys(PLAN).forEach((th) => PLAN[th].forEach((key) => { const id = theme + "-" + String(++no).padStart(2, "0"), sk = skeleton(id, th, key); if (cur[id]) cur[id].skin = sk.skin; }));
  const rf = path.join(__dirname, "../dev/omen-" + theme + "-report.json");
  finishUp(OM.scn[theme].slice(), fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, "utf8")) : {}, []);
}
// 合併暫存檔：以現有的劇本檔為底，暫存檔裡有的劇本就換成新的
function merge() {
  const dir = require("os").tmpdir(), byId = {}, failed = [];
  const rf = path.join(__dirname, "../dev/omen-" + theme + "-report.json"), report = fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, "utf8")) : {};
  (OM.scn[theme] || []).forEach((s) => { byId[s.id] = s; });
  fs.readdirSync(dir).filter((f) => f.indexOf("omen-" + theme + "-part-") === 0).forEach((f) => {
    const o = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    o.list.forEach((s) => { byId[s.id] = s; }); Object.assign(report, o.report); o.failed.forEach((x) => { failed.push(x); delete byId[x]; });
  });
  finishUp(Object.keys(byId).map((k) => byId[k]), report, failed.filter((id) => !byId[id]));
}
if (require.main === module) { if (args.indexOf("--merge") >= 0) merge(); else if (args.indexOf("--reskin") >= 0) reskin(); else if (args.indexOf("--table") >= 0) { const rf = path.join(__dirname, "../dev/omen-" + theme + "-report.json"); writeTable(OM.scn[theme], fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, "utf8")) : {}); } else main(); }
module.exports = { ARCH, PLAN, skeleton, validate, tune, describe };
