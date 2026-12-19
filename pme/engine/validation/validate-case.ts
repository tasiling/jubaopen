import type { Clue, PmeError, PrivateCase, Result, WorldPack } from '../types.ts';
import { DIFFICULTIES, err, ok } from '../types.ts';
import { contentVersions } from '../versions.ts';
import { buildUniverse, truthKey, worldIndexOf } from '../world/enumerate.ts';
import { validatePack } from '../world/validate-pack.ts';
import { canonicalize, validatePredicate } from '../constraints/ast.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { clueMask, solve, solveByFiltering, solveFromPack } from '../solver/exact.ts';
import { findTemplate } from '../clues/templates.ts';
import { bitCount, bitsetKey } from '../util/bitset.ts';
import { canonicalJson as strictJson } from '../util/canonical-json.ts';
import { composeCase } from '../generator/compose.ts';
import { deckLimitsFor } from '../difficulty/rate.ts';

export interface CaseVerdict { caseId: string; checks: string[] }

/** 檔案讀回的案件可能缺欄位；缺少時視為不相等，而不是丟出例外 */
const canonicalJson = (v: unknown): string => (v === undefined ? '<缺少>' : strictJson(v));
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * 完整驗證一個私有案件（可以是從檔案讀回、不可信任的 JSON）。
 * 不相信案件自帶的報告：全部重新計算，任何一個欄位和重算結果不同都不通過。
 */
