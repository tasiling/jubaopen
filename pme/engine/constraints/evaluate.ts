import type { Predicate, WorldState } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { featuresOf } from '../versions.ts';
import type { Universe } from '../world/enumerate.ts';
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

const atomCache = new WeakMap<Universe, Map<string, Bitset>>();
/** 最小條件逐世界判定，每種只算一次。 */
function atomMask(p: Predicate, u: Universe): Bitset {
  let byKey = atomCache.get(u);
  if (!byKey) atomCache.set(u, (byKey = new Map()));
  const key = canonicalJson(p);
  let mask = byKey.get(key);
  if (!mask) {
    const m = new Uint32Array(u.words);
    u.worlds.forEach((w, i) => { if (evaluate(p, w, u)) setBit(m, i); });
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
