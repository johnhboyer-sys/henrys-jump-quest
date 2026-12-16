import Phaser from 'phaser';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';
import { Mushroom } from './Mushroom';
import { FireFoe } from './FireFoe';
import { SnappyTurtle } from './SnappyTurtle';
import { Butterfly } from './Butterfly';
import { Kitty } from './Kitty';
import { WaterGuy } from './WaterGuy';
import { PoisonFlower } from './PoisonFlower';

import { Skeleton } from './Skeleton';
import { Spider } from './Spider';
import { BlackWidow } from './BlackWidow';
import { Knight } from './Knight';
import { Dragon } from './Dragon';
import { Wolf } from './Wolf';
import { WOLF_PAIR_OFFSET } from '../../config/enemies';

export { Enemy, Mushroom, FireFoe, SnappyTurtle, Butterfly, Kitty, WaterGuy, PoisonFlower, Skeleton, Spider, BlackWidow, Knight, Dragon, Wolf };
export { ELITE } from './Enemy';
export type { EnemyWorld } from './Enemy';

/** Each wolf entry produces a pair, even when the level doubles the entries. */
export function createEnemies(scene: Phaser.Scene, spawn: EnemySpawn, elite = false): Enemy[] {
  if (spawn.kind !== 'wolf') return [createEnemy(scene, { ...spawn, kind: spawn.kind }, elite)];
  return [-WOLF_PAIR_OFFSET, WOLF_PAIR_OFFSET].map((offset) =>
    new Wolf(scene, { ...spawn, x: spawn.x + offset }, elite),
  );
}

/** One place that turns level data into a living enemy. */
function createEnemy(scene: Phaser.Scene, spawn: EnemySpawn & { kind: Exclude<EnemySpawn['kind'], 'wolf'> }, elite = false): Enemy {
  switch (spawn.kind) {
    case 'mushroom':
      return new Mushroom(scene, spawn, elite);
    case 'fireFoe':
      return new FireFoe(scene, spawn, elite);
    case 'snappyTurtle':
      return new SnappyTurtle(scene, spawn, elite);
    case 'butterfly':
      return new Butterfly(scene, spawn, elite);
    case 'kitty':
      return new Kitty(scene, spawn, elite);
    case 'waterGuy':
      return new WaterGuy(scene, spawn, elite);
    case 'poisonFlower':
      return new PoisonFlower(scene, spawn, elite);
    case 'skeleton':
      return new Skeleton(scene, spawn, elite);
    case 'spider':
      return new Spider(scene, spawn, elite);
    case 'blackWidow':
      return new BlackWidow(scene, spawn, elite);
    case 'knight':
      return new Knight(scene, spawn, elite);
    case 'dragon':
      return new Dragon(scene, spawn, elite);
  }
}
