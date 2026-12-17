import Phaser from 'phaser';
import { ENEMIES, KNIGHT_SWORD } from '../../config/enemies';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

export type KnightSword = 'gray' | 'blue' | 'red' | 'super';

function rollSword(helper: boolean): KnightSword {
  const { grayChance, blueChance, redChance } = KNIGHT_SWORD;
  const roll = Math.random() * (helper ? grayChance + blueChance + redChance : 1);
  if (roll < grayChance) return 'gray';
  if (roll < grayChance + blueChance) return 'blue';
  if (roll < grayChance + blueChance + redChance) return 'red';
  return 'super';
}

export class Knight extends Enemy {
  readonly sword: KnightSword;
  private readonly blade: Phaser.GameObjects.Image;
  private swing?: { started: number; struck: boolean };

  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false) {
    super(scene, spawn, ENEMIES.knight, elite);
    this.sword = rollSword(spawn.gigalithHelper ?? false);
    this.blade = scene.add.image(this.x, this.y, `knight-sword-${this.sword}`)
      .setOrigin(0.5, 0.78).setDepth(this.depth + 1); // placeholder: not Henry's number
    this.once('destroy', () => this.blade.destroy());
    this.poseSword();
  }

  override shiftTimers(ms: number): void {
    super.shiftTimers(ms);
    if (this.swing) this.swing.started += ms;
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.active || this.galacticFrozen || this.scene.time.paused) return;
    if (this.held) this.swing = undefined;
    this.poseSword();
  }

  override die(): void {
    this.blade.setVisible(false);
    super.die();
  }

  protected behave(time: number): void {
    if (this.swing) {
      this.setVelocityX(0);
      const elapsed = time - this.swing.started;
      if (!this.swing.struck && elapsed >= KNIGHT_SWORD.windupMs) {
        this.swing.struck = true;
        this.world.strikeWithKnightSword(this);
      }
      if (elapsed >= KNIGHT_SWORD.windupMs + KNIGHT_SWORD.followThroughMs) this.swing = undefined;
      return;
    }

    if (this.ready(time) && this.canSeePlayer() && this.roughlyLevel(KNIGHT_SWORD.verticalReach)) {
      this.dir = this.world.player.x < this.x ? -1 : 1;
      this.setFlipX(this.dir === -1);
      this.setVelocityX(0);
      this.swing = { started: time, struck: false };
      this.resetCooldown(time);
      return;
    }

    this.patrol();
  }

  poseSword(): void {
    const handX = 16; // placeholder: not Henry's number
    const handY = 24; // placeholder: not Henry's number
    const idleAngle = 15; // placeholder: not Henry's number
    const raisedAngle = -45; // placeholder: not Henry's number
    const strikeAngle = 105; // placeholder: not Henry's number
    const angle = this.swing ? (this.swing.struck ? strikeAngle : raisedAngle) : idleAngle;
    this.blade.setPosition(this.x + handX * this.dir, this.y - handY)
      .setAngle(angle * this.dir)
      .setFlipX(this.dir === -1);
  }
}
