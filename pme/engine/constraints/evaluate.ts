import type { Predicate, WorldState } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { featuresOf } from '../versions.ts';
import type { Universe } from '../world/enumerate.ts';
import { NONE_INDEX, worldTable } from '../world/enumerate.ts';
import { fullBitset, setBit } from '../util/bitset.ts';
import { canonicalJson } from '../util/canonical-json.ts';
import type { Bitset } from '../util/bitset.ts';

/** 只讀取候選世界 w 與公開地圖；沒有任何管道可以取得生成時的真實世界。 */
/** 證詞的語意：兇手（和共犯）說的不成立，其他人說的成立。 */
export function evaluate(p: Predicate, w: WorldState, u: Pick<Universe, 'neighbours'>): boolean {
  switch (p.op) {
    case 'CULPRIT_IS': return w.truth.culpritId === p.person;
    case 'WEAPON_IS': return w.truth.weaponId === p.weapon;
    case 'CRIME_ROOM_IS': return w.truth.crimeRoomId === p.room;
    case 'PAIR_IS': return w.truth.culpritId === p.person && w.truth.motiveId === p.motive;
    case 'AT': return w.positions[p.person] === p.room;
    case 'ADJACENT': return u.neighbours.get(w.positions[p.a] as string)?.has(w.positions[p.b] as string) === true;
    case 'OBJECT_AT': if (!w.objects) break; return w.objects[p.weapon] === p.room;
    case 'WITH': if (!w.objects) break; return w.objects[p.weapon] === w.positions[p.person];
    case 'EMPTY': return !Object.values(w.positions).includes(p.room);
    case 'SAID': return evaluate(p.claim, w, u) !== (w.truth.culpritId === p.person || w.truth.accompliceId === p.person);
    case 'ACCOMPLICE_IS': if (w.truth.accompliceId === undefined) break; return w.truth.accompliceId === p.person;
    case 'HAS_ACCOMPLICE': if (w.truth.accompliceId === undefined) break; return w.truth.accompliceId !== NO_ACCOMPLICE;
    case 'NOT': return !evaluate(p.child, w, u);
    case 'AND': if (p.children.length === 0) break; return p.children.every((c) => evaluate(c, w, u));
    case 'OR': if (p.children.length === 0) break; return p.children.some((c) => evaluate(c, w, u));
  }
  throw new Error(`無法判定的條件：${JSON.stringify(p)}`);
}

/**
 * 最小條件的遮罩，用世界的整數表直接比對，比逐世界呼叫 evaluate 快很多。
 * 只處理一般情況；條件引用了世界包裡沒有的名稱、或規則版本沒有那一欄時回傳 null，改走 evaluate（結果、錯誤都和原本相同）。
 * 測試會和逐世界呼叫 evaluate 的結果比對。
 */
