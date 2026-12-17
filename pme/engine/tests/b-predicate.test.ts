// P01、P02：邏輯語法與文字一致性
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Locale, Predicate, WorldState } from '../types.ts';
import { LOCALES } from '../types.ts';
import { MIST_HARBOR_1_0 as PACK, MIST_HARBOR_1_1, MIST_HARBOR_2_0 } from '../world/packs/mist-harbor.ts';
import { NIGHT_TRAIN_TESTIMONY, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE } from '../world/packs/night-train.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { canonicalize, predicateKey, validatePredicate } from '../constraints/ast.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { CLUE_TEMPLATES } from '../clues/templates.ts';
import { clueCatalog } from '../clues/pool.ts';
import { renderPublicRules, topicLabel } from '../clues/render.ts';

const u = buildUniverse(PACK);
/** 用支援這個模板的最早規則版本檢查；證詞和空房間用夜行列車・證詞，共犯用夜行列車・證詞・共犯 */
const packOf = (t: (typeof CLUE_TEMPLATES)[number]) => (t.rulesets.includes('v1') ? PACK : t.rulesets.includes('v2') ? MIST_HARBOR_2_0 : t.rulesets.includes('v5') ? NIGHT_TRAIN_TESTIMONY : NIGHT_TRAIN_TESTIMONY_ACCOMPLICE);
const w: WorldState = { truth: { culpritId: 'B', motiveId: 'reputation', weaponId: 'W2', crimeRoomId: 'S' }, positions: { A: 'H', B: 'S', C: 'L', D: 'G' } };
const not = (child: Predicate): Predicate => ({ op: 'NOT', child });

test('P01 每個運算子都有正例與反例', () => {
  const table: [Predicate, boolean][] = [
    [{ op: 'CULPRIT_IS', person: 'B' }, true], [{ op: 'CULPRIT_IS', person: 'A' }, false],
    [{ op: 'WEAPON_IS', weapon: 'W2' }, true], [{ op: 'WEAPON_IS', weapon: 'W1' }, false],
    [{ op: 'CRIME_ROOM_IS', room: 'S' }, true], [{ op: 'CRIME_ROOM_IS', room: 'H' }, false],
    [{ op: 'PAIR_IS', person: 'B', motive: 'reputation' }, true],
    [{ op: 'PAIR_IS', person: 'B', motive: 'debt' }, false],
    [{ op: 'PAIR_IS', person: 'C', motive: 'reputation' }, false], // 動機相同但不是兇手
    [{ op: 'AT', person: 'A', room: 'H' }, true], [{ op: 'AT', person: 'A', room: 'L' }, false],
    [{ op: 'ADJACENT', a: 'A', b: 'C' }, true], [{ op: 'ADJACENT', a: 'C', b: 'A' }, true], [{ op: 'ADJACENT', a: 'C', b: 'D' }, false],
    [not({ op: 'AT', person: 'A', room: 'L' }), true], [not({ op: 'AT', person: 'A', room: 'H' }), false],
    [{ op: 'AND', children: [{ op: 'CULPRIT_IS', person: 'B' }, { op: 'WEAPON_IS', weapon: 'W2' }] }, true],
    [{ op: 'AND', children: [{ op: 'CULPRIT_IS', person: 'B' }, { op: 'WEAPON_IS', weapon: 'W1' }] }, false],
    [{ op: 'OR', children: [{ op: 'CULPRIT_IS', person: 'A' }, { op: 'WEAPON_IS', weapon: 'W2' }] }, true],
    [{ op: 'OR', children: [{ op: 'CULPRIT_IS', person: 'B' }, { op: 'WEAPON_IS', weapon: 'W2' }] }, true], // 包容性或
    [{ op: 'OR', children: [{ op: 'CULPRIT_IS', person: 'A' }, { op: 'WEAPON_IS', weapon: 'W1' }] }, false],
  ];
  for (const [p, want] of table) assert.equal(evaluate(p, w, u), want, JSON.stringify(p));
});