export function validateCase(input: unknown, pack: WorldPack): Result<CaseVerdict, PmeError[]> {
  const problems: PmeError[] = [];
  const checks: string[] = [];
  const add = (code: string, message: string, path?: string): void => { problems.push(path === undefined ? { code, message } : { code, message, path }); };

  const packCheck = validatePack(pack);
  if (!packCheck.ok) return err([packCheck.error]);
  if (!isRecord(input)) return err([{ code: 'SCHEMA', message: '案件必須是物件' }]);
  const c = input as unknown as PrivateCase;

  // ───── 結構 ─────
  for (const k of ['id', 'engineVersion', 'packId', 'packVersion', 'rulesetVersion', 'templateSetVersion', 'seed'] as const) {
    if (typeof c[k] !== 'string') add('SCHEMA', '必須是字串', k);
  }
  if (!Number.isInteger(c.attempt) || c.attempt < 1) add('SCHEMA', '必須是正整數', 'attempt');
  if (!DIFFICULTIES.includes(c.difficulty)) add('SCHEMA', '不支援的難度', 'difficulty');
  if (c.visibility !== 'PRIVATE') add('SCHEMA', '缺少私有標記', 'visibility');
  if (!isRecord(c.truth) || !isRecord(c.world) || !isRecord(c.world?.truth) || !isRecord(c.world?.positions)) add('SCHEMA', '真相或世界格式錯誤', 'world');
  const most = deckLimitsFor(pack).maxCards;
  if (!Array.isArray(c.deck) || c.deck.length === 0 || c.deck.length > most) add('SCHEMA', `牌組必須是 1–${most} 張`, 'deck');
  if (!Array.isArray(c.offers)) add('SCHEMA', '缺少 offer 對照', 'offers');
  if (problems.length > 0) return err(problems);

  // ───── 版本 ─────
  const versions = contentVersions(pack.rulesetVersion);
  if (c.engineVersion !== versions.engine) add('VERSION_MISMATCH', `案件由引擎 ${c.engineVersion} 產生，規則 ${pack.rulesetVersion} 應為 ${versions.engine}`, 'engineVersion');
  if (c.templateSetVersion !== versions.templateSet) add('VERSION_MISMATCH', '模板版本不同', 'templateSetVersion');
  if (c.packId !== pack.id || c.packVersion !== pack.version || c.rulesetVersion !== pack.rulesetVersion) add('VERSION_MISMATCH', '世界包或規則版本不同', 'packVersion');
  if (problems.length > 0) return err(problems);
  checks.push('結構與版本');

  // ───── 真相與世界 ─────
  const u = buildUniverse(pack);
  if (canonicalJson(c.truth) !== canonicalJson(c.world.truth)) add('TRUTH_MISMATCH', '真相與世界內的真相不同', 'truth');
  const world = u.worlds[worldIndexOf(u, c.world)];
  if (!world || canonicalJson(world) !== canonicalJson(c.world)) { add('ILLEGAL_WORLD', '世界不符合公開規則', 'world'); return err(problems); }
  checks.push('真實世界符合公開規則');

  // ───── 逐張線索 ─────
  const clueIds = new Set<string>();
  const maskKeys = new Set<string>();
  c.deck.forEach((clue: Clue, i) => {
    const path = `deck[${i}]`;
    if (!isRecord(clue) || typeof clue.id !== 'string' || !isRecord(clue.params)) return add('SCHEMA', '線索格式錯誤', path);
    if (clueIds.has(clue.id)) add('DUPLICATE_CLUE_ID', clue.id, path);
    clueIds.add(clue.id);
    const t = findTemplate(clue.templateId);
    if (!t || !pack.enabledTemplates.includes(clue.templateId)) return add('TEMPLATE_NOT_ENABLED', String(clue.templateId), path);
    if (clue.templateVersion !== t.version) add('VERSION_MISMATCH', '線索模板版本不同', `${path}.templateVersion`);
    const key = canonicalJson(clue.params);
    if (!t.enumerateParams(pack).some((p) => canonicalJson(p) === key)) return add('ILLEGAL_PARAMS', key, `${path}.params`);
    const legal = validatePredicate(clue.predicate, pack);
    if (!legal.ok) return add(legal.error.code, legal.error.message, `${path}.predicate`);
    // 文字由 params 產生；條件也必須由同一組 params 產生，兩者才不會不一致
    if (canonicalJson(clue.predicate) !== canonicalJson(canonicalize(t.buildPredicate(clue.params)))) return add('PREDICATE_TEXT_MISMATCH', '條件與模板參數不一致', `${path}.predicate`);
    if (canonicalJson(clue.topics) !== canonicalJson([t.topic(clue.params)]) || clue.cost !== t.cost(clue.params)) add('METADATA_MISMATCH', '主題或費用與模板不同', path);
    if (!evaluate(clue.predicate, world, u)) add('FALSE_CLUE', '線索在真實世界不成立', path);
    const mask = clueMask(u, clue);
    const n = bitCount(mask);
    if (n === u.worlds.length) add('TAUTOLOGY', '在公開規則下永真', path);
    const mk = bitsetKey(mask);
    if (maskKeys.has(mk)) add('DUPLICATE_CLUE', '與另一張線索語意相同', path);
    maskKeys.add(mk);
  });
  if (problems.length > 0) return err(problems);
  checks.push('每張線索為真、合法、不重複，文字與條件同源');

  // ───── 唯一解：三個求解器必須一致 ─────
  const fast = solve(u, c.deck);
  if (canonicalJson(fast) !== canonicalJson(solveByFiltering(u, c.deck))) add('SOLVER_DISAGREEMENT', '遮罩求解器與逐世界判定不同');
  const independent = solveFromPack(pack, c.deck);
  if (independent.worlds !== fast.possibleWorldCount || canonicalJson(independent.answerKeys) !== canonicalJson(fast.answers.map(truthKey))) {
    add('SOLVER_DISAGREEMENT', '與獨立枚舉結果不同');
  }
  if (independent.answerKeys.length !== 1) add('NOT_UNIQUE', `答案數 ${independent.answerKeys.length}`);
  else if (independent.answerKeys[0] !== truthKey(c.truth)) add('ANSWER_MISMATCH', '唯一答案與真相不同');
  checks.push('唯一解（三個求解器一致）');

  // ───── 可取得性 ─────
  const offerIds = new Set(c.offers.map((o) => o?.offerId));
  const mapped = c.offers.map((o) => o?.clueId);
  if (offerIds.size !== c.offers.length) add('DUPLICATE_OFFER', 'offerId 重複', 'offers');
  if (new Set(mapped).size !== mapped.length) add('DUPLICATE_OFFER', '同一張線索對應多個 offer', 'offers');
  if (mapped.length !== c.deck.length || !c.deck.every((x) => mapped.includes(x.id))) add('ORPHAN_CLUE', '有線索無法透過公開 offer 取得', 'offers');
  const total = c.deck.reduce((n, x) => n + x.cost, 0);
  if (c.budget < total) add('BUDGET_TOO_SMALL', `預算 ${c.budget} 不足以買齊（${total}）`, 'budget');
  checks.push('所有線索都買得到，預算足夠買齊');

  // ───── 重算整份案件（含難度、最小證明、證明步驟、signature），必須逐欄相同 ─────
  const rebuilt = composeCase(u, { seed: c.seed, attempt: c.attempt, difficulty: c.difficulty, world: c.world, deck: c.deck });
  problems.push(...rebuilt.report.failures);
  const a = rebuilt as unknown as Record<string, unknown>;
  const b = input;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[k] === undefined || b[k] === undefined || canonicalJson(a[k]) !== canonicalJson(b[k])) add('FIELD_MISMATCH', '與重新計算的結果不同', k);
  }
  checks.push('難度門檻、最小證明、推理步驟、簽章重算一致');
  return problems.length > 0 ? err(problems) : ok({ caseId: c.id, checks });
}
