import type { GameMode } from './game';

/**
 * Power-ups. The player holds one usable power-up at a time; Down Arrow uses
 * it. Star and Mushroom are transformations — they take effect the moment you
 * touch them, run on a timer, and never carry into the next level.
 */

export type PowerUpKind =
  | 'cloud'
  | 'fireball'
  | 'blueHeart'
  | 'coin'
  | 'star'
  | 'mushroom'
  | 'oneup'
  | 'kittySuit';

export interface PowerUpDef {
  kind: PowerUpKind;
  texture: string;
  label: string;
  /** Shown in the HUD so the player knows what Down Arrow will do. */
  hint: string;
  /** Transformations fire on pickup instead of filling the held slot. */
  instant: boolean;
}

export const POWERUPS: Record<PowerUpKind, PowerUpDef> = {
  cloud: {
    kind: 'cloud',
    texture: 'pw-cloud',
    label: 'Cloud',
    hint: 'DOWN = cloud hop',
    instant: false,
  },
  fireball: {
    kind: 'fireball',
    texture: 'pw-fireball',
    label: 'Fireball',
    hint: 'DOWN = throw fire',
    instant: false,
  },
  blueHeart: {
    kind: 'blueHeart',
    texture: 'pw-blueheart',
    label: 'Blue Heart',
    hint: 'DOWN = throw ↑',
    instant: false,
  },
  coin: {
    kind: 'coin',
    texture: 'pw-coin',
    label: 'Coin',
    hint: '',
    instant: true,
  },
  star: {
    kind: 'star',
    texture: 'pw-star',
    label: 'Super Star',
    hint: 'Invincible!',
    instant: true,
  },
  mushroom: {
    kind: 'mushroom',
    texture: 'pw-mushroom',
    label: 'God Mushroom',
    hint: 'Unstoppable!',
    instant: true,
  },
  oneup: {
    kind: 'oneup',
    texture: 'pw-oneup',
    label: '1-UP',
    hint: '+1 life',
    instant: true,
  },
  kittySuit: {
    kind: 'kittySuit',
    texture: 'pw-kittysuit',
    label: 'Kitty Suit',
    hint: 'DOWN = scratch',
    instant: false,
  },
};

export type BlockContent = PowerUpKind | 'random';

const RANDOM_POWERUP_POOL: readonly PowerUpKind[] = [
  'fireball',
  'star',
  'mushroom',
  'oneup',
  'cloud',
];

export type EnemyPowerUp = 'fireball' | 'star' | 'cloud';
export const ENEMY_POWER_UP_POOL: readonly EnemyPowerUp[] = ['fireball', 'star', 'cloud']; // placeholder: not Henry's number (equal weights)

export function powerUpAllowed(kind: PowerUpKind, mode: GameMode): boolean {
  return mode !== 'nearlyImpossible' || (kind !== 'star' && kind !== 'mushroom');
}

export function rollRandomPowerUp(mode: GameMode): PowerUpKind {
  const pool = RANDOM_POWERUP_POOL.filter((kind) => powerUpAllowed(kind, mode));
  return pool[Math.floor(Math.random() * pool.length)];
}
