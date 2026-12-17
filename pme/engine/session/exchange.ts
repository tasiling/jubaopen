import type { Clue, Id, Locale, PmeError, PrivateCase, Result, Truth, WorldPack } from '../types.ts';
import { err, ok } from '../types.ts';
import { legalTruth, truthKey } from '../world/enumerate.ts';
import { renderClue, topicLabel } from '../clues/render.ts';
import { allSubjects, subjectKey, subjectsOf } from '../generator/table.ts';
import type { Subject, TableDeal } from '../generator/table.ts';
import { clonePlain, hasKey, must } from '../util/order.ts';

/**
 * 交換線索（規則 exchange-2）：大家查同一個案件，線索分散在每個人手上。
 *
 * 簡單：輪到的人詢問一個對象（人物、房間、物件或共犯）；其他人同時決定要不要拿出一張相關的線索，
 * 畫面上只看得到點數。詢問的人選一份，用總點數相同或更高的線索交換。沒有成交就從檔案櫃抽一張。
 * 進階：一次詢問兩個對象；其他人可以拿出任意張提到其中一個對象的線索，畫面上只看得到總點數；
 * 詢問的人可以同時和好幾個人交換，每一份各用不同的線索支付。完全沒有人提供時，抽的張數比較多。
 *
 * 看過的線索會留在筆記，但線索本身換了主人。任何時候都能指控，第一個答對的人獲勝；
 * 答錯要公開自己的一張線索，並失去下一次詢問。
 * 檔案櫃空了之後，如果連續一輪都沒有人得到新線索，就公開一張最少人看過的線索，牌局不會卡住。
 */
export const EXCHANGE_VERSION = 'exchange-2';

export type ExchangeMode = 'simple' | 'advanced';
export interface ExchangeRules {
  /** 一次詢問幾個對象 */
  asks: number;
  /** 一個人最多拿出幾張 */
  maxOffer: number;
  /** 一次最多和幾個人交換 */
  maxDeals: number;
  /** 完全沒有人提供時抽幾張 */
  drawWhenNone: number;
  /** 有人提供但全部不換，或不詢問直接抽，抽幾張 */
  drawOtherwise: number;
}
export const EXCHANGE_RULES: Readonly<Record<ExchangeMode, ExchangeRules>> = {
  simple: { asks: 1, maxOffer: 1, maxDeals: 1, drawWhenNone: 1, drawOtherwise: 1 },
  advanced: { asks: 2, maxOffer: 99, maxDeals: 99, drawWhenNone: 3, drawOtherwise: 1 },
};
/** 一筆交換：和誰換、付哪些線索 */
export interface Deal { from: Id; pay: Id[] }

export interface ExchangeState {
  version: string;
  mode: ExchangeMode;
  caseId: Id;
  order: Id[];
  /** 目前持有、可以拿來交換的線索 */
  hands: Record<Id, Id[]>;
  /** 看過內容的線索，依取得順序 */
  known: Record<Id, Id[]>;
  archive: Id[];
  /** 因為指控錯誤而公開給所有人的線索 */
  open: Id[];
  turn: Id;
  turnNo: number;
  step: 'ask' | 'offer' | 'choose' | 'over';
  /** 這一輪詢問的對象；還沒詢問時是空的 */
  subjects: Subject[];
  /** 這一輪各人的回應；空的代表不提供 */
  offers: Record<Id, Id[]>;
  wrong: Record<Id, number>;
  skip: Record<Id, number>;
  /** 已離開牌局的人：不再輪到，也不必等他回應 */
  gone: Id[];
  winner: Id | null;
  /** 檔案櫃空了之後，連續幾次輪到的人都沒有得到線索 */
  idle: number;
}
/** 只存在伺服器（或房主）端：含答案與所有人的線索。 */
export interface ExchangeGame { readonly visibility: 'SERVER_ONLY'; readonly case: PrivateCase; readonly clues: Clue[]; readonly state: ExchangeState }

export type ExchangeEvent =
  | { type: 'asked'; by: Id; subjects: Subject[] }
  | { type: 'answered'; by: Id }
  | { type: 'no-offers'; by: Id }
  | { type: 'traded'; by: Id; with: Id; gave: number; got: number }
  | { type: 'declined'; by: Id }
  | { type: 'drew'; by: Id; n: number }
  | { type: 'passed'; by: Id }
  | { type: 'skipped'; by: Id }
  | { type: 'opened'; by: Id; clue: Id }
  | { type: 'wrong'; by: Id; times: number; opened: Id | null }
  | { type: 'won'; by: Id }
  | { type: 'ended' };
