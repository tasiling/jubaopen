import type { GenerationConfig, PmeError, PrivateCase, Result, Truth, WorldPack } from '../types.ts';
import { DIFFICULTIES, err, NO_ACCOMPLICE, ok } from '../types.ts';
import { contentVersions, featuresOf } from '../versions.ts';
import { createRng } from '../random/seeded-rng.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { BUILT_IN_PACKS, findPack } from '../world/packs/index.ts';
import { validatePack } from '../world/validate-pack.ts';
import { validateCase } from '../validation/validate-case.ts';
import { deepFreeze } from '../util/order.ts';
import { assembleDeck } from './deck.ts';
import { composeCase } from './compose.ts';
import { pickTruth, pickWorld } from './truth.ts';

export const DEFAULT_MAX_ATTEMPTS = 500;
/** 同一個答案最多嘗試幾次，之後改抽另一個答案 */
export const ATTEMPTS_PER_TRUTH = 20;

export type GenerationErrorCode = 'BAD_CONFIG' | 'UNKNOWN_PACK' | 'BAD_PACK' | 'GENERATION_EXHAUSTED';
export interface GenerationError extends PmeError<GenerationErrorCode> {
  attempts: number;
  /** 各種失敗原因的次數，總和等於 attempts */
  reasons: Record<string, number>;
}

const configError = (code: GenerationErrorCode, message: string, path?: string): Result<never, GenerationError> =>
  err({ code, message, attempts: 0, reasons: {}, ...(path === undefined ? {} : { path }) });

/**
 * 產生一個通過全部驗證的案件；失敗時回傳原因統計，不降低難度，也不回傳未驗證的案件。
 * 同引擎版本、世界包版本、種子與難度，結果必定相同。
 */
export function generateCase(config: GenerationConfig, packs: readonly WorldPack[] = BUILT_IN_PACKS): Result<PrivateCase, GenerationError> {
  if (typeof config.seed !== 'string' || config.seed.length === 0 || config.seed.length > 256) return configError('BAD_CONFIG', '種子必須是 1–256 字的字串', 'seed');
  if (!DIFFICULTIES.includes(config.difficulty)) return configError('BAD_CONFIG', `不支援的難度：${String(config.difficulty)}`, 'difficulty');
  if (!Number.isInteger(config.maxAttempts) || config.maxAttempts < 1 || config.maxAttempts > 1_000_000) return configError('BAD_CONFIG', 'maxAttempts 必須是正整數', 'maxAttempts');
  const pack = findPack(config.packId, config.packVersion, packs);
  if (!pack) return configError('UNKNOWN_PACK', `找不到世界包 ${config.packId}@${config.packVersion}`);
  const checked = validatePack(pack);
  if (!checked.ok) return configError('BAD_PACK', `${checked.error.code}：${checked.error.message}`, checked.error.path);

  const u = buildUniverse(pack);
  const reasons: Record<string, number> = {};
  const count = (r: string): void => { reasons[r] = (reasons[r] ?? 0) + 1; };
  const scope = [contentVersions(pack.rulesetVersion).engine, pack.id, pack.version, config.difficulty, config.seed];
  // 有沒有共犯由種子先決定，重試時不變；否則比較容易湊成的那一種會變多，玩家就猜得到
  const helped = featuresOf(pack.rulesetVersion).accomplice ? createRng('accomplice', ...scope).int(2) === 1 : null;
  const keep = helped === null ? undefined : (t: Truth): boolean => (t.accompliceId !== NO_ACCOMPLICE) === helped;
  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    const round = Math.floor((attempt - 1) / ATTEMPTS_PER_TRUTH);
    const { answerIndex } = pickTruth(u, createRng('truth', ...scope, round), keep);
    const rng = createRng('attempt', ...scope, attempt);
    const { world, worldIndex } = pickWorld(u, answerIndex, rng);
    const assembled = assembleDeck(u, world, worldIndex, config.difficulty, rng);
    if (!assembled.ok) { count(assembled.reason); continue; }
    const candidate = composeCase(u, { seed: config.seed, attempt, difficulty: config.difficulty, world, deck: assembled.deck });
    if (!candidate.report.passed) {
      const first = candidate.report.failures[0] as PmeError;
      count(first.path ? `${first.code}:${first.path}` : first.code);
      continue;
    }
    const verdict = validateCase(candidate, pack);
    if (!verdict.ok) { count(`VALIDATION:${verdict.error[0]?.code ?? 'UNKNOWN'}`); continue; }
    return ok(deepFreeze(candidate));
  }
  return err({
    code: 'GENERATION_EXHAUSTED',
    message: `嘗試 ${config.maxAttempts} 次仍無法產生符合 ${config.difficulty} 門檻的案件`,
    attempts: config.maxAttempts,
    reasons,
  });
}
