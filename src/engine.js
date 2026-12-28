// 音樂殺 × 接歌：遊戲引擎（瀏覽器與測試共用，由房主的瀏覽器執行）
// ───────── 規則參數 ─────────
const CARD_COUNTS = { music: 30, dodge: 15, peach: 8, duel: 4, grab: 4, singer: 3 };
const CARD_NAMES = { music: "音樂卡", dodge: "閃", peach: "桃", duel: "兩軍對決", grab: "搶歌", singer: "歌手對決" };
const TARGET_CARDS = ["music", "duel", "grab", "singer"];
const MAX_HP = 3;
const START_HAND = 4;
const DRAW_N = 2;
const VOTE_SEC = 10;
const GRAB_SEC = 15;
const SING_GRACE_SEC = 5;
const DYING_SEC = 20;
const CLIP_SEC = 7; // 唱歌前播的原曲長度（停點之前幾秒）
const CLIP_LEAD_MS = 1500; // 大家一起開始播放前的緩衝
const RELAY_GRAB_SEC = 10;
const RELAY_REGRAB_SEC = 8;
const RELAY_REVEAL_SEC = 5;
const ANSWER_REVEAL_SEC = 10; // 公布答案時要播原曲，停久一點
// 猜歌：每個階段的選項數、片段長度、作答時間（從片段開始播算起）
const GUESS = {
  warm: { opts: 4, clip: 10, answer: 16, sub: "四選一，聆聽 10 秒，越快答對分數越高" },
  heat: { opts: 4, clip: 7, answer: 12, sub: "片段縮短為 7 秒，錯誤選項會出現同一位歌手的歌" },
  final: { opts: 6, clip: 5, answer: 10, sub: "六選一，僅聆聽 5 秒，選項多為同一位歌手的歌" },
};
const GUESS_LEVELS = {
  easy: { name: "簡單模式", phase: "warm" },
  normal: { name: "普通模式", phase: "heat" },
  hard: { name: "困難模式", phase: "final" },
};
const PHASES = {
  warm: { name: "暖身期", rank: 0, answerSec: 20, diffs: [1, 1, 1, 2] },
  heat: { name: "升溫期", rank: 1, answerSec: 15, diffs: [1, 2, 2, 3] },
  final: { name: "決戰期", rank: 2, answerSec: 10, diffs: [2, 3, 3, 3] },
};
const HEAT_ROUND = 4; // 第三輪結束後進入升溫期
const FINAL_ROUND = 7; // 第六輪結束後進入決戰期
const DIFF_NAMES = { 1: "簡單", 2: "中等", 3: "困難" };

// ───────── 工具 ─────────
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function norm(s) { return String(s || "").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ""); }
function rid(n) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < n; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
class GameError extends Error {}
function fail(msg) { throw new GameError(msg); }

// ───────── 自動判定：歌詞比對與旋律比對 ─────────
// 門檻依模擬測試調整：亂唱的旋律分數大多落在 0.5 上下，所以旋律門檻和投票範圍都收緊
const JUDGE = {
  // 歌詞分數 = 唱出來的內容（扣掉歌名、提示）有多少比例是真的歌詞、依序連續對上
  warm: { mode: "any", lyric: 0.45, melody: 0.6 },
  heat: { mode: "any", lyric: 0.5, melody: 0.63 },
  final: { mode: "all", lyric: 0.55, melody: 0.66 },
  margin: 0.12, // 歌詞低於門檻但在這個範圍內，交給投票
  marginMelody: 0.08, // 旋律的投票範圍（比歌詞窄，避免亂唱也進投票）
  minVoiced: 10, // 旋律至少要偵測到的有聲音框數（每框 0.05 秒）
  keySearch: 4, // 對齊調性後再嘗試上下幾個半音
  scale: 1.8, // 平均每個音框差幾個半音算零分
  warpCost: 0.7, // 拉長或壓縮時間的額外成本（提高可以避免亂唱靠拉伸湊到）
  lyricOpt: { half: 3 }, // 只有連續 2 個字對上算一半，3 個字以上才算滿分
};

function lyricNorm(s) { return String(s || "").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ""); }

function lcsLen(a, b) {
  if (!a.length || !b.length) return 0;
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return prev[b.length];
}

// 答案歌詞有多少比例出現在玩家唱出的內容裡（依序）
function lyricSim(transcript, answer) {
  const a = Array.from(lyricNorm(answer)).slice(0, 300);
  const t = Array.from(lyricNorm(transcript)).slice(0, 600);
  if (!a.length) return null;
  return lcsLen(a, t) / a.length;
}

// 玩家唱的內容有多少比例落在已知歌詞裡（歌手對決用）
function lyricCoverage(transcript, refText) {
  const t = Array.from(lyricNorm(transcript)).slice(0, 300);
  const r = Array.from(lyricNorm(refText)).slice(0, 1500);
  if (!t.length || !r.length) return 0;
  return lcsLen(t, r) / t.length;
}

// 沒有指定「答案歌詞」，只有整首歌詞時：在歌詞裡找最像的一段，比對
//   單字依序對上的比例（容許辨識錯字）和「連續兩個字」對上的比例（亂唱很難湊到）
//   兩者加權平均，連續兩字佔三分之二。只看單字的話，「我、你、愛、的」這種常用字會讓亂唱也拿到高分
function lyricWithin(transcript, lyrics) {
  const t = Array.from(lyricNorm(transcript)).slice(0, 200);
  if (t.length < 4) return null;
  const L = Array.from(lyricNorm(lyrics)).slice(0, 4000);
  if (!L.length) return null;
  const w = Math.ceil(t.length * 1.5), step = Math.max(1, Math.floor(t.length / 3));
  let best = 0;
  for (let i = 0; i < L.length; i += step) {
    const seg = L.slice(i, i + w);
    const uni = lcsLen(t, seg) / t.length;
    const pairs = new Set();
    for (let k = 0; k + 1 < seg.length; k++) pairs.add(seg[k] + seg[k + 1]);
    let hit = 0;
    for (let k = 0; k + 1 < t.length; k++) if (pairs.has(t[k] + t[k + 1])) hit++;
    best = Math.max(best, (uni + (2 * hit) / (t.length - 1)) / 3);
    if (i + w >= L.length) break;
  }
  return best;
}
// ── 新的歌詞比對 ──
// 斷詞：中日韓文一個字一個 token，英文、數字一個單字一個 token
function lyricTokens(s) {
  const out = [];
  const re = /[぀-ヿ㐀-鿿豈-﫿가-힯]|[a-z0-9À-ɏ']+/g;
  const str = String(s || "").toLowerCase();
  let m;
  while ((m = re.exec(str))) out.push(m[0].replace(/'/g, ""));
  return out.filter(Boolean);
}
// ── 關鍵字接唱的歌詞索引：只存「相鄰兩個字」的雜湊（16 位元），看不出原本的歌詞 ──
function kwBigrams(tokens) {
  const out = [];
  for (let i = 0; i + 1 < tokens.length; i++) {
    const s = tokens[i] + "|" + tokens[i + 1];
    let h = 0x811c9dc5;
    for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 0x01000193) >>> 0; }
    out.push((h ^ (h >>> 16)) & 0xffff);
  }
  return out;
}
// 唱的內容和索引裡每首歌比：唱出來的雙字片段有多少比例在這首歌（含關鍵字的那幾句附近）裡
// entries = [{ key, set: Set<number> }]；回傳依比例排好的 [{ key, cov }]
function kwRank(transcript, entries, min) {
  const hs = Array.from(new Set(kwBigrams(lyricTokens(transcript))));
  if (hs.length < 4) return [];
  const out = [];
  for (const e of entries) {
    let hit = 0;
    for (const h of hs) if (e.set.has(h)) hit++;
    const cov = hit / hs.length;
    if (cov >= (min == null ? 0.3 : min)) out.push({ key: e.key, cov: Math.round(cov * 1000) / 1000 });
  }
  return out.sort((x, y) => y.cov - x.cov);
}
// 標出唱的內容裡「歌名的一部分」（連續兩個 token 以上），這些字不算證據
function titleMask(tokens, titles) {
  const mask = new Array(tokens.length).fill(false);
  for (const tt of titles || []) {
    const T = lyricTokens(tt);
    if (T.length < 2) continue;
    for (let i = 0; i < tokens.length; i++) {
      let best = 0;
      for (let j = 0; j < T.length; j++) {
        let k = 0;
        while (i + k < tokens.length && j + k < T.length && tokens[i + k] === T[j + k]) k++;
        if (k > best) best = k;
      }
      if (best >= 2) for (let k = 0; k < best; k++) mask[i + k] = true;
    }
  }
  return mask;
}
// 依序對上、而且是「連續兩個以上」一起對上的 token 才算分；w 是每個 token 的權重（歌名的字是 0）
function runMatch(t, w, seg, opt) {
  const minRun = (opt && opt.minRun) || 2, half = opt && opt.half;
  const n = t.length, m = seg.length;
  if (!n || !m) return 0;
  const pre = [0];
  for (let i = 0; i < n; i++) pre.push(pre[i] + w[i]);
  const dp = [], run = [];
  for (let i = 0; i <= n; i++) { dp.push(new Float64Array(m + 1)); run.push(new Uint16Array(m + 1)); }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      let best = Math.max(dp[i - 1][j], dp[i][j - 1]);
      if (t[i - 1] === seg[j - 1]) {
        const L = run[i - 1][j - 1] + 1;
        run[i][j] = L;
        for (let k = minRun; k <= Math.min(L, 40); k++) best = Math.max(best, dp[i - k][j - k] + (pre[i] - pre[i - k]) * (half && k < half ? 0.5 : 1));
      }
      dp[i][j] = best;
    }
  }
  return dp[n][m];
}
// 唱的內容（扣掉歌名）有多少比例是「真的歌詞、依序、連續對上」
//   回傳 { score, len（扣掉歌名後的長度）, matched, titleOnly（幾乎只唱了歌名）}
const LYRIC_MIN = { zh: 6, en: 4 };
function lyricScore(transcript, lyrics, titles, opt) {
  const t = lyricTokens(transcript).slice(0, 160);
  if (!t.length) return null;
  const L = lyricTokens(lyrics).slice(0, 5000);
  if (!L.length) return null;
  const mask = titleMask(t, titles);
  const w = mask.map((x) => (x ? 0 : 1));
  const len = w.reduce((a, b) => a + b, 0);
  const latin = t.filter((x) => /^[a-z0-9]/.test(x)).length > t.length / 2;
  const min = latin ? LYRIC_MIN.en : LYRIC_MIN.zh;
  if (len < min) return { score: 0, len, matched: 0, short: true, titleOnly: mask.some(Boolean) };
  const win = Math.ceil(t.length * 1.6) + 6, step = Math.max(2, Math.floor(t.length / 4));
  let best = 0;
  for (let i = 0; i < L.length; i += step) {
    best = Math.max(best, runMatch(t, w, L.slice(i, i + win), opt));
    if (i + win >= L.length) break;
  }
  return { score: Math.round((best / len) * 100) / 100, len, matched: best, short: false, titleOnly: false };
}
const STT_LANG = { en: "en-US", jp: "ja-JP", kr: "ko-KR", yue: "zh-HK" };

