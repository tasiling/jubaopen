/** 重新產生示範案件與人工抽查表：node tools/make-examples.ts */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Difficulty, PrivateCase, WorldPack } from '../engine/types.ts';
import { DIFFICULTIES } from '../engine/types.ts';
import { BUILT_IN_PACKS, DEFAULT_PACK } from '../engine/world/packs/index.ts';
import { generateCase } from '../engine/generator/case.ts';
import { toPublicCase } from '../engine/serialization/public-case.ts';
import { presentCase } from '../engine/cli/present.ts';
import { renderPublicRules } from '../engine/clues/render.ts';

const root = join(import.meta.dirname, '..');
mkdirSync(join(root, 'examples'), { recursive: true });
const LEVEL: Record<Difficulty, string> = { easy: '簡單', normal: '普通', hard: '困難' };
const TESTIMONY = BUILT_IN_PACKS.find((p) => p.id === 'mist-harbor-testimony') as WorldPack;
const TRAIN = BUILT_IN_PACKS.find((p) => p.id === 'night-train-testimony') as WorldPack;
const HELPER = BUILT_IN_PACKS.find((p) => p.id === 'mist-harbor-testimony-accomplice') as WorldPack;
const make = (pack: WorldPack, d: Difficulty, seed: string): PrivateCase => {
  const r = generateCase({ packId: pack.id, packVersion: pack.version, seed, difficulty: d, maxAttempts: 500 });
  if (!r.ok) throw new Error(`${pack.id} ${d} ${seed}：${r.error.message}`);
  return r.value;
};
const rulesOf = (pack: WorldPack): string => renderPublicRules(pack).map((r) => `- ${r}`).join('\n');

// 三種難度各一案，另外加證詞、夜行列車、共犯各一案
const demos: [string, string, WorldPack, Difficulty][] = [
  ['easy', '霧港宅邸，簡單', DEFAULT_PACK, 'easy'], ['normal', '霧港宅邸，普通', DEFAULT_PACK, 'normal'], ['hard', '霧港宅邸，困難', DEFAULT_PACK, 'hard'],
  ['testimony', '霧港宅邸・證詞，簡單', TESTIMONY, 'easy'], ['train', '夜行列車・證詞，普通', TRAIN, 'normal'], ['accomplice', '霧港宅邸・證詞・共犯，普通', HELPER, 'normal'],
];
const demo = ['# 示範案件（含答案）\n'];
for (const [name, title, pack, d] of demos) {
  const c = make(pack, d, `demo-${name}`);
  writeFileSync(join(root, `examples/demo-${name}.private.json`), `${JSON.stringify(c, null, 2)}\n`);
  writeFileSync(join(root, `examples/demo-${name}.public.json`), `${JSON.stringify(toPublicCase(c, pack), null, 2)}\n`);
  demo.push(`## ${title}\n\n公開規則：\n\n${rulesOf(pack)}\n\n${presentCase(c, pack)}\n`);
}
writeFileSync(join(root, 'examples/示範案件.md'), demo.join('\n'));

const review = ['# 人工抽查表（含答案）\n\n規格書第 13 節要求每級抽查 10 案，由真人檢查；證詞、夜行列車、共犯另外各抽 9 案。**這份表尚未有人填寫**，在完成之前，難度名稱都算暫定。\n\n每案請看三件事：文字是否清楚、能不能只靠公開規則與線索推理、推理有沒有趣味。\n'];
let total = 0;
for (const [scene, pack, each] of [['霧港宅邸', DEFAULT_PACK, 10], ['霧港宅邸・證詞', TESTIMONY, 3], ['夜行列車・證詞', TRAIN, 3], ['霧港宅邸・證詞・共犯', HELPER, 3]] as [string, WorldPack, number][]) {
  review.push(`# ${scene}\n\n公開規則：\n\n${rulesOf(pack)}\n`);
  for (const d of DIFFICULTIES) for (let i = 1; i <= each; i++) {
    const c = make(pack, d, `review-${String(i).padStart(2, '0')}`);
    total++;
    review.push(`## ${scene}　${LEVEL[d]}　第 ${i} 案\n\n${presentCase(c, pack)}\n\n- [ ] 文字清楚\n- [ ] 只靠公開規則與線索就能推理\n- [ ] 有推理趣味\n- 備註：\n`);
  }
}
writeFileSync(join(root, 'reports/人工抽查表.md'), review.join('\n'));
console.log(`完成：示範 ${demos.length} 案，抽查 ${total} 案`);
