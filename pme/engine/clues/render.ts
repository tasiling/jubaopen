import type { Clue, Id, Locale, Localized, WorldPack } from '../types.ts';
import { must } from '../util/order.ts';
import { placeOf, templateOf, TOPICS } from './templates.ts';
import { featuresOf } from '../versions.ts';
import type { TopicId } from './templates.ts';

export function renderClue(clue: Pick<Clue, 'templateId' | 'params'>, pack: WorldPack, locale: Locale = 'zh-Hant'): string {
  return templateOf(clue.templateId).render(clue.params, locale, pack);
}

export const topicLabel = (topic: Id, locale: Locale = 'zh-Hant'): string =>
  must((TOPICS as Record<string, Localized>)[topic as TopicId], `主題 ${topic}`)[locale];

/** 玩家端必須完整顯示的公開規則。只讀世界包，所有案件內容相同，不受真相影響。 */
export function renderPublicRules(pack: WorldPack, locale: Locale = 'zh-Hant'): string[] {
  const name = (rows: readonly { id: Id; name: Localized }[], id: Id) => must(rows.find((r) => r.id === id), id).name[locale];
  const list = (rows: readonly { name: Localized }[]) => rows.map((r) => r.name[locale]).join(locale === 'en' ? ', ' : '、');
  const n = pack.people.length;
  const f = featuresOf(pack.rulesetVersion);
  const { unit, noun, pluralEn } = placeOf(pack);
  const room = noun[locale];
  const empty = f.emptyRooms > 0;
  if (locale === 'en') {
    return [
      `There are ${n} suspects: ${list(pack.people)}. Exactly one of them is the culprit${f.accomplice ? '. There may or may not be one accomplice.' : ', and there are no accomplices.'}`,
      ...pack.people.map((p) => `If ${p.name.en} is the culprit, the motive can only be ${p.motives.map((m) => name(pack.motives, m)).join(' or ')}.`),
      `Exactly one object was used: ${list(pack.weapons)}.`,
      ...(f.objects === 'room' ? [empty ? `Each occupied ${room} contained exactly one of these objects; the empty ${room} contained none. The object used in this case is the one in the crime scene.` : `Each ${room} contained exactly one of these objects. The object used in this case is the one in the crime scene.`] : []),
      `There are ${pack.rooms.length} ${pluralEn}: ${list(pack.rooms)}.`,
      `Adjacent ${pluralEn}: ${pack.edges.map(([a, b]) => `${name(pack.rooms, a)} and ${name(pack.rooms, b)}`).join('; ')}. No other ${pluralEn} are adjacent.`,
      empty ? `At the time under investigation, every suspect was in a different ${room}, so exactly one ${room} was empty.` : `At the time under investigation, every suspect was in a different ${room}, with exactly one suspect in each ${room}.`,
      `The crime scene is the ${room} the culprit was in at that time.`,
      ...(f.accomplice ? [`If there is an accomplice, it is another suspect with the same motive as the culprit (so that motive is on both of their lists), who was in a ${room} adjacent to the crime scene at that time.`] : []),
      ...(f.testimony ? [f.accomplice ? 'Each suspect gives exactly one statement. The statements of the culprit and of the accomplice, if any, are always false, and everyone else\'s statement is always true.' : 'Each suspect gives exactly one statement. The culprit\'s statement is always false, and everyone else\'s statement is always true.', 'Every clue other than a statement is true. There are no probabilities or exceptions.'] : ['Every clue is true. There are no lies, probabilities or exceptions.']),
      '"Or" means at least one of the options holds. Clues about a motive describe the culprit and motive of this case only, not anyone\'s everyday situation.',
      f.accomplice ? 'To solve the case, name the culprit, the motive, the object, the crime scene and the accomplice, or say that there was none.' : 'To solve the case, name the culprit, the motive, the object and the crime scene.',
    ];
  }
  return [
    `共有 ${n} 名嫌疑人：${list(pack.people)}。兇手只有一人${f.accomplice ? '。可能有一名共犯，也可能沒有' : '，沒有共犯'}。`,
    ...pack.people.map((p) => `如果兇手是${p.name['zh-Hant']}，動機只可能是${p.motives.map((m) => name(pack.motives, m)).join('或')}。`),
    `本案使用的物件只有一件，是以下其中之一：${list(pack.weapons)}。`,
    ...(f.objects === 'room' ? [empty ? `調查時點，有人的${room}都剛好放著其中一件物件，空的${room}裡沒有物件。本案使用的，就是案發地點裡的那一件。` : `調查時點，每${unit}${room}剛好放著其中一件物件。本案使用的，就是案發地點裡的那一件。`] : []),
    `共有 ${pack.rooms.length} ${unit}${room}：${list(pack.rooms)}。`,
    `相鄰的${room}是：${pack.edges.map(([a, b]) => `${name(pack.rooms, a)}與${name(pack.rooms, b)}`).join('、')}。其餘${room}都不相鄰。`,
    empty ? `調查時點，每名嫌疑人都在不同的${room}，所以剛好有一${unit}${room}是空的。` : `調查時點，每名嫌疑人都在不同的${room}，每${unit}${room}剛好一人。`,
    `案發地點就是調查時點兇手所在的${room}。`,
    ...(f.accomplice ? [`如果有共犯，他是另一名嫌疑人，而且和兇手有同一個動機（這個動機同時在兩人的清單裡）；調查時點，他所在的${room}和案發地點相鄰。`] : []),
    ...(f.testimony ? [f.accomplice ? '每名嫌疑人各有一句證詞。兇手說的一定是假話；如果有共犯，共犯說的也一定是假話。其他人說的一定是真話。' : '每名嫌疑人各有一句證詞。兇手說的一定是假話，其他人說的一定是真話。', '證詞以外的線索都是真的，沒有機率或例外。'] : ['所有線索都是真的，沒有謊言、機率或例外。']),
    '線索中的「或」表示至少一項成立。提到動機的線索，只說明本案的兇手與動機，不代表某人平常的處境。',
    f.accomplice ? '要破案，必須同時指出兇手、動機、物件、案發地點，以及共犯是誰或沒有共犯。' : '要破案，必須同時指出兇手、動機、物件與案發地點。',
  ];
}