// 旋律曲線前處理：去掉無聲框、以中位數對齊調性、限制長度
function melodyPrep(contour, maxLen = 90) {
  if (!Array.isArray(contour)) return null;
  const v = contour.filter((x) => typeof x === "number" && isFinite(x) && x > 20 && x < 110);
  if (v.length < JUDGE.minVoiced) return null;
  // 去掉孤立的八度跳動：和前後鄰居都差超過 9 個半音的點改成鄰居平均
  const sm = v.slice();
  for (let i = 1; i < v.length - 1; i++) {
    if (Math.abs(v[i] - v[i - 1]) > 9 && Math.abs(v[i] - v[i + 1]) > 9) sm[i] = (v[i - 1] + v[i + 1]) / 2;
  }
  const sorted = sm.slice().sort((x, y) => x - y);
  const med = sorted[Math.floor(sorted.length / 2)];
  let arr = sm.map((x) => x - med);
  if (arr.length > maxLen) {
    const out = [];
    for (let i = 0; i < maxLen; i++) {
      const s = Math.floor((i * arr.length) / maxLen), e = Math.max(s + 1, Math.floor(((i + 1) * arr.length) / maxLen));
      const seg = arr.slice(s, e).sort((x, y) => x - y);
      out.push(seg[Math.floor(seg.length / 2)]);
    }
    arr = out;
  }
  return { arr, voiced: v.length };
}

function noteDist(a, b) {
  const d = Math.abs(a - b);
  return Math.min(d, Math.abs(d - 12) + 1, 4);
}

function subDtw(ua, r, off) {
  const n = ua.length, m = r.length;
  const INF = 1e9;
  let prev = new Array(m + 1).fill(INF);
  let prevLen = new Array(m + 1).fill(0);
  prev[0] = 0;
  let bestEnd = INF, bestLen = 1;
  for (let i = 1; i <= n; i++) {
    const cur = new Array(m + 1).fill(INF);
    const curLen = new Array(m + 1).fill(0);
    cur[0] = 0;
    const x = ua[i - 1] + off;
    for (let j = 1; j <= m; j++) {
      const c = noteDist(x, r[j - 1]);
      let best = prev[j - 1], bl = prevLen[j - 1];
      if (prev[j] + JUDGE.warpCost < best) { best = prev[j] + JUDGE.warpCost; bl = prevLen[j]; }
      if (cur[j - 1] + JUDGE.warpCost < best) { best = cur[j - 1] + JUDGE.warpCost; bl = curLen[j - 1]; }
      cur[j] = best + c;
      curLen[j] = bl + 1;
    }
    // 路徑長度至少要有參考旋律的七成，避免只對上很短一段
    if (curLen[m] >= m * 0.7 && cur[m] / curLen[m] < bestEnd / bestLen) { bestEnd = cur[m]; bestLen = curLen[m]; }
    prev = cur;
    prevLen = curLen;
  }
  return bestEnd >= INF ? Infinity : bestEnd / Math.max(1, bestLen);
}

// DTW：回傳 0～1 的相似度。ref = { arr, voiced }
function melodySim(userContour, ref) {
  const u = melodyPrep(userContour);
  const r = ref && Array.isArray(ref.arr) && ref.arr.length >= JUDGE.minVoiced && (ref.v >= 2 || ref.src === "admin") ? ref.arr : null;
  if (!u || !r) return null;
  // 子序列 DTW：參考旋律要完整對上，但玩家可以在前後多唱（例如先唱一遍提示歌詞）
  // 玩家多唱的部分會影響調性對齊，所以再試一組移調，取最好的結果
  let avg = Infinity;
  for (let off = -JUDGE.keySearch; off <= JUDGE.keySearch; off += 1) avg = Math.min(avg, subDtw(u.arr, r, off));
  if (!isFinite(avg)) return 0;
  let score = Math.max(0, 1 - avg / JUDGE.scale);
  // 唱得太短：有聲長度不到參考的四成就打折
  const ratio = u.voiced / Math.max(1, ref.voiced || r.length);
  if (ratio < 0.4) score *= ratio / 0.4;
  return Math.round(score * 100) / 100;
}

// 依時期門檻決定：pass、fail 或 vote
function verdict(phase, scores) {
  const cfg = JUDGE[phase];
  const L = scores.lyric, M = scores.melody, short = !!scores.short;
  const lPass = L != null && !short && L >= cfg.lyric, lNear = L != null && !short && L >= cfg.lyric - JUDGE.margin;
  const lBad = L != null && !short && !lNear; // 聽得到內容，但明顯不是這首歌的歌詞
  const mPass = M != null && M >= cfg.melody, mNear = M != null && M >= cfg.melody - JUDGE.marginMelody;
  if (L == null && M == null && !short) return "vote";
  if (cfg.mode === "any") {
    if (lPass) return "pass";
    if (mPass) return L == null ? "pass" : "vote"; // 有歌詞可以比、卻沒過：旋律再好也交給大家判斷
    if (short) return mNear || M == null ? "vote" : "fail";
    if (lNear || (mNear && !lBad)) return "vote";
    return "fail";
  }
  // 決賽：能比的都要過
  const lOk = L == null ? null : lPass, mOk = M == null ? null : mPass;
  if (short) return mNear || M == null ? "vote" : "fail";
  if ((lOk === null || lOk) && (mOk === null || mOk)) return "pass";
  if ((L == null || lNear) && (M == null || mNear)) return "vote";
  return "fail";
}

function melodyRef(contour) {
  const p = melodyPrep(contour);
  return p ? { arr: p.arr.map((x) => Math.round(x * 10) / 10), voiced: p.voiced, v: 2 } : null;
}


function pct(v, label) { return label + (v == null ? "未比對" : " " + Math.round(v * 100) + "%"); }

function demoSongs() {
  const out = [];
  const artists = ["示範歌手甲", "示範歌手乙", "示範歌手丙", "示範歌手丁", "示範歌手戊"];
  let id = 1;
  for (const a of artists) {
    for (let k = 1; k <= 5; k++) {
      out.push({
        id: "demo" + id++,
        title: a.replace("示範歌手", "") + "之歌" + k,
        artist: a,
        difficulty: ((k - 1) % 3) + 1,
        prompt: "（示範提示歌詞：" + a + " 第 " + k + " 首）",
        answer: "（示範答案歌詞：請接唱這一段）",
      });
    }
  }
  return out;
}

// 等大家載好原曲：開播前 check 毫秒檢查，還有人沒好就每次往後移 step，最多等 max；都好了再過 lead 開播。
// 同一個人連續 solo 首都載不到就不再為他換歌；連續換 row 首還是不行就照常播
const GATE = { check: 700, step: 1500, lead: 900, max: 9000, solo: 3, row: 4 };
// 開場時大家先把這款遊戲的圖片和字體載好：標題時間到了還有人沒載好，最多再等 LOAD_MAX；房主可以按「直接開始」不等
const LOAD_MAX = 20000;

// ───────── 電腦玩家的思考時間（毫秒：最短、最長）─────────
// 每款遊戲的電腦都用 room.think("…") 取時間，要調快調慢只改這裡。
const THINK = {
  board: [3200, 5400], // 桌遊的一個回合：花磚物語、璀璨寶石、演化論出牌
  fsPlay: [5000, 8000], // 風聲：輪到自己，想這回合怎麼走
  fsNext: [3600, 5600], // 風聲：同一回合裡接著出下一張
  fsPass: [4600, 6800], // 風聲：情報傳到面前，收不收
  fsReact: [2200, 3400], // 風聲：要不要截獲、調虎離山（要比「收不收」早決定）
  fsDeny: [2000, 3600], // 風聲：要不要識破（真人只有 6 秒可以識破，電腦也不能超過）
  card: [2600, 4400],  // 撲克牌、麻將出一張
  small: [1900, 2900], // 一個回合裡的小動作：餵一口食物、莊家補一張牌、麻將吃碰胡、立直後摸打
  idle: [1100, 1500],  // 真人這一段已經沒事可做（吃飽了、棄牌了），電腦彼此之間快一點，免得大家乾等
  hunt: [2800, 4200],  // 演化論獵捕
  pick: [4000, 9000],  // 大家同時選：選食物卡、挑角色
  plan: [7000, 15000], // 大家同時安排：十三支排牌、演化論一起出牌
};

// 房主可以選的速度：乘在上面的時間上。idle 不跟著變慢（那是真人已經沒事可做的時候）
const PACE = { fast: 0.6, normal: 1, slow: 1.6, deep: 2.4 };
// 等待室裡寫「這一款電腦每一步大約想幾秒」，用哪一種時間來算
const PACE_KIND = { azul: "board", splendor: "board", modernart: "board", boss: "board", mytrade: "board", fengsheng: "fsPlay", evolution: "small", blackjack: "small", tenhalf: "small" };

// ───────── 房間與遊戲引擎 ─────────
class Room {
  constructor(code, opts = {}) {
    this.code = code;
    this.useDemo = !!opts.demo;
    this.schedule = opts.schedule || ((ms, fn) => setTimeout(fn, ms));
    this.cancel = opts.cancel || ((h) => clearTimeout(h));
    this.onChange = opts.onChange || (() => {});
    this.now = opts.now || (() => Date.now());
    this.mode = opts.mode === "relay" || opts.mode === "guess" || Room.modes[opts.mode] ? opts.mode : "kill";
    this.settings = { questions: 10 };
    this.timerKind = null;
    this.onLearn = opts.onLearn || null;
    this.onFail = opts.onFail || null;
    this.thinkScale = opts.thinkScale == null ? 1 : Number(opts.thinkScale); // 測試站可以讓電腦想快一點
    this.clipSync = !!opts.clipSync; // 聽歌作答的題目：等大家的手機都載好原曲才開始播
    this.deadSongs = {}; // 這個房間裡放不出來的歌：{ 歌 id: 原因 }
    this.introMs = opts.introMs || null; // 開場標題停多久：(玩法) => 毫秒，沒給就直接開始
    this.lastResult = null;
    this.players = [];
    this.hostId = null;
    this.status = "lobby";
    this.log = [];
    this.logSeq = 0;
    this.timer = null;
    this.timerSeq = 0;
    this.timerEndsAt = null;
    this.banner = null;
    this.lastActive = this.now();
    this.resetGame();
  }

  resetGame() {
    this.deck = [];
    this.discardPile = [];
    this.turnIdx = 0;
    this.round = 1;
    this.phase = "warm";
    this.stage = "play";
    this.pending = null;
    this.songs = [];
    this.usedSongIds = new Set();
    this.winnerId = null;
    this.scores = {};
    this.streak = {};
    this.qIdx = 0;
    this.qTotal = 0;
    this.ms = null; // 派對玩法自己的狀態
    this.gid = ""; // 這一局的代號：畫面用它分辨「換了一局」，清掉上一局留下的選取與記號
    this.laters = [];
    this.gate = null;
    this.deaf = {};
    this.swapRow = 0;
    this.preSid = null;
    this.waitOff = null;
    this.intro = null;
    this.clearTimer();
  }

