import type { AnswerField, AnswerRecord, Clue, Fact, FactField, Id, Predicate, ProofReason, ProofStep, RuleId, WorldPack } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { compareIds, must, sortedBy, uniqueSorted } from '../util/order.ts';
import { answerFieldsOf, featuresOf } from '../versions.ts';

/**
 * 人類推理模擬器（規則 v1 用 human-rules-1；規則 v2 加上物件位置的推理，為 human-rules-2；
 * 規則 v3–v5 再加上證詞與空房間的推理，為 human-rules-3；
 * 規則 v6–v9 加上共犯的推理，為 human-rules-4）。
 *
 * 只使用公開規則與線索；函式簽名不接受真相或生成時的世界，所以不可能偷看答案。
 * 知識以「排除」表示：某人不在某房間、兇手不是某人……。同一層的排除同時套用，
 * 所以每個排除第一次出現的層數，就是這組固定規則下的最淺推導深度。
 *
 * 深度定義：線索字面內容與公開規則為 0；每一步＝1＋前提步驟的最大深度。
 * 同一變數在同一層的排除合併成一步，與第 10 節的人類證明寫法一致
 * （例：「由 c1、c3 與地圖推出 A 在大廳」算一步）。合併只會讓深度變小，不會墊高難度。
 */
export interface HumanSolution {
  solved: boolean;
  answers: AnswerRecord<Id | null>;
  fieldDepths: AnswerRecord<number | null>;
  proofDepth: number | null;
  /** 完成四欄至少需要幾層空間推理 */
  spatialDepth: number | null;
  /** 只包含四個答案欄位依賴到的步驟，依深度排列 */
  steps: ProofStep[];
  /** 各答案欄位的證明實際用到的線索 */
  fieldClueIds: AnswerRecord<Id[]>;
}

export const SPATIAL_RULES: ReadonlySet<RuleId> = new Set<RuleId>([
  'DISTINCT_POSITIONS', 'LAST_PERSON_FOR_ROOM', 'ADJACENCY', 'DISTINCT_OBJECTS', 'LAST_OBJECT_FOR_ROOM', 'SAME_ROOM', 'EMPTY_ROOM_LINK', 'ACCOMPLICE_ADJACENT',
]);

interface Variable { field: FactField; subject?: Id; values: Id[]; base: number }
interface Reason { ruleId: RuleId; clueIds: Id[]; premises: number[] }
/** 排除某一種情況的一個說法：引用哪些線索、需要哪些已知排除 */
interface Ground { clueIds: Id[]; premises: number[] }
/** needs：這個關係成立的先決條件（證詞要先知道說話的人是不是兇手）；一般線索沒有條件 */
interface Relation { clueId: Id; a: Id; b: Id; adjacent: boolean; needs: number[] }
/** 規則 v2：人物和物件是否同房 */
interface Together { clueId: Id; person: Id; weapon: Id; same: boolean; needs: number[] }
/** 規則 v3：證詞。說話的人是兇手，內容就不成立；不是兇手，內容就成立 */
interface Statement {
  clueId: Id;
  speaker: Id;
  claim:
    | { kind: 'domain'; variable: Variable; allowed: Set<Id> }
    | { kind: 'adjacent'; a: Id; b: Id }
    | { kind: 'together'; person: Id; weapon: Id };
}
/** 跨變數的「或」：每個分支限制一個變數 */
interface Disjunction { clueId: Id; branches: { variable: Variable; allowed: Set<Id> }[] }

const pairValue = (person: Id, motive: Id): Id => `${person}:${motive}`;

/** 否定內推，並把最上層的 AND 拆開。 */
function conjuncts(p: Predicate, negate = false): Predicate[] {
  switch (p.op) {
    case 'NOT': return conjuncts(p.child, !negate);
    case 'AND':
    case 'OR': {
      const isAnd = (p.op === 'AND') !== negate;
      const parts = p.children.map((c) => conjuncts(c, negate));
      if (isAnd) return parts.flat();
      return [{ op: 'OR', children: parts.map((x) => (x.length === 1 ? (x[0] as Predicate) : { op: 'AND', children: x })) }];
    }
    default: return [negate ? { op: 'NOT', child: p } : p];
  }
}

class Board {
  readonly people: Id[];
  readonly rooms: Id[];
  readonly motivesOf: Map<Id, Id[]>;
  readonly neighbours: Map<Id, Set<Id>>;
  readonly variables: Variable[] = [];
  readonly culprit: Variable;
  readonly motive: Variable;
  readonly weapon: Variable;
  readonly crimeRoom: Variable;
  readonly pair: Variable;
  readonly position: Map<Id, Variable>;
  /** 規則 v2 才有內容 */
  readonly object: Map<Id, Variable>;
  readonly size: number;
  readonly owner: Variable[] = [];
  readonly relations: Relation[] = [];
  readonly together: Together[] = [];
  readonly disjunctions: Disjunction[] = [];
  readonly statements: Statement[] = [];
  /** 規則 v4：哪一個房間是空的；沒有空房間的規則版本沒有這個變數 */
  readonly emptyRoom: Variable | null;
  /** 規則 v6：共犯是誰；NO_ACCOMPLICE 代表沒有。沒有共犯規則時是 null */
  readonly accomplice: Variable | null;
  readonly answerFields: readonly AnswerField[];
  readonly literals = new Map<number, Reason>();

