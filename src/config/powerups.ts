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
  | 'kittySuit'
  | 'superSword'
  | 'galacticHealth'
  | 'galacticFireball'
  | 'galacticCloud'
  | 'galacticStar'
  | 'galacticMushroom'
  | 'galacticOneup';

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
  superSword: { kind: 'superSword', texture: 'knight-sword-super', label: 'Super Duper Duper Sword', hint: 'DOWN = swing', instant: false },
  galacticHealth: { kind: 'galacticHealth', texture: 'pw-galactic-health', label: 'Galactic Health Bar', hint: '100 HP', instant: true },
  galacticFireball: { kind: 'galacticFireball', texture: 'proj-galactic-purple', label: 'Galactic Fireball', hint: 'DOWN = throw', instant: false },
  galacticCloud: { kind: 'galacticCloud', texture: 'pw-galactic-cloud', label: 'Galactic Cloud', hint: 'Hold jump to float', instant: false },
  galacticStar: { kind: 'galacticStar', texture: 'pw-galactic-star', label: 'Galactic Super Star', hint: 'Invincible!', instant: true },
  galacticMushroom: { kind: 'galacticMushroom', texture: 'pw-galactic-mushroom', label: 'Galactic God Mushroom', hint: 'Unstoppable!', instant: true },
  galacticOneup: { kind: 'galacticOneup', texture: 'pw-galactic-oneup', label: 'Galactic 1-UP', hint: '+2 lives', instant: true },
};

export type BlockContent = PowerUpKind | 'random' | 'galactic';

export const GALACTIC_CHOICES = ['galacticFireball', 'galacticCloud', 'galacticOneup'] as const;
export type GalacticChoice = (typeof GALACTIC_CHOICES)[number];

const GALACTIC_POOL = [...GALACTIC_CHOICES, 'galacticStar', 'galacticMushroom'] as const;
const GALACTIC_RARE_CHANCE = 0.01; // placeholder: not Henry's number

export function rollGalacticPowerUp(random = Math.random): PowerUpKind {
  const roll = random();
  if (roll < GALACTIC_RARE_CHANCE) return 'superSword';
  const commonStart = GALACTIC_RARE_CHANCE * 2;
  if (roll < commonStart) return 'galacticHealth';
  return GALACTIC_POOL[Math.floor((roll - commonStart) / (1 - commonStart) * GALACTIC_POOL.length)];
}

export const GALACTIC_COLOURS = ['purple', 'yellow', 'blue'] as const; // placeholder: not Henry's number
export type GalacticColour = (typeof GALACTIC_COLOURS)[number];

export const GALACTIC = {
  hp: 100, // placeholder: not Henry's number
  healthMs: 60_000, // placeholder: not Henry's number
  hitGraceMs: 1100, // placeholder: not Henry's number (original HP hit grace)
  shots: 12, // placeholder: not Henry's number
  freezeEnemyMs: 4000, // placeholder: not Henry's number
  freezeBossMs: 2000, // placeholder: not Henry's number
  floatMs: 30_000, // Henry's number
  starMs: 9000, // placeholder: not Henry's number
  mushroomMs: 12_000, // placeholder: not Henry's number
  spinMs: 460, // placeholder: not Henry's number
  oneUpLives: 2, // placeholder: not Henry's number
} as const;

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