test('P01 不合法的條件一律拒絕，不給預設真假', () => {
  const code = (p: unknown) => { const r = validatePredicate(p, PACK); return r.ok ? 'OK' : r.error.code; };
  const wrap = (n: number): unknown => (n === 0 ? { op: 'CULPRIT_IS', person: 'A' } : { op: 'NOT', child: wrap(n - 1) });
  const cases: [unknown, string][] = [
    [{ op: 'GUILTY', person: 'A' }, 'UNKNOWN_OP'], [{ op: 'constructor' }, 'UNKNOWN_OP'], [{}, 'UNKNOWN_OP'],
    [null, 'SCHEMA'], [[], 'SCHEMA'], ['A', 'SCHEMA'],
    [{ op: 'AND', children: [] }, 'EMPTY_CHILDREN'], [{ op: 'OR', children: [] }, 'EMPTY_CHILDREN'],
    [{ op: 'AND', children: 'x' }, 'SCHEMA'], [{ op: 'CULPRIT_IS' }, 'SCHEMA'], [{ op: 'CULPRIT_IS', person: 'A', truth: 1 }, 'SCHEMA'],
    [{ op: 'CULPRIT_IS', person: 'Z' }, 'BAD_REFERENCE'], [{ op: 'CULPRIT_IS', person: 3 }, 'BAD_REFERENCE'],
    [{ op: 'WEAPON_IS', weapon: 'A' }, 'BAD_REFERENCE'], [{ op: 'CRIME_ROOM_IS', room: 'A' }, 'BAD_REFERENCE'],
    [{ op: 'AT', person: 'A', room: 'W1' }, 'BAD_REFERENCE'], [{ op: 'PAIR_IS', person: 'A', motive: 'x' }, 'BAD_REFERENCE'],
    [{ op: 'PAIR_IS', person: 'A', motive: 'rivalry' }, 'ILLEGAL_PAIR'],
    [{ op: 'ADJACENT', a: 'A', b: 'A' }, 'SAME_PERSON'],
    [{ op: 'NOT', child: { op: 'NOPE' } }, 'UNKNOWN_OP'],
    [wrap(3), 'OK'], [wrap(4), 'TOO_DEEP'],
    [{ op: 'OR', children: Array(15).fill({ op: 'CULPRIT_IS', person: 'A' }) }, 'OK'],
    [{ op: 'OR', children: Array(16).fill({ op: 'CULPRIT_IS', person: 'A' }) }, 'TOO_LARGE'],
  ];
  for (const [p, want] of cases) assert.equal(code(p), want, JSON.stringify(p));
  assert.throws(() => evaluate({ op: 'AND', children: [] }, w, u));
  assert.throws(() => evaluate({ op: 'NOPE' } as never, w, u));
});

test('P01 規則 v2 的運算子：正例、反例，以及在 v1 一律拒絕', () => {
  const v = buildUniverse(MIST_HARBOR_2_0);
  const x: WorldState = { truth: { culpritId: 'B', motiveId: 'debt', weaponId: 'O2', crimeRoomId: 'S' }, positions: { A: 'H', B: 'S', C: 'L', D: 'G' }, objects: { O1: 'H', O2: 'S', O3: 'L', O4: 'G' } };
  assert.equal(evaluate({ op: 'OBJECT_AT', weapon: 'O1', room: 'H' }, x, v), true);
  assert.equal(evaluate({ op: 'OBJECT_AT', weapon: 'O1', room: 'S' }, x, v), false);
  assert.equal(evaluate({ op: 'WITH', person: 'C', weapon: 'O3' }, x, v), true);
  assert.equal(evaluate({ op: 'WITH', person: 'C', weapon: 'O2' }, x, v), false);
  assert.ok(validatePredicate({ op: 'WITH', person: 'C', weapon: 'O3' }, MIST_HARBOR_2_0).ok);
  for (const p of [{ op: 'WITH', person: 'C', weapon: 'W1' }, { op: 'OBJECT_AT', weapon: 'W1', room: 'H' }]) {
    const r = validatePredicate(p, PACK);
    assert.equal(r.ok ? 'OK' : r.error.code, 'UNSUPPORTED_OP');
    assert.throws(() => evaluate(p as Predicate, w, u), '沒有物件位置的世界不能給預設真假');
  }
  for (const p of [{ op: 'WITH', person: 'C', weapon: 'W1' }, { op: 'OBJECT_AT', weapon: 'O1', room: 'X' }]) assert.ok(!validatePredicate(p, MIST_HARBOR_2_0).ok);
});

test('P01 標準化：子項順序、重複子項、相鄰方向不影響結構鍵', () => {
  const a: Predicate = { op: 'AT', person: 'A', room: 'H' };
  const b: Predicate = { op: 'AT', person: 'A', room: 'S' };
  assert.equal(predicateKey({ op: 'OR', children: [a, b] }), predicateKey({ op: 'OR', children: [b, a, b] }));
  assert.equal(predicateKey({ op: 'ADJACENT', a: 'C', b: 'A' }), predicateKey({ op: 'ADJACENT', a: 'A', b: 'C' }));
  assert.notEqual(predicateKey({ op: 'OR', children: [a, b] }), predicateKey({ op: 'AND', children: [a, b] }));
  assert.deepEqual(canonicalize({ op: 'AND', children: [a, a] }), a);
});