  constructor(pack: WorldPack, clues: readonly Clue[]) {
    this.people = pack.people.map((p) => p.id).sort(compareIds);
    this.rooms = pack.rooms.map((r) => r.id).sort(compareIds);
    this.motivesOf = new Map(pack.people.map((p) => [p.id, [...p.motives].sort(compareIds)]));
    this.neighbours = new Map(this.rooms.map((r) => [r, new Set<Id>()]));
    for (const [a, b] of pack.edges) { this.neighbours.get(a)?.add(b); this.neighbours.get(b)?.add(a); }
    let base = 0;
    const add = (field: FactField, values: Id[], subject?: Id): Variable => {
      const v: Variable = subject === undefined ? { field, values, base } : { field, values, base, subject };
      base += values.length;
      values.forEach(() => this.owner.push(v));
      this.variables.push(v);
      return v;
    };
    this.culprit = add('culprit', this.people);
    this.motive = add('motive', uniqueSorted(this.people.flatMap((p) => this.motivesOf.get(p) as Id[])));
    this.weapon = add('weapon', pack.weapons.map((w) => w.id).sort(compareIds));
    this.crimeRoom = add('crimeRoom', this.rooms);
    this.pair = add('pair', this.people.flatMap((p) => (this.motivesOf.get(p) as Id[]).map((m) => pairValue(p, m))));
    this.position = new Map(this.people.map((p) => [p, add('position', this.rooms, p)]));
    this.object = new Map(featuresOf(pack.rulesetVersion).objects === 'room' ? this.weapon.values.map((w) => [w, add('object', this.rooms, w)]) : []);
    this.emptyRoom = featuresOf(pack.rulesetVersion).emptyRooms > 0 ? add('emptyRoom', this.rooms) : null;
    this.accomplice = featuresOf(pack.rulesetVersion).accomplice ? add('accomplice', [NO_ACCOMPLICE, ...this.people]) : null;
    this.answerFields = answerFieldsOf(pack.rulesetVersion);
    this.size = base;
    for (const c of clues) for (const part of conjuncts(c.predicate)) this.read(c.id, part);
  }

  atom(v: Variable, value: Id): number {
    const i = v.values.indexOf(value);
    if (i < 0) throw new Error(`變數 ${v.field} 沒有值 ${value}`);
    return v.base + i;
  }
  field = (f: AnswerField): Variable => must(this[f] ?? undefined, `答案欄位 ${f}`);
  at = (person: Id, room: Id): number => this.atom(must(this.position.get(person), person), room);
  put = (weapon: Id, room: Id): number => this.atom(must(this.object.get(weapon), weapon), room);
  others = (v: Variable, value: Id): number[] => v.values.filter((x) => x !== value).map((x) => this.atom(v, x));
  fact(atom: number): Fact {
    const v = must(this.owner[atom], '變數');
    const value = must(v.values[atom - v.base], '值');
    return v.subject === undefined ? { op: 'NOT', field: v.field, value } : { op: 'NOT', field: v.field, subject: v.subject, value };
  }

  /** 若整個條件只限制一個變數，回傳該變數允許的值。 */
  private domain(p: Predicate): { variable: Variable; allowed: Set<Id> } | null {
    const leaves: Predicate[] = [];
    const walk = (q: Predicate): void => {
      if (q.op === 'NOT') walk(q.child);
      else if (q.op === 'AND' || q.op === 'OR') q.children.forEach(walk);
      else leaves.push(q);
    };
    walk(p);
    let variable: Variable | null = null;
    for (const leaf of leaves) {
      let v: Variable | undefined;
      if (leaf.op === 'CULPRIT_IS') v = leaves.some((x) => x.op === 'PAIR_IS') ? this.pair : this.culprit;
      else if (leaf.op === 'PAIR_IS') v = this.pair;
      else if (leaf.op === 'WEAPON_IS') v = this.weapon;
      else if (leaf.op === 'CRIME_ROOM_IS') v = this.crimeRoom;
      else if (leaf.op === 'AT') v = this.position.get(leaf.person);
      else if (leaf.op === 'OBJECT_AT') v = this.object.get(leaf.weapon);
      else if (leaf.op === 'EMPTY') v = this.emptyRoom ?? undefined;
      else if (leaf.op === 'ACCOMPLICE_IS' || leaf.op === 'HAS_ACCOMPLICE') v = this.accomplice ?? undefined;
      if (!v || (variable && variable !== v)) return null;
      variable = v;
    }
    if (!variable) return null;
    const holds = (q: Predicate, value: Id): boolean => {
      switch (q.op) {
        case 'NOT': return !holds(q.child, value);
        case 'AND': return q.children.every((c) => holds(c, value));
        case 'OR': return q.children.some((c) => holds(c, value));
        case 'CULPRIT_IS': return (variable as Variable).field === 'pair' ? value.startsWith(`${q.person}:`) : value === q.person;
        case 'PAIR_IS': return value === pairValue(q.person, q.motive);
        case 'WEAPON_IS': return value === q.weapon;
        case 'CRIME_ROOM_IS': return value === q.room;
        case 'AT': return value === q.room;
        case 'OBJECT_AT': return value === q.room;
        case 'EMPTY': return value === q.room;
        case 'ACCOMPLICE_IS': return value === q.person;
        case 'HAS_ACCOMPLICE': return value !== NO_ACCOMPLICE;
        case 'SAID':
        case 'ADJACENT':
        case 'WITH': return false;
      }
    };
    return { variable, allowed: new Set(variable.values.filter((x) => holds(p, x))) };
  }

