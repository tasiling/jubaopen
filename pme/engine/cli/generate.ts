import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { DEFAULT_MAX_ATTEMPTS, generateCase } from '../generator/case.ts';
import { toPublicCase } from '../serialization/public-case.ts';
import { difficultyOf, integer, localeOf, packOf, parseArgs, text, UsageError } from './args.ts';
import { presentCase } from './present.ts';

export const GENERATE_HELP = `generate：產生一個案件
  --difficulty easy|normal|hard   必填
  --seed <字串>                   固定種子；省略時用安全亂數產生
  --pack <id> --pack-version <版本>
  --max-attempts <次數>           預設 ${DEFAULT_MAX_ATTEMPTS}
  --out <檔名.private.json>       寫出私有案件（含答案，副檔名必須是 .private.json）
  --public-out <檔名.json>        寫出可給玩家的公開資料
  --locale zh-Hant|en             公開資料與畫面文字的語系
  --quiet                         不顯示案件內容（避免答案留在終端機紀錄）`;

export function runGenerate(argv: readonly string[]): number {
  const a = parseArgs(argv, ['difficulty', 'seed', 'pack', 'pack-version', 'max-attempts', 'out', 'public-out', 'locale', 'quiet']);
  const pack = packOf(a);
  const locale = localeOf(a);
  const difficulty = difficultyOf(text(a, 'difficulty') ?? '');
  const seed = text(a, 'seed') ?? randomBytes(32).toString('hex');
  const out = text(a, 'out');
  if (out !== undefined && !out.endsWith('.private.json')) throw new UsageError('私有案件的檔名必須以 .private.json 結尾，避免誤放到公開位置');
  const r = generateCase({ packId: pack.id, packVersion: pack.version, seed, difficulty, maxAttempts: integer(a, 'max-attempts', DEFAULT_MAX_ATTEMPTS, 1, 1_000_000) });
  if (!r.ok) {
    console.error(`產生失敗：${r.error.code}\n${r.error.message}`);
    for (const [k, n] of Object.entries(r.error.reasons)) console.error(`  ${k}：${n} 次`);
    return 1;
  }
  if (out !== undefined) writeFileSync(out, `${JSON.stringify(r.value, null, 2)}\n`, { mode: 0o600 });
  const publicOut = text(a, 'public-out');
  if (publicOut !== undefined) writeFileSync(publicOut, `${JSON.stringify(toPublicCase(r.value, pack, locale), null, 2)}\n`);
  if (a.flags.has('quiet')) console.log(`已產生 ${r.value.id}`);
  else console.log(`【私有內容：含答案】\n${presentCase(r.value, pack, locale, { rules: true })}`);
  return 0;
}
