// 命令列工具：結束代碼、檔案標記、稽核能抓到竄改
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const main = join(import.meta.dirname, '../cli/main.ts');
const dir = mkdtempSync(join(tmpdir(), 'pme-'));
const run = (...args: string[]) => { const r = spawnSync(process.execPath, [main, ...args], { encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };

test('generate：私有檔有標記與權限限制，公開檔不含答案', () => {
  const priv = join(dir, 'a.private.json');
  const pub = join(dir, 'a.json');
  const r = run('generate', '--difficulty', 'normal', '--seed', 'cli-seed', '--out', priv, '--public-out', pub, '--quiet');
  assert.equal(r.code, 0, r.err);
  assert.ok(!r.out.includes('兇手'));
  const c = JSON.parse(readFileSync(priv, 'utf8'));
  assert.equal(c.visibility, 'PRIVATE');
  if (process.platform !== 'win32') assert.equal(statSync(priv).mode & 0o077, 0);
  const p = readFileSync(pub, 'utf8');
  assert.ok(!p.includes('cli-seed') && !p.includes('culpritId') && !p.includes('predicate'));
  assert.equal(run('audit', priv).code, 0);
  c.truth.weaponId = c.truth.weaponId === 'O1' ? 'O2' : 'O1';
  const bad = join(dir, 'b.private.json');
  writeFileSync(bad, JSON.stringify(c));
  assert.equal(run('audit', bad).code, 1);
});

test('generate 失敗與用法錯誤的結束代碼；失敗時不寫出檔案', () => {
  const out = join(dir, 'none.private.json');
  const r = run('generate', '--difficulty', 'easy', '--pack-version', '1.0.0', '--seed', 'x', '--max-attempts', '5', '--out', out);
  assert.equal(r.code, 1);
  assert.match(r.err, /GENERATION_EXHAUSTED/);
  assert.ok(!existsSync(out));
  for (const args of [['generate'], ['generate', '--difficulty', 'nope'], ['generate', '--difficulty', 'hard', '--out', join(dir, 'public.json')], ['nope'], ['audit'], ['generate', '--wat'], ['batch', '--count', '0']]) {
    assert.equal(run(...args).code, 2, args.join(' '));
  }
  assert.equal(run('help').code, 0);
});

test('batch：保留失敗紀錄，未達標時結束代碼非零；輸出的案件庫可稽核', () => {
  const out = join(dir, 'batch');
  const r = run('batch', '--count', '3', '--pack-version', '1.0.0', '--max-attempts', '30', '--out-dir', out);
  assert.equal(r.code, 1, '簡單級在舊世界包不可達，必須回報失敗');
  const failures = readFileSync(join(out, 'failures.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(failures.length, 3);
  assert.ok(failures.every((f) => f.difficulty === 'easy' && f.error.code === 'GENERATION_EXHAUSTED'));
  const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
  assert.deepEqual([report.overall.requested, report.overall.succeeded, report.overall.failed, report.passed], [9, 6, 3, false]);
  assert.ok(!JSON.stringify(report).includes('culpritId'));
  const audit = run('audit', join(out, 'cases.private.jsonl'));
  assert.equal(audit.code, 0, audit.err);
  assert.match(audit.out, /稽核 6 案，通過 6/);
});

test('audit --fixture section-10 與規格逐步吻合', () => {
  const r = run('audit', '--fixture', 'section-10');
  assert.equal(r.code, 0);
  assert.equal(r.out.match(/^相符/gm)?.length, 8);
});
