// 多人交換線索：發牌、規則、資料隔離、電腦玩家
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Id, PrivateCase } from '../types.ts';
import { DIFFICULTIES } from '../types.ts';
import { DEFAULT_PACK as P } from '../world/packs/index.ts';
import { buildUniverse, truthKey } from '../world/enumerate.ts';
import { evaluate } from '../constraints/evaluate.ts';
import { solve, solveFromPack } from '../solver/exact.ts';
import { minimumClueCount } from '../solver/minimum.ts';
import { clueMask } from '../solver/exact.ts';
import { generateCase } from '../generator/case.ts';
import { allSubjects, dealTable, generateTable, subjectKey, subjectsOf, tableMaskKeys, TABLE_SIZES } from '../generator/table.ts';
import { accuse, answerAsk, askAbout, chooseOffer, drawInstead, eligibleOffers, eligiblePayment, exchangeView, leaveExchange, pointsOf, startExchange } from '../session/exchange.ts';
import type { ExchangeGame, ExchangeResult } from '../session/exchange.ts';
import { botAccuse, botAnswer, botAsk, botChoose } from '../session/bot.ts';
import { renderClue } from '../clues/render.ts';
import { DIFFICULTY_THRESHOLDS } from '../difficulty/rate.ts';
import { createRng } from '../random/seeded-rng.ts';

const u = buildUniverse(P);
const make = (d: (typeof DIFFICULTIES)[number], seed: string): PrivateCase => { const r = generateCase({ packId: P.id, packVersion: P.version, seed, difficulty: d, maxAttempts: 500 }); assert.ok(r.ok); return r.value; };
const names = (n: number): Id[] => Array.from({ length: n }, (_, i) => `p${i}`);
const begin = (d: (typeof DIFFICULTIES)[number], n: number, seed: string): ExchangeGame => {
  const c = make(d, seed); const deal = dealTable(c, P, n); assert.ok(deal.ok);
  const r = startExchange(c, deal.value, names(n)); assert.ok(r.ok); return r.value.game;
};
const take = (r: ExchangeResult): ExchangeGame => { assert.ok(r.ok, r.ok ? '' : r.error.message); return r.value.game; };
const code = (r: ExchangeResult): string => (r.ok ? 'OK' : r.error.code);

test('發牌：所有線索為真、唯一解不變、不低於原難度、張數正確、起手接近、沒有人一拿到就破案', () => {
  for (const d of DIFFICULTIES) for (const n of [2, 3, 4, 5, 6]) for (let i = 0; i < 4; i++) {
    const c = make(d, `deal-${i}`);
    const r = dealTable(c, P, n);
    assert.ok(r.ok);
    const t = r.value;
    const size = TABLE_SIZES[n] as { hand: number; archive: number };
    assert.equal(t.clues.length, n * size.hand + size.archive);
    assert.ok(t.hands.every((h) => h.length === size.hand) && t.archive.length === size.archive);
    assert.deepEqual([...t.hands.flat(), ...t.archive].sort(), t.clues.map((x) => x.id).sort());
    assert.ok(t.clues.every((x) => evaluate(x.predicate, c.world, u)));
    assert.deepEqual(solveFromPack(P, t.clues).answerKeys, [truthKey(c.truth)]);
    assert.equal(new Set(tableMaskKeys(u, t.clues)).size, t.clues.length);
    assert.ok((minimumClueCount(u, t.clues.map((x) => clueMask(u, x))) as number) >= DIFFICULTY_THRESHOLDS.levels[d].minClues);
    assert.ok(t.handAnswers.every((x) => x >= 2));
    assert.deepEqual([...t.handAnswers].sort((a, b) => b - a), t.handAnswers, '先行動的人起手資訊較少');
    assert.deepEqual(dealTable(c, P, n), r, '同一個案件發牌結果固定');
  }
  const c = make('easy', 'x');
  for (const n of [0, 1, 7, 2.5]) assert.ok(!dealTable(c, P, n).ok);
});

