import type { Clue, Fact, PmeError, ProofStep, Result, WorldState } from '../types.ts';
import { err, ok } from '../types.ts';
import { answerFieldsOf } from '../versions.ts';
import type { Universe } from '../world/enumerate.ts';
import { NONE_INDEX, worldTable } from '../world/enumerate.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { clueMask, solve } from './exact.ts';
import { universeMask } from '../constraints/evaluate.ts';
import { andInto, bitCount, isSubset, setBit } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';

export type ProofErrorCode =
  | 'DUPLICATE_STEP' | 'UNKNOWN_CLUE' | 'UNKNOWN_STEP' | 'WRONG_DEPTH' | 'UNSOUND_STEP' | 'UNSOUND_REASON' | 'UNSUPPORTED_PREMISE'
  | 'MISSING_FIELD' | 'ANSWER_MISMATCH' | 'EMPTY_STEP';
export type ProofError = PmeError<ProofErrorCode>;

function factHolds(f: Fact, w: WorldState, u: Universe): boolean {
  let actual: string | undefined;
  switch (f.field) {
    case 'culprit': actual = w.truth.culpritId; break;
    case 'motive': actual = w.truth.motiveId; break;
    case 'weapon': actual = w.truth.weaponId; break;
    case 'crimeRoom': actual = w.truth.crimeRoomId; break;
    case 'pair': actual = `${w.truth.culpritId}:${w.truth.motiveId}`; break;
    case 'position': actual = w.positions[f.subject as string]; break;
    case 'object': actual = w.objects?.[f.subject as string]; break;
    case 'accomplice': actual = w.truth.accompliceId; break;
    case 'emptyRoom': { const taken = Object.values(w.positions); actual = u.pack.rooms.find((r) => !taken.includes(r.id))?.id; break; }
  }
  if (actual === undefined) throw new Error(`無法判定的事實：${JSON.stringify(f)}`);
  return (actual === f.value) === (f.op === 'IS');
}
/**
 * 用世界的整數表算事實的遮罩。名稱不在世界包裡、或這一欄在某些世界沒有值（會丟出錯誤）時回傳 null，改走逐世界判定。
 * 測試會和逐世界判定的結果比對。
 */
function fastFactMask(f: Fact, u: Universe): Bitset | null {
  const t = worldTable(u), n = u.worlds.length, m = new Uint32Array(u.words);
  const want = f.op === 'IS';
  const id = (list: readonly string[], x: string | undefined): number => (x === undefined ? -1 : list.indexOf(x));
  const by = (col: Uint8Array | undefined, v: number): Bitset | null => {
    if (!col) return null;
    // 值不在世界包裡：IS 全部不成立、NOT 全部成立
    for (let i = 0; i < n; i++) if ((v >= 0 && col[i] === v) === want) m[i >>> 5] = (m[i >>> 5] as number) | (1 << (i & 31));
    return m;
  };
  switch (f.field) {
    case 'culprit': return by(t.culprit, id(t.people, f.value));
    case 'motive': return by(t.motive, id(t.motives, f.value));
    case 'weapon': return by(t.weapon, id(t.weapons, f.value));
    case 'crimeRoom': return by(t.crime, id(t.rooms, f.value));
    case 'position': { const a = id(t.people, f.subject); return a < 0 ? null : by(t.pos[a], id(t.rooms, f.value)); }
    case 'object': { const w = id(t.weapons, f.subject); return !t.obj || w < 0 ? null : by(t.obj[w], id(t.rooms, f.value)); }
    case 'accomplice': return by(t.accomplice, f.value === NO_ACCOMPLICE ? NONE_INDEX : id(t.people, f.value));
    case 'emptyRoom': {
      // 每間都有人的世界沒有空房間，逐世界判定會丟出錯誤，交給它處理
      for (let i = 0; i < n; i++) if (t.empty[i] === NONE_INDEX) return null;
      return by(t.empty, id(t.rooms, f.value));
    }
    case 'pair': {
      const [a, b, ...rest] = f.value.split(':');
      const pa = id(t.people, a), mb = id(t.motives, b);
      if (rest.length > 0 || pa < 0 || mb < 0) return null;
      for (let i = 0; i < n; i++) if ((t.culprit[i] === pa && t.motive[i] === mb) === want) m[i >>> 5] = (m[i >>> 5] as number) | (1 << (i & 31));
      return m;
    }
  }
  return null;
}
/** 逐世界判定（參考實作，也是例外情況的備用路徑）。 */
export function factMaskByFiltering(f: Fact, u: Universe): Bitset {
  const m = new Uint32Array(u.words);
  u.worlds.forEach((w, i) => { if (factHolds(f, w, u)) setBit(m, i); });
  return m;
}
const factCache = new WeakMap<Universe, Map<string, Bitset>>();
/** 同一個事實在同一個宇宙只算一次；回傳值視為唯讀 */
function cachedFactMask(f: Fact, u: Universe): Bitset {
  let byKey = factCache.get(u);
  if (!byKey) factCache.set(u, (byKey = new Map()));
  const k = `${f.op}|${f.field}|${f.subject ?? ''}|${f.value}`;
  let m = byKey.get(k);
  if (!m) byKey.set(k, (m = fastFactMask(f, u) ?? factMaskByFiltering(f, u)));
  return m;
}
export function factMask(f: Fact, u: Universe): Bitset {
  return cachedFactMask(f, u).slice();
}

