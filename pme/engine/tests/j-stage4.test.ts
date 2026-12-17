// 第四階段：證詞（規則 v3）、空房間與新場景（v4）、兩者合併（v5）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Clue, Id, Predicate, PrivateCase, RuleId, WorldPack } from '../types.ts';
import { ANSWER_FIELDS, DIFFICULTIES, LOCALES } from '../types.ts';
import { featuresOf } from '../versions.ts';
import { MIST_HARBOR_2_0, MIST_HARBOR_TESTIMONY } from '../world/packs/mist-harbor.ts';
import { NIGHT_TRAIN, NIGHT_TRAIN_TESTIMONY } from '../world/packs/night-train.ts';
import { buildUniverse, truthKey } from '../world/enumerate.ts';
import { validatePack } from '../world/validate-pack.ts';
import { validatePredicate } from '../constraints/ast.ts';
import { evaluate, predicateMask, universeMask } from '../constraints/evaluate.ts';
import { andInto, hasBit, isSubset } from '../util/bitset.ts';
import type { Bitset } from '../util/bitset.ts';
import { clueCatalog, makeClue, toClue, trueClues } from '../clues/pool.ts';
import { templateOf } from '../clues/templates.ts';
import { renderClue, renderPublicRules } from '../clues/render.ts';
import { solve, solveFromPack } from '../solver/exact.ts';
import { derivedExclusions, solveLikeHuman } from '../solver/human.ts';
import { checkProof, factMask } from '../solver/proof.ts';
import { explainProof } from '../solver/explain.ts';
import { generateCase } from '../generator/case.ts';
import { generateTable } from '../generator/table.ts';
import { validateCase } from '../validation/validate-case.ts';
import { toPublicCase } from '../serialization/public-case.ts';
import { accuse, answerAsk, askAbout, chooseOffer, startExchange } from '../session/exchange.ts';
import type { ExchangeGame, ExchangeResult } from '../session/exchange.ts';
import { botAccuse, botAnswer, botAsk, botChoose } from '../session/bot.ts';
import { createRng } from '../random/seeded-rng.ts';
import { canonicalHash } from '../util/canonical-json.ts';
import { clonePlain } from '../util/order.ts';

const M = MIST_HARBOR_TESTIMONY; const T = NIGHT_TRAIN; const X = NIGHT_TRAIN_TESTIMONY;
const PACKS: WorldPack[] = [M, T, X];
const isTestimony = (c: Pick<Clue, 'templateId'>): boolean => templateOf(c.templateId).family === 'testimony';
const make = (p: WorldPack, d: (typeof DIFFICULTIES)[number], seed: string): PrivateCase => { const r = generateCase({ packId: p.id, packVersion: p.version, seed, difficulty: d, maxAttempts: 500 }); assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.error.reasons)); return r.value; };

test('世界數：證詞不增加世界；夜行列車 23,040 個世界、160 個答案，剛好一節空車廂，空的沒有物件', () => {
  assert.equal(buildUniverse(M).worlds.length, 4608);
  for (const p of [T, X]) {
    const u = buildUniverse(p);
    assert.equal(u.worlds.length, 8 * 120 * 24);
    assert.equal(u.answers.length, 160);
    assert.equal(new Set(u.worlds.map((w) => JSON.stringify(w))).size, u.worlds.length);
    for (const w of u.worlds) {
      const taken = Object.values(w.positions); const full = Object.values(w.objects as Record<Id, Id>);
      assert.ok(new Set(taken).size === 4 && new Set(full).size === 4 && full.every((r) => taken.includes(r)));
      assert.equal(w.truth.crimeRoomId, w.positions[w.truth.culpritId]);
      assert.equal((w.objects as Record<Id, Id>)[w.truth.weaponId], w.truth.crimeRoomId);
    }
  }
});

