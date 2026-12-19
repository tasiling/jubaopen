import type { WorldPack } from '../../types.ts';
import { clonePlain, deepFreeze } from '../../util/order.ts';
import { ACCOMPLICE_TEMPLATES, MIST_HARBOR_2_0, MIST_HARBOR_TESTIMONY } from './mist-harbor.ts';

/**
 * 五人測試世界（規則 v2、v3、v6、v7）：五個人、五個房間排成一列，每間剛好一人、一件物件。
 * 用來驗證引擎和遊戲畫面能處理五人的場景；不在等待室列出，正式的五人場景另外做世界包。
 */
export const FIVE_TEST: WorldPack = deepFreeze({
  id: 'five-test',
  version: '1.0.0',
  rulesetVersion: 'v2',
  name: { 'zh-Hant': '五人測試場景', en: 'Five-person Test' },
  people: [
    { id: 'F1', name: { 'zh-Hant': '甲', en: 'Ash' }, motives: ['debt', 'blackmail'] },
    { id: 'F2', name: { 'zh-Hant': '乙', en: 'Birch' }, motives: ['jealousy', 'blackmail'] },
    { id: 'F3', name: { 'zh-Hant': '丙', en: 'Cedar' }, motives: ['grudge', 'debt'] },
    { id: 'F4', name: { 'zh-Hant': '丁', en: 'Dogwood' }, motives: ['jealousy', 'grudge'] },
    { id: 'F5', name: { 'zh-Hant': '戊', en: 'Elm' }, motives: ['blackmail', 'grudge'] },
  ],
  rooms: [
    { id: 'R1', name: { 'zh-Hant': '一號房', en: 'Room One' } },
    { id: 'R2', name: { 'zh-Hant': '二號房', en: 'Room Two' } },
    { id: 'R3', name: { 'zh-Hant': '三號房', en: 'Room Three' } },
    { id: 'R4', name: { 'zh-Hant': '四號房', en: 'Room Four' } },
    { id: 'R5', name: { 'zh-Hant': '五號房', en: 'Room Five' } },
  ],
  edges: [['R1', 'R2'], ['R2', 'R3'], ['R3', 'R4'], ['R4', 'R5']],
  weapons: [
    { id: 'X1', name: { 'zh-Hant': '鑰匙', en: 'the Key' } },
    { id: 'X2', name: { 'zh-Hant': '提燈', en: 'the Lantern' } },
    { id: 'X3', name: { 'zh-Hant': '墨水瓶', en: 'the Inkwell' } },
    { id: 'X4', name: { 'zh-Hant': '書籤', en: 'the Bookmark' } },
    { id: 'X5', name: { 'zh-Hant': '銅鈴', en: 'the Bell' } },
  ],
  motives: [
    { id: 'debt', name: { 'zh-Hant': '債務', en: 'debt' } },
    { id: 'blackmail', name: { 'zh-Hant': '勒索', en: 'blackmail' } },
    { id: 'jealousy', name: { 'zh-Hant': '嫉妒', en: 'jealousy' } },
    { id: 'grudge', name: { 'zh-Hant': '舊怨', en: 'an old grudge' } },
  ],
  enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates],
});
export const FIVE_TEST_TESTIMONY: WorldPack = deepFreeze({ ...clonePlain(FIVE_TEST), id: 'five-test-testimony', rulesetVersion: 'v3', enabledTemplates: [...MIST_HARBOR_TESTIMONY.enabledTemplates] });
export const FIVE_TEST_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(FIVE_TEST), id: 'five-test-accomplice', rulesetVersion: 'v6', enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates, ...ACCOMPLICE_TEMPLATES] });
export const FIVE_TEST_TESTIMONY_ACCOMPLICE: WorldPack = deepFreeze({ ...clonePlain(FIVE_TEST), id: 'five-test-testimony-accomplice', rulesetVersion: 'v7', enabledTemplates: [...MIST_HARBOR_TESTIMONY.enabledTemplates, ...ACCOMPLICE_TEMPLATES] });
