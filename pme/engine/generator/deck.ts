import type { Clue, Difficulty, Truth, WorldState } from '../types.ts';
import type { Rng } from '../random/seeded-rng.ts';
import type { Universe } from '../world/enumerate.ts';
import { trueClues, toClue } from '../clues/pool.ts';
import { clueMask } from '../solver/exact.ts';
import type { PoolEntry } from '../clues/pool.ts';
import { exclusionPatterns, hasUniqueAnswer, hasUniqueWithin, minimumProof, PatternTracker, poolMinimumClues } from '../solver/minimum.ts';
import { solveLikeHuman } from '../solver/human.ts';
import { universeMask } from '../constraints/evaluate.ts';
import { andInto, isSubset } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { deckLimitsFor, DIFFICULTY_THRESHOLDS } from '../difficulty/rate.ts';
import type { DeckLimits } from '../difficulty/rate.ts';
import { featuresOf } from '../versions.ts';

/**
 * 組牌設定（v1–v2 為 assembly-1、assembly-2；v3–v5 為 assembly-3；v6–v9 為 assembly-4）：只影響「怎麼挑卡」，不影響「是否合格」。
 * 合格與否一律由 difficulty/rate.ts 的門檻與 validate-case.ts 決定。
 */
interface AssemblyProfile {
  /** 模板被抽中的相對權重；未列出＝不用於此難度 */
  weights: Readonly<Record<string, number>>;
  /** 同一模板在一副牌中的張數上限 */
  maxPerTemplate: number;
  /**
   * 額外品質要求，比規格門檻更嚴：拿掉所有位置／相鄰卡後不得有唯一解。
   * 規格的「直接類卡子集無唯一解」在目前模板下必然成立（沒有任何直接類卡能區分動機），
   * 所以另外用這一條確保普通與困難案件真的需要位置推理。
   */
  requireSpatialReasoning: boolean;
  /** 額外品質要求：不可再刪減的唯一解組合至少幾組，避免每張卡都是唯一關鍵、少買一張就解不開 */
  minRoutes: number;
  /** 額外品質要求：最淺完整證明的深度上限，避免簡單、普通案件比困難案件還深 */
  maxProofDepth: number;
  /** 個別模板的張數上限，比 maxPerTemplate 更嚴 */
  maxOf?: Readonly<Record<string, number>>;
  /** 這幾種說法合計剛好幾張；first 表示一開始就放進核心。張數固定，玩家就不能從「有幾張」猜出有沒有共犯 */
  exactly?: readonly { ids: readonly string[]; n: number; first?: boolean }[];
  /** 最低證明費用的範圍：太便宜或太貴的路線集中在某一種案件時，目標費用就會透露答案 */
  minCost?: number;
  maxCost?: number;
  /** 固定張數；max 表示這個世界包的張數上限。未設定時在張數範圍內隨機（四人 8–12、五人 10–16） */
  size?: number | 'max';
  /** 證詞模板的權重；每人固定抽一句，不計入 maxPerTemplate。有證詞的規則版本才有 */
  testimony?: Readonly<Record<string, number>>;
}
const PROFILES_V1: Readonly<Record<Difficulty, AssemblyProfile>> = {
  easy: {
    weights: {
      weapon_is: 8, weapon_not: 2, weapon_either: 2, crime_room_is: 8, crime_room_not: 2, culprit_not: 2,
      pair_not: 3, pair_either: 3, position_is: 5, position_not: 2, position_either: 2, adjacent: 2, nonadjacent: 2,
    },
    maxPerTemplate: 3,
    requireSpatialReasoning: false,
    minRoutes: 2,
    maxProofDepth: 2,
  },
  normal: {
    weights: {
      weapon_not: 4, weapon_either: 4, crime_room_is: 4, crime_room_not: 3, culprit_not: 2,
      pair_not: 3, pair_either: 4, position_is: 4, position_not: 2, position_either: 3, adjacent: 4, nonadjacent: 3,
    },
    maxPerTemplate: 3,
    requireSpatialReasoning: true,
    minRoutes: 2,
    maxProofDepth: 3,
  },
  hard: {
    weights: {
      weapon_not: 4, weapon_either: 4, crime_room_is: 1, crime_room_not: 4, culprit_not: 2,
      pair_not: 5, pair_either: 1, position_is: 1, position_not: 3, position_either: 4, adjacent: 4, nonadjacent: 4,
    },
    maxPerTemplate: 4,
    requireSpatialReasoning: true,
    minRoutes: 2,
    maxProofDepth: Infinity,
  },
};

