import type { Clue, GenerationConfig, Id, PmeError, PrivateCase, Result, WorldPack } from '../types.ts';
import { err, ok } from '../types.ts';
import { createRng } from '../random/seeded-rng.ts';
import { buildUniverse, worldIndexOf } from '../world/enumerate.ts';
import type { Universe } from '../world/enumerate.ts';
import { trueClues, toClue } from '../clues/pool.ts';
import type { PoolEntry } from '../clues/pool.ts';
import { clueMask, solve } from '../solver/exact.ts';
import { PatternTracker } from '../solver/minimum.ts';
import { DIFFICULTY_THRESHOLDS } from '../difficulty/rate.ts';
import { bitsetKey, isSubset } from '../util/bitset.ts';
import { must, uniqueSorted } from '../util/order.ts';
import { BUILT_IN_PACKS, findPack } from '../world/packs/index.ts';
import { templateOf } from '../clues/templates.ts';
import { featuresOf } from '../versions.ts';
import { generateCase } from './case.ts';
import { ASSEMBLY_PROFILES } from './deck.ts';

export const TABLE_VERSION = 'table-1';
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
/** 每個可以詢問的對象，至少要有幾張線索提到 */
export const MIN_MENTIONS = 2;

/** 詢問的對象：一個人物、一個房間、一件物件；有共犯規則時，還可以問「共犯」。 */
export type Subject = { kind: 'person' | 'room' | 'object' | 'accomplice'; id: Id };
export const ACCOMPLICE_SUBJECT: Subject = { kind: 'accomplice', id: 'any' };
export const subjectKey = (s: Subject): string => `${s.kind}:${s.id}`;

/** 線索提到哪些人物、房間、物件、共犯；由模板和參數直接得出，和文字提到的完全相同。 */
export function subjectsOf(clue: Pick<Clue, 'templateId' | 'params'>, pack: WorldPack): Subject[] {
  const out: Subject[] = [];
  const values = uniqueSorted(Object.values(clue.params).filter((v): v is string => typeof v === 'string'));
  for (const v of values) {
    if (pack.people.some((p) => p.id === v)) out.push({ kind: 'person', id: v });
    else if (pack.rooms.some((r) => r.id === v)) out.push({ kind: 'room', id: v });
    else if (pack.weapons.some((w) => w.id === v)) out.push({ kind: 'object', id: v });
  }
  if (templateOf(clue.templateId).family === 'accomplice') out.push(ACCOMPLICE_SUBJECT);
  return out;
}
export const allSubjects = (pack: WorldPack): Subject[] => [
  ...pack.people.map((p): Subject => ({ kind: 'person', id: p.id })),
  ...pack.rooms.map((r): Subject => ({ kind: 'room', id: r.id })),
  ...pack.weapons.map((w): Subject => ({ kind: 'object', id: w.id })),
  ...(featuresOf(pack.rulesetVersion).accomplice ? [ACCOMPLICE_SUBJECT] : []),
];

export interface TableSize { hand: number; archive: number }
/** 每人手牌與檔案櫃張數；由模擬調整（tools/simulate-table.ts）。 */
export const TABLE_SIZES: Readonly<Record<number, TableSize>> = {
  2: { hand: 6, archive: 8 }, 3: { hand: 5, archive: 6 }, 4: { hand: 4, archive: 6 }, 5: { hand: 4, archive: 5 }, 6: { hand: 3, archive: 6 },
};
/**
 * 五人的世界包要問的對象多三個（人物、房間、物件各多一個），每個對象至少要有兩張線索提到，
 * 原本的張數常補不齊，所以檔案櫃多放四張；手牌張數不變。
 */
export const FIVE_EXTRA_ARCHIVE = 4;
export function tableSizeFor(pack: Pick<WorldPack, 'people'>, players: number): TableSize | undefined {
  const size = TABLE_SIZES[players];
  return size && pack.people.length >= 5 ? { hand: size.hand, archive: size.archive + FIVE_EXTRA_ARCHIVE } : size;
}

