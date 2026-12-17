import type { Clue, Difficulty, PmeError, PrivateCase, ValidationReport, WorldState } from '../types.ts';
import { contentVersions, DIFFICULTY_VERSION } from '../versions.ts';
import type { Universe } from '../world/enumerate.ts';
import { truthKey, worldIndexOf } from '../world/enumerate.ts';
import { solve } from '../solver/exact.ts';
import { checkProof } from '../solver/proof.ts';
import { judgeDeckShape, judgeDifficulty, rateDeck } from '../difficulty/rate.ts';
import { predicateKey } from '../constraints/ast.ts';
import { canonicalHash } from '../util/canonical-json.ts';
import { clonePlain, compareIds } from '../util/order.ts';

/** 評分用目標費用＝最小證明費用＋容錯；只影響評級，不是失敗線。 */
export const TARGET_COST_TOLERANCE = 3;

export interface CaseParts {
  seed: string;
  attempt: number;
  difficulty: Difficulty;
  world: WorldState;
  deck: Clue[];
}

/** 由牌組內容推導出報告。生成與驗證共用同一份計算，驗證端另有獨立求解器交叉核對。 */
export function buildReport(u: Universe, parts: CaseParts): ValidationReport {
  const { deck, world, difficulty } = parts;
  const worldIndex = worldIndexOf(u, world);
  const versions = contentVersions(u.pack.rulesetVersion);
  const before = solve(u, []);
  const after = solve(u, deck);
  const rating = rateDeck(u, deck);
  const totalCost = deck.reduce((n, c) => n + c.cost, 0);
  const minCost = rating.minimum.status === 'computed' ? rating.minimum.minCost : totalCost;
  const failures: PmeError[] = [];
  const containsGeneratedWorld = worldIndex >= 0 && after.remainingWorldIds.includes(worldIndex);
  const only = after.answers.length === 1 ? after.answers[0] : undefined;
  const answerMatchesTruth = only !== undefined && truthKey(only) === truthKey(world.truth);
  if (!containsGeneratedWorld) failures.push({ code: 'WORLD_EXCLUDED', message: '線索排除了真實世界' });
  if (!only) failures.push({ code: 'NOT_UNIQUE', message: `剩餘 ${after.answers.length} 個答案，應恰為 1` });
  else if (!answerMatchesTruth) failures.push({ code: 'ANSWER_MISMATCH', message: '唯一答案與真相不同' });
  failures.push(...judgeDeckShape(deck, u.pack), ...judgeDifficulty(rating, difficulty));
  if (rating.human.solved) {
    const checked = checkProof(u, deck, rating.proof);
    if (!checked.ok) failures.push(checked.error);
  }
  return {
    versions: {
      engine: versions.engine, pack: u.pack.version, ruleset: u.pack.rulesetVersion, templateSet: versions.templateSet,
      difficulty: DIFFICULTY_VERSION, proofRules: versions.proofRules, assembly: versions.assembly,
    },
    initialWorldCount: before.possibleWorldCount,
    initialAnswerCount: before.answers.length,
    finalWorldCount: after.possibleWorldCount,
    finalAnswerCount: after.answers.length,
    containsGeneratedWorld,
    answerMatchesTruth,
    minimum: rating.minimum,
    accessibility: {
      allCluesPurchasable: true,
      offerCount: deck.length,
      totalCost,
      budget: totalCost,
      targetCost: Math.min(minCost + TARGET_COST_TOLERANCE, totalCost),
    },
    metrics: rating.metrics,
    proof: rating.proof,
    failures,
    passed: failures.length === 0,
  };
}

/** 洗牌不改變 signature；同答案不同線索組合算變體。 */
export function signaturesOf(u: Universe, parts: Pick<CaseParts, 'world' | 'deck'>): PrivateCase['signatures'] {
  const scope = [u.pack.id, u.pack.version, u.pack.rulesetVersion, contentVersions(u.pack.rulesetVersion).templateSet];
  const answer = truthKey(parts.world.truth);
  const keys = parts.deck.map((c) => predicateKey(c.predicate)).sort(compareIds);
  return {
    case: canonicalHash({ kind: 'case', scope, answer, keys }),
    answer: canonicalHash({ kind: 'answer', scope, answer }),
    deck: canonicalHash({ kind: 'deck', scope, keys }),
  };
}

/**
 * 案件 ID 由版本、世界包、種子、難度與嘗試次數雜湊而成，不含答案或牌組內容。
 * 種子若可猜（例如 1、2、3），任何人都能重跑引擎得到答案，所以正式種子必須用安全亂數。
 */
export const caseIdOf = (u: Universe, parts: Pick<CaseParts, 'seed' | 'attempt' | 'difficulty'>): string =>
  `case-${canonicalHash({ kind: 'case-id', engine: contentVersions(u.pack.rulesetVersion).engine, pack: [u.pack.id, u.pack.version], seed: parts.seed, attempt: parts.attempt, difficulty: parts.difficulty }).slice(0, 24)}`;

export function composeCase(u: Universe, parts: CaseParts): PrivateCase {
  const report = buildReport(u, parts);
  const versions = contentVersions(u.pack.rulesetVersion);
  return {
    visibility: 'PRIVATE',
    id: caseIdOf(u, parts),
    engineVersion: versions.engine,
    packId: u.pack.id,
    packVersion: u.pack.version,
    rulesetVersion: u.pack.rulesetVersion,
    templateSetVersion: versions.templateSet,
    seed: parts.seed,
    attempt: parts.attempt,
    truth: { ...parts.world.truth },
    world: clonePlain(parts.world),
    deck: clonePlain(parts.deck),
    offers: parts.deck.map((c, i) => ({ offerId: `offer-${String(i + 1).padStart(2, '0')}`, clueId: c.id })),
    budget: report.accessibility.budget,
    targetCost: report.accessibility.targetCost,
    difficulty: parts.difficulty,
    signatures: signaturesOf(u, parts),
    report,
  };
}