export type ExchangeErrorCode =
  | 'NOT_PLAYING' | 'NOT_YOUR_TURN' | 'WRONG_STEP' | 'BAD_SUBJECT' | 'ALREADY_ANSWERED' | 'NOT_YOUR_CLUE' | 'NOT_RELATED' | 'ALREADY_SEEN'
  | 'NO_SUCH_OFFER' | 'TOO_MANY' | 'NOT_ENOUGH' | 'INVALID_ACCUSATION' | 'BAD_PLAYERS' | 'GAME_OVER';
export type ExchangeResult = Result<{ game: ExchangeGame; events: ExchangeEvent[] }, PmeError<ExchangeErrorCode>>;

const fail = (code: ExchangeErrorCode, message: string): Result<never, PmeError<ExchangeErrorCode>> => err({ code, message });
const clueOf = (g: ExchangeGame, id: Id): Clue => must(g.clues.find((c) => c.id === id), `線索 ${id}`);
export const pointsOf = (g: ExchangeGame, ids: readonly Id[]): number => ids.reduce((n, id) => n + clueOf(g, id).cost, 0);
const sees = (s: ExchangeState, pid: Id, clue: Id): boolean => (s.known[pid] as Id[]).includes(clue) || s.open.includes(clue);

const offered = (s: ExchangeState, pid: Id): Id[] => (hasKey(s.offers, pid) ? (s.offers[pid] as Id[]) : []);
const someoneOffers = (s: ExchangeState): boolean => Object.values(s.offers).some((x) => x.length > 0);

export function startExchange(c: PrivateCase, deal: TableDeal, players: readonly Id[], mode: ExchangeMode = 'simple'): ExchangeResult {
  if (players.length !== deal.players || new Set(players).size !== players.length) return fail('BAD_PLAYERS', '人數和發牌不符');
  const each = <T>(f: (i: number) => T): Record<Id, T> => Object.fromEntries(players.map((p, i) => [p, f(i)]));
  const state: ExchangeState = {
    version: EXCHANGE_VERSION, mode, caseId: c.id, order: [...players],
    hands: each((i) => [...(deal.hands[i] as Id[])]), known: each((i) => [...(deal.hands[i] as Id[])]),
    archive: [...deal.archive], open: [], turn: players[0] as Id, turnNo: 1, step: 'ask', subjects: [], offers: {},
    wrong: each(() => 0), skip: each(() => 0), gone: [], winner: null, idle: 0,
  };
  return ok({ game: { visibility: 'SERVER_ONLY', case: c, clues: deal.clues, state }, events: [] });
}

/** 這位玩家手上，可以回應這次詢問的線索：至少要提到其中一個詢問的對象，而且詢問的人還沒看過。 */
export function eligibleOffers(g: ExchangeGame, pid: Id, pack: WorldPack): Id[] {
  const s = g.state;
  if (s.step !== 'offer' || pid === s.turn || !hasKey(s.hands, pid)) return [];
  const want = new Set(s.subjects.map(subjectKey));
  return (s.hands[pid] as Id[]).filter((id) => !sees(s, s.turn, id) && subjectsOf(clueOf(g, id), pack).some((x) => want.has(subjectKey(x))));
}
/** 可以拿來付給對方的線索：自己持有，而且對方還沒看過。 */
export const eligiblePayment = (g: ExchangeGame, to: Id): Id[] => (g.state.hands[g.state.turn] as Id[]).filter((id) => !sees(g.state, to, id));

const draft = (g: ExchangeGame): ExchangeState => clonePlain(g.state);
const commit = (g: ExchangeGame, state: ExchangeState, events: ExchangeEvent[]): ExchangeResult => ok({ game: { ...g, state }, events });
const learn = (s: ExchangeState, pid: Id, clue: Id): void => { const k = s.known[pid] as Id[]; if (!k.includes(clue)) k.push(clue); };

