import Phaser from 'phaser';
import { DRAGON_LIGHTNING, ENEMIES } from '../../config/enemies';
import { ENEMY_POWER_UP } from '../../config/game';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

export class Dragon extends Enemy {
  private readonly baseY: number;

  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false) {
    super(scene, spawn, ENEMIES.dragon, elite);
    this.baseY = spawn.y;
  }

  protected behave(time: number): void {
    this.patrol();
    const bobSpeed = 45; // placeholder: not Henry's number
    const bobPeriod = 430; // placeholder: not Henry's number
    const bobRange = 60; // placeholder: not Henry's number
    const flightScale = this.powerUp === 'cloud' ? ENEMY_POWER_UP.cloudFlightScale : 1;
    const targetY = this.baseY + Math.sin(time / bobPeriod) * bobRange * flightScale;
    this.setVelocityY(Phaser.Math.Clamp(targetY - this.y, -bobSpeed, bobSpeed) * flightScale);

    const player = this.world.player;
    const y = this.y - this.def.bodyHeight / 2;
    const playerY = player.y - player.height / 2;
    if (!player.isAlive || !this.ready(time) ||
        Phaser.Math.Distance.Between(this.x, y, player.x, playerY) > this.def.aggroRange) return;

    const angle = Phaser.Math.Angle.Between(this.x, y, player.x, playerY);
    const { speed, damage, lifetimeMs } = DRAGON_LIGHTNING;
    this.resetCooldown(time);
    this.world.shoot(this.x, y, {
      texture: 'proj-dragon-lightning',
      damage,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      lifetimeMs,
      bossShot: this.owner !== undefined,
    });
  }
}