test('成局：每種難度、每種人數各 25 局都成功；同一個種子結果相同', () => {
  let retried = 0;
  for (const d of DIFFICULTIES) for (const n of [2, 3, 4, 5, 6]) for (let i = 0; i < 25; i++) {
    const r = generateTable({ packId: P.id, packVersion: P.version, seed: `table-${i}`, difficulty: d, maxAttempts: 500 }, n);
    assert.ok(r.ok, `${d} ${n} ${i}`);
    if (r.value.casesTried > 1) retried++;
    if (i < 2) assert.deepEqual(generateTable({ packId: P.id, packVersion: P.version, seed: `table-${i}`, difficulty: d, maxAttempts: 500 }, n), r);
  }
  assert.ok(retried < 10);
  assert.ok(!generateTable({ packId: P.id, packVersion: '1.0.0', seed: 'x', difficulty: 'easy', maxAttempts: 3 }, 2).ok);
});

test('每個人物、房間、物件都至少有兩張線索提到，問了不會永遠落空', () => {
  for (const d of DIFFICULTIES) for (const n of [2, 4, 6]) for (let i = 0; i < 5; i++) {
    const g = begin(d, n, `subject-${i}`);
    for (const s of allSubjects(P)) assert.ok(g.clues.filter((x) => subjectsOf(x, P).some((y) => subjectKey(y) === subjectKey(s))).length >= 2, `${d} ${n} ${subjectKey(s)}`);
  }
});

test('線索標示的對象，和文字裡提到的名稱完全一致', () => {
  const g = begin('normal', 6, 'subjects');
  for (const c of g.clues) {
    const text = renderClue(c, P);
    const keys = new Set(subjectsOf(c, P).map(subjectKey));
    for (const [kind, rows] of [['person', P.people], ['room', P.rooms], ['object', P.weapons]] as const) for (const r of rows) assert.equal(text.includes(r.name['zh-Hant']), keys.has(`${kind}:${r.id}`), text);
  }
});

/** 找一局可以成交的情形 */
function untilTrade(n = 3): { g: ExchangeGame; from: Id; pay: Id[] } {
  for (let i = 0; i < 50; i++) {
    const g0 = begin('normal', n, `trade-${i}`);
    for (const s of allSubjects(P)) {
      let g = take(askAbout(g0, P, g0.state.turn, [s]));
      for (const p of g0.state.order.slice(1)) g = take(answerAsk(g, P, p, eligibleOffers(g, p, P).slice(0, 1)));
      if (g.state.step !== 'choose') continue;
      const from = g.state.order.find((p) => g.state.offers[p]?.length) as Id;
      const cost = pointsOf(g, g.state.offers[from] as Id[]);
      const pay = eligiblePayment(g, from).find((id) => pointsOf(g, [id]) >= cost);
      if (pay) return { g, from, pay: [pay] };
    }
  }
  throw new Error('找不到可以成交的局');
}

test('一次完整交換：雙方都看到內容、線索換手、輪到下一位', () => {
  const { g, from, pay } = untilTrade();
  const me = g.state.turn;
  const got = g.state.offers[from]?.[0] as Id;
  const r = chooseOffer(g, me, [{ from, pay }]);
  assert.ok(r.ok);
  const s = r.value.game.state;
  assert.ok(s.hands[me]?.includes(got) && !s.hands[me]?.includes(pay[0] as Id));
  assert.ok(s.hands[from]?.includes(pay[0] as Id) && !s.hands[from]?.includes(got));
  assert.ok(s.known[me]?.includes(got) && s.known[me]?.includes(pay[0] as Id), '給出去的線索仍留在自己的筆記');
  assert.ok(s.known[from]?.includes(got) && s.known[from]?.includes(pay[0] as Id));
  assert.equal(s.turn, g.state.order[1]);
  assert.equal(s.step, 'ask');
  assert.deepEqual(r.value.events.map((e) => e.type), ['traded']);
});