/** 規則 v2：物件位置加入推理，物件線索和行蹤線索的比重相近。 */
const PROFILES_V2: Readonly<Record<Difficulty, AssemblyProfile>> = {
  easy: {
    weights: {
      crime_room_is: 7, crime_room_not: 1, culprit_not: 2, weapon_not: 1, weapon_either: 2, pair_not: 3, pair_either: 4,
      position_is: 5, position_not: 1, position_either: 2, adjacent: 1, nonadjacent: 1,
      object_is: 5, object_not: 1, object_either: 2, with_is: 5, with_not: 1,
    },
    maxPerTemplate: 2, requireSpatialReasoning: false, minRoutes: 2, maxProofDepth: 2,
  },
  normal: {
    weights: {
      crime_room_is: 2, crime_room_not: 3, culprit_not: 2, weapon_not: 2, weapon_either: 2, pair_not: 3, pair_either: 4,
      position_is: 3, position_not: 2, position_either: 3, adjacent: 3, nonadjacent: 2,
      object_is: 3, object_not: 2, object_either: 3, with_is: 4, with_not: 2,
    },
    maxPerTemplate: 2, requireSpatialReasoning: true, minRoutes: 2, maxProofDepth: 3,
  },
  hard: {
    weights: {
      crime_room_is: 0, crime_room_not: 3, culprit_not: 2, weapon_not: 3, weapon_either: 2, pair_not: 5, pair_either: 1,
      position_is: 1, position_not: 3, position_either: 4, adjacent: 4, nonadjacent: 4,
      object_is: 1, object_not: 3, object_either: 4, with_is: 2, with_not: 4,
    },
    maxPerTemplate: 3, requireSpatialReasoning: true, minRoutes: 2, maxProofDepth: Infinity,
  },
};
/** 有空房間的規則版本，多兩種「有沒有人」的線索。 */
const withEmptyRoom = (p: AssemblyProfile, empty: number, occupied: number): AssemblyProfile => ({ ...p, weights: { ...p.weights, room_empty: empty, room_occupied: occupied } });
/** 證詞多半要先判斷真假才有用，所以證明深度上限放寬一層；分級門檻不變。 */
const withTestimony = (p: AssemblyProfile, easy: boolean): AssemblyProfile => ({
  ...p, maxProofDepth: p.maxProofDepth + 1, maxOf: { pair_either: 1, culprit_not: 1 },
  // 簡單級多用一眼就能核對的證詞和線索
  ...(easy ? { weights: { ...p.weights, culprit_not: 0, crime_room_is: 3, position_is: 8, position_either: 1, object_is: 8, object_either: 1, with_is: 6, weapon_either: 1 }, maxPerTemplate: 3 } : {}),
  testimony: easy ? { say_at: 8, say_not_at: 1, say_with: 4, say_next: 0, say_object: 5, say_empty: 2 } : { say_at: 5, say_not_at: 3, say_with: 4, say_next: 2, say_object: 3, say_empty: 2 },
});
/** 說明有沒有共犯的說法；兩種案件各有對應的一種 */
const DECIDES = ['accomplice_exists', 'accomplice_none', 'accomplice_either', 'acted_alone'];
/**
 * 共犯：多一個要找的人，推理要多看一層，所以證明深度上限放寬一層；分級門檻不變。
 * 每案固定一張「有沒有共犯」、一張「某人和本案無關」、一張動機二選一（有證詞時不放「某人和本案無關」，
 * 否則有共犯的案件不看證詞就知道兇手；交換線索補充線索時仍會用到）。
 * 這樣有共犯和沒有共犯的案件，線索的種類、張數、費用才會一樣，從卡背看不出來。
 */
