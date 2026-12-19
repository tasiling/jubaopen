// 五人五間（規則 v2、v3、v6、v7 的五人世界包）與加速後的計算：結果必須和逐世界的參考算法完全相同
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Difficulty, Fact, Predicate, WorldPack, WorldState } from '../types.ts';
import { DIFFICULTIES, NO_ACCOMPLICE } from '../types.ts';
import { MIST_HARBOR_2_0, MIST_HARBOR_TESTIMONY_ACCOMPLICE } from '../world/packs/mist-harbor.ts';
import { NIGHT_TRAIN_TESTIMONY_ACCOMPLICE } from '../world/packs/night-train.ts';
import { FIVE_TEST, FIVE_TEST_ACCOMPLICE, FIVE_TEST_TESTIMONY, FIVE_TEST_TESTIMONY_ACCOMPLICE } from '../world/packs/five-test.ts';
import { buildUniverse, worldIndexOf } from '../world/enumerate.ts';
import type { Universe } from '../world/enumerate.ts';
import { evaluate, predicateMask } from '../constraints/evaluate.ts';
import { clueCatalog } from '../clues/pool.ts';
import { factMask, factMaskByFiltering } from '../solver/proof.ts';
import { answerMasks, exclusionPatterns, hasUniqueWithin, MAX_SUBSET_CLUES, PatternTracker, transpose32 } from '../solver/minimum.ts';
import { generateCase } from '../generator/case.ts';
import { dealTable, tableSizeFor, TABLE_SIZES } from '../generator/table.ts';
import { DECK_LIMITS, deckLimitsFor } from '../difficulty/rate.ts';
import { validateCase } from '../validation/validate-case.ts';
import { createRng } from '../random/seeded-rng.ts';
import { compareIds } from '../util/order.ts';

const slowMask = (p: Predicate, u: Universe): Uint32Array => {
  const m = new Uint32Array(u.words);
  u.worlds.forEach((w, i) => { if (evaluate(p, w, u)) m[i >>> 5] = (m[i >>> 5] as number) | (1 << (i & 31)); });
  return m;
};
const same = (a: Uint32Array, b: Uint32Array): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

test('L01 五人世界包：世界數、答案數；五人六間、六人太大', () => {
  assert.equal(buildUniverse(FIVE_TEST).worlds.length, 144000);
  assert.equal(buildUniverse(FIVE_TEST).answers.length, 250);
  assert.equal(buildUniverse(FIVE_TEST_ACCOMPLICE).worlds.length, 236160);
  assert.equal(buildUniverse(FIVE_TEST_ACCOMPLICE).answers.length, 650);
  assert.deepEqual(deckLimitsFor(FIVE_TEST), { minCards: 10, maxCards: 16, minFamilies: 3 });
  assert.equal(deckLimitsFor(MIST_HARBOR_2_0), DECK_LIMITS);
  assert.equal(MAX_SUBSET_CLUES, 16);
});