test('P02 每個模板、每組參數：條件合法、標準化不改變語意、無重複參數', () => {
  for (const t of CLUE_TEMPLATES) {
    const PACK = packOf(t);
    const u = buildUniverse(PACK);
    const params = t.enumerateParams(PACK);
    assert.ok(params.length > 0, t.id);
    assert.equal(new Set(params.map((p) => JSON.stringify(p))).size, params.length, t.id);
    for (const p of params) {
      const pred = t.buildPredicate(p);
      assert.ok(validatePredicate(pred, PACK).ok, `${t.id} ${JSON.stringify(p)}`);
      const c = canonicalize(pred);
      assert.ok(u.worlds.every((x) => evaluate(pred, x, u) === evaluate(c, x, u)));
    }
  }
});

test('P02 文字提到的名稱剛好等於條件引用的實體，不多也不少（雙語、全部參數）', () => {
  const refs = (p: Predicate): string[] => {
    switch (p.op) {
      case 'SAID': return [p.person, ...refs(p.claim)];
      case 'NOT': return refs(p.child);
      case 'AND': case 'OR': return p.children.flatMap(refs);
      default: return Object.entries(p).filter(([k]) => k !== 'op').map(([, v]) => v as string);
    }
  };
  for (const t of CLUE_TEMPLATES) for (const PACK of [packOf(t), MIST_HARBOR_2_0, NIGHT_TRAIN_TESTIMONY].filter((x) => t.rulesets.includes(x.rulesetVersion))) for (const params of t.enumerateParams(PACK)) for (const locale of LOCALES) {
    const text = t.render(params, locale, PACK).toLowerCase();
    const used = new Set(refs(t.buildPredicate(params)));
    for (const row of [...PACK.people, ...PACK.rooms, ...PACK.weapons, ...PACK.motives]) {
      assert.equal(text.includes(row.name[locale].toLowerCase()), used.has(row.id), `${t.id} ${locale}：${text} ↔ ${row.id}`);
    }
  }
});

test('P02 限定詞齊全：位置類寫明調查時點，其餘寫明本案；「或」「不」與條件一致', () => {
  for (const t of CLUE_TEMPLATES) for (const params of t.enumerateParams(packOf(t))) {
    const PACK = packOf(t);
    const pred = t.buildPredicate(params);
    const zh = t.render(params, 'zh-Hant', PACK);
    const en = t.render(params, 'en', PACK);
    if (t.family === 'accomplice' || t.family === 'testimony' || t.coverage === 'position' && t.id.startsWith('room_')) continue; // 證詞與空房間（j-stage4）、共犯（k-options）另外檢查
    const indirect = t.category === 'indirect';
    assert.equal(zh.includes('調查時點'), indirect, zh);
    assert.equal(zh.includes('本案'), !indirect, zh);
    assert.equal(/at the time under investigation/i.test(en), indirect, en);
    assert.equal(/this case/i.test(en), !indirect, en);
    assert.equal(zh.includes('或'), pred.op === 'OR', zh);
    assert.equal(/ or /.test(en), pred.op === 'OR', en);
    assert.equal(/不|排除/.test(zh), pred.op === 'NOT', zh);
    assert.equal(/\bnot\b|ruled out/.test(en), pred.op === 'NOT', en);
    assert.ok(zh.endsWith('。') && en.endsWith('.'));
  }
});

