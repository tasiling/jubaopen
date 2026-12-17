import type { Clue, WorldState } from '../types.ts';
import { MIST_HARBOR_1_0 } from '../world/packs/mist-harbor.ts';
import { makeClue } from '../clues/pool.ts';

/** 固定案例使用規格原本的十二種模板（含「物件是 A 或 B」），所以綁定 1.0.0 */
export const SECTION_10_PACK = MIST_HARBOR_1_0;

/** 規格書第 10 節的固定案例；只用來核對求解器，不代表任何難度。 */
export const SECTION_10_WORLD: WorldState = {
  truth: { culpritId: 'B', motiveId: 'reputation', weaponId: 'W2', crimeRoomId: 'S' },
  positions: { A: 'H', B: 'S', C: 'L', D: 'G' },
};
export const SECTION_10_CLUES: readonly Clue[] = [
  makeClue(MIST_HARBOR_1_0, 'c1', 'position_is', { person: 'C', room: 'L' }),
  makeClue(MIST_HARBOR_1_0, 'c2', 'position_is', { person: 'D', room: 'G' }),
  makeClue(MIST_HARBOR_1_0, 'c3', 'adjacent', { a: 'A', b: 'C' }),
  makeClue(MIST_HARBOR_1_0, 'c4', 'crime_room_is', { room: 'S' }),
  makeClue(MIST_HARBOR_1_0, 'c5', 'weapon_either', { weapon1: 'W2', weapon2: 'W3' }),
  makeClue(MIST_HARBOR_1_0, 'c6', 'weapon_not', { weapon: 'W3' }),
  makeClue(MIST_HARBOR_1_0, 'c7', 'pair_not', { person: 'B', motive: 'debt' }),
];
/** 規格書列出的逐步預期值：[世界數, 答案數]，第一列是沒有線索時。 */
export const SECTION_10_TRACE: readonly (readonly [number, number])[] = [
  [576, 96], [144, 60], [48, 36], [24, 24], [6, 6], [4, 4], [2, 2], [1, 1],
];
