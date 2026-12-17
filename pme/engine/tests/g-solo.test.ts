// A01、A02、SEC01、SEC02：單人契約與公私資料
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PrivateCase, Truth } from '../types.ts';
import { DIFFICULTIES } from '../types.ts';
import { findPack } from '../world/packs/index.ts';
import { generateCase } from '../generator/case.ts';
import { composeCase } from '../generator/compose.ts';
import { PUBLIC_CASE_FIELDS, toPublicCase } from '../serialization/public-case.ts';
import { buyClue, gradeOf, resumeSolo, startSolo, submitAccusation } from '../session/solo.ts';
import type { SoloReply, SoloSession } from '../session/solo.ts';
import { renderClue } from '../clues/render.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { solve } from '../solver/exact.ts';
import { createRng } from '../random/seeded-rng.ts';
import { inspectSideChannels } from '../validation/side-channel.ts';

const SEED = 'SECRET-SEED-';
const pack = (c: PrivateCase) => findPack(c.packId, c.packVersion) as NonNullable<ReturnType<typeof findPack>>;
const make = (d: (typeof DIFFICULTIES)[number], i: number): PrivateCase => {
  const r = generateCase({ packId: 'mist-harbor', packVersion: '2.0.0', seed: `${SEED}${i}`, difficulty: d, maxAttempts: 500 });
  assert.ok(r.ok);
  return r.value;
};
const cases = DIFFICULTIES.flatMap((d) => Array.from({ length: 15 }, (_, i) => make(d, i)));
const start = (c: PrivateCase): SoloSession => { const r = startSolo(c, pack(c)); assert.ok(r.ok); return r.value.session; };
const wrongAnswers = (c: PrivateCase): Truth[] => buildUniverse(pack(c)).answers.filter((a) => JSON.stringify(a) !== JSON.stringify(c.truth));
const errorCode = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'OK' : r.error?.code);

test('A01 任何購買順序都買得齊，買齊後答案唯一；offer 沒有孤兒或重複', () => {
  for (const c of cases) {
    const pub = toPublicCase(c, pack(c));
    assert.equal(pub.offers.length, c.deck.length);
    assert.equal(new Set(pub.offers.map((o) => o.offerId)).size, c.deck.length);
    assert.equal(new Set(c.offers.map((o) => o.clueId)).size, c.deck.length);
    assert.ok(pub.targetCost <= pub.budget);
    let s = start(c);
    let last: SoloReply | undefined;
    for (const o of createRng('buy', c.id).shuffle(pub.offers)) {
      const r = buyClue(s, o.offerId);
      assert.ok(r.ok);
      assert.ok(r.value.event.type === 'clue-acquired' && r.value.event.clue.cost === o.cost && r.value.event.clue.topic === o.topic, '購買前顯示的費用與主題屬實');
      s = r.value.session; last = r.value;
    }
    assert.equal(s.state.remainingBudget, 0);
    assert.deepEqual(new Set(last?.view.clues.map((x) => x.text)), new Set(c.deck.map((x) => renderClue(x, pack(c)))));
    assert.equal(solve(buildUniverse(pack(c)), c.deck).answers.length, 1);
    const done = submitAccusation(s, c.truth);
    assert.ok(done.ok && done.value.event.type === 'solved');
  }
});

test('A02 重複購買、不足額、非法 offer、過期版本、結束後操作，都不改變進度', () => {
  const c = cases[20] as PrivateCase;
  const s0 = start(c);
  const first = c.offers[0]?.offerId as string;
  const r1 = buyClue(s0, first);
  assert.ok(r1.ok);
  const s1 = r1.value.session;
  const before = JSON.stringify(s1.state);
  assert.equal(errorCode(buyClue(s1, first)), 'ALREADY_ACQUIRED');
  assert.equal(errorCode(buyClue(s1, 'offer-99')), 'UNKNOWN_OFFER');
  assert.equal(errorCode(buyClue(s1, '__proto__')), 'UNKNOWN_OFFER');
  assert.equal(errorCode(buyClue(s1, c.offers[1]?.offerId as string, { expectedRevision: 0 })), 'STALE_REVISION');
  const poor: SoloSession = { ...s1, state: { ...s1.state, remainingBudget: 0 } };
  assert.equal(errorCode(buyClue(poor, c.offers[1]?.offerId as string)), 'INSUFFICIENT_BUDGET');
  assert.equal(JSON.stringify(s1.state), before);
  assert.equal(JSON.stringify(s0.state.acquiredOfferIds), '[]', '舊進度物件不受影響');
  const end = submitAccusation(s1, c.truth);
  assert.ok(end.ok);
  assert.equal(errorCode(buyClue(end.value.session, c.offers[1]?.offerId as string)), 'SESSION_ENDED');
  assert.equal(errorCode(submitAccusation(end.value.session, c.truth)), 'SESSION_ENDED');
});