test('P02 固定文字快照', () => {
  const snap: Record<string, [Record<string, string>, string, string]> = {
    culprit_not: [{ person: 'A' }, '銀行家已被排除為本案兇手。', 'The Banker has been ruled out as the culprit in this case.'],
    weapon_not: [{ weapon: 'W1' }, '本案使用的物件不是展示物 A。', 'The object used in this case is not Exhibit A.'],
    weapon_either: [{ weapon1: 'W1', weapon2: 'W2' }, '本案使用的物件是展示物 A 或展示物 B。', 'The object used in this case is Exhibit A or Exhibit B.'],
    weapon_is: [{ weapon: 'W2' }, '本案使用的物件是展示物 B。', 'The object used in this case is Exhibit B.'],
    crime_room_is: [{ room: 'S' }, '本案的案發地點是書房。', 'The crime in this case took place in the Study.'],
    crime_room_not: [{ room: 'H' }, '本案的案發地點不是大廳。', 'The crime in this case did not take place in the Hall.'],
    pair_not: [{ person: 'B', motive: 'debt' }, '本案不是醫生因債務所犯。', 'This case was not committed by the Doctor over debt.'],
    pair_either: [{ person1: 'A', motive1: 'debt', person2: 'B', motive2: 'reputation' }, '本案是銀行家因債務所犯，或醫生因名譽所犯。', 'This case was committed by the Banker over debt, or by the Doctor over reputation.'],
    position_is: [{ person: 'C', room: 'L' }, '調查時點，作家位於圖書室。', 'At the time under investigation, the Writer was in the Library.'],
    position_not: [{ person: 'A', room: 'G' }, '調查時點，銀行家不在溫室。', 'At the time under investigation, the Banker was not in the Greenhouse.'],
    position_either: [{ person: 'A', room1: 'H', room2: 'S' }, '調查時點，銀行家位於大廳或書房。', 'At the time under investigation, the Banker was in the Hall or the Study.'],
    adjacent: [{ a: 'A', b: 'C' }, '調查時點，銀行家與作家位於相鄰的房間。', 'At the time under investigation, the Banker and the Writer were in adjacent rooms.'],
    object_is: [{ weapon: 'O1', room: 'S' }, '調查時點，羅盤放在書房。', 'At the time under investigation, the Compass was in the Study.'],
    object_not: [{ weapon: 'O1', room: 'S' }, '調查時點，羅盤不在書房。', 'At the time under investigation, the Compass was not in the Study.'],
    object_either: [{ weapon: 'O2', room1: 'H', room2: 'S' }, '調查時點，燭台放在大廳或書房。', 'At the time under investigation, the Candlestick was in the Hall or the Study.'],
    with_is: [{ person: 'C', weapon: 'O3' }, '調查時點，作家和紙鎮在同一個房間。', 'At the time under investigation, the Writer and the Paperweight were in the same room.'],
    with_not: [{ person: 'C', weapon: 'O4' }, '調查時點，作家和手杖不在同一個房間。', 'At the time under investigation, the Writer and the Cane were not in the same room.'],
    nonadjacent: [{ a: 'A', b: 'D' }, '調查時點，銀行家與收藏家所在的房間不相鄰。', 'At the time under investigation, the Banker and the Collector were in rooms that are not adjacent.'],
  };
  const basic = CLUE_TEMPLATES.filter((t) => t.rulesets.includes('v2') || t.rulesets.includes('v1'));
  assert.deepEqual(Object.keys(snap).sort(), basic.map((t) => t.id).sort());
  for (const t of basic) {
    const [params, zh, en] = snap[t.id] as [Record<string, string>, string, string];
    assert.equal(t.render(params, 'zh-Hant', packOf(t)), zh);
    assert.equal(t.render(params, 'en', packOf(t)), en);
  }
});

test('P02 線索目錄沒有永真或永假；主題只有七種且不含實體名稱；公開規則完整', () => {
  for (const pack of [PACK, MIST_HARBOR_1_1, MIST_HARBOR_2_0]) {
    const uni = buildUniverse(pack);
    for (const e of clueCatalog(uni)) {
      const n = uni.worlds.filter((x) => evaluate(e.predicate, x, uni)).length;
      assert.ok(n > 0 && n < uni.worlds.length);
    }
  }
  const topics = new Set(CLUE_TEMPLATES.flatMap((t) => t.enumerateParams(packOf(t)).map((p) => t.topic(p))));
  assert.equal(topics.size, 7);
  for (const locale of LOCALES as Locale[]) {
    for (const t of topics) for (const r of [...PACK.people, ...PACK.rooms, ...PACK.weapons]) assert.ok(!topicLabel(t, locale).includes(r.name[locale]));
    const rules = renderPublicRules(PACK, locale).join('\n');
    for (const r of [...PACK.people, ...PACK.rooms, ...PACK.weapons, ...PACK.motives]) assert.ok(rules.includes(r.name[locale]), r.id);
  }
  const zh = renderPublicRules(PACK).join('\n');
  for (const must of ['都在不同的房間', '案發地點就是調查時點兇手所在的房間', '沒有共犯', '所有線索都是真的', '圖書室與大廳、大廳與書房、書房與溫室']) assert.ok(zh.includes(must), must);
});
