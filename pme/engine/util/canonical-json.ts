import { compareIds } from './order.ts';
import { sha256Hex } from './sha256.ts';

/** 鍵排序、無空白的 JSON；同一內容必得同一字串。拒絕 undefined、函式與非有限數值。 */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('canonicalJson：不接受非有限數值');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const parts: string[] = [];
    for (const k of Object.keys(obj).sort(compareIds)) {
      if (obj[k] === undefined) continue;
      parts.push(`${JSON.stringify(k)}:${canonicalJson(obj[k])}`);
    }
    return `{${parts.join(',')}}`;
  }
  throw new TypeError(`canonicalJson：不支援 ${typeof value}`);
}

export const canonicalHash = (value: unknown): string => sha256Hex(canonicalJson(value));
