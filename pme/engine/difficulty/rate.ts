import type { AnswerField, Clue, ClueFamily, Difficulty, DifficultyMetrics, MinimumProof, PmeError, ProofStep, WorldPack } from '../types.ts';
import { answerFieldsOf, DIFFICULTY_VERSION, featuresOf } from '../versions.ts';
import type { Universe } from '../world/enumerate.ts';
import { clueMask } from '../solver/exact.ts';
import { hasUniqueAnswer, minimumProof } from '../solver/minimum.ts';
import { solveLikeHuman } from '../solver/human.ts';
import type { HumanSolution } from '../solver/human.ts';
import { universeMask } from '../constraints/evaluate.ts';
import { andInto } from '../util/bitset.ts';
import { templateOf } from '../clues/templates.ts';
import { uniqueSorted } from '../util/order.ts';

export interface DifficultyThreshold {
  /** 唯一解的最少卡數範圍（全子集精確枚舉） */
  minClues: number;
  maxClues: number;
  /** 空間推理層數上限（簡單級：無強制多層空間推理） */
  maxSpatialDepth?: number;
  /** 至少一個答案欄位的證明用到間接類線索，且該欄深度達標 */
  minIndirectChainDepth?: number;
  /** 最淺完整證明的深度下限 */
  minProofDepth?: number;
  /** 直接類卡子集不得有唯一解 */
  forbidDirectOnlySolution?: boolean;
}

/** 規格書第 8 節的初始分級，數字未經更動。調整時必須另立版本，不能就地修改。 */
export const DIFFICULTY_THRESHOLDS: { readonly version: string; readonly levels: Readonly<Record<Difficulty, DifficultyThreshold>> } = {
  version: DIFFICULTY_VERSION,
  levels: {
    easy: { minClues: 3, maxClues: 4, maxSpatialDepth: 1 },
    normal: { minClues: 5, maxClues: 6, minIndirectChainDepth: 2 },
    hard: { minClues: 7, maxClues: Infinity, minProofDepth: 3, forbidDirectOnlySolution: true },
  },
};

/** 牌組限制（規格書第 7 節）：四人以下的世界包。 */
export const DECK_LIMITS = { minCards: 8, maxCards: 12, minFamilies: 3 } as const;
export type DeckLimits = { readonly minCards: number; readonly maxCards: number; readonly minFamilies: number };
/**
 * 五人的世界包：要排除的可能多了三十倍，困難級常要十二張以上才湊得出唯一解，所以張數範圍放大成 10–16 張。
 * 分級門檻（最少張數、推理深度）不變；四人以下的世界包照舊。
 */
export const DECK_LIMITS_FIVE: DeckLimits = { minCards: 10, maxCards: 16, minFamilies: 3 };
export const deckLimitsFor = (pack: Pick<WorldPack, 'people'> | undefined): DeckLimits => (pack && pack.people.length >= 5 ? DECK_LIMITS_FIVE : DECK_LIMITS);

export interface Rating { metrics: DifficultyMetrics; minimum: MinimumProof; human: HumanSolution; proof: ProofStep[] }

function uniqueFrom(u: Universe, clues: readonly Clue[]): boolean {
  const left = universeMask(u);
  for (const c of clues) andInto(left, clueMask(u, c));
  return hasUniqueAnswer(u, left);
}

export function rateDeck(u: Universe, clues: readonly Clue[], known?: { minimum?: MinimumProof; human?: HumanSolution }): Rating {
  const human = known?.human ?? solveLikeHuman(u.pack, clues);
  const minimum = known?.minimum ?? minimumProof(u, clues);
  const category = (c: Clue) => templateOf(c.templateId).category;
  const indirect = new Set(clues.filter((c) => category(c) === 'indirect').map((c) => c.id));
  const indirectChainFields = human.solved
    ? answerFieldsOf(u.pack.rulesetVersion).filter((f: AnswerField) => (human.fieldDepths[f] ?? 0) >= 2 && (human.fieldClueIds[f] ?? []).some((c) => indirect.has(c)))
    : [];
  const proof = human.solved ? human.steps : [];
  return {
    minimum,
    human,
    proof,
    metrics: {
      proofDepth: human.proofDepth,
      fieldDepths: human.fieldDepths,
      spatialDepth: human.spatialDepth,
      humanSolvable: human.solved,
      proofStepCount: proof.length,
      indirectChainFields,
      directOnlyUnique: uniqueFrom(u, clues.filter((c) => category(c) === 'direct')),
      nonSpatialUnique: uniqueFrom(u, clues.filter((c) => category(c) !== 'indirect')),
      families: uniqueSorted(clues.map((c) => templateOf(c.templateId).family)) as ClueFamily[],
      cardCount: clues.length,
      essentialClueIds: clues.filter((c) => !uniqueFrom(u, clues.filter((x) => x !== c))).map((c) => c.id),
    },
  };
}

