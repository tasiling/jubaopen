import type { WorldPack } from '../../types.ts';
import { clonePlain, deepFreeze } from '../../util/order.ts';
import { ACCOMPLICE_TEMPLATES, MIST_HARBOR_2_0, MIST_HARBOR_TESTIMONY } from './mist-harbor.ts';

/**
 * 原創場景：靜僻孤島，規則 v2（五人五處，每處剛好一人、一件物件）。
 * 山莊在島的中間，碼頭、燈塔、海蝕洞、舊禮拜堂各有一條路通到山莊，彼此不相連。
 * 動機：每人兩種，五種動機各剛好兩人共用（共犯規則要用）。
 */
export const ISLAND: WorldPack = deepFreeze({
  id: 'island',
  version: '1.0.0',
  rulesetVersion: 'v2',
  name: { 'zh-Hant': '靜僻孤島', en: 'The Lonely Isle' },
  place: { unit: '處', noun: { 'zh-Hant': '地點', en: 'place' }, pluralEn: 'places' },
  people: [
    { id: 'N1', name: { 'zh-Hant': '律師', en: 'the Lawyer' }, motives: ['inheritance', 'betrayal'] },
    { id: 'N2', name: { 'zh-Hant': '女畫家', en: 'the Painter' }, motives: ['betrayal', 'grudge'] },
    { id: 'N3', name: { 'zh-Hant': '燈塔看守人', en: 'the Lighthouse Keeper' }, motives: ['grudge', 'blackmail'] },
    { id: 'N4', name: { 'zh-Hant': '管家', en: 'the Housekeeper' }, motives: ['blackmail', 'jealousy'] },
    { id: 'N5', name: { 'zh-Hant': '退役上校', en: 'the Colonel' }, motives: ['jealousy', 'inheritance'] },
  ],
  rooms: [
    { id: 'I1', name: { 'zh-Hant': '山莊', en: 'the Lodge' } },
    { id: 'I2', name: { 'zh-Hant': '碼頭', en: 'the Pier' } },
    { id: 'I3', name: { 'zh-Hant': '燈塔', en: 'the Lighthouse' } },
    { id: 'I4', name: { 'zh-Hant': '海蝕洞', en: 'the Sea Cave' } },
    { id: 'I5', name: { 'zh-Hant': '舊禮拜堂', en: 'the Old Chapel' } },
  ],
  edges: [['I1', 'I2'], ['I1', 'I3'], ['I1', 'I4'], ['I1', 'I5']],
  weapons: [
    { id: 'Y1', name: { 'zh-Hant': '油燈', en: 'the Oil Lamp' } },
    { id: 'Y2', name: { 'zh-Hant': '船槳', en: 'the Oar' } },
    { id: 'Y3', name: { 'zh-Hant': '漂流瓶', en: 'the Message Bottle' } },
    { id: 'Y4', name: { 'zh-Hant': '古地圖', en: 'the Old Map' } },
    { id: 'Y5', name: { 'zh-Hant': '銅鑰匙', en: 'the Brass Key' } },
  ],
  motives: [
    { id: 'inheritance', name: { 'zh-Hant': '遺產', en: 'an inheritance' } },
    { id: 'betrayal', name: { 'zh-Hant': '背叛', en: 'a betrayal' } },
    { id: 'grudge', name: { 'zh-Hant': '舊怨', en: 'an old grudge' } },
    { id: 'blackmail', name: { 'zh-Hant': '勒索', en: 'blackmail' } },
    { id: 'jealousy', name: { 'zh-Hant': '嫉妒', en: 'jealousy' } },
  ],
  enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates],
});
export const ISLAND_TESTIMONY: WorldPack = deepFreeze({ ...clonePlain(ISLAND), id: 'island-testimony', rulesetVersion: 'v3', enabledTemplates: [...MIST_HARBOR_TESTIMONY.enabledTemplates] });
export const ISLAND_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(ISLAND), id: 'island-accomplice', rulesetVersion: 'v6', enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates, ...ACCOMPLICE_TEMPLATES] });
export const ISLAND_TESTIMONY_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(ISLAND), id: 'island-testimony-accomplice', rulesetVersion: 'v7', enabledTemplates: [...MIST_HARBOR_TESTIMONY.enabledTemplates, ...ACCOMPLICE_TEMPLATES] });
