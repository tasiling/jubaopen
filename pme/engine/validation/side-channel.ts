import type { AnswerField, PublicCase, Truth } from '../types.ts';
import { answerFieldsOf } from '../versions.ts';
import { createRng } from '../random/seeded-rng.ts';
import type { Rng } from '../random/seeded-rng.ts';
import { compareIds, uniqueSorted } from '../util/order.ts';

/**
 * 側信道抽查：只看公開 metadata，能不能猜到答案？
 * 這是統計檢查，不是證明；沒有發現相關，不等於完全沒有資訊外洩。
 */
export interface SideChannelReport {
  samples: number;
  /** 受檢的公開特徵 */
  features: string[];
  /** 每個答案欄位：多數猜法的命中率、用全部特徵訓練後的交叉驗證命中率、打亂答案後的命中率 */
  guessing: Record<AnswerField, { baseline: number; crossValidated: number; shuffledMean: number; shuffledMax: number }>;
  /** 與打亂答案後的結果相比，標準化後超過 4 個標準差的特徵 */
  suspicious: { field: AnswerField; feature: string; mutualInformation: number; zScore: number }[];
  /** 所有「特徵×欄位」中最高的 z 值，供判讀 */
  strongest: { field: AnswerField; feature: string; zScore: number };
  testsRun: number;
}

export interface LabelledPublicCase { public: PublicCase; truth: Truth }

function featuresOf(c: PublicCase): Record<string, string> {
  const out: Record<string, string> = {
    offerCount: String(c.offers.length),
    budget: String(c.budget),
    targetCost: String(c.targetCost),
    firstOfferTopic: String(c.offers[0]?.topic),
    lastOfferTopic: String(c.offers[c.offers.length - 1]?.topic),
    idFirstHexDigit: c.id.replace(/^case-/, '').charAt(0),
  };
  for (const o of c.offers) {
    const k = `count:${o.topic}/cost${o.cost}`;
    out[k] = String(Number(out[k] ?? '0') + 1);
  }
  return out;
}

function encode(values: string[]): { codes: number[]; size: number } {
  const levels = uniqueSorted(values);
  const index = new Map(levels.map((v, i) => [v, i]));
  return { codes: values.map((v) => index.get(v) as number), size: levels.length };
}
function mutualInformation(x: readonly number[], nx: number, y: readonly number[], ny: number): number {
  const n = x.length;
  const joint = new Float64Array(nx * ny);
  const px = new Float64Array(nx);
  const py = new Float64Array(ny);
  for (let i = 0; i < n; i++) {
    const a = x[i] as number; const b = y[i] as number;
    joint[a * ny + b] = (joint[a * ny + b] as number) + 1; px[a] = (px[a] as number) + 1; py[b] = (py[b] as number) + 1;
  }
  let mi = 0;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
    const j = joint[a * ny + b] as number;
    if (j > 0) mi += (j / n) * Math.log2((j * n) / ((px[a] as number) * (py[b] as number)));
  }
  return mi;
}
/** 五折交叉驗證的單純貝氏分類器（加一平滑） */
function crossValidate(xs: { codes: number[]; size: number }[], y: readonly number[], ny: number): number {
  const n = y.length;
  let hit = 0;
  for (let fold = 0; fold < 5; fold++) {
    const prior = new Float64Array(ny).fill(1);
    const tables = xs.map((x) => new Float64Array(x.size * ny).fill(1));
    for (let i = 0; i < n; i++) {
      if (i % 5 === fold) continue;
      const b = y[i] as number;
      prior[b] = (prior[b] as number) + 1;
      xs.forEach((x, f) => { const t = tables[f] as Float64Array; const k = (x.codes[i] as number) * ny + b; t[k] = (t[k] as number) + 1; });
    }
    for (let i = fold; i < n; i += 5) {
      let best = -1; let bestScore = -Infinity;
      for (let b = 0; b < ny; b++) {
        let s = Math.log(prior[b] as number);
        xs.forEach((x, f) => { s += Math.log(((tables[f] as Float64Array)[(x.codes[i] as number) * ny + b] as number) / ((prior[b] as number) + x.size)); });
        if (s > bestScore) { bestScore = s; best = b; }
      }
      if (best === y[i]) hit++;
    }
  }
  return hit / n;
}

export function inspectSideChannels(cases: readonly LabelledPublicCase[], options: { permutations?: number; seed?: string } = {}): SideChannelReport {
  if (cases.length < 50) throw new RangeError('側信道抽查至少需要 50 個案件');
  const permutations = options.permutations ?? 200;
  const rng: Rng = createRng('side-channel', options.seed ?? 'default');
  const rows = cases.map((c) => featuresOf(c.public));
  const names = uniqueSorted(rows.flatMap((r) => Object.keys(r)));
  const xs = names.map((k) => encode(rows.map((r) => r[k] ?? '0')));
  const guessing = {} as SideChannelReport['guessing'];
  const suspicious: SideChannelReport['suspicious'] = [];
  let strongest: SideChannelReport['strongest'] = { field: 'culprit', feature: names[0] ?? '', zScore: -Infinity };
  let testsRun = 0;
  const pick: Record<AnswerField, (t: Truth) => string> = {
    culprit: (t) => t.culpritId, motive: (t) => t.motiveId, weapon: (t) => t.weaponId, crimeRoom: (t) => t.crimeRoomId, accomplice: (t) => t.accompliceId ?? '',
  };
  for (const field of answerFieldsOf((cases[0] as LabelledPublicCase).public.rulesetVersion)) {
    const y = encode(cases.map((c) => pick[field](c.truth)));
    const counts = new Map<number, number>();
    for (const v of y.codes) counts.set(v, (counts.get(v) ?? 0) + 1);
    const shuffles = Array.from({ length: permutations }, () => rng.shuffle(y.codes));
    const shuffledHits = shuffles.slice(0, 40).map((s) => crossValidate(xs, s, y.size));
    guessing[field] = {
      baseline: Math.max(...counts.values()) / cases.length,
      crossValidated: crossValidate(xs, y.codes, y.size),
      shuffledMean: shuffledHits.reduce((a, b) => a + b, 0) / shuffledHits.length,
      shuffledMax: Math.max(...shuffledHits),
    };
    xs.forEach((x, f) => {
      if (x.size < 2) return;
      testsRun++;
      const actual = mutualInformation(x.codes, x.size, y.codes, y.size);
      const random = shuffles.map((s) => mutualInformation(x.codes, x.size, s, y.size));
      const mean = random.reduce((a, b) => a + b, 0) / random.length;
      const variance = random.reduce((a, b) => a + (b - mean) ** 2, 0) / random.length;
      if (mean <= 0 || variance <= 0) return;
      // 互資訊在無相關時近似卡方分布（右偏），先以 Wilson–Hilferty 轉換成近似常態再算 z，避免高估
      const spread = variance / (9 * mean * mean);
      const zScore = (Math.cbrt(actual / mean) - (1 - spread)) / Math.sqrt(spread);
      const feature = names[f] as string;
      if (zScore > strongest.zScore) strongest = { field, feature, zScore };
      if (zScore > 4) suspicious.push({ field, feature, mutualInformation: actual, zScore });
    });
  }
  suspicious.sort((a, b) => b.zScore - a.zScore || compareIds(a.feature, b.feature));
  return { samples: cases.length, features: names, guessing, suspicious, strongest, testsRun };
}