// 五人的世界包抽樣過：有共犯和沒有共犯的案件，最常見的最低證明費用也落在同樣的數字，所以共用
const helperCost = (p: AssemblyProfile, d: Difficulty): number => (d === 'easy' ? 9 : d === 'normal' ? 11 : p.testimony ? 13 : 12);
const withAccomplice = (p: AssemblyProfile, d: Difficulty): AssemblyProfile => ({
  ...p, maxProofDepth: p.maxProofDepth + 1,
  exactly: [{ ids: DECIDES, n: 1, first: true }, { ids: ['not_involved'], n: p.testimony ? 0 : 1 }, { ids: ['pair_either'], n: 1 }, { ids: ['crime_room_is'], n: d === 'easy' && !p.testimony ? 1 : 0 }],
  // 目標費用會顯示給玩家，所以同一種設定固定成同一個數字，不會透露有沒有共犯
  ...(d === 'hard' ? { size: 'max' as const } : {}), minCost: helperCost(p, d), maxCost: helperCost(p, d),
  weights: {
    // 「某人和本案無關」已經包含「不是兇手」
    ...p.weights, culprit_not: 0, not_involved: d === 'hard' ? 1 : 2,
    // 簡單級最多四張關鍵線索，所以把「有沒有共犯」和人物合在一起說；有證詞時由證詞判斷是誰，不直接點名
    ...(d === 'easy' && !p.testimony ? { accomplice_either: 1, acted_alone: 1 } : { accomplice_exists: 1, accomplice_none: 1 }),
  },
});
const each = (f: (d: Difficulty) => AssemblyProfile): Readonly<Record<Difficulty, AssemblyProfile>> => ({ easy: f('easy'), normal: f('normal'), hard: f('hard') });
/** 多一個房間，弱線索湊不到唯一解；困難級改用稍強的線索，門檻（最少七張、深度三）不變 */
const HARD_WITH_FIVE_ROOMS: AssemblyProfile = {
  ...PROFILES_V2.hard,
  weights: {
    ...PROFILES_V2.hard.weights, crime_room_not: 2, weapon_not: 2, position_is: 3, position_not: 1, object_is: 3, object_not: 1, with_is: 5, with_not: 2, nonadjacent: 2,
  },
};
const PROFILES_V4 = each((d) => (d === 'easy' ? withEmptyRoom(PROFILES_V2.easy, 3, 1) : d === 'normal' ? withEmptyRoom(PROFILES_V2.normal, 2, 2) : withEmptyRoom(HARD_WITH_FIVE_ROOMS, 4, 1)));
const PROFILES_V3 = each((d) => withTestimony(PROFILES_V2[d], d === 'easy'));
const PROFILES_V5 = each((d) => withTestimony(PROFILES_V4[d], d === 'easy'));
export const ASSEMBLY_PROFILES: Readonly<Record<string, Readonly<Record<Difficulty, AssemblyProfile>>>> = {
  v1: PROFILES_V1, v2: PROFILES_V2, v3: PROFILES_V3, v4: PROFILES_V4, v5: PROFILES_V5,
  // 多一個要找的人，弱線索在十二張內常湊不到唯一解；困難級改用和五個房間相同、稍強的線索，門檻不變
  v6: each((d) => withAccomplice(d === 'hard' ? HARD_WITH_FIVE_ROOMS : PROFILES_V2[d], d)), v7: each((d) => withAccomplice(PROFILES_V3[d], d)),
  v8: each((d) => withAccomplice(PROFILES_V4[d], d)), v9: each((d) => withAccomplice(PROFILES_V5[d], d)),
};

/** 同一人物、同一種說法最多幾張，避免連續三張都是「某人位於甲或乙」 */
const MAX_SAME_TEMPLATE_PER_PERSON = 2;

export type AssemblyFailure =
  | 'POOL_HAS_NO_UNIQUE_SOLUTION' | 'POOL_MINIMUM_ABOVE_LIMIT' | 'NO_UNIQUE_WITHIN_CARD_LIMIT' | 'CORE_OUTSIDE_RANGE' | 'CANNOT_FILL_DECK'
  | 'TESTIMONY_NOT_REQUIRED' | 'SPATIAL_REASONING_NOT_REQUIRED' | 'NO_ALTERNATIVE_ROUTE' | 'PROOF_TOO_DEEP_FOR_LEVEL' | 'COST_OUTSIDE_RANGE' | 'MINIMUM_ABOVE_LIMIT';