test('L02 最小條件的快速遮罩和逐世界判定相同（含沒有的名稱、空房間、共犯）', () => {
  for (const pack of [FIVE_TEST_TESTIMONY_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE, MIST_HARBOR_TESTIMONY_ACCOMPLICE]) {
    const u = buildUniverse(pack);
    const people = pack.people.map((p) => p.id), rooms = pack.rooms.map((r) => r.id), weapons = pack.weapons.map((w) => w.id);
    const atoms: Predicate[] = [
      ...people.map((person): Predicate => ({ op: 'CULPRIT_IS', person })), ...weapons.map((weapon): Predicate => ({ op: 'WEAPON_IS', weapon })),
      ...rooms.map((room): Predicate => ({ op: 'CRIME_ROOM_IS', room })), ...rooms.map((room): Predicate => ({ op: 'EMPTY', room })),
      ...people.flatMap((person) => rooms.map((room): Predicate => ({ op: 'AT', person, room }))),
      ...people.flatMap((a) => people.map((b): Predicate => ({ op: 'ADJACENT', a, b }))),
      ...weapons.flatMap((weapon) => rooms.map((room): Predicate => ({ op: 'OBJECT_AT', weapon, room }))),
      ...people.flatMap((person) => weapons.map((weapon): Predicate => ({ op: 'WITH', person, weapon }))),
      ...pack.people.flatMap((p) => p.motives.map((motive): Predicate => ({ op: 'PAIR_IS', person: p.id, motive }))),
      ...[...people, NO_ACCOMPLICE].map((person): Predicate => ({ op: 'ACCOMPLICE_IS', person })), { op: 'HAS_ACCOMPLICE' },
      // 世界包裡沒有的名稱：走逐世界判定，結果一樣
      { op: 'AT', person: 'ZZ', room: rooms[0] as string }, { op: 'WITH', person: 'ZZ', weapon: 'YY' }, { op: 'EMPTY', room: 'ZZ' }, { op: 'PAIR_IS', person: people[0] as string, motive: 'zz' },
    ];
    for (const p of atoms) assert.ok(same(predicateMask(p, u), slowMask(p, u)), `${pack.id} ${JSON.stringify(p)}`);
    // 線索目錄抽樣：組合條件（NOT／OR／AND／證詞）也一樣
    const cat = clueCatalog(u), rng = createRng('l02', pack.id);
    for (let i = 0; i < 40; i++) { const e = rng.pick(cat); assert.ok(same(predicateMask(e.predicate, u), slowMask(e.predicate, u)), `${pack.id} ${e.template.id}`); }
  }
});

test('L03 事實遮罩：快速路徑和逐世界判定相同；沒有的欄位照樣丟出錯誤', () => {
  for (const pack of [FIVE_TEST_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE]) {
    const u = buildUniverse(pack);
    const facts: Fact[] = [];
    for (const op of ['IS', 'NOT'] as const) {
      for (const p of pack.people) facts.push({ op, field: 'culprit', value: p.id }, ...p.motives.map((m): Fact => ({ op, field: 'pair', value: `${p.id}:${m}` })), { op, field: 'accomplice', value: p.id });
      for (const m of pack.motives) facts.push({ op, field: 'motive', value: m.id });
      for (const w of pack.weapons) facts.push({ op, field: 'weapon', value: w.id }, ...pack.rooms.map((r): Fact => ({ op, field: 'object', subject: w.id, value: r.id })));
      for (const r of pack.rooms) facts.push({ op, field: 'crimeRoom', value: r.id }, ...pack.people.map((p): Fact => ({ op, field: 'position', subject: p.id, value: r.id })));
      facts.push({ op, field: 'accomplice', value: NO_ACCOMPLICE }, { op, field: 'culprit', value: 'ZZ' }, { op, field: 'pair', value: 'a:b:c' });
      if (pack.rooms.length > pack.people.length) for (const r of pack.rooms) facts.push({ op, field: 'emptyRoom', value: r.id });
    }
    for (const f of facts) assert.ok(same(factMask(f, u), factMaskByFiltering(f, u)), `${pack.id} ${JSON.stringify(f)}`);
  }
  // 每間都有人：問空房間會丟出錯誤，和逐世界判定一樣
  assert.throws(() => factMask({ op: 'IS', field: 'emptyRoom', value: 'R1' }, buildUniverse(FIVE_TEST)));
  assert.throws(() => factMask({ op: 'IS', field: 'accomplice', value: 'F1' }, buildUniverse(FIVE_TEST)));
});