  private read(clueId: Id, p: Predicate): void {
    const d = this.domain(p);
    if (d) {
      const ruleId: RuleId = d.variable.field === 'pair' ? 'PAIR_ELIMINATION' : p.op === 'OR' ? 'OR_ELIMINATION' : 'DIRECT_ELIMINATION';
      for (const value of d.variable.values) {
        const a = this.atom(d.variable, value);
        if (!d.allowed.has(value) && !this.literals.has(a)) this.literals.set(a, { ruleId, clueIds: [clueId], premises: [] });
      }
      return;
    }
    if (p.op === 'ADJACENT') { this.relations.push({ clueId, a: p.a, b: p.b, adjacent: true, needs: [] }); return; }
    if (p.op === 'NOT' && p.child.op === 'ADJACENT') { this.relations.push({ clueId, a: p.child.a, b: p.child.b, adjacent: false, needs: [] }); return; }
    if (p.op === 'WITH') { this.together.push({ clueId, person: p.person, weapon: p.weapon, same: true, needs: [] }); return; }
    if (p.op === 'NOT' && p.child.op === 'WITH') { this.together.push({ clueId, person: p.child.person, weapon: p.child.weapon, same: false, needs: [] }); return; }
    if (p.op === 'SAID') { this.hear(clueId, p.person, p.claim); return; }
    if (p.op === 'OR') {
      const branches = p.children.map((c) => this.domain(c));
      if (branches.every((b) => b !== null)) this.disjunctions.push({ clueId, branches: branches as Disjunction['branches'] });
    }
    // 其餘形式不在這組人類規則的能力範圍內：略過，只會讓模擬器解不完，不會產生錯誤結論
  }

  /** 證明某人和本案無關（所以說真話）需要的排除。 */
  private innocent(p: Id): number[] { return [this.atom(this.culprit, p), ...(this.accomplice ? [this.atom(this.accomplice, p)] : [])]; }
  /** 證明某人說假話的幾種方式：他是兇手，或他是共犯。 */
  private guilty(p: Id): number[][] { return [this.others(this.culprit, p), ...(this.accomplice ? [this.others(this.accomplice, p)] : [])]; }
  private shared(p: Id, q: Id): Id[] { return (this.motivesOf.get(p) as Id[]).filter((m) => (this.motivesOf.get(q) as Id[]).includes(m)); }
  /** 說明「兇手是 p、共犯是 q」不可能的各種說法；本來就不可能（沒有共同動機）時，回傳一個不需要前提的說法。 */
  private notTogether(p: Id, q: Id): Ground[] {
    const shared = this.shared(p, q);
    if (p === q || shared.length === 0) return [{ clueIds: [], premises: [] }];
    return [
      { clueIds: [], premises: shared.map((m) => this.atom(this.pair, pairValue(p, m))) },
      { clueIds: [], premises: shared.map((m) => this.atom(this.motive, m)) },
      // 共犯一定在案發地點隔壁；線索說兩人不相鄰，就不會是這一對
      ...this.relations.filter((r) => !r.adjacent && ((r.a === p && r.b === q) || (r.a === q && r.b === p))).map((r) => ({ clueIds: [r.clueId], premises: r.needs })),
    ];
  }

  /** 記下一句證詞。關係類的內容同時登記成兩個有條件的關係：說的是真話，或說的是假話。 */
  private hear(clueId: Id, speaker: Id, claim: Predicate): void {
    const honest = this.innocent(speaker);
    const d = this.domain(claim);
    if (d) { this.statements.push({ clueId, speaker, claim: { kind: 'domain', ...d } }); return; }
    if (claim.op === 'ADJACENT') {
      this.statements.push({ clueId, speaker, claim: { kind: 'adjacent', a: claim.a, b: claim.b } });
      this.relations.push({ clueId, a: claim.a, b: claim.b, adjacent: true, needs: honest }, ...this.guilty(speaker).map((needs) => ({ clueId, a: claim.a, b: claim.b, adjacent: false, needs })));
    } else if (claim.op === 'WITH') {
      this.statements.push({ clueId, speaker, claim: { kind: 'together', person: claim.person, weapon: claim.weapon } });
      this.together.push({ clueId, person: claim.person, weapon: claim.weapon, same: true, needs: honest }, ...this.guilty(speaker).map((needs) => ({ clueId, person: claim.person, weapon: claim.weapon, same: false, needs })));
    }
  }

  /**
   * 證明證詞內容一定成立（want 為真）或一定不成立需要的前提；每組至少要有一個排除。
   * 假設說話的人就是兇手時，案發地點就是他的房間，所以「兇手的位置」也可以改用案發地點排除。
   */
  private settle(s: Statement, want: boolean, asCulprit = want): number[][] {
    const { claim, speaker } = s;
    const place = (person: Id, room: Id): number[] => (asCulprit && person === speaker ? [this.at(person, room), this.atom(this.crimeRoom, room)] : [this.at(person, room)]);
    if (claim.kind === 'domain') {
      const v = claim.variable;
      return v.values.filter((x) => claim.allowed.has(x) !== want).map((x) => (v.field === 'position' ? place(v.subject as Id, x) : [this.atom(v, x)]));
    }
    const out: number[][] = [];
    for (const r1 of this.rooms) for (const r2 of this.rooms) {
      if (claim.kind === 'adjacent') {
        if (r1 === r2 || (this.neighbours.get(r1) as Set<Id>).has(r2) === want) continue;
        out.push([...place(claim.a, r1), ...place(claim.b, r2)]);
      } else if ((r1 === r2) !== want) out.push([...place(claim.person, r1), this.put(claim.weapon, r2)]);
    }
    return out;
  }

