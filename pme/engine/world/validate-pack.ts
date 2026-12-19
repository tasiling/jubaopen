import { err, LOCALES, ok, NO_ACCOMPLICE } from '../types.ts';
import type { PmeError, Result, WorldPack } from '../types.ts';
import { featuresOf, SUPPORTED_RULESETS } from '../versions.ts';
import { findTemplate } from '../clues/templates.ts';
import { hasKey } from '../util/order.ts';

export type PackErrorCode =
  | 'SCHEMA' | 'BAD_ID' | 'DUPLICATE_ID' | 'BAD_REFERENCE' | 'ROOM_COUNT' | 'NO_MOTIVE' | 'SELF_LOOP' | 'DUPLICATE_EDGE'
  | 'DISCONNECTED_MAP' | 'UNSUPPORTED_RULESET' | 'UNKNOWN_TEMPLATE' | 'TEMPLATE_COVERAGE' | 'TEMPLATE_RULESET' | 'TOO_LARGE';
export type PackError = PmeError<PackErrorCode>;

const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[A-Za-z0-9.]+)?$/;
/** v1 以完整枚舉求解，超過這個規模就拒絕，避免瀏覽器卡死。 */
export const MAX_PEOPLE = 6;
/**
 * 物件也放在房間裡時，世界數是「人物排列 × 物件排列」：四人四間 4,608 個、四人五間 23,040 個、五人五間 144,000 個，
 * 五人六間就有 864,000 個，瀏覽器算不動。所以人物最多五人、房間最多五間。
 */
export const MAX_PEOPLE_V2 = 5;
export const MAX_ROOMS_V2 = 5;

class Fail extends Error {
  readonly detail: PackError;
  constructor(code: PackErrorCode, path: string, message: string) {
    super(message);
    this.detail = { code, path, message };
  }
}
const fail = (code: PackErrorCode, path: string, message: string): never => {
  throw new Fail(code, path, message);
};

function record(v: unknown, path: string, keys: readonly string[], optional: readonly string[] = []): Record<string, unknown> {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return fail('SCHEMA', path, '必須是物件');
  const o = v as Record<string, unknown>;
  for (const k of Object.keys(o)) if (!keys.includes(k) && !optional.includes(k)) fail('SCHEMA', `${path}.${k}`, '未知欄位');
  for (const k of keys) if (!hasKey(o, k)) fail('SCHEMA', `${path}.${k}`, '缺少欄位');
  return o;
}
function list(v: unknown, path: string, min: number): unknown[] {
  if (!Array.isArray(v)) return fail('SCHEMA', path, '必須是陣列');
  if (v.length < min) fail('SCHEMA', path, `至少要有 ${min} 項`);
  return v;
}
function text(v: unknown, path: string): string {
  if (typeof v !== 'string' || v.trim() === '') return fail('SCHEMA', path, '必須是非空字串');
  return v;
}
function id(v: unknown, path: string): string {
  const s = text(v, path);
  if (!ID_PATTERN.test(s)) fail('BAD_ID', path, `ID 必須是穩定的 ASCII 字串：${s}`);
  return s;
}
function localized(v: unknown, path: string): void {
  const o = record(v, path, LOCALES);
  for (const l of LOCALES) text(o[l], `${path}.${l}`);
}
function unique(ids: readonly string[], path: string): void {
  const seen = new Set<string>();
  ids.forEach((x, i) => {
    if (seen.has(x)) fail('DUPLICATE_ID', `${path}[${i}]`, `重複的 ID：${x}`);
    seen.add(x);
  });
}
function named(v: unknown, path: string, min: number, extra: readonly string[] = []): { id: string; raw: Record<string, unknown> }[] {
  const rows = list(v, path, min).map((x, i) => {
    const raw = record(x, `${path}[${i}]`, ['id', 'name', ...extra]);
    localized(raw['name'], `${path}[${i}].name`);
    return { id: id(raw['id'], `${path}[${i}].id`), raw };
  });
  unique(rows.map((r) => r.id), path);
  for (const l of LOCALES) {
    unique(rows.map((r) => (r.raw['name'] as Record<string, string>)[l] as string), `${path}.name.${l}`);
  }
  return rows;
}

