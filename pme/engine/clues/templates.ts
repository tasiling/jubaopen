import type { ClueCategory, ClueFamily, ClueParams, Cost, Id, Locale, Localized, PlaceWords, Predicate, WorldPack } from '../types.ts';
import { compareIds, must } from '../util/order.ts';
import { rulesetsWith, SUPPORTED_RULESETS } from '../versions.ts';

export type TemplateCoverage = 'suspect' | 'object' | 'crime-room' | 'motive' | 'position' | 'adjacency' | 'object-place' | 'testimony' | 'accomplice';

/** 索取／交換介面用的泛化標籤；固定七種，不含任何具體人物、房間或物件。 */
export const TOPICS = {
  suspect: { 'zh-Hant': '嫌疑人', en: 'Suspects' },
  object: { 'zh-Hant': '物件', en: 'Objects' },
  scene: { 'zh-Hant': '案發地點', en: 'Crime scene' },
  motive: { 'zh-Hant': '動機', en: 'Motives' },
  whereabouts: { 'zh-Hant': '行蹤', en: 'Whereabouts' },
  testimony: { 'zh-Hant': '證詞', en: 'Testimony' },
  accomplice: { 'zh-Hant': '共犯', en: 'Accomplice' },
} as const satisfies Record<string, Localized>;
export type TopicId = keyof typeof TOPICS;

export interface ClueTemplate {
  readonly id: Id;
  readonly version: string;
  readonly rulesets: readonly string[];
  readonly category: ClueCategory;
  readonly family: ClueFamily;
  readonly coverage: TemplateCoverage;
  /** 列出所有合法參數；順序固定 */
  enumerateParams(pack: WorldPack): ClueParams[];
  buildPredicate(params: ClueParams): Predicate;
  render(params: ClueParams, locale: Locale, pack: WorldPack): string;
  topic(params: ClueParams): TopicId;
  cost(params: ClueParams): Cost;
}

// ───────── 參數與名稱 ─────────
const str = (params: ClueParams, key: string): Id => {
  const v = params[key];
  if (typeof v !== 'string') throw new Error(`線索參數 ${key} 缺少或型別不符`);
  return v;
};
const ids = (rows: readonly { id: Id }[]): Id[] => rows.map((r) => r.id).sort(compareIds);
const pairsOf = <T>(items: readonly T[]): [T, T][] => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b] as [T, T]));
const nameIn = (rows: readonly { id: Id; name: Localized }[], id: Id, locale: Locale): string =>
  must(rows.find((r) => r.id === id), `名稱 ${id}`).name[locale];
/** 中文「或」：前一個名稱以英數結尾時補一個空格，例如「展示物 A 或展示物 B」 */
const orZh = (a: string, b: string): string => `${a}${/[A-Za-z0-9]$/.test(a) ? ' ' : ''}或${b}`;
/** 英文句首大寫 */
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const ROOM_WORDS: PlaceWords = { unit: '個', noun: { 'zh-Hant': '房間', en: 'room' }, pluralEn: 'rooms' };
export const placeOf = (pack: WorldPack): PlaceWords => pack.place ?? ROOM_WORDS;
/** 物件也放在房間裡的規則版本 */
const WITH_OBJECTS = rulesetsWith((f) => f.objects === 'room');
const WITH_TESTIMONY = rulesetsWith((f) => f.testimony);
const WITH_EMPTY_ROOM = rulesetsWith((f) => f.emptyRooms > 0);
const WITH_ACCOMPLICE = rulesetsWith((f) => f.accomplice);

interface Names {
  person(key: string): string;
  room(key: string): string;
  weapon(key: string): string;
  motive(key: string): string;
  /** 兩個參數是不是同一人；證詞用來決定要不要說「我」 */
  same(a: string, b: string): boolean;
  place: PlaceWords;
}
interface Spec {
  id: Id;
  category: ClueCategory;
  family: ClueFamily;
  coverage: TemplateCoverage;
  topic: TopicId;
  cost: Cost;
  /** 預設所有規則版本都支援 */
  rulesets?: readonly string[];
  params(pack: WorldPack): ClueParams[];
  predicate(get: (key: string) => Id): Predicate;
  text: Record<Locale, (n: Names) => string>;
}