  /** 兩句證詞不可能同時成立時，回傳需要的前提；看不出衝突時回傳 null。 */
  private conflict(x: Statement, y: Statement): number[] | null {
    if (x.claim.kind !== 'domain' || y.claim.kind !== 'domain') return null;
    const a = x.claim; const b = y.claim;
    if (a.variable === b.variable) return [...a.allowed].filter((v) => b.allowed.has(v)).map((v) => this.atom(a.variable, v));
    // 同一個房間不會有兩個人、兩件物件，也不會既有人又是空的
    const fields = [a.variable.field, b.variable.field].sort().join('|');
    if (!['position|position', 'object|object', 'emptyRoom|position', 'emptyRoom|object'].includes(fields)) return null;
    const only = [...a.allowed][0];
    return a.allowed.size === 1 && b.allowed.size === 1 && b.allowed.has(only as Id) ? [] : null;
  }

  /**
   * 用目前可用的排除，嘗試再推出一個新的排除。rank 用來在等價前提間選較淺者。
   * 回傳依規則優先順序找到的第一個理由；只用到 rank 有限的前提。
   */
  derive(target: number, rank: (atom: number) => number, use: (rule: RuleId) => boolean): Reason | null {
    const known = (a: number): boolean => rank(a) !== Infinity;
    const all = (atoms: number[]): boolean => atoms.every(known);
    /**
     * 每組挑一個可用前提；任何一組沒有就失敗。
     * 先算出這一步至少需要的深度，再於不加深的範圍內選每組排在最前面的說法，
     * 所以深度仍是最小值，而引用的前提比較精簡（例如直接用「兇手是誰」，不逐一列出其他人的位置）。
     */
    const choose = (groups: number[][]): number[] | null => {
      if (groups.length === 0) return [];
      const bottleneck = Math.max(...groups.map((g) => Math.min(...g.map(rank))));
      if (bottleneck === Infinity) return null;
      return groups.map((g) => must(g.find((a) => rank(a) <= bottleneck), '前提'));
    };
    /** 每一組情況都要排除；各組可以選不同的說法。和 choose 一樣先求最淺，再求精簡。 */
    const cover = (groups: Ground[][]): Ground | null => {
      const cost = (g: Ground): number => g.premises.reduce((m, a) => Math.max(m, rank(a)), 0);
      let bottleneck = 0;
      for (const g of groups) bottleneck = Math.max(bottleneck, Math.min(...g.map(cost)));
      if (bottleneck === Infinity) return null;
      const picks = groups.map((g) => g.filter((x) => cost(x) <= bottleneck).reduce((best, x) => (x.premises.length < best.premises.length ? x : best)));
      return { clueIds: uniqueSorted(picks.flatMap((x) => x.clueIds)), premises: picks.flatMap((x) => x.premises) };
    };
    const only = (...premises: number[]): Ground => ({ clueIds: [], premises });
    /** 共犯與兇手的配對：引用了「不相鄰」的線索，就算位置推理 */
    const pairing = (g: Ground | null): void => {
      const rule: RuleId = g && g.clueIds.length > 0 ? 'ACCOMPLICE_ADJACENT' : 'ACCOMPLICE_MOTIVE';
      if (g && use(rule)) push(rule, g.clueIds, g.premises);
    };
    /** 已經知道另一個身分就是他：直接說「共犯不是兇手本人」，不必繞到動機。只有動機那條更淺時才用動機。 */
    const notBoth = (premises: number[], g: Ground | null): void => {
      const link = use('ACCOMPLICE_LINK') ? Math.max(0, ...premises.map(rank)) : Infinity;
      if (link !== Infinity) push('ACCOMPLICE_LINK', [], premises);
      if (g && Math.max(0, ...g.premises.map(rank)) < link) pairing(g);
    };
    const found: Reason[] = [];
    const push = (ruleId: RuleId, clueIds: Id[], premises: number[]): void => { found.push({ ruleId, clueIds, premises: [...new Set(premises)] }); };
    const v = must(this.owner[target], '變數');
    const value = must(v.values[target - v.base], '值');
    const { culprit, crimeRoom, pair, motive, weapon, people, rooms, emptyRoom, accomplice } = this;

    if (v.field === 'position') {
      const p = v.subject as Id;
      if (use('ADJACENCY')) {
        for (const rel of this.relations) {
          if (rel.a !== p && rel.b !== p) continue;
          const q = rel.a === p ? rel.b : rel.a;
          const near = this.neighbours.get(value) as Set<Id>;
          // p 在 value 時，q 還能去的房間；全部被排除，p 就不可能在 value
          const spots = rooms.filter((r) => r !== value && near.has(r) === rel.adjacent);
          const premises = [...spots.map((r) => this.at(q, r)), ...rel.needs];
          if (all(premises)) push('ADJACENCY', [rel.clueId], premises);
        }
      }
      if (use('DISTINCT_POSITIONS')) {
        for (const q of people) {
          if (q === p) continue;
          const premises = this.others(this.position.get(q) as Variable, value);
          if (all(premises)) push('DISTINCT_POSITIONS', [], premises);
        }
      }
      if (use('LAST_PERSON_FOR_ROOM')) {
        for (const r of rooms) {
          if (r === value) continue;
          const premises = [...people.filter((q) => q !== p).map((q) => this.at(q, r)), ...(emptyRoom ? [this.atom(emptyRoom, r)] : [])];
          if (all(premises)) push('LAST_PERSON_FOR_ROOM', [], premises);
        }
      }
      if (use('SAME_ROOM')) {
        for (const t of this.together) {
          if (t.person !== p) continue;
          // 同房：物件不在這裡，人也不在；不同房：物件在這裡，人就不在
          const premises = [...(t.same ? [this.put(t.weapon, value)] : this.others(this.object.get(t.weapon) as Variable, value)), ...t.needs];
          if (all(premises)) push('SAME_ROOM', [t.clueId], premises);
        }
      }
      if (emptyRoom && use('EMPTY_ROOM_LINK')) {
        const premises = this.others(emptyRoom, value);
        if (all(premises)) push('EMPTY_ROOM_LINK', [], premises);
      }
      if (accomplice && use('ACCOMPLICE_ADJACENT')) {
        // p 是共犯，而且 value 的隔壁都不是案發地點，p 就不在 value
        const premises = [...this.others(accomplice, p), ...[...(this.neighbours.get(value) as Set<Id>)].map((r) => this.atom(crimeRoom, r))];
        if (all(premises)) push('ACCOMPLICE_ADJACENT', [], premises);
      }
      if (use('CRIME_ROOM_LINK')) {
        const isCulprit = [this.atom(crimeRoom, value), ...this.others(culprit, p)];
        if (all(isCulprit)) push('CRIME_ROOM_LINK', [], isCulprit);
        const isScene = [this.atom(culprit, p), ...this.others(crimeRoom, value)];
        if (all(isScene)) push('CRIME_ROOM_LINK', [], isScene);
      }
    } else if (v.field === 'object') {
      const w = v.subject as Id;
      if (use('SAME_ROOM')) {
        for (const t of this.together) {
          if (t.weapon !== w) continue;
          const premises = [...(t.same ? [this.at(t.person, value)] : this.others(this.position.get(t.person) as Variable, value)), ...t.needs];
          if (all(premises)) push('SAME_ROOM', [t.clueId], premises);
        }
      }
      if (use('DISTINCT_OBJECTS')) {
        for (const x of weapon.values) {
          if (x === w) continue;
          const premises = this.others(this.object.get(x) as Variable, value);
          if (all(premises)) push('DISTINCT_OBJECTS', [], premises);
        }
      }
      if (use('LAST_OBJECT_FOR_ROOM')) {
        for (const r of rooms) {
          if (r === value) continue;
          const premises = [...weapon.values.filter((x) => x !== w).map((x) => this.put(x, r)), ...(emptyRoom ? [this.atom(emptyRoom, r)] : [])];
          if (all(premises)) push('LAST_OBJECT_FOR_ROOM', [], premises);
        }
      }
      if (emptyRoom && use('EMPTY_ROOM_LINK')) {
        const premises = this.others(emptyRoom, value);
        if (all(premises)) push('EMPTY_ROOM_LINK', [], premises);
      }
      if (use('OBJECT_LINK')) {
        const used = [this.atom(crimeRoom, value), ...this.others(weapon, w)];
        if (all(used)) push('OBJECT_LINK', [], used);
        const unused = [this.atom(weapon, w), ...this.others(crimeRoom, value)];
        if (all(unused)) push('OBJECT_LINK', [], unused);
      }
    } else if (v.field === 'weapon') {
      if (this.object.size > 0 && use('OBJECT_LINK')) {
        const premises = choose(rooms.map((r) => [this.atom(crimeRoom, r), this.put(value, r)]));
        if (premises) push('OBJECT_LINK', [], premises);
      }
      if (use('SAME_ROOM')) {
        // 兇手所在的房間就是案發地點，所以「誰和哪件物件同房」可以直接連到兇手與使用的物件
        for (const t of this.together) {
          const isHim = [...this.others(culprit, t.person), ...t.needs];
          const notHim = [this.atom(culprit, t.person), ...t.needs];
          if (t.same && t.weapon === value && all(notHim)) push('SAME_ROOM', [t.clueId], notHim);
          if (t.same !== (t.weapon === value) && all(isHim)) push('SAME_ROOM', [t.clueId], isHim);
        }
      }
    } else if (v.field === 'culprit') {
      if (use('SAME_ROOM')) {
        for (const t of this.together) {
          const isIt = [...this.others(weapon, t.weapon), ...t.needs];
          const notIt = [this.atom(weapon, t.weapon), ...t.needs];
          if (t.same && t.person === value && all(notIt)) push('SAME_ROOM', [t.clueId], notIt);
          if (t.same !== (t.person === value) && all(isIt)) push('SAME_ROOM', [t.clueId], isIt);
        }
      }
      if (accomplice) {
        // 兇手若是 value，每一種共犯的可能都不成立（包含沒有共犯）
        notBoth(this.others(accomplice, value), cover(accomplice.values.map((q) => [only(this.atom(accomplice, q)), ...(q === NO_ACCOMPLICE ? [] : this.notTogether(value, q))])));
      }
      for (const s of this.statements) {
        if (s.speaker === value && use('TESTIMONY_TRUE')) {
          // 兇手只說假話；內容如果一定成立，說話的人就不是兇手
          const premises = choose(this.settle(s, true));
          if (premises) push('TESTIMONY_TRUE', [s.clueId], premises);
          if (s.claim.kind === 'together' && s.claim.person === value) {
            // 他若是兇手，使用的物件就和他同房，這句話反而成立
            const used = this.others(weapon, s.claim.weapon);
            if (all(used)) push('TESTIMONY_TRUE', [s.clueId], used);
          }
        }
        if (s.speaker !== value && use('TESTIMONY_FALSE')) {
          const premises = choose(this.settle(s, false));
          // 有共犯時，說假話的人也可能是共犯，所以要先排除他是共犯
          const helper = accomplice ? [this.atom(accomplice, s.speaker)] : [];
          if (premises && all(helper)) push('TESTIMONY_FALSE', [s.clueId], [...premises, ...helper]);
        }
      }
      if (use('TESTIMONY_CONFLICT')) {
        this.statements.forEach((x, i) => this.statements.slice(i + 1).forEach((y) => {
          if (x.speaker === y.speaker || x.speaker === value || y.speaker === value) return;
          const clash = this.conflict(x, y);
          const premises = clash && [...clash, ...(accomplice ? [this.atom(accomplice, x.speaker), this.atom(accomplice, y.speaker)] : [])];
          if (premises && all(premises)) push('TESTIMONY_CONFLICT', [x.clueId, y.clueId], premises);
        }));
      }
      if (use('CRIME_ROOM_LINK')) {
        const premises = choose(rooms.map((r) => [this.atom(crimeRoom, r), this.at(value, r)]));
        if (premises) push('CRIME_ROOM_LINK', [], premises);
      }
      if (use('MOTIVE_LINK')) {
        const premises = choose((this.motivesOf.get(value) as Id[]).map((m) => [this.atom(pair, pairValue(value, m)), this.atom(motive, m)]));
        if (premises) push('MOTIVE_LINK', [], premises);
      }
    } else if (v.field === 'accomplice') {
      const q = value;
      if (q !== NO_ACCOMPLICE) {
        // 共犯若是 q，每一個可能的兇手都不成立
        notBoth(this.others(culprit, q), cover(people.filter((p) => p !== q).map((p) => [only(this.atom(culprit, p)), ...this.notTogether(p, q)])));
        if (use('ACCOMPLICE_ADJACENT')) {
          const near = rooms.flatMap((r) => [...(this.neighbours.get(r) as Set<Id>)].map((r2) => [this.atom(crimeRoom, r), this.at(q, r2)]));
          const apart = choose(near);
          if (apart) push('ACCOMPLICE_ADJACENT', [], apart);
        }
      }
      for (const s of this.statements) {
        if (s.speaker === q && use('TESTIMONY_TRUE')) {
          const premises = choose(this.settle(s, true, false));
          if (premises) push('TESTIMONY_TRUE', [s.clueId], premises);
        }
        if (s.speaker !== q && use('TESTIMONY_FALSE')) {
          const premises = choose(this.settle(s, false));
          const notCulprit = this.atom(culprit, s.speaker);
          if (premises && known(notCulprit)) push('TESTIMONY_FALSE', [s.clueId], [...premises, notCulprit]);
        }
      }
      if (use('TESTIMONY_CONFLICT')) {
        this.statements.forEach((x, i) => this.statements.slice(i + 1).forEach((y) => {
          if (x.speaker === y.speaker || x.speaker === q || y.speaker === q) return;
          const clash = this.conflict(x, y);
          const premises = clash && [...clash, this.atom(culprit, x.speaker), this.atom(culprit, y.speaker)];
          if (premises && all(premises)) push('TESTIMONY_CONFLICT', [x.clueId, y.clueId], premises);
        }));
      }
    } else if (v.field === 'pair') {
      if (accomplice) {
        // 兇手與動機若是這一組：沒有共犯，以及每一個有同樣動機的共犯，都不成立
        const [p, m] = value.split(':') as [Id, Id];
        const helpers = people.filter((q) => q !== p && (this.motivesOf.get(q) as Id[]).includes(m));
        pairing(cover([[only(this.atom(accomplice, NO_ACCOMPLICE))], ...helpers.map((q) => [only(this.atom(accomplice, q)), ...this.notTogether(p, q).filter((g) => g.clueIds.length > 0)])]));
      }
    } else if (v.field === 'crimeRoom') {
      if (accomplice && use('ACCOMPLICE_ADJACENT')) {
        // 有共犯，但每一個可能的共犯都不在 value 隔壁
        const near = [...(this.neighbours.get(value) as Set<Id>)];
        const g = cover([[only(this.atom(accomplice, NO_ACCOMPLICE))], ...people.map((q) => [only(this.atom(accomplice, q)), only(...near.map((r) => this.at(q, r)))])]);
        if (g) push('ACCOMPLICE_ADJACENT', g.clueIds, g.premises);
      }
      if (use('CRIME_ROOM_LINK')) {
        const premises = choose(people.map((p) => [this.atom(culprit, p), this.at(p, value)]));
        if (premises) push('CRIME_ROOM_LINK', [], premises);
      }
      if (this.object.size > 0 && use('OBJECT_LINK')) {
        const premises = choose(weapon.values.map((w) => [this.atom(weapon, w), this.put(w, value)]));
        if (premises) push('OBJECT_LINK', [], premises);
      }
      if (emptyRoom && use('EMPTY_ROOM_LINK')) {
        const premises = this.others(emptyRoom, value);
        if (all(premises)) push('EMPTY_ROOM_LINK', [], premises);
      }
    } else if (v.field === 'emptyRoom') {
      if (use('EMPTY_ROOM_LINK')) {
        // 這裡有人、有物件或是案發地點，就不是空的
        for (const q of people) { const here = this.others(this.position.get(q) as Variable, value); if (all(here)) push('EMPTY_ROOM_LINK', [], here); }
        for (const w of weapon.values) { const here = this.others(this.object.get(w) as Variable, value); if (all(here)) push('EMPTY_ROOM_LINK', [], here); }
        const scene = this.others(crimeRoom, value);
        if (all(scene)) push('EMPTY_ROOM_LINK', [], scene);
        // 別的房間所有人都不在，或所有物件都不在，空的就是那一間
        for (const r of rooms) {
          if (r === value) continue;
          const nobody = people.map((q) => this.at(q, r));
          if (all(nobody)) push('EMPTY_ROOM_LINK', [], nobody);
          const nothing = weapon.values.map((w) => this.put(w, r));
          if (all(nothing)) push('EMPTY_ROOM_LINK', [], nothing);
        }
      }
    } else if (v.field === 'motive') {
      if (use('MOTIVE_LINK')) {
        const holders = people.filter((p) => (this.motivesOf.get(p) as Id[]).includes(value));
        const premises = choose(holders.map((p) => [this.atom(culprit, p), this.atom(pair, pairValue(p, value))]));
        if (premises) push('MOTIVE_LINK', [], premises);
      }
    }
    for (const s of this.statements) {
      if (s.claim.kind !== 'domain' || s.claim.variable !== v) continue;
      if (!s.claim.allowed.has(value)) {
        const honest = this.innocent(s.speaker);
        if (use('TESTIMONY_TRUSTED') && !honest.includes(target) && all(honest)) push('TESTIMONY_TRUSTED', [s.clueId], honest);
        // 兩個人不可能同時說謊時，至少一人說真話
        if (use('TESTIMONY_ONE_LIAR')) {
          for (const o of this.statements) {
            if (o.speaker !== s.speaker && o.claim.kind === 'domain' && o.claim.variable === v && !o.claim.allowed.has(value)) {
              const both = [s.speaker, o.speaker];
              const apart = !accomplice || this.shared(s.speaker, o.speaker).length === 0 ? only()
                : cover([[only(...both.map((x) => this.atom(culprit, x))), only(...both.map((x) => this.atom(accomplice, x)))]]);
              if (apart && !apart.premises.includes(target)) push('TESTIMONY_ONE_LIAR', [s.clueId, o.clueId].sort(compareIds), apart.premises);
            }
          }
        }
      } else if (use('TESTIMONY_REVERSED')) {
        for (const premises of this.guilty(s.speaker)) if (!premises.includes(target) && all(premises)) push('TESTIMONY_REVERSED', [s.clueId], premises);
      }
    }
    if (use('OR_ELIMINATION')) {
      for (const d of this.disjunctions) {
        d.branches.forEach((b, i) => {
          if (b.variable !== v || b.allowed.has(value)) return;
          const premises = d.branches.filter((_, j) => j !== i).flatMap((x) => [...x.allowed].map((y) => this.atom(x.variable, y)));
          if (all(premises)) push('OR_ELIMINATION', [d.clueId], premises);
        });
      }
    }
    if (found.length === 0) return null;
    // 先選最淺的前提，再選前提最少的；仍同分時維持規則順序
    const worst = (r: Reason): number => r.premises.reduce((m, a) => Math.max(m, rank(a)), 0);
    return found.reduce((best, r) => {
      const d = worst(r) - worst(best);
      return d < 0 || (d === 0 && r.premises.length < best.premises.length) ? r : best;
    });
  }
}

