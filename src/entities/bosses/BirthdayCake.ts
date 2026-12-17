import { BossBase, type TelegraphSpec } from './BossBase';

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

export class BirthdayCake extends BossBase {
  private nextArc = true;

  protected pickAttack(): string {
    const attack = this.nextArc ? 'arc' : 'spread';
    this.nextArc = !this.nextArc;
    return attack;
  }

  protected telegraphFor(name: string): TelegraphSpec {
    return name === 'arc'
      ? { label: 'SKITTLES UP!', tint: 0xfff0ab }
      : { label: 'SKITTLE SPREAD!', tint: 0xffadc8 };
  }

  protected launchAttack(name: string): number {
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