/** 文字只能透過參數鍵取得名稱，所以文字與條件必定使用同一組參數。 */
const define = (s: Spec): ClueTemplate => ({
  id: s.id,
  version: '1.0.0',
  rulesets: s.rulesets ?? SUPPORTED_RULESETS,
  category: s.category,
  family: s.family,
  coverage: s.coverage,
  enumerateParams: (pack) => s.params(pack),
  buildPredicate: (params) => s.predicate((k) => str(params, k)),
  render: (params, locale, pack) =>
    s.text[locale]({
      person: (k) => nameIn(pack.people, str(params, k), locale),
      room: (k) => nameIn(pack.rooms, str(params, k), locale),
      weapon: (k) => nameIn(pack.weapons, str(params, k), locale),
      motive: (k) => nameIn(pack.motives, str(params, k), locale),
      same: (a, b) => str(params, a) === str(params, b),
      place: placeOf(pack),
    }),
  topic: () => s.topic,
  cost: () => s.cost,
});

// ───────── 參數枚舉 ─────────
const eachPerson = (p: WorldPack): ClueParams[] => ids(p.people).map((person) => ({ person }));
const eachWeapon = (p: WorldPack): ClueParams[] => ids(p.weapons).map((weapon) => ({ weapon }));
const eachRoom = (p: WorldPack): ClueParams[] => ids(p.rooms).map((room) => ({ room }));
const eachPersonRoom = (p: WorldPack): ClueParams[] => ids(p.people).flatMap((person) => ids(p.rooms).map((room) => ({ person, room })));
const eachWeaponRoom = (p: WorldPack): ClueParams[] => ids(p.weapons).flatMap((weapon) => ids(p.rooms).map((room) => ({ weapon, room })));
const eachPersonWeapon = (p: WorldPack): ClueParams[] => ids(p.people).flatMap((person) => ids(p.weapons).map((weapon) => ({ person, weapon })));
const eachTwoPeople = (p: WorldPack): ClueParams[] => pairsOf(ids(p.people)).map(([a, b]) => ({ a, b }));
const legalPairs = (p: WorldPack): { person: Id; motive: Id }[] =>
  ids(p.people).flatMap((person) =>
    [...must(p.people.find((x) => x.id === person), person).motives].sort(compareIds).map((motive) => ({ person, motive })));

interface TestimonySpec {
  id: Id;
  rulesets?: readonly string[];
  params(pack: WorldPack): ClueParams[];
  claim(get: (key: string) => Id): Predicate;
  zh(n: Names, who: string): string;
  /** whole 為真時，文字就是完整子句，不另外補主詞和動詞 */
  en(n: Names, who: string): string;
  whole?: boolean;
}
/** 證詞模板：條件一律是 SAID(說話的人, 內容)，文字一律註明是誰說的，所以真假可以由公開規則判斷。 */
const testimony = (s: TestimonySpec): ClueTemplate[] => [define({
  id: s.id, category: 'indirect', family: 'testimony', coverage: 'testimony', topic: 'testimony', cost: 2, rulesets: s.rulesets ?? WITH_TESTIMONY,
  params: s.params,
  predicate: (g) => ({ op: 'SAID', person: g('person'), claim: s.claim(g) }),
  text: {
    'zh-Hant': (n) => `${n.person('person')}的證詞：「調查時點，${s.zh(n, s.id === 'say_next' ? n.person('who') : s.whole ? '' : n.same('person', 'who') ? '我' : n.person('who'))}。」`,
    en: (n) => {
      const body = s.whole ? s.en(n, '') : s.en(n, `${n.same('person', 'who') ? 'I' : n.person('who')} was`);
      return `${cap(n.person('person'))} said: "At the time under investigation, ${body}."`;
    },
  },
})];

/** 共犯模板：都是直接說明誰是不是共犯、有沒有共犯；案情一律註明「本案」。費用一律 2，從費用看不出有沒有共犯。
 * 只在某一邊成立的說法都成對：有共犯／沒有共犯、有共犯是某兩人之一／沒有共犯且兇手是某兩人之一，
 * 兩種案件的線索才會一樣多、一樣貴。不提供「某人不是共犯」：沒有共犯的案件裡它是多餘的，不會被選進牌組，
 * 玩家一看到它就等於知道有共犯。 */