export type AssemblyResult = { ok: true; deck: Clue[] } | { ok: false; reason: AssemblyFailure };

/** 世界數或線索很多時（空房間、證詞），逐案計算「線索池最少張數」太慢；那只影響失敗原因的說明，不影響結果 */
const MAX_WORLDS_FOR_POOL_MINIMUM = 6000;
const poolCache = new WeakMap<Universe, Map<string, AssemblyFailure | null>>();

/** 線索池層級的可行性：沒有唯一解，或最少張數已高於門檻上限時，任何牌組都不可能合格。 */
function poolFailure(u: Universe, pool: readonly PoolEntry[], worldIndex: number, maxClues: number, lim: DeckLimits): AssemblyFailure | null {
  let byWorld = poolCache.get(u);
  if (!byWorld) poolCache.set(u, (byWorld = new Map()));
  const key = `${worldIndex}|${maxClues}`;
  const hit = byWorld.get(key);
  if (hit !== undefined) return hit;
  // 交集很快就只剩少數幾格有世界，之後只算那幾格；結果和逐格全部計算相同
  const left = universeMask(u);
  let live: number[] = Array.from(left, (_, i) => i);
  for (const e of pool) {
    const next: number[] = [];
    for (const i of live) { const v = (left[i] as number) & (e.mask[i] as number); left[i] = v; if (v !== 0) next.push(i); }
    live = next;
  }
  let out: AssemblyFailure | null = null;
  if (!hasUniqueAnswer(u, left)) out = 'POOL_HAS_NO_UNIQUE_SOLUTION';
  else if (maxClues < lim.maxCards && u.worlds.length <= MAX_WORLDS_FOR_POOL_MINIMUM && !featuresOf(u.pack.rulesetVersion).testimony && !poolMinimumClues(u, pool.map((e) => e.mask), worldIndex, maxClues)) out = 'POOL_MINIMUM_ABOVE_LIMIT';
  byWorld.set(key, out);
  return out;
}

export function assembleDeck(u: Universe, world: WorldState, worldIndex: number, difficulty: Difficulty, rng: Rng): AssemblyResult {
  const pool = trueClues(u, world);
  const answerIndex = u.answerOfWorld[worldIndex] as number;
  const { maxClues } = DIFFICULTY_THRESHOLDS.levels[difficulty];
  const lim = deckLimitsFor(u.pack);
  let result = tryAssemble(u, pool, answerIndex, difficulty, rng, lim);
  // 張數超過門檻的牌組，後面的評分一定會淘汰，先擋下來省時間
  if (result.ok && maxClues < lim.maxCards
    && !hasUniqueWithin(exclusionPatterns(u, result.deck.map((c) => clueMask(u, c)), answerIndex), maxClues)) result = { ok: false, reason: 'MINIMUM_ABOVE_LIMIT' };
  if (result.ok) return result;
  const impossible = poolFailure(u, pool, worldIndex, maxClues, lim);
  return impossible ? { ok: false, reason: impossible } : result;
}