function fastAtomMask(p: Predicate, u: Universe): Bitset | null {
  const t = worldTable(u), n = u.worlds.length, m = new Uint32Array(u.words);
  const id = (list: readonly string[], x: string): number => list.indexOf(x);
  const put = (i: number): void => { m[i >>> 5] = (m[i >>> 5] as number) | (1 << (i & 31)); };
  const eq = (col: Uint8Array, v: number): Bitset => { for (let i = 0; i < n; i++) if (col[i] === v) put(i); return m; };
  switch (p.op) {
    case 'CULPRIT_IS': { const a = id(t.people, p.person); return a < 0 ? null : eq(t.culprit, a); }
    case 'WEAPON_IS': { const a = id(t.weapons, p.weapon); return a < 0 ? null : eq(t.weapon, a); }
    case 'CRIME_ROOM_IS': { const a = id(t.rooms, p.room); return a < 0 ? null : eq(t.crime, a); }
    case 'PAIR_IS': {
      const a = id(t.people, p.person), b = id(t.motives, p.motive);
      if (a < 0 || b < 0) return null;
      for (let i = 0; i < n; i++) if (t.culprit[i] === a && t.motive[i] === b) put(i);
      return m;
    }
    case 'AT': { const a = id(t.people, p.person), r = id(t.rooms, p.room); return a < 0 || r < 0 ? null : eq(t.pos[a] as Uint8Array, r); }
    case 'ADJACENT': {
      const a = id(t.people, p.a), b = id(t.people, p.b);
      if (a < 0 || b < 0) return null;
      const pa = t.pos[a] as Uint8Array, pb = t.pos[b] as Uint8Array;
      for (let i = 0; i < n; i++) if ((t.adjacent[pa[i] as number] as readonly boolean[])[pb[i] as number]) put(i);
      return m;
    }
    case 'OBJECT_AT': { const w = id(t.weapons, p.weapon), r = id(t.rooms, p.room); return !t.obj || w < 0 || r < 0 ? null : eq(t.obj[w] as Uint8Array, r); }
    case 'WITH': {
      const a = id(t.people, p.person), w = id(t.weapons, p.weapon);
      if (!t.obj || a < 0 || w < 0) return null;
      const pa = t.pos[a] as Uint8Array, ow = t.obj[w] as Uint8Array;
      for (let i = 0; i < n; i++) if (pa[i] === ow[i]) put(i);
      return m;
    }
    case 'EMPTY': {
      const r = id(t.rooms, p.room);
      if (r < 0) return null;
      for (let i = 0; i < n; i++) if (t.pos.every((col) => col[i] !== r)) put(i);
      return m;
    }
    case 'ACCOMPLICE_IS': {
      const a = p.person === NO_ACCOMPLICE ? NONE_INDEX : id(t.people, p.person);
      return !t.accomplice || a < 0 ? null : eq(t.accomplice, a);
    }
    case 'HAS_ACCOMPLICE': {
      if (!t.accomplice) return null;
      for (let i = 0; i < n; i++) if (t.accomplice[i] !== NONE_INDEX) put(i);
      return m;
    }
    default: return null;
  }
}
const atomCache = new WeakMap<Universe, Map<string, Bitset>>();
/** 最小條件逐世界判定，每種只算一次。 */
function atomMask(p: Predicate, u: Universe): Bitset {
  let byKey = atomCache.get(u);
  if (!byKey) atomCache.set(u, (byKey = new Map()));
  const key = canonicalJson(p);
  let mask = byKey.get(key);
  if (!mask) {
    let m = fastAtomMask(p, u);
    if (!m) {
      m = new Uint32Array(u.words);
      const slow = m;
      u.worlds.forEach((w, i) => { if (evaluate(p, w, u)) setBit(slow, i); });
    }
    byKey.set(key, (mask = m));
  }
  return mask;
}
/**
 * 條件在全部公開世界上的真假遮罩。組合條件由最小條件的遮罩做位元運算得出；
 * 測試會和逐世界呼叫 evaluate 的結果比對，兩者必須完全相同。
 */
export function predicateMask(p: Predicate, u: Universe): Bitset {
  switch (p.op) {
    case 'NOT': {
      const m = predicateMask(p.child, u);
      const all = universeMask(u);
      for (let i = 0; i < m.length; i++) m[i] = (all[i] as number) & ~(m[i] as number);
      return m;
    }
    case 'AND':
    case 'OR': {
      if (p.children.length === 0) throw new Error(`無法判定的條件：${JSON.stringify(p)}`);
      const [first, ...rest] = p.children.map((c) => predicateMask(c, u)) as [Bitset, ...Bitset[]];
      for (const m of rest) for (let i = 0; i < first.length; i++) first[i] = p.op === 'AND' ? (first[i] as number) & (m[i] as number) : (first[i] as number) | (m[i] as number);
      return first;
    }
    case 'SAID': {
      const m = predicateMask(p.claim, u);
      const lies = atomMask({ op: 'CULPRIT_IS', person: p.person }, u);
      const helps = featuresOf(u.pack.rulesetVersion).accomplice ? atomMask({ op: 'ACCOMPLICE_IS', person: p.person }, u) : null;
      for (let i = 0; i < m.length; i++) m[i] = (m[i] as number) ^ ((lies[i] as number) | (helps ? (helps[i] as number) : 0));
      return m;
    }
    default: return atomMask(p, u).slice();
  }
}
export const universeMask = (u: Universe): Bitset => fullBitset(u.worlds.length);