const accomplice = (id: Id, params: Spec['params'], predicate: Spec['predicate'], zh: (n: Names) => string, en: (n: Names) => string): ClueTemplate[] =>
  [define({ id, category: 'direct', family: 'accomplice', coverage: 'accomplice', topic: 'accomplice', cost: 2, rulesets: WITH_ACCOMPLICE, params, predicate, text: { 'zh-Hant': zh, en } })];

export const CLUE_TEMPLATES: readonly ClueTemplate[] = [
  define({
    id: 'culprit_not', category: 'direct', family: 'motive-scene', coverage: 'suspect', topic: 'suspect', cost: 2,
    params: eachPerson,
    predicate: (g) => ({ op: 'NOT', child: { op: 'CULPRIT_IS', person: g('person') } }),
    text: {
      'zh-Hant': (n) => `${n.person('person')}已被排除為本案兇手。`,
      en: (n) => `${cap(n.person('person'))} has been ruled out as the culprit in this case.`,
    },
  }),
  define({
    id: 'weapon_not', category: 'direct', family: 'object', coverage: 'object', topic: 'object', cost: 1,
    params: eachWeapon,
    predicate: (g) => ({ op: 'NOT', child: { op: 'WEAPON_IS', weapon: g('weapon') } }),
    text: {
      'zh-Hant': (n) => `本案使用的物件不是${n.weapon('weapon')}。`,
      en: (n) => `The object used in this case is not ${n.weapon('weapon')}.`,
    },
  }),
  define({
    id: 'weapon_either', category: 'direct', family: 'object', coverage: 'object', topic: 'object', cost: 1,
    params: (p) => pairsOf(ids(p.weapons)).map(([weapon1, weapon2]) => ({ weapon1, weapon2 })),
    predicate: (g) => ({ op: 'OR', children: [{ op: 'WEAPON_IS', weapon: g('weapon1') }, { op: 'WEAPON_IS', weapon: g('weapon2') }] }),
    text: {
      'zh-Hant': (n) => `本案使用的物件是${orZh(n.weapon('weapon1'), n.weapon('weapon2'))}。`,
      en: (n) => `The object used in this case is ${n.weapon('weapon1')} or ${n.weapon('weapon2')}.`,
    },
  }),
  define({
    // 世界包 1.1.0 起啟用，只用在簡單級；1.0.0 沒有這個模板
    id: 'weapon_is', category: 'direct', family: 'object', coverage: 'object', topic: 'object', cost: 3,
    params: eachWeapon,
    predicate: (g) => ({ op: 'WEAPON_IS', weapon: g('weapon') }),
    text: {
      'zh-Hant': (n) => `本案使用的物件是${n.weapon('weapon')}。`,
      en: (n) => `The object used in this case is ${n.weapon('weapon')}.`,
    },
  }),
  define({
    id: 'crime_room_is', category: 'direct', family: 'motive-scene', coverage: 'crime-room', topic: 'scene', cost: 3,
    params: eachRoom,
    predicate: (g) => ({ op: 'CRIME_ROOM_IS', room: g('room') }),
    text: {
      'zh-Hant': (n) => `本案的案發地點是${n.room('room')}。`,
      en: (n) => `The crime in this case took place in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'crime_room_not', category: 'direct', family: 'motive-scene', coverage: 'crime-room', topic: 'scene', cost: 1,
    params: eachRoom,
    predicate: (g) => ({ op: 'NOT', child: { op: 'CRIME_ROOM_IS', room: g('room') } }),
    text: {
      'zh-Hant': (n) => `本案的案發地點不是${n.room('room')}。`,
      en: (n) => `The crime in this case did not take place in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'pair_not', category: 'relational', family: 'motive-scene', coverage: 'motive', topic: 'motive', cost: 1,
    params: legalPairs,
    predicate: (g) => ({ op: 'NOT', child: { op: 'PAIR_IS', person: g('person'), motive: g('motive') } }),
    text: {
      'zh-Hant': (n) => `本案不是${n.person('person')}因${n.motive('motive')}所犯。`,
      en: (n) => `This case was not committed by ${n.person('person')} over ${n.motive('motive')}.`,
    },
  }),
  define({
    // 兩個分支必須是不同人物；同一人的兩種動機等於直接公布兇手，不列入參數
    id: 'pair_either', category: 'relational', family: 'motive-scene', coverage: 'motive', topic: 'motive', cost: 3,
    params: (p) => pairsOf(legalPairs(p)).filter(([x, y]) => x.person !== y.person)
      .map(([x, y]) => ({ person1: x.person, motive1: x.motive, person2: y.person, motive2: y.motive })),
    predicate: (g) => ({
      op: 'OR',
      children: [
        { op: 'PAIR_IS', person: g('person1'), motive: g('motive1') },
        { op: 'PAIR_IS', person: g('person2'), motive: g('motive2') },
      ],
    }),
    text: {
      'zh-Hant': (n) => `本案是${n.person('person1')}因${n.motive('motive1')}所犯，或${n.person('person2')}因${n.motive('motive2')}所犯。`,
      en: (n) => `This case was committed by ${n.person('person1')} over ${n.motive('motive1')}, or by ${n.person('person2')} over ${n.motive('motive2')}.`,
    },
  }),
  define({
    id: 'position_is', category: 'indirect', family: 'whereabouts', coverage: 'position', topic: 'whereabouts', cost: 2,
    params: eachPersonRoom,
    predicate: (g) => ({ op: 'AT', person: g('person'), room: g('room') }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('person')}位於${n.room('room')}。`,
      en: (n) => `At the time under investigation, ${n.person('person')} was in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'position_not', category: 'indirect', family: 'whereabouts', coverage: 'position', topic: 'whereabouts', cost: 1,
    params: eachPersonRoom,
    predicate: (g) => ({ op: 'NOT', child: { op: 'AT', person: g('person'), room: g('room') } }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('person')}不在${n.room('room')}。`,
      en: (n) => `At the time under investigation, ${n.person('person')} was not in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'position_either', category: 'indirect', family: 'whereabouts', coverage: 'position', topic: 'whereabouts', cost: 1,
    params: (p) => ids(p.people).flatMap((person) => pairsOf(ids(p.rooms)).map(([room1, room2]) => ({ person, room1, room2 }))),
    predicate: (g) => ({
      op: 'OR',
      children: [{ op: 'AT', person: g('person'), room: g('room1') }, { op: 'AT', person: g('person'), room: g('room2') }],
    }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('person')}位於${orZh(n.room('room1'), n.room('room2'))}。`,
      en: (n) => `At the time under investigation, ${n.person('person')} was in ${n.room('room1')} or ${n.room('room2')}.`,
    },
  }),
  define({
    id: 'adjacent', category: 'indirect', family: 'whereabouts', coverage: 'adjacency', topic: 'whereabouts', cost: 2,
    params: eachTwoPeople,
    predicate: (g) => ({ op: 'ADJACENT', a: g('a'), b: g('b') }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('a')}與${n.person('b')}位於相鄰的${n.place.noun['zh-Hant']}。`,
      en: (n) => `At the time under investigation, ${n.person('a')} and ${n.person('b')} were in adjacent ${n.place.pluralEn}.`,
    },
  }),
  define({
    id: 'nonadjacent', category: 'indirect', family: 'whereabouts', coverage: 'adjacency', topic: 'whereabouts', cost: 1,
    params: eachTwoPeople,
    predicate: (g) => ({ op: 'NOT', child: { op: 'ADJACENT', a: g('a'), b: g('b') } }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('a')}與${n.person('b')}所在的${n.place.noun['zh-Hant']}不相鄰。`,
      en: (n) => `At the time under investigation, ${n.person('a')} and ${n.person('b')} were in ${n.place.pluralEn} that are not adjacent.`,
    },
  }),
  // ───── 規則 v2 起：物件也放在房間裡 ─────
  define({
    id: 'object_is', category: 'indirect', family: 'object', coverage: 'object-place', topic: 'object', cost: 2, rulesets: WITH_OBJECTS,
    params: eachWeaponRoom,
    predicate: (g) => ({ op: 'OBJECT_AT', weapon: g('weapon'), room: g('room') }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.weapon('weapon')}放在${n.room('room')}。`,
      en: (n) => `At the time under investigation, ${n.weapon('weapon')} was in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'object_not', category: 'indirect', family: 'object', coverage: 'object-place', topic: 'object', cost: 1, rulesets: WITH_OBJECTS,
    params: eachWeaponRoom,
    predicate: (g) => ({ op: 'NOT', child: { op: 'OBJECT_AT', weapon: g('weapon'), room: g('room') } }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.weapon('weapon')}不在${n.room('room')}。`,
      en: (n) => `At the time under investigation, ${n.weapon('weapon')} was not in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'object_either', category: 'indirect', family: 'object', coverage: 'object-place', topic: 'object', cost: 1, rulesets: WITH_OBJECTS,
    params: (p) => ids(p.weapons).flatMap((weapon) => pairsOf(ids(p.rooms)).map(([room1, room2]) => ({ weapon, room1, room2 }))),
    predicate: (g) => ({
      op: 'OR',
      children: [{ op: 'OBJECT_AT', weapon: g('weapon'), room: g('room1') }, { op: 'OBJECT_AT', weapon: g('weapon'), room: g('room2') }],
    }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.weapon('weapon')}放在${orZh(n.room('room1'), n.room('room2'))}。`,
      en: (n) => `At the time under investigation, ${n.weapon('weapon')} was in ${n.room('room1')} or ${n.room('room2')}.`,
    },
  }),
  define({
    id: 'with_is', category: 'indirect', family: 'object', coverage: 'object-place', topic: 'object', cost: 2, rulesets: WITH_OBJECTS,
    params: eachPersonWeapon,
    predicate: (g) => ({ op: 'WITH', person: g('person'), weapon: g('weapon') }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('person')}和${n.weapon('weapon')}在同一${n.place.unit}${n.place.noun['zh-Hant']}。`,
      en: (n) => `At the time under investigation, ${n.person('person')} and ${n.weapon('weapon')} were in the same ${n.place.noun.en}.`,
    },
  }),
  define({
    id: 'with_not', category: 'indirect', family: 'object', coverage: 'object-place', topic: 'object', cost: 1, rulesets: WITH_OBJECTS,
    params: eachPersonWeapon,
    predicate: (g) => ({ op: 'NOT', child: { op: 'WITH', person: g('person'), weapon: g('weapon') } }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.person('person')}和${n.weapon('weapon')}不在同一${n.place.unit}${n.place.noun['zh-Hant']}。`,
      en: (n) => `At the time under investigation, ${n.person('person')} and ${n.weapon('weapon')} were not in the same ${n.place.noun.en}.`,
    },
  }),
  // ───── 規則 v4 起：有一個房間是空的 ─────
  define({
    id: 'room_empty', category: 'indirect', family: 'whereabouts', coverage: 'position', topic: 'whereabouts', cost: 2, rulesets: WITH_EMPTY_ROOM,
    params: eachRoom,
    predicate: (g) => ({ op: 'EMPTY', room: g('room') }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.room('room')}沒有人。`,
      en: (n) => `At the time under investigation, there was nobody in ${n.room('room')}.`,
    },
  }),
  define({
    id: 'room_occupied', category: 'indirect', family: 'whereabouts', coverage: 'position', topic: 'whereabouts', cost: 1, rulesets: WITH_EMPTY_ROOM,
    params: eachRoom,
    predicate: (g) => ({ op: 'NOT', child: { op: 'EMPTY', room: g('room') } }),
    text: {
      'zh-Hant': (n) => `調查時點，${n.room('room')}有人。`,
      en: (n) => `At the time under investigation, there was somebody in ${n.room('room')}.`,
    },
  }),
  // ───── 規則 v6 起：共犯 ─────
  ...accomplice('accomplice_exists', () => [{}], () => ({ op: 'HAS_ACCOMPLICE' }), () => '本案有共犯。', () => 'There was an accomplice in this case.'),
  ...accomplice('accomplice_none', () => [{}], () => ({ op: 'NOT', child: { op: 'HAS_ACCOMPLICE' } }), () => '本案沒有共犯。', () => 'There was no accomplice in this case.'),
  ...accomplice('accomplice_either', (p) => pairsOf(ids(p.people)).map(([person1, person2]) => ({ person1, person2 })),
    (g) => ({ op: 'OR', children: [{ op: 'ACCOMPLICE_IS', person: g('person1') }, { op: 'ACCOMPLICE_IS', person: g('person2') }] }),
    (n) => `本案有共犯，是${orZh(n.person('person1'), n.person('person2'))}。`, (n) => `There was an accomplice in this case: ${n.person('person1')} or ${n.person('person2')}.`),
  ...accomplice('acted_alone', (p) => pairsOf(ids(p.people)).map(([person1, person2]) => ({ person1, person2 })),
    (g) => ({ op: 'AND', children: [{ op: 'NOT', child: { op: 'HAS_ACCOMPLICE' } }, { op: 'OR', children: [{ op: 'CULPRIT_IS', person: g('person1') }, { op: 'CULPRIT_IS', person: g('person2') }] }] }),
    (n) => `本案沒有共犯，兇手是${orZh(n.person('person1'), n.person('person2'))}。`, (n) => `There was no accomplice in this case, and the culprit was ${n.person('person1')} or ${n.person('person2')}.`),
  ...accomplice('not_involved', eachPerson, (g) => ({ op: 'AND', children: [{ op: 'NOT', child: { op: 'CULPRIT_IS', person: g('person') } }, { op: 'NOT', child: { op: 'ACCOMPLICE_IS', person: g('person') } }] }),
    (n) => `${n.person('person')}和本案無關，不是兇手，也不是共犯。`, (n) => `${cap(n.person('person'))} was not involved in this case, neither as the culprit nor as the accomplice.`),
  // ───── 規則 v3 起：證詞。person 是說話的人；費用一律相同，卡背看不出差別 ─────
  ...testimony({
    id: 'say_at',
    params: (p) => ids(p.people).flatMap((person) => ids(p.people).flatMap((who) => ids(p.rooms).map((room) => ({ person, who, room })))),
    claim: (g) => ({ op: 'AT', person: g('who'), room: g('room') }),
    zh: (n, who) => `${who}在${n.room('room')}`,
    en: (n, who) => `${who} in ${n.room('room')}`,
  }),
  ...testimony({
    id: 'say_not_at',
    params: (p) => ids(p.people).flatMap((person) => ids(p.people).flatMap((who) => ids(p.rooms).map((room) => ({ person, who, room })))),
    claim: (g) => ({ op: 'NOT', child: { op: 'AT', person: g('who'), room: g('room') } }),
    zh: (n, who) => `${who}不在${n.room('room')}`,
    en: (n, who) => `${who} not in ${n.room('room')}`,
  }),
  ...testimony({
    id: 'say_with',
    params: (p) => ids(p.people).flatMap((person) => ids(p.people).flatMap((who) => ids(p.weapons).map((weapon) => ({ person, who, weapon })))),
    claim: (g) => ({ op: 'WITH', person: g('who'), weapon: g('weapon') }),
    zh: (n, who) => `${who}和${n.weapon('weapon')}在同一${n.place.unit}${n.place.noun['zh-Hant']}`,
    en: (n, who) => `${who} in the same ${n.place.noun.en} as ${n.weapon('weapon')}`,
  }),
  ...testimony({
    id: 'say_next',
    params: (p) => ids(p.people).flatMap((person) => ids(p.people).filter((who) => who !== person).map((who) => ({ person, who }))),
    claim: (g) => ({ op: 'ADJACENT', a: g('person'), b: g('who') }),
    zh: (n, who) => `我和${who}在相鄰的${n.place.noun['zh-Hant']}`,
    en: (n) => `I was next to the ${n.place.noun.en} that ${n.person('who')} was in`,
    whole: true,
  }),
  ...testimony({
    id: 'say_object',
    params: (p) => ids(p.people).flatMap((person) => ids(p.weapons).flatMap((weapon) => ids(p.rooms).map((room) => ({ person, weapon, room })))),
    claim: (g) => ({ op: 'OBJECT_AT', weapon: g('weapon'), room: g('room') }),
    zh: (n) => `${n.weapon('weapon')}在${n.room('room')}`,
    en: (n) => `${n.weapon('weapon')} was in ${n.room('room')}`,
    whole: true,
  }),
  ...testimony({
    id: 'say_empty', rulesets: rulesetsWith((f) => f.testimony && f.emptyRooms > 0),
    params: (p) => ids(p.people).flatMap((person) => ids(p.rooms).map((room) => ({ person, room }))),
    claim: (g) => ({ op: 'EMPTY', room: g('room') }),
    zh: (n) => `${n.room('room')}沒有人`,
    en: (n) => `there was nobody in ${n.room('room')}`,
    whole: true,
  }),
];

const byId = new Map(CLUE_TEMPLATES.map((t) => [t.id, t]));
export const findTemplate = (id: Id): ClueTemplate | undefined => byId.get(id);
export const templateOf = (id: Id): ClueTemplate => must(byId.get(id), `線索模板 ${id}`);
