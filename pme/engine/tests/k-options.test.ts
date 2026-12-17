// 開房間可以選的規則：共犯（v6–v9）、進階交換
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Clue, Id, Predicate, PrivateCase, RuleId, Truth, WorldPack } from '../types.ts';
import { DIFFICULTIES, LOCALES, NO_ACCOMPLICE } from '../types.ts';
import { answerFieldsOf, featuresOf } from '../versions.ts';
import { ACCOMPLICE_TEMPLATES, MIST_HARBOR_2_0, MIST_HARBOR_ACCOMPLICE, MIST_HARBOR_TESTIMONY_ACCOMPLICE } from '../world/packs/mist-harbor.ts';
import { NIGHT_TRAIN_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE } from '../world/packs/night-train.ts';
import { buildUniverse, legalTruth, truthKey } from '../world/enumerate.ts';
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
import { allSubjects, generateTable, subjectKey, subjectsOf } from '../generator/table.ts';
import { validateCase } from '../validation/validate-case.ts';
import { toPublicCase } from '../serialization/public-case.ts';
import { accuse, answerAsk, askAbout, chooseOffer, drawInstead, eligibleOffers, eligiblePayment, EXCHANGE_RULES, exchangeView, leaveExchange, pointsOf, startExchange } from '../session/exchange.ts';
import type { ExchangeGame, ExchangeMode, ExchangeResult } from '../session/exchange.ts';
import { botAccuse, botAnswer, botAsk, botChoose } from '../session/bot.ts';
import { startSolo, submitAccusation, viewOf } from '../session/solo.ts';
import { createRng } from '../random/seeded-rng.ts';
import { canonicalHash } from '../util/canonical-json.ts';
import { clonePlain } from '../util/order.ts';

const M = MIST_HARBOR_ACCOMPLICE; const MT = MIST_HARBOR_TESTIMONY_ACCOMPLICE; const T = NIGHT_TRAIN_ACCOMPLICE; const TT = NIGHT_TRAIN_TESTIMONY_ACCOMPLICE;
const PACKS: WorldPack[] = [M, MT, T, TT];
const talks = (p: WorldPack): boolean => featuresOf(p.rulesetVersion).testimony;
const isSaid = (c: Pick<Clue, 'templateId'>): boolean => templateOf(c.templateId).family === 'testimony';
const make = (p: WorldPack, d: (typeof DIFFICULTIES)[number], seed: string): PrivateCase => { const r = generateCase({ packId: p.id, packVersion: p.version, seed, difficulty: d, maxAttempts: 500 }); assert.ok(r.ok, r.ok ? '' : JSON.stringify(r.error.reasons)); return r.value; };
const take = (r: ExchangeResult): ExchangeGame => { assert.ok(r.ok, r.ok ? '' : `${r.error.code} ${r.error.message}`); return r.value.game; };
const code = (r: { ok: boolean; error?: { code: string } }): string => (r.ok ? 'OK' : (r.error as { code: string }).code);

