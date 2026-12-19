// W01、W02：世界枚舉與壞世界包
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { WorldPack } from '../types.ts';
import { MIST_HARBOR_1_0, MIST_HARBOR_1_1, MIST_HARBOR_2_0 } from '../world/packs/mist-harbor.ts';
import { NIGHT_TRAIN } from '../world/packs/night-train.ts';
import { buildUniverse, truthKey } from '../world/enumerate.ts';
import { validatePack } from '../world/validate-pack.ts';

const variant = (edit: (p: any) => void): unknown => { const p = structuredClone(MIST_HARBOR_1_0) as any; edit(p); return p; };
const code = (p: unknown): string => { const r = validatePack(p); return r.ok ? 'OK' : r.error.code; };

test('W01 測試世界剛好 576 個世界、96 個答案，且每個答案六個背景', () => {
  for (const pack of [MIST_HARBOR_1_0, MIST_HARBOR_1_1]) {
    const u = buildUniverse(pack);
    assert.equal(u.worlds.length, 576);
    assert.equal(u.answers.length, 96);
    assert.ok(u.worldsOfAnswer.every((w) => w.length === 6));
  }
});

test('W01 沒有非法動機、重複世界，位置規則全部成立', () => {
  const u = buildUniverse(MIST_HARBOR_1_0);
  const seen = new Set<string>();
  for (const w of u.worlds) {
    const person = MIST_HARBOR_1_0.people.find((p) => p.id === w.truth.culpritId);
    assert.ok(person?.motives.includes(w.truth.motiveId));
    assert.equal(new Set(Object.values(w.positions)).size, 4);
    assert.deepEqual(Object.keys(w.positions).sort(), ['A', 'B', 'C', 'D']);
    assert.equal(w.positions[w.truth.culpritId], w.truth.crimeRoomId);
    seen.add(`${truthKey(w.truth)}|${JSON.stringify(w.positions)}`);
  }
  assert.equal(seen.size, 576);
});

test('W01 枚舉順序固定，不受世界包內的列出順序影響；發布後不可變', () => {
  const shuffled = variant((p) => { p.people.reverse(); p.rooms.reverse(); p.weapons.reverse(); p.edges.reverse(); p.people.forEach((x: any) => x.motives.reverse()); }) as WorldPack;
  assert.deepEqual(buildUniverse(shuffled).worlds, buildUniverse(MIST_HARBOR_1_0).worlds);
  assert.deepEqual(buildUniverse(shuffled).answers, buildUniverse(MIST_HARBOR_1_0).answers);
  assert.throws(() => { (buildUniverse(MIST_HARBOR_1_0).worlds[0] as any).truth.culpritId = 'Z'; }, TypeError);
});

test('W01 規則 v2：4,608 個世界、128 個答案；每間房一件物件，使用的就是案發房間那一件', () => {
  const u = buildUniverse(MIST_HARBOR_2_0);
  assert.equal(u.worlds.length, 4 * 2 * 24 * 24);
  assert.equal(u.answers.length, 4 * 2 * 4 * 4);
  assert.ok(u.worldsOfAnswer.every((w) => w.length === 36));
  const seen = new Set<string>();
  for (const w of u.worlds) {
    assert.equal(new Set(Object.values(w.positions)).size, 4);
    assert.equal(new Set(Object.values(w.objects ?? {})).size, 4);
    assert.equal(w.positions[w.truth.culpritId], w.truth.crimeRoomId);
    assert.equal(w.objects?.[w.truth.weaponId], w.truth.crimeRoomId);
    seen.add(JSON.stringify(w));
  }
  assert.equal(seen.size, 4608);
  assert.ok(buildUniverse(MIST_HARBOR_1_1).worlds.every((w) => w.objects === undefined));
});