test('世界包檢查：房間數、物件數、證詞模板、稱呼格式不符都拒絕', () => {
  const code = (p: WorldPack, f: (x: any) => void): string => { const x = clonePlain(p); f(x); const r = validatePack(x); return r.ok ? 'OK' : r.error.code; };
  for (const p of PACKS) assert.equal(code(p, () => {}), 'OK');
  assert.equal(code(T, (x) => { x.rooms.pop(); x.edges.pop(); }), 'ROOM_COUNT');
  assert.equal(code(T, (x) => { x.weapons.pop(); }), 'ROOM_COUNT');
  assert.equal(code(M, (x) => { x.rulesetVersion = 'v2'; }), 'TEMPLATE_RULESET');
  assert.equal(code(T, (x) => { x.rulesetVersion = 'v3'; }), 'ROOM_COUNT');
  assert.equal(code(M, (x) => { x.enabledTemplates = MIST_HARBOR_2_0.enabledTemplates; }), 'TEMPLATE_COVERAGE');
  assert.equal(code(T, (x) => { x.place.unit = ''; }), 'SCHEMA');
  assert.equal(code(T, (x) => { x.place.extra = 1; }), 'SCHEMA');
});

test('證詞的語意：兇手說的不成立，其他人說的成立；語法只在有證詞的規則版本合法，不能巢狀', () => {
  const u = buildUniverse(M);
  const said: Predicate = { op: 'SAID', person: 'A', claim: { op: 'AT', person: 'C', room: 'G' } };
  for (const w of u.worlds) assert.equal(evaluate(said, w, u), w.truth.culpritId === 'A' ? w.positions['C'] !== 'G' : w.positions['C'] === 'G');
  assert.ok(validatePredicate(said, M).ok);
  const code = (p: unknown, pack: WorldPack): string => { const r = validatePredicate(p, pack); return r.ok ? 'OK' : r.error.code; };
  assert.equal(code(said, MIST_HARBOR_2_0), 'UNSUPPORTED_OP');
  assert.equal(code({ op: 'SAID', person: 'A', claim: said }, M), 'UNSUPPORTED_OP');
  assert.equal(code({ op: 'SAID', person: 'A', claim: { op: 'NOT', child: said } }, M), 'UNSUPPORTED_OP');
  assert.equal(code({ op: 'SAID', person: 'Z', claim: { op: 'AT', person: 'C', room: 'G' } }, M), 'BAD_REFERENCE');
  assert.equal(code({ op: 'SAID', person: 'A', claim: { op: 'AT', person: 'C', room: 'Z' } }, M), 'BAD_REFERENCE');
  assert.equal(code({ op: 'SAID', person: 'A' }, M), 'SCHEMA');
  assert.equal(code({ op: 'EMPTY', room: 'G' }, M), 'UNSUPPORTED_OP');
  assert.equal(code({ op: 'EMPTY', room: 'T5' }, T), 'OK');
});

test('加速用的遮罩和逐世界判定完全相同（四個世界包、全部線索）；沒有永真或永假', () => {
  for (const p of [MIST_HARBOR_2_0, ...PACKS]) {
    const u = buildUniverse(p);
    for (const e of clueCatalog(u)) {
      const mask = predicateMask(e.predicate, u);
      let n = 0;
      u.worlds.forEach((w, i) => { const v = evaluate(e.predicate, w, u); if (v) n++; if (v !== hasBit(mask, i)) assert.fail(JSON.stringify(e.predicate)); });
      assert.ok(n > 0 && n < u.worlds.length);
    }
  }
});