test('不合規的動作全部擋下，而且不改變局面', () => {
  const g = begin('normal', 3, 'illegal');
  const [a, b, c] = g.state.order as [Id, Id, Id];
  const before = JSON.stringify(g.state);
  const about = { kind: 'person', id: 'A' } as const;
  assert.equal(code(askAbout(g, P, b, [about])), 'NOT_YOUR_TURN');
  assert.equal(code(askAbout(g, P, a, [{ kind: 'person', id: 'L' }])), 'BAD_SUBJECT');
  for (const bad of [null, {}, [], [null], [about, about], [about, { kind: 'room', id: 'L' }]]) assert.equal(code(askAbout(g, P, a, bad as never)), 'BAD_SUBJECT');
  assert.equal(code(answerAsk(g, P, b, [])), 'WRONG_STEP');
  assert.equal(code(chooseOffer(g, a, [])), 'WRONG_STEP');
  const asked = take(askAbout(g, P, a, [about]));
  assert.equal(code(askAbout(asked, P, a, [about])), 'WRONG_STEP');
  assert.equal(code(drawInstead(asked, a)), 'WRONG_STEP');
  assert.equal(code(answerAsk(asked, P, a, [])), 'WRONG_STEP', '詢問的人不能回應自己');
  assert.equal(code(answerAsk(asked, P, 'nobody', [])), 'NOT_PLAYING');
  assert.equal(code(answerAsk(asked, P, b, [g.state.hands[c]?.[0] as Id])), 'NOT_YOUR_CLUE');
  const unrelated = (asked.state.hands[b] as Id[]).find((id) => !eligibleOffers(asked, b, P).includes(id));
  if (unrelated) assert.equal(code(answerAsk(asked, P, b, [unrelated])), 'NOT_RELATED');
  assert.equal(code(answerAsk(take(answerAsk(asked, P, b, [])), P, b, [])), 'ALREADY_ANSWERED');
  assert.equal(code(answerAsk(asked, P, b, asked.state.hands[b]?.slice(0, 2) as Id[])), 'TOO_MANY', '簡單規則一次只能提供一張');
  assert.equal(JSON.stringify(g.state), before);

  const t = untilTrade();
  const me = t.g.state.turn;
  const other = t.g.state.order.find((p) => p !== me && p !== t.from) as Id;
  assert.equal(code(chooseOffer(t.g, t.from, [{ from: me, pay: t.pay }])), 'NOT_YOUR_TURN');
  assert.equal(code(chooseOffer(t.g, me, [{ from: t.from, pay: [] }])), 'NOT_ENOUGH');
  assert.equal(code(chooseOffer(t.g, me, [{ from: t.from, pay: [t.pay[0] as Id, t.pay[0] as Id] }])), 'NOT_YOUR_CLUE', '同一張不能算兩次');
  assert.equal(code(chooseOffer(t.g, me, [{ from: t.from, pay: [t.g.state.hands[t.from]?.[0] as Id] }])), 'NOT_YOUR_CLUE');
  if (!t.g.state.offers[other]?.length) assert.equal(code(chooseOffer(t.g, me, [{ from: other, pay: t.pay }])), 'NO_SUCH_OFFER');
  assert.equal(code(chooseOffer(t.g, me, [{ from: '__proto__', pay: t.pay }])), 'NO_SUCH_OFFER');
});

test('對方看過的線索，不能再拿來提供或交換', () => {
  const { g, from, pay } = untilTrade(2);
  const me = g.state.turn;
  const got = g.state.offers[from]?.[0] as Id;
  const next = take(chooseOffer(g, me, [{ from, pay }]));
  // 換成對方詢問：我剛拿到的那張他本來就看過
  for (const s of subjectsOf(next.clues.find((c) => c.id === got) as never, P)) {
    const asked = take(askAbout(next, P, next.state.turn, [s]));
    assert.ok(!eligibleOffers(asked, me, P).includes(got));
    assert.equal(code(answerAsk(asked, P, me, [got])), 'ALREADY_SEEN');
  }
});

test('沒有人提供、或不想換：從檔案櫃抽一張；檔案櫃空了就直接換人', () => {
  let g = begin('normal', 3, 'draw');
  const me = g.state.turn;
  const top = g.state.archive[0] as Id;
  let asked = take(askAbout(g, P, me, [{ kind: 'room', id: 'L' }]));
  for (const p of g.state.order.slice(1)) asked = take(answerAsk(asked, P, p, []));
  assert.ok(asked.state.hands[me]?.includes(top) && asked.state.known[me]?.includes(top));
  assert.equal(asked.state.turn, g.state.order[1]);
  const left = asked.state.archive.length;
  g = asked;
  for (let i = 0; i < left; i++) g = take(drawInstead(g, g.state.turn));
  assert.equal(g.state.archive.length, 0);
  const r = drawInstead(g, g.state.turn);
  assert.ok(r.ok && r.value.events[0]?.type === 'passed');
});

