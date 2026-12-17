import type { Clue, Fact, FactField, Id, Locale, Localized, ProofStep, RuleId, WorldPack } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { must } from '../util/order.ts';
import { renderClue } from '../clues/render.ts';
import { placeOf } from '../clues/templates.ts';
import { featuresOf } from '../versions.ts';

export const RULE_NAMES: Record<RuleId, Localized> = {
  DIRECT_ELIMINATION: { 'zh-Hant': '直接排除', en: 'direct elimination' },
  OR_ELIMINATION: { 'zh-Hant': '「或」的剩餘分支', en: 'remaining branch of an "or"' },
  DISTINCT_POSITIONS: { 'zh-Hant': '位置互異（一間房只有一人）', en: 'one person per room' },
  LAST_PERSON_FOR_ROOM: { 'zh-Hant': '房間占滿（每間房都有人）', en: 'every room is occupied' },
  ADJACENCY: { 'zh-Hant': '相鄰限制', en: 'adjacency' },
  CRIME_ROOM_LINK: { 'zh-Hant': '案發地點就是兇手所在的房間', en: 'the crime scene is where the culprit was' },
  MOTIVE_LINK: { 'zh-Hant': '人物與合法動機的配對', en: 'legal culprit–motive pairs' },
  PAIR_ELIMINATION: { 'zh-Hant': '候選配對排除', en: 'pair elimination' },
  DISTINCT_OBJECTS: { 'zh-Hant': '物件互異（一間房只放一件）', en: 'one object per room' },
  LAST_OBJECT_FOR_ROOM: { 'zh-Hant': '每間房都放著一件物件', en: 'every room holds an object' },
  SAME_ROOM: { 'zh-Hant': '人物與物件是否同房', en: 'same room or not' },
  OBJECT_LINK: { 'zh-Hant': '使用的物件就是案發地點裡的那一件', en: 'the object used is the one at the crime scene' },
  EMPTY_ROOM_LINK: { 'zh-Hant': '剛好有一個地方是空的', en: 'exactly one room is empty' },
  TESTIMONY_TRUSTED: { 'zh-Hant': '不是兇手，所以說的是真話', en: 'not the culprit, so the statement is true' },
  TESTIMONY_REVERSED: { 'zh-Hant': '是兇手，所以說的是假話', en: 'the culprit, so the statement is false' },
  TESTIMONY_TRUE: { 'zh-Hant': '說的是真話，所以不是兇手', en: 'the statement is true, so not the culprit' },
  TESTIMONY_FALSE: { 'zh-Hant': '說的是假話，所以是兇手', en: 'the statement is false, so the culprit' },
  TESTIMONY_CONFLICT: { 'zh-Hant': '兩句證詞互相矛盾，其中一人是兇手', en: 'two statements conflict, so one of the two is the culprit' },
  TESTIMONY_ONE_LIAR: { 'zh-Hant': '只有一人說謊，所以兩人之中至少一人說真話', en: 'only one person lies, so at least one of the two is right' },
  ACCOMPLICE_LINK: { 'zh-Hant': '共犯不是兇手本人', en: 'the accomplice is not the culprit' },
  ACCOMPLICE_MOTIVE: { 'zh-Hant': '共犯和兇手有同一個動機', en: 'the accomplice shares the motive' },
  ACCOMPLICE_ADJACENT: { 'zh-Hant': '共犯就在案發地點隔壁', en: 'the accomplice was next to the crime scene' },
};
/** 有共犯的規則版本裡，說假話的可能有兩個人，證詞的說法要跟著改 */
const WITH_ACCOMPLICE: Partial<Record<RuleId, Localized>> = {
  TESTIMONY_TRUSTED: { 'zh-Hant': '和本案無關的人說的是真話', en: 'someone who was not involved tells the truth' },
  TESTIMONY_REVERSED: { 'zh-Hant': '兇手和共犯說的都是假話', en: 'the culprit and the accomplice both lie' },
  TESTIMONY_TRUE: { 'zh-Hant': '說的是真話，所以和本案無關', en: 'the statement is true, so not involved' },
  TESTIMONY_FALSE: { 'zh-Hant': '說的是假話，所以是兇手或共犯', en: 'the statement is false, so the culprit or the accomplice' },
  TESTIMONY_CONFLICT: { 'zh-Hant': '兩句證詞互相矛盾，至少一人說謊', en: 'the two statements conflict, so at least one of the two lied' },
  TESTIMONY_ONE_LIAR: { 'zh-Hant': '這兩人不可能同時說謊，所以至少一人說真話', en: 'these two cannot both be lying, so at least one of them is right' },
};
export const ruleName = (id: RuleId, pack: WorldPack): Localized => (featuresOf(pack.rulesetVersion).accomplice ? WITH_ACCOMPLICE[id] : undefined) ?? RULE_NAMES[id];

type Row = { id: Id; name: Localized };

