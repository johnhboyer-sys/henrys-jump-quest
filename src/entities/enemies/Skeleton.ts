import Phaser from 'phaser';
import { ENEMIES, SKELETON_BOOMERANG } from '../../config/enemies';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

export class Skeleton extends Enemy {
  private waitingUntil = 0;

  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false) {
    super(scene, spawn, ENEMIES.skeleton, elite);
  }

  override shiftTimers(ms: number): void {
    super.shiftTimers(ms);
    this.waitingUntil += ms;
  }

  protected behave(time: number): void {
    if (time < this.waitingUntil) {
      this.setVelocityX(0);
      return;
    }
    if (!this.canSeePlayer() || !this.ready(time)) {
      this.patrol();
      return;
    }

    const player = this.world.player;
    const y = this.y - this.def.bodyHeight / 2;
    const angle = Phaser.Math.Angle.Between(this.x, y, player.x, player.y - player.height / 2);
    const { speed, turnMs, damage, spin } = SKELETON_BOOMERANG;
    const lifetimeMs = turnMs * 2;
    this.dir = player.x < this.x ? -1 : 1;
    this.setFlipX(this.dir === -1);
    this.setVelocityX(0);
    this.waitingUntil = time + lifetimeMs;
    this.resetCooldown(time);
    this.world.shoot(this.x, y, {
      texture: 'proj-boomerang',
      damage,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      motion: { kind: 'boomerang', turnMs },
      lifetimeMs,
      spin,
      bossShot: this.owner !== undefined,
    });
  }
}
