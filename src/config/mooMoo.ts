/**
 * The Moo Moo Cow Mom Hole: a generic rematch against a boss you have already
 * beaten, reachable from a hole at the start of every normal level. See
 * `HoleScene.ts` for the picker and `GameScene`'s `holeBossId` scene data for
 * how the fight itself is built and how winning or losing it is handled.
 */

import { FLOOR_Y, type LevelDef } from './levels';
import { MOO_MOO, type GameMode } from './game';
import type { BossDef } from './bosses';
import { hasFixedHardModeHits, nearlyImpossibleBoss } from './hardMode';

/**
 * Flat arena, a little dodge furniture, four refilling power-up blocks and
 * the chosen boss near the far end. Not part of `LEVELS` — built fresh for
 * each hole fight, generically over whichever boss id is chosen.
 */
export function mooMooArena(bossId: string): LevelDef {
  return {
    id: -1,
    name: 'Moo Moo Cow Mom Hole',
    theme: 'shore',
    worldWidth: 2400,
    playerStart: { x: 120, y: FLOOR_Y },
    startingPowerUp: 'fireball',
    platforms: [
      { x: 0, y: FLOOR_Y, w: 2400, h: 80, kind: 'ground' },
      // Two dodge ledges and a high one, like level 3's arena.
      { x: 700, y: 460, w: 200, h: 24, kind: 'platform' },
      { x: 1400, y: 460, w: 200, h: 24, kind: 'platform' },
      { x: 1050, y: 320, w: 200, h: 24, kind: 'platform' },
      ...(bossId === 'gardenerShellcracker' ? [{ x: 1340, y: 550, w: 190, h: 24, kind: 'platform' as const }] : []), // placeholder: not Henry's number; reachable shot line through wall gap
    ],
    enemies: [],
    blocks: [
      // All within 900px of the boss, so GameScene's existing arena-refill
      // rule (`buildTerrain`) makes every one of these refill on its own.
      { x: 1500, y: 340, contains: 'fireball' },
      // Low enough to bump from the floor and then hop onto for the pickup, so
      // a kid without a Cloud can always restock. The Gardener (a Primrose
      // fight) keeps 340, clear of its walls.
      { x: 2000, y: bossId === 'gardenerShellcracker' ? 340 : 520, contains: 'fireball' }, // placeholder: not Henry's number
      { x: 1100, y: 200, contains: 'star' },
      { x: 1750, y: 200, contains: 'fireball' },
      ...(bossId === 'gigalith' ? [{ x: 1660, y: 500, contains: 'blueHeart' as const }] : []), // placeholder: not Henry's number
    ],
    coins: [],
    icicles: [],
    checkpoints: [],
    boss: { id: bossId, x: MOO_MOO.holeBossX, y: FLOOR_Y },
  };
}

/**
 * A weaker copy of the boss for the hole fight. Normal mode: 1000 HP, with
 * `hitsToKill` scaled down to match (minimum 6, so it is never a one-hit
 * kill). In Nearly Impossible the boss keeps its base stats.
 */
export function weakenHoleBoss(def: BossDef, mode: GameMode): BossDef {
  // Henry's 39 hits for Shellcracker and Galactic Raider hold in the hole too.
  if (mode === 'nearlyImpossible') return hasFixedHardModeHits(def) ? nearlyImpossibleBoss(def) : def;
  const hp = MOO_MOO.normalHoleBossHp;
  const hitsToKill = Math.max(MOO_MOO.minHitsToKill, Math.round(def.hitsToKill * (hp / def.hp)));
  return { ...def, hp, hitsToKill };
}
