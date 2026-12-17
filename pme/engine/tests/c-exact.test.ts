// S01–S04：精確求解器
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Clue, Predicate } from '../types.ts';
import { MIST_HARBOR_1_0 as PACK, MIST_HARBOR_2_0 } from '../world/packs/mist-harbor.ts';
import { buildUniverse, truthKey } from '../world/enumerate.ts';
import { solve, solveByFiltering, solveFromPack, solveTrace } from '../solver/exact.ts';
import { clueCatalog, makeClue, toClue } from '../clues/pool.ts';
import { createRng } from '../random/seeded-rng.ts';
import { SECTION_10_CLUES, SECTION_10_TRACE, SECTION_10_WORLD } from '../fixtures/section-10.ts';

const u = buildUniverse(PACK);
const raw = (predicate: Predicate) => ({ predicate });

test('S01 第 10 節案例每一步的世界數與答案數完全吻合，最後答案正確', () => {
  assert.deepEqual(solveTrace(u, SECTION_10_CLUES).map((x) => [x.worlds, x.answers]), SECTION_10_TRACE.map((x) => [...x]));
  for (let i = 0; i <= SECTION_10_CLUES.length; i++) {
    const r = solveFromPack(PACK, SECTION_10_CLUES.slice(0, i));
    assert.deepEqual([r.worlds, r.answerKeys.length], [...(SECTION_10_TRACE[i] as readonly number[])]);
  }
  assert.deepEqual(solve(u, SECTION_10_CLUES).answers, [SECTION_10_WORLD.truth]);
});

test('S02 矛盾、唯一、多解，以及背景多解但答案唯一', () => {
  const contradiction = solve(u, [raw({ op: 'CULPRIT_IS', person: 'A' }), raw({ op: 'CULPRIT_IS', person: 'B' })]);
  assert.deepEqual([contradiction.possibleWorldCount, contradiction.answers.length], [0, 0]);
  const many = solve(u, [makeClue(PACK, 'x', 'crime_room_is', { room: 'S' })]);
  assert.equal(many.answers.length, 24);
  const background = solve(u, [raw({ op: 'PAIR_IS', person: 'B', motive: 'reputation' }), raw({ op: 'WEAPON_IS', weapon: 'W2' }), raw({ op: 'CRIME_ROOM_IS', room: 'S' })]);
  assert.equal(background.possibleWorldCount, 6, '其他三人位置仍不確定');
  assert.equal(background.answers.length, 1, '但四欄答案唯一');
  const none = solve(u, []);
  assert.deepEqual([none.possibleWorldCount, none.answers.length], [576, 96]);
});

const randomClues = (seed: number): Clue[] => {
  const rng = createRng('test-clues', seed);
  return rng.shuffle(clueCatalog(u)).slice(0, rng.int(9)).map((e, i) => toClue(e, `r${i}`));
};

test('S03 順序與重複不改變解；增加線索不會增加候選', () => {
  for (let s = 0; s < 300; s++) {
    const clues = randomClues(s);
    const base = solve(u, clues);
    const rng = createRng('order', s);
    assert.deepEqual(solve(u, rng.shuffle(clues)), base);
    assert.deepEqual(solve(u, [...clues, ...clues]), base);
    const trace = solveTrace(u, clues);
    for (let i = 1; i < trace.length; i++) {
      assert.ok((trace[i]?.worlds ?? 0) <= (trace[i - 1]?.worlds ?? 0));
      assert.ok((trace[i]?.answers ?? 0) <= (trace[i - 1]?.answers ?? 0));
    }
    const prefix = new Set(solve(u, clues.slice(0, -1)).remainingWorldIds);
    assert.ok(base.remainingWorldIds.every((w) => prefix.has(w)));
  }
});

test('S04 規則 v2：三個求解器結果完全相等（300 組隨機線索）', () => {
  const v = buildUniverse(MIST_HARBOR_2_0);
  for (let s = 0; s < 300; s++) {
    const rng = createRng('v2-clues', s);
    const clues = rng.shuffle(clueCatalog(v)).slice(0, rng.int(9)).map((e, i) => toClue(e, `r${i}`));
    const fast = solve(v, clues);
    assert.deepEqual(fast, solveByFiltering(v, clues));
    const independent = solveFromPack(MIST_HARBOR_2_0, clues);
    assert.equal(independent.worlds, fast.possibleWorldCount);
    assert.deepEqual(independent.answerKeys, fast.answers.map(truthKey));
  }
});

test('S04 遮罩求解器與兩個獨立的暴力枚舉結果完全相等（1,000 組隨機線索，含矛盾組）', () => {
  let contradictions = 0;
  for (let s = 0; s < 1000; s++) {
    const clues = randomClues(s);
    const fast = solve(u, clues);
    assert.deepEqual(fast, solveByFiltering(u, clues));
    const independent = solveFromPack(PACK, clues);
    assert.equal(independent.worlds, fast.possibleWorldCount);
    assert.deepEqual(independent.answerKeys, fast.answers.map(truthKey));
    if (fast.possibleWorldCount === 0) contradictions++;
  }
  assert.ok(contradictions > 10, '隨機組合必須涵蓋矛盾情形');
});