/** 把同一變數的排除合併成一句；只剩一個可能時直接寫結論。 */
export function describeFacts(facts: readonly Fact[], pack: WorldPack, locale: Locale): string {
  const zh = locale === 'zh-Hant';
  const name = (rows: readonly Row[], id: Id): string => must(rows.find((r) => r.id === id), id).name[locale];
  const rowsOf = (f: FactField): readonly Row[] =>
    f === 'culprit' ? pack.people : f === 'motive' ? pack.motives : f === 'weapon' ? pack.weapons : pack.rooms;
  const join = (xs: string[]): string => xs.join(zh ? '、' : ', ');
  const groups = new Map<string, Fact[]>();
  for (const f of facts) {
    const k = `${f.field}|${f.subject ?? ''}`;
    groups.set(k, [...(groups.get(k) ?? []), f]);
  }
  const out: string[] = [];
  for (const list of groups.values()) {
    const first = list[0] as Fact;
    if (first.field === 'pair') {
      const text = list.map((f) => {
        const [person, motive] = f.value.split(':') as [Id, Id];
        return zh ? `${name(pack.people, person)}因${name(pack.motives, motive)}` : `${name(pack.people, person)} over ${name(pack.motives, motive)}`;
      });
      out.push(zh ? `不是${join(text)}` : `not ${join(text)}`);
      continue;
    }
    if (first.field === 'accomplice') {
      const all = [NO_ACCOMPLICE, ...pack.people.map((p) => p.id)];
      const gone = list.filter((f) => f.op === 'NOT').map((f) => f.value);
      const open = all.filter((v) => !gone.includes(v));
      const who = list.find((f) => f.op === 'IS')?.value ?? (open.length === 1 ? open[0] : undefined);
      if (who !== undefined) out.push(who === NO_ACCOMPLICE ? (zh ? '沒有共犯' : 'there was no accomplice') : zh ? `共犯是${name(pack.people, who)}` : `the accomplice is ${name(pack.people, who)}`);
      else {
        const people = join(gone.filter((v) => v !== NO_ACCOMPLICE).map((v) => name(pack.people, v)));
        const parts = [...(gone.includes(NO_ACCOMPLICE) ? [zh ? '有共犯' : 'there was an accomplice'] : []), ...(people ? [zh ? `共犯不是${people}` : `the accomplice is not ${people}`] : [])];
        out.push(parts.join(zh ? '，而且' : ', and '));
      }
      continue;
    }
    const rows = rowsOf(first.field);
    const domain = first.field === 'motive'
      ? rows.filter((r) => pack.people.some((p) => p.motives.includes(r.id))) : rows;
    const gone = new Set(list.filter((f) => f.op === 'NOT').map((f) => f.value));
    const remaining = domain.filter((r) => !gone.has(r.id));
    const is = list.find((f) => f.op === 'IS')?.value ?? (remaining.length === 1 ? remaining[0]?.id : undefined);
    const who = first.subject === undefined ? '' : name(first.field === 'object' ? pack.weapons : pack.people, first.subject);
    const value = is === undefined ? join([...gone].map((v) => name(rows, v))) : name(rows, is);
    const phrases: Record<Exclude<FactField, 'pair' | 'accomplice'>, [string, string]> = zh
      ? { culprit: ['兇手是', '兇手不是'], motive: ['動機是', '動機不是'], weapon: ['物件是', '物件不是'], crimeRoom: ['案發地點是', '案發地點不是'], position: [`${who}位於`, `${who}不在`], object: [`${who}在`, `${who}不在`], emptyRoom: [`空的${placeOf(pack).noun['zh-Hant']}是`, `空的${placeOf(pack).noun['zh-Hant']}不是`] }
      : { culprit: ['the culprit is ', 'the culprit is not '], motive: ['the motive is ', 'the motive is not '], weapon: ['the object is ', 'the object is not '], crimeRoom: ['the crime scene is ', 'the crime scene is not '], position: [`${who} was in `, `${who} was not in `], object: [`${who} was in `, `${who} was not in `], emptyRoom: [`the empty ${placeOf(pack).noun.en} is `, `the empty ${placeOf(pack).noun.en} is not `] };
    out.push(phrases[first.field][is === undefined ? 1 : 0] + value);
  }
  return out.join(zh ? '；' : '; ');
}

export interface ExplainedStep { id: string; depth: number; rules: string[]; because: string[]; conclusion: string }

/** 由機器可讀的證明步驟產生文字；不加入步驟以外的任何內容。 */
export function explainProof(steps: readonly ProofStep[], clues: readonly Clue[], pack: WorldPack, locale: Locale = 'zh-Hant'): ExplainedStep[] {
  const zh = locale === 'zh-Hant';
  const order = new Map(clues.map((c, i) => [c.id, i + 1]));
  const stepNo = new Map(steps.map((s, i) => [s.id, i + 1]));
  return steps.map((s) => {
    const because = s.inputClueIds.map((id) => {
      const c = must(clues.find((x) => x.id === id), `線索 ${id}`);
      // 證詞本身有引號，放進引號裡要改成『』
      return zh ? `線索 ${order.get(id)}「${renderClue(c, pack, locale).replace(/「/g, '『').replace(/」/g, '』')}」` : `Clue ${order.get(id)}: ${renderClue(c, pack, locale)}`;
    });
    for (const id of s.premiseStepIds) {
      const p = must(steps.find((x) => x.id === id), `步驟 ${id}`);
      const facts = describeFacts(p.derivedFacts, pack, locale);
      because.push(zh ? `步驟 ${stepNo.get(id)}（${facts}）` : `Step ${stepNo.get(id)} (${facts})`);
    }
    const rules = [...new Set(s.reasons.map((r) => r.ruleId))].map((r) => ruleName(r, pack)[locale]);
    return { id: s.id, depth: s.depth, rules, because, conclusion: describeFacts(s.derivedFacts, pack, locale) };
  });
}
