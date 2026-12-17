import type { Locale, PrivateCase, WorldPack } from '../types.ts';
import { NO_ACCOMPLICE } from '../types.ts';
import { renderClue, renderPublicRules, topicLabel } from '../clues/render.ts';
import { explainProof } from '../solver/explain.ts';
import { must } from '../util/order.ts';

const LEVEL = { easy: '簡單', normal: '普通', hard: '困難' } as const;

/** 給人讀的案件內容（含答案）；只用於命令列與人工審閱，不是玩家介面。 */
export function presentCase(c: PrivateCase, pack: WorldPack, locale: Locale = 'zh-Hant', options: { rules?: boolean } = {}): string {
  const name = (rows: readonly { id: string; name: Record<Locale, string> }[], id: string) => must(rows.find((r) => r.id === id), id).name[locale];
  const m = c.report.metrics;
  const min = c.report.minimum;
  const lines: string[] = [];
  lines.push(`難度：${LEVEL[c.difficulty]}　世界包：${c.packId}@${c.packVersion}　種子：${c.seed}　第 ${c.attempt} 次嘗試成功`, `案件編號：${c.id}`, '');
  if (options.rules) lines.push('【公開規則】', '', ...renderPublicRules(pack, locale).map((r) => `- ${r}`), '');
  lines.push('【線索】', '');
  c.deck.forEach((clue, i) => lines.push(`${i + 1}. ${renderClue(clue, pack, locale)}（${topicLabel(clue.topics[0] as string, locale)}，費用 ${clue.cost}）`));
  lines.push('', '【推理過程】（由人類推理模擬器產生，未讀取答案）', '');
  for (const [i, s] of explainProof(c.report.proof, c.deck, pack, locale).entries()) {
    lines.push(`${i + 1}. 〔第 ${s.depth} 層〕${s.because.join('、')} → ${s.conclusion}。依據：${s.rules.join('、')}。`);
  }
  const t = c.truth;
  lines.push('', '【答案】', '', `兇手是${name(pack.people, t.culpritId)}，動機是${name(pack.motives, t.motiveId)}，物件是${name(pack.weapons, t.weaponId)}，案發地點是${name(pack.rooms, t.crimeRoomId)}${t.accompliceId === undefined ? '' : t.accompliceId === NO_ACCOMPLICE ? '，沒有共犯' : `，共犯是${name(pack.people, t.accompliceId)}`}。`);
  lines.push(`當時的位置：${pack.people.map((p) => `${p.name[locale]}在${name(pack.rooms, must(c.world.positions[p.id], p.id))}`).join('、')}。`);
  if (c.world.objects) lines.push(`當時的物件：${pack.weapons.map((w) => `${w.name[locale]}在${name(pack.rooms, must(c.world.objects?.[w.id], w.id))}`).join('、')}。`);
  lines.push('', '【驗證數據】', '');
  lines.push(`- 世界數 ${c.report.initialWorldCount} → ${c.report.finalWorldCount}，答案數 ${c.report.initialAnswerCount} → ${c.report.finalAnswerCount}`);
  if (min.status === 'computed') {
    const no = (ids: string[]) => ids.map((id) => c.deck.findIndex((x) => x.id === id) + 1).join('、');
    lines.push(`- 最少需要 ${min.minClueCount} 張線索（例如第 ${no(min.minClueExample)} 張），張數最少的組合有 ${min.minClueSubsetCount} 組；不可再刪減的推理路線共 ${min.irreducibleSubsetCount} 組`);
    lines.push(`- 最低費用 ${min.minCost}，評分目標費用 ${c.targetCost}，全部買齊 ${c.budget}`);
  }
  lines.push(`- 最淺完整證明 ${m.proofDepth} 層，其中空間推理 ${m.spatialDepth} 層；不看位置與相鄰線索${m.nonSpatialUnique ? '仍可' : '無法'}破案`);
  return lines.join('\n');
}