  // ── 玩家 ──
  player(id) { return this.players.find((p) => p.id === id); }
  alive() { return this.players.filter((p) => p.alive); }
  current() { return this.players[this.turnIdx]; }
  addLog(text) {
    this.log.push({ seq: ++this.logSeq, text });
    if (this.log.length > 60) this.log.shift();
  }

  addPlayer(name, id, av) {
    name = String(name || "").trim().slice(0, 12);
    if (!name) fail("請輸入暱稱");
    if (this.status !== "lobby") fail("遊戲已經開始，無法加入新玩家");
    if (this.players.some((p) => p.name === name)) fail("這個暱稱已經有人用了");
    if (this.players.length >= 8) fail("房間已滿（最多八人）");
    const p = { id: id || rid(8), name, seat: this.players.length, hp: MAX_HP, hand: [], alive: true, connected: true, av: av || "" };
    this.players.push(p);
    if (!this.hostId) this.hostId = p.id;
    this.addLog(name + " 加入房間");
    return p;
  }

  // 玩家頭像（代號清單在 hall/avatars.js）：等待室裡可以換，同一間房不重複
  setAvatar(pid, av) {
    const p = this.player(pid), who = this.players.filter((x) => x.id !== pid && x.av === av)[0];
    if (!p || typeof av !== "string" || !/^[a-z]{2}-[a-z0-9]{1,12}$/.test(av)) return;
    if (this.status !== "lobby") fail("遊戲開始後不能換頭像");
    if (who) fail("「" + who.name + "」已經選了這個頭像，請換一個");
    p.av = av;
  }

  removePlayer(byId, pid) {
    if (this.status !== "lobby" && this.status !== "intro") fail("遊戲進行中無法移除玩家");
    if (byId !== pid && byId !== this.hostId) fail("只有房主可以移除其他玩家");
    const p = this.player(pid);
    if (!p) return;
    this.players = this.players.filter((x) => x.id !== pid);
    this.players.forEach((x, i) => (x.seat = i));
    if (this.hostId === pid) this.hostId = this.players[0] ? this.players[0].id : null;
    this.addLog(p.name + " 離開房間");
  }

