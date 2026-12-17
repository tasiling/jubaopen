// D01–D03：難度、推理證明、最小成本
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Clue, Predicate, ProofStep } from '../types.ts';
import { ANSWER_FIELDS, DIFFICULTIES } from '../types.ts';
import { MIST_HARBOR_1_0 as PACK, MIST_HARBOR_2_0 } from '../world/packs/mist-harbor.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { clueCatalog, makeClue, toClue, trueClues } from '../clues/pool.ts';
import { solve, solveFromPack } from '../solver/exact.ts';
import { minimumClueCount, minimumProof, poolMinimumClues } from '../solver/minimum.ts';
import { solveLikeHuman } from '../solver/human.ts';
import { checkProof } from '../solver/proof.ts';
import { explainProof } from '../solver/explain.ts';
import { DIFFICULTY_THRESHOLDS, judgeDifficulty, rateDeck } from '../difficulty/rate.ts';
import { generateCase } from '../generator/case.ts';
import { createRng } from '../random/seeded-rng.ts';
import { SECTION_10_CLUES } from '../fixtures/section-10.ts';

const u = buildUniverse(PACK);
const cases = DIFFICULTIES.flatMap((d) => Array.from({ length: 60 }, (_, i) => {
  const r = generateCase({ packId: 'mist-harbor', packVersion: '2.0.0', seed: `d-${i}`, difficulty: d, maxAttempts: 500 });
  assert.ok(r.ok);
  return r.value;
}));

test('D01 門檻數字與規格書第 8 節完全相同', () => {
  const t = DIFFICULTY_THRESHOLDS.levels;
  assert.equal(DIFFICULTY_THRESHOLDS.version, 'difficulty-v1.0');
  assert.deepEqual([t.easy.minClues, t.easy.maxClues, t.easy.maxSpatialDepth], [3, 4, 1]);
  assert.deepEqual([t.normal.minClues, t.normal.maxClues, t.normal.minIndirectChainDepth], [5, 6, 2]);
  assert.deepEqual([t.hard.minClues, t.hard.maxClues, t.hard.minProofDepth, t.hard.forbidDirectOnlySolution], [7, Infinity, 3, true]);
});

test('D01 每個成功案件符合該級門檻，且三個級別互不重疊', () => {
  for (const c of cases) {
    const m = c.report.metrics;
    const min = c.report.minimum;
    assert.ok(min.status === 'computed' && m.humanSolvable);
    if (c.difficulty === 'easy') assert.ok(min.minClueCount >= 3 && min.minClueCount <= 4 && (m.spatialDepth ?? 9) <= 1);
    if (c.difficulty === 'normal') assert.ok(min.minClueCount >= 5 && min.minClueCount <= 6 && m.indirectChainFields.length > 0 && (m.proofDepth ?? 0) >= 2);
    if (c.difficulty === 'hard') assert.ok(min.minClueCount >= 7 && (m.proofDepth ?? 0) >= 3 && !m.directOnlyUnique);
    if (c.difficulty !== 'easy') assert.equal(m.nonSpatialUnique, false, '普通與困難一定要用到位置推理');
    for (const other of DIFFICULTIES) assert.equal(judgeDifficulty(c.report, other).length === 0, other === c.difficulty);
  }
});

test('D01 規格疑點存證（1.0.0）：困難級「直接類卡子集無唯一解」在目前模板下必然成立，沒有鑑別力', () => {
  u.worlds.forEach((w) => {
    const direct = trueClues(u, w).filter((e) => e.template.category === 'direct').map((e, i) => toClue(e, `x${i}`));
    assert.equal(solve(u, direct).answers.length, 2, '全部直接類線索都給，仍分不出兇手的兩種動機');
  });
});

test('D02 每一步證明都通過精確蘊含檢查，四欄都有證明，且可產生文字', () => {
  for (const c of cases) {
    const pack = MIST_HARBOR_2_0;
    const r = checkProof(buildUniverse(pack), c.deck, c.report.proof);
    assert.ok(r.ok, r.ok ? '' : r.error.message);
    for (const f of ANSWER_FIELDS) assert.equal(c.report.proof.filter((s) => s.derivedFacts.some((x) => x.op === 'IS' && x.field === f)).length, 1);
    assert.equal(Math.max(...c.report.proof.map((s) => s.depth)), c.report.metrics.proofDepth);
    for (const s of explainProof(c.report.proof, c.deck, pack)) assert.ok(s.because.length > 0 && s.conclusion.length > 0 && s.rules.length > 0);
    assert.equal(explainProof(c.report.proof, c.deck, pack, 'en').length, c.report.proof.length);
  }
});