export interface TableDeal {
  version: string;
  players: number;
  /** 案件原本的牌組加上補充線索；編號重新洗過 */
  clues: Clue[];
  hands: Id[][];
  archive: Id[];
  /** 每手牌單獨看，還剩多少種可能答案；用來確認公平 */
  handAnswers: number[];
}
export type TableErrorCode = 'BAD_PLAYERS' | 'CASE_NOT_PLAYABLE' | 'CANNOT_FILL_TABLE';

function cardsFor(u: Universe, c: PrivateCase, total: number, attempt: number): Clue[] | null {
  const rng = createRng('table', TABLE_VERSION, c.seed, c.id, total, attempt);
  const answer = u.answerOfWorld[worldIndexOf(u, c.world)] as number;
  const weights = must(ASSEMBLY_PROFILES[u.pack.rulesetVersion], '組牌設定')[c.difficulty].weights;
  const floor = DIFFICULTY_THRESHOLDS.levels[c.difficulty].minClues - 1;
  const deck = [...c.deck];
  const masks = deck.map((x) => clueMask(u, x));
  const byMask = new Map<string, PoolEntry>();
  for (const e of rng.shuffle(trueClues(u, c.world))) if ((weights[e.template.id] ?? 0) > 0 && !byMask.has(e.maskKey)) byMask.set(e.maskKey, e);
  let spare = [...byMask.values()];
  const mentions = new Map<string, number>(allSubjects(u.pack).map((s) => [subjectKey(s), 0]));
  const aboutOf = (e: PoolEntry): Subject[] => subjectsOf({ templateId: e.template.id, params: e.params }, u.pack);
  const note = (x: Pick<Clue, 'templateId' | 'params'>): void => { for (const s of subjectsOf(x, u.pack)) mentions.set(subjectKey(s), (mentions.get(subjectKey(s)) ?? 0) + 1); };
  deck.forEach(note);
  // 補充線索逐張檢查；排除樣式逐張累加，結果和每次整副重算相同
  const tracker = new PatternTracker(u, answer, masks);
  const perTemplate = Math.max(3, Math.ceil(total / 5));
  while (deck.length < total) {
    // 和既有線索互相涵蓋的不要；同一種說法也有上限
    spare = spare.filter((e) => !masks.some((m) => isSubset(m, e.mask) || isSubset(e.mask, m)) && deck.filter((d) => d.templateId === e.template.id).length < perTemplate);
    if (spare.length === 0) return null;
    // 先補還不到兩張的人物、房間、物件，避免有些對象問了永遠沒人有
    const rarest = (e: PoolEntry): number => Math.min(...aboutOf(e).map((s) => mentions.get(subjectKey(s)) ?? 0));
    const needy = spare.filter((e) => rarest(e) < MIN_MENTIONS);
    const options = needy.length > 0 ? needy : spare;
    const pick = options[rng.weighted(options.map((e) => (weights[e.template.id] ?? 0) * (rarest(e) <= MIN_MENTIONS ? 2 : 1)))] as PoolEntry;
    spare = spare.filter((e) => e !== pick);
    // 補充線索不能讓案件變得比原本的難度更簡單
    if (tracker.shortcutWith(pick.mask, floor)) continue;
    const clue = toClue(pick, 'x');
    deck.push(clue); masks.push(pick.mask); note(clue); tracker.add(pick.mask);
  }
  if ([...mentions.values()].some((n) => n < MIN_MENTIONS)) return null;
  return rng.shuffle(deck).map((x, i) => ({ ...x, id: `t${String(i + 1).padStart(2, '0')}` }));
}

/**
 * 把一個已驗證的案件擴充成多人牌局並發牌。
 * 補充線索都是真的，所以仍然只有一個答案；而且逐張檢查，不會低於原本難度的最少張數。
 * 發牌會試多種分法，選出各家起手資訊量最接近、而且沒有人一拿到就能破案的一種。
 */
