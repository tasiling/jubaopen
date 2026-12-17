import type { Id, Truth, WorldPack, WorldState } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { compareIds, deepFreeze, must, permutations, sortedBy } from '../util/order.ts';
import { bitsetWords } from '../util/bitset.ts';
import { validatePack } from './validate-pack.ts';
import { featuresOf } from '../versions.ts';

export const truthKey = (t: Truth): string => [t.culpritId, t.motiveId, t.weaponId, t.crimeRoomId, ...(t.accompliceId === undefined ? [] : [t.accompliceId])].join('/');

/** 指控的格式是否合法：只用公開規則判斷，不看真相。合法時回傳只含必要欄位的答案。 */
export function legalTruth(pack: WorldPack, a: Truth | null | undefined): Truth | null {
  const person = pack.people.find((p) => p.id === a?.culpritId);
  if (!a || !person || !person.motives.includes(a.motiveId) || !pack.weapons.some((w) => w.id === a.weaponId) || !pack.rooms.some((r) => r.id === a.crimeRoomId)) return null;
  const base: Truth = { culpritId: a.culpritId, motiveId: a.motiveId, weaponId: a.weaponId, crimeRoomId: a.crimeRoomId };
  if (!featuresOf(pack.rulesetVersion).accomplice) return base;
  const helper = pack.people.find((p) => p.id === a.accompliceId);
  if (a.accompliceId !== NO_ACCOMPLICE && (!helper || helper.id === a.culpritId || !helper.motives.includes(a.motiveId))) return null;
  return { ...base, accompliceId: a.accompliceId as Id };
}

/**
 * 公開規則 R 允許的全部世界，以及世界→答案的投影索引。
 * 只由公開的世界包決定，與任何案件的真相無關。
 */
export interface Universe {
  readonly pack: WorldPack;
  readonly worlds: readonly WorldState[];
  /** 全部合法答案，穩定排序 */
  readonly answers: readonly Truth[];
  /** 第 i 個世界對應第幾個答案 */
  readonly answerOfWorld: readonly number[];
  readonly worldsOfAnswer: readonly (readonly number[])[];
  /** 房間→相鄰房間 */
  readonly neighbours: ReadonlyMap<Id, ReadonlySet<Id>>;
  readonly words: number;
}

const cache = new WeakMap<WorldPack, Universe>();
const worldIndexCache = new WeakMap<Universe, Map<string, number>>();
const worldKey = (w: WorldState): string => {
  const flat = (r: Record<Id, Id>): string => Object.keys(r).sort(compareIds).map((k) => `${k}=${r[k]}`).join(',');
  return [truthKey(w.truth), flat(w.positions), w.objects === undefined ? '-' : flat(w.objects)].join('|');
};
/** 世界在宇宙中的編號；不符合公開規則時回傳 -1。 */
export function worldIndexOf(u: Universe, w: WorldState): number {
  let index = worldIndexCache.get(u);
  if (!index) worldIndexCache.set(u, (index = new Map(u.worlds.map((x, i) => [worldKey(x), i]))));
  return index.get(worldKey(w)) ?? -1;
}

export function buildUniverse(pack: WorldPack): Universe {
  const hit = cache.get(pack);
  if (hit) return hit;
  const checked = validatePack(pack);
  if (!checked.ok) throw new Error(`世界包不合法：${checked.error.code} ${checked.error.path ?? ''} ${checked.error.message}`);

  const people = sortedBy(pack.people, (p) => p.id);
  const rooms = pack.rooms.map((r) => r.id).sort(compareIds);
  const weapons = pack.weapons.map((w) => w.id).sort(compareIds);
  const features = featuresOf(pack.rulesetVersion);
  // 有空房間時，排列的最後一間就是空的；房間數比人數多一，所以每種站法剛好出現一次
  const placements = permutations(rooms).map((perm) =>
    Object.fromEntries(people.map((p, i) => [p.id, must(perm[i], '房間')])) as Record<Id, Id>,
  );

  const neighbours = new Map<Id, Set<Id>>(rooms.map((r) => [r, new Set<Id>()]));
  for (const [a, b] of pack.edges) {
    must(neighbours.get(a), a).add(b);
    must(neighbours.get(b), b).add(a);
  }

  const worlds: WorldState[] = [];
  if (features.objects === 'room') {
    // 有人的房間各放一件物件；使用的物件由案發房間決定。沒有空房間時，每種擺法都是全部房間的排列
    const layoutsOf = new Map<string, Record<Id, Id>[]>();
    const layouts = (positions: Record<Id, Id>): Record<Id, Id>[] => {
      const occupied = rooms.filter((r) => Object.values(positions).includes(r));
      const key = occupied.join('|');
      let hit = layoutsOf.get(key);
      if (!hit) layoutsOf.set(key, (hit = permutations(occupied).map((perm) => Object.fromEntries(weapons.map((w, i) => [w, must(perm[i], '房間')])) as Record<Id, Id>)));
      return hit;
    };
    for (const person of people) {
      for (const motiveId of [...person.motives].sort(compareIds)) {
        for (const positions of placements) {
          const crimeRoomId = must(positions[person.id], '兇手位置');
          for (const objects of layouts(positions)) {
            const weaponId = must(weapons.find((w) => objects[w] === crimeRoomId), '案發房間的物件');
            const truth: Truth = { culpritId: person.id, motiveId, weaponId, crimeRoomId };
            if (!features.accomplice) { worlds.push({ truth, positions: { ...positions }, objects: { ...objects } }); continue; }
            // 共犯：沒有，或是有同一個動機、而且就在案發地點隔壁的人
            const helpers = people.filter((q) => q.id !== person.id && q.motives.includes(motiveId) && neighbours.get(crimeRoomId)?.has(positions[q.id] as Id));
            for (const accompliceId of [NO_ACCOMPLICE, ...helpers.map((q) => q.id)]) worlds.push({ truth: { ...truth, accompliceId }, positions: { ...positions }, objects: { ...objects } });
          }
        }
      }
    }
  } else {
    for (const person of people) {
      for (const motiveId of [...person.motives].sort(compareIds)) {
        for (const weaponId of weapons) {
          for (const positions of placements) {
            worlds.push({
              truth: { culpritId: person.id, motiveId, weaponId, crimeRoomId: must(positions[person.id], '兇手位置') },
              positions: { ...positions },
            });
          }
        }
      }
    }
  }

  const byKey = new Map<string, Truth>();
  for (const w of worlds) byKey.set(truthKey(w.truth), w.truth);
  const keys = [...byKey.keys()].sort(compareIds);
  const indexOf = new Map(keys.map((k, i) => [k, i]));
  const answers = keys.map((k) => ({ ...must(byKey.get(k), '答案') }));
  const answerOfWorld = worlds.map((w) => must(indexOf.get(truthKey(w.truth)), '答案索引'));
  const worldsOfAnswer: number[][] = answers.map(() => []);
  answerOfWorld.forEach((a, w) => must(worldsOfAnswer[a], '答案').push(w));

  const universe: Universe = {
    pack,
    worlds: deepFreeze(worlds),
    answers: deepFreeze(answers),
    answerOfWorld: Object.freeze(answerOfWorld),
    worldsOfAnswer: deepFreeze(worldsOfAnswer),
    neighbours,
    words: bitsetWords(worlds.length),
  };
  cache.set(pack, universe);
  return universe;
}