test('文字：證詞一定註明是誰說的、調查時點；自己的位置用「我」；車廂場景不出現「房間」；費用一致', () => {
  const zh = (p: WorldPack, id: string, params: Record<string, string>): string => renderClue({ templateId: id, params }, p);
  assert.equal(zh(M, 'say_at', { person: 'A', who: 'C', room: 'G' }), '銀行家的證詞：「調查時點，作家在溫室。」');
  assert.equal(zh(M, 'say_at', { person: 'A', who: 'A', room: 'G' }), '銀行家的證詞：「調查時點，我在溫室。」');
  assert.equal(zh(M, 'say_not_at', { person: 'A', who: 'A', room: 'G' }), '銀行家的證詞：「調查時點，我不在溫室。」');
  assert.equal(zh(M, 'say_with', { person: 'B', who: 'D', weapon: 'O1' }), '醫生的證詞：「調查時點，收藏家和羅盤在同一個房間。」');
  assert.equal(zh(X, 'say_next', { person: 'P1', who: 'P2' }), '車掌的證詞：「調查時點，我和歌手在相鄰的車廂。」');
  assert.equal(zh(X, 'say_object', { person: 'P1', weapon: 'Q1', room: 'T2' }), '車掌的證詞：「調查時點，懷錶在餐車。」');
  assert.equal(zh(X, 'say_empty', { person: 'P1', room: 'T5' }), '車掌的證詞：「調查時點，觀景車沒有人。」');
  assert.equal(zh(T, 'room_occupied', { room: 'T5' }), '調查時點，觀景車有人。');
  assert.equal(renderClue({ templateId: 'say_at', params: { person: 'A', who: 'A', room: 'G' } }, M, 'en'), 'The Banker said: "At the time under investigation, I was in the Greenhouse."');
  assert.equal(renderClue({ templateId: 'say_with', params: { person: 'A', who: 'C', weapon: 'O1' } }, M, 'en'), 'The Banker said: "At the time under investigation, the Writer was in the same room as the Compass."');
  for (const p of PACKS) for (const e of clueCatalog(buildUniverse(p))) for (const locale of LOCALES) {
    const text = e.template.render(e.params, locale, p);
    if (p !== M) assert.ok(!/房間|\brooms?\b/.test(text), text);
    if (!isTestimony({ templateId: e.template.id })) continue;
    const speaker = p.people.find((x) => x.id === e.params['person'])?.name[locale] as string;
    assert.ok(locale === 'en' ? text.toLowerCase().startsWith(`${speaker.toLowerCase()} said: "`) : text.startsWith(`${speaker}的證詞：「調查時點，`), text);
    assert.equal(e.template.cost(e.params), 2);
    assert.equal((e.predicate as { op: string }).op, 'SAID');
  }
  for (const p of PACKS) {
    const rules = renderPublicRules(p).join('\n');
    assert.equal(rules.includes('兇手說的一定是假話，其他人說的一定是真話'), featuresOf(p.rulesetVersion).testimony);
    assert.equal(rules.includes('所有線索都是真的，沒有謊言'), !featuresOf(p.rulesetVersion).testimony);
    assert.equal(rules.includes('剛好有一節車廂是空的'), p !== M);
    if (p !== M) assert.ok(!rules.includes('房間'), rules);
  }
});

const samples = new Map<WorldPack, PrivateCase[]>();
test('生成：三個新世界包、三種難度各 30 案，全部通過驗證；每人剛好一句證詞，而且沒有證詞就不能確定兇手', () => {
  for (const p of PACKS) {
    const u = buildUniverse(p); const list: PrivateCase[] = [];
    for (const d of DIFFICULTIES) for (let i = 0; i < 30; i++) {
      const c = make(p, d, `s4-${i}`); list.push(c);
      assert.ok(validateCase(JSON.parse(JSON.stringify(c)), p).ok);
      assert.deepEqual(solveFromPack(p, c.deck).answerKeys, [truthKey(c.truth)]);
      const said = c.deck.filter(isTestimony);
      if (!featuresOf(p.rulesetVersion).testimony) { assert.equal(said.length, 0); continue; }
      assert.deepEqual(said.map((x) => x.params['person']).sort(), p.people.map((x) => x.id).sort());
      const without = solve(u, c.deck.filter((x) => !isTestimony(x))).answers;
      assert.ok(new Set(without.map((a) => a.culpritId)).size > 1, c.id);
      // 兇手的證詞內容不成立，其他人的成立
      const world = c.world;
      for (const s of said) assert.equal(evaluate((s.predicate as { claim: Predicate }).claim, world, u), s.params['person'] !== c.truth.culpritId);
      assert.equal(toPublicCase(c, p).offers.filter((o) => o.topic === 'testimony').length, 4);
    }
    samples.set(p, list);
  }
});