test('L04 位元矩陣轉置、逐張累加的排除樣式、捷徑檢查，和整副重算相同', () => {
  const rng = createRng('l04');
  for (let t = 0; t < 300; t++) {
    const a = new Int32Array(32); for (let i = 0; i < 32; i++) a[i] = rng.int(2 ** 31) ^ (rng.int(2) << 31);
    const b = a.slice(); transpose32(b);
    for (let r = 0; r < 32; r++) for (let c = 0; c < 32; c++) assert.equal(((b[r] as number) >>> c) & 1, ((a[c] as number) >>> r) & 1);
  }
  for (const pack of [FIVE_TEST_ACCOMPLICE, MIST_HARBOR_2_0]) {
    const u = buildUniverse(pack), cat = clueCatalog(u);
    for (let t = 0; t < 12; t++) {
      const w = rng.int(u.worlds.length), ans = u.answerOfWorld[w] as number;
      const truthy = cat.filter((e) => evaluate(e.predicate, u.worlds[w] as WorldState, u));
      const picks = rng.shuffle(truthy).slice(0, 6 + rng.int(10)), base = picks.slice(0, picks.length - 3).map((e) => e.mask);
      const tracker = new PatternTracker(u, ans, base);
      for (const extra of picks.slice(picks.length - 3).map((e) => e.mask)) {
        const full = exclusionPatterns(u, [...base, extra], ans);
        assert.deepEqual(tracker.patternsWith(extra), full);
        for (let limit = 1; limit <= 6; limit++) assert.equal(tracker.shortcutWith(extra, limit), hasUniqueWithin(full, limit), `${pack.id} limit ${limit}`);
        tracker.add(extra); base.push(extra);
        assert.deepEqual(tracker.patternsWith(), exclusionPatterns(u, base, ans));
      }
    }
  }
});

test('L05 世界查找：和以完整內容建表查找相同；多一個欄位或名稱不對就找不到', () => {
  for (const pack of [FIVE_TEST_ACCOMPLICE, MIST_HARBOR_TESTIMONY_ACCOMPLICE]) {
    const u = buildUniverse(pack), rng = createRng('l05', pack.id);
    for (let t = 0; t < 30; t++) {
      const i = rng.int(u.worlds.length), w = JSON.parse(JSON.stringify(u.worlds[i])) as WorldState;
      assert.equal(worldIndexOf(u, w), i);
      assert.equal(worldIndexOf(u, { ...w, positions: { ...w.positions, ZZ: pack.rooms[0]?.id as string } }), -1);
      assert.equal(worldIndexOf(u, { ...w, truth: { ...w.truth, motiveId: 'zz' } }), -1);
      const swapped = { ...w, objects: Object.fromEntries(Object.entries(w.objects as Record<string, string>).sort(([a], [b]) => compareIds(a, b)).map(([k], j, all) => [k, (all[(j + 1) % all.length] as [string, string])[1]])) };
      const k = worldIndexOf(u, swapped);
      assert.ok(k === -1 || JSON.stringify(u.worlds[k]) !== JSON.stringify(w));
    }
  }
  assert.ok(answerMasks(buildUniverse(FIVE_TEST)).length === 250);
});

test('L06 五人案件：四種規則、三種難度都產生得出來，通過完整驗證；牌組 10–16 張', () => {
  for (const pack of [FIVE_TEST, FIVE_TEST_TESTIMONY, FIVE_TEST_ACCOMPLICE, FIVE_TEST_TESTIMONY_ACCOMPLICE]) for (const d of DIFFICULTIES as readonly Difficulty[]) {
    const r = generateCase({ packId: pack.id, packVersion: pack.version, seed: `l06-${d}`, difficulty: d, maxAttempts: 500 });
    assert.ok(r.ok, `${pack.id} ${d}：${r.ok ? '' : r.error.message}`);
    if (!r.ok) continue;
    const c = r.value;
    assert.ok(c.deck.length >= 10 && c.deck.length <= 16, `${pack.id} ${d}：${c.deck.length} 張`);
    assert.ok(validateCase(c, pack).ok, `${pack.id} ${d}：驗證`);
    // 同一個種子重跑，結果完全相同
    const again = generateCase({ packId: pack.id, packVersion: pack.version, seed: `l06-${d}`, difficulty: d, maxAttempts: 500 });
    assert.ok(again.ok && JSON.stringify(again.value) === JSON.stringify(c));
  }
  // 驗證時的張數上限跟著世界包：五人最多 16 張，四人最多 12 張
  const c = generateCase({ packId: FIVE_TEST.id, packVersion: FIVE_TEST.version, seed: 'l06-x', difficulty: 'normal', maxAttempts: 500 });
  assert.ok(c.ok);
  if (c.ok) {
    const bloated = { ...c.value, deck: [...c.value.deck, ...c.value.deck].slice(0, 17) };
    const v = validateCase(bloated, FIVE_TEST);
    assert.ok(!v.ok && v.error.some((e) => e.code === 'SCHEMA' && e.message.includes('1–16')));
  }
});

