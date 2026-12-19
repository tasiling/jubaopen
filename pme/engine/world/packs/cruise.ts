import type { WorldPack } from '../../types.ts';
import { clonePlain, deepFreeze } from '../../util/order.ts';
import { NIGHT_TRAIN, NIGHT_TRAIN_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE } from './night-train.ts';

/**
 * 原創場景：郵輪謎案，規則 v4（四人五處，一處是空的）。
 * 五處場所沿著船身圍成一圈：船首甲板—宴會廳—牌室—船尾甲板—散步甲板—船首甲板。每處都有兩個鄰居，沒有頭尾。
 * 動機：每人兩種，每種動機剛好兩人共用（共犯規則要用）。
 */
export const CRUISE: WorldPack = deepFreeze({
  id: 'cruise',
  version: '1.0.0',
  rulesetVersion: 'v4',
  name: { 'zh-Hant': '郵輪謎案', en: 'The Liner' },
  place: { unit: '處', noun: { 'zh-Hant': '場所', en: 'place' }, pluralEn: 'places' },
  people: [
    { id: 'K1', name: { 'zh-Hant': '船長', en: 'the Captain' }, motives: ['insurance', 'blackmail'] },
    { id: 'K2', name: { 'zh-Hant': '富孀', en: 'the Widow' }, motives: ['insurance', 'romance'] },
    { id: 'K3', name: { 'zh-Hant': '魔術師', en: 'the Magician' }, motives: ['romance', 'gambling'] },
    { id: 'K4', name: { 'zh-Hant': '茶商', en: 'the Tea Merchant' }, motives: ['gambling', 'blackmail'] },
  ],
  rooms: [
    { id: 'C1', name: { 'zh-Hant': '船首甲板', en: 'the Bow Deck' } },
    { id: 'C2', name: { 'zh-Hant': '宴會廳', en: 'the Grand Saloon' } },
    { id: 'C3', name: { 'zh-Hant': '牌室', en: 'the Card Room' } },
    { id: 'C4', name: { 'zh-Hant': '船尾甲板', en: 'the Stern Deck' } },
    { id: 'C5', name: { 'zh-Hant': '散步甲板', en: 'the Promenade' } },
  ],
  edges: [['C1', 'C2'], ['C2', 'C3'], ['C3', 'C4'], ['C4', 'C5'], ['C5', 'C1']],
  weapons: [
    { id: 'V1', name: { 'zh-Hant': '望遠鏡', en: 'the Spyglass' } },
    { id: 'V2', name: { 'zh-Hant': '香檳瓶', en: 'the Champagne Bottle' } },
    { id: 'V3', name: { 'zh-Hant': '六分儀', en: 'the Sextant' } },
    { id: 'V4', name: { 'zh-Hant': '撲克牌', en: 'the Deck of Cards' } },
  ],
  motives: [
    { id: 'insurance', name: { 'zh-Hant': '保險金', en: 'insurance money' } },
    { id: 'blackmail', name: { 'zh-Hant': '勒索', en: 'blackmail' } },
    { id: 'romance', name: { 'zh-Hant': '舊情', en: 'an old romance' } },
    { id: 'gambling', name: { 'zh-Hant': '賭債', en: 'a gambling debt' } },
  ],
  enabledTemplates: [...NIGHT_TRAIN.enabledTemplates],
});
export const CRUISE_TESTIMONY: WorldPack = deepFreeze({ ...clonePlain(CRUISE), id: 'cruise-testimony', rulesetVersion: 'v5', enabledTemplates: [...NIGHT_TRAIN_TESTIMONY.enabledTemplates] });
export const CRUISE_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(CRUISE), id: 'cruise-accomplice', rulesetVersion: 'v8', enabledTemplates: [...NIGHT_TRAIN_ACCOMPLICE.enabledTemplates] });
export const CRUISE_TESTIMONY_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(CRUISE), id: 'cruise-testimony-accomplice', rulesetVersion: 'v9', enabledTemplates: [...NIGHT_TRAIN_TESTIMONY_ACCOMPLICE.enabledTemplates] });