test('W02 規則 v2 的限制：物件數等於房間數、最多五人五間；v1 不能用 v2 的模板', () => {
  const v2 = (edit: (p: any) => void): unknown => { const p = structuredClone(MIST_HARBOR_2_0) as any; edit(p); return p; };
  assert.equal(code(MIST_HARBOR_2_0), 'OK');
  assert.equal(code(v2((p) => { p.weapons.pop(); })), 'ROOM_COUNT');
  assert.equal(code(variant((p) => { p.enabledTemplates.push('object_is'); })), 'TEMPLATE_RULESET');
  const add = (p: any, n: number): void => {
    for (let i = 0; i < n; i++) {
      p.people.push({ id: 'E' + i, name: { 'zh-Hant': '船長' + i, en: 'the Captain ' + i }, motives: ['debt'] });
      p.rooms.push({ id: 'K' + i, name: { 'zh-Hant': '廚房' + i, en: 'the Kitchen ' + i } }); p.edges.push([i ? 'K' + (i - 1) : 'G', 'K' + i]);
      p.weapons.push({ id: 'O5' + i, name: { 'zh-Hant': '油燈' + i, en: 'the Lamp ' + i } });
    }
  };
  assert.equal(code(v2((p) => add(p, 1))), 'OK', '五人五間可以');
  assert.equal(code(v2((p) => add(p, 2))), 'TOO_LARGE', '六人太多');
  // 有空房間時房間比人多一間：四人五間可以，五人六間太大
  assert.equal(code(NIGHT_TRAIN), 'OK');
  const train = (edit: (p: any) => void): unknown => { const p = structuredClone(NIGHT_TRAIN) as any; edit(p); return p; };
  assert.equal(code(train((p) => {
    p.people.push({ id: 'P5', name: { 'zh-Hant': '船長', en: 'the Captain' }, motives: ['debt'] });
    p.rooms.push({ id: 'T6', name: { 'zh-Hant': '郵車', en: 'the Mail Car' } }); p.edges.push(['T5', 'T6']);
    p.weapons.push({ id: 'Q5', name: { 'zh-Hant': '油燈', en: 'the Lamp' } });
  })), 'TOO_LARGE', '五人六間太大');
});

test('W02 合法世界包通過，各種壞世界包回傳對應錯誤碼', () => {
  assert.equal(code(MIST_HARBOR_1_0), 'OK');
  assert.equal(code(MIST_HARBOR_1_1), 'OK');
  const cases: [string, string, (p: any) => void][] = [
    ['重複人物 ID', 'DUPLICATE_ID', (p) => { p.people[1].id = 'A'; }],
    ['重複房間 ID', 'DUPLICATE_ID', (p) => { p.rooms[1].id = 'L'; }],
    ['重複顯示名稱', 'DUPLICATE_ID', (p) => { p.people[1].name['zh-Hant'] = '銀行家'; }],
    ['重複動機', 'DUPLICATE_ID', (p) => { p.people[0].motives = ['debt', 'debt']; }],
    ['動機外鍵不存在', 'BAD_REFERENCE', (p) => { p.people[0].motives = ['love']; }],
    ['邊的房間不存在', 'BAD_REFERENCE', (p) => { p.edges[0] = ['L', 'X']; }],
    ['沒有動機', 'NO_MOTIVE', (p) => { p.people[0].motives = []; }],
    ['自環', 'SELF_LOOP', (p) => { p.edges.push(['L', 'L']); }],
    ['重複邊（反向）', 'DUPLICATE_EDGE', (p) => { p.edges.push(['H', 'L']); }],
    ['地圖不連通', 'DISCONNECTED_MAP', (p) => { p.edges.pop(); }],
    ['房間比人多', 'ROOM_COUNT', (p) => { p.rooms.push({ id: 'K', name: { 'zh-Hant': '廚房', en: 'the Kitchen' } }); p.edges.push(['G', 'K']); }],
    ['中文主鍵', 'BAD_ID', (p) => { p.people[0].id = '銀行家'; }],
    ['規則版本不支援', 'UNSUPPORTED_RULESET', (p) => { p.rulesetVersion = 'v99'; }],
    ['未知模板', 'UNKNOWN_TEMPLATE', (p) => { p.enabledTemplates.push('truth_reveal'); }],
    ['缺少相鄰類模板', 'TEMPLATE_COVERAGE', (p) => { p.enabledTemplates = p.enabledTemplates.filter((t: string) => !t.includes('adjacent')); }],
    ['缺少英文名稱', 'SCHEMA', (p) => { delete p.people[0].name.en; }],
    ['未知欄位', 'SCHEMA', (p) => { p.answer = 'A'; }],
    ['空白名稱', 'SCHEMA', (p) => { p.rooms[0].name.en = ' '; }],
    ['規模過大', 'TOO_LARGE', (p) => { for (const k of ['E', 'F', 'I']) p.people.push({ id: k, name: { 'zh-Hant': k, en: k }, motives: ['debt'] }); }],
  ];
  for (const [label, want, edit] of cases) assert.equal(code(variant(edit)), want, label);
  for (const junk of [null, 1, 'x', [], {}]) assert.equal(code(junk), 'SCHEMA');
});
