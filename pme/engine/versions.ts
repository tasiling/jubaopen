import type { AnswerField } from './types.ts';
import { ANSWER_FIELDS } from './types.ts';

/** 引擎程式的版本。案件內容的版本另外依規則版本固定，見 contentVersions。 */
export const ENGINE_VERSION = '4.0.0';

/** 規則版本的差異集中在這裡；其他模組只看特徵，不比對版本名稱。 */
export interface RulesetFeatures {
  /** free：物件和房間無關（v1）；room：有人的房間各放一件，使用的就是案發地點裡的那一件 */
  objects: 'free' | 'room';
  /** 沒有人也沒有物件的房間數 */
  emptyRooms: 0 | 1;
  /** 每名嫌疑人各有一句證詞；兇手說假話，其他人說真話 */
  testimony: boolean;
  /** 可能有一名共犯，也可能沒有。共犯和兇手有同一個動機，所在的房間和案發地點相鄰；有證詞時，共犯也說假話 */
  accomplice: boolean;
}
const RULESETS: Readonly<Record<string, RulesetFeatures>> = {
  v1: { objects: 'free', emptyRooms: 0, testimony: false, accomplice: false },
  v2: { objects: 'room', emptyRooms: 0, testimony: false, accomplice: false },
  v3: { objects: 'room', emptyRooms: 0, testimony: true, accomplice: false },
  v4: { objects: 'room', emptyRooms: 1, testimony: false, accomplice: false },
  v5: { objects: 'room', emptyRooms: 1, testimony: true, accomplice: false },
  v6: { objects: 'room', emptyRooms: 0, testimony: false, accomplice: true },
  v7: { objects: 'room', emptyRooms: 0, testimony: true, accomplice: true },
  v8: { objects: 'room', emptyRooms: 1, testimony: false, accomplice: true },
  v9: { objects: 'room', emptyRooms: 1, testimony: true, accomplice: true },
};
export const SUPPORTED_RULESETS: readonly string[] = Object.keys(RULESETS);
export function featuresOf(ruleset: string): RulesetFeatures {
  const f = SUPPORTED_RULESETS.includes(ruleset) ? RULESETS[ruleset] : undefined;
  if (!f) throw new Error(`不支援的規則版本 ${ruleset}`);
  return f;
}

/** 有某個特徵的全部規則版本；線索模板用來宣告支援範圍。 */
export const rulesetsWith = (test: (f: RulesetFeatures) => boolean): string[] => SUPPORTED_RULESETS.filter((r) => test(featuresOf(r)));
/** 玩家必須回答的欄位：一般四欄，有共犯規則時是五欄。 */
export const answerFieldsOf = (ruleset: string): readonly AnswerField[] => (featuresOf(ruleset).accomplice ? [...ANSWER_FIELDS, 'accomplice'] : ANSWER_FIELDS);

export const DIFFICULTY_VERSION = 'difficulty-v1.0';
export const RATING_VERSION = 'rating-1';

export interface ContentVersions { engine: string; templateSet: string; proofRules: string; assembly: string }
/**
 * 影響案件內容的版本，依規則版本分開固定。
 * 新增規則版本時加一列，不改舊的；這樣舊世界包用同一個種子，仍會得到完全相同的案件。
 * 任何會改變既有規則版本輸出的修改，都必須升該列的版本號（固定雜湊測試會提醒）。
 */
const CONTENT: Readonly<Record<string, ContentVersions>> = {
  v1: { engine: '1.0.0', templateSet: 'templates-1', proofRules: 'human-rules-1', assembly: 'assembly-1' },
  v2: { engine: '2.0.0', templateSet: 'templates-2', proofRules: 'human-rules-2', assembly: 'assembly-2' },
  v3: { engine: '3.0.0', templateSet: 'templates-3', proofRules: 'human-rules-3', assembly: 'assembly-3' },
  v4: { engine: '3.0.0', templateSet: 'templates-3', proofRules: 'human-rules-3', assembly: 'assembly-3' },
  v5: { engine: '3.0.0', templateSet: 'templates-3', proofRules: 'human-rules-3', assembly: 'assembly-3' },
  v6: { engine: '4.0.0', templateSet: 'templates-4', proofRules: 'human-rules-4', assembly: 'assembly-4' },
  v7: { engine: '4.0.0', templateSet: 'templates-4', proofRules: 'human-rules-4', assembly: 'assembly-4' },
  v8: { engine: '4.0.0', templateSet: 'templates-4', proofRules: 'human-rules-4', assembly: 'assembly-4' },
  v9: { engine: '4.0.0', templateSet: 'templates-4', proofRules: 'human-rules-4', assembly: 'assembly-4' },
};
export function contentVersions(ruleset: string): ContentVersions {
  const v = CONTENT[ruleset];
  if (!v) throw new Error(`不支援的規則版本 ${ruleset}`);
  return v;
}
