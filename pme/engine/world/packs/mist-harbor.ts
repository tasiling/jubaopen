import type { WorldPack } from '../../types.ts';
import { clonePlain, deepFreeze } from '../../util/order.ts';

/**
 * 原創測試世界：霧港宅邸（工作名稱）。
 * 1.0.0 完全依照規格書第 1.1 節與第 5 節的十二種初始模板。
 */
const base: WorldPack = {
  id: 'mist-harbor',
  version: '1.0.0',
  rulesetVersion: 'v1',
  name: { 'zh-Hant': '霧港宅邸', en: 'Mist Harbor Manor' },
  people: [
    { id: 'A', name: { 'zh-Hant': '銀行家', en: 'the Banker' }, motives: ['debt', 'inheritance'] },
    { id: 'B', name: { 'zh-Hant': '醫生', en: 'the Doctor' }, motives: ['reputation', 'debt'] },
    { id: 'C', name: { 'zh-Hant': '作家', en: 'the Writer' }, motives: ['reputation', 'rivalry'] },
    { id: 'D', name: { 'zh-Hant': '收藏家', en: 'the Collector' }, motives: ['inheritance', 'rivalry'] },
  ],
  rooms: [
    { id: 'L', name: { 'zh-Hant': '圖書室', en: 'the Library' } },
    { id: 'H', name: { 'zh-Hant': '大廳', en: 'the Hall' } },
    { id: 'S', name: { 'zh-Hant': '書房', en: 'the Study' } },
    { id: 'G', name: { 'zh-Hant': '溫室', en: 'the Greenhouse' } },
  ],
  edges: [['L', 'H'], ['H', 'S'], ['S', 'G']],
  weapons: [
    { id: 'W1', name: { 'zh-Hant': '展示物 A', en: 'Exhibit A' } },
    { id: 'W2', name: { 'zh-Hant': '展示物 B', en: 'Exhibit B' } },
    { id: 'W3', name: { 'zh-Hant': '展示物 C', en: 'Exhibit C' } },
  ],
  motives: [
    { id: 'debt', name: { 'zh-Hant': '債務', en: 'debt' } },
    { id: 'inheritance', name: { 'zh-Hant': '繼承權', en: 'inheritance' } },
    { id: 'reputation', name: { 'zh-Hant': '名譽', en: 'reputation' } },
    { id: 'rivalry', name: { 'zh-Hant': '競爭', en: 'rivalry' } },
  ],
  enabledTemplates: [
    'culprit_not', 'weapon_not', 'weapon_either', 'crime_room_is', 'crime_room_not', 'pair_not',
    'pair_either', 'position_is', 'position_not', 'adjacent', 'nonadjacent', 'position_either',
  ],
};
export const MIST_HARBOR_1_0: WorldPack = deepFreeze(base);

/**
 * 1.1.0：2026-12-17 核可的修訂。
 * 規格書的十二種模板下，任何案件至少要五張卡才有唯一解，簡單級「三至四張」在數學上不可達
 * （證據：`npm run feasibility -- --pack-version 1.0.0` 與驗收報告）。
 * 修訂只把 weapon_either 換成 weapon_is：三個物件時 weapon_either 與 weapon_not 邏輯完全等價，
 * 換掉不損失任何推理內容；門檻數字一個都沒有改。
 */
export const MIST_HARBOR_1_1: WorldPack = deepFreeze({
  ...clonePlain(base),
  version: '1.1.0',
  enabledTemplates: base.enabledTemplates.map((t) => (t === 'weapon_either' ? 'weapon_is' : t)),
});

/**
 * 2.0.0：規則 v2，目前的預設世界包。
 * 四件物件各放在一個房間，使用的物件就是案發房間裡的那一件，所以物件線索能和人物、房間互相推理。
 */
export const MIST_HARBOR_2_0: WorldPack = deepFreeze({
  ...clonePlain(base),
  version: '2.0.0',
  rulesetVersion: 'v2',
  weapons: [
    { id: 'O1', name: { 'zh-Hant': '羅盤', en: 'the Compass' } },
    { id: 'O2', name: { 'zh-Hant': '燭台', en: 'the Candlestick' } },
    { id: 'O3', name: { 'zh-Hant': '紙鎮', en: 'the Paperweight' } },
    { id: 'O4', name: { 'zh-Hant': '手杖', en: 'the Cane' } },
  ],
  enabledTemplates: [...base.enabledTemplates, 'object_is', 'object_not', 'object_either', 'with_is', 'with_not'],
});

/** 霧港宅邸・證詞：同一個場景，規則 v3。四名嫌疑人各有一句證詞，兇手說假話、其他人說真話。 */
export const MIST_HARBOR_TESTIMONY: WorldPack = deepFreeze({
  ...clonePlain(MIST_HARBOR_2_0),
  id: 'mist-harbor-testimony',
  version: '1.0.0',
  rulesetVersion: 'v3',
  enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates, 'say_at', 'say_not_at', 'say_with', 'say_next', 'say_object'],
});

/** 共犯規則（v6 起）使用的線索模板 */
export const ACCOMPLICE_TEMPLATES = ['accomplice_exists', 'accomplice_none', 'accomplice_either', 'acted_alone', 'not_involved'];
/** 霧港宅邸・共犯：規則 v6。可能有一名共犯，他和兇手有同一個動機，而且就在案發地點隔壁。 */
export const MIST_HARBOR_ACCOMPLICE: WorldPack = deepFreeze({
  ...clonePlain(MIST_HARBOR_2_0), id: 'mist-harbor-accomplice', version: '1.0.0', rulesetVersion: 'v6',
  enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates, ...ACCOMPLICE_TEMPLATES],
});
/** 霧港宅邸・證詞・共犯：規則 v7。兇手和共犯都說假話。 */
export const MIST_HARBOR_TESTIMONY_ACCOMPLICE: WorldPack = deepFreeze({
  ...clonePlain(MIST_HARBOR_TESTIMONY), id: 'mist-harbor-testimony-accomplice', version: '1.0.0', rulesetVersion: 'v7',
  enabledTemplates: [...MIST_HARBOR_TESTIMONY.enabledTemplates, ...ACCOMPLICE_TEMPLATES],
});
