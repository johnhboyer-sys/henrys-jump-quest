import Phaser from 'phaser';
import { ENEMY_PROJECTILE, type EnemyDef, type EnemyKind } from '../../config/enemies';
import { ENEMY_POWER_UP, FIREBALL, STAR } from '../../config/game';
import { ENEMY_POWER_UP_POOL, POWERUPS, powerUpAllowed, type EnemyPowerUp } from '../../config/powerups';
import { getMode } from '../../systems/ModeSystem';
import type { EnemySpawn } from '../../config/levels';
import type { Knight } from './Knight';
import type { Gigalith, GigalithSword } from '../bosses/Gigalith';
import type { Player } from '../Player';
import type { ProjectileOptions } from '../Projectile';

/**
 * What an enemy is allowed to ask of the world. Keeps enemies from importing
 * the scene, which would be a circular import.
 */
export interface EnemyWorld {
  hasGroundAhead(enemy: Enemy): boolean;
  strikeWithKnightSword(knight: Knight): void;
  shoot(x: number, y: number, opts: ProjectileOptions): void;
  /**
   * Drop a minion into the fight at this x, on the floor. `galactic` defaults
   * to true, so the Galactic Raider's summons are unchanged; a boss that wants
   * an ordinary-strength minion passes `galactic: false`. `owner` tags the
   * minion so a boss can later count or clear its own summons.
   */
  spawnMinion(kind: EnemyKind, x: number, opts?: { galactic?: boolean; owner?: object }): void;
  /** How many live minions were spawned with this owner. */
  countMinionsFor(owner: object): number;
  warnGigalithHelper(owner: Gigalith, kind: EnemyKind, ahead: boolean):
    { warning: Phaser.Tweens.Tween; spawn: () => boolean } | undefined;
  strikeWithGigalithSword(owner: Gigalith, sword: GigalithSword, dir: number): void;
  startSwordRain(owner: Gigalith): void;
  flashBanner(text: string): void;
  startBossRain(owner: object, follow: boolean): void;
  growPlantWalls(x: number): void;
  startLightningStrikes(owner: object): void;
  player: Player;
}

/** How much tougher a boss-summoned galactic minion is than the ordinary one. */
export const ELITE = {
  hpScale: 3,
  /** Original contact damage tuning. */
  touchDamage: 50,
  speedScale: 1.35,
  scale: 1.15,
  tint: 0xb69cff,
} as const;

