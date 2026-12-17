#!/usr/bin/env node
import { AUDIT_HELP, runAudit } from './audit.ts';
import { BATCH_HELP, runBatch } from './batch.ts';
import { FEASIBILITY_HELP, runFeasibility } from './feasibility.ts';
import { GENERATE_HELP, runGenerate } from './generate.ts';
import { UsageError } from './args.ts';

const commands: Record<string, (argv: readonly string[]) => number> = {
  generate: runGenerate, batch: runBatch, audit: runAudit, feasibility: runFeasibility,
};
const HELP = ['PME 案件引擎命令列工具', '', GENERATE_HELP, '', BATCH_HELP, '', AUDIT_HELP, '', FEASIBILITY_HELP, '', '結束代碼：0 成功，1 產生／驗證／目標未達，2 用法錯誤'].join('\n');

const [name, ...rest] = process.argv.slice(2);
try {
  if (name === undefined || name === 'help' || name === '--help' || rest.includes('--help')) console.log(HELP);
  else if (!Object.hasOwn(commands, name)) throw new UsageError(`沒有指令 ${name}`);
  else process.exitCode = (commands[name] as (argv: readonly string[]) => number)(rest);
} catch (e) {
  if (e instanceof UsageError) { console.error(`用法錯誤：${e.message}\n輸入 help 查看說明`); process.exitCode = 2; }
  else { console.error(`執行失敗：${(e as Error).message}`); process.exitCode = 1; }
}
