import { sha256Words } from '../util/sha256.ts';

/**
 * 版本化的 32-bit 亂數產生器：sfc32（狀態 4×32 bit）。
 * 種子字串經 SHA-256 取前四個字組作為初始狀態，再空轉 12 次。
 * 這是可重現的亂數，不是保密機制；對外的種子必須由伺服器用安全亂數產生。
 */
export const RNG_VERSION = 'sfc32-sha256-1';

export interface Rng {
  /** [0, 2^32) 的整數 */
  nextUint32(): number;
  /** [0, n) 的整數；以拒絕取樣消除餘數偏差 */
  int(n: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
  /** 依非負權重抽一個索引 */
  weighted(weights: readonly number[]): number;
}

/** parts 以長度前綴串接，避免 ("a","bc") 與 ("ab","c") 得到同一條亂數流。 */
export function createRng(...parts: (string | number)[]): Rng {
  const key = [RNG_VERSION, ...parts].map((p) => `${String(p).length}:${p}`).join('|');
  const s = sha256Words(key);
  let a = s[0] as number;
  let b = s[1] as number;
  let c = s[2] as number;
  let d = s[3] as number;
  const nextUint32 = (): number => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 12; i++) nextUint32();
  const int = (n: number): number => {
    if (!Number.isInteger(n) || n <= 0 || n > 0x100000000) throw new RangeError(`int(n)：n 不合法（${n}）`);
    const limit = 0x100000000 - (0x100000000 % n);
    let x = nextUint32();
    while (x >= limit) x = nextUint32();
    return x % n;
  };
  return {
    nextUint32,
    int,
    pick: (items) => {
      if (items.length === 0) throw new RangeError('pick：空陣列');
      return items[int(items.length)] as (typeof items)[number];
    },
    shuffle: (items) => {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(i + 1);
        const tmp = out[i] as (typeof out)[number];
        out[i] = out[j] as (typeof out)[number];
        out[j] = tmp;
      }
      return out;
    },
    weighted: (weights) => {
      // 權重先轉成整數，避免浮點累加在不同引擎出現差異
      const w = weights.map((x) => {
        if (!Number.isInteger(x) || x < 0) throw new RangeError('weighted：權重必須是非負整數');
        return x;
      });
      const total = w.reduce((p, x) => p + x, 0);
      if (total <= 0) throw new RangeError('weighted：權重總和必須大於 0');
      let r = int(total);
      for (let i = 0; i < w.length; i++) {
        r -= w[i] as number;
        if (r < 0) return i;
      }
      throw new Error('weighted：不可能到達');
    },
  };
}