function nextTurn(s: ExchangeState, events: ExchangeEvent[]): void {
  s.subjects = [];
  s.offers = {};
  const alive = s.order.filter((p) => !s.gone.includes(p));
  if (alive.length === 0) { s.step = 'over'; events.push({ type: 'ended' }); return; }
  let i = s.order.indexOf(s.turn);
  // 被罰停的人輪到時只扣掉次數；最多繞幾圈就一定會有人可以行動
  for (let guard = 0; guard < s.order.length * 60; guard++) {
    i = (i + 1) % s.order.length;
    const p = s.order[i] as Id;
    if (s.gone.includes(p)) continue;
    if ((s.skip[p] as number) > 0) { s.skip[p] = (s.skip[p] as number) - 1; events.push({ type: 'skipped', by: p }); continue; }
    s.turn = p;
    break;
  }
  s.turnNo++;
  s.step = 'ask';
}
/** 還沒公開的線索裡，最少人看過的那一張；同樣少就依座位和持有順序。 */
function leastSeen(s: ExchangeState): Id | null {
  let best: Id | null = null;
  let least = Infinity;
  for (const p of s.order) for (const id of s.hands[p] as Id[]) {
    if (s.open.includes(id)) continue;
    const n = s.order.filter((q) => (s.known[q] as Id[]).includes(id)).length;
    if (n < least) { best = id; least = n; }
  }
  return best;
}
/** 沒有成交：從檔案櫃抽線索，然後換下一位。 */
function drawAndPass(s: ExchangeState, events: ExchangeEvent[], n: number): void {
  const cards = s.archive.splice(0, n);
  if (cards.length === 0) {
    events.push({ type: 'passed', by: s.turn });
    s.idle++;
    if (s.idle >= s.order.length - s.gone.length) {
      s.idle = 0;
      const clue = leastSeen(s);
      if (clue !== null) { s.open.push(clue); events.push({ type: 'opened', by: s.turn, clue }); }
    }
  } else {
    s.idle = 0;
    (s.hands[s.turn] as Id[]).push(...cards);
    for (const id of cards) learn(s, s.turn, id);
    events.push({ type: 'drew', by: s.turn, n: cards.length });
  }
  nextTurn(s, events);
}
function settleOffers(s: ExchangeState, events: ExchangeEvent[]): void {
  const waiting = s.order.filter((p) => p !== s.turn && !s.gone.includes(p) && !hasKey(s.offers, p));
  if (waiting.length > 0) return;
  if (someoneOffers(s)) { s.step = 'choose'; return; }
  nobodyOffers(s, events);
}
function nobodyOffers(s: ExchangeState, events: ExchangeEvent[]): void {
  events.push({ type: 'no-offers', by: s.turn });
  drawAndPass(s, events, EXCHANGE_RULES[s.mode].drawWhenNone);
}

export function askAbout(g: ExchangeGame, pack: WorldPack, pid: Id, subjects: readonly Subject[]): ExchangeResult {
  if (g.state.step === 'over') return fail('GAME_OVER', '這一局已經結束');
  if (pid !== g.state.turn) return fail('NOT_YOUR_TURN', '還沒輪到你');
  if (g.state.step !== 'ask') return fail('WRONG_STEP', '這一輪已經詢問過了');
  const n = EXCHANGE_RULES[g.state.mode].asks;
  const all = allSubjects(pack);
  const legal = (Array.isArray(subjects) ? subjects : []).map((x: Subject) => all.find((y) => y.kind === x?.kind && y.id === x?.id)).filter((x) => x !== undefined);
  if (legal.length !== n || legal.length !== subjects.length || new Set(legal.map(subjectKey)).size !== n) return fail('BAD_SUBJECT', n === 1 ? '請選一個詢問對象' : `請選 ${n} 個不同的詢問對象`);
  const s = draft(g);
  s.subjects = legal;
  s.step = 'offer';
  s.offers = {};
  const events: ExchangeEvent[] = [{ type: 'asked', by: pid, subjects: legal }];
  settleOffers(s, events);
  return commit(g, s, events);
}

/** 不詢問，直接從檔案櫃抽一張。 */
export function drawInstead(g: ExchangeGame, pid: Id): ExchangeResult {
  if (g.state.step === 'over') return fail('GAME_OVER', '這一局已經結束');
  if (pid !== g.state.turn) return fail('NOT_YOUR_TURN', '還沒輪到你');
  if (g.state.step !== 'ask') return fail('WRONG_STEP', '這一輪已經詢問過了');
  const s = draft(g);
  const events: ExchangeEvent[] = [];
  drawAndPass(s, events, EXCHANGE_RULES[s.mode].drawOtherwise);
  return commit(g, s, events);
}