test('沒有人肯交換也不會卡住：檔案櫃空了之後，每一輪公開一張最少人看過的線索，最後一定推得出答案', () => {
  for (const n of [2, 4, 6]) {
    let g = begin('hard', n, `idle-${n}`);
    const size = g.clues.length;
    while (g.state.archive.length > 0) g = take(drawInstead(g, g.state.turn));
    assert.equal(g.state.open.length, 0);
    for (let k = 1; k <= size; k++) {
      const held = Object.values(g.state.hands).flat().filter((id) => !g.state.open.includes(id));
      const seen = (id: Id): number => g.state.order.filter((p) => (g.state.known[p] as Id[]).includes(id)).length;
      for (let i = 0; i < n; i++) { assert.equal(g.state.open.length, k - 1); g = take(drawInstead(g, g.state.turn)); }
      assert.equal(g.state.open.length, k);
      assert.equal(seen(g.state.open[k - 1] as Id), Math.min(...held.map(seen)));
    }
    for (let i = 0; i < n * 2; i++) g = take(drawInstead(g, g.state.turn));
    assert.equal(g.state.open.length, size, '全部公開後不再重複公開');
    for (const p of g.state.order) assert.equal(truthKey(botAccuse(g, P, p, 'hard') as never), truthKey(g.case.truth));
  }
});

test('指控錯誤：公開一張自己的線索、失去下一次詢問；不透露哪一項錯；答對就結束', () => {
  const g = begin('hard', 3, 'accuse');
  const [a, b] = g.state.order as [Id, Id];
  const wrongs = u.answers.filter((x) => truthKey(x) !== truthKey(g.case.truth));
  const replies = new Set(wrongs.map((w) => { const r = accuse(g, P, b, w, () => 0); assert.ok(r.ok); return JSON.stringify([r.value.events, r.value.game.state]); }));
  assert.equal(replies.size, 1, '錯一項和錯四項，結果完全相同');
  let x = take(accuse(g, P, b, wrongs[0] as never, () => 0));
  assert.deepEqual([x.state.wrong[b], x.state.skip[b], x.state.open.length], [1, 1, 1]);
  assert.ok(exchangeView(x, P, a).clues.some((c) => c.id === x.state.open[0] && c.open), '公開的線索大家都看得到');
  x = take(drawInstead(x, a));
  assert.equal(x.state.turn, g.state.order[2], '被罰停的人跳過一次');
  assert.equal(x.state.skip[b], 0);
  assert.equal(code(accuse(g, P, b, { culpritId: 'A', motiveId: 'rivalry', weaponId: 'O1', crimeRoomId: 'L' }, () => 0)), 'INVALID_ACCUSATION');
  assert.equal(code(accuse(g, P, 'x', g.case.truth, () => 0)), 'NOT_PLAYING');
  const won = take(accuse(x, P, b, x.case.truth, () => 0));
  assert.deepEqual([won.state.step, won.state.winner], ['over', b]);
  for (const r of [askAbout(won, P, a, [{ kind: 'person', id: 'A' }]), drawInstead(won, a), accuse(won, P, a, won.case.truth, () => 0)]) assert.equal(code(r), 'GAME_OVER');
});

test('離開的人：線索回到檔案櫃，不會缺關鍵線索，也不會卡住', () => {
  const g = begin('normal', 3, 'leave');
  const [a, b, c] = g.state.order as [Id, Id, Id];
  let x = take(askAbout(g, P, a, [{ kind: 'person', id: 'A' }]));
  x = take(answerAsk(x, P, b, []));
  x = take(leaveExchange(x, c));
  assert.notEqual(x.state.step, 'offer', '不再等離開的人回應');
  x = take(leaveExchange(x, x.state.turn));
  assert.ok(!x.state.gone.includes(x.state.turn));
  assert.deepEqual([...Object.values(x.state.hands).flat(), ...x.state.archive].sort(), g.clues.map((y) => y.id).sort());
  const end = take(leaveExchange(x, x.state.order.find((p) => !x.state.gone.includes(p)) as Id));
  assert.equal(end.state.step, 'over');
});