export function dealTable(c: PrivateCase, pack: WorldPack, players: number, size: TableSize | undefined = tableSizeFor(pack, players)): Result<TableDeal, PmeError<TableErrorCode>> {
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS || !size) return err({ code: 'BAD_PLAYERS', message: `交換線索要 ${MIN_PLAYERS}–${MAX_PLAYERS} 人` });
  if (!c.report.passed || c.packId !== pack.id || c.packVersion !== pack.version) return err({ code: 'CASE_NOT_PLAYABLE', message: '案件沒有通過驗證，或世界包版本不符' });
  const u = buildUniverse(pack);
  const total = players * size.hand + size.archive;
  let clues: Clue[] | null = null;
  for (let attempt = 1; attempt <= 24 && clues === null; attempt++) clues = cardsFor(u, c, total, attempt);
  if (clues === null) return err({ code: 'CANNOT_FILL_TABLE', message: `無法在不降低難度的情況下補到 ${total} 張線索` });
  const byId = new Map(clues.map((x) => [x.id, x]));
  const rng = createRng('deal', TABLE_VERSION, c.seed, c.id, total);
  const answersOf = (ids: readonly Id[]): number => solve(u, ids.map((id) => byId.get(id) as Clue)).answers.length;
  let best: { hands: Id[][]; archive: Id[]; counts: number[]; score: number } | null = null;
  for (let i = 0; i < 60; i++) {
    const order = rng.shuffle(clues.map((x) => x.id));
    const hands = Array.from({ length: players }, (_, p) => order.slice(p * size.hand, (p + 1) * size.hand));
    const counts = hands.map(answersOf);
    if (counts.some((n) => n < 2)) continue;
    const bits = counts.map((n) => Math.log2(n));
    // 點數也要平均：點數就是交換時的籌碼
    const points = hands.map((h) => h.reduce((n, id) => n + (byId.get(id) as Clue).cost, 0));
    const score = (Math.max(...bits) - Math.min(...bits)) + 0.35 * (Math.max(...points) - Math.min(...points));
    if (best === null || score < best.score) best = { hands, archive: order.slice(players * size.hand), counts, score };
  }
  if (best === null) return err({ code: 'CANNOT_FILL_TABLE', message: '找不到公平的發牌方式' });
  // 先行動的人比較有利，所以起手線索最少資訊的給第一位，最多的給最後一位
  const found = best;
  const order = found.hands.map((_, i) => i).sort((a, b) => (found.counts[b] as number) - (found.counts[a] as number) || a - b);
  return ok({
    version: TABLE_VERSION, players, clues, archive: found.archive,
    hands: order.map((i) => found.hands[i] as Id[]), handAnswers: order.map((i) => found.counts[i] as number),
  });
}

export interface GeneratedTable { case: PrivateCase; deal: TableDeal; /** 用掉幾個案件才成局 */ casesTried: number }
/**
 * 產生一個多人牌局。少數案件補不滿足夠的線索，這時換下一個案件（種子加上序號，結果仍可重現），
 * 不會減少張數，也不會降低難度。
 */
export function generateTable(config: GenerationConfig, players: number, packs: readonly WorldPack[] = BUILT_IN_PACKS): Result<GeneratedTable, PmeError> {
  let last: PmeError = { code: 'CANNOT_FILL_TABLE', message: '無法成局' };
  for (let i = 1; i <= 8; i++) {
    const made = generateCase({ ...config, seed: i === 1 ? config.seed : `${config.seed}#${i}` }, packs);
    if (!made.ok) return made;
    const pack = must(findPack(config.packId, config.packVersion, packs), '世界包');
    const deal = dealTable(made.value, pack, players);
    if (deal.ok) return ok({ case: made.value, deal: deal.value, casesTried: i });
    if (deal.error.code !== 'CANNOT_FILL_TABLE') return deal;
    last = deal.error;
  }
  return err(last);
}

/** 測試用：牌局線索的語意是否互不重複 */
export const tableMaskKeys = (u: Universe, clues: readonly Clue[]): string[] => clues.map((x) => bitsetKey(clueMask(u, x)));