for (const [label, PACK_, rounds] of [['規則 v1', PACK, 1500], ['規則 v2', MIST_HARBOR_2_0, 600]] as const) test(`D02 隨機線索（${label}）：人類模擬器從不得出錯誤結論，也不會比精確解更「確定」`, () => {
  const u = buildUniverse(PACK_);
  let solved = 0; let partial = 0; let gaveUp = 0;
  for (let s = 0; s < rounds; s++) {
    const rng = createRng('human', s);
    const world = rng.pick(u.worlds);
    const clues = rng.shuffle(trueClues(u, world)).slice(0, 4 + rng.int(24)).map((e, i) => toClue(e, `h${i}`));
    const h = solveLikeHuman(PACK_, clues);
    const exact = solve(u, clues);
    const key = { culprit: 'culpritId', motive: 'motiveId', weapon: 'weaponId', crimeRoom: 'crimeRoomId' } as const;
    for (const f of ANSWER_FIELDS) if (h.answers[f] !== null) assert.ok(exact.answers.every((a) => a[key[f]] === h.answers[f]), `${s} ${f}`);
    if (h.solved) { solved++; assert.equal(exact.answers.length, 1); assert.ok(checkProof(u, clues, h.steps).ok); }
    else if (exact.answers.length === 1) gaveUp++;
    else partial++;
  }
  assert.ok(solved > 50 && partial > 50, `${solved}/${partial}/${gaveUp}`);
});

test('D02 證明檢查器會擋下錯誤的證明', () => {
  const good = solveLikeHuman(PACK, SECTION_10_CLUES).steps;
  const codeOf = (edit: (s: ProofStep[]) => void, clues: readonly Clue[] = SECTION_10_CLUES): string => {
    const s = structuredClone(good); edit(s);
    const r = checkProof(u, clues, s);
    return r.ok ? 'OK' : r.error.code;
  };
  assert.equal(codeOf(() => {}), 'OK');
  assert.equal(codeOf((s) => { (s[0] as ProofStep).derivedFacts.push({ op: 'NOT', field: 'culprit', value: 'A' }); }), 'UNSOUND_STEP', '偷塞沒有根據的結論');
  assert.equal(codeOf((s) => { (s.at(-1) as ProofStep).inputClueIds = []; }), 'UNSOUND_STEP', '拿掉必要線索');
  assert.equal(codeOf((s) => { (s.at(-1) as ProofStep).depth++; }), 'WRONG_DEPTH');
  assert.equal(codeOf((s) => { (s[0] as ProofStep).premiseStepIds = ['s9']; }), 'UNKNOWN_STEP', '循環或倒置');
  assert.equal(codeOf((s) => { (s[0] as ProofStep).inputClueIds.push('zz'); }), 'UNKNOWN_CLUE');
  assert.equal(codeOf((s) => { s.splice(s.findIndex((x) => x.derivedFacts.some((f) => f.op === 'IS' && f.field === 'weapon')), 1); }), 'MISSING_FIELD');
  assert.equal(codeOf(() => {}, SECTION_10_CLUES.slice(0, -1)), 'UNKNOWN_CLUE');
});

test('D02 第 10 節案例：人類推理得到與規格相同的答案，深度為手算值', () => {
  const h = solveLikeHuman(PACK, SECTION_10_CLUES);
  assert.deepEqual(h.answers, { culprit: 'B', motive: 'reputation', weapon: 'W2', crimeRoom: 'S' });
  assert.deepEqual(h.fieldDepths, { culprit: 2, motive: 3, weapon: 1, crimeRoom: 1 });
  assert.deepEqual([h.proofDepth, h.spatialDepth], [3, 1]);
});

