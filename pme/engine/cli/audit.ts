import { readFileSync } from 'node:fs';
import type { PrivateCase } from '../types.ts';
import { findPack } from '../world/packs/index.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { validateCase } from '../validation/validate-case.ts';
import { generateCase } from '../generator/case.ts';
import { solve, solveTrace } from '../solver/exact.ts';
import { solveLikeHuman } from '../solver/human.ts';
import { checkProof } from '../solver/proof.ts';
import { explainProof } from '../solver/explain.ts';
import { canonicalHash } from '../util/canonical-json.ts';
import { SECTION_10_CLUES, SECTION_10_PACK, SECTION_10_TRACE } from '../fixtures/section-10.ts';
import { renderClue } from '../clues/render.ts';
import { parseArgs, text, UsageError } from './args.ts';
import { presentCase } from './present.ts';

export const AUDIT_HELP = `audit：稽核既有案件
  audit <檔案…>        .private.json（單案）或 .jsonl（批次案件庫）；重新驗證，並用原種子重跑比對
  --no-replay          不重跑生成
  --show               單案時顯示完整內容與推理過程（含答案）
  audit --fixture section-10   稽核規格書第 10 節的固定案例`;

function auditFixture(name: string): number {
  if (name !== 'section-10') throw new UsageError(`沒有固定案例 ${name}（可用：section-10）`);
  const u = buildUniverse(SECTION_10_PACK);
  const trace = solveTrace(u, SECTION_10_CLUES);
  let good = true;
  trace.forEach((t, i) => {
    const want = SECTION_10_TRACE[i] as readonly [number, number];
    const match = t.worlds === want[0] && t.answers === want[1];
    good &&= match;
    const clue = SECTION_10_CLUES[i - 1];
    console.log(`${match ? '相符' : '不符'}　${t.worlds}/${t.answers}（規格 ${want.join('/')}）　${clue ? renderClue(clue, SECTION_10_PACK) : '沒有線索'}`);
  });
  const human = solveLikeHuman(SECTION_10_PACK, SECTION_10_CLUES);
  const proof = checkProof(u, SECTION_10_CLUES, human.steps);
  for (const [i, s] of explainProof(human.steps, SECTION_10_CLUES, SECTION_10_PACK).entries()) console.log(`${i + 1}. 〔第 ${s.depth} 層〕${s.because.join('、')} → ${s.conclusion}`);
  console.log(`推理證明：${proof.ok ? '每一步都通過精確求解器檢查' : proof.error.message}；唯一答案：${JSON.stringify(solve(u, SECTION_10_CLUES).answers)}`);
  return good && proof.ok ? 0 : 1;
}

export function runAudit(argv: readonly string[]): number {
  const a = parseArgs(argv, ['fixture', 'no-replay', 'show']);
  const fixture = text(a, 'fixture');
  if (fixture !== undefined) return auditFixture(fixture);
  if (a.positional.length === 0) throw new UsageError('請指定要稽核的檔案，或使用 --fixture section-10');
  let total = 0;
  let failed = 0;
  const signatures = new Map<string, string>();
  for (const file of a.positional) {
    const raw = readFileSync(file, 'utf8');
    let rows: unknown[];
    try {
      rows = file.endsWith('.jsonl') ? raw.split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l)) : [JSON.parse(raw)];
    } catch (e) {
      console.error(`${file}：不是合法的 JSON（${(e as Error).message}）`);
      return 1;
    }
    for (const [i, row] of rows.entries()) {
      total++;
      const c = ((row as { case?: unknown })?.case ?? row) as PrivateCase;
      const label = `${file}${rows.length > 1 ? ` 第 ${i + 1} 筆` : ''}`;
      const pack = findPack(c?.packId, c?.packVersion);
      if (!pack) { failed++; console.error(`不通過　${label}：找不到世界包 ${String(c?.packId)}@${String(c?.packVersion)}`); continue; }
      const v = validateCase(c, pack);
      if (!v.ok) { failed++; console.error(`不通過　${label}`); for (const e of v.error) console.error(`  ${e.code} ${e.path ?? ''} ${e.message}`); continue; }
      const twin = signatures.get(c.signatures.case);
      if (twin !== undefined) { failed++; console.error(`不通過　${label}：與 ${twin} 重複`); continue; }
      signatures.set(c.signatures.case, label);
      if (!a.flags.has('no-replay')) {
        const again = generateCase({ packId: c.packId, packVersion: c.packVersion, seed: c.seed, difficulty: c.difficulty, maxAttempts: c.attempt });
        if (!again.ok || canonicalHash(again.value) !== canonicalHash(c)) { failed++; console.error(`不通過　${label}：用原種子重跑得到不同案件`); continue; }
      }
      if (rows.length === 1 && a.positional.length === 1) {
        console.log(`通過　${label}`);
        for (const x of [...v.value.checks, ...(a.flags.has('no-replay') ? [] : ['原種子重跑結果完全相同'])]) console.log(`  ✓ ${x}`);
        if (a.flags.has('show')) console.log(`\n【私有內容：含答案】\n${presentCase(c, pack, 'zh-Hant', { rules: true })}`);
      }
    }
  }
  console.log(`稽核 ${total} 案，通過 ${total - failed}，不通過 ${failed}`);
  return failed === 0 && total > 0 ? 0 : 1;
}