test('A02 錯誤指控：只回報不正確與次數，錯一欄和錯四欄的回應完全相同', () => {
  for (const c of cases.slice(0, 20)) {
    const s = start(c);
    const replies = wrongAnswers(c).map((a) => { const r = submitAccusation(s, a); assert.ok(r.ok); return JSON.stringify({ event: r.value.event, view: r.value.view }); });
    assert.equal(new Set(replies).size, 1);
    assert.equal(JSON.parse(replies[0] as string).event.type, 'accusation-wrong');
  }
  const c = cases[0] as PrivateCase;
  const s = start(c);
  for (const bad of [null, {}, { ...c.truth, culpritId: 'Z' }, { ...c.truth, motiveId: 'none' }, { culpritId: 'A', motiveId: 'rivalry', weaponId: 'O1', crimeRoomId: 'L' }]) {
    assert.equal(errorCode(submitAccusation(s, bad as Truth)), 'INVALID_ACCUSATION');
  }
  assert.equal(s.state.accusationCount, 0);
});

test('A02 評級：錯誤指控與超支會降級；解說與種子只在結案時出現', () => {
  assert.deepEqual([gradeOf(5, 8, 15, 0), gradeOf(5, 8, 15, 1), gradeOf(10, 8, 15, 0), gradeOf(15, 8, 15, 0), gradeOf(15, 8, 15, 9)], ['S', 'A', 'A', 'B', 'D']);
  const c = cases[40] as PrivateCase;
  const wrong = submitAccusation(start(c), wrongAnswers(c)[0] as Truth);
  assert.ok(wrong.ok);
  const plain = submitAccusation(wrong.value.session, c.truth);
  assert.ok(plain.ok && plain.value.event.type === 'solved');
  assert.equal(plain.value.event.settlement.wrongAccusations, 1);
  assert.equal(plain.value.event.settlement.grade, 'A');
  assert.equal(plain.value.event.settlement.explanation.length, c.report.proof.length);
  assert.ok(!JSON.stringify(plain.value.event).includes(SEED), '預設不公開種子');
  const replay = submitAccusation(wrong.value.session, c.truth, { revealSeed: true });
  assert.ok(replay.ok && replay.value.event.type === 'solved' && replay.value.event.settlement.replaySeed === c.seed);
});

test('A02 進度可接續；被竄改的進度會被拒絕', () => {
  const c = cases[5] as PrivateCase;
  const r = buyClue(start(c), c.offers[2]?.offerId as string);
  assert.ok(r.ok);
  const saved = JSON.parse(JSON.stringify(r.value.session.state));
  const back = resumeSolo(c, pack(c), saved);
  assert.ok(back.ok);
  assert.deepEqual(back.value.state, saved);
  for (const edit of [{ remainingBudget: 999 }, { acquiredOfferIds: ['offer-99'] }, { acquiredOfferIds: [] }, { caseId: 'x' }, { accusationCount: -1 }, { status: 'won' }]) {
    assert.equal(errorCode(resumeSolo(c, pack(c), { ...saved, ...edit })), 'BAD_STATE', JSON.stringify(edit));
  }
});

test('SEC01 公開資料只有白名單欄位；新增的私有欄位不會流出', () => {
  for (const c of cases) {
    const spiked = { ...c, futureSecret: 'LEAK', report: { ...c.report, note: 'LEAK' } } as PrivateCase;
    const pub = toPublicCase(spiked, pack(c));
    assert.deepEqual(Object.keys(pub).sort(), [...PUBLIC_CASE_FIELDS].sort());
    for (const o of pub.offers) assert.deepEqual(Object.keys(o).sort(), ['cost', 'offerId', 'topic']);
    assert.ok(!JSON.stringify(pub).includes('LEAK'));
  }
});