test('隨機亂按 150 局：線索不會增減、看過的不會忘記、每個人的畫面只含自己看過的內容，而且一定能玩完', () => {
  let trades = 0;
  for (let i = 0; i < 150; i++) {
    const n = 2 + (i % 5);
    let g = begin(DIFFICULTIES[i % 3] as never, n, `fuzz-${i}`);
    const rng = createRng('fuzz', i);
    const all = g.clues.map((c) => c.id).sort();
    const sensitive = [g.case.seed, '"truth"', '"culpritId"', '"predicate"', '"world"', '"hands"', '"known"', '"proof"', '"params"'];
    for (let step = 0; step < 120 && g.state.step !== 'over'; step++) {
      const s = g.state;
      const before = JSON.parse(JSON.stringify(s.known)) as Record<Id, Id[]>;
      const dice = rng.int(100);
      if (dice < 3) g = take(accuse(g, P, rng.pick(s.order.filter((p) => !s.gone.includes(p))), rng.pick(u.answers), (k) => rng.int(k)));
      else if (dice < 4 && s.gone.length < n - 1) g = take(leaveExchange(g, rng.pick(s.order)));
      else if (s.step === 'ask') g = take(dice < 20 ? drawInstead(g, s.turn) : askAbout(g, P, s.turn, [rng.pick(allSubjects(P))]));
      else if (s.step === 'offer') { const p = rng.pick(s.order.filter((q) => q !== s.turn && !s.gone.includes(q) && !(q in s.offers))); const o = eligibleOffers(g, p, P); g = take(answerAsk(g, P, p, o.length > 0 && dice < 85 ? [rng.pick(o)] : [])); }
      else { const c = botChoose(g, rng); trades += c.length; g = take(chooseOffer(g, s.turn, c)); }
      assert.deepEqual([...Object.values(g.state.hands).flat(), ...g.state.archive, ...g.state.open.filter((id) => !Object.values(g.state.hands).flat().includes(id) && !g.state.archive.includes(id))].sort(), all);
      for (const p of g.state.order) {
        assert.ok((before[p] as Id[]).every((id) => g.state.known[p]?.includes(id)));
        assert.ok((g.state.hands[p] as Id[]).every((id) => g.state.known[p]?.includes(id)));
        const text = JSON.stringify(exchangeView(g, P, p));
        for (const x of sensitive) assert.ok(!text.includes(x), x);
        const allowed = new Set([...(g.state.known[p] as Id[]), ...g.state.open]);
        for (const c of g.clues) assert.equal(text.includes(`"${renderClue(c, P)}"`), allowed.has(c.id));
        if (g.state.step === 'offer') assert.ok(!text.includes('"payable"'), '還沒選之前，不透露誰有提供');
      }
    }
    // 全部線索合起來一定解得開
    if (g.state.step !== 'over') assert.equal(solve(u, g.clues).answers.length, 1);
  }
  assert.ok(trades > 200, String(trades));
});

test('電腦玩家不偷看：換掉別人的手牌、檔案櫃與真相，電腦的決定完全不變', () => {
  for (let i = 0; i < 30; i++) {
    const g = begin('normal', 4, `bot-${i}`);
    const other = begin('normal', 4, `bot-other-${i}`);
    const me = g.state.turn;
    const fake = { ...g, case: { ...g.case, truth: other.case.truth, world: other.case.world }, state: { ...g.state, archive: [...g.state.archive].reverse(), hands: { ...g.state.hands, [g.state.order[1] as Id]: g.state.hands[g.state.order[2] as Id] as Id[], [g.state.order[2] as Id]: g.state.hands[g.state.order[1] as Id] as Id[] } } } as ExchangeGame;
    for (const level of ['easy', 'hard'] as const) {
      assert.deepEqual(botAsk(fake, P, me, level, createRng('b', i)), botAsk(g, P, me, level, createRng('b', i)));
      assert.deepEqual(botAccuse(fake, P, me, level), botAccuse(g, P, me, level));
    }
  }
});

test('電腦對打 40 局都會分出勝負，指控全部正確，選牌全部合規', () => {
  for (let i = 0; i < 40; i++) {
    const n = 2 + (i % 5);
    let g = begin(DIFFICULTIES[i % 3] as never, n, `play-${i}`);
    const rng = createRng('play', i);
    for (let k = 0; k < 2000 && g.state.step !== 'over'; k++) {
      const s = g.state;
      const who = s.order.map((p) => ({ p, a: botAccuse(g, P, p, k % 2 === 0 ? 'hard' : 'easy') })).find((x) => x.a);
      if (who) { g = take(accuse(g, P, who.p, who.a as never, () => 0)); assert.equal(g.state.winner, who.p); break; }
      if (s.step === 'ask') g = take(askAbout(g, P, s.turn, botAsk(g, P, s.turn, 'hard', rng)));
      else if (s.step === 'offer') { const p = s.order.find((q) => q !== s.turn && !(q in s.offers)) as Id; g = take(answerAsk(g, P, p, botAnswer(g, P, p, rng))); }
      else { const c = botChoose(g, rng); g = take(chooseOffer(g, s.turn, c)); }
    }
    assert.equal(g.state.step, 'over', String(i));
  }
});
