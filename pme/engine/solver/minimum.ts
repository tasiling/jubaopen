import type { Clue, Id, MinimumProof } from '../types.ts';
import type { Universe } from '../world/enumerate.ts';
import { clueMask } from './exact.ts';
import { universeMask } from '../constraints/evaluate.ts';
import { firstBit, isSubset, popcount32, setBit } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';

/** 精確枚舉全部子集的卡數上限（2^12＝4096）。 */
export const MAX_SUBSET_CLUES = 12;

const answerMaskCache = new WeakMap<Universe, Bitset[]>();
/** 每個答案對應的世界遮罩。 */
export function answerMasks(u: Universe): readonly Bitset[] {
  let hit = answerMaskCache.get(u);
  if (!hit) {
    hit = u.worldsOfAnswer.map((worlds) => {
      const m = new Uint32Array(u.words);
      for (const w of worlds) setBit(m, w);
      return m;
    });
    answerMaskCache.set(u, hit);
  }
  return hit;
}

/** 剩餘世界是否只對應一個答案（不需要知道真相：以剩下的第一個世界的答案為準）。 */
export function hasUniqueAnswer(u: Universe, left: Bitset): boolean {
  const first = firstBit(left);
  return first >= 0 && isSubset(left, answerMasks(u)[u.answerOfWorld[first] as number] as Bitset);
}

/**
 * 排除樣式：對每個「答案不同的世界」，記下哪些卡能排除它（第 i 位＝第 i 張卡）。
 * 一組卡有唯一解 ⇔ 每個樣式都至少被其中一張卡命中。只保留最小的樣式，其餘都被它們涵蓋。
 * 牌組必須至少容許一個世界；最多 30 張。
 */
export function exclusionPatterns(u: Universe, masks: readonly Bitset[], answerIndex: number): number[] {
  if (masks.length > 30) throw new RangeError(`排除樣式最多支援 30 張，收到 ${masks.length} 張`);
  const right = answerMasks(u)[answerIndex] as Bitset;
  // 張數不多時用陣列記錄出現過的樣式，比集合快很多；結果相同
  const small = masks.length <= 16 ? new Uint8Array(1 << masks.length) : null;
  const seen = new Set<number>();
  for (let i = 0; i < u.words; i++) {
    const size = Math.min(32, u.worlds.length - i * 32);
    const skip = right[i] as number;
    for (let bit = 0; bit < size; bit++) {
      if (((skip >>> bit) & 1) === 1) continue;
      let pattern = 0;
      for (let c = 0; c < masks.length; c++) if ((((masks[c] as Bitset)[i] as number) >>> bit & 1) === 0) pattern |= 1 << c;
      if (small) small[pattern] = 1; else seen.add(pattern);
    }
  }
  if (small) for (let p = 0; p < small.length; p++) if (small[p] === 1) seen.add(p);
  const all = [...seen].sort((x, y) => popcount32(x) - popcount32(y) || x - y);
  const out: number[] = [];
  for (const p of all) if (!out.some((q) => (q & p) === q)) out.push(p);
  return out;
}

/** 是否存在不超過 limit 張、就有唯一解的組合。精確搜尋，適用到 30 張。 */
export function hasUniqueWithin(patterns: readonly number[], limit: number): boolean {
  const search = (picked: number, room: number): boolean => {
    const open = patterns.find((p) => (p & picked) === 0);
    if (open === undefined) return true;
    if (room === 0) return false;
    for (let rest = open; rest !== 0;) {
      const low = rest & -rest;
      if (search(picked | low, room - 1)) return true;
      rest ^= low;
    }
    return false;
  };
  return search(0, limit);
}

/** 任意大小（最多 30 張）牌組的最少唯一解張數；整副牌沒有唯一解時回傳 null。 */
export function minimumClueCount(u: Universe, masks: readonly Bitset[]): number | null {
  const left = universeMask(u);
  for (const m of masks) for (let i = 0; i < left.length; i++) left[i] = (left[i] as number) & (m[i] as number);
  if (!hasUniqueAnswer(u, left)) return null;
  const patterns = exclusionPatterns(u, masks, u.answerOfWorld[firstBit(left)] as number);
  for (let k = 0; k <= masks.length; k++) if (hasUniqueWithin(patterns, k)) return k;
  return null;
}

/**
 * 對每個子集計算是否唯一解。回傳長度 2^n 的表；索引的第 i 位＝有沒有第 i 張卡。
 * 空集合也算在內。
 */
export function uniqueSubsetTable(u: Universe, masks: readonly Bitset[]): Uint8Array {
  const n = masks.length;
  if (n > MAX_SUBSET_CLUES) throw new RangeError(`子集枚舉上限 ${MAX_SUBSET_CLUES} 張，收到 ${n} 張`);
  const left = universeMask(u);
  for (const m of masks) for (let i = 0; i < left.length; i++) left[i] = (left[i] as number) & (m[i] as number);
  const witness = firstBit(left);
  if (witness < 0) return contradictoryTable(u, masks);
  // 有一個世界滿足全部卡，它在任何子集都會留下，所以唯一解只可能是它的答案
  const patterns = exclusionPatterns(u, masks, u.answerOfWorld[witness] as number);
  const unique = new Uint8Array(1 << n);
  for (let s = 0; s < unique.length; s++) {
    let good = 1;
    for (let i = 0; i < patterns.length; i++) if (((patterns[i] as number) & s) === 0) { good = 0; break; }
    unique[s] = good;
  }
  return unique;
}