// ───── 共犯 ─────
test('共犯的世界：有沒有共犯都列進來；共犯和兇手有同一個動機、在隔壁；數量和逐一計算相同', () => {
  for (const [p, worlds, answers] of [[M, 6912, 256], [MT, 6912, 256], [T, 32256, 320], [TT, 32256, 320]] as const) {
    const u = buildUniverse(p);
    assert.equal(u.worlds.length, worlds); assert.equal(u.answers.length, answers);
    assert.equal(new Set(u.worlds.map((w) => JSON.stringify(w))).size, worlds);
    const near = new Set(p.edges.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
    const bare = new Map<string, Set<string>>();
    for (const w of u.worlds) {
      const key = JSON.stringify([w.truth.culpritId, w.truth.motiveId, w.truth.weaponId, w.positions, w.objects]);
      if (!bare.has(key)) bare.set(key, new Set());
      (bare.get(key) as Set<string>).add(w.truth.accompliceId as string);
    }
    for (const [key, got] of bare) {
      const [culprit, motive, , positions] = JSON.parse(key) as [Id, Id, Id, Record<Id, Id>];
      const want = p.people.filter((x) => x.id !== culprit && x.motives.includes(motive) && near.has(`${positions[culprit]}|${positions[x.id]}`)).map((x) => x.id);
      assert.deepEqual([...got].sort(), [NO_ACCOMPLICE, ...want].sort());
    }
  }
});

test('世界包檢查：共犯模板只能用在有共犯的規則版本；不能少；不能有人的代號叫 none', () => {
  const check = (p: WorldPack, f: (x: any) => void): string => { const x = clonePlain(p); f(x); return code(validatePack(x)); };
  for (const p of PACKS) assert.equal(check(p, () => {}), 'OK');
  assert.equal(check(MIST_HARBOR_2_0, (x) => { x.enabledTemplates.push('accomplice_none'); }), 'TEMPLATE_RULESET');
  assert.equal(check(M, (x) => { x.enabledTemplates = x.enabledTemplates.filter((t: string) => !ACCOMPLICE_TEMPLATES.includes(t)); }), 'TEMPLATE_COVERAGE');
  assert.notEqual(check(M, (x) => { x.people[0].id = NO_ACCOMPLICE; }), 'OK');
  assert.equal(legalTruth(M, { culpritId: 'A', motiveId: 'debt', weaponId: 'O1', crimeRoomId: 'H', accompliceId: 'B' })?.accompliceId, 'B');
  for (const bad of [undefined, '', 'A', 'C', 'Z', null]) assert.equal(legalTruth(M, { culpritId: 'A', motiveId: 'debt', weaponId: 'O1', crimeRoomId: 'H', accompliceId: bad as never }), null, String(bad));
  assert.deepEqual(Object.keys(legalTruth(MIST_HARBOR_2_0, { culpritId: 'A', motiveId: 'debt', weaponId: 'O1', crimeRoomId: 'H', accompliceId: 'B' }) as Truth).includes('accompliceId'), false, '沒有共犯的規則不收共犯欄');
});

test('語意：共犯說的也是假話；舊規則不接受共犯條件；遮罩和逐世界判定完全相同', () => {
  const said: Predicate = { op: 'SAID', person: 'A', claim: { op: 'AT', person: 'C', room: 'G' } };
  const u = buildUniverse(MT);
  let helpers = 0;
  for (const w of u.worlds) {
    const lies = w.truth.culpritId === 'A' || w.truth.accompliceId === 'A';
    if (w.truth.accompliceId === 'A') helpers++;
    assert.equal(evaluate(said, w, u), (w.positions['C'] === 'G') !== lies);
  }
  assert.ok(helpers > 0);
  for (const op of [{ op: 'HAS_ACCOMPLICE' }, { op: 'ACCOMPLICE_IS', person: 'A' }]) {
    assert.equal(code(validatePredicate(op, M)), 'OK');
    assert.equal(code(validatePredicate(op, MIST_HARBOR_2_0)), 'UNSUPPORTED_OP');
  }
  assert.equal(code(validatePredicate({ op: 'ACCOMPLICE_IS', person: 'Z' }, M)), 'BAD_REFERENCE');
  for (const p of PACKS) {
    const v = buildUniverse(p);
    for (const e of clueCatalog(v)) {
      const mask = predicateMask(e.predicate, v); let n = 0;
      v.worlds.forEach((w, i) => { const x = evaluate(e.predicate, w, v); if (x) n++; if (x !== hasBit(mask, i)) assert.fail(JSON.stringify(e.predicate)); });
      assert.ok(n > 0 && n < v.worlds.length);
    }
  }
});

test('文字：共犯線索一律寫明本案；公開規則說清楚共犯的條件', () => {
  const zh = (id: string, params: Record<string, string>): string => renderClue({ templateId: id, params }, M);
  assert.equal(zh('accomplice_either', { person1: 'A', person2: 'B' }), '本案有共犯，是銀行家或醫生。');
  assert.equal(zh('accomplice_exists', {}), '本案有共犯。');
  assert.equal(zh('accomplice_none', {}), '本案沒有共犯。');
  assert.equal(zh('acted_alone', { person1: 'A', person2: 'B' }), '本案沒有共犯，兇手是銀行家或醫生。');
  assert.equal(zh('not_involved', { person: 'B' }), '醫生和本案無關，不是兇手，也不是共犯。');
  for (const e of clueCatalog(buildUniverse(T))) if (e.template.family === 'accomplice') for (const locale of LOCALES) { assert.equal(e.template.cost(e.params), 2, '費用一律 2，看不出有沒有共犯'); assert.ok(e.template.render(e.params, locale, T).includes(locale === 'en' ? 'this case' : '本案')); }
  for (const p of PACKS) {
    const rules = renderPublicRules(p).join('\n');
    assert.ok(rules.includes('可能有一名共犯，也可能沒有') && rules.includes('同一個動機') && rules.includes('案發地點相鄰') && rules.includes('以及共犯是誰或沒有共犯'));
    assert.ok(!rules.includes('，沒有共犯。'));
    assert.equal(rules.includes('共犯說的也一定是假話'), talks(p));
    assert.ok(renderPublicRules(p, 'en').join('\n').includes('may or may not be one accomplice'));
  }
  assert.ok(renderPublicRules(MIST_HARBOR_2_0).join('\n').includes('兇手只有一人，沒有共犯。'));
});

const samples = new Map<WorldPack, PrivateCase[]>();
test('生成：四個有共犯的世界包、三種難度各 20 案，全部通過驗證；有共犯和沒有共犯都會出現', () => {
  for (const p of PACKS) {
    const list: PrivateCase[] = [];
    for (const d of DIFFICULTIES) for (let i = 0; i < 20; i++) {
      const c = make(p, d, `k-${i}`); list.push(c);
      assert.ok(validateCase(JSON.parse(JSON.stringify(c)), p).ok);
      assert.deepEqual(solveFromPack(p, c.deck).answerKeys, [truthKey(c.truth)]);
      assert.equal(c.deck.filter(isSaid).length, talks(p) ? 4 : 0);
      for (const s of c.deck.filter(isSaid)) assert.equal(evaluate((s.predicate as { claim: Predicate }).claim, c.world, buildUniverse(p)), ![c.truth.culpritId, c.truth.accompliceId].includes(s.params['person'] as string));
      const pub = JSON.stringify(toPublicCase(c, p));
      assert.ok(!pub.includes('accompliceId') && !pub.includes('"none"'));
      // 從卡背（種類、費用、張數）看不出有沒有共犯：兩種案件的結構固定相同
      const n = (ids: string[]): number => c.deck.filter((x) => ids.includes(x.templateId)).length;
      assert.deepEqual([n(['accomplice_exists', 'accomplice_none', 'accomplice_either', 'acted_alone']), n(['not_involved']), n(['pair_either'])], [1, talks(p) ? 0 : 1, 1]);
      assert.equal(c.targetCost, d === 'easy' ? 12 : d === 'normal' ? 14 : talks(p) ? 16 : 15);
      assert.equal(n(['crime_room_is']), d === 'easy' && !talks(p) ? 1 : 0);
      if (d === 'hard') assert.equal(c.deck.length, 12);
    }
    const yes = list.filter((c) => c.truth.accompliceId !== NO_ACCOMPLICE).length;
    assert.ok(yes > 15 && yes < 45, `${p.id} ${yes}`);
    samples.set(p, list);
  }
});

const clue = (p: WorldPack, id: string, t: string, params: Record<string, string>): Clue => makeClue(p, id, t, params);
const reason = (p: WorldPack, clues: Clue[]): { rules: Set<RuleId>; h: ReturnType<typeof solveLikeHuman> } => { const h = solveLikeHuman(p, clues); return { rules: new Set(h.steps.flatMap((s) => s.reasons.map((r) => r.ruleId))), h }; };
test('共犯推理：動機、隔壁、不是同一人，各有一個手工例子', () => {
  // 兇手是銀行家、動機是債務；另一個有債務動機的只有醫生 → 有共犯就是醫生
  const only = [clue(M, 'a', 'pair_either', { person1: 'A', motive1: 'debt', person2: 'B', motive2: 'debt' }), clue(M, 'b', 'culprit_not', { person: 'B' })];
  const motive = reason(M, [...only, clue(M, 'c', 'accomplice_exists', {})]);
  assert.equal(motive.h.answers.accomplice, 'B'); assert.ok(motive.rules.has('ACCOMPLICE_MOTIVE'));
  // 再知道醫生不是共犯 → 沒有共犯
  assert.equal(reason(M, [clue(M, 'a', 'pair_either', { person1: 'A', motive1: 'debt', person2: 'C', motive2: 'reputation' }), clue(M, 'b', 'culprit_not', { person: 'C' }), clue(M, 'c', 'not_involved', { person: 'B' })]).h.answers.accomplice, NO_ACCOMPLICE);
  // 兩人不相鄰 → 也沒有共犯
  const apart = reason(M, [...only, clue(M, 'c', 'nonadjacent', { a: 'A', b: 'B' })]);
  assert.equal(apart.h.answers.accomplice, NO_ACCOMPLICE); assert.ok(apart.rules.has('ACCOMPLICE_ADJACENT'));
  // 共犯是醫生、醫生在圖書室 → 案發地點只能是隔壁的大廳
  const isB = [clue(M, 'x', 'accomplice_either', { person1: 'A', person2: 'B' }), clue(M, 'y', 'not_involved', { person: 'A' })];
  const next = reason(M, [...isB, clue(M, 'b', 'position_is', { person: 'B', room: 'L' })]);
  assert.equal(next.h.answers.crimeRoom, 'H'); assert.ok(next.rules.has('ACCOMPLICE_ADJACENT'));
  // 共犯是醫生，所以兇手不是醫生，而且動機和醫生相同
  const link = reason(M, [...isB, clue(M, 'b', 'pair_not', { person: 'A', motive: 'debt' })]);
  assert.notEqual(link.h.answers.culprit, 'B'); assert.ok(link.rules.has('ACCOMPLICE_LINK') || link.rules.has('ACCOMPLICE_MOTIVE'));
});

test('證詞加共犯：說謊不代表是兇手；排除共犯之後才可以這樣推', () => {
  // 作家說醫生在書房，其實在大廳 → 作家說謊，但可能是兇手，也可能是共犯；知道沒有共犯，就一定是兇手
  const lie = [clue(MT, 'a', 'say_at', { person: 'C', who: 'B', room: 'S' }), clue(MT, 'b', 'position_is', { person: 'B', room: 'H' })];
  assert.equal(reason(MT, lie).h.answers.culprit, null);
  assert.ok(solve(buildUniverse(MT), lie).answers.some((a) => a.accompliceId === 'C') && solve(buildUniverse(MT), lie).answers.some((a) => a.culpritId === 'C'));
  const alone = clue(MT, 'c', 'accomplice_none', {});
  const sure = reason(MT, [...lie, alone]);
  assert.equal(sure.h.answers.culprit, 'C'); assert.ok(sure.rules.has('TESTIMONY_FALSE'));
  const text = JSON.stringify(explainProof(sure.h.steps, [...lie, alone], MT));
  assert.ok(text.includes('說的是假話，所以是兇手或共犯'));
});

test('共犯案件的推理證明全部正確；共犯的三條規則都實際用到；說明文字沒有缺漏', () => {
  const seen = new Set<RuleId>();
  for (const [p, list] of samples) for (const c of list) {
    const checked = checkProof(buildUniverse(p), c.deck, c.report.proof);
    assert.ok(checked.ok, checked.ok ? '' : checked.error.message);
    c.report.proof.forEach((s) => s.reasons.forEach((r) => seen.add(r.ruleId)));
    for (const locale of LOCALES) { const t = JSON.stringify(explainProof(c.report.proof, c.deck, p, locale)); assert.ok(!/undefined|null|"conclusion":""|「[^」]*「/.test(t), t); }
  }
  for (const r of ['ACCOMPLICE_LINK', 'ACCOMPLICE_MOTIVE', 'ACCOMPLICE_ADJACENT'] as RuleId[]) assert.ok(seen.has(r), r);
});

/** 多跑幾組：PME_FUZZ=5000 node --test engine/tests/k-options.test.ts */
const FUZZ = Number(process.env['PME_FUZZ'] ?? 300);
test('隨機線索組合（含共犯）：人類規則推出的每個答案、每個中間排除，都和精確求解器一致', () => {
  let some = 0; let full = 0; let exclusions = 0;
  const key = { culprit: 'culpritId', motive: 'motiveId', weapon: 'weaponId', crimeRoom: 'crimeRoomId', accomplice: 'accompliceId' } as const;
  for (const p of PACKS) {
    const u = buildUniverse(p); const masks = new Map<string, Bitset>();
    for (let i = 0; i < FUZZ; i++) {
      const rng = createRng('fuzz-k', p.id, i);
      const pool = rng.shuffle(trueClues(u, u.worlds[rng.int(u.worlds.length)] as (typeof u.worlds)[number]));
      const of = (f: (x: string) => boolean): typeof pool => pool.filter((e) => f(e.template.family));
      const clues = [...of((x) => x === 'testimony').slice(0, talks(p) ? 2 + rng.int(7) : 0), ...of((x) => x === 'accomplice').slice(0, rng.int(5)), ...of((x) => x !== 'testimony' && x !== 'accomplice').slice(0, 1 + rng.int(16))].map((e, k) => toClue(e, `f${k}`));
      const left = universeMask(u);
      for (const c of clues) andInto(left, predicateMask(c.predicate, u));
      for (const f of derivedExclusions(p, clues)) {
        const k = JSON.stringify(f); let m = masks.get(k); if (!m) masks.set(k, (m = factMask(f, u)));
        exclusions++; assert.ok(isSubset(left, m), `${p.id} ${i} ${k}`);
      }
      const h = solveLikeHuman(p, clues); const exact = solve(u, clues).answers;
      for (const f of answerFieldsOf(p.rulesetVersion)) if (h.answers[f] != null) { some++; assert.ok(exact.every((a) => a[key[f]] === h.answers[f]), `${p.id} ${i} ${f}`); }
      if (h.solved) { full++; assert.ok(checkProof(u, clues, h.steps).ok); }
    }
  }
  assert.ok(some > FUZZ && full > FUZZ / 10 && exclusions > FUZZ * 60, `${some} ${full} ${exclusions}`);
});

test('單人：指控必須填共犯；只有共犯錯也算錯，而且不說哪一項錯', () => {
  const c = (samples.get(M) as PrivateCase[]).find((x) => x.truth.accompliceId !== NO_ACCOMPLICE) as PrivateCase;
  const opened = startSolo(c, M); assert.ok(opened.ok); const s = opened.value.session;
  const { accompliceId: _, ...four } = c.truth;
  assert.equal(code(submitAccusation(s, four as Truth)), 'INVALID_ACCUSATION');
  assert.ok(!JSON.stringify(viewOf(s)).includes('accompliceId'));
  const near = submitAccusation(s, { ...c.truth, accompliceId: NO_ACCOMPLICE });
  const far = submitAccusation(s, solve(buildUniverse(M), []).answers.find((a) => a.culpritId !== c.truth.culpritId && a.weaponId !== c.truth.weaponId) as Truth);
  assert.ok(near.ok && far.ok);
  assert.deepEqual(near.value.event, far.value.event);
  assert.equal(JSON.stringify(near.value.view), JSON.stringify(far.value.view));
});

test('多人：可以詢問「共犯」，至少兩張線索提到；問共犯只能回共犯線索', () => {
  for (const p of PACKS) for (const n of [2, 4, 6]) {
    const made = generateTable({ packId: p.id, packVersion: p.version, seed: `kt-${n}`, difficulty: 'normal', maxAttempts: 500 }, n);
    assert.ok(made.ok); const { case: c, deal } = made.value;
    assert.deepEqual(solveFromPack(p, deal.clues).answerKeys, [truthKey(c.truth)]);
    for (const s of allSubjects(p)) assert.ok(deal.clues.filter((x) => subjectsOf(x, p).some((y) => subjectKey(y) === subjectKey(s))).length >= 2, subjectKey(s));
    for (const x of deal.clues) assert.equal(subjectsOf(x, p).some((y) => y.kind === 'accomplice'), renderClue(x, p).includes('共犯'));
    const g = take(startExchange(c, deal, Array.from({ length: n }, (_, k) => `p${k}`)));
    const asked = take(askAbout(g, p, 'p0', [{ kind: 'accomplice', id: 'any' }]));
    if (asked.state.step === 'offer') for (const q of g.state.order.slice(1)) for (const id of eligibleOffers(asked, q, p)) assert.ok(renderClue(g.clues.find((x) => x.id === id) as Clue, p).includes('共犯'));
  }
  const old = generateTable({ packId: MIST_HARBOR_2_0.id, packVersion: MIST_HARBOR_2_0.version, seed: 'old', difficulty: 'easy', maxAttempts: 500 }, 2);
  assert.ok(old.ok);
  assert.equal(code(askAbout(take(startExchange(old.value.case, old.value.deal, ['p0', 'p1'])), MIST_HARBOR_2_0, 'p0', [{ kind: 'accomplice', id: 'any' }])), 'BAD_SUBJECT');
});

// ───── 進階交換 ─────
const begin = (p: WorldPack, n: number, seed: string, mode: ExchangeMode = 'advanced', d: (typeof DIFFICULTIES)[number] = 'normal'): ExchangeGame => {
  const made = generateTable({ packId: p.id, packVersion: p.version, seed, difficulty: d, maxAttempts: 500 }, n);
  assert.ok(made.ok);
  return take(startExchange(made.value.case, made.value.deal, Array.from({ length: n }, (_, k) => `p${k}`), mode));
};
const B = MIST_HARBOR_2_0;
/** 找一局：兩個人都有提供，而且都付得起 */
function twoDeals(): { g: ExchangeGame; deals: { from: Id; pay: Id[] }[] } {
  for (let i = 0; i < 80; i++) {
    const g0 = begin(B, 4, `adv-${i}`);
    const all = allSubjects(B);
    for (let a = 0; a < all.length; a += 3) {
      let g = take(askAbout(g0, B, 'p0', [all[a] as never, all[(a + 4) % all.length] as never]));
      for (const p of ['p1', 'p2', 'p3']) g = take(answerAsk(g, B, p, eligibleOffers(g, p, B).slice(0, 2)));
      if (g.state.step !== 'choose') continue;
      const deals = botChoose(g, createRng('two', i));
      if (deals.length >= 2 && deals.some((d) => (g.state.offers[d.from] as Id[]).length === 2)) return { g, deals };
    }
  }
  throw new Error('找不到');
}

test('進階交換：一次問兩個、每人可以拿出多張、同時和兩個人以上交換；線索全部正確換手', () => {
  const { g, deals } = twoDeals();
  const r = chooseOffer(g, 'p0', deals);
  assert.ok(r.ok);
  const s = r.value.game.state;
  for (const d of deals) {
    const got = g.state.offers[d.from] as Id[];
    for (const id of got) assert.ok(s.hands['p0']?.includes(id) && s.known['p0']?.includes(id) && !s.hands[d.from]?.includes(id));
    for (const id of d.pay) assert.ok(s.hands[d.from]?.includes(id) && s.known[d.from]?.includes(id) && !s.hands['p0']?.includes(id));
    assert.ok(pointsOf(g, d.pay) >= pointsOf(g, got));
  }
  // 沒有參加的人，看不到任何一張的內容
  const other = ['p1', 'p2', 'p3'].find((p) => !deals.some((d) => d.from === p));
  if (other) assert.deepEqual(s.known[other], g.state.known[other]);
  assert.deepEqual(r.value.events.map((e) => e.type), deals.map(() => 'traded'));
  assert.equal(s.turn, 'p1');
});

test('進階交換：不合規的組合全部擋下，而且不會只成交一半', () => {
  const { g, deals } = twoDeals();
  const [x, y] = deals as [{ from: Id; pay: Id[] }, { from: Id; pay: Id[] }];
  const before = JSON.stringify(g.state);
  assert.equal(code(chooseOffer(g, 'p0', [x, { from: y.from, pay: x.pay }])), 'NOT_YOUR_CLUE', '同一張不能付給兩個人');
  assert.equal(code(chooseOffer(g, 'p0', [x, x])), 'NO_SUCH_OFFER', '同一個人不能選兩次');
  assert.equal(code(chooseOffer(g, 'p0', [x, { from: y.from, pay: [] }])), 'NOT_ENOUGH', '第二筆付不起，第一筆也不成交');
  assert.equal(JSON.stringify(g.state), before);
  const ask = begin(B, 3, 'bad-adv');
  for (const bad of [[], [{ kind: 'person', id: 'A' }], [{ kind: 'person', id: 'A' }, { kind: 'person', id: 'A' }], [{ kind: 'person', id: 'A' }, { kind: 'person', id: 'B' }, { kind: 'person', id: 'C' }], [{ kind: 'person', id: 'A' }, { kind: 'room', id: 'Z' }]]) assert.equal(code(askAbout(ask, B, 'p0', bad as never)), 'BAD_SUBJECT');
  const asked = take(askAbout(ask, B, 'p0', [{ kind: 'person', id: 'A' }, { kind: 'room', id: 'L' }]));
  for (const p of ['p1', 'p2']) {
    const ok = eligibleOffers(asked, p, B);
    for (const id of asked.state.hands[p] as Id[]) { const t = renderClue(asked.clues.find((c) => c.id === id) as Clue, B); assert.equal(ok.includes(id), t.includes('銀行家') || t.includes('圖書室')); }
    if (ok[0]) assert.equal(code(answerAsk(asked, B, p, [ok[0], ok[0]])), 'NOT_YOUR_CLUE');
    const no = (asked.state.hands[p] as Id[]).find((id) => !ok.includes(id));
    if (ok[0] && no) assert.equal(code(answerAsk(asked, B, p, [ok[0], no])), 'NOT_RELATED', '混進一張無關的，整份退回');
  }
});

test('進階交換：畫面只顯示總點數，不透露張數；沒有人提供抽三張，全部不換抽一張', () => {
  const { g } = twoDeals();
  const v = exchangeView(g, B, 'p0');
  for (const o of v.offers) { assert.equal(o.cost, pointsOf(g, g.state.offers[o.from] as Id[])); assert.deepEqual(Object.keys(o).sort(), ['cost', 'from', 'payable']); }
  for (const p of ['p1', 'p2', 'p3']) assert.deepEqual(exchangeView(g, B, p).offers, []);
  const n = g.state.archive.length;
  assert.equal(take(chooseOffer(g, 'p0', [])).state.archive.length, n - 1);
  const start = begin(B, 3, 'none');
  let quiet = take(askAbout(start, B, 'p0', [{ kind: 'person', id: 'A' }, { kind: 'person', id: 'B' }]));
  for (const p of ['p1', 'p2']) quiet = take(answerAsk(quiet, B, p, []));
  assert.equal(quiet.state.archive.length, start.state.archive.length - EXCHANGE_RULES.advanced.drawWhenNone);
  assert.equal(quiet.state.hands['p0']?.length, (start.state.hands['p0'] as Id[]).length + EXCHANGE_RULES.advanced.drawWhenNone);
  assert.equal(take(drawInstead(start, 'p0')).state.archive.length, start.state.archive.length - 1);
});

test('進階交換隨機亂按 120 局：線索不會增減，畫面只含自己看過的內容', () => {
  let trades = 0; let multi = 0;
  for (let i = 0; i < 120; i++) {
    const p = [B, M, MT, TT][i % 4] as WorldPack; const n = 2 + (i % 5);
    let g = begin(p, n, `af-${i}`, 'advanced', DIFFICULTIES[i % 3] as never);
    const rng = createRng('af', i); const all = g.clues.map((c) => c.id).sort(); const answers = buildUniverse(p).answers;
    for (let k = 0; k < 100 && g.state.step !== 'over'; k++) {
      const s = g.state; const dice = rng.int(100);
      if (dice < 3) g = take(accuse(g, p, rng.pick(s.order.filter((q) => !s.gone.includes(q))), rng.pick(answers), (m) => rng.int(m)));
      else if (dice < 4 && s.gone.length < n - 1) g = take(leaveExchange(g, rng.pick(s.order)));
      else if (s.step === 'ask') g = take(dice < 15 ? drawInstead(g, s.turn) : askAbout(g, p, s.turn, rng.shuffle(allSubjects(p)).slice(0, 2)));
      else if (s.step === 'offer') { const q = rng.pick(s.order.filter((x) => x !== s.turn && !s.gone.includes(x) && !(x in s.offers))); const o = rng.shuffle(eligibleOffers(g, q, p)); g = take(answerAsk(g, p, q, o.slice(0, rng.int(4)))); }
      else { const d = botChoose(g, rng); trades += d.length; if (d.length > 1) multi++; for (const x of d) for (const id of x.pay) assert.ok(eligiblePayment(g, x.from).includes(id)); g = take(chooseOffer(g, s.turn, d)); }
      assert.deepEqual([...new Set([...Object.values(g.state.hands).flat(), ...g.state.archive, ...g.state.open])].sort(), all);
      assert.equal(new Set(Object.values(g.state.hands).flat()).size, Object.values(g.state.hands).flat().length, '一張線索只有一個主人');
      for (const q of g.state.order) {
        const text = JSON.stringify(exchangeView(g, p, q)); const allowed = new Set([...(g.state.known[q] as Id[]), ...g.state.open]);
        for (const c of g.clues) assert.equal(text.includes(JSON.stringify(renderClue(c, p))), allowed.has(c.id));
        for (const x of ['"truth"', 'accompliceId', '"predicate"', '"hands"', '"known"', g.case.seed]) assert.ok(!text.includes(x), x);
      }
    }
  }
  assert.ok(trades > 300 && multi > 40, `${trades} ${multi}`);
});

test('電腦對打：共犯與進階交換的各種組合都會分出勝負，指控全部正確', () => {
  for (const p of PACKS) for (const mode of ['simple', 'advanced'] as const) for (const n of [2, 3, 5]) {
    let g = begin(p, n, `kb-${n}`, mode); const rng = createRng('kb', p.id, n, mode);
    for (let k = 0; k < 3000 && g.state.step !== 'over'; k++) {
      const s = g.state;
      const who = s.order.map((q) => ({ q, a: botAccuse(g, p, q, 'hard') })).find((x) => x.a);
      if (who) { g = take(accuse(g, p, who.q, who.a as never, () => 0)); assert.equal(g.state.winner, who.q); break; }
      if (s.step === 'ask') g = take(askAbout(g, p, s.turn, botAsk(g, p, s.turn, 'hard', rng)));
      else if (s.step === 'offer') { const q = s.order.find((x) => x !== s.turn && !(x in s.offers)) as Id; g = take(answerAsk(g, p, q, botAnswer(g, p, q, rng))); }
      else g = take(chooseOffer(g, s.turn, botChoose(g, rng)));
    }
    assert.equal(g.state.step, 'over', `${p.id} ${mode} ${n}`);
  }
});

const GOLDEN: Record<string, string> = {
  'mist-harbor-accomplice@1.0.0 easy': '97bc9793d4a15777', 'mist-harbor-accomplice@1.0.0 normal': '8c70febfe29597e0', 'mist-harbor-accomplice@1.0.0 hard': '68bdb725354ace05',
  'mist-harbor-testimony-accomplice@1.0.0 easy': 'a21faf5ba19dbde8', 'mist-harbor-testimony-accomplice@1.0.0 normal': '48117bde89de15ff', 'mist-harbor-testimony-accomplice@1.0.0 hard': '60c416fb42d1c7f1',
  'night-train-accomplice@1.0.0 easy': '9b6e21f22cbee4be', 'night-train-accomplice@1.0.0 normal': '4f159d5f6b466124', 'night-train-accomplice@1.0.0 hard': 'e5b2e983f776ce5a',
  'night-train-testimony-accomplice@1.0.0 easy': '2c59c5441b9709d0', 'night-train-testimony-accomplice@1.0.0 normal': 'fe3c0c19dc8933d4', 'night-train-testimony-accomplice@1.0.0 hard': 'e60e85329267f3d5',
};
test('同一個種子永遠得到同一個案件（固定雜湊，共犯規則）', () => {
  const got: Record<string, string> = {};
  for (const p of PACKS) for (const d of DIFFICULTIES) got[`${p.id}@${p.version} ${d}`] = canonicalHash(make(p, d, 'golden')).slice(0, 16);
  assert.deepEqual(got, GOLDEN);
});
