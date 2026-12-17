import type { Difficulty, Locale, WorldPack } from '../types.ts';
import { DIFFICULTIES, LOCALES } from '../types.ts';
import { BUILT_IN_PACKS, DEFAULT_PACK, findPack } from '../world/packs/index.ts';

export class UsageError extends Error {}

export interface Args { positional: string[]; flags: Map<string, string | true> }
export function parseArgs(argv: readonly string[], allowed: readonly string[]): Args {
  const positional: string[] = [];
  const flags = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (!a.startsWith('--')) { positional.push(a); continue; }
    const eq = a.indexOf('=');
    const name = eq < 0 ? a.slice(2) : a.slice(2, eq);
    if (!allowed.includes(name)) throw new UsageError(`不認得的選項 --${name}（可用：${allowed.map((x) => `--${x}`).join(' ')}）`);
    const next = argv[i + 1];
    if (eq >= 0) flags.set(name, a.slice(eq + 1));
    else if (next !== undefined && !next.startsWith('--')) { flags.set(name, next); i++; }
    else flags.set(name, true);
  }
  return { positional, flags };
}
export function text(a: Args, name: string): string | undefined {
  const v = a.flags.get(name);
  if (v === true) throw new UsageError(`--${name} 需要一個值`);
  return v;
}
export function integer(a: Args, name: string, fallback: number, min: number, max: number): number {
  const v = text(a, name);
  if (v === undefined) return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new UsageError(`--${name} 必須是 ${min}–${max} 的整數`);
  return n;
}
export function difficultyOf(v: string): Difficulty {
  if (!(DIFFICULTIES as readonly string[]).includes(v)) throw new UsageError(`難度必須是 ${DIFFICULTIES.join('、')}`);
  return v as Difficulty;
}
export function localeOf(a: Args): Locale {
  const v = text(a, 'locale') ?? 'zh-Hant';
  if (!(LOCALES as readonly string[]).includes(v)) throw new UsageError(`語系必須是 ${LOCALES.join('、')}`);
  return v as Locale;
}
export function packOf(a: Args): WorldPack {
  const id = text(a, 'pack') ?? DEFAULT_PACK.id;
  const version = text(a, 'pack-version') ?? DEFAULT_PACK.version;
  const pack = findPack(id, version);
  if (!pack) throw new UsageError(`找不到世界包 ${id}@${version}（內建：${BUILT_IN_PACKS.map((p) => `${p.id}@${p.version}`).join('、')}）`);
  return pack;
}
export const percent = (x: number, digits = 1): string => `${(x * 100).toFixed(digits)}%`;
