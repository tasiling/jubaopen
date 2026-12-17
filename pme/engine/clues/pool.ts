import type { Clue, ClueParams, WorldPack, WorldState } from '../types.ts';
import type { Universe } from '../world/enumerate.ts';
import { canonicalize } from '../constraints/ast.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { clueMask } from '../solver/exact.ts';
import { bitCount, bitsetKey } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { templateOf } from './templates.ts';
import type { ClueTemplate } from './templates.ts';
import { clonePlain, compareIds, must } from '../util/order.ts';

export interface PoolEntry {
  template: ClueTemplate;
  params: ClueParams;
  predicate: Clue['predicate'];
  mask: Bitset;
  maskKey: string;
}

const catalogCache = new WeakMap<Universe, readonly PoolEntry[]>();

/** 世界包啟用的模板能產生的全部線索，已排除永真與永假。與任何真相無關。 */
export function clueCatalog(u: Universe): readonly PoolEntry[] {
  const hit = catalogCache.get(u);
  if (hit) return hit;
  const out: PoolEntry[] = [];
  for (const id of [...u.pack.enabledTemplates].sort(compareIds)) {
    const template = templateOf(id);
    for (const params of template.enumerateParams(u.pack)) {
      const predicate = canonicalize(template.buildPredicate(params));
      const mask = clueMask(u, { predicate });
      const n = bitCount(mask);
      if (n === 0 || n === u.worlds.length) continue;
      out.push({ template, params, predicate, mask, maskKey: bitsetKey(mask) });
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
