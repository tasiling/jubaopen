/** 交換線索的平衡模擬：node tools/simulate-table.ts [每種設定的局數] [人數,…] [難度,…] [hard|easy|mixed] [世界包 ID] [simple|advanced] */
import { BUILT_IN_PACKS, DEFAULT_PACK } from '../engine/world/packs/index.ts';
import type { Difficulty, Id } from '../engine/types.ts';
import { generateTable, tableSizeFor } from '../engine/generator/table.ts';
import { createRng } from '../engine/random/seeded-rng.ts';
import { accuse, answerAsk, askAbout, chooseOffer, startExchange } from '../engine/session/exchange.ts';
import type { ExchangeEvent, ExchangeGame, ExchangeMode, ExchangeResult } from '../engine/session/exchange.ts';
import { botAccuse, botAnswer, botAsk, botChoose } from '../engine/session/bot.ts';
import type { BotLevel } from '../engine/session/bot.ts';

const games = Number(process.argv[2] ?? 300);
const counts = (process.argv[3] ?? '2,3,4,5,6').split(',').map(Number);
const levels = (process.argv[4] ?? 'easy,normal,hard').split(',') as Difficulty[];
const skill = process.argv[5] ?? 'hard';
/** 換一批種子重測：SIM_SEED=b */
const prefix = process.env['SIM_SEED'] ?? 'sim';
const P = BUILT_IN_PACKS.filter((p) => p.id === process.argv[6]).pop() ?? DEFAULT_PACK;
const mode = (process.argv[7] ?? 'simple') as ExchangeMode;

export interface Played { winner: number | null; turns: number; trades: number; draws: number; noOffers: number; wrong: number; ties: number }
export function play(difficulty: Difficulty, n: number, seed: string, skills: BotLevel[]): Played {
  const made = generateTable({ packId: P.id, packVersion: P.version, seed, difficulty, maxAttempts: 500 }, n);
  if (!made.ok) throw new Error(made.error.message);
  const players = Array.from({ length: n }, (_, i) => `p${i}`);
  const rng = createRng('sim', seed, n);
  const events: ExchangeEvent[] = [];
  const take = (r: ExchangeResult): ExchangeGame => { if (!r.ok) throw new Error(`${r.error.code} ${r.error.message}`); events.push(...r.value.events); return r.value.game; };
  let g = take(startExchange(made.value.case, made.value.deal, players, mode));
  const level = (p: Id): BotLevel => skills[players.indexOf(p)] as BotLevel;
  let ties = 0;
  // 看過的線索沒有變，就不用重新推理
  const memo = new Map<Id, { key: string; a: ReturnType<typeof botAccuse> }>();
  const think = (p: Id): ReturnType<typeof botAccuse> => {
    const key = `${(g.state.known[p] as Id[]).length}|${g.state.open.length}|${Math.floor(g.state.turnNo / 10)}`;
    const hit = memo.get(p);
    if (hit && hit.key === key) return hit.a;
    const a = botAccuse(g, P, p, level(p));
    memo.set(p, { key, a });
    return a;
  };
  const out = (winner: number | null): Played => {
    const c = (t: ExchangeEvent['type']): number => events.filter((e) => e.type === t).length;
    return { winner, turns: g.state.turnNo, trades: c('traded'), draws: c('drew'), noOffers: c('no-offers'), wrong: c('wrong'), ties };
  };
  for (let guard = 0; guard < 4000 && g.state.turnNo < 120; guard++) {
    // 同時想通的人，由亂數決定誰先按下指控（真人的手速）
    const ready = players.map((p) => ({ p, a: think(p) })).filter((x) => x.a !== null);
    if (ready.length > 1) ties++;
    for (const x of rng.shuffle(ready)) {
      g = take(accuse(g, P, x.p, x.a as NonNullable<typeof x.a>, (k) => rng.int(k)));
      if (g.state.step === 'over') return out(players.indexOf(x.p));
    }
    const s = g.state;
    if (s.step === 'ask') g = take(askAbout(g, P, s.turn, botAsk(g, P, s.turn, level(s.turn), rng)));
    else if (s.step === 'offer') { const p = s.order.find((q) => q !== s.turn && !(q in s.offers)) as Id; g = take(answerAsk(g, P, p, botAnswer(g, P, p, rng))); }
    else if (s.step === 'choose') { const c = botChoose(g, rng); g = take(chooseOffer(g, s.turn, c)); }
    else return out(null);
  }
  return out(null);
}

if (import.meta.main ?? process.argv[1]?.endsWith('simulate-table.ts')) {
  const q = (xs: number[], p: number): number => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(xs.length * p))] as number;
  for (const d of levels) for (const n of counts) {
    const r = Array.from({ length: games }, (_, i) => play(d, n, `${prefix}-${i}`, Array.from({ length: n }, (_, k) => (skill === 'mixed' ? (k % 2 === i % 2 ? 'hard' : 'easy') : skill) as BotLevel)));
    const wins = Array.from({ length: n }, (_, k) => r.filter((x) => x.winner === k).length / games);
    const turns = r.map((x) => x.turns);
    const avg = (f: (x: Played) => number): string => (r.reduce((a, x) => a + f(x), 0) / games).toFixed(1);
    const size = tableSizeFor(P, n) as { hand: number; archive: number };
    const byskill = skill === 'mixed' ? `｜高手勝率 ${((r.filter((x, i) => x.winner !== null && (x.winner % 2 === i % 2)).length / games) * 100).toFixed(0)}%` : '';
    console.log(`${d} ${n} 人（手牌 ${size.hand}、檔案櫃 ${size.archive}）｜回合 中位數 ${q(turns, 0.5)}，p10 ${q(turns, 0.1)}，p90 ${q(turns, 0.9)}｜成交 ${avg((x) => x.trades)}、抽牌 ${avg((x) => x.draws)}、無人回應 ${avg((x) => x.noOffers)}、錯誤指控 ${avg((x) => x.wrong)}｜未分勝負 ${r.filter((x) => x.winner === null).length}｜座位勝率 ${wins.map((w) => (w * 100).toFixed(0) + '%').join(' ')}${byskill}`);
  }
}
