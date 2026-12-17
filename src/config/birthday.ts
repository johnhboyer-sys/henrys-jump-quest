import { FLOOR_Y, LEVELS, type CoinDef, type LevelDef, type PlatformDef } from './levels';
import type { SkinId } from './skins';

export const BIRTHDAY = {
  chance: 1 / 20, // placeholder: not Henry's number
  shopInputDelayMs: 1000, // placeholder: not Henry's number
  shopConfirmMs: 3000, // placeholder: not Henry's number
  price: 200, // placeholder: not Henry's number
  coinDensity: 3, // placeholder: not Henry's number
  platformCoinHeight: 80, // placeholder: not Henry's number
  courseWidth: 3000, // placeholder: not Henry's number
  bossStage: 2, // placeholder: not Henry's number (two courses before the boss)
} as const;

export function cakeCoin(
  level: LevelDef, skin: SkinId, force = false, random = Math.random,
): CoinDef | undefined {
  if (skin !== 'tom' || level.boss || level.id <= 0 || !level.goal) return;
  if (!force && random() >= BIRTHDAY.chance) return;
  const spots = level.coins.filter((coin) => cakeReturnSpot(level, coin));
  return spots[Math.floor(random() * spots.length)];
}

export function cakeReturnSpot(level: LevelDef, cake: CoinDef): CoinDef | undefined {
  const surface = level.platforms.reduce<PlatformDef | undefined>((nearest, p) => {
    if (p.kind === 'ground' || cake.x < p.x || cake.x >= p.x + p.w ||
      cake.y >= p.y || p.y - cake.y > BIRTHDAY.platformCoinHeight) return nearest;
    return !nearest || p.y < nearest.y ? p : nearest;
  }, undefined);
  return surface && { x: cake.x, y: surface.y };
}

// placeholder: not Henry's number (all course and arena positions, sizes and patrol bounds)
export function birthdayLevel(stage: number): LevelDef {
  const isBoss = stage === BIRTHDAY.bossStage;
  const first = stage === 0;
  const worldWidth = BIRTHDAY.courseWidth;
  const ground = (x: number, w: number): PlatformDef => ({ x, y: FLOOR_Y, w, h: 80, kind: 'ground' });
  const ledge = (x: number, y: number, w: number): PlatformDef => ({ x, y, w, h: 24, kind: 'platform' });
  const platforms = isBoss
    ? [ground(0, worldWidth), ledge(1830, 450, 150), ledge(2060, 456, 140)]
    : first
      ? [ground(0, worldWidth), ledge(420, 520, 260), ledge(840, 490, 300),
        ledge(1470, 510, 260), ledge(1940, 485, 300), ledge(2460, 525, 240)]
      : [ground(0, 960), ground(1100, 910), ground(2160, 840),
        ledge(480, 510, 260), ledge(790, 530, 190), ledge(1160, 500, 290),
        ledge(1750, 525, 240), ledge(2220, 495, 310), ledge(2650, 530, 220)];

  const coins: CoinDef[] = [];
  if (!isBoss) {
    const normal = LEVELS.filter((level) => !level.boss);
    const count = Math.round(worldWidth * BIRTHDAY.coinDensity *
      normal.reduce((sum, level) => sum + level.coins.length, 0) /
      normal.reduce((sum, level) => sum + level.worldWidth, 0));
    const margins = 100;
    const rowWidths = platforms.map((p) => p.w - margins);
    const totalWidth = rowWidths.reduce((sum, w) => sum + w, 0);
    let widthSoFar = 0;
    for (const [i, p] of platforms.entries()) {
      const width = rowWidths[i];
      widthSoFar += width;
      const rowCount = Math.round(count * widthSoFar / totalWidth) - coins.length;
      for (let j = 0; j < rowCount; j++) {
        coins.push({ x: p.x + margins / 2 + (j + 0.5) * width / rowCount, y: p.y - 45 });
      }
    }
  }

  return {
    id: -2 - stage,
    name: isBoss ? 'Birthday Cake' : first ? 'Balloon Lane' : 'Streamer Run',
    theme: 'party',
    worldWidth,
    playerStart: { x: isBoss ? 1740 : 120, y: FLOOR_Y },
    platforms,
    coins,
    icicles: [],
    checkpoints: isBoss ? [] : [{ x: 1570, y: FLOOR_Y }],
    goal: isBoss ? undefined : { x: 2900, y: FLOOR_Y },
    boss: isBoss ? { id: 'birthdayCake', x: 2540, y: FLOOR_Y } : undefined,
    startingPowerUp: isBoss ? 'fireball' : undefined,
    enemies: isBoss ? [] : first
      ? [
          { kind: 'mushroom', x: 760, y: FLOOR_Y, left: 710, right: 820 },
          { kind: 'snappyTurtle', x: 1290, y: FLOOR_Y, left: 1190, right: 1390 },
          { kind: 'mushroom', x: 2050, y: 485, left: 1980, right: 2190 },
          { kind: 'kitty', x: 2360, y: FLOOR_Y, left: 2290, right: 2450 },
        ]
      : [
          { kind: 'spider', x: 570, y: 510, left: 515, right: 690 },
          { kind: 'kitty', x: 1480, y: FLOOR_Y, left: 1400, right: 1610 },
          { kind: 'skeleton', x: 1810, y: 525, left: 1780, right: 1950 },
          { kind: 'snappyTurtle', x: 2400, y: FLOOR_Y, left: 2300, right: 2500 },
          { kind: 'mushroom', x: 2720, y: 530, left: 2690, right: 2820 },
        ],
    blocks: isBoss
      ? [
          { x: 1740, y: 520, contains: 'fireball' },
          { x: 2020, y: 411, contains: 'galactic' },
          { x: 2240, y: 520, contains: 'fireball' },
          { x: 2130, y: 365, contains: 'fireball' },
        ]
      : [{ x: 350, y: 497, contains: first ? 'cloud' : 'fireball' }],
  };
}

export interface BirthdayRun {
  stage: number;
  lives: number;
  coins: number;
}
