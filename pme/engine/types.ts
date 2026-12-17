export type Id = string;
export type Difficulty = 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard'];
export type Locale = 'zh-Hant' | 'en';
export const LOCALES: readonly Locale[] = ['zh-Hant', 'en'];
export type Localized = Record<Locale, string>;

// ───────── 結果與錯誤 ─────────
export interface PmeError<C extends string = string> {
  code: C;
  message: string;
  path?: string;
  details?: Record<string, unknown>;
}
export type Result<T, E = PmeError> = { ok: true; value: T } | { ok: false; error: E };
export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });

// ───────── 世界 ─────────
export interface WorldPack {
  id: Id;
  version: string;
  rulesetVersion: string;
  name: Localized;
  people: { id: Id; name: Localized; motives: Id[] }[];
  rooms: { id: Id; name: Localized }[];
  /** 無向邊 */
  edges: [Id, Id][];
  weapons: { id: Id; name: Localized }[];
  motives: { id: Id; name: Localized }[];
  enabledTemplates: Id[];
  /** 房間的稱呼；省略時是「個／房間／rooms」 */
  place?: PlaceWords;
}
export interface PlaceWords { unit: string; noun: Localized; pluralEn: string }
export interface Truth {
  culpritId: Id;
  motiveId: Id;
  weaponId: Id;
  crimeRoomId: Id;
  /** 規則 v6 起：共犯的人物 ID；沒有共犯時是 NO_ACCOMPLICE。其他規則版本沒有這一欄 */
  accompliceId?: Id;
}
/** 「沒有共犯」的代號；人物 ID 不能使用這個字 */
export const NO_ACCOMPLICE = 'none';
export interface WorldState {
  truth: Truth;
  positions: Record<Id, Id>;
  /** 規則 v2 起：每件物件放在哪個房間 */
  objects?: Record<Id, Id>;
}

// ───────── 邏輯語法 ─────────
export type Predicate =
  | { op: 'CULPRIT_IS'; person: Id }
  | { op: 'WEAPON_IS'; weapon: Id }
  | { op: 'CRIME_ROOM_IS'; room: Id }
  | { op: 'PAIR_IS'; person: Id; motive: Id }
  | { op: 'AT'; person: Id; room: Id }
  | { op: 'ADJACENT'; a: Id; b: Id }
  /** 規則 v2：物件放在某個房間 */
  | { op: 'OBJECT_AT'; weapon: Id; room: Id }
  /** 規則 v2：人物和物件在同一個房間 */
  | { op: 'WITH'; person: Id; weapon: Id }
  /** 規則 v4：房間裡沒有人 */
  | { op: 'EMPTY'; room: Id }
  /** 規則 v3：某人說了這句話。兇手（和共犯）說的不成立，其他人說的成立 */
  | { op: 'SAID'; person: Id; claim: Predicate }
  /** 規則 v6：某人是共犯 */
  | { op: 'ACCOMPLICE_IS'; person: Id }
  /** 規則 v6：本案有共犯 */
  | { op: 'HAS_ACCOMPLICE' }
  | { op: 'NOT'; child: Predicate }
  | { op: 'AND' | 'OR'; children: Predicate[] };

// ───────── 線索 ─────────
export type ClueParams = Record<string, Id | number>;
export type Cost = 1 | 2 | 3;
export interface Clue {
  id: Id;
  templateId: Id;
  templateVersion: string;
  params: ClueParams;
  predicate: Predicate;
  topics: Id[];
  cost: Cost;
}
/** direct＝直接類；relational＝關聯類；indirect＝間接類（位置、相鄰） */
export type ClueCategory = 'direct' | 'relational' | 'indirect';
/** 模板家族：人物位置／關係、物件、動機／案發地 */
export type ClueFamily = 'whereabouts' | 'object' | 'motive-scene' | 'testimony' | 'accomplice';

// ───────── 推理證明 ─────────
export type FactField = 'culprit' | 'motive' | 'weapon' | 'crimeRoom' | 'position' | 'pair' | 'object' | 'emptyRoom' | 'accomplice';
export interface Fact {
  op: 'IS' | 'NOT';
  field: FactField;
  /** position 為人物 ID；object 為物件 ID */
  subject?: Id;
  value: Id;
}
export type RuleId =
  | 'DIRECT_ELIMINATION'
  | 'OR_ELIMINATION'
  | 'DISTINCT_POSITIONS'
  | 'LAST_PERSON_FOR_ROOM'
  | 'ADJACENCY'
  | 'CRIME_ROOM_LINK'
  | 'MOTIVE_LINK'
  | 'PAIR_ELIMINATION'
  | 'DISTINCT_OBJECTS'
  | 'LAST_OBJECT_FOR_ROOM'
  | 'SAME_ROOM'
  | 'OBJECT_LINK'
  | 'EMPTY_ROOM_LINK'
  | 'TESTIMONY_TRUSTED'
  | 'TESTIMONY_REVERSED'
  | 'TESTIMONY_TRUE'
  | 'TESTIMONY_FALSE'
  | 'TESTIMONY_CONFLICT'
  | 'TESTIMONY_ONE_LIAR'
  | 'ACCOMPLICE_LINK'
  | 'ACCOMPLICE_MOTIVE'
  | 'ACCOMPLICE_ADJACENT';