test('L07 五人牌局：檔案櫃多四張，2 到 6 人都發得出來', () => {
  assert.deepEqual(tableSizeFor(FIVE_TEST, 2), { hand: (TABLE_SIZES[2] as { hand: number }).hand, archive: (TABLE_SIZES[2] as { archive: number }).archive + 4 });
  assert.equal(tableSizeFor(MIST_HARBOR_2_0, 4), TABLE_SIZES[4]);
  for (const pack of [FIVE_TEST, FIVE_TEST_TESTIMONY_ACCOMPLICE] as WorldPack[]) {
    const c = generateCase({ packId: pack.id, packVersion: pack.version, seed: 'l07', difficulty: 'normal', maxAttempts: 500 });
    assert.ok(c.ok);
    if (!c.ok) continue;
    for (const n of [2, 4, 6]) {
      const d = dealTable(c.value, pack, n);
      if (!d.ok) { assert.equal(d.error.code, 'CANNOT_FILL_TABLE'); continue; } // 少數案件補不滿，正式流程會換下一個案件
      const size = tableSizeFor(pack, n) as { hand: number; archive: number };
      assert.equal(d.value.clues.length, n * size.hand + size.archive);
      assert.ok(d.value.handAnswers.every((x) => x >= 2), '沒有人一拿到就能破案');
    }
  }
});

test('L08 郵輪謎案（四人五處圍成一圈）、靜僻孤島（五人五處、山莊在中間）：世界數、相鄰規則、每級都產生得出來', async () => {
  const { CRUISE, CRUISE_TESTIMONY_ACCOMPLICE } = await import('../world/packs/cruise.ts');
  const { ISLAND, ISLAND_TESTIMONY_ACCOMPLICE } = await import('../world/packs/island.ts');
  const { renderPublicRules } = await import('../clues/render.ts');
  assert.equal(buildUniverse(CRUISE).worlds.length, 23040);
  assert.equal(buildUniverse(CRUISE_TESTIMONY_ACCOMPLICE).worlds.length, 34560);
  assert.equal(buildUniverse(ISLAND).worlds.length, 144000);
  assert.equal(buildUniverse(ISLAND_TESTIMONY_ACCOMPLICE).worlds.length, 201600);
  assert.ok(renderPublicRules(CRUISE).some((r) => r.includes('散步甲板與船首甲板')), '圍成一圈：最後一處和第一處相鄰');
  assert.ok(renderPublicRules(ISLAND).some((r) => r.includes('山莊與碼頭') && !r.includes('碼頭與燈塔')), '山莊在中間，其他地點不相鄰');
  // 圈：每處兩個鄰居；中間：山莊四個鄰居，其他各一個
  const deg = (p: WorldPack, id: string): number => p.edges.filter((e) => e.includes(id)).length;
  assert.ok(CRUISE.rooms.every((r) => deg(CRUISE, r.id) === 2));
  assert.deepEqual(ISLAND.rooms.map((r) => deg(ISLAND, r.id)), [4, 1, 1, 1, 1]);
  for (const pack of [CRUISE_TESTIMONY_ACCOMPLICE, ISLAND_TESTIMONY_ACCOMPLICE]) for (const d of DIFFICULTIES as readonly Difficulty[]) {
    const r = generateCase({ packId: pack.id, packVersion: pack.version, seed: `l08-${d}`, difficulty: d, maxAttempts: 500 });
    assert.ok(r.ok && validateCase(r.value, pack).ok, `${pack.id} ${d}`);
  }
});