test('D02 跨變數的「或」：另一分支被推翻後，剩餘分支成立', () => {
  const raw = (id: string, predicate: Predicate): Clue => ({ id, templateId: 'x', templateVersion: '1', params: {}, predicate, topics: [], cost: 1 });
  const clues = [
    raw('a', { op: 'OR', children: [{ op: 'WEAPON_IS', weapon: 'W1' }, { op: 'AT', person: 'A', room: 'H' }] }),
    raw('b', { op: 'NOT', child: { op: 'AT', person: 'A', room: 'H' } }),
    raw('c', { op: 'AND', children: [{ op: 'PAIR_IS', person: 'B', motive: 'debt' }, { op: 'CRIME_ROOM_IS', room: 'S' }] }),
  ];
  const h = solveLikeHuman(PACK, clues);
  assert.deepEqual(h.answers, { culprit: 'B', motive: 'debt', weapon: 'W1', crimeRoom: 'S' });
  assert.ok(checkProof(u, clues, h.steps).ok);
});

test('D03 最少張數與最低費用：和逐一列舉的獨立計算一致', () => {
  const brute = (clues: readonly Clue[]) => {
    let count = Infinity; let cost = Infinity; let countSubsets = 0;
    for (let s = 0; s < 1 << clues.length; s++) {
      const part = clues.filter((_, i) => (s >> i) & 1);
      if (solveFromPack(PACK, part).answerKeys.length !== 1) continue;
      cost = Math.min(cost, part.reduce((n, c) => n + c.cost, 0));
      if (part.length < count) { count = part.length; countSubsets = 1; } else if (part.length === count) countSubsets++;
    }
    return { count, cost, countSubsets };
  };
  const known = minimumProof(u, SECTION_10_CLUES);
  assert.ok(known.status === 'computed');
  assert.deepEqual([known.subsetsChecked, known.minClueCount, known.minCost], [128, 7, 12]);
  assert.deepEqual(brute(SECTION_10_CLUES), { count: 7, cost: 12, countSubsets: 1 });
  // 最少張數與最低費用的組合可以不同：一張 3 點的案發地點，或三張 1 點的「不是」
  const tricky = [
    ...SECTION_10_CLUES.filter((c) => c.id !== 'c4'),
    makeClue(PACK, 'n1', 'crime_room_not', { room: 'L' }), makeClue(PACK, 'n2', 'crime_room_not', { room: 'G' }),
    makeClue(PACK, 'n3', 'crime_room_not', { room: 'H' }), makeClue(PACK, 'k', 'crime_room_is', { room: 'S' }),
  ].slice(0, 10);
  const t = minimumProof(u, tricky);
  assert.ok(t.status === 'computed');
  assert.deepEqual({ count: t.minClueCount, cost: t.minCost, countSubsets: t.minClueSubsetCount }, brute(tricky));
});

test('D03 快速的最少張數搜尋，和全子集枚舉、線索池搜尋結果相同（兩個規則版本）', () => {
  for (const pack of [PACK, MIST_HARBOR_2_0]) {
    const v = buildUniverse(pack);
    let compared = 0;
    for (let s = 0; s < 400; s++) {
      const rng = createRng('min', pack.version, s);
      const k = rng.int(v.worlds.length);
      const entries = rng.shuffle(trueClues(v, v.worlds[k] as never)).slice(0, 8 + rng.int(5));
      const clues = entries.map((e, i) => toClue(e, `m${i}`));
      const full = minimumProof(v, clues);
      const quick = minimumClueCount(v, entries.map((e) => e.mask));
      assert.equal(quick, full.status === 'computed' ? full.minClueCount : null);
      if (full.status === 'computed' && compared++ < 5) assert.equal(poolMinimumClues(v, entries.map((e) => e.mask), k, 12)?.count, quick);
    }
    assert.ok(compared > 5);
  }
});

test('D03 超過枚舉上限或沒有唯一解時，明確回報未求得', () => {
  const many = clueCatalog(u).slice(0, 13).map((e, i) => toClue(e, `m${i}`));
  assert.equal(minimumProof(u, many).status, 'not-computed');
  assert.equal(minimumProof(u, SECTION_10_CLUES.slice(0, 3)).status, 'not-computed');
  const r = judgeDifficulty(rateDeck(u, SECTION_10_CLUES.slice(0, 3)), 'easy');
  assert.equal(r[0]?.code, 'MINIMUM_NOT_COMPUTED');
});