const mismatch = (check: string, message: string, details: Record<string, unknown>): PmeError => ({
  code: 'DIFFICULTY_MISMATCH', path: check, message, details,
});

/** 逐條比對版本化門檻；回傳所有不符合的項目，空陣列才算符合。 */
export function judgeDifficulty(r: Pick<Rating, 'metrics' | 'minimum'>, level: Difficulty, thresholds = DIFFICULTY_THRESHOLDS): PmeError[] {
  const t = thresholds.levels[level];
  const m = r.metrics;
  const out: PmeError[] = [];
  if (r.minimum.status !== 'computed') {
    return [{ code: 'MINIMUM_NOT_COMPUTED', path: 'minimum', message: r.minimum.reason }];
  }
  const n = r.minimum.minClueCount;
  if (n < t.minClues) out.push(mismatch('min-clues-low', `最少 ${n} 張即可破案，低於 ${level} 的下限 ${t.minClues}`, { actual: n, required: t.minClues }));
  if (n > t.maxClues) out.push(mismatch('min-clues-high', `最少需要 ${n} 張，高於 ${level} 的上限 ${t.maxClues}`, { actual: n, required: t.maxClues }));
  if (!m.humanSolvable) return [...out, mismatch('human-unsolved', '人類規則無法完成四欄推理', {})];
  if (t.maxSpatialDepth !== undefined && (m.spatialDepth ?? Infinity) > t.maxSpatialDepth) {
    out.push(mismatch('spatial-depth', `強制空間推理 ${m.spatialDepth} 層，超過上限 ${t.maxSpatialDepth}`, { actual: m.spatialDepth }));
  }
  if (t.minIndirectChainDepth !== undefined) {
    const best = Math.max(0, ...m.indirectChainFields.map((f) => m.fieldDepths[f] ?? 0));
    if (best < t.minIndirectChainDepth) out.push(mismatch('indirect-chain', `沒有深度達 ${t.minIndirectChainDepth} 的間接推理鏈`, { actual: best }));
  }
  if (t.minProofDepth !== undefined && (m.proofDepth ?? 0) < t.minProofDepth) {
    out.push(mismatch('proof-depth', `最淺完整證明深度 ${m.proofDepth}，低於 ${t.minProofDepth}`, { actual: m.proofDepth }));
  }
  if (t.forbidDirectOnlySolution && m.directOnlyUnique) out.push(mismatch('direct-only', '只靠直接類卡就有唯一解', {}));
  return out;
}

/** 牌組結構限制：張數、模板家族、至少一張間接類線索；有證詞的規則版本，每人剛好一句。 */
export function judgeDeckShape(clues: readonly Clue[], pack?: WorldPack): PmeError[] {
  const out: PmeError[] = [];
  const shape = (path: string, message: string): void => { out.push({ code: 'DECK_SHAPE', path, message }); };
  const lim = deckLimitsFor(pack);
  if (clues.length < lim.minCards || clues.length > lim.maxCards) shape('card-count', `牌組 ${clues.length} 張，應為 ${lim.minCards}–${lim.maxCards} 張`);
  if (new Set(clues.map((c) => templateOf(c.templateId).family)).size < lim.minFamilies) shape('families', `模板家族少於 ${lim.minFamilies} 種`);
  if (!clues.some((c) => templateOf(c.templateId).category === 'indirect')) shape('indirect', '沒有位置或相鄰關係的間接線索');
  if (pack) {
    const want = featuresOf(pack.rulesetVersion).testimony ? 1 : 0;
    const says = clues.filter((c) => templateOf(c.templateId).family === 'testimony');
    for (const p of pack.people) {
      const n = says.filter((c) => c.params['person'] === p.id).length;
      if (n !== want) shape('testimony', `${p.id} 有 ${n} 句證詞，應為 ${want} 句`);
    }
  }
  return out;
}
