import type { Id } from '../types.ts';

/** 依 UTF-16 碼位比較；不使用 localeCompare，避免不同環境排序不同。 */
export const compareIds = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export function sortedBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  return items
    .map((item) => ({ item, k: key(item) }))
    .sort((x, y) => compareIds(x.k, y.k))
    .map((x) => x.item);
}

/** 依字典序產生所有排列；輸入順序固定時，輸出順序固定。 */
export function permutations<T>(items: readonly T[]): T[][] {
  if (items.length === 0) return [[]];
  const out: T[][] = [];
  items.forEach((head, i) => {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) out.push([head, ...tail]);
  });
  return out;
}

export function must<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null) throw new Error(`內部錯誤：缺少 ${what}`);
  return value;
}

export const uniqueSorted = (ids: Iterable<Id>): Id[] => [...new Set(ids)].sort(compareIds);

/** 深拷貝純資料。不用 structuredClone，因為 iOS 15.4 以前的 Safari 沒有。 */
export function clonePlain<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clonePlain) as T;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, clonePlain(v)])) as T;
  }
  return value;
}
/** 同 Object.hasOwn；iOS 15.4 以前的 Safari 沒有內建。 */
export const hasKey = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
  }
  return value;
}
