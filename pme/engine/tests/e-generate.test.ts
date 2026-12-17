// G01–G04：生成器
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Difficulty, GenerationConfig, PrivateCase, WorldPack } from '../types.ts';
import { DIFFICULTIES } from '../types.ts';
import { MIST_HARBOR_1_0, MIST_HARBOR_1_1, MIST_HARBOR_2_0 } from '../world/packs/mist-harbor.ts';
import { buildUniverse, truthKey } from '../world/enumerate.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { solveFromPack } from '../solver/exact.ts';
import { clueCatalog, trueClues } from '../clues/pool.ts';
import { poolMinimumClues } from '../solver/minimum.ts';
import { generateCase } from '../generator/case.ts';
import { signaturesOf } from '../generator/compose.ts';
import { validateCase } from '../validation/validate-case.ts';
import { canonicalHash, canonicalJson } from '../util/canonical-json.ts';
import { CaseLibrary } from '../store/case-library.ts';
import { bitsetKey, isSubset } from '../util/bitset.ts';
import { clueMask } from '../solver/exact.ts';

/** 目前的預設世界包；1.0.0 的行為另有固定雜湊與不可達測試 */
const packFor = (_d: Difficulty): WorldPack => MIST_HARBOR_2_0;
const config = (d: Difficulty, seed: string, more: Partial<GenerationConfig> = {}): GenerationConfig => ({
  packId: 'mist-harbor', packVersion: packFor(d).version, seed, difficulty: d, maxAttempts: 500, ...more,
});
const make = (d: Difficulty, seed: string): PrivateCase => {
  const r = generateCase(config(d, seed));
  assert.ok(r.ok, `${d} ${seed}`);
  return r.value;
};
const samples = DIFFICULTIES.flatMap((d) => Array.from({ length: 60 }, (_, i) => make(d, `g-${i}`)));

test('G01 所有線索在真實世界為真；獨立枚舉得到唯一解且等於真相', () => {
  for (const c of samples) {
    const pack = packFor(c.difficulty);
    const u = buildUniverse(pack);
    assert.ok(c.deck.every((x) => evaluate(x.predicate, c.world, u)));
    assert.deepEqual(solveFromPack(pack, c.deck).answerKeys, [truthKey(c.truth)]);
    assert.ok(validateCase(c, pack).ok);
    assert.ok(c.report.passed && c.report.containsGeneratedWorld && c.report.answerMatchesTruth);
  }
});

test('G01 牌組限制：8–12 張、三個家族、有間接線索、無同義或互相涵蓋的卡', () => {
  for (const c of samples) {
    const u = buildUniverse(packFor(c.difficulty));
    assert.ok(c.deck.length >= 8 && c.deck.length <= 12);
    assert.equal(c.report.metrics.families.length, 3);
    assert.ok(c.deck.some((x) => ['position_is', 'position_not', 'position_either', 'adjacent', 'nonadjacent', 'object_is', 'object_not', 'object_either', 'with_is', 'with_not'].includes(x.templateId)));
    const masks = c.deck.map((x) => clueMask(u, x));
    assert.equal(new Set(masks.map(bitsetKey)).size, masks.length);
    masks.forEach((a, i) => masks.forEach((b, j) => { if (i !== j) assert.ok(!isSubset(a, b)); }));
  }
});

test('G02 同設定得到完全相同的案件；不同種子、難度得到不同案件', () => {
  for (const d of DIFFICULTIES) {
    for (let i = 0; i < 10; i++) assert.equal(canonicalHash(make(d, `g-${i}`)), canonicalHash(samples.find((c) => c.difficulty === d && c.seed === `g-${i}`)));
    const own = samples.filter((c) => c.difficulty === d);
    assert.equal(new Set(own.map((c) => c.signatures.case)).size, own.length);
    assert.ok(new Set(own.map((c) => c.signatures.answer)).size > 30);
  }
  assert.equal(new Set(samples.map((c) => c.id)).size, samples.length);
});

test('G02 固定雜湊：引擎版本沒有變更時，既有種子的內容不可改變', () => {
  const got = Object.fromEntries(DIFFICULTIES.map((d) => [d, canonicalHash(make(d, 'golden')).slice(0, 16)]));
  assert.deepEqual(got, GOLDEN);
  // 舊版世界包仍要能重現：已發布的案件不會因為預設值改變而失效
  for (const [packVersion, d, hash] of GOLDEN_OLD) {
    const old = generateCase({ ...config(d, 'golden'), packVersion });
    assert.ok(old.ok);
    assert.equal(canonicalHash(old.value).slice(0, 16), hash, `${packVersion} ${d}`);
  }
});

test('G02 生成結果不可變，且可完整序列化還原', () => {
  const c = samples[0] as PrivateCase;
  assert.throws(() => { (c as any).truth.culpritId = 'X'; }, TypeError);
  assert.throws(() => { (c as any).deck[0].params.person = 'X'; }, TypeError);
  assert.equal(canonicalJson(JSON.parse(JSON.stringify(c))), canonicalJson(c));
});

