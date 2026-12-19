import type { Clue, ClueParams, WorldPack, WorldState } from '../types.ts';
import type { Universe } from '../world/enumerate.ts';
import { canonicalize } from '../constraints/ast.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { clueMask } from '../solver/exact.ts';
import { bitCount } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { templateOf } from './templates.ts';
import type { ClueTemplate } from './templates.ts';
import { clonePlain, compareIds, must } from '../util/order.ts';

export interface PoolEntry {
  template: ClueTemplate;
  params: ClueParams;
  predicate: Clue['predicate'];
  mask: Bitset;
  /** 遮罩相同的線索有相同的 maskKey（語意等價）；只在同一個宇宙裡比較 */
  maskKey: string;
}

/**
 * 遮罩相同 ⇔ 編號相同。先用雜湊分桶，再逐格比對，所以不會有碰撞；
 * 比把整個遮罩轉成十六進位字串快很多。
 */
function maskInterner(): (m: Bitset) => string {
  const buckets = new Map<number, { mask: Bitset; key: string }[]>();
  let next = 0;
  return (m) => {
    let h = 0x811c9dc5 ^ m.length;
    for (let i = 0; i < m.length; i++) h = Math.imul(h ^ (m[i] as number), 0x01000193);
    let list = buckets.get(h);
    if (!list) buckets.set(h, (list = []));
    for (const x of list) {
      let same = true;
      for (let i = 0; i < m.length; i++) if (x.mask[i] !== m[i]) { same = false; break; }
      if (same) return x.key;
    }
    const key = `m${next++}`;
    list.push({ mask: m, key });
    return key;
  };
}

const catalogCache = new WeakMap<Universe, readonly PoolEntry[]>();

/** 世界包啟用的模板能產生的全部線索，已排除永真與永假。與任何真相無關。 */
export function clueCatalog(u: Universe): readonly PoolEntry[] {
  const hit = catalogCache.get(u);
  if (hit) return hit;
  const out: PoolEntry[] = [];
  const keyOf = maskInterner();
  for (const id of [...u.pack.enabledTemplates].sort(compareIds)) {
    const template = templateOf(id);
    for (const params of template.enumerateParams(u.pack)) {
      const predicate = canonicalize(template.buildPredicate(params));
      const mask = clueMask(u, { predicate });
      const n = bitCount(mask);
      if (n === 0 || n === u.worlds.length) continue;
      out.push({ template, params, predicate, mask, maskKey: keyOf(mask) });
    }
  }
  catalogCache.set(u, out);
  return out;
}

/** 在指定世界中為真的線索。語意等價（遮罩相同）的線索會一起保留，由組牌階段決定用哪一種說法。 */
export const trueClues = (u: Universe, world: WorldState): PoolEntry[] =>
  clueCatalog(u).filter((e) => evaluate(e.predicate, world, u));

export function toClue(entry: PoolEntry, id: string): Clue {
  return {
    id,
    templateId: entry.template.id,
    templateVersion: entry.template.version,
    params: { ...entry.params },
    predicate: clonePlain(entry.predicate),
    topics: [entry.template.topic(entry.params)],
    cost: entry.template.cost(entry.params),
  };
}

/** 測試與固定案例使用：由模板與參數建立單張線索。 */
export function makeClue(pack: WorldPack, id: string, templateId: string, params: ClueParams): Clue {
  const template = templateOf(templateId);
  const legal = template.enumerateParams(pack).some((p) => JSON.stringify(Object.entries(p).sort()) === JSON.stringify(Object.entries(params).sort()));
  must(legal || null, `合法的線索參數 ${templateId} ${JSON.stringify(params)}`);
  return {
    id, templateId, templateVersion: template.version, params: { ...params },
    predicate: canonicalize(template.buildPredicate(params)),
    topics: [template.topic(params)], cost: template.cost(params),
  };
}
