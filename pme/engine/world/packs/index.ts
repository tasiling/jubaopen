import type { Id, WorldPack } from '../../types.ts';
import { MIST_HARBOR_1_0, MIST_HARBOR_1_1, MIST_HARBOR_2_0, MIST_HARBOR_ACCOMPLICE, MIST_HARBOR_TESTIMONY, MIST_HARBOR_TESTIMONY_ACCOMPLICE } from './mist-harbor.ts';
import { NIGHT_TRAIN, NIGHT_TRAIN_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE } from './night-train.ts';

export const BUILT_IN_PACKS: readonly WorldPack[] = [
  MIST_HARBOR_1_0, MIST_HARBOR_1_1, MIST_HARBOR_2_0, MIST_HARBOR_TESTIMONY, NIGHT_TRAIN, NIGHT_TRAIN_TESTIMONY,
  MIST_HARBOR_ACCOMPLICE, MIST_HARBOR_TESTIMONY_ACCOMPLICE, NIGHT_TRAIN_ACCOMPLICE, NIGHT_TRAIN_TESTIMONY_ACCOMPLICE,
];
export const DEFAULT_PACK: WorldPack = MIST_HARBOR_2_0;

export function findPack(id: Id, version: string, packs: readonly WorldPack[] = BUILT_IN_PACKS): WorldPack | undefined {
  return packs.find((p) => p.id === id && p.version === version);
}