test('G03 舊世界包 1.0.0 的簡單級：576 個世界的下界都是 5 張，安全失敗並回報原因，不降級、不放行', () => {
  const u = buildUniverse(MIST_HARBOR_1_0);
  u.worlds.forEach((w, i) => { assert.equal(poolMinimumClues(u, trueClues(u, w).map((e) => e.mask), i, 6)?.count, 5); });
  const v = buildUniverse(MIST_HARBOR_1_1);
  v.worlds.forEach((w, i) => { assert.equal(poolMinimumClues(v, trueClues(v, w).map((e) => e.mask), i, 6)?.count, 4); });
  const r = generateCase({ packId: 'mist-harbor', packVersion: '1.0.0', seed: 'x', difficulty: 'easy', maxAttempts: 40 });
  assert.ok(!r.ok);
  assert.equal(r.error.code, 'GENERATION_EXHAUSTED');
  assert.deepEqual(r.error.reasons, { POOL_MINIMUM_ABOVE_LIMIT: 40 });
  assert.ok(!('value' in r));
});

test('G03 線索池本身無唯一解、嘗試次數不足、設定錯誤，都安全失敗', () => {
  // 只有兩件物件又只啟用「A 或 B」：這句話永真，物件永遠無法確定
  const unsolvable = structuredClone(MIST_HARBOR_1_0) as WorldPack;
  unsolvable.version = '9.9.9';
  unsolvable.weapons.pop();
  unsolvable.enabledTemplates = unsolvable.enabledTemplates.filter((t) => t !== 'weapon_not');
  const r = generateCase({ packId: 'mist-harbor', packVersion: '9.9.9', seed: 'x', difficulty: 'hard', maxAttempts: 7 }, [unsolvable]);
  assert.ok(!r.ok);
  assert.deepEqual([r.error.code, r.error.reasons], ['GENERATION_EXHAUSTED', { POOL_HAS_NO_UNIQUE_SOLUTION: 7 }]);

  const late = samples.find((c) => c.attempt >= 3) as PrivateCase;
  const short = generateCase(config(late.difficulty, late.seed, { maxAttempts: late.attempt - 1 }));
  assert.ok(!short.ok);
  assert.equal(short.error.code, 'GENERATION_EXHAUSTED');
  assert.equal(Object.values(short.error.reasons).reduce((a, b) => a + b, 0), late.attempt - 1);

  const code = (c: Partial<GenerationConfig>) => { const x = generateCase(config('normal', 's', c)); return x.ok ? 'OK' : x.error.code; };
  assert.equal(code({ seed: '' }), 'BAD_CONFIG');
  assert.equal(code({ maxAttempts: 0 }), 'BAD_CONFIG');
  assert.equal(code({ difficulty: 'nightmare' as Difficulty }), 'BAD_CONFIG');
  assert.equal(code({ packVersion: '0.0.1' }), 'UNKNOWN_PACK');
  const broken = { ...structuredClone(MIST_HARBOR_1_0), version: '8.0.0', edges: [] };
  const b = generateCase({ packId: 'mist-harbor', packVersion: '8.0.0', seed: 's', difficulty: 'normal', maxAttempts: 1 }, [broken]);
  assert.equal(b.ok ? 'OK' : b.error.code, 'BAD_PACK');
});

test('G04 洗牌不改變 signature；同答案不同線索算變體；同義卡用語意鍵判斷', () => {
  const c = samples[70] as PrivateCase;
  const u = buildUniverse(packFor(c.difficulty));
  assert.deepEqual(signaturesOf(u, { world: c.world, deck: [...c.deck].reverse() }), c.signatures);
  const fewer = signaturesOf(u, { world: c.world, deck: c.deck.slice(1) });
  assert.equal(fewer.answer, c.signatures.answer);
  assert.notEqual(fewer.case, c.signatures.case);
  assert.notEqual(fewer.deck, c.signatures.deck);
});