function answersFrom(b: Board, depth: readonly number[]): AnswerRecord<Id | null> {
  const out = {} as AnswerRecord<Id | null>;
  for (const f of b.answerFields) {
    const left = b.field(f).values.filter((x) => depth[b.atom(b.field(f), x)] === Infinity);
    out[f] = left.length === 1 ? (left[0] as Id) : null;
  }
  return out;
}

/** 以「空間推理層數」為代價的最小值；非空間規則不計層數。 */
function minimumSpatialDepth(b: Board): number | null {
  const level: number[] = new Array<number>(b.size).fill(Infinity);
  for (const a of b.literals.keys()) level[a] = 0;
  const rank = (a: number): number => level[a] as number;
  for (let s = 0; ; s++) {
    for (let changed = true; changed;) {
      changed = false;
      for (let a = 0; a < b.size; a++) {
        if (level[a] === Infinity && b.derive(a, rank, (r) => !SPATIAL_RULES.has(r))) { level[a] = s; changed = true; }
      }
    }
    const fields = answersFrom(b, level);
    if (b.answerFields.every((f) => fields[f] !== null)) return s;
    const next: number[] = [];
    for (let a = 0; a < b.size; a++) if (level[a] === Infinity && b.derive(a, rank, (r) => SPATIAL_RULES.has(r))) next.push(a);
    if (next.length === 0) return null;
    for (const a of next) level[a] = s + 1;
  }
}

