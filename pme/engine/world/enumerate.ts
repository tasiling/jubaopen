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
const worldKey = (w: WorldState): string => {
  const flat = (r: Record<Id, Id>): string => Object.keys(r).sort(compareIds).map((k) => `${k}=${r[k]}`).join(',');
  return [truthKey(w.truth), flat(w.positions), w.objects === undefined ? '-' : flat(w.objects)].join('|');
};
/**
 * 世界在宇宙中的編號；不符合公開規則時回傳 -1。
 * 用整數表掃一次找候選，再比對完整的世界內容，所以結果和用完整內容查表相同，又不必先為全部世界建索引。
 */
export function worldIndexOf(u: Universe, w: WorldState): number {
  const key = worldKey(w);
  const t = worldTable(u);
  const c = t.people.indexOf(w.truth.culpritId), m = t.motives.indexOf(w.truth.motiveId), r = t.rooms.indexOf(w.truth.crimeRoomId), x = t.weapons.indexOf(w.truth.weaponId);
  const pos = t.people.map((p) => t.rooms.indexOf(w.positions[p] as Id));
  if (c < 0 || m < 0 || r < 0 || x < 0 || pos.some((v) => v < 0)) return -1;
  for (let i = 0; i < u.worlds.length; i++) {
    if (t.culprit[i] !== c || t.motive[i] !== m || t.crime[i] !== r || t.weapon[i] !== x) continue;
    let same = true;
    for (let k = 0; k < pos.length; k++) if ((t.pos[k] as Uint8Array)[i] !== pos[k]) { same = false; break; }
    if (same && worldKey(u.worlds[i] as WorldState) === key) return i;
  }
  return -1;
}

/**
 * 每個世界的欄位換成小整數，算遮罩時不必逐一比對字串。只由公開世界決定，和任何案件無關。
 * 編號依世界包裡的列出順序；空房間取第一間沒有人的房間，和 pack.rooms.find 的結果相同。
 */
export interface WorldTable {
  readonly people: readonly Id[];
  readonly rooms: readonly Id[];
  readonly weapons: readonly Id[];
  readonly motives: readonly Id[];
  readonly culprit: Uint8Array;
  readonly motive: Uint8Array;
  readonly weapon: Uint8Array;
  readonly crime: Uint8Array;
  /** 依 people 的順序，每人所在房間的編號 */
  readonly pos: readonly Uint8Array[];
  /** 依 weapons 的順序，每件物件所在房間的編號；物件不放在房間裡的規則版本沒有 */
  readonly obj: readonly Uint8Array[] | undefined;
  /** 共犯的人物編號，沒有共犯是 NONE_INDEX；沒有共犯規則的版本沒有這一欄 */
  readonly accomplice: Uint8Array | undefined;
  /** 第一間沒有人的房間；每間都有人時是 NONE_INDEX */
  readonly empty: Uint8Array;
  /** 房間編號 × 房間編號 是否相鄰 */
  readonly adjacent: readonly (readonly boolean[])[];
}
export const NONE_INDEX = 255;
const tableCache = new WeakMap<Universe, WorldTable>();
export function worldTable(u: Universe): WorldTable {
  const hit = tableCache.get(u);
  if (hit) return hit;
  const pack = u.pack, n = u.worlds.length;
  const people = pack.people.map((p) => p.id), rooms = pack.rooms.map((r) => r.id), weapons = pack.weapons.map((w) => w.id), motives = pack.motives.map((m) => m.id);
  const ix = (list: readonly Id[]): Map<Id, number> => new Map(list.map((x, i) => [x, i]));
  const P = ix(people), R = ix(rooms), W = ix(weapons), M = ix(motives);
  const at = (m: Map<Id, number>, id: Id | undefined): number => must(id === undefined ? undefined : m.get(id), `編號 ${String(id)}`);
  const col = (): Uint8Array => new Uint8Array(n);
  const culprit = col(), motive = col(), weapon = col(), crime = col(), empty = col();
  const pos = people.map(col);
  const hasObjects = u.worlds[0]?.objects !== undefined, hasHelper = u.worlds[0]?.truth.accompliceId !== undefined;
  const obj = hasObjects ? weapons.map(col) : undefined;
  const accomplice = hasHelper ? col() : undefined;
  u.worlds.forEach((w, i) => {
    culprit[i] = at(P, w.truth.culpritId); motive[i] = at(M, w.truth.motiveId); weapon[i] = at(W, w.truth.weaponId); crime[i] = at(R, w.truth.crimeRoomId);
    let taken = 0;
    people.forEach((p, k) => { const r = at(R, w.positions[p]); (pos[k] as Uint8Array)[i] = r; taken |= 1 << r; });
    let e = NONE_INDEX;
    for (let r = 0; r < rooms.length; r++) if (((taken >>> r) & 1) === 0) { e = r; break; }
    empty[i] = e;
    if (obj) weapons.forEach((x, k) => { (obj[k] as Uint8Array)[i] = at(R, (w.objects as Record<Id, Id>)[x]); });
    if (accomplice) accomplice[i] = w.truth.accompliceId === NO_ACCOMPLICE ? NONE_INDEX : at(P, w.truth.accompliceId);
  });
  const adjacent = rooms.map((a) => rooms.map((b) => u.neighbours.get(a)?.has(b) === true));
  const table: WorldTable = { people, rooms, weapons, motives, culprit, motive, weapon, crime, pos, obj, accomplice, empty, adjacent };
  tableCache.set(u, table);
  return table;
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
