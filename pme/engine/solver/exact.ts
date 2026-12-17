import type { Clue, Id, Truth, WorldPack } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { andInto, bitCount, listBits } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { evaluate, predicateMask, universeMask } from '../constraints/evaluate.ts';
import { truthKey } from '../world/enumerate.ts';
import type { Universe } from '../world/enumerate.ts';
import { predicateKey } from '../constraints/ast.ts';
import { compareIds, must, permutations } from '../util/order.ts';
import { featuresOf } from '../versions.ts';

export interface SolveResult {
  possibleWorldCount: number;
  /** 穩定排序、已去除重複 */
  answers: Truth[];
  remainingWorldIds: number[];
}

const maskCache = new WeakMap<Universe, Map<string, Bitset>>();

/** 同一個條件在同一個宇宙只算一次遮罩。回傳值視為唯讀。 */
export function clueMask(u: Universe, clue: Pick<Clue, 'predicate'>): Bitset {
  let byKey = maskCache.get(u);
  if (!byKey) maskCache.set(u, (byKey = new Map()));
  const key = predicateKey(clue.predicate);
  let mask = byKey.get(key);
  if (!mask) byKey.set(key, (mask = predicateMask(clue.predicate, u)));
  return mask;
}

function project(u: Universe, remaining: number[]): SolveResult {
  const idx = [...new Set(remaining.map((w) => u.answerOfWorld[w] as number))].sort((a, b) => a - b);
  return {
    possibleWorldCount: remaining.length,
    answers: idx.map((i) => ({ ...(u.answers[i] as Truth) })),
    remainingWorldIds: remaining,
  };
}

/** 精確求解：S(C)＝滿足全部線索的公開世界；A(C)＝這些世界投影出的相異答案。 */
export function solve(u: Universe, clues: readonly Pick<Clue, 'predicate'>[]): SolveResult {
  const left = universeMask(u);
  for (const c of clues) andInto(left, clueMask(u, c));
  return project(u, listBits(left));
}

/** 內部除錯：每加入一條線索後剩下的世界數與答案數。 */
export function solveTrace(u: Universe, clues: readonly Pick<Clue, 'predicate'>[]): { worlds: number; answers: number }[] {
  const left = universeMask(u);
  const row = () => ({ worlds: bitCount(left), answers: project(u, listBits(left)).answers.length });
  const out = [row()];
  for (const c of clues) { andInto(left, clueMask(u, c)); out.push(row()); }
  return out;
}

/** 參考實作（測試 oracle）：逐世界直接判定，不用遮罩、不用快取。 */
export function solveByFiltering(u: Universe, clues: readonly Pick<Clue, 'predicate'>[]): SolveResult {
  const remaining: number[] = [];
  u.worlds.forEach((w, i) => { if (clues.every((c) => evaluate(c.predicate, w, u))) remaining.push(i); });
  return project(u, remaining);
}

/**
 * 第二個獨立參考實作：不依賴 Universe，直接從世界包重新枚舉並自行解讀條件。
 * 用來抓出枚舉或投影索引本身的錯誤。
 */
export function solveFromPack(pack: WorldPack, clues: readonly Pick<Clue, 'predicate'>[]): { worlds: number; answerKeys: string[] } {
  const adj = new Set(pack.edges.flatMap(([a, b]) => [`${a}>${b}`, `${b}>${a}`]));
  const keys = new Set<string>();
  let worlds = 0;
  const rooms = pack.rooms.map((r) => r.id);
  const spare = rooms.length - pack.people.length;
  const withHelper = featuresOf(pack.rulesetVersion).accomplice;
  const layouts = pack.weapons.length + spare === rooms.length && featuresOf(pack.rulesetVersion).objects === 'room' ? permutations(rooms) : [null];
  for (const perm of permutations(rooms)) {
    const at = new Map<Id, Id>(pack.people.map((p, i) => [p.id, must(perm[i], '房間')]));
    const taken = new Set(at.values());
    for (const layout of layouts) {
      // 有空房間時，物件只放在有人的房間
      if (layout !== null && spare > 0 && !pack.weapons.every((_, i) => taken.has(layout[i] as Id))) continue;
      const put = new Map<Id, Id>(layout === null ? [] : pack.weapons.map((w, i) => [w.id, must(layout[i], '房間')]));
      for (const p of pack.people) for (const motive of p.motives) for (const w of pack.weapons) {
        const room = must(at.get(p.id), '位置');
        if (layout !== null && put.get(w.id) !== room) continue;
        // 共犯的條件直接照公開規則的文字解讀：同一個動機、在隔壁、不是兇手
        const helpers: (Id | null)[] = !withHelper ? [null] : [NO_ACCOMPLICE, ...pack.people.filter((x) => x.id !== p.id && x.motives.includes(motive) && adj.has(`${at.get(x.id)}>${room}`)).map((x) => x.id)];
        for (const helper of helpers) {
        const holds = (q: Clue['predicate']): boolean => {
          if (q.op === 'NOT') return !holds(q.child);
          if (q.op === 'AND') return !q.children.some((c) => !holds(c));
          if (q.op === 'OR') return !q.children.every((c) => !holds(c));
          if (q.op === 'CULPRIT_IS') return q.person === p.id;
          if (q.op === 'WEAPON_IS') return q.weapon === w.id;
          if (q.op === 'CRIME_ROOM_IS') return q.room === room;
          if (q.op === 'PAIR_IS') return q.person === p.id && q.motive === motive;
          if (q.op === 'AT') return at.get(q.person) === q.room;
          if (q.op === 'ADJACENT') return adj.has(`${at.get(q.a)}>${at.get(q.b)}`);
          if (layout !== null && q.op === 'OBJECT_AT') return put.get(q.weapon) === q.room;
          if (layout !== null && q.op === 'WITH') return put.get(q.weapon) === at.get(q.person);
          if (spare > 0 && q.op === 'EMPTY') return !taken.has(q.room);
          if (q.op === 'SAID') return q.person === p.id || q.person === helper ? !holds(q.claim) : holds(q.claim);
          if (helper !== null && q.op === 'ACCOMPLICE_IS') return q.person === helper;
          if (helper !== null && q.op === 'HAS_ACCOMPLICE') return helper !== NO_ACCOMPLICE;
          throw new Error('未知運算子');
        };
        if (!clues.every((c) => holds(c.predicate))) continue;
        worlds++;
        keys.add(truthKey({ culpritId: p.id, motiveId: motive, weaponId: w.id, crimeRoomId: room, ...(helper === null ? {} : { accompliceId: helper }) }));
        }
      }
    }
  }
  return { worlds, answerKeys: [...keys].sort(compareIds) };
}
