import type { Truth, WorldState } from '../types.ts';
import type { Rng } from '../random/seeded-rng.ts';
import type { Universe } from '../world/enumerate.ts';
import { clonePlain, must } from '../util/order.ts';

/** 先抽答案，再從符合該答案的背景世界抽一個；避免背景數量不同造成答案取樣偏差。keep 用來限定只抽某一類答案。 */
export function pickTruth(u: Universe, rng: Rng, keep?: (t: Truth) => boolean): { truth: Truth; answerIndex: number } {
  const answerIndex = keep ? rng.pick(u.answers.flatMap((t, i) => (keep(t) ? [i] : []))) : rng.int(u.answers.length);
  return { answerIndex, truth: { ...must(u.answers[answerIndex], '答案') } };
}
export function pickWorld(u: Universe, answerIndex: number, rng: Rng): { world: WorldState; worldIndex: number } {
  const worldIndex = rng.pick(must(u.worldsOfAnswer[answerIndex], '答案的背景世界'));
  return { worldIndex, world: clonePlain(must(u.worlds[worldIndex], '世界')) };
}
