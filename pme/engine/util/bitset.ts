/** 以 Uint32Array 表示的固定長度集合；第 i 位＝第 i 個世界。 */
export type Bitset = Uint32Array;

export const bitsetWords = (size: number): number => Math.ceil(size / 32);

export function fullBitset(size: number): Bitset {
  const out = new Uint32Array(bitsetWords(size)).fill(0xffffffff);
  const rest = size % 32;
  if (rest !== 0) out[out.length - 1] = (2 ** rest - 1) >>> 0;
  return out;
}
export function popcount32(x: number): number {
  let v = x - ((x >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}
export function bitCount(b: Bitset): number {
  let n = 0;
  for (let i = 0; i < b.length; i++) n += popcount32(b[i] as number);
  return n;
}
export const hasBit = (b: Bitset, i: number): boolean => (((b[i >>> 5] as number) >>> (i & 31)) & 1) === 1;
export function setBit(b: Bitset, i: number): void {
  b[i >>> 5] = (b[i >>> 5] as number) | (1 << (i & 31));
}
export function andInto(target: Bitset, other: Bitset): void {
  for (let i = 0; i < target.length; i++) target[i] = (target[i] as number) & (other[i] as number);
}
export function isSubset(a: Bitset, b: Bitset): boolean {
  for (let i = 0; i < a.length; i++) if (((a[i] as number) & ~(b[i] as number)) !== 0) return false;
  return true;
}
export function firstBit(b: Bitset): number {
  for (let i = 0; i < b.length; i++) {
    const w = b[i] as number;
    if (w !== 0) return i * 32 + (31 - Math.clz32(w & -w));
  }
  return -1;
}
export function listBits(b: Bitset): number[] {
  const out: number[] = [];
  for (let i = 0; i < b.length; i++) {
    let w = b[i] as number;
    while (w !== 0) {
      const low = w & -w;
      out.push(i * 32 + (31 - Math.clz32(low)));
      w = (w ^ low) >>> 0;
    }
  }
  return out;
}
export const bitsetKey = (b: Bitset): string => Array.from(b, (x) => x.toString(16).padStart(8, '0')).join('');