/** 回應詢問；空的代表不提供。 */
export function answerAsk(g: ExchangeGame, pack: WorldPack, pid: Id, clues: readonly Id[]): ExchangeResult {
  const s0 = g.state;
  if (s0.step === 'over') return fail('GAME_OVER', '這一局已經結束');
  if (s0.step !== 'offer' || pid === s0.turn) return fail('WRONG_STEP', '現在不用回應');
  if (!s0.order.includes(pid) || s0.gone.includes(pid)) return fail('NOT_PLAYING', '你沒有參加這一局');
  if (hasKey(s0.offers, pid)) return fail('ALREADY_ANSWERED', '你已經回應了');
  const { maxOffer } = EXCHANGE_RULES[s0.mode];
  if (clues.length > maxOffer) return fail('TOO_MANY', `一次最多提供 ${maxOffer} 張`);
  if (new Set(clues).size !== clues.length) return fail('NOT_YOUR_CLUE', '同一張線索不能重複提供');
  const eligible = eligibleOffers(g, pid, pack);
  for (const clue of clues) {
    if (!(s0.hands[pid] as Id[]).includes(clue)) return fail('NOT_YOUR_CLUE', '這張線索不在你手上');
    if (sees(s0, s0.turn, clue)) return fail('ALREADY_SEEN', '對方已經看過這張線索');
    if (!eligible.includes(clue)) return fail('NOT_RELATED', '這張線索沒有提到詢問的對象');
  }
  const s = draft(g);
  s.offers[pid] = [...clues];
  const events: ExchangeEvent[] = [{ type: 'answered', by: pid }];
  settleOffers(s, events);
  return commit(g, s, events);
}

/** 選擇要和誰交換；空的代表都不換。每一筆各用不同的線索支付，全部一次成交。 */
export function chooseOffer(g: ExchangeGame, pid: Id, deals: readonly Deal[]): ExchangeResult {
  const s0 = g.state;
  if (s0.step === 'over') return fail('GAME_OVER', '這一局已經結束');
  if (pid !== s0.turn) return fail('NOT_YOUR_TURN', '還沒輪到你');
  if (s0.step !== 'choose') return fail('WRONG_STEP', '還不能選擇');
  const rules = EXCHANGE_RULES[s0.mode];
  const s = draft(g);
  const events: ExchangeEvent[] = [];
  if (deals.length === 0) { events.push({ type: 'declined', by: pid }); drawAndPass(s, events, rules.drawOtherwise); return commit(g, s, events); }
  if (deals.length > rules.maxDeals) return fail('TOO_MANY', `一次最多和 ${rules.maxDeals} 個人交換`);
  if (new Set(deals.map((d) => d.from)).size !== deals.length) return fail('NO_SUCH_OFFER', '同一個人不能選兩次');
  const paid = deals.flatMap((d) => d.pay);
  if (new Set(paid).size !== paid.length || paid.some((id) => !(s0.hands[pid] as Id[]).includes(id))) return fail('NOT_YOUR_CLUE', '只能用自己手上的線索交換，而且同一張只能付一次');
  for (const { from, pay } of deals) {
    const got = offered(s0, from);
    if (got.length === 0) return fail('NO_SUCH_OFFER', '這個人沒有提供線索');
    if (pay.some((id) => sees(s0, from, id))) return fail('ALREADY_SEEN', '對方已經看過其中一張，不能拿來交換');
    if (pointsOf(g, pay) < pointsOf(g, got)) return fail('NOT_ENOUGH', `至少要付 ${pointsOf(g, got)} 點`);
  }
  for (const { from, pay } of deals) {
    const got = offered(s0, from);
    s.hands[pid] = [...(s.hands[pid] as Id[]).filter((id) => !pay.includes(id)), ...got];
    s.hands[from] = [...(s.hands[from] as Id[]).filter((id) => !got.includes(id)), ...pay];
    for (const id of got) learn(s, pid, id);
    for (const id of pay) learn(s, from, id);
    events.push({ type: 'traded', by: pid, with: from, gave: pointsOf(g, pay), got: pointsOf(g, got) });
  }
  s.idle = 0;
  nextTurn(s, events);
  return commit(g, s, events);
}

/** 隨時可以指控。pickOpen 由呼叫端提供亂數，決定答錯時公開哪一張，讓規則本身保持純函式。 */
export function accuse(g: ExchangeGame, pack: WorldPack, pid: Id, a: Truth, pickOpen: (n: number) => number): ExchangeResult {
  const s0 = g.state;
  if (s0.step === 'over') return fail('GAME_OVER', '這一局已經結束');
  if (!s0.order.includes(pid) || s0.gone.includes(pid)) return fail('NOT_PLAYING', '你沒有參加這一局');
  const legal = legalTruth(pack, a);
  if (!legal) return fail('INVALID_ACCUSATION', '指控必須完整填寫每一項，而且動機和共犯要符合公開規則');
  const s = draft(g);
  if (truthKey(legal) === truthKey(g.case.truth)) {
    s.winner = pid;
    s.step = 'over';
    return commit(g, s, [{ type: 'won', by: pid }]);
  }
  s.wrong[pid] = (s.wrong[pid] as number) + 1;
  s.skip[pid] = (s.skip[pid] as number) + 1;
  // 公開一張還沒公開的持有線索；它留在原本的人手上，但已經沒有交換價值
  const hidden = (s.hands[pid] as Id[]).filter((id) => !s.open.includes(id));
  const opened = hidden.length > 0 ? (hidden[pickOpen(hidden.length)] as Id) : null;
  const events: ExchangeEvent[] = [{ type: 'wrong', by: pid, times: s.wrong[pid] as number, opened }];
  if (opened !== null) {
    s.open.push(opened);
    // 正在等人回應或挑選時，剛公開的線索不能再當作提供的內容
    for (const p of Object.keys(s.offers)) s.offers[p] = offered(s, p).filter((id) => id !== opened);
    if (s.step === 'choose' && !someoneOffers(s)) nobodyOffers(s, events);
  }
  return commit(g, s, events);
}

