/** 匯出交換線索的發牌結果，給獨立複核程式用：node tools/export-tables.ts [每種設定的局數] [世界包 ID] > out/tables.jsonl（含答案，不可公開） */
import { BUILT_IN_PACKS, DEFAULT_PACK } from '../engine/world/packs/index.ts';
import { DIFFICULTIES } from '../engine/types.ts';
import { generateTable } from '../engine/generator/table.ts';

const count = Number(process.argv[2] ?? 100);
const P = BUILT_IN_PACKS.find((p) => p.id === process.argv[3]) ?? DEFAULT_PACK;
for (const difficulty of DIFFICULTIES) for (const players of [2, 3, 4, 5, 6]) for (let i = 0; i < count; i++) {
  const r = generateTable({ packId: P.id, packVersion: P.version, seed: `export-${i}`, difficulty, maxAttempts: 500 }, players);
  if (!r.ok) throw new Error(`${difficulty} ${players} ${i}：${r.error.message}`);
  const { case: c, deal } = r.value;
  console.log(JSON.stringify({ packId: c.packId, rulesetVersion: c.rulesetVersion, difficulty, truth: c.truth, world: c.world, clues: deal.clues, hands: deal.hands, archive: deal.archive }));
}
