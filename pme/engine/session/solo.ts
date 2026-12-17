import type { Id, Locale, PmeError, PrivateCase, PublicCase, Result, Truth, WorldPack } from '../types.ts';
import { err, ok } from '../types.ts';
import { legalTruth, truthKey } from '../world/enumerate.ts';
import { renderClue, topicLabel } from '../clues/render.ts';
import { toPublicCase } from '../serialization/public-case.ts';
import { explainProof } from '../solver/explain.ts';
import type { ExplainedStep } from '../solver/explain.ts';
import { subjectKey, subjectsOf } from '../generator/table.ts';
import { clonePlain, must } from '../util/order.ts';

export interface SoloState {
  caseId: Id;
  status: 'investigating' | 'solved';
  acquiredOfferIds: Id[];
  remainingBudget: number;
  accusationCount: number;
  revision: number;
}
/** 只存在伺服器端：內含完整私有案件。回給玩家的只有 SoloReply。 */
export interface SoloSession {
  readonly visibility: 'SERVER_ONLY';
  readonly case: PrivateCase;
  readonly pack: WorldPack;
  readonly locale: Locale;
  readonly state: SoloState;
}
export interface AcquiredClue { offerId: Id; topic: Id; topicLabel: string; cost: number; text: string; /** 這條線索提到的人物、房間、物件、共犯（和文字相同，方便查閱） */ subjects: string[] }
export interface SoloView { case: PublicCase; state: SoloState; clues: AcquiredClue[] }
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';
export interface Settlement {
  truth: Truth;
  grade: Grade;
  spent: number;
  targetCost: number;
  wrongAccusations: number;
  clues: AcquiredClue[];
  explanation: ExplainedStep[];
  replaySeed?: string;
}
export type SoloEvent =
  | { type: 'started' }
  | { type: 'clue-acquired'; clue: AcquiredClue }
  | { type: 'accusation-wrong'; wrongAccusations: number }
  | { type: 'solved'; settlement: Settlement };
export type SoloErrorCode =
  | 'CASE_NOT_PLAYABLE' | 'BAD_STATE' | 'UNKNOWN_OFFER' | 'ALREADY_ACQUIRED' | 'INSUFFICIENT_BUDGET' | 'SESSION_ENDED' | 'STALE_REVISION' | 'INVALID_ACCUSATION';
export type SoloError = PmeError<SoloErrorCode>;
/** event 與 view 可以送給玩家；session 只能留在伺服器。 */
export interface SoloReply { session: SoloSession; event: SoloEvent; view: SoloView }
export interface SoloOptions { locale?: Locale; expectedRevision?: number }

const fail = (code: SoloErrorCode, message: string): Result<never, SoloError> => err({ code, message });

function acquired(s: Pick<SoloSession, 'case' | 'pack' | 'locale'>, offerId: Id): AcquiredClue {
  const offer = must(s.case.offers.find((o) => o.offerId === offerId), 'offer');
  const clue = must(s.case.deck.find((c) => c.id === offer.clueId), '線索');
  const topic = must(clue.topics[0], '主題');
  return { offerId, topic, topicLabel: topicLabel(topic, s.locale), cost: clue.cost, text: renderClue(clue, s.pack, s.locale), subjects: subjectsOf(clue, s.pack).map(subjectKey) };
}
export function viewOf(s: SoloSession): SoloView {
  return {
    case: toPublicCase(s.case, s.pack, s.locale),
    state: clonePlain(s.state),
    clues: s.state.acquiredOfferIds.map((o) => acquired(s, o)),
  };
}
const reply = (session: SoloSession, event: SoloEvent): Result<SoloReply, SoloError> => ok({ session, event, view: viewOf(session) });
const withState = (s: SoloSession, change: Partial<SoloState>): SoloSession => ({ ...s, state: { ...s.state, ...change, revision: s.state.revision + 1 } });

export function startSolo(c: PrivateCase, pack: WorldPack, options: Pick<SoloOptions, 'locale'> = {}): Result<SoloReply, SoloError> {
  if (!c.report.passed) return fail('CASE_NOT_PLAYABLE', '案件沒有通過驗證');
  if (c.packId !== pack.id || c.packVersion !== pack.version) return fail('CASE_NOT_PLAYABLE', '世界包版本不符');
  return reply({
    visibility: 'SERVER_ONLY', case: c, pack, locale: options.locale ?? 'zh-Hant',
    state: { caseId: c.id, status: 'investigating', acquiredOfferIds: [], remainingBudget: c.budget, accusationCount: 0, revision: 0 },
  }, { type: 'started' });
}