test('SEC01 未結案前，任何回應都不含種子、真相、世界、條件式、證明，或未購買的卡文', () => {
  const banned = ['seed', 'attempt', 'truth', 'world', 'positions', 'predicate', 'deck', 'proof', 'report', 'signatures', 'culpritId', 'motiveId', 'weaponId', 'crimeRoomId', 'clueId', 'params', 'templateId'];
  const keysOf = (v: unknown): string[] => (v !== null && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [...(Array.isArray(v) ? [] : [k]), ...keysOf(x)]) : []);
  for (const c of cases) {
    const replies: SoloReply[] = [];
    const r0 = startSolo(c, pack(c)); assert.ok(r0.ok); replies.push(r0.value);
    let s = r0.value.session;
    for (const o of c.offers.slice(0, 4)) { const r = buyClue(s, o.offerId); assert.ok(r.ok); replies.push(r.value); s = r.value.session; }
    const w = submitAccusation(s, wrongAnswers(c)[0] as Truth); assert.ok(w.ok); replies.push(w.value);
    for (const r of replies) {
      const sent = { event: r.event, view: r.view };
      const text = JSON.stringify(sent);
      assert.ok(!text.includes(SEED) && !text.includes(c.signatures.case) && !text.includes(c.signatures.answer));
      for (const k of keysOf(sent)) assert.ok(!banned.includes(k), k);
      const owned = new Set(r.view.state.acquiredOfferIds);
      for (const o of c.offers) {
        const clue = c.deck.find((x) => x.id === o.clueId) as PrivateCase['deck'][number];
        assert.equal(text.includes(renderClue(clue, pack(c))), owned.has(o.offerId));
      }
    }
  }
});

test('SEC01 錯誤訊息不含私有資料', () => {
  const c = cases[0] as PrivateCase;
  const s = start(c);
  const errors = [buyClue(s, 'x'), submitAccusation(s, {} as Truth), startSolo({ ...c, report: { ...c.report, passed: false } }, pack(c))];
  for (const r of errors) { assert.ok(!r.ok); assert.ok(!JSON.stringify(r.error).includes(SEED)); assert.deepEqual(Object.keys(r.error).sort(), ['code', 'message']); }
});

test('SEC02 案件 ID 與 offer ID 不由答案衍生：換掉真相與牌組，ID 不變', () => {
  const [c, other] = cases.filter((x) => x.difficulty === 'hard') as [PrivateCase, PrivateCase];
  assert.notDeepEqual(c.truth, other.truth);
  const swapped = composeCase(buildUniverse(pack(c)), { seed: c.seed, attempt: c.attempt, difficulty: c.difficulty, world: other.world, deck: other.deck });
  assert.equal(swapped.id, c.id);
  assert.match(c.id, /^case-[0-9a-f]{24}$/);
  assert.deepEqual(c.offers.map((o) => o.offerId), c.deck.map((_, i) => `offer-${String(i + 1).padStart(2, '0')}`));
});

test('SEC02 側信道抽查工具有效：故意埋入的洩漏抓得到，隨機標籤不會誤報', () => {
  const rng = createRng('leak-test');
  const base = cases.slice(0, 15).flatMap((c) => Array.from({ length: 20 }, () => toPublicCase(c, pack(c))));
  const answers = buildUniverse(pack(cases[0] as PrivateCase)).answers;
  const clean = base.map((p) => ({ public: p, truth: rng.pick(answers) }));
  assert.equal(inspectSideChannels(clean).suspicious.length, 0);
  const leaky = clean.map((x) => ({ truth: x.truth, public: { ...x.public, budget: x.truth.culpritId === 'A' ? 99 : x.public.budget } }));
  const found = inspectSideChannels(leaky).suspicious;
  assert.ok(found.some((f) => f.field === 'culprit' && f.feature === 'budget'));
});

test('核心模組不依賴 Node、瀏覽器、網路、時間、系統亂數或動態執行，也不用舊版 iOS 沒有的功能', () => {
  const root = join(import.meta.dirname, '..');
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !/^(cli|tests)[\\/]/.test(f));
  assert.ok(files.length > 20);
  for (const f of files) {
    const code = readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const bad of [/from '(?!\.)/, /Math\.random/, /Date\b/, /performance\./, /\beval\(/, /new Function/, /\bfetch\(/, /localeCompare/, /structuredClone/, /Object\.hasOwn/, /\.at\(-/, /replaceAll/, /findLast/, /toSorted/, /\bprocess\./, /\bwindow\b/, /\bdocument\b/]) assert.ok(!bad.test(code), `${f} ${bad}`);
  }
});