function tryAssemble(u: Universe, pool: readonly PoolEntry[], answerIndex: number, difficulty: Difficulty, rng: Rng, lim: DeckLimits): AssemblyResult {
  const threshold = DIFFICULTY_THRESHOLDS.levels[difficulty];
  const profile = (ASSEMBLY_PROFILES[u.pack.rulesetVersion] as Readonly<Record<Difficulty, AssemblyProfile>>)[difficulty];
  const fixedSize = profile.size === 'max' ? lim.maxCards : profile.size;

  // 語意等價的說法（例如「不是 A」與「是 B 或 C」）只留一種，由種子決定用哪一種
  const byMask = new Map<string, PoolEntry>();
  for (const e of rng.shuffle(pool)) if ((profile.weights[e.template.id] ?? 0) > 0 && !byMask.has(e.maskKey)) byMask.set(e.maskKey, e);
  const candidates = [...byMask.values()];
  const weightOf = (e: PoolEntry): number => profile.weights[e.template.id] ?? 0;

  const deck: PoolEntry[] = [];
  const fixed = (profile.exactly ?? []).map((x) => ({ ...x, of: (e: PoolEntry): boolean => x.ids.includes(e.template.id) }));
  const short = (x: (typeof fixed)[number]): boolean => deck.filter(x.of).length < x.n;
  const quotaLeft = (e: PoolEntry): boolean => {
    const same = deck.filter((d) => d.template.id === e.template.id);
    const person = e.params['person'];
    if (fixed.some((x) => x.of(e) && !short(x))) return false;
    return same.length < Math.min(profile.maxPerTemplate, profile.maxOf?.[e.template.id] ?? Infinity)
      && (person === undefined || same.filter((d) => d.params['person'] === person).length < MAX_SAME_TEMPLATE_PER_PERSON);
  };
  const clues = (entries: readonly PoolEntry[]): Clue[] => entries.map((e, i) => toClue(e, `t${i}`));

  // 0. 證詞：每人固定一句，誰說了幾句不會透露兇手是誰
  const spoken: PoolEntry[] = [];
  if (featuresOf(u.pack.rulesetVersion).testimony) {
    const says = profile.testimony ?? {};
    for (const p of u.pack.people) {
      const lines = pool.filter((e) => (says[e.template.id] ?? 0) > 0 && e.params['person'] === p.id && !spoken.some((s) => s.maskKey === e.maskKey));
      // 先抽說法再抽內容，內容種類多的說法才不會蓋過其他說法
      const kinds = Object.keys(says).filter((id) => lines.some((e) => e.template.id === id));
      const kind = kinds[rng.weighted(kinds.map((id) => says[id] as number))];
      spoken.push(rng.pick(lines.filter((e) => e.template.id === kind)));
    }
    deck.push(...spoken);
  }

  // 1. 核心：逐張加入「確實能減少候選」的卡，直到答案唯一
  for (const x of fixed) if (x.first) {
    const options = candidates.filter((e) => x.of(e));
    if (options.length === 0) return { ok: false, reason: 'CANNOT_FILL_DECK' };
    deck.push(options[rng.weighted(options.map(weightOf))] as PoolEntry);
  }
  let left: Bitset = universeMask(u);
  for (const s of deck) andInto(left, s.mask);
  while (!hasUniqueAnswer(u, left)) {
    if (deck.length >= lim.maxCards) return { ok: false, reason: 'NO_UNIQUE_WITHIN_CARD_LIMIT' };
    const now = left;
    const options = candidates.filter((e) => !deck.includes(e) && quotaLeft(e));
    // 只看還有世界剩下的那幾格，結果和整段比對相同
    const live: number[] = [];
    for (let i = 0; i < now.length; i++) if (now[i] !== 0) live.push(i);
    const useful = options.filter((e) => !live.every((i) => ((now[i] as number) & ~(e.mask[i] as number)) === 0));
    if (useful.length === 0) return { ok: false, reason: 'NO_UNIQUE_WITHIN_CARD_LIMIT' };
    const pick = useful[rng.weighted(useful.map(weightOf))] as PoolEntry;
    deck.push(pick);
    left = left.slice();
    andInto(left, pick.mask);
  }
  // 2. 去掉核心中多餘的卡，留下不可再刪減的推理主線
  for (const e of rng.shuffle(deck)) {
    if (spoken.includes(e)) continue;
    const x = universeMask(u);
    for (const d of deck) if (d !== e) andInto(x, d.mask);
    if (hasUniqueAnswer(u, x)) deck.splice(deck.indexOf(e), 1);
  }
  if (deck.length < threshold.minClues) return { ok: false, reason: 'CORE_OUTSIDE_RANGE' };

  // 3. 補充線索：增加替代路線，但不得讓最少卡數跌破下限，也不得讓困難案件出現過淺的捷徑
  // 補卡時一張一張試，排除樣式用逐張累加的方式算，結果和整副重算相同
  let tracker: PatternTracker | null = null;
  const acceptable = (entries: readonly PoolEntry[], extra?: PoolEntry): boolean => {
    const shortcut = tracker && extra ? tracker.shortcutWith(extra.mask, threshold.minClues - 1) : hasUniqueWithin(exclusionPatterns(u, entries.map((e) => e.mask), answerIndex), threshold.minClues - 1);
    if (shortcut) return false;
    if (threshold.minProofDepth === undefined) return true;
    const h = solveLikeHuman(u.pack, clues(entries));
    return !h.solved || (h.proofDepth as number) >= threshold.minProofDepth;
  };
  if (spoken.length > 0 && !acceptable(deck)) return { ok: false, reason: 'CORE_OUTSIDE_RANGE' };
  const size = fixedSize ?? Math.max(deck.length, lim.minCards + rng.int(lim.maxCards - lim.minCards + 1));
  // 已被某一張卡完全涵蓋、或會完全涵蓋某一張卡的，都算同義重複，不加入
  let spare = candidates.filter((e) => !deck.includes(e));
  tracker = new PatternTracker(u, answerIndex, deck.map((e) => e.mask));
  // 留下來的候選卡已經和之前的牌比對過，之後只要和新加入的牌比對；結果和每次整副比對相同
  let compared = 0;
  while (deck.length < size) {
    const fresh = deck.slice(compared);
    compared = deck.length;
    spare = spare.filter((e) => quotaLeft(e) && !fresh.some((d) => isSubset(d.mask, e.mask) || isSubset(e.mask, d.mask)));
    // 固定張數的先補齊
    const due = spare.filter((e) => fixed.some((x) => x.of(e) && short(x)));
    const options = due.length > 0 ? due : spare;
    if (options.length === 0) break;
    const pick = options[rng.weighted(options.map(weightOf))] as PoolEntry;
    spare = spare.filter((e) => e !== pick);
    if (acceptable([...deck, pick], pick)) { deck.push(pick); tracker.add(pick.mask); }
  }
  if (deck.length < (fixedSize ?? lim.minCards) || fixed.some(short)) return { ok: false, reason: 'CANNOT_FILL_DECK' };
  if (spoken.length > 0) {
    // 證詞不能只是裝飾：拿掉全部證詞，就不能確定兇手是誰
    const x = universeMask(u);
    for (const d of deck) if (!spoken.includes(d)) andInto(x, d.mask);
    if (isSubset(x, clueMask(u, { predicate: { op: 'CULPRIT_IS', person: (u.answers[answerIndex] as Truth).culpritId } }))) return { ok: false, reason: 'TESTIMONY_NOT_REQUIRED' };
  }
  if (profile.requireSpatialReasoning) {
    const x = universeMask(u);
    for (const d of deck) if (d.template.category !== 'indirect') andInto(x, d.mask);
    if (hasUniqueAnswer(u, x)) return { ok: false, reason: 'SPATIAL_REASONING_NOT_REQUIRED' };
  }
  const routes = minimumProof(u, clues(deck));
  if (routes.status !== 'computed' || routes.irreducibleSubsetCount < profile.minRoutes) return { ok: false, reason: 'NO_ALTERNATIVE_ROUTE' };
  if (routes.minCost < (profile.minCost ?? 0) || routes.minCost > (profile.maxCost ?? Infinity)
    // 目標費用不會超過全部買齊的費用；整副牌太便宜，目標就會變低
    || (profile.minCost !== undefined && deck.reduce((n, e) => n + e.template.cost(e.params), 0) < routes.minCost + 3)) return { ok: false, reason: 'COST_OUTSIDE_RANGE' };
  if (profile.maxProofDepth !== Infinity && (solveLikeHuman(u.pack, clues(deck)).proofDepth ?? 0) > profile.maxProofDepth) return { ok: false, reason: 'PROOF_TOO_DEEP_FOR_LEVEL' };
  // 4. 洗牌後才編號，編號與順序不帶有「哪張是關鍵卡」的資訊
  return { ok: true, deck: rng.shuffle(deck).map((e, i) => toClue(e, `c${String(i + 1).padStart(2, '0')}`)) };
}