/** 一層一層推出所有能推出的排除，直到沒有新的結論。 */
function propagate(b: Board): { depth: number[]; reasons: (Reason | undefined)[] } {
  const depth: number[] = new Array<number>(b.size).fill(Infinity);
  const reasons: (Reason | undefined)[] = new Array<Reason | undefined>(b.size).fill(undefined);
  for (const [a, r] of b.literals) { depth[a] = 0; reasons[a] = r; }
  const rank = (a: number): number => depth[a] as number;
  for (let layer = 1; ; layer++) {
    // 同一層只能使用前面各層的結論，所以先全部算完再一起寫入
    const found: [number, Reason][] = [];
    for (let a = 0; a < b.size; a++) {
      if (depth[a] !== Infinity) continue;
      const r = b.derive(a, rank, () => true);
      if (r) found.push([a, r]);
    }
    if (found.length === 0) break;
    for (const [a, r] of found) { depth[a] = layer; reasons[a] = r; }
  }
  return { depth, reasons };
}

/** 測試用：人類規則推出的全部排除，包含和答案無關的。 */
export function derivedExclusions(pack: WorldPack, clues: readonly Clue[]): Fact[] {
  const b = new Board(pack, clues);
  return propagate(b).depth.flatMap((d, a) => (d === Infinity ? [] : [b.fact(a)]));
}