test('驗證器會擋下：少一句證詞、同一人兩句、把兇手的假話改成真話', () => {
  const c = (samples.get(M) as PrivateCase[]).find((x) => x.deck.length < 12) as PrivateCase;
  const bad = (f: (x: any) => void): string[] => { const x = JSON.parse(JSON.stringify(c)); f(x); const r = validateCase(x, M); return r.ok ? [] : r.error.map((e) => e.code); };
  assert.deepEqual(bad(() => {}), []);
  const at = c.deck.findIndex(isTestimony);
  assert.ok(bad((x) => { const [gone] = x.deck.splice(at, 1); x.offers = x.offers.filter((o: any) => o.clueId !== gone.id); }).length > 0);
  const liar = c.deck.findIndex((x) => isTestimony(x) && x.params['person'] === c.truth.culpritId);
  const u = buildUniverse(M);
  const honest = clueCatalog(u).find((e) => e.template.id === 'say_at' && e.params['person'] === c.truth.culpritId && e.params['room'] === c.world.positions[e.params['who'] as string]);
  assert.ok(honest);
  assert.ok(bad((x) => { x.deck[liar] = toClue(honest, x.deck[liar].id); }).includes('FALSE_CLUE'));
});

const clue = (p: WorldPack, id: string, t: string, params: Record<string, string>): Clue => makeClue(p, id, t, params);
/** 人類規則從這幾條線索推出的步驟裡，有沒有用到某條規則；有的話，結論要和精確求解器一致 */
function usedRules(p: WorldPack, clues: Clue[]): { rules: Set<RuleId>; steps: ReturnType<typeof solveLikeHuman> } {
  const h = solveLikeHuman(p, clues);
  return { rules: new Set(h.steps.flatMap((s) => s.reasons.map((r) => r.ruleId))), steps: h };
}
test('證詞推理：拆穿謊言、互相矛盾、反推假話、相信真話，各有一個手工例子', () => {
  // 作家說「醫生在書房」，但醫生其實在大廳 → 作家說謊 → 兇手是作家
  const lie = usedRules(M, [clue(M, 'a', 'say_at', { person: 'C', who: 'B', room: 'S' }), clue(M, 'b', 'position_is', { person: 'B', room: 'H' })]);
  assert.equal(lie.steps.answers.culprit, 'C'); assert.ok(lie.rules.has('TESTIMONY_FALSE'));
  // 銀行家說作家在溫室、醫生說作家在大廳，不可能同時成立 → 兇手在這兩人之中；再排除醫生
  const clash = usedRules(M, [clue(M, 'a', 'say_at', { person: 'A', who: 'C', room: 'G' }), clue(M, 'b', 'say_at', { person: 'B', who: 'C', room: 'H' }), clue(M, 'c', 'culprit_not', { person: 'B' })]);
  assert.equal(clash.steps.answers.culprit, 'A'); assert.ok(clash.rules.has('TESTIMONY_CONFLICT'));
  // 兩個不同的人說自己在同一個房間，也是矛盾
  const same = usedRules(M, [clue(M, 'a', 'say_at', { person: 'A', who: 'A', room: 'G' }), clue(M, 'b', 'say_at', { person: 'B', who: 'B', room: 'G' }), clue(M, 'c', 'culprit_not', { person: 'A' })]);
  assert.equal(same.steps.answers.culprit, 'B');
  // 兇手是銀行家，他說「我不在溫室」是假話 → 他在溫室 → 案發地點是溫室
  const turn = usedRules(M, [clue(M, 'a', 'say_not_at', { person: 'A', who: 'A', room: 'G' }), clue(M, 'b', 'pair_either', { person1: 'A', motive1: 'debt', person2: 'B', motive2: 'debt' }), clue(M, 'c', 'culprit_not', { person: 'B' })]);
  assert.equal(turn.steps.answers.crimeRoom, 'G'); assert.ok(turn.rules.has('TESTIMONY_REVERSED'));
  // 醫生不是兇手，說的是真話：「銀行家和羅盤同房」；兇手是銀行家 → 物件是羅盤
  const trust = usedRules(M, [clue(M, 'a', 'say_with', { person: 'B', who: 'A', weapon: 'O1' }), clue(M, 'b', 'pair_either', { person1: 'A', motive1: 'debt', person2: 'B', motive2: 'debt' }), clue(M, 'c', 'culprit_not', { person: 'B' })]);
  assert.equal(trust.steps.answers.weapon, 'O1');
  // 兩人都說羅盤在溫室；只有一人說謊，所以一定是真的
  const both = usedRules(M, [clue(M, 'a', 'say_object', { person: 'A', weapon: 'O1', room: 'G' }), clue(M, 'b', 'say_object', { person: 'B', weapon: 'O1', room: 'G' }), clue(M, 'c', 'crime_room_is', { room: 'G' })]);
  assert.equal(both.steps.answers.weapon, 'O1'); assert.ok(both.rules.has('TESTIMONY_ONE_LIAR'));
});

