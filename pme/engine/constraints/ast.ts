import { err, ok } from '../types.ts';
import type { Id, PmeError, Predicate, Result, WorldPack } from '../types.ts';
import { compareIds, hasKey } from '../util/order.ts';
import { featuresOf } from '../versions.ts';
import { canonicalJson } from '../util/canonical-json.ts';

export type PredicateErrorCode =
  | 'UNKNOWN_OP' | 'UNSUPPORTED_OP' | 'SCHEMA' | 'EMPTY_CHILDREN' | 'BAD_REFERENCE' | 'ILLEGAL_PAIR' | 'SAME_PERSON' | 'TOO_DEEP' | 'TOO_LARGE';
export type PredicateError = PmeError<PredicateErrorCode>;
export interface PredicateLimits { maxDepth: number; maxNodes: number }
export const DEFAULT_PREDICATE_LIMITS: PredicateLimits = { maxDepth: 4, maxNodes: 16 };

const FIELDS: Record<string, readonly string[]> = {
  CULPRIT_IS: ['person'], WEAPON_IS: ['weapon'], CRIME_ROOM_IS: ['room'], PAIR_IS: ['person', 'motive'],
  AT: ['person', 'room'], ADJACENT: ['a', 'b'], OBJECT_AT: ['weapon', 'room'], WITH: ['person', 'weapon'], EMPTY: ['room'], SAID: ['person', 'claim'], ACCOMPLICE_IS: ['person'], HAS_ACCOMPLICE: [], NOT: ['child'], AND: ['children'], OR: ['children'],
};

