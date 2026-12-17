import Phaser from 'phaser';
import { GIGALITH_ATTACKS, type BossDef } from '../../config/bosses';
import { ENEMIES, MINION_WARNING_MS, type EnemyKind } from '../../config/enemies';
import { play } from '../../systems/SoundSystem';
import type { EnemyWorld } from '../enemies/Enemy';
import { BossBase, type TelegraphSpec } from './BossBase';

const SWORDS = ['gray', 'blue', 'red'] as const;
export type GigalithSword = typeof SWORDS[number];
const WARNINGS: Record<GigalithSword, TelegraphSpec> = {
  gray: { label: 'GRAY SWORD! GET BACK!', tint: 0xc5cfda },
  blue: { label: 'BLUE SWORD! FREEZE!', tint: 0x74caff },
  red: { label: 'RED SWORD! FIRE CLOUD!', tint: 0xff785c },
};
const HELPERS = Object.keys(ENEMIES) as EnemyKind[];
const HELPERS_WITHOUT_WATER_GUY = HELPERS.filter((kind) => kind !== 'waterGuy');

export class Gigalith extends BossBase {
  stompContactUntil = -Infinity;
  private nextSword = 0;
  private helperAt?: number;
  private pendingHelper?: ReturnType<EnemyWorld['warnGigalithHelper']>;
  private helperAhead = true;
  private rainAt?: number;
  private readonly blade: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, def: BossDef, x: number, feetY: number) {
    super(scene, def, x, feetY);
    this.blade = scene.add.image(x, feetY, 'knight-sword-gray')
      .setOrigin(0.5, 0.78).setScale(2.6).setDepth(this.depth + 1); // placeholder: not Henry's number
    this.once('destroy', () => this.blade.destroy());
    this.poseSword();
  }

  protected override get stompHurts(): boolean { return !this.enraged; }

  startHelpers(): void {
    this.helperAt = this.scene.time.now + GIGALITH_ATTACKS.helperDelayMs;
  }

  protected override onEnrage(): void {
    if (this.hp <= 0) return;
    this.rainAt = this.scene.time.now + GIGALITH_ATTACKS.rainIntervalMs;
    this.scene.cameras.main.flash(300, 210, 225, 255, true); // placeholder: not Henry's number
    this.world.flashBanner('POWER-UPS ONLY!\nWATCH FOR SWORD RAIN!');
    play('roar');
  }

  override shiftTimers(ms: number): void {
    super.shiftTimers(ms);
    this.stompContactUntil += ms;
    if (this.helperAt !== undefined) this.helperAt += ms;
    if (this.rainAt !== undefined) this.rainAt += ms;
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.active || !this.world || this.scene.time.paused) return;
    const warning = this.pendingHelper?.warning;
    if (this.galacticFrozen) {
      if (warning && !warning.isPaused()) warning.pause();
      return;
    }
    if (warning?.isPaused()) warning.resume();
    this.poseSword();

    const player = this.world.player;
    if (!player.isAlive) return;

    if (this.world.countMinionsFor(this) === 0) {
      this.helperAt ??= time + GIGALITH_ATTACKS.helperDelayMs;
      if (this.pendingHelper && time >= this.helperAt) {
        if (this.pendingHelper.spawn()) {
          this.helperAhead = !this.helperAhead;
          this.helperAt = undefined;
        }
        this.pendingHelper = undefined;
      }
      if (this.helperAt !== undefined && !this.pendingHelper && time >= this.helperAt - MINION_WARNING_MS) {
        const pool = player.skin === 'primrose' ? HELPERS : HELPERS_WITHOUT_WATER_GUY;
        this.pendingHelper = this.world.warnGigalithHelper(this, Phaser.Utils.Array.GetRandom(pool), this.helperAhead);
        this.helperAt = time + MINION_WARNING_MS;
      }
    }

    if (this.rainAt !== undefined && time >= Math.max(this.rainAt, player.swordRainGraceUntil + GIGALITH_ATTACKS.rainGraceMs)) {
      this.rainAt = time + GIGALITH_ATTACKS.rainIntervalMs;
      this.world.startSwordRain(this);
    }
  }

  protected override advance(): void {
    super.advance();
    // Keep walking if there is nobody within reach of the next melee swing.
    if (SWORDS[this.nextSword] !== 'red' && Math.abs(this.world.player.x - this.x) > GIGALITH_ATTACKS.swordReach) {
      this.nextAttackAt = Math.max(this.nextAttackAt, this.scene.time.now + 1);
    }
  }

  protected pickAttack(): GigalithSword {
    const sword = SWORDS[this.nextSword];
    this.nextSword = (this.nextSword + 1) % SWORDS.length;
    this.blade.setTexture(`knight-sword-${sword}`);
    play('roar');
    return sword;
  }

  protected telegraphFor(name: string): TelegraphSpec {
    return WARNINGS[name as GigalithSword];
  }

  protected launchAttack(name: string): number {
    this.world.strikeWithGigalithSword(this, name as GigalithSword, this.flipX ? -1 : 1);
    return GIGALITH_ATTACKS.swingMs;
  }

  private poseSword(): void {
    const dir = this.flipX ? -1 : 1;
    // placeholder: not Henry's number (hand offsets and sword angles)
    const angle = this.mode === 'telegraph' ? -55 : this.mode === 'attack' ? 85 : 15;
    this.blade.setPosition(this.x + dir * 62, this.y - 66).setAngle(dir * angle);
  }

  override defeat(onDone: () => void): void {
    this.blade.setVisible(false);
    super.defeat(onDone);
  }
}