test('空車廂推理：四節有人就知道空的是哪一節；空的不可能是案發地點', () => {
  const r = usedRules(T, [clue(T, 'a', 'crime_room_not', { room: 'T1' }), clue(T, 'b', 'crime_room_not', { room: 'T2' }), clue(T, 'c', 'crime_room_not', { room: 'T3' }), clue(T, 'd', 'room_empty', { room: 'T4' })]);
  assert.equal(r.steps.answers.crimeRoom, 'T5'); assert.ok(r.rules.has('EMPTY_ROOM_LINK'));
  // 沒有空車廂資訊時，不能用「每節都有人」推論
  const places = ['T1', 'T2', 'T3'].map((room, i) => clue(T, `p${i}`, 'position_is', { person: `P${i + 1}`, room }));
  const open = solveLikeHuman(T, [...places, clue(T, 'x', 'pair_not', { person: 'P1', motive: 'debt' })]);
  assert.equal(open.answers.crimeRoom, null);
});

test('推理證明全部正確：生成案件逐步檢查；證詞與空車廂的每條規則都實際用到', () => {
  const seen = new Set<RuleId>();
  for (const [p, list] of samples) {
    const u = buildUniverse(p);
    for (const c of list) {
      const checked = checkProof(u, c.deck, c.report.proof);
      assert.ok(checked.ok, checked.ok ? '' : checked.error.message);
      c.report.proof.forEach((s) => s.reasons.forEach((r) => seen.add(r.ruleId)));
      const text = JSON.stringify(explainProof(c.report.proof, c.deck, p)) + JSON.stringify(explainProof(c.report.proof, c.deck, p, 'en'));
      assert.ok(!/undefined|null|「[^」]*「/.test(text), text);
    }
  }
  for (const r of ['EMPTY_ROOM_LINK', 'TESTIMONY_TRUSTED', 'TESTIMONY_REVERSED', 'TESTIMONY_TRUE', 'TESTIMONY_FALSE', 'TESTIMONY_CONFLICT'] as RuleId[]) assert.ok(seen.has(r), r);
});

/** 多跑幾組：PME_FUZZ=5000 node --test engine/tests/j-stage4.test.ts */
const FUZZ = Number(process.env['PME_FUZZ'] ?? 400);
test('隨機線索組合：人類規則推出的每個答案、每個中間排除，都和精確求解器一致', () => {
  let some = 0; let full = 0; let exclusions = 0;
  for (const p of PACKS) {
    const u = buildUniverse(p);
    const masks = new Map<string, Bitset>();
    for (let i = 0; i < FUZZ; i++) {
      const rng = createRng('fuzz', p.id, i);
      const world = u.worlds[rng.int(u.worlds.length)] as (typeof u.worlds)[number];
      const pool = rng.shuffle(trueClues(u, world));
      const said = pool.filter((e) => e.template.family === 'testimony');
      const facts = pool.filter((e) => e.template.family !== 'testimony');
      const clues = [...said.slice(0, said.length ? 2 + rng.int(7) : 0), ...facts.slice(0, 1 + rng.int(16))].map((e, k) => toClue(e, `f${k}`));
      const left = universeMask(u);
      for (const c of clues) andInto(left, predicateMask(c.predicate, u));
      for (const f of derivedExclusions(p, clues)) {
        const k = JSON.stringify(f);
        let m = masks.get(k); if (!m) masks.set(k, (m = factMask(f, u)));
        exclusions++;
        assert.ok(isSubset(left, m), `${p.id} ${i} ${k}`);
      }
      const h = solveLikeHuman(p, clues); const exact = solve(u, clues).answers;
      const key = { culprit: 'culpritId', motive: 'motiveId', weapon: 'weaponId', crimeRoom: 'crimeRoomId' } as const;
      for (const f of ANSWER_FIELDS) if (h.answers[f] !== null) { some++; assert.ok(exact.every((a) => a[key[f]] === h.answers[f]), `${p.id} ${i} ${f}`); }
      if (h.solved) { full++; assert.ok(checkProof(u, clues, h.steps).ok); }
    }
  }
  assert.ok(some > FUZZ && full > FUZZ / 5 && exclusions > FUZZ * 30, `${some} ${full} ${exclusions}`);
});

