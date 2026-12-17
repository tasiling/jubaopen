import { DIFFICULTIES } from '../types.ts';
import { buildUniverse } from '../world/enumerate.ts';
import type { Universe } from '../world/enumerate.ts';
import { trueClues } from '../clues/pool.ts';
import type { PoolEntry } from '../clues/pool.ts';
import { answerMasks, poolMinimumClues } from '../solver/minimum.ts';
import { DIFFICULTY_THRESHOLDS } from '../difficulty/rate.ts';
import { renderClue } from '../clues/render.ts';
import type { Bitset } from '../util/bitset.ts';
import { packOf, parseArgs } from './args.ts';

export const FEASIBILITY_HELP = `feasibility：檢查難度門檻在數學上是否可達
  對每一個可能的真實世界，用「全部為真的線索」求唯一解最少需要幾張；任何牌組都不可能比這更少
  --pack <id> --pack-version <版本>
  --brute-force        另外逐一列舉所有組合，確認沒有更小的解（較慢）`;

/** 逐一列舉 size 張卡的所有組合，完全不剪枝；回傳唯一解的組合數。 */
function bruteForce(u: Universe, pool: readonly PoolEntry[], worldIndex: number, size: number): { checked: number; unique: number } {
  const answer = answerMasks(u)[u.answerOfWorld[worldIndex] as number] as Bitset;
  const w = u.words;
  const masks = pool.map((e) => e.mask);
  // 只需要看「不屬於正確答案的世界」是否被全部排除
  const stack = Array.from({ length: size + 1 }, () => new Uint32Array(w));
  const all = stack[0] as Uint32Array;
  all.fill(0xffffffff);
  if (u.worlds.length % 32 !== 0) all[w - 1] = (2 ** (u.worlds.length % 32) - 1) >>> 0;
  for (let i = 0; i < w; i++) all[i] = (all[i] as number) & ~(answer[i] as number);
  let checked = 0;
  let unique = 0;
  const go = (from: number, depth: number): void => {
    const cur = stack[depth] as Uint32Array;
    if (depth === size) {
      checked++;
      for (let i = 0; i < w; i++) if (cur[i] !== 0) return;
      unique++;
      return;
    }
    const next = stack[depth + 1] as Uint32Array;
    for (let c = from; c <= masks.length - (size - depth); c++) {
      const m = masks[c] as Bitset;
      for (let i = 0; i < w; i++) next[i] = (cur[i] as number) & (m[i] as number);
      go(c + 1, depth + 1);
    }
  };
  go(0, 0);
  return { checked, unique };
}

export function runFeasibility(argv: readonly string[]): number {
  const a = parseArgs(argv, ['pack', 'pack-version', 'brute-force']);
  const pack = packOf(a);
  const u = buildUniverse(pack);
  const histogram = new Map<number, number>();
  let example = '';
  let lowest = Infinity;
  u.worlds.forEach((world, i) => {
    const pool = trueClues(u, world);
    const r = poolMinimumClues(u, pool.map((e) => e.mask), i, 12);
    const n = r?.count ?? Infinity;
    histogram.set(n, (histogram.get(n) ?? 0) + 1);
    if (n < lowest && r) {
      lowest = n;
      example = r.picks.map((p) => { const e = pool[p] as PoolEntry; return `    - ${renderClue({ templateId: e.template.id, params: e.params }, pack)}`; }).join('\n');
    }
  });
  console.log(`世界包 ${pack.id}@${pack.version}，啟用模板 ${pack.enabledTemplates.length} 種`);
  for (const [n, count] of [...histogram].sort((x, y) => x[0] - y[0])) console.log(`  最少需要 ${n === Infinity ? '（無唯一解）' : `${n} 張`}：${count} 個世界`);
  console.log(`  最少張數的例子：\n${example}`);
  if (a.flags.has('brute-force')) {
    const size = lowest - 1;
    let checked = 0;
    let unique = 0;
    u.worlds.forEach((world, i) => { const r = bruteForce(u, trueClues(u, world), i, size); checked += r.checked; unique += r.unique; });
    console.log(`  逐一列舉所有 ${size} 張組合：${checked.toLocaleString('en-US')} 組，唯一解 ${unique} 組`);
    if (unique !== 0) { console.error('逐一列舉與搜尋結果矛盾'); return 1; }
  }
  let impossible = 0;
  for (const d of DIFFICULTIES) {
    const t = DIFFICULTY_THRESHOLDS.levels[d];
    const reachable = [...histogram].some(([n]) => n <= t.maxClues && n !== Infinity);
    if (!reachable) impossible++;
    console.log(`  ${d}（${t.minClues}–${t.maxClues === Infinity ? '' : t.maxClues} 張）：${reachable ? '張數門檻可達' : `不可達，下界 ${lowest} 張高於上限 ${t.maxClues} 張`}`);
  }
  return impossible === 0 ? 0 : 1;
}
