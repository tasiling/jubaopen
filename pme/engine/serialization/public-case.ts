import type { Locale, PrivateCase, PublicCase, PublicOffer, WorldPack } from '../types.ts';
import { must } from '../util/order.ts';
import { renderPublicRules } from '../clues/render.ts';

/**
 * 白名單投影：逐欄建立新物件，絕不以展開或刪除欄位的方式處理私有案件。
 * 日後 PrivateCase 新增任何欄位，都不會自動出現在公開資料裡。
 */
export function toPublicCase(c: PrivateCase, pack: WorldPack, locale: Locale = 'zh-Hant'): PublicCase {
  if (c.packId !== pack.id || c.packVersion !== pack.version) throw new Error('世界包與案件版本不符');
  const offers: PublicOffer[] = c.offers.map((o) => {
    const clue = must(c.deck.find((x) => x.id === o.clueId), `線索 ${o.clueId}`);
    return { offerId: o.offerId, cost: clue.cost, topic: must(clue.topics[0], '主題') };
  });
  return {
    id: c.id,
    packId: c.packId,
    packVersion: c.packVersion,
    rulesetVersion: c.rulesetVersion,
    publicRules: renderPublicRules(pack, locale),
    difficulty: c.difficulty,
    offers,
    budget: c.budget,
    targetCost: c.targetCost,
  };
}
export const PUBLIC_CASE_FIELDS = ['id', 'packId', 'packVersion', 'rulesetVersion', 'publicRules', 'difficulty', 'offers', 'budget', 'targetCost'] as const;