test('交換線索：三個新世界包、2–6 人都能成局，電腦對打都會分出勝負', () => {
  const take = (r: ExchangeResult): ExchangeGame => { assert.ok(r.ok, r.ok ? '' : r.error.message); return r.value.game; };
  for (const p of PACKS) for (const [i, n] of [2, 3, 4, 5, 6].entries()) {
    const made = generateTable({ packId: p.id, packVersion: p.version, seed: `x-${n}`, difficulty: DIFFICULTIES[i % 3] as never, maxAttempts: 500 }, n);
    assert.ok(made.ok); const { case: c, deal } = made.value;
    assert.equal(deal.clues.filter(isTestimony).length, featuresOf(p.rulesetVersion).testimony ? 4 : 0, '補充線索不會多出證詞');
    assert.deepEqual(solveFromPack(p, deal.clues).answerKeys, [truthKey(c.truth)]);
    let g = take(startExchange(c, deal, Array.from({ length: n }, (_, k) => `p${k}`)));
    const rng = createRng('x', p.id, n);
    for (let k = 0; k < 3000 && g.state.step !== 'over'; k++) {
      const s = g.state;
      const who = s.order.map((q) => ({ q, a: botAccuse(g, p, q, 'hard') })).find((x) => x.a);
      if (who) { g = take(accuse(g, p, who.q, who.a as never, () => 0)); assert.equal(g.state.winner, who.q); break; }
      if (s.step === 'ask') g = take(askAbout(g, p, s.turn, botAsk(g, p, s.turn, 'hard', rng)));
      else if (s.step === 'offer') { const q = s.order.find((x) => x !== s.turn && !(x in s.offers)) as Id; g = take(answerAsk(g, p, q, botAnswer(g, p, q, rng))); }
      else { const o = botChoose(g, rng); g = take(chooseOffer(g, s.turn, o)); }
    }
    assert.equal(g.state.step, 'over', `${p.id} ${n}`);
  }
});

const GOLDEN: Record<string, string> = {
  'mist-harbor-testimony@1.0.0 easy': 'e16e3e2ca6bf0910', 'mist-harbor-testimony@1.0.0 normal': 'eda6b9a48f74c3a0', 'mist-harbor-testimony@1.0.0 hard': '6512f44821aa13ed',
  'night-train@1.0.0 easy': '15f94cb107223936', 'night-train@1.0.0 normal': '05566a930678e03d', 'night-train@1.0.0 hard': 'c610041c0029bcd3',
  'night-train-testimony@1.0.0 easy': 'ab8d249d30380784', 'night-train-testimony@1.0.0 normal': 'bf3a38d864eb5c49', 'night-train-testimony@1.0.0 hard': '0108dff5d6f33154',
};
test('同一個種子永遠得到同一個案件（固定雜湊）', () => {
  const got: Record<string, string> = {};
  for (const p of PACKS) for (const d of DIFFICULTIES) got[`${p.id}@${p.version} ${d}`] = canonicalHash(make(p, d, 'golden')).slice(0, 16);
  assert.deepEqual(got, GOLDEN);
});
