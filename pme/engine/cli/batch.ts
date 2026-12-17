import { mkdirSync, writeFileSync } from 'node:fs';
import { arch, cpus, platform, release } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import type { Difficulty, PrivateCase } from '../types.ts';
import { DIFFICULTIES } from '../types.ts';
import { ENGINE_VERSION } from '../versions.ts';
import { buildUniverse } from '../world/enumerate.ts';
import { DEFAULT_MAX_ATTEMPTS, generateCase } from '../generator/case.ts';
import type { GenerationError } from '../generator/case.ts';
import { CaseLibrary } from '../store/case-library.ts';
import { toPublicCase } from '../serialization/public-case.ts';
import { inspectSideChannels } from '../validation/side-channel.ts';
import type { SideChannelReport } from '../validation/side-channel.ts';
import { difficultyOf, integer, packOf, parseArgs, percent, text } from './args.ts';

export const BATCH_HELP = `batch：批次產生、驗證、入庫並統計
  --count <數量>                 每級數量，預設 1000
  --difficulties easy,normal,hard
  --seed-prefix <字串>           預設 acceptance
  --pack <id> --pack-version <版本>
  --max-attempts <次數>          預設 ${DEFAULT_MAX_ATTEMPTS}
  --out-dir <資料夾>             寫出 cases.private.jsonl、failures.jsonl、report.json
  有任何一筆失敗、或未達規格 B02／B03 目標時，結束代碼為 1`;

/** 規格書第 13 節的批次目標 */
export const BATCH_TARGETS = { successRate: 0.95, signaturesPerLevel: 100, answerCoverage: 80, p95Ms: 2000 } as const;

interface LevelReport {
  requested: number;
  succeeded: number;
  failed: number;
  successRate: number;
  distinctCaseSignatures: number;
  distinctAnswers: number;
  duplicates: number;
  timeMs: { p50: number; p95: number; max: number };
  attempts: { p50: number; p95: number; max: number } | null;
  failureReasons: Record<string, number>;
  minClueCount: Record<string, number>;
  proofDepth: Record<string, number>;
  spatialDepth: Record<string, number>;
  cardCount: Record<string, number>;
  irreducibleRoutes: { p50: number; max: number } | null;
  sideChannel: SideChannelReport | null;
}
export interface BatchReport {
  engineVersion: string;
  pack: string;
  seedPrefix: string;
  maxAttempts: number;
  environment: { node: string; os: string; cpu: string; cores: number };
  levels: Partial<Record<Difficulty, LevelReport>>;
  overall: { requested: number; succeeded: number; failed: number; distinctAnswers: number; possibleAnswers: number; peakMemoryMb: number; totalSeconds: number };
  targets: { name: string; target: string; actual: string; met: boolean }[];
  passed: boolean;
}

const quantile = (sorted: readonly number[], q: number): number => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * q) - 1))] as number;
const spread = (xs: readonly number[]) => { const s = [...xs].sort((a, b) => a - b); return { p50: quantile(s, 0.5), p95: quantile(s, 0.95), max: s[s.length - 1] as number }; };
const tally = (xs: readonly (number | string | null)[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const x of xs) out[String(x)] = (out[String(x)] ?? 0) + 1;
  return out;
};