  // ── 開局 ──
  start(byId, librarySongs) {
    if (this.status !== "lobby") fail("遊戲已經開始");
    if (byId !== this.hostId) fail("只有房主可以開始遊戲");
    const M = Room.modes[this.mode];
    const minP = M ? M.minPlayers : this.mode === "kill" ? 2 : 1;
    if (this.players.length < minP) fail("這個玩法至少需要 " + minP + " 位玩家");
    const ms = this.introMs ? this.introMs(this.mode) : 0;
    if (!ms) return this.launch(librarySongs);
    // 先用分身試開一次：人數不對、歌太少這類問題馬上告訴房主，不用等標題跑完才發現
    const dry = new Room(this.code, { mode: this.mode, demo: this.useDemo, now: this.now, schedule: () => 0, cancel: () => {} });
    dry.settings = JSON.parse(JSON.stringify(this.settings));
    dry.players = this.players.map((p) => ({ ...p, hand: [] }));
    dry.hostId = this.hostId;
    dry.trial = true; // 只是試開；產生題目很花時間的遊戲，可以把結果留給正式開局用
    dry.launch(librarySongs);
    const b = dry.banner || {};
    this.resetGame();
    this.gid = rid(6);
    this.songs = librarySongs || [];
    this.status = "intro";
    this.log = [];
    this.intro = { ready: {}, load: {}, text: b.text || "", sub: b.sub || "", until: this.now() + ms + LOAD_MAX };
    this.setTimer(ms, "intro");
  }
  // 開場標題：大家都按「準備好了」，或房主按「直接開始」，就剩 3 秒倒數
  introReady(pid) {
    if (this.status !== "intro") return;
    if (!this.player(pid)) fail("找不到玩家");
    this.intro.ready[pid] = true;
    if (this.players.every((p) => p.connected === false || this.intro.ready[p.id]) && !this.introLoading().length) this.introSoon();
  }
  // 載入進度（0～100）。舊版網頁不會回報，就不等他
  introLoad(pid, pct) {
    if (this.status !== "intro" || !this.player(pid)) return;
    const I = this.intro;
    if (!I.load) I.load = {};
    I.load[pid] = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    if (I.load[pid] < 100 || this.introLoading().length) return;
    if (I.wait || this.players.every((p) => p.connected === false || I.ready[p.id])) this.introSoon();
  }
  introLoading() {
    const I = this.intro;
    if (!I || !I.load || I.force) return [];
    return this.players.filter((p) => p.connected !== false && !p.left && I.load[p.id] != null && I.load[p.id] < 100);
  }
  introGo(byId) {
    if (byId !== this.hostId) fail("只有房主可以立即開始");
    if (this.status === "intro") { this.intro.force = true; this.introSoon(); }
  }
  introSoon() { if (this.timerEndsAt - this.now() > 3000) this.setTimer(3000, "intro"); }
  introEnd() {
    // 標題時間到了，還有人在載入：每秒看一次，最多等到 until
    if (this.introLoading().length && this.now() < (this.intro.until || 0)) { this.intro.wait = true; this.setTimer(1000, "intro"); return; }
    const songs = this.songs, before = this.banner;
    try { this.launch(songs); } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      this.addLog("沒辦法開始：" + e.message);
      if (this.onFail) this.onFail("沒辦法開始：" + e.message);
      return;
    }
    this.banner = before; // 標題和說明剛剛已經看過，不要再跳一次蓋住畫面
  }
  // 真正開局。開不起來（歌太少、人數不對）就退回等待室，不會卡在半開的狀態
  launch(librarySongs) {
    try { return this.deal(librarySongs); } catch (e) {
      this.resetGame();
      this.status = "lobby";
      throw e;
    }
  }
  deal(librarySongs) {
    const M = Room.modes[this.mode];
    const minP = M ? M.minPlayers : this.mode === "kill" ? 2 : 1;
    if (this.players.length < minP) fail("這個玩法至少需要 " + minP + " 位玩家");
    if (M && !(typeof M.needsSongs === "function" ? M.needsSongs(this) : M.needsSongs)) {
      this.resetGame();
      this.gid = rid(6);
      this.status = "playing";
      this.log = [];
      this.ms = {};
      return M.start(this);
    }
    const songs = this.useDemo ? demoSongs() : (librarySongs || []).map((s) => ({ ...s, id: String(s.id) }));
    if (songs.length < 5) fail("曲庫至少需要五首歌（目前 " + songs.length + " 首）。可以先勾選示範曲庫試玩");
    this.resetGame();
    this.gid = rid(6);
    this.songs = songs;
    if (M) {
      this.status = "playing";
      this.log = [];
      this.ms = {};
      return M.start(this);
    }
    if (this.mode !== "kill") return this.startRelay();
    const deck = [];
    let n = 1;
    for (const [type, count] of Object.entries(CARD_COUNTS)) for (let i = 0; i < count; i++) deck.push({ id: "c" + n++, type });
    this.deck = shuffle(deck);
    shuffle(this.players);
    this.players.forEach((p, i) => { p.seat = i; p.hp = MAX_HP; p.hand = []; p.alive = true; });
    for (const p of this.players) this.draw(p, START_HAND);
    this.status = "playing";
    this.log = [];
    this.addLog("遊戲開始。座位順序：" + this.players.map((p) => p.name).join(" → "));
    this.banner = { seq: (this.banner ? this.banner.seq : 0) + 1, text: "暖身期", sub: "旋律或歌詞任一項過關即算唱對" };
    this.turnIdx = 0;
    this.startTurn();
  }

  // 等待室裡，非房主可以對遊戲櫃裡的遊戲「許願」，房主看得到
  wish(pid, mode) {
    if (this.status !== "lobby") fail("遊戲進行中不能許願");
    const w = Object.assign({}, this.settings.wishes || {});
    if (w[pid] === mode || !mode) delete w[pid]; else w[pid] = mode;
    this.settings.wishes = w;
  }

  restart(byId) {
    if (byId !== this.hostId) fail("只有房主可以重新開局");
    if (this.status !== "ended") fail("遊戲尚未結束");
    this.backToLobby("已返回房間，房主可以重新開局");
  }
  // 房主中途結束這一局（有人離開、卡住時的出口）
  abort(byId) {
    if (byId !== this.hostId) fail("只有房主可以結束本局");
    if (this.status !== "playing" && this.status !== "intro") fail("遊戲未在進行中");
    this.backToLobby("房主已結束本局，所有玩家返回房間");
  }
  backToLobby(text) {
    this.resetGame();
    this.status = "lobby";
    // 遊戲中途按了「離開房間」的人，這時才真的移出名單
    this.players = this.players.filter((p) => !p.left);
    this.players.forEach((p, i) => { p.seat = i; p.hp = MAX_HP; p.hand = []; p.alive = true; });
    this.addLog(text);
  }
  // 遊戲中途離開：座位先留著，同一台手機輸入房號就能回來
  leaveMid(pid) {
    const p = this.player(pid);
    if (!p || p.left) return;
    p.left = true;
    p.connected = false;
    this.addLog(p.name + " 已離開房間（輸入房號即可返回）");
    const M = Room.modes[this.mode];
    if (M && M.left && this.status === "playing") M.left(this, pid);
  }

  // ── 音樂殺沒有回合倒數：等的人離線了就自動幫他過，避免整局停住 ──
  waitingFor() {
    if (this.mode !== "kill" || this.status !== "playing" || this.timerKind) return null;
    const pd = this.pending;
    if (!pd) return this.current().id;
    if (pd.kind === "music") return pd.target;
    if (pd.kind === "duel" || pd.kind === "singer") return pd.turn;
    return null;
  }
  skipOffline(graceMs) {
    const id = this.waitingFor(), p = id && this.player(id);
    if (!p || p.connected !== false) { this.waitOff = null; return false; }
    if (!this.waitOff || this.waitOff.id !== id) this.waitOff = { id, at: this.now() };
    if (!p.left && this.now() - this.waitOff.at < graceMs) return false;
    this.waitOff = null;
    const pd = this.pending;
    if (pd) {
      this.addLog(p.name + " 已離線，由系統自動回應");
      if (pd.kind === "music" && pd.step === "respond") {
        if (this.hasType(p, "dodge")) this.act(id, "dodge");
        else this.endInteraction(p);
      } else this.act(id, "giveup");
      return true;
    }
    this.addLog(p.name + " 已離線，由系統自動結束回合");
    if (this.stage === "play") this.endPlay(id);
    if (this.status === "playing" && this.stage === "discard" && this.current().id === id) this.discard(id, p.hand.slice(0, p.hand.length - p.hp).map((c) => c.id));
    return true;
  }

  draw(p, n) {
    for (let i = 0; i < n; i++) {
      if (!this.deck.length) {
        if (!this.discardPile.length) break;
        this.deck = shuffle(this.discardPile);
        this.discardPile = [];
        this.addLog("牌堆已用完，將棄牌堆洗回牌堆");
      }
      p.hand.push(this.deck.pop());
    }
  }

  takeCard(p, cardId) {
    const i = p.hand.findIndex((c) => c.id === cardId);
    if (i < 0) fail("你的手牌中沒有這張牌");
    const [c] = p.hand.splice(i, 1);
    this.discardPile.push(c);
    return c;
  }
  takeType(p, type) {
    const c = p.hand.find((x) => x.type === type);
    if (!c) fail("手牌中沒有" + CARD_NAMES[type]);
    return this.takeCard(p, c.id);
  }
  hasType(p, type) { return p.hand.some((c) => c.type === type); }

  // ── 回合 ──
  startTurn() {
    const p = this.current();
    this.stage = "play";
    this.draw(p, DRAW_N);
    this.addLog("輪到 " + p.name + "（第 " + this.round + " 輪），抽取 2 張牌");
  }

  nextTurn() {
    if (this.status !== "playing") return;
    const len = this.players.length;
    let i = this.turnIdx;
    for (let k = 0; k < len; k++) {
      i = (i + 1) % len;
      if (this.players[i].alive) break;
    }
    if (i <= this.turnIdx) this.round++; // 繞過最後一個座位，視為新的一輪
    this.turnIdx = i;
    this.updatePhase();
    this.startTurn();
  }

  updatePhase() {
    let target = this.round >= FINAL_ROUND ? "final" : this.round >= HEAT_ROUND ? "heat" : "warm";
    if (target === "warm" && this.players.some((p) => !p.alive)) target = "heat";
    if (PHASES[target].rank > PHASES[this.phase].rank) {
      this.phase = target;
      const sub = target === "final" ? "旋律與歌詞兩項都須過關" : "比對門檻提高，作答時間縮短";
      this.banner = { seq: (this.banner ? this.banner.seq : 0) + 1, text: PHASES[target].name, sub };
      this.addLog("進入" + PHASES[target].name + "！");
    }
  }

  requireTurn(pid) {
    if (this.status !== "playing") fail("遊戲尚未開始");
    if (this.current().id !== pid) fail("尚未輪到你");
    if (this.pending) fail("請先完成目前的互動");
  }

  play(pid, cardId, targetId) {
    this.requireTurn(pid);
    if (this.stage !== "play") fail("目前為棄牌階段");
    const p = this.player(pid);
    const card = p.hand.find((c) => c.id === cardId);
    if (!card) fail("你的手牌中沒有這張牌");
    if (card.type === "dodge") fail("閃只能在被音樂卡指定時使用");
    if (card.type === "peach") {
      if (p.hp >= MAX_HP) fail("血量已滿，無法使用桃");
      this.takeCard(p, cardId);
      p.hp++;
      this.addLog(p.name + " 使用桃，回復 1 點血量（剩餘 " + p.hp + " 點）");
      return;
    }
    const t = this.player(targetId);
    if (!t || !t.alive || t.id === pid) fail("請選擇一位存活的對手");
    if (card.type === "singer") {
      const artists = this.singerArtists();
      if (!artists.length) fail("曲庫中沒有收錄三首以上歌曲的歌手，無法使用歌手對決");
      this.takeCard(p, cardId);
      const artist = pick(artists);
      const total = this.artistSongs(artist).length;
      this.pending = { kind: "singer", from: pid, target: t.id, turn: t.id, artist, total, usedTitles: [], step: "name" };
      this.addLog(p.name + " 對 " + t.name + " 發動歌手對決：" + artist + "（曲庫共 " + total + " 首）");
      return;
    }
    this.takeCard(p, cardId);
    if (card.type === "music") {
      this.pending = { kind: "music", from: pid, target: t.id, step: "respond" };
      this.addLog(p.name + " 對 " + t.name + " 打出音樂卡");
    } else if (card.type === "duel") {
      this.pending = { kind: "duel", from: pid, target: t.id, turn: t.id, step: "pick", options: this.pickSongs(5), used: [] };
      this.addLog(p.name + " 對 " + t.name + " 發動兩軍對決");
    } else if (card.type === "grab") {
      this.pending = { kind: "grab", from: pid, target: t.id, step: "grab", options: this.pickSongs(5) };
      this.addLog(p.name + " 對 " + t.name + " 發動搶歌");
      this.setTimer(GRAB_SEC * 1000, "grab");
    }
  }

  endPlay(pid) {
    this.requireTurn(pid);
    if (this.stage !== "play") fail("目前為棄牌階段");
    const p = this.player(pid);
    if (p.hand.length > p.hp) {
      this.stage = "discard";
      this.addLog(p.name + " 須棄置 " + (p.hand.length - p.hp) + " 張牌");
    } else {
      this.nextTurn();
    }
  }

  discard(pid, ids) {
    this.requireTurn(pid);
    if (this.stage !== "discard") fail("目前不是棄牌階段");
    const p = this.player(pid);
    const need = p.hand.length - p.hp;
    ids = Array.from(new Set(ids || []));
    if (ids.length !== need) fail("請選擇 " + need + " 張牌棄置");
    for (const id of ids) if (!p.hand.some((c) => c.id === id)) fail("你的手牌中沒有這張牌");
    for (const id of ids) this.takeCard(p, id);
    this.addLog(p.name + " 棄置 " + need + " 張牌");
    this.nextTurn();
  }

  // ── 曲庫抽歌 ──
  pickSongs(n) {
    const chosen = [];
    const diffs = PHASES[this.phase].diffs;
    const unusedPool = () => this.songs.filter((s) => !this.usedSongIds.has(s.id) && !chosen.includes(s));
    for (let k = 0; k < n; k++) {
      const d = pick(diffs);
      let pool = unusedPool().filter((s) => Number(s.difficulty) === d);
      if (!pool.length) pool = unusedPool();
      if (!pool.length) {
        this.usedSongIds.clear();
        pool = unusedPool();
      }
      if (!pool.length) break;
      chosen.push(pick(pool));
    }
    return chosen;
  }
  artistSongs(artist) {
    const seen = new Set();
    return this.songs.filter((s) => {
      if (s.artist !== artist) return false;
      const k = norm(s.title);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  singerArtists() {
    const artists = Array.from(new Set(this.songs.map((s) => s.artist)));
    return artists.filter((a) => this.artistSongs(a).length >= 3);
  }

  // ── 計時器 ──
  // startAt：畫面上的倒數從什麼時候開始（有原曲片段時，從片段開始播算起）
  setTimer(ms, kind, startAt) {
    this.clearTimer();
    const seq = this.timerSeq;
    this.timerKind = kind;
    this.timerEndsAt = this.now() + ms;
    this.timerStartsAt = startAt || this.now();
    this.timer = this.schedule(ms, () => {
      if (seq !== this.timerSeq) return;
      this.timer = null;
      this.timerEndsAt = null;
      this.timerKind = null;
      try { this.fireTimer(kind); } catch (e) { if (!(e instanceof GameError)) console.error(e); }
      this.onChange(this);
    });
  }
  clearTimer() {
    if (this.timer) this.cancel(this.timer);
    this.timer = null;
    this.timerSeq++;
    this.timerEndsAt = null;
    this.timerStartsAt = null;
    this.timerKind = null;
  }
  // 計時器到時的處理（用名稱分派，房主交接後才能重新排程）
  fireTimer(kind) {
    if (kind === "intro") { if (this.status === "intro") this.introEnd(); return; }
    if (Room.modes[this.mode]) { if (this.status === "playing") Room.modes[this.mode].timer(this, kind); return; }
    const pd = this.pending;
    if (kind === "grab") {
      if (pd && pd.kind === "grab" && pd.step === "grab") { this.addLog("無人搶歌，搶歌結束"); this.endInteraction(null); }
    } else if (kind === "sing") this.beginVote();
    else if (kind === "vote") this.tally();
    else if (kind === "dying") { if (pd && pd.kind === "dying") this.act(pd.order[pd.idx], "pass"); }
    else if (kind === "listen") { if (pd && pd.kind === "relay" && pd.step === "listen") this.openGrab(RELAY_GRAB_SEC); }
    else if (kind === "rgrab") { if (pd && pd.kind === "relay" && pd.step === "grab") { this.addLog("無人搶唱"); this.reveal(); } }
    else if (kind === "reveal") { if (pd && (pd.kind === "relay" || pd.kind === "guess") && pd.step === "reveal") this.nextQuestion(); }
    else if (kind === "gtime") { if (pd && pd.kind === "guess" && pd.step === "answer") this.guessReveal(); }
  }
  // 回合倒數以外的小排程（公布提示、開放四選一、結算按鈴）：記在存檔裡，房主換人後才接得下去
  think(kind) {
    const r = THINK[kind] || THINK.card, p = this.pace();
    return Math.round((r[0] + Math.random() * (r[1] - r[0])) * (kind === "idle" ? Math.max(0.8, Math.min(1, p)) : p) * this.thinkScale);
  }
  pace() { return PACE[this.settings.botPace] || 1; }
  // 房主選電腦的思考時間：玩到一半也能改，正在想的那一步也跟著變快或變慢
  setPace(v) {
    if (!Object.prototype.hasOwnProperty.call(PACE, v)) fail("沒有這種速度");
    const before = this.pace();
    this.settings.botPace = v;
    if (this.status === "playing" && /bot/.test(this.timerKind || "") && this.timerEndsAt && !(this.ms && this.ms.waiting)) this.setTimer(Math.max(400, Math.round((this.timerEndsAt - this.now()) * this.pace() / before)), this.timerKind, this.timerStartsAt);
  }
  paceView() {
    const r = THINK[PACE_KIND[this.mode] || "card"], p = this.pace(), ms = this.ms;
    return { v: PACE[this.settings.botPace] ? this.settings.botPace : "normal", lo: Math.max(1, Math.round(r[0] * p / 1000)), hi: Math.round(r[1] * p / 1000),
      on: this.status === "playing" && !!ms && (Object.keys(ms.botNames || {}).length > 0 || (!!ms.botNames && ms.mode === "cpu")) };
  }
  later(ms, kind, data) {
    const it = { at: this.now() + ms, kind, data: data === undefined ? null : data, gid: this.gid };
    this.laters.push(it);
    this.armLater(it);
  }
  armLater(it) {
    this.schedule(Math.max(0, it.at - this.now()), () => {
      const i = this.laters.indexOf(it);
      if (i < 0 || it.gid !== this.gid) return;
      this.laters.splice(i, 1);
      if (it.kind === "clipgate") { if (this.status === "playing" && this.gateCheck(it.data)) this.onChange(this); return; }
      const M = Room.modes[this.mode];
      if (this.status !== "playing" || !M || !M.later) return;
      try { M.later(this, it.kind, it.data); } catch (e) { if (!(e instanceof GameError)) console.error(e); }
      this.onChange(this);
    });
  }
  // ── 聽原曲作答的題目：大家的手機都載好了才開始播 ──
  // 每支手機載好原曲會回報；還有人沒載好就先不開始（倒數也一起往後移），最多等 GATE.max。
  // 有人載不到（歌檔不見、他那個地區不能聽…）就換一首，不算任何人錯過。
  // 玩法要提供 clipStep(room)：正在聽歌作答時回傳 { sid, clip, move(毫秒), swap() }，其他時候回傳 null
  clipStep() {
    const M = Room.modes[this.mode];
    if (M) return M.clipStep && this.ms ? M.clipStep(this) : null;
    const pd = this.pending;
    if (!pd || !pd.clip || !((pd.kind === "guess" && pd.step === "answer") || (pd.kind === "relay" && pd.step === "listen"))) return null;
    return {
      sid: pd.song.id, clip: pd.clip, locked: !!(pd.answers && Object.keys(pd.answers).length),
      move: (d) => { if (pd.openAt) pd.openAt += d; },
      swap: () => { this.qIdx--; this.pending = null; this.nextQuestion(); },
    };
  }
  openGate() {
    this.gate = null;
    if (!this.clipSync || this.status !== "playing") return;
    const c = this.clipStep();
    if (!c || !c.clip) return;
    this.gateN = (this.gateN || 0) + 1;
    this.gate = { id: this.gid + "-" + this.gateN + "-" + rid(3), sid: c.sid, ok: {}, bad: {}, wait: false, done: false, by: this.now() + GATE.max };
    this.later(Math.max(0, c.clip.at - this.now() - GATE.check), "clipgate", this.gate.id);
  }
  gatePeople() { return this.players.filter((p) => p.connected !== false && !p.left); }
  gateWaiting() {
    const g = this.gate;
    // 連續兩首都沒回報的人（畫面停在舊版、手機收起來了）先不等他，他一回報就恢復
    return this.gatePeople().filter((p) => !g.ok[p.id] && !g.bad[p.id] && ((this.deaf[p.id] || {}).miss || 0) < 2);
  }
  gateMove(c, d) {
    c.clip.at += d;
    c.move(d);
    if (this.timerKind && this.timerEndsAt) this.setTimer(Math.max(0, this.timerEndsAt - this.now() + d), this.timerKind, c.clip.at);
  }
  gateCheck(id) {
    const g = this.gate, c = g && g.id === id && !g.done ? this.clipStep() : null;
    if (!c || c.sid !== g.sid) return false;
    if (this.gateBad(c)) return true;
    const w = this.gateWaiting();
    if (w.length && this.now() < g.by) {
      g.wait = true;
      this.gateMove(c, GATE.step);
      this.later(GATE.step, "clipgate", g.id);
      return true;
    }
    g.done = true;
    for (const p of w) { const x = this.deaf[p.id] || (this.deaf[p.id] = { miss: 0, bad: 0 }); x.miss++; }
    if (!Object.keys(g.bad).length) this.swapRow = 0;
    return g.wait;
  }
  // 有人載不到：要不要換一首
  gateBad(c) {
    const g = this.gate, bad = Object.keys(g.bad), all = this.gatePeople();
    if (!bad.length || c.locked || this.swapRow >= GATE.row) return false;
    // 連續好幾首都只有同一個人載不到，是他的網路或手機有狀況，不要讓大家一直換歌
    const fresh = bad.filter((id) => ((this.deaf[id] || {}).bad || 0) < GATE.solo);
    if (!fresh.length && bad.length < all.length) return false;
    if (g.done && bad.length * 2 < all.length) return false; // 已經開始播了：至少一半的人沒聲音才換
    for (const id of bad) { const x = this.deaf[id] || (this.deaf[id] = { miss: 0, bad: 0 }); x.bad++; }
    this.swapRow++;
    this.markDead(g.sid, g.bad[bad[0]]);
    this.gate = null;
    c.swap();
    return true;
  }
  markDead(sid, why) {
    const s = this.songs.find((x) => x.id === sid);
    this.deadSongs[sid] = why || "net";
    if (s) this.addLog("〈" + s.title + "〉的原曲無法播放，換一首（不算錯過）");
    // Deezer 的試聽有地區限制：有人的地區不能聽，這個房間就都不要再用 Deezer 的歌
    if (!s || why !== "gone" || String(s.preview).indexOf("dz:") !== 0 || this.noDz) return;
    const isDz = (x) => String(x.preview).indexOf("dz:") === 0;
    if (this.songs.filter((x) => x.preview && !isDz(x)).length < 20) return;
    this.noDz = true;
    const M = Room.modes[this.mode];
    for (const x of this.songs) {
      if (!isDz(x) || x.id === sid) continue;
      this.deadSongs[x.id] = "dz";
      if (M) { if (M.dropSong && this.ms) M.dropSong(this, x.id); } else this.usedSongIds.add(x.id);
    }
  }
  // 手機回報：原曲載好了沒。回傳 true 代表畫面有變、要通知大家
  clipReport(pid, d) {
    if (this.status !== "playing" || !this.player(pid)) return false;
    // 下一首歌（大家先偷偷下載）確定放不出來：還沒輪到就先換掉
    if (d.nx) {
      const M = Room.modes[this.mode], sid = String(d.nx);
      if (d.ok || sid !== this.nextSid() || ((this.deaf[pid] || {}).bad || 0) >= GATE.solo) return false;
      const x = this.deaf[pid] || (this.deaf[pid] = { miss: 0, bad: 0 }); x.bad++;
      this.markDead(sid, String(d.why || "gone").slice(0, 12));
      if (M) { if (M.dropSong) M.dropSong(this, sid); } else { this.usedSongIds.add(sid); this.preSid = null; this.preSid = (this.chooseSong() || {}).id || null; }
      return true;
    }
    const g = this.gate;
    if (!g || String(d.id) !== g.id) return false;
    const c = this.clipStep();
    if (!c || c.sid !== g.sid) return false;
    const x = this.deaf[pid] || (this.deaf[pid] = { miss: 0, bad: 0 });
    x.miss = 0;
    if (d.ok) { g.ok[pid] = 1; delete g.bad[pid]; x.bad = 0; }
    else { g.bad[pid] = String(d.why || "net").slice(0, 12); delete g.ok[pid]; if (this.gateBad(c)) return true; }
    if (g.done || !g.wait || this.gateWaiting().length) return g.wait && !g.done;
    // 剛剛在等的人都好了：馬上開始，不用等滿
    g.done = true;
    if (!Object.keys(g.bad).length) this.swapRow = 0;
    this.gateMove(c, this.now() + GATE.lead - c.clip.at);
    return true;
  }
  // 下一首要放的歌：讓大家的手機先下載好
  nextSid() {
    if (this.status !== "playing") return null;
    const M = Room.modes[this.mode];
    return (M ? (M.nextSid && this.ms ? M.nextSid(this) : null) : this.preSid) || null;
  }
  gateView() {
    const g = this.gate, nx = this.clipSync ? this.nextSid() : null, s = nx && this.songs.find((x) => x.id === nx);
    if (!g && !s) return null;
    const on = g && this.clipStep();
    return { id: on ? g.id : null, wait: on && g.wait && !g.done ? this.gateWaiting().map((p) => p.id) : [], nx: s && s.preview ? nx : null, nu: s && s.preview ? s.preview : null };
  }
  rearm() {
    if (this.timerKind && this.timerEndsAt) {
      const kind = this.timerKind;
      this.setTimer(Math.max(0, this.timerEndsAt - this.now()), kind, this.timerStartsAt);
    }
  }

  // ── 公布答案時播原曲 ──
  // how = "after"：從提示停下的地方接著播（接歌、音樂殺）；"around"：播剛剛那段再多一點（猜歌）
  playAnswer(song, how) {
    if (!song || !song.preview || !(Number(song.stopAt) > 0)) return false;
    const s = Number(song.stopAt);
    let from, to;
    if (how === "after") { from = Math.min(s, 21.5); to = Math.min(29.5, from + 8); }
    else { to = Math.min(29.5, s + 3); from = Math.max(0, to - 9); }
    this.answerClip = { at: this.now() + 800, from, to, url: song.preview, sid: song.id, seq: ((this.answerClip && this.answerClip.seq) || 0) + 1 };
    return true;
  }

  // ── 演唱與投票 ──
  clipFor(song) {
    if (!song || !song.preview || song.stopAt == null || !(Number(song.stopAt) > 0)) return null;
    const to = Number(song.stopAt);
    return { at: this.now() + CLIP_LEAD_MS, from: Math.max(0, to - CLIP_SEC), to, url: song.preview };
  }
  beginSing(singerId, song, noPrompt, noClip) {
    const pd = this.pending;
    pd.step = "sing";
    pd.sing = { singerId, song, noPrompt: !!noPrompt };
    pd.votes = {};
    this.usedSongIds.add(song.id);
    let extra = 0;
    if (!noPrompt && !noClip) {
      const clip = this.clipFor(song);
      if (clip) { pd.sing.clip = clip; extra = CLIP_LEAD_MS + (clip.to - clip.from) * 1000; }
    }
    this.addLog(this.player(singerId).name + (this.mode === "relay" ? " 開始接唱" : " 開始唱〈" + song.title + "〉"));
    const sec = PHASES[this.phase].answerSec + SING_GRACE_SEC;
    this.setTimer(sec * 1000 + extra, "sing", pd.sing.clip ? pd.sing.clip.at : null);
  }

  beginVote() {
    const pd = this.pending;
    if (!pd || pd.step !== "sing") return;
    pd.step = "vote";
    pd.votes = {};
    pd.sawAnswer = true;
    // 投票時播出原曲接下去的那段，大家比較好判斷
    if (!pd.ansPlayed && pd.sing) { pd.ansPlayed = true; this.playAnswer(pd.sing.song, "after"); }
    pd.voters = this.alive().filter((p) => p.id !== pd.sing.singerId && p.connected !== false).map((p) => p.id);
    if (!pd.voters.length) return this.tally();
    this.setTimer(VOTE_SEC * 1000, "vote");
  }

  tally() {
    const pd = this.pending;
    if (!pd || pd.step !== "vote") return;
    const vals = Object.values(pd.votes);
    const yes = vals.filter((v) => v).length;
    const no = vals.length - yes;
    // 沒有其他人可以投票（單人練習）才直接算過；有人可以投卻沒人投，算沒過
    const ok = !pd.voters.length ? true : yes > no || (yes === no && yes > 0);
    this.addLog("投票結果：唱對 " + yes + " 票、唱錯 " + no + " 票 → " + (ok ? "判定唱對" : "判定唱錯"));
    this.setResult(ok ? "pass" : "fail", "vote");
    this.resolveSing(ok);
  }

  setResult(v, by) {
    const pd = this.pending;
    if (!pd.ansPlayed && pd.sing) { pd.ansPlayed = true; this.playAnswer(pd.sing.song, "after"); }
    const sc = pd.scores || {};
    this.lastResult = {
      seq: (this.lastResult ? this.lastResult.seq : 0) + 1,
      singerId: pd.sing.singerId,
      title: pd.sing.song.title,
      lyric: sc.lyric == null ? null : sc.lyric,
      melody: sc.melody == null ? null : sc.melody,
      note: sc.note || "",
      verdict: v,
      by,
    };
  }

  // 自動判定：玩家瀏覽器送來旋律曲線與語音辨識文字
  autoJudge(an) {
    const pd = this.pending;
    const song = pd.sing.song;
    const contour = Array.isArray(an.contour) ? an.contour.slice(0, 2000).map((x) => (typeof x === "number" && isFinite(x) ? x : null)) : [];
    const transcript = an.stt && typeof an.transcript === "string" ? an.transcript.slice(0, 500) : null;
    const singerKind = pd.kind === "singer";
    let lyric = null, melody = null, short = false, note = "";
    if (transcript !== null) {
      const titles = [song.title].concat(song.alts || []);
      let r = null;
      if (singerKind) {
        const ref = song.lyricsAll || this.songs.filter((s) => s.artist === song.artist && norm(s.title) === norm(song.title)).map((s) => (s.prompt || "") + "\n" + (s.answer || "")).join("\n");
        r = lyricTokens(ref).length ? lyricScore(transcript, ref, titles, JUDGE.lyricOpt) : null;
      } else if (song.answer) {
        r = lyricScore(transcript, song.answer + "\n" + (song.lyricsAll || ""), titles.concat(song.prompt ? [song.prompt] : []), JUDGE.lyricOpt);
      } else if (song.lyricsAll) {
        r = lyricScore(transcript, song.lyricsAll, titles, JUDGE.lyricOpt);
      }
      if (r) {
        lyric = r.score; short = !!r.short;
        if (r.short) note = r.titleOnly ? "只聽到歌名" : "聽到的歌詞太少";
      }
    }
    if (!singerKind && song.melody) melody = melodySim(contour, song.melody);
    pd.scores = { lyric, melody, transcript, short, note };
    pd.contour = contour;
    let v = verdict(this.phase, { lyric, melody, short });
    if (singerKind && v === "fail") v = "vote";
    const label = { pass: "判定唱對", fail: "判定唱錯", vote: "接近門檻，交由投票判定" }[v];
    this.addLog("自動比對：" + (short ? "歌詞（" + note + "）" : pct(lyric, "歌詞")) + "、" + pct(melody, "旋律") + " → " + label);
    if (v === "vote") return this.beginVote();
    this.setResult(v, "auto");
    // 只有歌詞也確定過關時，才把這次的旋律存成參考，避免把亂唱的旋律存起來
    if (v === "pass" && lyric != null && !short && lyric >= JUDGE[this.phase].lyric) this.learn(song, contour);
    this.resolveSing(v === "pass");
  }

  // 沒有參考旋律的題目：第一次被判定唱對時，把這次的旋律存成參考
  learn(song, contour) {
    const good = (m) => m && (m.v >= 2 || m.src === "admin");
    if (!song || good(song.melody) || !this.pending || this.pending.kind === "singer") return;
    const ref = melodyRef(contour);
    if (!ref || ref.voiced < 15) return;
    for (const s of this.songs) if (s.id === song.id) s.melody = ref;
    song.melody = ref;
    this.addLog("〈" + song.title + "〉的參考旋律已自動建立");
    if (this.onLearn) this.onLearn(song.id, ref);
  }

  resolveSing(ok) {
    const pd = this.pending;
    const singer = this.player(pd.sing.singerId);
    if (pd.kind === "relay") return this.relayResult(ok, singer);
    if (pd.kind === "music") {
      this.endInteraction(ok ? null : singer);
    } else if (pd.kind === "duel") {
      if (!ok) return this.endInteraction(singer);
      pd.turn = pd.turn === pd.from ? pd.target : pd.from;
      pd.step = "pick";
      delete pd.sing; delete pd.scores; delete pd.contour; delete pd.ansPlayed; // 下一首也要播原曲
      this.clearTimer();
      if (pd.options.every((s) => pd.used.includes(s.id))) {
        pd.options = this.pickSongs(5);
        pd.used = [];
        this.addLog("五首歌都已唱完，再發 5 首歌");
      }
    } else if (pd.kind === "grab") {
      const other = this.player(singer.id === pd.from ? pd.target : pd.from);
      this.endInteraction(ok ? other : singer);
    } else if (pd.kind === "singer") {
      if (!ok) return this.endInteraction(singer);
      pd.usedTitles.push(pd.sing.song.title);
      pd.turn = pd.turn === pd.from ? pd.target : pd.from;
      pd.step = "name";
      delete pd.sing; delete pd.scores; delete pd.contour; delete pd.ansPlayed;
      this.clearTimer();
      if (pd.usedTitles.length >= pd.total) {
        this.addLog(pd.artist + " 在曲庫中的歌已全部唱完，歌手對決以平手結束");
        this.endInteraction(null);
      }
    }
  }

  endInteraction(loser) {
    this.clearTimer();
    this.pending = null;
    if (loser) this.hit(loser);
    if (!this.pending) this.postCheck();
  }

  hit(p) {
    p.hp--;
    this.addLog(p.name + " 失去 1 點血量（剩餘 " + Math.max(p.hp, 0) + " 點）");
    if (p.hp > 0) return;
    const len = this.players.length;
    const order = [];
    for (let k = 0; k < len; k++) {
      const q = this.players[(p.seat + k) % len];
      if (q.alive && this.hasType(q, "peach")) order.push(q.id);
    }
    if (!order.length) return this.eliminate(p);
    this.pending = { kind: "dying", victim: p.id, order, idx: 0, step: "ask" };
    this.addLog(p.name + " 瀕死，等待其他玩家打出桃救援");
    this.armDyingTimer();
  }

  armDyingTimer() {
    this.setTimer(DYING_SEC * 1000, "dying");
  }

  eliminate(p) {
    p.alive = false;
    for (const c of p.hand) this.discardPile.push(c);
    p.hand = [];
    this.addLog(p.name + " 出局");
    const left = this.alive();
    if (left.length <= 1) {
      this.status = "ended";
      this.winnerId = left[0] ? left[0].id : null;
      this.clearTimer();
      this.pending = null;
      this.addLog("遊戲結束" + (left[0] ? left[0].name + " 獲勝" : ""));
      return;
    }
    this.updatePhase();
  }

  postCheck() {
    if (this.status !== "playing") return;
    if (!this.current().alive) this.nextTurn();
  }

  // ── 互動動作 ──
  act(pid, a, data = {}) {
    if (this.status !== "playing") fail("遊戲尚未開始");
    if (Room.modes[this.mode]) {
      if (!this.player(pid)) fail("找不到玩家");
      return Room.modes[this.mode].act(this, pid, a, data || {});
    }
    const pd = this.pending;
    if (!pd) fail("目前沒有需要回應的互動");
    const me = this.player(pid);
    if (!me) fail("找不到玩家");

    if (pd.kind === "dying") {
      if (pd.order[pd.idx] !== pid) fail("尚未輪到你決定");
      const v = this.player(pd.victim);
      if (a === "peach") {
        this.takeType(me, "peach");
        v.hp = 1;
        this.addLog(me.name + " 打出桃救援 " + v.name + (me.id === v.id ? "（自救）" : ""));
        this.clearTimer();
        this.pending = null;
        return this.postCheck();
      }
      if (a === "pass") {
        pd.idx++;
        if (pd.idx >= pd.order.length) {
          this.clearTimer();
          this.pending = null;
          this.eliminate(v);
          return this.postCheck();
        }
        this.armDyingTimer();
        return;
      }
      fail("無效的操作");
    }

    if (pd.step === "vote") {
      if (a !== "vote") fail("目前為投票階段");
      if (!pd.voters.includes(pid)) fail("你不在本次投票的名單中");
      pd.votes[pid] = !!data.ok;
      if (pd.voters.every((id) => id in pd.votes)) this.tally();
      return;
    }

    if (pd.step === "sing") {
      if (pd.sing.singerId !== pid) fail("目前不是你演唱");
      if (a === "done") return data.analysis && typeof data.analysis === "object" ? this.autoJudge(data.analysis) : this.beginVote();
      if (a === "giveup") {
        this.addLog(me.name + " 放棄本題");
        this.setResult("fail", "giveup");
        return this.resolveSing(false);
      }
      fail("無效的操作");
    }

    if (pd.kind === "guess") {
      if (a === "answer") return this.guessAnswer(pid, data.optId);
      fail("無效的操作");
    }
    if (pd.kind === "relay") {
      if (a === "grab") return this.relayGrab(pid);
      fail("無效的操作");
    }

    if (pd.kind === "music") {
      if (pd.target !== pid) fail("不是由你回應");
      if (pd.step === "respond") {
        if (a === "dodge") {
          this.takeType(me, "dodge");
          this.addLog(me.name + " 打出閃，躲過音樂卡");
          return this.endInteraction(null);
        }
        if (a === "accept") {
          pd.step = "choose";
          pd.options = this.pickSongs(5);
          return;
        }
      }
      if (pd.step === "choose" && a === "choose") {
        const s = (pd.options || []).find((x) => x.id === data.songId);
        if (!s) fail("請從五首歌中選擇一首");
        return this.beginSing(pid, s);
      }
      if (pd.step === "choose" && a === "giveup") {
        this.addLog(me.name + " 放棄本題");
        return this.endInteraction(me);
      }
      fail("無效的操作");
    }

    if (pd.kind === "duel") {
      if (pd.turn !== pid) fail("尚未輪到你");
      if (a === "pick") {
        const s = pd.options.find((x) => x.id === data.songId);
        if (!s || pd.used.includes(s.id)) fail("這首歌無法選擇");
        pd.used.push(s.id);
        return this.beginSing(pid, s);
      }
      if (a === "giveup") {
        this.addLog(me.name + " 在兩軍對決中認輸");
        return this.endInteraction(me);
      }
      fail("無效的操作");
    }

    if (pd.kind === "grab") {
      if (a !== "grab") fail("無效的操作");
      if (pid !== pd.from && pid !== pd.target) fail("只有對決雙方可以搶歌");
      if (pd.step !== "grab") fail("已被搶走");
      const s = pd.options.find((x) => x.id === data.songId);
      if (!s) fail("找不到這首歌");
      pd.grabber = pid;
      this.addLog(me.name + " 搶到〈" + s.title + "〉！");
      return this.beginSing(pid, s);
    }

    if (pd.kind === "singer") {
      if (pd.turn !== pid) fail("尚未輪到你");
      if (a === "name") {
        const input = norm(data.title);
        if (!input) fail("請輸入歌名");
        const list = this.artistSongs(pd.artist);
        const names = (s) => [s.title].concat(s.alts || []).map(norm).filter(Boolean);
        let found = list.find((s) => names(s).includes(input));
        if (!found && input.length >= 2) {
          const loose = list.filter((s) => names(s).some((t) => t.includes(input) || input.includes(t)));
          if (loose.length === 1) found = loose[0];
        }
        if (!found) fail("曲庫中找不到 " + pd.artist + " 的這首歌，請確認歌名");
        if (pd.usedTitles.some((t) => norm(t) === norm(found.title))) fail("〈" + found.title + "〉已唱過");
        return this.beginSing(pid, found, true);
      }
      if (a === "giveup") {
        this.addLog(me.name + " 在歌手對決中認輸");
        return this.endInteraction(me);
      }
      fail("無效的操作");
    }
    fail("無效的操作");
  }

  // ── 接歌模式 ──
  startRelay() {
    this.players.forEach((p, i) => { p.seat = i; p.hp = MAX_HP; p.hand = []; p.alive = true; this.scores[p.id] = 0; this.streak[p.id] = 0; });
    this.qTotal = Number(this.settings.questions) || 10;
    this.qIdx = 0;
    this.status = "playing";
    this.log = [];
    const guess = this.mode === "guess";
    // 猜歌可以直接選難度：簡單＝整局暖身期、普通＝整局升溫期、困難＝整局決戰期；漸進＝由簡單到困難
    const lv = guess ? GUESS_LEVELS[this.settings.guessLevel] : null;
    this.phase = lv ? lv.phase : "warm";
    this.addLog((guess ? "猜歌" : "接歌") + "開始。共 " + this.qTotal + " 題" + (lv ? "（" + lv.name + "）" : ""));
    this.banner = { seq: (this.banner ? this.banner.seq : 0) + 1, text: lv ? lv.name : "暖身期", sub: guess ? GUESS[this.phase].sub : "旋律或歌詞任一項過關即算唱對" };
    this.nextQuestion();
  }
  relayPhaseUpdate() {
    let target;
    if (this.mode === "guess" && GUESS_LEVELS[this.settings.guessLevel]) return; // 固定難度，整局不變
    if (this.mode === "guess") {
      // 猜歌：前三首是暖身期，剩下的前一半升溫期、後一半決戰期
      const warmN = 3, heatN = Math.ceil(Math.max(0, this.qTotal - warmN) / 2);
      target = this.qIdx > warmN + heatN ? "final" : this.qIdx > warmN ? "heat" : "warm";
    } else {
      const r = (this.qIdx - 1) / Math.max(1, this.qTotal); // 第一題一定是暖身期
      target = r > 0.6 ? "final" : r > 0.3 ? "heat" : "warm";
    }
    if (PHASES[target].rank > PHASES[this.phase].rank) {
      this.phase = target;
      const sub = this.mode === "guess" ? GUESS[target].sub : target === "final" ? "旋律與歌詞兩項都須過關" : "比對門檻提高，作答時間縮短";
      this.banner = { seq: (this.banner ? this.banner.seq : 0) + 1, text: PHASES[target].name, sub };
      this.addLog("進入" + PHASES[target].name + "！");
    }
  }
  chooseSong() {
    const withClip = this.songs.filter((s) => s.preview && Number(s.stopAt) > 0 && !this.usedSongIds.has(s.id));
    const d = pick(PHASES[this.phase].diffs);
    const sameDiff = withClip.filter((s) => Number(s.difficulty) === d);
    return sameDiff.length ? pick(sameDiff) : withClip.length ? pick(withClip) : null;
  }
  nextQuestion() {
    this.clearTimer();
    if (this.qIdx >= this.qTotal) return this.endRelay();
    this.qIdx++;
    this.relayPhaseUpdate();
    const pre = this.preSid && !this.usedSongIds.has(this.preSid) ? this.songs.find((s) => s.id === this.preSid) : null;
    const song = pre || this.chooseSong() || this.pickSongs(1)[0];
    this.preSid = null;
    if (!song) return this.endRelay();
    this.usedSongIds.add(song.id);
    if (this.mode === "guess") return this.startGuess(song);
    const clip = this.clipFor(song);
    if (clip) clip.at = this.now() + 3000;
    this.pending = { kind: "relay", step: "listen", song, clip, tried: [] };
    this.addLog("第 " + this.qIdx + " 題");
    this.setTimer(clip ? 3000 + (clip.to - clip.from) * 1000 : 4000, "listen", clip ? clip.at : null);
    this.openGate();
  }
  openGrab(sec) {
    const pd = this.pending;
    pd.step = "grab";
    pd.grabOpenAt = this.now();
    pd.grabWindow = sec * 1000;
    delete pd.sing; delete pd.scores; delete pd.contour; delete pd.grabber;
    this.setTimer(sec * 1000, "rgrab");
  }
  relayGrab(pid) {
    const pd = this.pending;
    if (pd.step !== "grab") fail(pd.step === "listen" ? "片段播放完畢後才能搶唱" : "已有玩家搶到");
    const p = this.player(pid);
    if (!p) fail("找不到玩家");
    if (pd.tried.includes(pid)) fail("本題你已唱過");
    const react = this.now() - pd.grabOpenAt;
    pd.potential = Math.round(500 + 500 * Math.max(0, 1 - react / pd.grabWindow));
    pd.grabber = pid;
    this.addLog(p.name + " 搶到演唱權");
    this.beginSing(pid, pd.song, false, true);
  }
  relayResult(ok, singer) {
    const pd = this.pending;
    const id = singer.id;
    if (ok) {
      let pts = pd.potential + Math.min(300, 100 * (this.streak[id] || 0));
      if (this.qIdx === this.qTotal) pts *= 2;
      this.scores[id] = (this.scores[id] || 0) + pts;
      this.streak[id] = (this.streak[id] || 0) + 1;
      pd.gain = { pid: id, pts };
      this.addLog(singer.name + " 接唱正確，得 " + pts + " 分");
      for (const p of this.players) if (p.id !== id) this.streak[p.id] = 0;
      return this.reveal();
    }
    this.scores[id] = (this.scores[id] || 0) - 200;
    this.streak[id] = 0;
    pd.tried.push(id);
    this.addLog(singer.name + " 唱錯，扣 200 分");
    const left = this.players.filter((p) => !pd.tried.includes(p.id));
    // 投票時大家已經看過答案，不能再重新搶
    if (left.length && !pd.sawAnswer) { this.addLog("本題重新開放搶唱"); return this.openGrab(RELAY_REGRAB_SEC); }
    this.reveal();
  }
  reveal() {
    const pd = this.pending;
    pd.step = "reveal";
    delete pd.sing; delete pd.contour;
    let fresh = false;
    if (!pd.ansPlayed && pd.song) { pd.ansPlayed = true; fresh = this.playAnswer(pd.song, pd.kind === "guess" ? "around" : "after"); }
    this.setTimer((fresh ? ANSWER_REVEAL_SEC : RELAY_REVEAL_SEC) * 1000, "reveal");
    if (this.clipSync && this.qIdx < this.qTotal) this.preSid = (this.chooseSong() || {}).id || null;
  }
  endRelay() {
    this.clearTimer();
    this.pending = null;
    this.status = "ended";
    const rank = this.players.slice().sort((x, y) => (this.scores[y.id] || 0) - (this.scores[x.id] || 0));
    this.winnerId = rank[0] ? rank[0].id : null;
    this.addLog((this.mode === "guess" ? "猜歌" : "接歌") + "結束" + rank.map((p) => p.name + " " + (this.scores[p.id] || 0) + " 分").join("、"));
  }

  // ── 猜歌模式 ──
  guessOptions(song, n) {
    const others = this.songs.filter((s) => s.id !== song.id && norm(s.title) !== norm(song.title));
    const sameArtist = shuffle(others.filter((s) => s.artist === song.artist));
    const sameCat = shuffle(others.filter((s) => s.artist !== song.artist && (!song.cat || s.cat === song.cat)));
    const rest = shuffle(others.filter((s) => s.artist !== song.artist && song.cat && s.cat !== song.cat));
    const wantSame = this.phase === "final" ? n - 1 : this.phase === "heat" ? 1 : 0;
    const picked = sameArtist.slice(0, wantSame);
    const seen = new Set(picked.map((s) => norm(s.title)));
    for (const s of sameCat.concat(rest, sameArtist.slice(wantSame))) {
      if (picked.length >= n - 1) break;
      if (seen.has(norm(s.title))) continue;
      seen.add(norm(s.title));
      picked.push(s);
    }
    return shuffle(picked.concat([song])).map((s) => ({ id: s.id, title: s.title, artist: s.artist }));
  }
  startGuess(song) {
    const G = GUESS[this.phase];
    let clip = null;
    if (song.preview && Number(song.stopAt) > 0) {
      const to = Number(song.stopAt);
      clip = { at: this.now() + 2500, from: Math.max(0, to - G.clip), to, url: song.preview };
    }
    const at = clip ? clip.at : this.now() + 2500;
    this.pending = { kind: "guess", step: "answer", song, clip, options: this.guessOptions(song, G.opts), openAt: at, window: G.answer * 1000, answers: {} };
    this.addLog("第 " + this.qIdx + " 題");
    this.setTimer(at - this.now() + G.answer * 1000, "gtime", at);
    this.openGate();
  }
  guessAnswer(pid, optId) {
    const pd = this.pending;
    if (pd.step !== "answer") fail("本題已結束");
    if (!this.player(pid)) fail("找不到玩家");
    if (this.now() < pd.openAt) fail("片段開始播放後才能作答");
    if (pd.answers[pid]) fail("每題只能選擇一次");
    if (!pd.options.some((o) => o.id === optId)) fail("沒有這個選項");
    pd.answers[pid] = { opt: optId, t: this.now() - pd.openAt };
    const waiting = this.players.filter((p) => p.connected !== false && !pd.answers[p.id]);
    if (!waiting.length) this.guessReveal();
  }
  guessReveal() {
    const pd = this.pending;
    const results = [];
    let best = null;
    for (const p of this.players) {
      const a = pd.answers[p.id];
      const ok = !!a && a.opt === pd.song.id;
      let pts = 0;
      if (ok) {
        pts = Math.round(500 + 500 * Math.max(0, 1 - a.t / pd.window)) + Math.min(300, 100 * (this.streak[p.id] || 0));
        if (this.qIdx === this.qTotal) pts *= 2;
        this.scores[p.id] = (this.scores[p.id] || 0) + pts;
        this.streak[p.id] = (this.streak[p.id] || 0) + 1;
        if (!best || a.t < best.t) best = { name: p.name, t: a.t };
      } else this.streak[p.id] = 0;
      results.push({ pid: p.id, opt: a ? a.opt : null, ok, pts, sec: a ? Math.round(a.t / 100) / 10 : null });
    }
    pd.results = results;
    this.addLog("答案是〈" + pd.song.title + "〉" + (best ? "，" + best.name + " 最快答對（" + (best.t / 1000).toFixed(1) + " 秒）" : "，無人答對"));
    this.reveal();
  }

  // ── 房主交接：存成 JSON、從 JSON 還原 ──
  snapshot() {
    return {
      code: this.code, mode: this.mode, settings: this.settings, useDemo: this.useDemo,
      players: this.players, hostId: this.hostId, status: this.status, log: this.log, logSeq: this.logSeq,
      banner: this.banner, lastResult: this.lastResult, deck: this.deck, discardPile: this.discardPile,
      turnIdx: this.turnIdx, round: this.round, phase: this.phase, stage: this.stage, pending: this.pending,
      usedSongIds: Array.from(this.usedSongIds), winnerId: this.winnerId, scores: this.scores, streak: this.streak,
      qIdx: this.qIdx, qTotal: this.qTotal, timerKind: this.timerKind, timerEndsAt: this.timerEndsAt, timerStartsAt: this.timerStartsAt,
      endGameState: this.endGameState, ms: this.ms, gid: this.gid, laters: this.laters, intro: this.intro, keepSongs: this.keepSongs(), preSid: this.preSid, deadSongs: this.deadSongs, noDz: !!this.noDz, deaf: this.deaf,
    };
  }
  // 這一局正在用到的歌（賓果卡、題目、手上的歌卡…）。新房主查到的歌單可能少幾首，沒有這份的話畫面會整個壞掉
  keepSongs() {
    if (!this.ms || this.status === "lobby" || !this.songs.length) return [];
    const want = new Set(), big = Room.BIG_LISTS;
    (function walk(o, depth) {
      if (typeof o === "string") { want.add(o); return; }
      if (!o || typeof o !== "object" || depth > 5) return;
      for (const k in o) if (!(depth === 0 && big.includes(k))) walk(o[k], depth + 1);
    })(this.ms, 0);
    const out = [];
    for (const s of this.songs) {
      if (!want.has(s.id)) continue;
      out.push({ id: s.id, title: s.title, alts: s.alts || [], artist: s.artist, year: s.year || 0, cat: s.cat, difficulty: s.difficulty, tags: s.tags || [], src: s.src || "",
        prompt: s.prompt || "", answer: s.answer || "", preview: s.preview || "", art: s.art || "", stopAt: s.stopAt == null ? null : s.stopAt, artistFirst: s.artistFirst || 0, artistCount: s.artistCount || 0 });
      if (out.length >= 150) break;
    }
    return out;
  }
  restore(snap, songs) {
    const keys = ["mode", "settings", "useDemo", "players", "hostId", "status", "log", "logSeq", "banner", "lastResult", "deck", "discardPile",
      "turnIdx", "round", "phase", "stage", "pending", "winnerId", "scores", "streak", "qIdx", "qTotal", "ms", "endGameState", "gid", "intro", "preSid", "deadSongs", "noDz", "deaf"];
    for (const k of keys) if (snap[k] !== undefined) this[k] = snap[k];
    this.players = this.players || [];
    this.log = this.log || [];
    this.deck = this.deck || [];
    this.discardPile = this.discardPile || [];
    this.scores = this.scores || {};
    this.streak = this.streak || {};
    for (const p of this.players) { p.hand = p.hand || []; }
    this.usedSongIds = new Set(snap.usedSongIds || []);
    this.songs = songs || [];
    const have = new Set(this.songs.map((s) => s.id));
    for (const s of snap.keepSongs || []) if (!have.has(s.id)) { have.add(s.id); this.songs.push(s); }
    // 還沒輪到的歌：新房主手上沒有的就從待播清單拿掉
    const M = Room.modes[this.mode];
    if (M && this.ms && this.songs.length) for (const k of M.songLists || []) if (Array.isArray(this.ms[k])) this.ms[k] = this.ms[k].filter((id) => have.has(id));
    this.deadSongs = this.deadSongs || {};
    this.deaf = this.deaf || {};
    this.laters = snap.laters || [];
    for (const it of this.laters.slice()) this.armLater(it);
    this.timerKind = snap.timerKind || null;
    this.timerEndsAt = snap.timerEndsAt || null;
    this.timerStartsAt = snap.timerStartsAt || null;
    this.rearm();
  }

  // ── 給每位玩家的畫面資料 ──
  view(pid) {
    const me = this.player(pid);
    const songBrief = (s) => ({ id: s.id, title: s.title, artist: s.artist, difficulty: Number(s.difficulty) });
    let pending = null;
    const pd = this.pending;
    if (pd) {
      pending = { kind: pd.kind, step: pd.step, from: pd.from, target: pd.target, turn: pd.turn };
      if (pd.options) pending.options = pd.options.map(songBrief);
      if (pd.used) pending.used = pd.used;
      if (pd.kind === "singer") Object.assign(pending, { artist: pd.artist, total: pd.total, usedTitles: pd.usedTitles });
      if (pd.grabber) pending.grabber = pd.grabber;
      if (pd.sing) {
        const s = pd.sing.song;
        const isSinger = pd.sing.singerId === pid;
        pending.sing = {
          singerId: pd.sing.singerId,
          title: s.title,
          artist: s.artist,
          prompt: pd.sing.noPrompt ? null : s.prompt,
          answer: isSinger || pd.sing.noPrompt || (pd.kind === "relay" && pd.step !== "vote") ? null : s.answer,
          noPrompt: pd.sing.noPrompt,
          hasMelody: !!(s.melody && (s.melody.v >= 2 || s.melody.src === "admin")),
          hasLyrics: !!(s.answer || s.lyricsAll),
          lang: STT_LANG[s.cat] || "zh-TW",
          hideTitle: pd.kind === "relay",
          clip: pd.sing.clip || null,
        };
        if (pd.kind === "relay") { pending.sing.title = ""; }
        if (pd.scores) pending.scores = { lyric: pd.scores.lyric, melody: pd.scores.melody, transcript: pd.scores.transcript, note: pd.scores.note || "" };
      }
      if (pd.step === "vote") {
        pending.voters = pd.voters;
        pending.voted = Object.keys(pd.votes);
        pending.myVote = pid in pd.votes ? pd.votes[pid] : null;
      }
      if (pd.kind === "dying") Object.assign(pending, { victim: pd.victim, askId: pd.order[pd.idx] });
      if (pd.kind === "guess") {
        const s = pd.song, rev = pd.step === "reveal";
        pending.guess = {
          clip: pd.clip,
          options: pd.options,
          openAt: pd.openAt,
          answered: Object.keys(pd.answers),
          mine: pd.answers[pid] ? pd.answers[pid].opt : null,
          reveal: rev ? { correctId: s.id, title: s.title, artist: s.artist, art: s.art || "", results: pd.results || [] } : null,
        };
      }
      if (pd.kind === "relay") {
        const s = pd.song, rev = pd.step === "reveal";
        pending.relay = {
          prompt: s.prompt,
          clip: pd.clip,
          grabOpenAt: pd.grabOpenAt || null,
          tried: pd.tried,
          grabber: pd.grabber || null,
          reveal: rev ? { title: s.title, artist: s.artist, answer: s.answer, art: s.art || "", gain: pd.gain || null } : null,
        };
      }
    }
    return {
      code: this.code,
      gid: this.gid,
      gate: this.gateView(),
      intro: this.intro ? { ready: Object.keys(this.intro.ready), load: this.intro.load || {}, wait: !!this.intro.wait && this.introLoading().length > 0, text: this.intro.text, sub: this.intro.sub } : null,
      status: this.status,
      hostId: this.hostId,
      me: pid,
      useDemo: this.useDemo,
      lib: { cats: this.settings.cats || ["zh"], themes: this.settings.themes || ["hot"], pickBy: this.settings.pickBy === "artist" ? "artist" : "theme",
        artists: Array.isArray(this.settings.artists) ? this.settings.artists : this.settings.artists ? Object.values(this.settings.artists) : [], count: this.libInfo ? this.libInfo.count : null, mine: this.libInfo ? this.libInfo.mine : null, pending: this.libInfo ? this.libInfo.pending || 0 : 0, themeCounts: this.libInfo ? this.libInfo.themeCounts || null : null, look: this.libInfo && this.libInfo.look ? { err: this.libInfo.look.err || 0, lastErr: this.libInfo.look.lastErr || "", per: Math.round((this.libInfo.look.per || 0) * 10) / 10 } : null,
        artistCounts: this.libInfo ? this.libInfo.artistCounts || null : null, amCount: this.libInfo ? this.libInfo.amCount || 0 : 0, amState: this.libInfo ? this.libInfo.amState || null : null },
      phase: this.phase,
      phaseName: PHASES[this.phase].name,
      answerSec: PHASES[this.phase].answerSec,
      round: this.round,
      turnId: this.status === "playing" && this.mode === "kill" ? this.current().id : null,
      mode: this.mode,
      qTotalSetting: Number(this.settings.questions) || 10,
      drawSource: this.settings.drawSource || "words",
      humStyle: this.settings.humStyle || "hum",
      liarDevil: this.settings.liarDevil || "off",
      unoStack: this.settings.unoStack || "on",
      c13Acts: this.settings.c13Acts === "glass" ? "glass" : "turn",
      caseBot: this.settings.caseBot === "hard" ? "hard" : "easy",
      caseScene: ["train", "cruise", "island"].indexOf(this.settings.caseScene) >= 0 ? this.settings.caseScene : "manor",
      caseTalk: !!this.settings.caseTalk,
      caseHelper: !!this.settings.caseHelper,
      caseTrade: this.settings.caseTrade === "advanced" ? "advanced" : "simple",
      casePace: ["slow", "fast"].indexOf(this.settings.casePace) >= 0 ? this.settings.casePace : "normal",
      caseLimit: [10, 20].indexOf(this.settings.caseLimit) >= 0 ? this.settings.caseLimit : 0,
      caseLevel: ["normal", "hard"].indexOf(this.settings.caseLevel) >= 0 ? this.settings.caseLevel : "easy",
      bingoSwaps: [0, 1, 2, 3].indexOf(this.settings.bingoSwaps) >= 0 ? this.settings.bingoSwaps : 2,
      masqSet: this.settings.masqSet || "classic",
      llSet: this.settings.llSet === "premium" ? "premium" : "classic",
      fsSplit: this.settings.fsSplit === "teams" ? "teams" : "mystery",
      evPlay: this.settings.evPlay === "turns" ? "turns" : "together", evBot: this.settings.evBot === "easy" ? "easy" : "hard",
      fsBotLv: this.settings.fsBotLv === "hard" ? "hard" : "easy", fsPace: this.settings.fsPace === "fast" ? "fast" : "slow",
      islandLevel: this.settings.islandLevel || 2, pandemicLevel: this.settings.pandemicLevel || 4, coopRoles: this.settings.coopRoles || 0,
      omenTheme: this.settings.omenTheme || "school", omenScn: this.settings.omenScn || "",
      bots: Number(this.settings.bots) || 0, botPace: this.paceView(),
      banker: this.settings.banker || "cpu",
      guessLevel: this.settings.guessLevel || "auto",
      wishes: this.settings.wishes || {},
      qIdx: this.qIdx,
      qTotal: this.qTotal,
      scores: this.mode !== "kill" ? this.players.map((p) => ({ id: p.id, score: this.scores[p.id] || 0, streak: this.streak[p.id] || 0 })) : null,
      stage: this.stage,
      deckCount: this.deck.length,
      players: this.players.map((p) => ({ id: p.id, name: p.name, av: p.av || "", seat: p.seat, hp: p.hp, maxHp: MAX_HP, handCount: p.hand.length, alive: p.alive, connected: p.connected, left: !!p.left })),
      hand: me ? me.hand : [],
      pending,
      timerEndsAt: this.timerEndsAt,
      botTime: /bot/.test(this.timerKind || ""),
      timerStartsAt: this.timerStartsAt,
      now: this.now(),
      log: this.log.slice(-15),
      winnerId: this.winnerId,
      banner: this.banner,
      judge: JUDGE[this.phase],
      lastResult: this.lastResult,
      answerClip: this.answerClip || null,
      party: Room.modes[this.mode] && this.status !== "lobby" && this.ms ? Room.modes[this.mode].view(this, pid) : null,
    };
  }
}


Room.modes = {}; // 派對玩法（party.js 會註冊進來）
Room.BIG_LISTS = ["deck", "pool", "cands", "used", "lyricWant"]; // 整份歌單等級的清單，不用跟著存歌曲資料
if (typeof module !== "undefined") module.exports = { Room, GameError, demoSongs, norm, PHASES, CARD_COUNTS, JUDGE, melodySim, melodyRef, lyricSim, lyricWithin, lyricScore, lyricTokens, titleMask, kwBigrams, kwRank, runMatch, verdict, shuffle, pick, fail, lyricNorm, lcsLen, STT_LANG };
