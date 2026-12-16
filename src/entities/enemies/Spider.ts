import Phaser from 'phaser';
import { ENEMIES, type EnemyDef } from '../../config/enemies';
import { ENEMY_POWER_UP_POOL } from '../../config/powerups';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

const SPIDER_POWER_UP_POOL = ENEMY_POWER_UP_POOL.filter((kind) => kind !== 'cloud');

export class Spider extends Enemy {
  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false, def: EnemyDef = ENEMIES.spider) {
    super(scene, spawn, def, elite, SPIDER_POWER_UP_POOL);
  }

  protected behave(): void {
    this.patrol();
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down && !this.world.hasGroundAhead(this)) {
      this.dir = this.dir === 1 ? -1 : 1;
      this.setVelocityX(this.def.speed * this.dir);
      this.setFlipX(this.dir === -1);
    }
  }
}