/**
 * 用精確求解器逐步檢查證明，不需要知道真相：
 * 1. 每一步的結論，都必須由「公開規則＋這一步列出的線索＋前提步驟的結論」蘊含；
 * 2. 步驟內每個理由單獨成立，而且它引用的前提確實有來源；
 * 3. 深度符合定義；4. 四個答案欄位都有結論，且和精確求解器的唯一答案相同。
 */
export function checkProof(u: Universe, clues: readonly Clue[], steps: readonly ProofStep[]): Result<{ checkedSteps: number }, ProofError> {
  const bad = (code: ProofErrorCode, step: string, message: string) => err<ProofError>({ code, path: step, message });
  const clueById = new Map(clues.map((c) => [c.id, c]));
  const done = new Map<string, ProofStep>();
  const maskOf = (f: Fact): Bitset => cachedFactMask(f, u);
  for (const s of steps) {
    if (done.has(s.id)) return bad('DUPLICATE_STEP', s.id, '步驟 ID 重複');
    if (s.derivedFacts.length === 0) return bad('EMPTY_STEP', s.id, '步驟沒有結論');
    const left = universeMask(u);
    for (const id of s.inputClueIds) {
      const c = clueById.get(id);
      if (!c) return bad('UNKNOWN_CLUE', s.id, `引用了牌組以外的線索 ${id}`);
      andInto(left, clueMask(u, c));
    }
    let deepest = 0;
    for (const id of s.premiseStepIds) {
      const p = done.get(id);
      if (!p) return bad('UNKNOWN_STEP', s.id, `前提步驟 ${id} 不存在或排在後面`);
      deepest = Math.max(deepest, p.depth);
      for (const f of p.derivedFacts) andInto(left, maskOf(f));
    }
    if (s.depth !== deepest + 1) return bad('WRONG_DEPTH', s.id, `深度應為 ${deepest + 1}，紀錄為 ${s.depth}`);
    if (bitCount(left) === 0) return bad('UNSOUND_STEP', s.id, '前提互相矛盾');
    for (const f of s.derivedFacts) {
      if (!isSubset(left, maskOf(f))) return bad('UNSOUND_STEP', s.id, `結論無法由前提推出：${JSON.stringify(f)}`);
    }
    for (const r of s.reasons) {
      const own = universeMask(u);
      for (const id of r.clueIds) {
        if (!s.inputClueIds.includes(id)) return bad('UNKNOWN_CLUE', s.id, `理由引用了步驟沒有列出的線索 ${id}`);
        andInto(own, clueMask(u, clueById.get(id) as Clue));
      }
      for (const f of r.premises) {
        if (!isSubset(left, maskOf(f))) return bad('UNSUPPORTED_PREMISE', s.id, `前提沒有來源：${JSON.stringify(f)}`);
        andInto(own, maskOf(f));
      }
      for (const f of r.conclusions) if (!isSubset(own, maskOf(f))) return bad('UNSOUND_REASON', s.id, `理由 ${r.ruleId} 推不出 ${JSON.stringify(f)}`);
    }
    done.set(s.id, s);
  }
  const exact = solve(u, clues);
  const only = exact.answers.length === 1 ? exact.answers[0] : undefined;
  if (!only) return bad('ANSWER_MISMATCH', '$', `精確求解器有 ${exact.answers.length} 個答案，不能有完整證明`);
  const expected = { culprit: only.culpritId, motive: only.motiveId, weapon: only.weaponId, crimeRoom: only.crimeRoomId, accomplice: only.accompliceId };
  for (const field of answerFieldsOf(u.pack.rulesetVersion)) {
    const f = steps.flatMap((s) => s.derivedFacts).find((x) => x.op === 'IS' && x.field === field);
    if (!f) return bad('MISSING_FIELD', '$', `答案欄位 ${field} 沒有證明`);
    if (f.value !== expected[field]) return bad('ANSWER_MISMATCH', '$', `${field} 的證明結論與精確解不同`);
  }
  return ok({ checkedSteps: steps.length });
}
