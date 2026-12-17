import type { Clue, Id, Truth, WorldPack } from '../types.ts';
import type { Rng } from '../random/seeded-rng.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { clueMask, solve } from '../solver/exact.ts';
import { universeMask } from '../constraints/evaluate.ts';
import { andInto, bitCount, listBits } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { allSubjects } from '../generator/table.ts';
import type { Subject } from '../generator/table.ts';
import { eligibleOffers, eligiblePayment, EXCHANGE_RULES, pointsOf } from './exchange.ts';
import type { Deal, ExchangeGame } from './exchange.ts';
import { hasKey, must } from '../util/order.ts';

/**
 * 電腦玩家。只用自己看過的線索與公開線索推理，不讀真相、別人的手牌或檔案櫃。
 * easy 會漏看一部分線索，也比較晚才敢指控；hard 用全部線索做精確推理。
 */
export type BotLevel = 'easy' | 'hard';

/** 電腦「有讀懂」的線索；easy 一開始漏看約三分之一（同一張每次結果相同，不會忽然想通又忘記）。 */
function understood(g: ExchangeGame, pid: Id, level: BotLevel): Clue[] {
  const s = g.state;
  const ids = [...new Set([...(s.known[pid] as Id[]), ...s.open])];
  const clues = ids.map((id) => must(g.clues.find((c) => c.id === id), `線索 ${id}`));
  if (level === 'hard') return clues;
  // 看過越久越可能想通：每過十個回合，少漏一些
  const fog = Math.max(0, 6 - Math.floor(s.turnNo / 10));
  return clues.filter((c) => ((hashOf(`${pid}|${c.id}|${s.caseId}`) % 16) >= fog));
}
function hashOf(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
function remaining(pack: WorldPack, clues: readonly Clue[]): Bitset {
  const u = buildUniverse(pack);
  const left = universeMask(u);
  for (const c of clues) andInto(left, clueMask(u, c));
  return left;
}

/** 想問什麼：越不確定的對象越想問；和可能的兇手、地點、共犯有關的再加重。進階規則一次問兩個。 */
export function botAsk(g: ExchangeGame, pack: WorldPack, pid: Id, level: BotLevel, rng: Rng): Subject[] {
  const u = buildUniverse(pack);
  // 只是估計哪裡最不確定；可能的世界太多時，等距抽樣就夠了
  const open = listBits(remaining(pack, understood(g, pid, level)));
  const stride = Math.max(1, Math.ceil(open.length / 4608));
  const worlds = open.filter((_, i) => i % stride === 0).map((i) => must(u.worlds[i], '世界'));
  const entropy = (values: string[]): number => {
    const n = new Map<string, number>();
    for (const v of values) n.set(v, (n.get(v) ?? 0) + 1);
    let h = 0;
    for (const c of n.values()) h -= (c / values.length) * Math.log2(c / values.length);
    return h;
  };
  const all = allSubjects(pack);
  const weights = all.map((x) => {
    const h = x.kind === 'person' ? entropy(worlds.map((w) => `${w.positions[x.id]}`)) + 2 * entropy(worlds.map((w) => (w.truth.culpritId === x.id ? w.truth.motiveId : '-')))
      : x.kind === 'room' ? 2 * entropy(worlds.map((w) => (w.truth.crimeRoomId === x.id ? '1' : '0')))
        : x.kind === 'accomplice' ? 2 * entropy(worlds.map((w) => `${w.truth.accompliceId}`))
          : entropy(worlds.map((w) => `${w.objects?.[x.id]}`)) + 2 * entropy(worlds.map((w) => (w.truth.weaponId === x.id ? '1' : '0')));
    return Math.round(Math.pow(h, 2) * (level === 'hard' ? 100 : 40)) + (level === 'hard' ? 1 : 25);
  });
  const picked: Subject[] = [];
  while (picked.length < EXCHANGE_RULES[g.state.mode].asks) {
    const i = rng.weighted(weights);
    picked.push(must(all[i], '詢問對象'));
    weights[i] = 0;
  }
  return picked;
}

/** 一次提供超過這個點數，對方多半付不起 */
const MAX_OFFER_POINTS = 6;
/** 要不要給：大多願意換，偶爾保留；優先拿出點數高、換得回東西的。進階規則有時會多拿幾張，換回更多線索。 */
export function botAnswer(g: ExchangeGame, pack: WorldPack, pid: Id, rng: Rng): Id[] {
  let options = eligibleOffers(g, pid, pack);
  if (options.length === 0 || rng.int(100) < 12) return [];
  const out: Id[] = [];
  do {
    const pick = must(options[rng.weighted(options.map((id) => 1 + pointsOf(g, [id])))], '線索');
    out.push(pick);
    options = options.filter((id) => id !== pick && pointsOf(g, [...out, id]) <= MAX_OFFER_POINTS);
  } while (out.length < EXCHANGE_RULES[g.state.mode].maxOffer && options.length > 0 && rng.int(100) < 45);
  return out;
}

/** 選哪幾份：點數高的優先；付最少的點數。只用畫面上看得到的資訊，不看誰看過哪一張。 */
export function botChoose(g: ExchangeGame, rng: Rng): Deal[] {
  const s = g.state;
  const { maxDeals, maxOffer } = EXCHANGE_RULES[s.mode];
  const maxPay = maxOffer > 1 ? 5 : 3;
  const offers = s.order.filter((p) => hasKey(s.offers, p) && (s.offers[p] as Id[]).length > 0).map((p) => ({ from: p, cost: pointsOf(g, s.offers[p] as Id[]) }));
  const deals: Deal[] = [];
  const used = new Set<Id>();
  for (const o of rng.shuffle(offers).sort((a, b) => b.cost - a.cost)) {
    if (deals.length >= maxDeals) break;
    const cards = eligiblePayment(g, o.from).filter((id) => !used.has(id));
    let best: Id[] | null = null;
    let bestScore = Infinity;
    const limit = Math.min(cards.length, 10);
    for (let m = 1; m < 1 << limit; m++) {
      const pick = cards.filter((_, i) => i < limit && ((m >> i) & 1) === 1);
      const points = pointsOf(g, pick);
      if (pick.length > maxPay || points < o.cost) continue;
      const score = points * 10 + pick.length * 3;
      if (score < bestScore) { bestScore = score; best = pick; }
    }
    if (best) { deals.push({ from: o.from, pay: best }); for (const id of best) used.add(id); }
  }
  return deals;
}

/** 有把握才指控：推到只剩一個答案。 */
export function botAccuse(g: ExchangeGame, pack: WorldPack, pid: Id, level: BotLevel): Truth | null {
  const clues = understood(g, pid, level);
  const r = solve(buildUniverse(pack), clues);
  return r.answers.length === 1 ? must(r.answers[0], '答案') : null;
}
/** 給模擬與測試：目前還剩幾種可能答案。 */
export function answersLeft(g: ExchangeGame, pack: WorldPack, pid: Id): number {
  return solve(buildUniverse(pack), understood(g, pid, 'hard')).answers.length;
}
export const worldsLeft = (g: ExchangeGame, pack: WorldPack, pid: Id): number => bitCount(remaining(pack, understood(g, pid, 'hard')));