/** 互相矛盾的牌組沒有共同世界，逐一計算每個子集剩下的世界。 */
function contradictoryTable(u: Universe, masks: readonly Bitset[]): Uint8Array {
  const unique = new Uint8Array(1 << masks.length);
  for (let s = 0; s < unique.length; s++) {
    const left = universeMask(u);
    for (let c = 0; c < masks.length; c++) if (((s >>> c) & 1) === 1) for (let i = 0; i < left.length; i++) left[i] = (left[i] as number) & ((masks[c] as Bitset)[i] as number);
    unique[s] = hasUniqueAnswer(u, left) ? 1 : 0;
  }
  return unique;
}

/** 最少卡數與最低費用分開計算。超過上限或無唯一解時明確回報未求得，不猜。 */
export function minimumProof(u: Universe, clues: readonly Clue[]): MinimumProof {
  if (clues.length > MAX_SUBSET_CLUES) {
    return { status: 'not-computed', reason: `牌組 ${clues.length} 張，超過精確枚舉上限 ${MAX_SUBSET_CLUES} 張` };
  }
  const table = uniqueSubsetTable(u, clues.map((c) => clueMask(u, c)));
  let minCount = Infinity;
  let minCountSet = -1;
  let minCountSubsets = 0;
  let minCost = Infinity;
  let minCostSet = -1;
  let irreducible = 0;
  for (let s = 0; s < table.length; s++) {
    if (table[s] === 0) continue;
    const count = popcount32(s);
    let cost = 0;
    let minimal = true;
    for (let i = 0; i < clues.length; i++) {
      if (((s >>> i) & 1) === 0) continue;
      cost += (clues[i] as Clue).cost;
      if (table[s ^ (1 << i)] === 1) minimal = false;
    }
    if (minimal) irreducible++;
    if (count < minCount) { minCount = count; minCountSet = s; minCountSubsets = 1; }
    else if (count === minCount) minCountSubsets++;
    if (cost < minCost) { minCost = cost; minCostSet = s; }
  }
  if (minCountSet < 0) return { status: 'not-computed', reason: '整副牌沒有唯一解' };
  const idsOf = (s: number): Id[] => clues.filter((_, i) => ((s >>> i) & 1) === 1).map((c) => c.id);
  return {
    status: 'computed',
    subsetsChecked: table.length,
    minClueCount: minCount,
    minClueExample: idsOf(minCountSet),
    minClueSubsetCount: minCountSubsets,
    irreducibleSubsetCount: irreducible,
    minCost,
    minCostExample: idsOf(minCostSet),
  };
}

/**
 * 在任意大小的線索池中，求得到唯一解的最少張數（精確值；超過 limit 時回傳 null）。
 * 作法：每個「答案不同的世界」都至少要被一張卡排除，因此是最小命中集合；
 * 每次挑最難排除的世界分支，逐步加深搜尋，不會漏解。
 * 任何牌組都是線索池的子集，所以這個值是該真實世界所有可能牌組的下界。
 */
export function poolMinimumClues(u: Universe, masks: readonly Bitset[], worldIndex: number, limit: number): { count: number; picks: number[] } | null {
  const answer = u.answerOfWorld[worldIndex] as number;
  const wrong = u.worlds.map((_, i) => i).filter((i) => u.answerOfWorld[i] !== answer);
  const excluders = wrong.map((w) => masks.map((m, i) => (((m[w >>> 5] as number) >>> (w & 31)) & 1) === 0 ? i : -1).filter((i) => i >= 0));
  if (excluders.some((e) => e.length === 0)) return null;
  const order = wrong.map((_, i) => i).sort((a, b) => (excluders[a] as number[]).length - (excluders[b] as number[]).length || a - b);
  const excludes = masks.map((m) => { const s = new Uint8Array(wrong.length); wrong.forEach((w, i) => { if ((((m[w >>> 5] as number) >>> (w & 31)) & 1) === 0) s[i] = 1; }); return s; });
  const picks: number[] = [];
  const search = (room: number): boolean => {
    const open = order.find((i) => !picks.some((p) => (excludes[p] as Uint8Array)[i] === 1));
    if (open === undefined) return true;
    if (room === 0) return false;
    for (const c of excluders[open] as number[]) {
      picks.push(c);
      if (search(room - 1)) return true;
      picks.pop();
    }
    return false;
  };
  for (let k = 0; k <= limit; k++) {
    picks.length = 0;
    if (search(k)) return { count: picks.length, picks: [...picks] };
  }
  return null;
}