/** 檢查不可信任的 AST：未知運算子、多餘欄位、空子項、外來 ID、深度與節點數，一律拒絕，不給預設真假。 */
export function validatePredicate(
  input: unknown, pack: WorldPack, limits: PredicateLimits = DEFAULT_PREDICATE_LIMITS,
): Result<Predicate, PredicateError> {
  const people = new Map(pack.people.map((p) => [p.id, p]));
  const rooms = new Set(pack.rooms.map((r) => r.id));
  const weapons = new Set(pack.weapons.map((w) => w.id));
  const motives = new Set(pack.motives.map((m) => m.id));
  const features = featuresOf(pack.rulesetVersion);
  let nodes = 0;
  const bad = (code: PredicateErrorCode, path: string, message: string): PredicateError => ({ code, path, message });

  const visit = (v: unknown, path: string, depth: number): PredicateError | null => {
    if (depth > limits.maxDepth) return bad('TOO_DEEP', path, `深度超過上限 ${limits.maxDepth}`);
    if (++nodes > limits.maxNodes) return bad('TOO_LARGE', path, `節點數超過上限 ${limits.maxNodes}`);
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return bad('SCHEMA', path, '必須是物件');
    const o = v as Record<string, unknown>;
    const op = o['op'];
    if (typeof op !== 'string' || !hasKey(FIELDS, op)) return bad('UNKNOWN_OP', path, `無法識別的運算子：${String(op)}`);
    if ((op === 'OBJECT_AT' || op === 'WITH') && features.objects === 'free') return bad('UNSUPPORTED_OP', path, `規則 ${pack.rulesetVersion} 沒有物件位置，不能使用 ${op}`);
    if (op === 'EMPTY' && features.emptyRooms === 0) return bad('UNSUPPORTED_OP', path, `規則 ${pack.rulesetVersion} 沒有空房間，不能使用 EMPTY`);
    if (op === 'SAID' && !features.testimony) return bad('UNSUPPORTED_OP', path, `規則 ${pack.rulesetVersion} 沒有證詞，不能使用 SAID`);
    if ((op === 'ACCOMPLICE_IS' || op === 'HAS_ACCOMPLICE') && !features.accomplice) return bad('UNSUPPORTED_OP', path, `規則 ${pack.rulesetVersion} 沒有共犯，不能使用 ${op}`);
    if (op === 'SAID' && path.includes('.claim')) return bad('UNSUPPORTED_OP', path, '證詞裡不能再包含證詞');
    const fields = FIELDS[op] as readonly string[];
    for (const k of Object.keys(o)) if (k !== 'op' && !fields.includes(k)) return bad('SCHEMA', `${path}.${k}`, '未知欄位');
    for (const f of fields) if (!hasKey(o, f)) return bad('SCHEMA', `${path}.${f}`, '缺少欄位');
    const ref = (field: string, set: { has(x: Id): boolean }): PredicateError | null => {
      const x = o[field];
      return typeof x === 'string' && set.has(x) ? null : bad('BAD_REFERENCE', `${path}.${field}`, `不屬於此世界包的 ID：${String(x)}`);
    };
    switch (op as Predicate['op']) {
      case 'CULPRIT_IS':
      case 'ACCOMPLICE_IS': return ref('person', people);
      case 'HAS_ACCOMPLICE': return null;
      case 'WEAPON_IS': return ref('weapon', weapons);
      case 'CRIME_ROOM_IS':
      case 'EMPTY': return ref('room', rooms);
      case 'SAID': return ref('person', people) ?? visit(o['claim'], `${path}.claim`, depth + 1);
      case 'AT': return ref('person', people) ?? ref('room', rooms);
      case 'OBJECT_AT': return ref('weapon', weapons) ?? ref('room', rooms);
      case 'WITH': return ref('person', people) ?? ref('weapon', weapons);
      case 'PAIR_IS': {
        const e = ref('person', people) ?? ref('motive', motives);
        if (e) return e;
        return people.get(o['person'] as Id)?.motives.includes(o['motive'] as Id)
          ? null : bad('ILLEGAL_PAIR', path, `${String(o['person'])} 沒有動機 ${String(o['motive'])}`);
      }
      case 'ADJACENT': {
        const e = ref('a', people) ?? ref('b', people);
        if (e) return e;
        return o['a'] === o['b'] ? bad('SAME_PERSON', path, '相鄰關係的兩端必須是不同人物') : null;
      }
      case 'NOT': return visit(o['child'], `${path}.child`, depth + 1);
      case 'AND':
      case 'OR': {
        const ch = o['children'];
        if (!Array.isArray(ch)) return bad('SCHEMA', `${path}.children`, '必須是陣列');
        if (ch.length === 0) return bad('EMPTY_CHILDREN', `${path}.children`, 'AND／OR 不可為空');
        for (let i = 0; i < ch.length; i++) {
          const e = visit(ch[i], `${path}.children[${i}]`, depth + 1);
          if (e) return e;
        }
        return null;
      }
    }
  };
  const e = visit(input, '$', 1);
  return e ? err(e) : ok(input as Predicate);
}

/** 子項排序、去除重複、相鄰兩端固定排序；只剩一個子項的 AND／OR 直接化簡成該子項。 */
export function canonicalize(p: Predicate): Predicate {
  switch (p.op) {
    case 'ADJACENT': return compareIds(p.a, p.b) <= 0 ? { op: 'ADJACENT', a: p.a, b: p.b } : { op: 'ADJACENT', a: p.b, b: p.a };
    case 'NOT': return { op: 'NOT', child: canonicalize(p.child) };
    case 'SAID': return { op: 'SAID', person: p.person, claim: canonicalize(p.claim) };
    case 'AND':
    case 'OR': {
      const byKey = new Map(p.children.map((c) => { const n = canonicalize(c); return [canonicalJson(n), n] as const; }));
      const children = [...byKey.keys()].sort(compareIds).map((k) => byKey.get(k) as Predicate);
      return children.length === 1 ? (children[0] as Predicate) : { op: p.op, children };
    }
    default: return { ...p };
  }
}

/** 語意結構鍵；牌組 signature 與去重使用。 */
export const predicateKey = (p: Predicate): string => canonicalJson(canonicalize(p));