export interface ProofReason {
  ruleId: RuleId;
  clueIds: Id[];
  premises: Fact[];
  conclusions: Fact[];
}
export interface ProofStep {
  id: string;
  /** 這一步的主要規則；同一步併用多條規則時，完整清單在 reasons */
  ruleId: RuleId;
  inputClueIds: Id[];
  premiseStepIds: string[];
  derivedFacts: Fact[];
  depth: number;
  reasons: ProofReason[];
}
type BasicField = 'culprit' | 'motive' | 'weapon' | 'crimeRoom';
export type AnswerField = BasicField | 'accomplice';
/** 每個答案欄位一個值；只有共犯規則才有 accomplice */
export type AnswerRecord<T> = Record<BasicField, T> & { accomplice?: T };
/** 各規則版本共通的四欄；完整清單用 versions.ts 的 answerFieldsOf */
export const ANSWER_FIELDS: readonly BasicField[] = ['culprit', 'motive', 'weapon', 'crimeRoom'];

// ───────── 驗證報告 ─────────
export interface DifficultyMetrics {
  /** 難度代理值：四欄答案最淺完整證明的深度；人類規則解不完時為 null */
  proofDepth: number | null;
  fieldDepths: AnswerRecord<number | null>;
  /** 完成四欄證明至少需要幾層空間推理（位置互異、房間占滿、相鄰） */
  spatialDepth: number | null;
  humanSolvable: boolean;
  proofStepCount: number;
  /** 證明中用到間接類線索、且深度符合的答案欄位 */
  indirectChainFields: AnswerField[];
  /** 只靠直接類卡是否已有唯一解 */
  directOnlyUnique: boolean;
  /** 拿掉所有間接類卡後是否仍有唯一解；false 代表一定要做位置推理 */
  nonSpatialUnique: boolean;
  families: ClueFamily[];
  cardCount: number;
  /** 拿掉任何一張都會失去唯一解的關鍵卡 */
  essentialClueIds: Id[];
}
export type MinimumProof =
  | {
      status: 'computed';
      subsetsChecked: number;
      minClueCount: number;
      minClueExample: Id[];
      /** 張數最少的唯一解組合有幾組 */
      minClueSubsetCount: number;
      /** 不可再刪減的唯一解組合有幾組（替代推理路線） */
      irreducibleSubsetCount: number;
      minCost: number;
      minCostExample: Id[];
    }
  | { status: 'not-computed'; reason: string };
export interface ValidationReport {
  versions: {
    engine: string;
    pack: string;
    ruleset: string;
    templateSet: string;
    difficulty: string;
    proofRules: string;
    assembly: string;
  };
  initialWorldCount: number;
  initialAnswerCount: number;
  finalWorldCount: number;
  finalAnswerCount: number;
  containsGeneratedWorld: boolean;
  answerMatchesTruth: boolean;
  minimum: MinimumProof;
  accessibility: {
    allCluesPurchasable: boolean;
    offerCount: number;
    totalCost: number;
    budget: number;
    targetCost: number;
  };
  metrics: DifficultyMetrics;
  proof: ProofStep[];
  failures: PmeError[];
  passed: boolean;
}

// ───────── 案件 ─────────
export interface GenerationConfig {
  packId: Id;
  packVersion: string;
  seed: string;
  difficulty: Difficulty;
  maxAttempts: number;
}
export interface OfferMapping {
  offerId: Id;
  clueId: Id;
}
export interface PrivateCase {
  /** 私有檔案標記：含答案，禁止放進任何客戶端可取得的位置 */
  visibility: 'PRIVATE';
  id: Id;
  engineVersion: string;
  packId: Id;
  packVersion: string;
  rulesetVersion: string;
  templateSetVersion: string;
  seed: string;
  attempt: number;
  truth: Truth;
  world: WorldState;
  deck: Clue[];
  offers: OfferMapping[];
  budget: number;
  targetCost: number;
  difficulty: Difficulty;
  signatures: { case: string; answer: string; deck: string };
  report: ValidationReport;
}
export interface PublicOffer {
  offerId: Id;
  cost: number;
  topic: Id;
}
export interface PublicCase {
  id: Id;
  packId: Id;
  packVersion: string;
  rulesetVersion: string;
  publicRules: string[];
  difficulty: Difficulty;
  offers: PublicOffer[];
  budget: number;
  targetCost: number;
}