/** 有人離開：他的線索放回檔案櫃最下面，不會讓案件缺少關鍵線索。 */
export function leaveExchange(g: ExchangeGame, pid: Id): ExchangeResult {
  const s = draft(g);
  const events: ExchangeEvent[] = [];
  if (s.step === 'over' || !s.order.includes(pid) || s.gone.includes(pid)) return commit(g, s, events);
  s.gone.push(pid);
  s.archive.push(...(s.hands[pid] as Id[]).filter((id) => !s.open.includes(id)));
  s.hands[pid] = [];
  if (hasKey(s.offers, pid)) s.offers[pid] = [];
  if (s.turn === pid) nextTurn(s, events);
  else if (s.step === 'offer') settleOffers(s, events);
  else if (s.step === 'choose' && !someoneOffers(s)) nobodyOffers(s, events);
  return commit(g, s, events);
}

// ───────── 給玩家的資料 ─────────
export interface ExchangeClueView { id: Id; text: string; topic: Id; topicLabel: string; cost: number; subjects: string[]; held: boolean; open: boolean }
export interface ExchangeView {
  mode: ExchangeMode;
  step: ExchangeState['step'];
  order: Id[];
  turn: Id;
  turnNo: number;
  subjects: Subject[];
  archive: number;
  counts: Record<Id, number>;
  wrong: Record<Id, number>;
  skip: Record<Id, number>;
  gone: Id[];
  /** 已經回應的人；不透露有沒有提供 */
  answered: Id[];
  clues: ExchangeClueView[];
  /** 自己可以拿出來回應的線索 */
  canOffer: Id[];
  /** 自己已經送出的回應；還沒回應時是 null */
  myOffer: Id[] | null;
  /** 只有詢問的人、在選擇階段看得到：誰提供了幾點（不含張數），以及自己能付給他的線索 */
  offers: { from: Id; cost: number; payable: Id[] }[];
  winner: Id | null;
}
/** 以白名單組成：只含這位玩家看過或已公開的線索內容。 */
export function exchangeView(g: ExchangeGame, pack: WorldPack, pid: Id, locale: Locale = 'zh-Hant'): ExchangeView {
  const s = g.state;
  const seen = hasKey(s.known, pid) ? (s.known[pid] as Id[]) : [];
  const held = hasKey(s.hands, pid) ? (s.hands[pid] as Id[]) : [];
  const show = (id: Id): ExchangeClueView => {
    const c = clueOf(g, id);
    const topic = must(c.topics[0], '主題');
    return { id, text: renderClue(c, pack, locale), topic, topicLabel: topicLabel(topic, locale), cost: c.cost, subjects: subjectsOf(c, pack).map(subjectKey), held: held.includes(id), open: s.open.includes(id) };
  };
  return {
    mode: s.mode, step: s.step, order: [...s.order], turn: s.turn, turnNo: s.turnNo, subjects: s.subjects.map((x) => ({ ...x })),
    archive: s.archive.length,
    counts: Object.fromEntries(s.order.map((p) => [p, (s.hands[p] as Id[]).length])),
    wrong: { ...s.wrong }, skip: { ...s.skip }, gone: [...s.gone],
    answered: s.step === 'offer' ? Object.keys(s.offers) : [],
    clues: [...seen, ...s.open.filter((id) => !seen.includes(id))].map(show),
    canOffer: s.step === 'offer' && !hasKey(s.offers, pid) ? eligibleOffers(g, pid, pack) : [],
    myOffer: (s.step === 'offer' || s.step === 'choose') && hasKey(s.offers, pid) ? [...offered(s, pid)] : null,
    offers: s.step === 'choose' && pid === s.turn
      ? s.order.filter((p) => offered(s, p).length > 0).map((p) => ({ from: p, cost: pointsOf(g, offered(s, p)), payable: eligiblePayment(g, p) }))
      : [],
    winner: s.winner,
  };
}
