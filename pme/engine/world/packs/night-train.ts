import type { WorldPack } from '../../types.ts';
import { clonePlain, deepFreeze } from '../../util/order.ts';
import { ACCOMPLICE_TEMPLATES, MIST_HARBOR_2_0 } from './mist-harbor.ts';

/**
 * 原創場景：夜行列車（工作名稱），規則 v4。
 * 五節車廂排成一列，四個人各在一節，剛好一節是空的；有人的車廂各放著一件物件。
 */
export const NIGHT_TRAIN: WorldPack = deepFreeze({
  id: 'night-train',
  version: '1.0.0',
  rulesetVersion: 'v4',
  name: { 'zh-Hant': '夜行列車', en: 'Night Train' },
  place: { unit: '節', noun: { 'zh-Hant': '車廂', en: 'car' }, pluralEn: 'cars' },
  people: [
    { id: 'P1', name: { 'zh-Hant': '車掌', en: 'the Conductor' }, motives: ['debt', 'blackmail'] },
    { id: 'P2', name: { 'zh-Hant': '歌手', en: 'the Singer' }, motives: ['jealousy', 'blackmail'] },
    { id: 'P3', name: { 'zh-Hant': '記者', en: 'the Journalist' }, motives: ['grudge', 'debt'] },
    { id: 'P4', name: { 'zh-Hant': '教授', en: 'the Professor' }, motives: ['jealousy', 'grudge'] },
  ],
  rooms: [
    { id: 'T1', name: { 'zh-Hant': '頭等車', en: 'the First-class Car' } },
    { id: 'T2', name: { 'zh-Hant': '餐車', en: 'the Dining Car' } },
    { id: 'T3', name: { 'zh-Hant': '臥鋪車', en: 'the Sleeping Car' } },
    { id: 'T4', name: { 'zh-Hant': '行李車', en: 'the Luggage Car' } },
    { id: 'T5', name: { 'zh-Hant': '觀景車', en: 'the Observation Car' } },
  ],
  edges: [['T1', 'T2'], ['T2', 'T3'], ['T3', 'T4'], ['T4', 'T5']],
  weapons: [
    { id: 'Q1', name: { 'zh-Hant': '懷錶', en: 'the Pocket Watch' } },
    { id: 'Q2', name: { 'zh-Hant': '雨傘', en: 'the Umbrella' } },
    { id: 'Q3', name: { 'zh-Hant': '圍巾', en: 'the Scarf' } },
    { id: 'Q4', name: { 'zh-Hant': '鋼筆', en: 'the Fountain Pen' } },
  ],
  motives: [
    { id: 'debt', name: { 'zh-Hant': '債務', en: 'debt' } },
    { id: 'blackmail', name: { 'zh-Hant': '勒索', en: 'blackmail' } },
    { id: 'jealousy', name: { 'zh-Hant': '嫉妒', en: 'jealousy' } },
    { id: 'grudge', name: { 'zh-Hant': '舊怨', en: 'an old grudge' } },
  ],
  enabledTemplates: [...MIST_HARBOR_2_0.enabledTemplates, 'room_empty', 'room_occupied'],
});

/** 夜行列車・證詞：規則 v5。空車廂和證詞同時使用。 */
export const NIGHT_TRAIN_TESTIMONY: WorldPack = deepFreeze({
  ...clonePlain(NIGHT_TRAIN),
  id: 'night-train-testimony',
  rulesetVersion: 'v5',
  enabledTemplates: [...NIGHT_TRAIN.enabledTemplates, 'say_at', 'say_not_at', 'say_with', 'say_next', 'say_object', 'say_empty'],
});

/** 夜行列車・共犯：規則 v8。 */
export const NIGHT_TRAIN_ACCOMPLICE: WorldPack = deepFreeze({
  ...clonePlain(NIGHT_TRAIN), id: 'night-train-accomplice', rulesetVersion: 'v8',
  enabledTemplates: [...NIGHT_TRAIN.enabledTemplates, ...ACCOMPLICE_TEMPLATES],
});
/** 夜行列車・證詞・共犯：規則 v9。 */
export const NIGHT_TRAIN_TESTIMONY_ACCOMPLICE: WorldPack = deepFreeze({
  ...clonePlain(NIGHT_TRAIN_TESTIMONY), id: 'night-train-testimony-accomplice', rulesetVersion: 'v9',
  enabledTemplates: [...NIGHT_TRAIN_TESTIMONY.enabledTemplates, ...ACCOMPLICE_TEMPLATES],
});
