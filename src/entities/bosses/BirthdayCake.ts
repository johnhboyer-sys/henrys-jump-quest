import Phaser from 'phaser';
import { BossBase, type TelegraphSpec } from './BossBase';
import { ENEMY_PROJECTILE } from '../../config/enemies';

// placeholder: not Henry's number (volley counts, shot physics, timing and offsets)
const SKITTLES = {
  normalCount: 5,
  enragedCount: 7,
  damage: 15,
  arcSpeed: 210,
  arcSpacing: 20,
  arcLift: 325,
  arcGravity: 350,
  spreadSpeed: 350,
  spreadAngle: 0.16,
  lifetime: 3000,
  hold: 420,
  mouthX: 78,
  arcY: 105,
  spreadY: 62,
};

// Henry: the candles sometimes breathe fire. placeholder: not Henry's number (all values)
const CANDLE_FIRE = {
  /** Every Nth attack is the candle flamethrower. */
  every: 3,
  durationMs: 1200,
  enragedDurationMs: 1600,
  puffEveryMs: 85,
  /** Candle tops, measured from the cake's feet. */
  candleY: 140,
  speed: 300,
  lifetimeMs: 1300,
};

export class BirthdayCake extends BossBase {
  private nextArc = true;
  private attackCount = 0;
  private flameTickAt = 0;
  private flameDir = 1;
  private flameAim = 0;

  protected pickAttack(): string {
    this.attackCount += 1;
    if (this.attackCount % CANDLE_FIRE.every === 0) return 'flame';
    const attack = this.nextArc ? 'arc' : 'spread';
    this.nextArc = !this.nextArc;
    return attack;
  }

  protected telegraphFor(name: string): TelegraphSpec {
    if (name === 'flame') return { label: 'CANDLE FIRE!', tint: 0xffc9a0 };
    return name === 'arc'
      ? { label: 'SKITTLES UP!', tint: 0xfff0ab }
      : { label: 'SKITTLE SPREAD!', tint: 0xffadc8 };
  }

  protected duringAttack(name: string, time: number): void {
    if (name !== 'flame' || time < this.flameTickAt) return;
    this.flameTickAt = time + CANDLE_FIRE.puffEveryMs;
    const fire = ENEMY_PROJECTILE.bossFire;
    const angle = this.flameAim + Phaser.Math.FloatBetween(-0.08, 0.08);
    this.world.shoot(this.x + this.flameDir * Phaser.Math.Between(-50, 50), this.y - CANDLE_FIRE.candleY, {
      bossShot: true,
      texture: fire.texture,
      damage: fire.damage,
      vx: this.flameDir * Math.cos(angle) * CANDLE_FIRE.speed,
      vy: Math.sin(angle) * CANDLE_FIRE.speed,
      lifetimeMs: CANDLE_FIRE.lifetimeMs,
      scale: Phaser.Math.FloatBetween(0.7, 1.1),
    });
  }

  override shiftTimers(ms: number): void {
    super.shiftTimers(ms);
    this.flameTickAt += ms;
  }

  protected launchAttack(name: string, time: number): number {
    if (name === 'flame') {
      // Aim once, at the start, so a kid can see where the fire goes and dodge.
      this.flameDir = this.faceTarget();
      const player = this.world.player;
      const dx = Math.max(Math.abs(player.x - this.x), 1);
      const dy = player.y - player.displayHeight / 2 - (this.y - CANDLE_FIRE.candleY);
      this.flameAim = Math.atan2(dy, dx);
      this.flameTickAt = time;
      return this.enraged ? CANDLE_FIRE.enragedDurationMs : CANDLE_FIRE.durationMs;
    }
    const dir = this.faceTarget();
    const arc = name === 'arc';
    const count = this.enraged ? SKITTLES.enragedCount : SKITTLES.normalCount;
    const player = this.world.player;
    const gap = Math.abs(player.x - this.x);
    const mouthX = arc ? SKITTLES.mouthX : Math.min(SKITTLES.mouthX, gap / 2); // placeholder: not Henry's number
    const y = this.y - (arc ? SKITTLES.arcY : SKITTLES.spreadY);
    const aim = Math.atan2(player.y - player.displayHeight / 2 - y, gap - mouthX);
    for (let i = 0; i < count; i++) {
      const angle = aim + (i - (count - 1) / 2) * SKITTLES.spreadAngle;
      this.world.shoot(this.x + dir * mouthX, y, {
        bossShot: true,
        texture: `proj-skittle-${i % SKITTLES.normalCount}`,
        damage: SKITTLES.damage,
        vx: dir * (arc ? SKITTLES.arcSpeed + i * SKITTLES.arcSpacing : Math.cos(angle) * SKITTLES.spreadSpeed),
        vy: arc ? -SKITTLES.arcLift : Math.sin(angle) * SKITTLES.spreadSpeed,
        gravity: arc ? SKITTLES.arcGravity : 0,
        localGravityOnly: arc,
        lifetimeMs: SKITTLES.lifetime,
      });
    }
    return SKITTLES.hold;
  }
}