/**
 * Base for everything that walks or flies and wants to hurt you.
 * Subclasses implement `behave` and nothing else.
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  def: EnemyDef;
  hp: number;
  galacticFrozen = false;
  dir: 1 | -1 = 1;
  stompContactUntil = -Infinity;
  protected leftBound: number;
  protected rightBound: number;
  protected nextAttackAt = 0;
  protected world!: EnemyWorld;

  /** Galactic minions are ordinary enemies wearing the boss's colours. */
  readonly elite: boolean;
  readonly powerUp?: EnemyPowerUp;
  private powerIcon?: Phaser.GameObjects.Image;
  private starFlash?: Phaser.Tweens.Tween;
  private starUntil?: number;
  private nextPowerActionAt = 0;

  get starActive(): boolean {
    return this.starUntil !== undefined && this.scene.time.now < this.starUntil;
  }

  /**
   * True while God Tom is carrying this enemy overhead or it is in flight
   * after being thrown. Suppresses `behave()` (no AI while carried/thrown)
   * without touching `active` — physics and overlaps must keep working on a
   * thrown enemy so it can still hit things and be despawned normally.
   */
  held = false;

  /** Which boss spawned this minion, if any. Lets a boss track its own summons. */
  owner?: object;

  constructor(scene: Phaser.Scene, spawn: EnemySpawn, def: EnemyDef, elite = false,
              powerUpPool = ENEMY_POWER_UP_POOL) {
    super(scene, spawn.x, spawn.y, def.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.elite = elite;
    this.def = elite
      ? {
          ...def,
          hp: def.hp * ELITE.hpScale,
          touchDamage: ELITE.touchDamage,
          speed: def.speed * ELITE.speedScale,
        }
      : def;
    def = this.def;
    this.hp = def.hp;
    this.leftBound = spawn.left ?? spawn.x - 120;
    this.rightBound = spawn.right ?? spawn.x + 120;
    this.dir = Math.random() < 0.5 ? -1 : 1;

    this.setOrigin(0.5, 1);
    this.setDepth(12);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(def.bodyWidth, def.bodyHeight);
    body.setOffset((this.width - def.bodyWidth) / 2, this.height - def.bodyHeight);
    body.setAllowGravity(!def.flies);
    if (def.flies) body.setImmovable(false);

    if (elite) {
      this.setTint(ELITE.tint);
      this.setScale(ELITE.scale);
    }

    if (!elite && !spawn.gigalithHelper && Math.random() < ENEMY_POWER_UP.chance) {
      const pool = powerUpPool.filter((kind) => powerUpAllowed(kind, getMode()));
      this.powerUp = Phaser.Utils.Array.GetRandom(pool);
      this.powerIcon = scene.add.image(this.x, this.y, POWERUPS[this.powerUp].texture)
        .setDepth(this.depth + 1).setScale(0.5); // placeholder: not Henry's number
    }

    // Stagger first attacks so a cluster of enemies doesn't fire in lockstep.
    this.nextAttackAt = scene.time.now + Math.random() * def.attackCooldownMs;
  }

  attach(world: EnemyWorld): this {
    this.world = world;
    return this;
  }

  /** Distance to the player, ignoring height. */
  protected horizontalDistance(): number {
    return Math.abs(this.world.player.x - this.x);
  }

  /** Roughly on the same level — stops ground enemies sniping across storeys. */
  protected roughlyLevel(tolerance = 140): boolean {
    return Math.abs(this.world.player.y - this.y) < tolerance;
  }

  protected canSeePlayer(): boolean {
    return (
      this.world.player.isAlive &&
      this.horizontalDistance() < this.def.aggroRange &&
      this.roughlyLevel()
    );
  }

  protected patrol(speed = this.def.speed): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.x <= this.leftBound) this.dir = 1;
    if (this.x >= this.rightBound) this.dir = -1;
    // Walked into a wall? Turn round.
    if (body.blocked.left) this.dir = 1;
    if (body.blocked.right) this.dir = -1;
    body.setVelocityX(speed * this.dir);
    this.setFlipX(this.dir === -1);
  }

  protected ready(time: number): boolean {
    return time >= this.nextAttackAt;
  }

  protected resetCooldown(time: number, jitter = 400): void {
    this.nextAttackAt = time + this.def.attackCooldownMs + Math.random() * jitter;
  }

  /** Returns true if this hit killed it. */
  hit(amount: number): boolean {
    this.hp -= amount;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (!this.active) return;
      this.clearTint();
      if (this.elite) this.setTint(ELITE.tint);
    });
    return this.hp <= 0;
  }

  despawn(): void {
    this.starFlash?.stop();
    this.powerIcon?.destroy();
    this.destroy();
  }

  /** Squash-and-vanish death. */
  die(): void {
    this.starFlash?.stop();
    this.powerIcon?.destroy();
    this.powerIcon = undefined;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    this.setActive(false);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.15,
      scaleX: 1.3,
      alpha: 0,
      duration: 220,
      onComplete: () => this.destroy(),
    });
  }

  /**
   * Called by the scene when it un-pauses, with how long the pause lasted.
   * `nextAttackAt` is an absolute timestamp against the scene clock, which
   * keeps ticking through a pause — push it forward by the same amount so a
   * cooldown resumes with the time it had left. A subclass with its own
   * `...Until`/`...At` fields overrides this and calls super first.
   */
  shiftTimers(ms: number): void {
    this.stompContactUntil += ms;
    this.nextAttackAt += ms;
    this.nextPowerActionAt += ms;
    if (this.starUntil !== undefined) this.starUntil += ms;
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.active || !this.world || this.scene.time.paused) return;
    if (this.powerIcon) {
      this.powerIcon.setPosition(this.x, this.y - this.def.bodyHeight - this.powerIcon.displayHeight / 2);
    }
    if (this.galacticFrozen) return;
    if (this.powerUp === 'star' && this.starUntil === undefined && this.world.player.isAlive &&
        this.horizontalDistance() <= this.scene.cameras.main.width) {
      this.starUntil = this.scene.time.now + STAR.durationMs;
      this.starFlash = this.scene.tweens.add({
        targets: this,
        alpha: 0.25, // placeholder: not Henry's number
        duration: ENEMY_POWER_UP.starFlashMs,
        yoyo: true,
        repeat: Math.floor(STAR.durationMs / (2 * ENEMY_POWER_UP.starFlashMs)) - 1,
        onComplete: () => { this.starFlash = undefined; },
      });
    }
    if (this.held) return;
    this.behave(time);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.powerUp === 'cloud' && !this.def.flies && body.blocked.down &&
        (body.velocity.y < 0 || time >= this.nextPowerActionAt)) {
      body.setVelocityY(Math.min(body.velocity.y, ENEMY_POWER_UP.cloudHopVelocity));
      this.nextPowerActionAt = time + ENEMY_POWER_UP.cloudHopCooldownMs;
    }
    if (this.powerUp === 'fireball' && time >= this.nextPowerActionAt && this.world.player.isAlive &&
        this.horizontalDistance() < ENEMY_POWER_UP.fireRange && this.roughlyLevel()) {
      const player = this.world.player;
      const muzzleY = this.y - this.def.bodyHeight / 2;
      const angle = Phaser.Math.Angle.Between(this.x, muzzleY, player.x, player.y - player.height / 2);
      const fire = ENEMY_PROJECTILE.fire;
      this.world.shoot(this.x, muzzleY, {
        texture: fire.texture,
        damage: fire.damage,
        vx: Math.cos(angle) * fire.speed,
        vy: Math.sin(angle) * fire.speed,
        bossShot: this.owner !== undefined,
        lifetimeMs: FIREBALL.lifetimeMs,
      });
      this.nextPowerActionAt = time + ENEMY_POWER_UP.fireCooldownMs;
    }
  }

  protected abstract behave(time: number): void;
}