test('竄改任何欄位都會被驗證擋下', () => {
  const base = samples.find((c) => c.difficulty === 'hard') as PrivateCase;
  const pack = packFor('hard');
  const other = samples.find((c) => c.difficulty === 'hard' && c.signatures.answer !== base.signatures.answer) as PrivateCase;
  const edits: [string, (c: any) => void][] = [
    ['改真相', (c) => { c.truth = structuredClone(other.truth); }],
    ['真相與世界一起改', (c) => { c.truth = structuredClone(other.truth); c.world = structuredClone(other.world); }],
    ['非法世界', (c) => { c.world.positions.A = c.world.positions.B; }],
    ['刪一張卡', (c) => { c.deck.pop(); }],
    ['重複一張卡', (c) => { c.deck[0] = structuredClone(c.deck[1]); }],
    ['文字與條件不一致', (c) => { c.deck[0].predicate = { op: 'CULPRIT_IS', person: c.truth.culpritId }; }],
    ['參數與條件不一致', (c) => { c.deck[0].params = structuredClone(c.deck[1].params); }],
    ['降低費用', (c) => { c.deck[0].cost = 9; }],
    ['改主題', (c) => { c.deck[0].topics = ['answer']; }],
    ['未啟用的模板', (c) => { c.deck[0].templateId = 'weapon_is'; }],
    ['改難度', (c) => { c.difficulty = 'easy'; }],
    ['孤兒線索', (c) => { c.offers.pop(); }],
    ['重複 mapping', (c) => { c.offers[0].clueId = c.offers[1].clueId; }],
    ['預算不足', (c) => { c.budget = 1; }],
    ['改報告', (c) => { c.report.minimum.minClueCount = 99; }],
    ['改證明', (c) => { c.report.proof[0].depth = 9; }],
    ['改種子', (c) => { c.seed = 'other'; }],
    ['改 signature', (c) => { c.signatures.case = 'x'; }],
    ['多餘欄位', (c) => { c.hint = 'x'; }],
    ['缺欄位', (c) => { delete c.targetCost; }],
    ['線索缺主題', (c) => { delete c.deck[0].topics; }],
    ['舊引擎版本', (c) => { c.engineVersion = '0.9.0'; }],
  ];
  assert.ok(validateCase(JSON.parse(JSON.stringify(base)), pack).ok);
  for (const [label, edit] of edits) {
    const c = JSON.parse(JSON.stringify(base));
    edit(c);
    assert.ok(!validateCase(c, pack).ok, label);
  }
  for (const junk of [null, 5, [], {}, { deck: [] }]) assert.ok(!validateCase(junk, pack).ok);
});

test('案件庫：狀態只能依序前進，不重複入庫，壞案件不能發布，讀回時重新驗證', () => {
  const [a, b] = samples.filter((c) => c.difficulty === 'normal') as [PrivateCase, PrivateCase];
  const lib = new CaseLibrary();
  assert.ok(lib.add(a).ok);
  const codeOf = (r: { ok: boolean; error?: { code: string } }) => (r.ok ? 'OK' : r.error?.code);
  assert.equal(codeOf(lib.transition(a.id, 'published')), 'BAD_TRANSITION');
  assert.equal(codeOf(lib.transition(a.id, 'validated')), 'OK');
  assert.equal(codeOf(lib.transition(a.id, 'published')), 'OK');
  assert.equal(codeOf(lib.transition(a.id, 'draft')), 'BAD_TRANSITION');
  assert.equal(codeOf(lib.add(a)), 'DUPLICATE_ID');
  assert.equal(codeOf(lib.add({ ...a, id: 'case-other' })), 'DUPLICATE_SIGNATURE');
  const bad = JSON.parse(JSON.stringify(b)); bad.deck[0].cost = (bad.deck[0].cost % 3) + 1;
  assert.equal(codeOf(lib.publish(bad)), 'VALIDATION_FAILED');
  assert.equal(lib.size, 1, '失敗的案件不留在庫內');
  assert.equal(codeOf(lib.publish(b)), 'OK');
  assert.equal(codeOf(lib.transition(b.id, 'retired')), 'OK');
  const text = lib.toJsonl();
  const back = CaseLibrary.fromJsonl(text);
  assert.ok(back.ok && back.value.size === 2 && back.value.get(b.id)?.status === 'retired');
  assert.ok(!CaseLibrary.fromJsonl(text.replace(`"seed":"${a.seed}"`, '"seed":"zz"')).ok);
  assert.ok(!CaseLibrary.fromJsonl('{oops').ok);
});

test('不同規模的世界包可以沿用同一套引擎（五人五房）', () => {
  const p = structuredClone(MIST_HARBOR_1_1) as WorldPack;
  p.id = 'mist-harbor-5'; p.version = '1.0.0';
  p.people.push({ id: 'E', name: { 'zh-Hant': '船長', en: 'the Captain' }, motives: ['debt', 'rivalry'] });
  p.rooms.push({ id: 'K', name: { 'zh-Hant': '廚房', en: 'the Kitchen' } });
  p.edges.push(['G', 'K']);
  const u = buildUniverse(p);
  assert.equal(u.worlds.length, 5 * 2 * 3 * 120);
  assert.equal(u.answers.length, 5 * 2 * 3 * 5);
  assert.ok(clueCatalog(u).length > 118);
  const r = generateCase({ packId: p.id, packVersion: p.version, seed: 'five', difficulty: 'normal', maxAttempts: 500 }, [p]);
  assert.ok(r.ok);
  assert.deepEqual(solveFromPack(p, r.value.deck).answerKeys, [truthKey(r.value.truth)]);
});

const GOLDEN = { easy: 'd596263c8974f031', normal: '93bc01194fcab9e5', hard: 'fdc651b53ba60fa6' };
const GOLDEN_OLD = [
  ['1.0.0', 'normal', 'af1f7a0662744985'], ['1.0.0', 'hard', 'c6a25b3caa19f3d9'],
  ['1.1.0', 'easy', '796acf2c8017ca52'], ['1.1.0', 'normal', '7738f8409d83f1df'], ['1.1.0', 'hard', '51dca9e0341c3242'],
] as const;