/** 由資料庫讀回的進度接續；進度內容必須和案件吻合，避免被竄改的餘額或持有清單。 */
export function resumeSolo(c: PrivateCase, pack: WorldPack, state: SoloState, options: Pick<SoloOptions, 'locale'> = {}): Result<SoloSession, SoloError> {
  const started = startSolo(c, pack, options);
  if (!started.ok) return started;
  const offers = new Set(state.acquiredOfferIds);
  const spent = [...offers].reduce((n, id) => {
    const clueId = c.offers.find((o) => o.offerId === id)?.clueId;
    return n + (c.deck.find((x) => x.id === clueId)?.cost ?? Number.NaN);
  }, 0);
  const legal = state.caseId === c.id && ['investigating', 'solved'].includes(state.status) && offers.size === state.acquiredOfferIds.length
    && state.remainingBudget === c.budget - spent && Number.isInteger(state.accusationCount) && state.accusationCount >= 0
    && Number.isInteger(state.revision) && state.revision >= 0;
  return legal ? ok({ ...started.value.session, state: clonePlain(state) }) : fail('BAD_STATE', '進度內容與案件不符');
}

function guard(s: SoloSession, options: SoloOptions): SoloError | null {
  if (s.state.status !== 'investigating') return { code: 'SESSION_ENDED', message: '案件已經結束' };
  if (options.expectedRevision !== undefined && options.expectedRevision !== s.state.revision) {
    return { code: 'STALE_REVISION', message: `進度已更新到第 ${s.state.revision} 版，請重新讀取` };
  }
  return null;
}

/** 重複請求回傳 ALREADY_ACQUIRED，進度與餘額都不變，所以不會重複扣款。 */
export function buyClue(s: SoloSession, offerId: Id, options: SoloOptions = {}): Result<SoloReply, SoloError> {
  const ended = guard(s, options);
  if (ended) return err(ended);
  const offer = s.case.offers.find((o) => o.offerId === offerId);
  if (!offer) return fail('UNKNOWN_OFFER', '沒有這個線索');
  if (s.state.acquiredOfferIds.includes(offerId)) return fail('ALREADY_ACQUIRED', '已經取得這條線索');
  const clue = acquired(s, offerId);
  if (clue.cost > s.state.remainingBudget) return fail('INSUFFICIENT_BUDGET', '預算不足');
  return reply(withState(s, {
    acquiredOfferIds: [...s.state.acquiredOfferIds, offerId],
    remainingBudget: s.state.remainingBudget - clue.cost,
  }), { type: 'clue-acquired', clue });
}

const GRADES: readonly Grade[] = ['S', 'A', 'B', 'C', 'D'];
/** 評級（rating-1）：每次錯誤指控降一級；花費超過目標降一級，把預算花光再降一級。 */
export function gradeOf(spent: number, targetCost: number, budget: number, wrong: number): Grade {
  const over = spent > targetCost ? (spent >= budget ? 2 : 1) : 0;
  return GRADES[Math.min(GRADES.length - 1, wrong + over)] as Grade;
}

export function submitAccusation(s: SoloSession, accusation: Truth, options: SoloOptions & { revealSeed?: boolean } = {}): Result<SoloReply, SoloError> {
  const ended = guard(s, options);
  if (ended) return err(ended);
  // 只依公開規則判斷格式；不合法的組合不計次數
  const legal = legalTruth(s.pack, accusation as Truth | null | undefined);
  if (!legal) return fail('INVALID_ACCUSATION', '指控必須完整填寫每一欄，而且動機和共犯要符合公開規則');
  const accusationCount = s.state.accusationCount + 1;
  if (truthKey(legal) !== truthKey(s.case.truth)) {
    // 只回報「不正確」與次數，不透露哪一欄對、哪一欄錯
    return reply(withState(s, { accusationCount }), { type: 'accusation-wrong', wrongAccusations: accusationCount });
  }
  const spent = s.case.budget - s.state.remainingBudget;
  const wrong = accusationCount - 1;
  return reply(withState(s, { accusationCount, status: 'solved' }), {
    type: 'solved',
    settlement: {
      truth: { ...s.case.truth },
      grade: gradeOf(spent, s.case.targetCost, s.case.budget, wrong),
      spent,
      targetCost: s.case.targetCost,
      wrongAccusations: wrong,
      clues: s.case.offers.map((o) => acquired(s, o.offerId)),
      explanation: explainProof(s.case.report.proof, s.case.deck, s.pack, s.locale),
      ...(options.revealSeed === true ? { replaySeed: s.case.seed } : {}),
    },
  });
}