export function solveLikeHuman(pack: WorldPack, clues: readonly Clue[]): HumanSolution {
  const b = new Board(pack, clues);
  const { depth, reasons } = propagate(b);
  const rank = (a: number): number => depth[a] as number;
  const answers = answersFrom(b, depth);
  const fieldDepths = {} as AnswerRecord<number | null>;
  for (const f of b.answerFields) {
    const v = answers[f] as Id | null;
    fieldDepths[f] = v === null ? null : Math.max(1, ...b.others(b.field(f), v).map(rank));
  }
  const solved = b.answerFields.every((f) => answers[f] !== null);

  // ───── 只收集答案欄位依賴到的步驟 ─────
  interface Draft { variable: Variable; depth: number; atoms: Set<number>; settles: Id | null }
  const drafts = new Map<string, Draft>();
  const draftKey = (v: Variable, d: number): string => `${String(d).padStart(3, '0')}|${String(v.base).padStart(4, '0')}`;
  const fieldClues = {} as AnswerRecord<Id[]>;
  const draftOf = (v: Variable, d: number): Draft => {
    const k = draftKey(v, d);
    let x = drafts.get(k);
    if (!x) drafts.set(k, (x = { variable: v, depth: d, atoms: new Set(), settles: null }));
    return x;
  };
  const need = (atom: number, used: Set<Id>, seen: Set<number>): void => {
    if (seen.has(atom)) return;
    seen.add(atom);
    const r = must(reasons[atom], '理由');
    r.clueIds.forEach((c) => used.add(c));
    if (rank(atom) > 0) draftOf(must(b.owner[atom], '變數'), rank(atom)).atoms.add(atom);
    r.premises.forEach((p) => need(p, used, seen));
  };
  for (const f of b.answerFields) {
    const used = new Set<Id>();
    const v = answers[f] as Id | null;
    if (v !== null) {
      const others = b.others(b.field(f), v);
      others.forEach((a) => need(a, used, new Set()));
      draftOf(b.field(f), fieldDepths[f] as number).settles = v;
    }
    fieldClues[f] = uniqueSorted(used);
  }
  // 位置在某一步完全確定時，一併寫出「某人位於某房間」，方便閱讀
  const neededAtoms = new Set([...drafts.values()].flatMap((d) => [...d.atoms]));
  for (const d of drafts.values()) {
    if (!['position', 'object', 'emptyRoom'].includes(d.variable.field)) continue;
    const left = d.variable.values.filter((x) => rank(b.atom(d.variable, x)) > d.depth);
    if (left.length !== 1) continue;
    const others = b.others(d.variable, left[0] as Id);
    if (others.every((a) => rank(a) === 0 || neededAtoms.has(a)) && Math.max(...others.map(rank)) === d.depth) d.settles = left[0] as Id;
  }

  const ordered = [...drafts.keys()].sort(compareIds).map((k) => drafts.get(k) as Draft);
  const stepId = new Map(ordered.map((d, i) => [draftKey(d.variable, d.depth), `s${i + 1}`]));
  const stepOfAtom = (a: number): string => must(stepId.get(draftKey(must(b.owner[a], '變數'), rank(a))), '步驟');
  const steps: ProofStep[] = ordered.map((d, i) => {
    const own = [...d.atoms].sort((x, y) => x - y);
    const settled = d.settles === null ? [] : b.others(d.variable, d.settles);
    const inputClues = new Set<Id>();
    const premiseSteps = new Set<string>();
    const cite = (a: number): void => {
      if (rank(a) === 0) must(reasons[a], '理由').clueIds.forEach((c) => inputClues.add(c));
      else premiseSteps.add(stepOfAtom(a));
    };
    const grouped = new Map<string, ProofReason>();
    const add = (r: Reason, conclusion: number): void => {
      const key = `${r.ruleId}|${r.clueIds.join(',')}|${[...r.premises].sort((x, y) => x - y).join(',')}`;
      const hit = grouped.get(key);
      if (hit) { hit.conclusions.push(b.fact(conclusion)); return; }
      grouped.set(key, { ruleId: r.ruleId, clueIds: [...r.clueIds], premises: r.premises.map((a) => b.fact(a)), conclusions: [b.fact(conclusion)] });
    };
    for (const a of own) {
      const r = must(reasons[a], '理由');
      r.clueIds.forEach((c) => inputClues.add(c));
      r.premises.forEach(cite);
      add(r, a);
    }
    for (const a of settled) {
      if (d.atoms.has(a)) continue;
      cite(a);
      if (rank(a) === 0) add(must(reasons[a], '理由'), a);
    }
    const reasonsOut = [...grouped.values()];
    const primary = reasonsOut.find((r) => own.length === 0 || r.premises.length > 0 || SPATIAL_RULES.has(r.ruleId)) ?? (reasonsOut[0] as ProofReason);
    const facts = own.map((a) => b.fact(a));
    if (d.settles !== null) {
      const v = d.variable;
      facts.push(v.subject === undefined ? { op: 'IS', field: v.field, value: d.settles } : { op: 'IS', field: v.field, subject: v.subject, value: d.settles });
    }
    return {
      id: `s${i + 1}`,
      ruleId: primary.ruleId,
      inputClueIds: uniqueSorted(inputClues),
      premiseStepIds: sortedBy([...premiseSteps], (x) => x.slice(1).padStart(4, '0')),
      derivedFacts: facts,
      depth: d.depth,
      reasons: reasonsOut,
    };
  });
  return {
    solved,
    answers,
    fieldDepths,
    proofDepth: solved ? Math.max(...b.answerFields.map((f) => fieldDepths[f] as number)) : null,
    spatialDepth: solved ? minimumSpatialDepth(b) : null,
    steps,
    fieldClueIds: fieldClues,
  };
}