/** 執行期結構檢查＋語意檢查。輸入可以是任何來源的 JSON。 */
export function validatePack(input: unknown): Result<WorldPack, PackError> {
  try {
    const p = record(input, '$', [
      'id', 'version', 'rulesetVersion', 'name', 'people', 'rooms', 'edges', 'weapons', 'motives', 'enabledTemplates',
    ], ['place']);
    id(p['id'], '$.id');
    if (!VERSION_PATTERN.test(text(p['version'], '$.version'))) fail('SCHEMA', '$.version', '版本號格式應為 x.y.z 或 x.y.z-標籤');
    const ruleset = text(p['rulesetVersion'], '$.rulesetVersion');
    if (!SUPPORTED_RULESETS.includes(ruleset)) {
      fail('UNSUPPORTED_RULESET', '$.rulesetVersion', `此引擎支援的規則版本：${SUPPORTED_RULESETS.join('、')}`);
    }
    const features = featuresOf(ruleset);
    localized(p['name'], '$.name');
    if (hasKey(p, 'place')) {
      const w = record(p['place'], '$.place', ['unit', 'noun', 'pluralEn']);
      text(w['unit'], '$.place.unit'); text(w['pluralEn'], '$.place.pluralEn'); localized(w['noun'], '$.place.noun');
    }
    const motives = named(p['motives'], '$.motives', 1).map((x) => x.id);
    const rooms = named(p['rooms'], '$.rooms', 2).map((x) => x.id);
    const weapons = named(p['weapons'], '$.weapons', 2);
    const people = named(p['people'], '$.people', 2, ['motives']);
    if (people.length > MAX_PEOPLE) fail('TOO_LARGE', '$.people', `v1 以完整枚舉求解，人物上限 ${MAX_PEOPLE}`);
    if (people.length + features.emptyRooms !== rooms.length) {
      fail('ROOM_COUNT', '$.rooms', features.emptyRooms === 0 ? `規則 ${ruleset} 要求人物數等於房間數（每人一間、每間一人）` : `規則 ${ruleset} 要求房間數剛好比人物數多一（剛好一間空的）`);
    }
    if (features.objects === 'room' && weapons.length !== people.length) {
      fail('ROOM_COUNT', '$.weapons', `規則 ${ruleset} 要求物件數等於有人的房間數（每間剛好放一件）`);
    }
    if (features.objects === 'room' && people.length > MAX_PEOPLE_V2) fail('TOO_LARGE', '$.people', `規則 ${ruleset} 以完整枚舉求解，人物上限 ${MAX_PEOPLE_V2}`);
    if (features.objects === 'room' && rooms.length > MAX_ROOMS_V2) fail('TOO_LARGE', '$.rooms', `規則 ${ruleset} 以完整枚舉求解，房間上限 ${MAX_ROOMS_V2}`);
    if (features.accomplice && people.some((x) => x.id === NO_ACCOMPLICE)) fail('SCHEMA', '$.people', `人物 ID 不能是保留字 ${NO_ACCOMPLICE}`);
    people.forEach((person, i) => {
      const path = `$.people[${i}].motives`;
      if (!Array.isArray(person.raw['motives'])) fail('SCHEMA', path, '必須是陣列');
      const ms = person.raw['motives'] as unknown[];
      if (ms.length === 0) fail('NO_MOTIVE', path, '每人至少要有一個合法動機');
      const ids = ms.map((m, j) => id(m, `${path}[${j}]`));
      unique(ids, path);
      ids.forEach((m, j) => { if (!motives.includes(m)) fail('BAD_REFERENCE', `${path}[${j}]`, `不存在的動機：${m}`); });
    });
    const adjacency = new Map(rooms.map((r) => [r, [] as string[]]));
    const seen = new Set<string>();
    list(p['edges'], '$.edges', 1).forEach((e, i) => {
      const path = `$.edges[${i}]`;
      const pair = list(e, path, 2);
      if (pair.length !== 2) fail('SCHEMA', path, '每條邊必須剛好兩個房間');
      const [a, b] = pair.map((x, j) => id(x, `${path}[${j}]`)) as [string, string];
      for (const r of [a, b]) if (!adjacency.has(r)) fail('BAD_REFERENCE', path, `不存在的房間：${r}`);
      if (a === b) fail('SELF_LOOP', path, '房間不能和自己相鄰');
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seen.has(key)) fail('DUPLICATE_EDGE', path, '重複的相鄰關係');
      seen.add(key);
      (adjacency.get(a) as string[]).push(b);
      (adjacency.get(b) as string[]).push(a);
    });
    const reached = new Set([rooms[0] as string]);
    for (const r of reached) for (const n of adjacency.get(r) as string[]) reached.add(n);
    if (reached.size !== rooms.length) fail('DISCONNECTED_MAP', '$.edges', '地圖必須全部連通');

    const templates = list(p['enabledTemplates'], '$.enabledTemplates', 1).map((t, i) => id(t, `$.enabledTemplates[${i}]`));
    unique(templates, '$.enabledTemplates');
    const coverage = new Set<string>();
    templates.forEach((t, i) => {
      const template = findTemplate(t);
      if (!template) return fail('UNKNOWN_TEMPLATE', `$.enabledTemplates[${i}]`, `未知的線索模板：${t}`);
      if (!template.rulesets.includes(ruleset)) {
        fail('TEMPLATE_RULESET', `$.enabledTemplates[${i}]`, `模板 ${t} 不支援規則 ${ruleset}`);
      }
      return coverage.add(template.coverage);
    });
    for (const need of ['position', 'adjacency', 'crime-room', 'motive', 'object', ...(features.testimony ? ['testimony'] : []), ...(features.accomplice ? ['accomplice'] : [])]) {
      if (!coverage.has(need)) fail('TEMPLATE_COVERAGE', '$.enabledTemplates', `啟用的模板缺少必要類別：${need}`);
    }
    return ok(input as WorldPack);
  } catch (e) {
    if (e instanceof Fail) return err(e.detail);
    throw e;
  }
}
