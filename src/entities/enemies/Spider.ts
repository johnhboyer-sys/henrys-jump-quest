import Phaser from 'phaser';
import { ENEMIES, type EnemyDef } from '../../config/enemies';
import { ENEMY_POWER_UP_POOL } from '../../config/powerups';
import { FLOOR_Y, type EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

const SPIDER_POWER_UP_POOL = ENEMY_POWER_UP_POOL.filter((kind) => kind !== 'cloud');

/**
 * Henry: a Spider placed on a platform hangs on a string under it and drops
 * on you. Black Widows and boss helpers keep walking on top.
 */
export const SPIDER_DROP = {
  platformThickness: 24, // matches plat() in levels.ts
  gap: 8, // placeholder: not Henry's number
  triggerDx: 70, // placeholder: not Henry's number
  triggerDy: 380, // placeholder: not Henry's number
  warnMs: 600, // placeholder: not Henry's number
} as const;

export class Spider extends Enemy {
  private hanging = false;
  private hangY = 0;
  private anchorY = 0;
  private dropAt?: number;
  private thread?: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false, def: EnemyDef = ENEMIES.spider) {
    super(scene, spawn, def, elite, SPIDER_POWER_UP_POOL);
    if (def.kind === 'spider' && !elite && !spawn.gigalithHelper && spawn.y < FLOOR_Y - 10) this.hang(spawn.y);
  }

  private hang(platformTop: number): void {
    this.hanging = true;
    this.anchorY = platformTop + SPIDER_DROP.platformThickness;
    this.hangY = this.anchorY + SPIDER_DROP.gap + this.def.bodyHeight;
    this.setY(this.hangY);
    this.setFlipY(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.reset(this.x, this.y);
    this.thread = this.scene.add.graphics().setDepth(this.depth - 1);
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.thread?.destroy());
  }

  private drop(): void {
    this.hanging = false;
    this.dropAt = undefined;
    this.setFlipY(false);
    this.thread?.destroy();
    this.thread = undefined;
    (this.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    // Picked up by God Tom: let go of the string.
    if (this.hanging && this.held) this.drop();
  }

  override die(): void {
    this.thread?.destroy();
    this.thread = undefined;
    super.die();
  }

  override shiftTimers(ms: number): void {
    super.shiftTimers(ms);
    if (this.dropAt !== undefined) this.dropAt += ms;
  }

  protected behave(time: number): void {
    if (this.hanging) {
      // Carried off and set down elsewhere: it is not hanging any more.
      if (Math.abs(this.y - this.hangY) > 20) { this.drop(); return; }
      // The enemies group turns gravity back on when the spider joins it.
      const hangBody = this.body as Phaser.Physics.Arcade.Body;
      hangBody.setAllowGravity(false);
      if (this.y !== this.hangY) hangBody.reset(this.x, this.hangY);
      this.setVelocity(0, 0);
      this.thread?.clear().lineStyle(2, 0xffffff, 0.85)
        .lineBetween(this.x, this.anchorY, this.x, this.y - this.def.bodyHeight);
      const player = this.world.player;
      if (this.dropAt === undefined) {
        if (player.isAlive && Math.abs(player.x - this.x) < SPIDER_DROP.triggerDx &&
            player.y > this.y && player.y - this.y < SPIDER_DROP.triggerDy) {
          this.dropAt = time + SPIDER_DROP.warnMs;
          this.scene.tweens.add({ targets: this, angle: { from: -12, to: 12 }, duration: 75, yoyo: true,
            repeat: Math.floor(SPIDER_DROP.warnMs / 150) - 1, onComplete: () => this.setAngle(0) });
        }
      } else if (time >= this.dropAt) {
        this.drop();
      }
      return;
    }
    this.patrol();
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down && !this.world.hasGroundAhead(this)) {
      this.dir = this.dir === 1 ? -1 : 1;
      this.setVelocityX(this.def.speed * this.dir);
      this.setFlipX(this.dir === -1);
    }
  }
}