export function runBatch(argv: readonly string[]): number {
  const a = parseArgs(argv, ['count', 'difficulties', 'seed-prefix', 'pack', 'pack-version', 'max-attempts', 'out-dir']);
  const pack = packOf(a);
  const count = integer(a, 'count', 1000, 1, 1_000_000);
  const maxAttempts = integer(a, 'max-attempts', DEFAULT_MAX_ATTEMPTS, 1, 1_000_000);
  const prefix = text(a, 'seed-prefix') ?? 'acceptance';
  const levels = (text(a, 'difficulties') ?? DIFFICULTIES.join(',')).split(',').map(difficultyOf);
  const outDir = text(a, 'out-dir');
  const started = performance.now();
  const library = new CaseLibrary();
  const failures: { difficulty: Difficulty; seed: string; error: GenerationError }[] = [];
  const answers = new Set<string>();
  const report: BatchReport['levels'] = {};
  let processed = 0;
  let succeeded = 0;

  for (const difficulty of levels) {
    const times: number[] = [];
    const good: PrivateCase[] = [];
    const reasons: Record<string, number> = {};
    let duplicates = 0;
    for (let i = 1; i <= count; i++) {
      const seed = `${prefix}-${String(i).padStart(4, '0')}`;
      const t = performance.now();
      const r = generateCase({ packId: pack.id, packVersion: pack.version, seed, difficulty, maxAttempts });
      times.push(performance.now() - t);
      processed++;
      if (!r.ok) {
        failures.push({ difficulty, seed, error: r.error });
        for (const [k, n] of Object.entries(r.error.reasons)) reasons[k] = (reasons[k] ?? 0) + n;
        continue;
      }
      const published = library.publish(r.value);
      if (!published.ok) {
        if (published.error.code === 'DUPLICATE_SIGNATURE') { duplicates++; good.push(r.value); continue; }
        // 生成器聲稱成功卻過不了入庫驗證：這是引擎錯誤，立刻停止
        throw new Error(`入庫失敗 ${seed}：${published.error.code} ${published.error.message}`);
      }
      good.push(r.value);
    }
    succeeded += good.length;
    for (const c of good) answers.add(c.signatures.answer);
    report[difficulty] = {
      requested: count,
      succeeded: good.length,
      failed: count - good.length,
      successRate: good.length / count,
      distinctCaseSignatures: new Set(good.map((c) => c.signatures.case)).size,
      distinctAnswers: new Set(good.map((c) => c.signatures.answer)).size,
      duplicates,
      timeMs: spread(times),
      attempts: good.length > 0 ? spread(good.map((c) => c.attempt)) : null,
      failureReasons: reasons,
      minClueCount: tally(good.map((c) => (c.report.minimum.status === 'computed' ? c.report.minimum.minClueCount : null))),
      proofDepth: tally(good.map((c) => c.report.metrics.proofDepth)),
      spatialDepth: tally(good.map((c) => c.report.metrics.spatialDepth)),
      cardCount: tally(good.map((c) => c.deck.length)),
      irreducibleRoutes: good.length > 0 ? (({ p50, max }) => ({ p50, max }))(spread(good.map((c) => (c.report.minimum.status === 'computed' ? c.report.minimum.irreducibleSubsetCount : 0)))) : null,
      sideChannel: good.length >= 50 ? inspectSideChannels(good.map((c) => ({ public: toPublicCase(c, pack), truth: c.truth })), { seed: difficulty }) : null,
    };
    console.error(`${difficulty}：${good.length}/${count} 成功`);
  }

  const targets: BatchReport['targets'] = [];
  const target = (name: string, want: string, actual: string, met: boolean): void => { targets.push({ name, target: want, actual, met }); };
  for (const d of levels) {
    const r = report[d] as LevelReport;
    target(`${d} 成功率`, `≥${percent(BATCH_TARGETS.successRate, 0)}`, percent(r.successRate), r.successRate >= BATCH_TARGETS.successRate);
    target(`${d} 不同案件數`, `≥${BATCH_TARGETS.signaturesPerLevel}`, String(r.distinctCaseSignatures), r.distinctCaseSignatures >= BATCH_TARGETS.signaturesPerLevel);
    target(`${d} 單案時間 p95`, `≤${BATCH_TARGETS.p95Ms} ms`, r.succeeded > 0 ? `${r.timeMs.p95.toFixed(1)} ms` : '沒有成功案件，不適用', r.succeeded > 0 && r.timeMs.p95 <= BATCH_TARGETS.p95Ms);
  }
  const possibleAnswers = buildUniverse(pack).answers.length;
  target('整體答案覆蓋', `≥${BATCH_TARGETS.answerCoverage}/${possibleAnswers}`, `${answers.size}/${possibleAnswers}`, answers.size >= BATCH_TARGETS.answerCoverage);
  const full: BatchReport = {
    engineVersion: ENGINE_VERSION,
    pack: `${pack.id}@${pack.version}`,
    seedPrefix: prefix,
    maxAttempts,
    environment: { node: process.version, os: `${platform()} ${release()} ${arch()}`, cpu: cpus()[0]?.model ?? '未知', cores: cpus().length },
    levels: report,
    overall: {
      requested: processed, succeeded, failed: failures.length, distinctAnswers: answers.size, possibleAnswers,
      peakMemoryMb: Math.round(process.resourceUsage().maxRSS / 1024), totalSeconds: Math.round((performance.now() - started) / 100) / 10,
    },
    targets,
    passed: failures.length === 0 && targets.every((t) => t.met),
  };
  if (outDir !== undefined) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'cases.private.jsonl'), library.toJsonl(), { mode: 0o600 });
    writeFileSync(join(outDir, 'failures.jsonl'), failures.map((f) => `${JSON.stringify(f)}\n`).join(''));
    writeFileSync(join(outDir, 'report.json'), `${JSON.stringify(full, null, 2)}\n`);
  }
  console.log(`\n${full.pack}　引擎 ${full.engineVersion}　共 ${processed} 次請求，成功 ${succeeded}，失敗 ${failures.length}，歷時 ${full.overall.totalSeconds} 秒，峰值記憶體 ${full.overall.peakMemoryMb} MB`);
  for (const t of targets) console.log(`${t.met ? '達標' : '未達'}　${t.name}：${t.actual}（目標 ${t.target}）`);
  for (const d of levels) {
    const s = (report[d] as LevelReport).sideChannel;
    if (s) console.log(`側信道　${d}：${s.testsRun} 項檢定，可疑 ${s.suspicious.length} 項，最高 z＝${s.strongest.zScore.toFixed(1)}（${s.strongest.field} × ${s.strongest.feature}）`);
  }
  return full.passed ? 0 : 1;
}
