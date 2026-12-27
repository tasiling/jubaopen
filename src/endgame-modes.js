// Host only. Project public counters, never a player's hand, identity or solution.
var MK_PACE = (function (settle) {
  const modes = {};
  function register(keys, read) { for (const k of keys.split(" ")) modes[k] = read; }
  const count = obj => Object.values(obj || {}).filter(Boolean).length;
  const values = (ids, get) => Object.fromEntries(ids.map(id => [id, get(id)]));
  const race = (targetScore, scores, unit = "分", text = "") => ({
    targetScore, scores, unit, text, threatThreshold: Math.max(1, Math.min(targetScore - 1, Math.ceil(targetScore * .8))),
    pending: [], track: false
  });
  function rounds(i, n, unit = "輪") {
    return { targetScore: n, warning: i >= Math.min(n - 1, Math.ceil(.8 * n)), final: i >= n,
      text: "距最後一" + unit + "還有 " + (n - i) + " " + unit, title: "最後一" + unit };
  }
  // An uncertain public signal never declares victory or changes a legal move.
  const signal = (warning, text) => ({ targetScore: 1, warning, text, final: false });
  register("splendor", (p, ids) => ({
    ...race(p.goal, values(ids, id => p.players[id].points)), final: p.lastRound, track: true,
    pending: ids.slice(ids.indexOf(p.turn))
  }));
  register("abraca", p => race(p.goal, p.pts));
  register("timeline", (p, ids) => race(p.goal, values(ids, id => p.lines[id]?.length || 0), "首"));
  register("masq", p => ({ ...race(p.goal, p.coins, "枚金幣"), final: false }));
  register("letter", p => ({ ...race(p.goal, p.tokens, "枚信物"), final: !!p.only,
    title: p.only ? "加賽" : "最後一輪", track: !!p.only,
    pending: (p.only || []).filter(id => p.step === "roundEnd" || !p.out[id]) }));
  register("azul", (p, ids) => race(5, values(ids, id =>
    Math.max(...p.players[id].wall.map(row => row.filter(Boolean).length))), "格", "有玩家快排滿一橫列"));
  register("modernart", p => rounds(p.round, 4, "回合"));
  register("boss", p => signal(p.done >= 9, p.done >= 9 ? "之後每談成一筆，都可能擲骰結束遊戲" : "已談成 " + p.done + " 筆生意"));
  // 有人賓果後，那首歌照常播完才結束，播歌時不跳最後一輪的大字，也不變動上方那一條（party.js 的 tension）
  register("bingo", (p, ids) => ({ ...race(p.need, values(ids, id => p.prog[id]?.lines || 0), "條線"),
    warning: !!p.tense, text: p.tense, final: false, trigger: null }));
  register("nimmt", p => p.goal ? race(p.goal, p.heads, "點", "有玩家接近扣分上限") : rounds(p.round, p.rounds, "局"));
  register("roach", (p, ids) => race(4, values(ids, id => Math.max(...p.front[id])), "張", "有玩家已收到 3 張同類牌"));
  register("muffin", (p, ids) => ({ ...race(10, values(ids, id => p.counts[id] === 10 ? 10 : 0)),
    final: false, text: "有玩家正好持有 10 張牌" }));
  register("heist", (p, ids) => ({ ...rounds(p.round || 0, p.rounds, "回合"), track: true, pending: p.turn ? [p.turn] : [] }));
  register("quacks", (p, ids) => ({ ...rounds(p.roundNo, p.rounds), track: true,
    pending: ids.filter(id => !p.players[id].done) }));
  register("cheaty", (p, ids) => ({ ...rounds(p.roundNo, p.rounds), track: true,
    pending: ids.filter(id => !p.passed[id]) }));
  register("phantom", p => rounds(p.round, p.rounds));
  register("big2 sevens fishing uno", p => rounds(p.round, p.rounds, "局"));
  register("chinese", (p, ids) => ({ ...rounds(p.round, p.rounds, "局"), track: true,
    pending: ids.filter(id => !p.ready[id]) }));
  register("blackjack tenhalf", (p, ids) => ({ ...rounds(p.round, p.rounds, "局"), track: true,
    pending: ids.filter(id => p.step !== "settle" && !p.done[id]) }));
  register("holdem", p => ({ ...rounds(p.round, p.rounds, "手"), track: true,
    pending: p.inHand.filter(id => p.step !== "show" && !p.folded[id] && !p.allin[id]) }));
  register("mjtw mjjp", (p, ids, s, m) => rounds(m.roundWind * m.n + m.handInRound, m.windRounds * m.n, "局"));
  register("relay guess", (p, ids, s) => rounds(s.qIdx, s.qTotal, "題"));
  register("keyword hum draw emoji", p => rounds(p.done, p.total, "題"));
  register("fill", (p, ids) => ({ ...rounds(p.done, p.total, "題"), track: true,
    pending: ids.filter(id => p.step !== "reveal" && !p.solved.includes(id)) }));
  register("quiz", (p, ids, s, m) => ({ ...rounds(p.done, p.total, "題"), track: true,
    pending: ids.filter(id => p.step !== "reveal" && !m.answers?.[id]) }));
  register("cards", p => rounds(p.round, p.total, "題"));
  register("kwchain", p => rounds(p.round, p.total));
  register("undercover", p => rounds(p.game, p.total, "局"));
  register("justone", p => rounds(p.done + (p.step === "reveal" ? 0 : 1), p.total, "張"));
  register("telephone", (p, ids, s, m) => ({ ...rounds(p.round + 1, p.rounds, "棒"), track: true,
    pending: ids.filter(id => p.step !== "show" && !m.done[id]) }));
  register("evolution", p => ({ ...signal(p.left <= 2, "牌堆即將用盡"), final: p.lastRound }));
  register("brew", p => ({ ...signal(p.ravens >= 3, "已出現 3 隻烏鴉"), final: p.ravens >= 4, title: "最後一組" }));
  register("island", p => signal(count(p.captured) >= 3, count(p.captured) === 4 ? "寶物已集齊，準備撤離" : "只差最後一件寶物"));
  register("pandemic", p => signal(count(p.cured) >= 3 || p.outbreaks >= p.maxOut - 1,
    p.outbreaks >= p.maxOut - 1 ? "再爆發一次就會失敗" : "只差最後一種解藥"));
  register("kill", (p, ids, s) => signal(s.players.filter(x => x.alive).length <= 2 &&
    s.players.some(x => x.alive && x.hp === 1), "場上只剩兩位玩家，有玩家只剩 1 點血量"));
  register("dice", p => signal(Object.values(p.counts).filter(Boolean).length === 2 &&
    Object.values(p.counts).includes(1), "只剩兩位玩家，有玩家只剩 1 顆骰子"));
  register("liarbar", p => signal(p.alive.length === 2, "場上只剩最後兩位玩家"));
  register("halli", (p, ids, s, m, now) => signal(p.endsAt - now <= m.minutes * 12000 ||
    (ids.length > 2 && ids.length - p.out.length <= 2), p.endsAt - now <= m.minutes * 12000 ? "時間即將結束" : "只剩兩位玩家"));
  register("fengsheng", p => signal(Object.values(p.players).some(x => x.alive &&
    ["R", "B"].some(c => x.intel.filter(card => card.c.includes(c)).length >= 2)), "有玩家已蒐集兩份同色情報"));
  register("clues13", p => signal(p.wrong.length > 0, "已有玩家嘗試指控"));
  register("mytrade", p => signal(p.ex.archive <= 1 || count(p.ex.wrong) > 0,
    p.ex.archive <= 1 ? "檔案庫剩餘不到兩張" : "已有玩家嘗試指控"));
  register("mystery", p => signal(Object.values(p.prog).some(x => x.done || x.wrong || x.n >= p.offers.length * .8),
    "已有玩家進入調查後段"));

  function update(prev, s, m, now) {
    if (!["playing", "ended"].includes(s.status)) return null;
    const p = s.party || {}, ids = p.order || p.seats || s.players.map(x => x.id);
    const input = modes[s.mode]?.(p, ids, s, m, now) || signal(false, "");
    // Simultaneous gains are resolved from the active seat, never by object key order.
    const start = ids.indexOf(p.turn);
    const order = input.scores && !input.track && start > 0 ? ids.slice(start).concat(ids.slice(0, start)) : ids;
    const old = prev?.gid === s.gid ? prev : null;
    const state = settle(old, { order, ...input, ended: s.status === "ended" });
    const names = values(ids, id => p.names?.[id] || p.players?.[id]?.name || s.players.find(x => x.id === id)?.name || p.bots?.[id] || "玩家");
    const message = input.text || (state.leader ? names[state.leader] + " 距勝利還差 " + state.gap + " " + input.unit : "");
    return { ...state, gid: s.gid, names, message, track: !!input.track,
      title: input.title || "最後一輪", scores: input.scores || {}, unit: input.unit || "" };
  }
  return { update, modes };
})(typeof module !== "undefined" ? require("./endgame.js") : MK_SETTLE);
if (typeof module !== "undefined") module.exports = MK_PACE;
