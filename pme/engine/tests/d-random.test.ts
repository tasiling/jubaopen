// 雜湊與亂數的固定向量：任何改動都會讓既有種子失效，必須升版
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256Hex } from '../util/sha256.ts';
import { canonicalJson } from '../util/canonical-json.ts';
import { createRng } from '../random/seeded-rng.ts';

test('SHA-256 與 Node 內建實作一致（含中文、表情符號、跨區塊長度）', () => {
  const samples = ['', 'abc', '霧港宅邸', '🕯️推理', ...Array.from({ length: 200 }, (_, i) => 'x'.repeat(i))];
  for (const s of samples) assert.equal(sha256Hex(s), createHash('sha256').update(s, 'utf8').digest('hex'), s);
});

test('標準化 JSON：鍵順序無關，拒絕不可序列化的值', () => {
  assert.equal(canonicalJson({ b: [1, { d: 2, c: null }], a: '字' }), '{"a":"字","b":[1,{"c":null,"d":2}]}');
  assert.equal(canonicalJson({ a: 1, b: undefined }), '{"a":1}');
  assert.throws(() => canonicalJson(Number.NaN));
  assert.throws(() => canonicalJson(() => 1));
});

test('亂數固定向量、參數邊界不混淆、分布大致均勻', () => {
  const r = createRng('fixture', 1);
  assert.deepEqual([r.nextUint32(), r.nextUint32(), r.nextUint32(), r.nextUint32()], FIXED);
  assert.notEqual(createRng('a', 'bc').nextUint32(), createRng('ab', 'c').nextUint32());
  const counts = [0, 0, 0, 0, 0, 0, 0];
  const q = createRng('uniform');
  for (let i = 0; i < 70000; i++) { const k = q.int(7); counts[k] = (counts[k] as number) + 1; }
  for (const c of counts) assert.ok(Math.abs(c - 10000) < 400, String(counts));
  const items = [1, 2, 3, 4, 5];
  assert.deepEqual(createRng('s').shuffle(items).sort(), items);
  for (const bad of [0, -1, 1.5]) assert.throws(() => q.int(bad));
  assert.throws(() => q.weighted([0.5]));
  assert.throws(() => q.weighted([0, 0]));
});
const FIXED = [1262332927, 335920505, 919357542, 2330225241];
