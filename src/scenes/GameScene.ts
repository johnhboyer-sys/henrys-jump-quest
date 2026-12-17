import Phaser from 'phaser';
import {
  PHYSICS,
  PLAYER,
  FIREBALL,
  BLUE_HEART,
  ENEMY_POWER_UP,
  SCORE,
  VIEW,
  LIVES,
  SAFE_GROUND_SAMPLE_MS,
  COIN_REWARD,
  KITTY_SUIT,
  GOD_TOM,
  MOO_MOO,
} from '../config/game';
import { DEATH_Y, FLOOR_Y, getLevel, LEVELS, type CoinDef, type EnemySpawn, type LevelDef, type PlatformDef } from '../config/levels';
import {
  GALACTIC, GALACTIC_CHOICES, powerUpAllowed, POWERUPS, type GalacticChoice, type GalacticColour, type PowerUpKind,
} from '../config/powerups';
import { BOUGHT_FORM_MS } from '../config/shop';
import { BOSSES, GIGALITH_ATTACKS, type BossDef } from '../config/bosses';
import { nearlyImpossible, nearlyImpossibleBoss } from '../config/hardMode';
import { BIRTHDAY, birthdayLevel, cakeCoin, cakeReturnSpot, type BirthdayRun } from '../config/birthday';
import { addBirthdayHat } from './ExpansionArt';
import { mooMooArena, weakenHoleBoss } from '../config/mooMoo';
import { getMode } from '../systems/ModeSystem';
import { clearTouchTaps, resetTouchInput, touchInput } from '../systems/TouchInput';

import { Player, type SkinId } from '../entities/Player';
import { Projectile, type ProjectileOptions } from '../entities/Projectile';
import { Coin, PowerUpPickup } from '../entities/Collectible';
import { QuestionBlock } from '../entities/QuestionBlock';
import { IcicleTrap } from '../entities/IcicleTrap';
import { Checkpoint, GoalFlag } from '../entities/Flag';
import { MooMooHole } from '../entities/Hole';
import { createBoss, Gigalith, type BossBase, type HitSource } from '../entities/bosses';
import type { GigalithSword } from '../entities/bosses/Gigalith';
import { createEnemies, Enemy, Knight, type EnemyWorld } from '../entities/enemies';
import { ENEMIES, KNIGHT_SWORD, MINION_WARNING_MS, WOLF_PAIR_OFFSET, type EnemyKind } from '../config/enemies';
import { buildBackdrop } from '../systems/Backdrop';
import { SKINS, RAIDER_SWORD_FRACTION, PRIMROSE_SHOT_DAMAGE, isGodSkin, type AttackKind } from '../config/skins';
import {
  recordLevelClear,
  loadSave,
  bankOneUp,
  bankBirthdayCoins,
  wearsBirthdayHat,
  penaliseRunOut,
  spendOneUp,
  availableSkins,
  setSkin,
} from '../systems/SaveSystem';
import { play } from '../systems/SoundSystem';

interface GameSceneData {
  levelId?: number;
  /** Set for a Moo Moo Hole rematch: which boss, weaker than usual. `levelId`
   * doubles as the normal level to return to when the fight ends. */
  holeBossId?: string;
  /** Set when returning from a WON hole fight: spawn 200px before the goal
   * instead of at the level's own start, so touching it clears the level. */
  spawnNearGoal?: boolean;
  returningFromHole?: boolean;
  /** Undefined on fresh entry, null after a roll with no cake. */
  cakeSpot?: CoinDef | null;
  birthday?: BirthdayRun;
  returningFromBirthday?: boolean;
}

/** No more than this many ordinary enemies (minions included) alive at once. */
const MINION_CAP = 8;

export class GameScene extends Phaser.Scene implements EnemyWorld {
  player!: Player;
  private level!: LevelDef;

  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private enemies!: Phaser.Physics.Arcade.Group;
  private playerShots!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  /** Shellcracker's backside fire. Its own group so it can never hit a boss. */
  private backfireShots!: Phaser.Physics.Arcade.Group;
  private coins!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private blocks!: Phaser.Physics.Arcade.StaticGroup;
  private spikes!: Phaser.Physics.Arcade.Group;
  private traps: IcicleTrap[] = [];
  private checkpoints: Checkpoint[] = [];
  private goal?: GoalFlag;
  private boss?: BossBase;
  private bossAwake = false;
  private rainShadows = new Set<Phaser.GameObjects.Ellipse>();
  private primroseNext: 'lightning' | 'fire' = 'lightning';

  private iceSurfaces = new Set<Phaser.GameObjects.GameObject>();
  private touchingIce = false;

  /** Set when this run is a Moo Moo Hole rematch rather than a real level. */
  private isHoleFight = false;
  private birthday?: BirthdayRun;
  private returningFromBirthday = false;
  private returningFromHole = false;
  private cakeSpot: CoinDef | null | undefined;
  private birthdayCake?: Phaser.Physics.Arcade.Image;
  /** The normal level to return to once a hole fight ends, win or lose. */
  private originLevelId = 1;
  /** True while the hole's boss picker is open, so ESC does not also toggle pause. */
  private holeOpen = false;
  private hole?: MooMooHole;
  private standingOnHole = false;

  /** God Tom: the ordinary enemy currently held overhead, if any. */
  private carriedEnemy?: Enemy;
  /** God Tom: enemies in flight, each with the time it despawns by itself. */
  private thrownEnemies = new Map<Enemy, number>();

  private keys!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
  };

  private score = 0;
  private coinsTaken = 0;
  private deaths = 0;
  private livesLeft: number = LIVES.perAttempt;
  private bankedOneUps = 0;
  private respawnPoint = { x: 0, y: 0 };
  /** Where the player last stood safely. Never rewinds further than here. */
  private safeGround = { x: 0, y: 0 };
  private safeGroundSampledAt = 0;
  private finished = false;
  private galacticPicker: 'star' | 'mushroom' | null = null;
  private galacticHp = 0;
  private galacticHealthTimer?: Phaser.Time.TimerEvent;
  private galacticFreezes = new Map<Enemy | BossBase, { aura: Phaser.GameObjects.Image; thaw: () => void }>();
  private paused = false;
  private pausedAt = 0;
  private bossContactAt = 0;
  private plantWalls?: Phaser.Physics.Arcade.StaticGroup;
  private wallPieces: { parts: Phaser.GameObjects.Rectangle[]; hp: number }[] = [];
  private lastImmuneAt = 0;

  constructor() {
    super('Game');
  }

  init(data: GameSceneData): void {
    this.originLevelId = data.levelId ?? 1;
    this.isHoleFight = !!data.holeBossId;
    this.birthday = data.birthday;
    this.returningFromBirthday = !!data.returningFromBirthday;
    this.returningFromHole = !!data.returningFromHole;
    this.cakeSpot = data.cakeSpot;
    this.birthdayCake = undefined;

    let level = this.birthday ? birthdayLevel(this.birthday.stage)
      : this.isHoleFight ? mooMooArena(data.holeBossId!) : getLevel(this.originLevelId);
    // Nearly Impossible's level changes never touch the hole's own arena —
    // section C spells out its own (weaker) boss-HP rule instead.
    if (!this.birthday && !this.isHoleFight && getMode() === 'nearlyImpossible') level = nearlyImpossible(level);
    // Always work from a copy — LEVELS' entries are shared, mutable-in-place
    // config, and spawnNearGoal below needs to move the start point.
    level = { ...level, playerStart: { ...level.playerStart } };
    if (this.returningFromBirthday && this.cakeSpot) {
      level.playerStart = cakeReturnSpot(level, this.cakeSpot) ?? level.playerStart;
    } else if (!this.isHoleFight && data.spawnNearGoal && level.goal) {
      level.playerStart = { x: level.goal.x - MOO_MOO.returnBeforeGoalPx, y: level.goal.y };
    }
    this.level = level;

    this.score = 0;
    this.coinsTaken = 0;
    this.deaths = 0;
    this.finished = false;
    this.bossAwake = false;
    this.primroseNext = 'lightning';
    this.traps = [];
    this.checkpoints = [];
    this.goal = undefined;
    this.boss = undefined;
    this.paused = false;
    this.galacticPicker = null;
    this.galacticHp = 0;
    this.galacticHealthTimer = undefined;
    this.galacticFreezes.clear();
    // A restart from the pause card (Shift+R) must not carry a frozen clock
    // into the fresh level.
    this.time.paused = false;
    // No touch press survives into a fresh level.
    resetTouchInput();
    this.holeOpen = false;
    this.hole = undefined;
    this.standingOnHole = false;
    this.carriedEnemy = undefined;
    this.thrownEnemies = new Map();
    this.bossContactAt = 0;
    this.iceSurfaces = new Set();
    this.wallPieces = [];
    this.plantWalls = undefined;

    const save = loadSave();
    // A fresh stock of lives per attempt, plus anything banked from a boss.
    this.livesLeft = this.birthday?.lives ?? LIVES.perAttempt + save.oneUps;
    this.bankedOneUps = save.oneUps;
  }

  create(): void {
    const level = this.level;

    this.physics.world.gravity.y = PHYSICS.gravity;
    this.physics.world.setBounds(0, -400, level.worldWidth, 2000);

    buildBackdrop(this, level);
    this.buildTerrain(level);

    this.coins = this.physics.add.group({ allowGravity: false });
    this.pickups = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({
      createCallback: (child) => {
        const enemy = child as Enemy;
        // The group applies its gravity defaults when an enemy joins.
        (enemy.body as Phaser.Physics.Arcade.Body).setAllowGravity(!enemy.def.flies);
      },
    });
    this.spikes = this.physics.add.group({ allowGravity: false, immovable: true });
    this.playerShots = this.physics.add.group({ classType: Projectile, runChildUpdate: false });
    this.enemyShots = this.physics.add.group({ classType: Projectile, runChildUpdate: false });
    this.backfireShots = this.physics.add.group({ classType: Projectile, runChildUpdate: false });

    for (const t of level.icicles) this.traps.push(new IcicleTrap(this, t, this.spikes));

    for (const spawn of level.enemies) {
      this.addEnemies(spawn);
    }

    // Player, and where they come back after a fall.
    this.respawnPoint = { ...level.playerStart };
    this.safeGround = { ...level.playerStart };
    const save = loadSave();
    const avail = availableSkins(save, this.birthday ? this.originLevelId : level.id);
    const startSkin: SkinId = avail.includes(save.skin) ? save.skin : 'tom';
    this.player = new Player(this, level.playerStart.x, level.playerStart.y, startSkin);
    if (this.returningFromBirthday || this.returningFromHole) {
      this.player.grantRespawnGrace();
      this.clearReturnEnemies(level.playerStart);
    }
    if (save.partyHats.length) addBirthdayHat(this.player, () => wearsBirthdayHat(save, this.player.skin));

    let cakeSpot: CoinDef | undefined;
    if (!this.isHoleFight && !this.birthday && !this.returningFromBirthday) {
      if (this.cakeSpot === undefined) {
        const forceCake = new URLSearchParams(window.location.search).get('cake') === '1';
        this.cakeSpot = cakeCoin(level, startSkin, forceCake) ?? null;
      }
      cakeSpot = level.coins.find((coin) => coin.x === this.cakeSpot?.x && coin.y === this.cakeSpot.y);
    }
    for (const coin of level.coins) {
      if (coin !== cakeSpot) this.coins.add(new Coin(this, coin.x, coin.y));
    }
    if (cakeSpot) {
      // placeholder: not Henry's number (use the coin's draw depth)
      this.birthdayCake = this.physics.add.staticImage(cakeSpot.x, cakeSpot.y, 'birthday-cake')
        .setDepth(8).setVisible(startSkin === 'tom');
      this.physics.add.overlap(this.player, this.birthdayCake, () => this.enterBirthday());
    }
    if (this.isHoleFight && level.boss && BOSSES[level.boss.id]?.primroseOnly && avail.includes('primrose')) {
      this.player.setSkin('primrose');
    }
    if (!this.isHoleFight && level.id >= 12 && level.id <= 16 && this.player.skin !== 'primrose' && avail.includes('primrose')) {
      this.time.delayedCall(450, () => this.flashBanner('PRIMROSE: LIGHTNING + FIRE\nESC: SWITCH SKINS')); // placeholder: not Henry's number
    }
    // Transformations never survive a level change on their own. What carries
    // in is the level's starting power-up (or one bought in the shop, which
    // takes its place) and any Star or Mushroom bought to last whole levels.
    this.player.clearForm();
    const held = this.birthday ? level.startingPowerUp : save.nextHeld ?? level.startingPowerUp;
    if (held && powerUpAllowed(held, getMode())) this.player.give(held);
    if (getMode() === 'normal') {
      this.player.boughtForm = save.mushroomLevels > 0 ? 'mushroom' : save.starLevels > 0 ? 'star' : null;
    }
    if (this.player.boughtForm) this.player.transform(this.player.boughtForm, BOUGHT_FORM_MS);

    for (const cp of level.checkpoints) this.checkpoints.push(new Checkpoint(this, cp.x, cp.y));
    if (level.goal) this.goal = new GoalFlag(this, level.goal.x, level.goal.y);

    // Moo Moo Hole: at the start of a normal level you have already beaten (in
    // this mode's save), never in a boss one. John: it is a shortcut through a
    // level you have done before, not a way past a new one.
    if (!this.birthday && !this.isHoleFight && !level.boss && save.clearedLevel >= level.id) {
      const startX = this.returningFromBirthday ? getLevel(this.originLevelId).playerStart.x : level.playerStart.x;
      this.hole = new MooMooHole(this, startX + MOO_MOO.holeOffsetX, FLOOR_Y);
    }

    if (level.boss) {
      const base: BossDef = BOSSES[level.boss.id];
      const bossDef = this.isHoleFight
        ? weakenHoleBoss(base, getMode())
        : getMode() === 'nearlyImpossible'
          ? nearlyImpossibleBoss(base)
          : undefined;
      this.boss = createBoss(this, level.boss.id, level.boss.x, level.boss.y, bossDef).attach(this);
      this.boss.setActive(false);
    }

    this.wireCollisions();
    this.setupInput();
    this.setupCamera(level);

    // The UI scene boots a frame later, so it asks for the HUD once it is
    // listening rather than relying on an emit that would arrive too early.
    this.events.once('ui-ready', () => this.emitHud());
    this.scene.launch('UI', {
      levelName: this.birthday ? level.name : `${level.id}. ${level.name}`,
    });
    this.emitHud();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.rainShadows.clear();
      this.galacticPicker = null;
      this.galacticFreezes.clear();
      this.galacticHealthTimer = undefined;
      this.events.off('ui-ready');
      this.scene.stop('UI');
      // Never leave the hole picker running over a level that has gone.
      this.scene.stop('Hole');
    });
  }

  // -- Building -------------------------------------------------------------

  private buildTerrain(level: LevelDef): void {
    this.solids = this.physics.add.staticGroup();
    this.blocks = this.physics.add.staticGroup();

    for (const def of level.platforms) this.addPlatform(def);

    for (const b of level.blocks) {
      // Arena supplies can refill, except for fixed 1-UPs and galactic blocks.
      const inBossArena = level.boss !== undefined && b.x > level.boss.x - 900;
      const block = new QuestionBlock(this, b.x, b.y, b.contains, inBossArena, inBossArena ? 9000 : undefined);
      this.blocks.add(block);
    }

    // Tiny tunnels: a solid wall from the world's ceiling down to a 44px slot
    // above the floor. Tom (58 tall) cannot fit through; Tiny Guy (36 tall)
    // can. The wall uses the same addPlatform path as everything else.
    const tunnelSlotHeight = 44; // placeholder: not Henry's number
    for (const t of level.tunnels ?? []) {
      this.addPlatform({
        x: t.x,
        y: -400,
        w: t.w,
        h: FLOOR_Y - tunnelSlotHeight + 400,
        kind: 'platform',
      });

      // A sign just before the entrance, at roughly the player's eye height.
      this.add
        .text(t.x - 60, FLOOR_Y - 90, 'TINY GUY\nONLY\n   ↓', {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 4,
          align: 'center',
        })
        .setOrigin(0.5, 1)
        .setDepth(15);
    }
  }

  /** Ground and platforms take the look of the level's theme; ice is always ice. */
  private surfaceTexture(kind: PlatformDef['kind']): string {
    if (kind === 'ice') return 'tile-ice';
    const suffix =
      this.level.theme === 'ice'
        ? '-snow'
        : this.level.theme === 'shore'
          ? '-sand'
          : this.level.theme === 'galactic'
            ? '-star'
            : this.level.theme === 'castle' ? '-stone' : '';
    return (kind === 'ground' ? 'tile-ground' : 'tile-platform') + suffix;
  }

  private addPlatform(def: PlatformDef): void {
    const texture = this.surfaceTexture(def.kind);

    const slab = this.add.tileSprite(def.x, def.y, def.w, def.h, texture).setOrigin(0, 0);
    slab.setDepth(def.kind === 'ground' ? 2 : 3);
    this.solids.add(slab);
    (slab.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();

    if (def.kind === 'ice') this.iceSurfaces.add(slab);
  }

  private wireCollisions(): void {
    this.physics.add.collider(this.player, this.solids, (_p, surface) => {
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down && this.iceSurfaces.has(surface as Phaser.GameObjects.GameObject)) {
        this.touchingIce = true;
      }
    });
    this.physics.add.collider(this.enemies, this.solids);
    if (this.level.boss?.id === 'gardenerShellcracker') {
      this.plantWalls = this.physics.add.staticGroup();
      this.physics.add.collider(this.player, this.plantWalls);
      this.physics.add.overlap(this.playerShots, this.plantWalls, (shot, wall) => this.onShotHitsWall(shot as Projectile, wall as Phaser.GameObjects.Rectangle));
      this.physics.add.overlap(this.backfireShots, this.plantWalls, (shot) => (shot as Projectile).pop());
    }
    this.physics.add.collider(this.enemies, this.blocks);

    this.physics.add.collider(this.player, this.blocks, (_p, b) =>
      this.onBlockHit(b as QuestionBlock),
    );

    this.physics.add.overlap(this.player, this.coins, (_p, c) => this.onCoin(c as Coin));
    this.physics.add.overlap(this.player, this.pickups, (_p, u) =>
      this.onPickup(u as PowerUpPickup),
    );
    this.physics.add.overlap(this.player, this.enemies, (_p, e) =>
      this.onPlayerTouchEnemy(e as Enemy),
    );
    this.physics.add.overlap(this.player, this.spikes, (_player, spike) =>
      this.onIcicle(spike as Phaser.Physics.Arcade.Sprite));
    if (this.boss instanceof Gigalith) {
      this.physics.add.collider(this.enemyShots, this.blocks, (shot) => (shot as Projectile).pop(),
        (shot) => (shot as Projectile).texture.key === 'proj-gigalith-sword');
      this.physics.add.overlap(this.playerShots, this.enemyShots, (heart, sword) => {
        (heart as Projectile).pop();
        (sword as Projectile).pop();
      }, (heart, sword) => !this.finished &&
        (heart as Projectile).element === 'blueHeart' && (sword as Projectile).texture.key === 'proj-gigalith-sword');
    }
    this.physics.add.overlap(this.player, this.enemyShots, (_p, s) =>
      this.onPlayerShot(s as Projectile),
    );

    this.physics.add.overlap(this.playerShots, this.enemies, (s, e) =>
      this.onShotHitsEnemy(s as Projectile, e as Enemy),
    );
    this.physics.add.collider(this.playerShots, this.solids, (s) => {
      const shot = s as Projectile;
      // Player fireballs skip along the ground, then fizzle.
      if (shot.bouncesLeft > 0) shot.bouncesLeft -= 1;
      else shot.pop();
    });
    this.physics.add.collider(this.enemyShots, this.solids, (s) => {
      const shot = s as Projectile;
      if (shot.bouncesLeft > 0) shot.bouncesLeft -= 1;
      else shot.pop();
    }, (s) => !(s as Projectile).motion);

    // Shellcracker's backside fire. Its own group, deliberately never given an
    // overlap against the boss — the brief is explicit that no E attack ever
    // damages one.
    this.physics.add.overlap(this.backfireShots, this.enemies, (s, e) =>
      this.onShotHitsEnemy(s as Projectile, e as Enemy),
    );
    this.physics.add.collider(this.backfireShots, this.solids, (s) => (s as Projectile).pop());

    for (const cp of this.checkpoints) {
      this.physics.add.overlap(this.player, cp, () => this.onCheckpoint(cp));
    }
    if (this.goal) {
      this.physics.add.overlap(this.player, this.goal, () => this.completeLevel());
    }
    if (this.hole) {
      this.physics.add.overlap(this.player, this.hole, () => {
        this.standingOnHole = true;
      });
    }
    if (this.boss) {
      // The Thunder Raider floats; ledges would pen it in instead of letting it follow.
      if (this.boss.def.kind !== 'thunderRaider') this.physics.add.collider(this.boss, this.solids);
      this.physics.add.overlap(this.player, this.boss, () => this.onBossTouch());
      // Boss first: Phaser hands a sprite-vs-group callback the sprite as the
      // first argument regardless of the order they were passed in.
      this.physics.add.overlap(this.boss, this.playerShots, (_b, s) =>
        this.onShotHitsBoss(s as Projectile),
      );
      // God Tom's thrown enemies never hurt a boss — they just fall and die.
      this.physics.add.overlap(this.boss, this.enemies, (_b, e) => this.onThrownHitsBoss(e as Enemy));
    }

    // God Tom's thrown enemies kill any ordinary enemy they hit. A no-op for
    // every other pair, since neither side is ever in `thrownEnemies`.
    this.physics.add.overlap(this.enemies, this.enemies, (a, b) =>
      this.onEnemyEnemyOverlap(a as Enemy, b as Enemy),
    );
  }

  private setupInput(): void {
    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: kb.addKey(K.LEFT),
      right: kb.addKey(K.RIGHT),
      up: kb.addKey(K.UP),
      down: kb.addKey(K.DOWN),
      space: kb.addKey(K.SPACE),
      a: kb.addKey(K.A),
      d: kb.addKey(K.D),
      w: kb.addKey(K.W),
      s: kb.addKey(K.S),
      e: kb.addKey(K.E),
    };
    // Stop the arrow keys scrolling the page behind the canvas.
    kb.addCapture([K.LEFT, K.RIGHT, K.UP, K.DOWN, K.SPACE]);

    // ESC opens a pause menu rather than dumping you straight out, and restart
    // needs Shift. Both used to be one stray keypress away from wiping a run —
    // R sits right next to the WASD keys.
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-R', (ev: KeyboardEvent) => {
      if (!ev.shiftKey || ev.ctrlKey || ev.metaKey) return;
      this.restartLevel();
    });
  }

  /** Public: the UI's on-screen Pause button, going through the exact same
   * path as ESC. Does nothing if already paused (or if that would refuse). */
  requestPause(): void {
    if (!this.paused) this.togglePause();
  }

  /** Public: the pause card's RESUME button. */
  requestResume(): void {
    if (this.paused) this.togglePause();
  }

  /** Public: the pause card's RESTART button (and Shift+R). Refused while the
   * hole picker is open, same as the keyboard shortcut. */
  restartLevel(): void {
    // Not while the hole picker is open: it is a separate scene on top, and a
    // restart underneath it would leave the picker running.
    if (this.holeOpen) return;
    if (this.birthday && this.finished) return;
    if (this.isHoleFight) {
      this.returnFromHole(false);
      return;
    }
    this.scene.restart({
      levelId: this.originLevelId,
      birthday: this.birthday,
      cakeSpot: this.returningFromBirthday ? null : this.cakeSpot,
    });
  }

  /**
   * Freeze the world and show the pause card; press again to carry on.
   *
   * Pausing the physics world stops anything moving, but sprites' own
   * `preUpdate` (bosses' attack state machines, enemies' AI, the player's
   * form/status expiry) is driven by the scene's update list, not physics —
   * it keeps running unless told to stop. So every one of them checks
   * `scene.time.paused` and bails out early, and pausing `this.time` here
   * also freezes every `delayedCall` (minion warnings, boss telegraphs,
   * refills) for free, since Phaser's Clock only advances its timers while
   * unpaused.
   *
   * What `this.time` does NOT freeze is `scene.time.now` itself — Phaser
   * keeps that ticking against the real clock even while paused, since it is
   * also the game's frame timestamp. That is exactly why every hand-rolled
   * `...Until`/`...At` field (compared against `time.now`) needs shifting
   * forward by the paused duration on resume — otherwise a telegraph or
   * cooldown that still had time left would find itself already expired.
   */
  private togglePause(): void {
    if (this.finished || this.holeOpen || this.galacticPicker) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.pausedAt = this.time.now;
      this.physics.world.pause();
      this.time.paused = true;
      // Tweens too: an enemy's attack can hang off a tween's onComplete (the
      // mushroom's squash tell fires its spore), and tweens ignore the clock.
      this.tweens.pauseAll();
      this.events.emit('pause', { levelName: this.level.name, levelId: this.birthday ? this.originLevelId : this.level.id });
    } else {
      const pausedMs = Math.max(0, this.time.now - this.pausedAt);
      this.time.paused = false;
      this.tweens.resumeAll();
      this.physics.world.resume();
      this.shiftAllTimers(pausedMs);
      this.events.emit('resume');
    }
  }

  private openGalacticPicker(form: 'star' | 'mushroom'): void {
    this.galacticPicker = form;
    this.paused = true;
    this.pausedAt = this.time.now;
    this.physics.world.pause();
    this.time.paused = true;
    this.tweens.pauseAll();
    this.events.emit('galacticPicker', form);
  }

  chooseGalacticPower(kind: GalacticChoice): void {
    const form = this.galacticPicker;
    if (!form || !GALACTIC_CHOICES.includes(kind)) return;
    this.galacticPicker = null;
    this.paused = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.physics.world.resume();
    this.shiftAllTimers(Math.max(0, this.time.now - this.pausedAt));
    this.player.transform(form, form === 'star' ? GALACTIC.starMs : GALACTIC.mushroomMs, true);
    this.score += form === 'star' ? SCORE.starPickup : SCORE.mushroomPickup;
    if (kind === 'galacticOneup') this.addGalacticLives();
    else this.player.give(kind);
    this.events.emit('galacticPickerClose');
    this.emitHud();
  }

  private addGalacticLives(): void {
    this.livesLeft += GALACTIC.oneUpLives;
    if (!this.birthday) this.bankedOneUps = bankOneUp(GALACTIC.oneUpLives).oneUps;
    this.score += SCORE.oneUp;
    this.flashBanner('GALACTIC 1-UP!');
  }

  private enterBirthday(): void {
    if (!this.cakeSpot || this.finished || this.paused || !this.player.isAlive || this.player.skin !== 'tom') return;
    this.finished = true;
    play('power');
    this.scene.start('Birthday', {
      card: 'greeting', levelId: this.originLevelId, lives: this.livesLeft, cakeSpot: this.cakeSpot,
    });
  }

  private bankBirthdayRun(): void {
    if (!this.birthday) return;
    bankBirthdayCoins(this.birthday.coins + this.coinsTaken);
    this.birthday = undefined;
  }

  // -- Moo Moo Cow Mom Hole ---------------------------------------------------

  /**
   * Down Arrow while standing on the hole: freeze the world and open the
   * picker. Frozen the same way as the pause card (see togglePause), so no
   * enemy or boss acts while the kid is choosing.
   */
  private openHole(): void {
    if (this.finished || this.paused) return;
    this.holeOpen = true;
    this.paused = true;
    this.pausedAt = this.time.now;
    this.physics.world.pause();
    this.time.paused = true;
    this.tweens.pauseAll();
    this.events.emit('holeOpen');
    this.scene.launch('Hole', { originLevelId: this.level.id });
    this.scene.bringToTop('Hole');
  }

  /** Called by HoleScene when the player climbs back out (ESC, or nothing beaten yet). */
  resumeFromHole(): void {
    const pausedMs = Math.max(0, this.time.now - this.pausedAt);
    this.holeOpen = false;
    this.paused = false;
    this.time.paused = false;
    this.tweens.resumeAll();
    this.physics.world.resume();
    this.shiftAllTimers(pausedMs);
    this.events.emit('holeClose');
  }

  /** Called by HoleScene once a boss is picked. Rebuilds the scene as the arena fight. */
  startHoleFight(bossId: string): void {
    this.time.paused = false;
    this.scene.stop('Hole');
    this.scene.start('Game', {
      levelId: this.originLevelId,
      holeBossId: bossId,
      cakeSpot: this.returningFromBirthday ? null : this.cakeSpot,
    });
  }

  returnFromHole(won: boolean): void {
    this.scene.start('Game', {
      levelId: this.originLevelId,
      returningFromHole: true,
      spawnNearGoal: won,
      cakeSpot: this.returningFromBirthday ? null : this.cakeSpot,
    });
  }

  private clearReturnEnemies(spot: CoinDef): void {
    const radius = 150; // placeholder: not Henry's number
    for (const enemy of [...this.enemies.getChildren()] as Enemy[]) {
      const body = enemy.body as Phaser.Physics.Arcade.Body;
      body.updateFromGameObject();
      const x = Phaser.Math.Clamp(spot.x, body.left, body.right);
      const y = Phaser.Math.Clamp(spot.y, body.top, body.bottom);
      if (Phaser.Math.Distance.Between(spot.x, spot.y, x, y) <= radius) enemy.despawn();
    }
  }

  /** Pushes every absolute timestamp still ticking against the scene clock
   * forward by however long the pause lasted. See togglePause. */
  private shiftAllTimers(ms: number): void {
    if (ms <= 0) return;
    this.player.shiftTimers(ms);
    // The star/mushroom boss-contact cooldown, or a pause would hand out a free hit.
    this.bossContactAt += ms;
    this.boss?.shiftTimers(ms);
    for (const obj of this.enemies.getChildren()) (obj as Enemy).shiftTimers(ms);
    for (const obj of this.playerShots.getChildren()) (obj as Projectile).shiftTimers(ms);
    for (const obj of this.enemyShots.getChildren()) (obj as Projectile).shiftTimers(ms);
    for (const obj of this.backfireShots.getChildren()) (obj as Projectile).shiftTimers(ms);
    // God Tom's thrown enemies vanish at an absolute time too.
    for (const [enemy, dieAt] of this.thrownEnemies) this.thrownEnemies.set(enemy, dieAt + ms);
  }

  /** Called by the pause card when the player chooses to leave. */
  quitToMenu(): void {
    this.bankBirthdayRun();
    this.time.paused = false;
    this.physics.world.resume();
    this.scene.stop('UI');
    this.scene.start('Menu');
  }

  /**
   * Called by the pause card (behind SKINS_CONFIG.switchMidLevel) when the
   * player picks a numbered skin. Refuses if the new body would not fit where
   * the player is currently standing.
   */
  trySwitchSkin(skinId: SkinId): { ok: boolean; reason?: string } {
    const save = loadSave();
    if (!availableSkins(save, this.birthday ? this.originLevelId : this.level.id).includes(skinId)) {
      return { ok: false, reason: "You don't have that skin." };
    }
    // Picking the skin you already wear changes nothing — and must not make
    // God Tom put down what he is carrying.
    if (skinId === this.player.skin) return { ok: true };
    if (!this.bodyFits(skinId, this.player.x, this.player.y)) {
      return { ok: false, reason: "That skin won't fit here!" };
    }
    // Only God Tom can hold or throw an enemy, so a switch puts it down.
    this.dropCarriedEnemy();
    this.player.setSkin(skinId);
    this.birthdayCake?.setVisible(skinId === 'tom');
    setSkin(skinId);
    this.emitHud();
    return { ok: true };
  }

  /**
   * Would `skin`'s body overlap a solid standing at (x, feetY)? Shared by the
   * pause-card skin switch and by `respawn`, so a respawn spot is judged the
   * same way a mid-level switch is.
   *
   * overlapRect treats a body merely touching a surface as overlapping it —
   * and standing still, your feet always touch the ground you're on. Inset
   * the probe by a couple of px so resting on the floor doesn't self-refuse;
   * a real low ceiling or wall still overlaps well inside that margin.
   */
  private bodyFits(skin: SkinId, x: number, feetY: number): boolean {
    const def = SKINS[skin];
    const pad = 3;
    const blocked = this.physics.overlapRect(
      x - def.bodyW / 2 + pad,
      feetY - def.bodyH + pad,
      Math.max(1, def.bodyW - pad * 2),
      Math.max(1, def.bodyH - pad * 2),
      false,
      true,
    );
    return blocked.length === 0;
  }

  private setupCamera(level: LevelDef): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, level.worldWidth, VIEW.height);
    cam.startFollow(this.player, true, 0.12, 0.16);
    cam.setDeadzone(180, 140);
    cam.setFollowOffset(0, 40);
  }

  // -- EnemyWorld -----------------------------------------------------------

  hasGroundAhead(enemy: Enemy): boolean {
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const probe = 4; // placeholder: not Henry's number
    const x = body.center.x + (body.halfWidth + probe) * enemy.dir;
    return this.physics.overlapRect(x, body.bottom, probe, probe, false, true)
      .some(({ gameObject }) => this.solids.contains(gameObject) || this.blocks.contains(gameObject));
  }

  strikeWithKnightSword(knight: Knight): void {
    this.strikeWithSword(knight, knight.sword, knight.dir, knight.owner !== undefined,
      knight.def.aggroRange, KNIGHT_SWORD.verticalReach);
  }

  strikeWithGigalithSword(owner: Gigalith, sword: GigalithSword, dir: number): void {
    this.strikeWithSword(owner, sword, dir, true, GIGALITH_ATTACKS.swordReach, GIGALITH_ATTACKS.swordHeight);
  }

  private strikeWithSword(wielder: Knight | Gigalith, sword: Knight['sword'], dir: number,
                          bossDamage: boolean, reach: number, verticalReach: number): void {
    if (this.finished || !this.player.isAlive) return;

    const ahead = (this.player.x - wielder.x) * dir;
    if (sword === 'red') {
      const hasCloud = this.enemyShots.getChildren().some((obj) => {
        const shot = obj as Projectile;
        return shot.active && shot.motion?.kind === 'fireCloud' && shot.motion.owner === wielder;
      });
      if (hasCloud) return;
      this.shoot(wielder.x, wielder.y - wielder.def.bodyHeight / 2, {
        texture: 'proj-knight-cloud',
        damage: wielder.def.touchDamage,
        vx: KNIGHT_SWORD.cloudSpeed * dir,
        vy: 0,
        motion: { kind: 'fireCloud', owner: wielder, target: this.player, speed: KNIGHT_SWORD.cloudSpeed },
        lifetimeMs: KNIGHT_SWORD.cloudLifetimeMs,
        bossShot: bossDamage,
      });
    } else if (ahead >= -wielder.def.bodyWidth / 2 && ahead <= reach &&
               Math.abs(this.player.y - wielder.y) < verticalReach) {
      if (sword === 'blue') {
        if (this.player.canTakeHit(bossDamage)) this.player.freeze(KNIGHT_SWORD.freezeMs);
      } else {
        this.hitPlayer(wielder.def.touchDamage, wielder.x, bossDamage, sword === 'super');
      }
    }
  }

  warnGigalithHelper(owner: Gigalith, kind: EnemyKind, ahead: boolean): ReturnType<EnemyWorld['warnGigalithHelper']> {
    const { helperOffset, helperPatrol, helperFlightY } = GIGALITH_ATTACKS;
    const { bodyWidth, bodyHeight, flies } = ENEMIES[kind];
    const side = ahead ? this.player.facing : -this.player.facing;
    const halfWidth = bodyWidth / 2 + (kind === 'wolf' ? WOLF_PAIR_OFFSET : 0);
    const maxX = this.level.worldWidth - halfWidth;
    const y = flies ? helperFlightY : FLOOR_Y;
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const pastPlayer = (x: number) => side === 1 ? x - halfWidth > playerBody.right : x + halfWidth < playerBody.left;
    const clear = (x: number) => this.physics.overlapRect(x - halfWidth, y - bodyHeight,
      halfWidth * 2, bodyHeight, false, true).every((body) => body.top >= y);

    // Search inward from the preferred point if it is outside the arena or blocked.
    for (let x = Phaser.Math.Clamp(this.player.x + side * helperOffset, halfWidth, maxX);
      x >= halfWidth && x <= maxX && pastPlayer(x); x -= side) {
      if (!clear(x)) continue;
      const warning = this.flashMinionWarning(x);
      const spawn = () => {
        if (this.finished || !pastPlayer(x) || !clear(x) ||
            (kind === 'waterGuy' && this.player.skin !== 'primrose')) return false;
        this.addEnemies({
          kind, x, y, left: Math.max(halfWidth, x - helperPatrol),
          right: Math.min(maxX, x + helperPatrol), gigalithHelper: true,
        }, false, owner);
        play('block');
        return true;
      };
      return { warning, spawn };
    }
    return undefined;
  }

  startSwordRain(owner: Gigalith): void {
    if (this.finished || !this.player.isAlive) return;
    const x = this.player.x;
    const { rainWarningMs } = GIGALITH_ATTACKS;
    const texture = 'proj-gigalith-sword';
    const halfHeight = this.textures.getFrame(texture).height / 2;
    let surfaceY = FLOOR_Y;
    for (const group of [this.solids, this.blocks]) {
      for (const obj of group.getChildren()) {
        const body = (obj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.StaticBody;
        if (body.enable && body.left <= x && x <= body.right) surfaceY = Math.min(surfaceY, body.top);
      }
    }
    // placeholder: not Henry's number (shadow size, opacity and placement)
    const shadow = this.add.ellipse(x, surfaceY - 4, 44, 10, 0x0d1016, 0.85).setDepth(4);
    this.rainShadows.add(shadow);
    this.time.delayedCall(rainWarningMs, () => {
      if (this.rainShadows.delete(shadow)) shadow.destroy();
    });

    this.shoot(x, -halfHeight, {
      texture, damage: owner.def.touchDamage, vx: 0, vy: surfaceY / (rainWarningMs / 1000),
      bossShot: true, lifetimeMs: rainWarningMs * 2, // placeholder: not Henry's number (offscreen cleanup)
    });
  }

  private clearRainShadows(): void {
    for (const shadow of this.rainShadows) shadow.destroy();
    this.rainShadows.clear();
  }

  private addEnemies(spawn: EnemySpawn, elite = false, owner?: object): void {
    for (const enemy of createEnemies(this, spawn, elite)) {
      enemy.attach(this);
      enemy.owner = owner;
      this.enemies.add(enemy);
      if (this.birthday) addBirthdayHat(enemy);
    }
  }

  /** Enemies and the boss shoot through here. */
  shoot(x: number, y: number, opts: ProjectileOptions): void {
    const shot = this.enemyShots.get(x, y) as Projectile | null;
    if (!shot) return;
    shot.fire(x, y, opts);
  }

  /**
   * Drops a minion into the fight. It arrives from above with a warning
   * flash, so it can never land on the player unannounced. `galactic`
   * defaults to true, so the Galactic Raider's summons are unchanged; a boss
   * that wants an ordinary-strength minion passes `galactic: false`. `owner`
   * tags the minion so a boss can later count or clear its own summons.
   */
  spawnMinion(kind: EnemyKind, x: number, opts?: { galactic?: boolean; owner?: object }): void {
    const galactic = opts?.galactic ?? true;
    const clampedX = Phaser.Math.Clamp(x, 80, this.level.worldWidth - 80);
    const spawnCount = kind === 'wolf' ? 2 : 1;
    if (this.aliveEnemyCount() + spawnCount > MINION_CAP) return;

    this.flashMinionWarning(clampedX);
    this.time.delayedCall(MINION_WARNING_MS, () => {
      // The owner (a boss) may have died while this one was still in the air.
      // Every boss is a Phaser game object, so `active` going false on death
      // is enough to catch it — and it keeps "all its minions vanish" true.
      if (opts?.owner && (opts.owner as { active?: boolean }).active === false) return;
      // Re-check the cap right here, not just when this call was queued: a
      // boss that queues several minions at once (the Kitty Raider brings
      // three per kitty killed) can have every one of them pass the check
      // above before any of them actually exists yet.
      if (this.aliveEnemyCount() + spawnCount > MINION_CAP) return;
      this.addEnemies(
        { kind, x: clampedX, y: 200, left: clampedX - 260, right: clampedX + 260 },
        galactic,
        opts?.owner,
      );
      play('block');
    });
  }

  private flashMinionWarning(x: number): Phaser.Tweens.Tween {
    const warn = this.add.image(x, 200, 'spark').setTint(0xb69cff).setDepth(30);
    return this.tweens.add({
      targets: warn,
      scaleX: 6,
      scaleY: 30,
      alpha: 0,
      duration: MINION_WARNING_MS,
      onComplete: () => warn.destroy(),
    });
  }

  private aliveEnemyCount(): number {
    return this.enemies.getChildren().filter((obj) => {
      const enemy = obj as Enemy;
      // Phase 2 approach enemies leave the existing boss summon budget intact.
      const kind = enemy.def.kind;
      const approachEnemy = this.level.boss && enemy.owner === undefined &&
        (kind === 'skeleton' || kind === 'spider' || kind === 'blackWidow');
      return enemy.active && !approachEnemy;
    }).length;
  }

  /** How many live minions were spawned with this owner. */
  countMinionsFor(owner: object): number {
    return this.enemies
      .getChildren()
      .filter((e) => e.active && (e as Enemy).owner === owner).length;
  }

  // -- Collision handlers ---------------------------------------------------

  private onCoin(coin: Coin): void {
    if (!coin.active) return;
    coin.collect();
    this.coinsTaken += 1;
    this.score += SCORE.coin;
    play('coin');
    this.emitHud();
  }

  private onPickup(pickup: PowerUpPickup): void {
    if (!pickup.active || this.paused || this.finished || !this.player.isAlive) return;
    const kind = pickup.kind;
    pickup.collect();
    if (!powerUpAllowed(kind, getMode())) return;

    switch (kind) {
      case 'coin':
        this.coinsTaken += 1;
        this.score += SCORE.coin;
        break;
      case 'star':
        this.player.transform('star');
        this.score += SCORE.starPickup;
        this.flashBanner('SUPER STAR!');
        this.cameras.main.flash(220, 255, 240, 160);
        break;
      case 'mushroom':
        this.player.transform('mushroom');
        this.score += SCORE.mushroomPickup;
        this.flashBanner('GOD MUSHROOM!');
        this.cameras.main.flash(220, 200, 255, 200);
        break;
      case 'galacticHealth':
        this.galacticHealthTimer?.remove(false);
        this.galacticHp = GALACTIC.hp;
        this.galacticHealthTimer = this.time.delayedCall(GALACTIC.healthMs, () => {
          this.galacticHp = 0;
          this.galacticHealthTimer = undefined;
          this.emitHud();
        });
        break;
      case 'galacticStar':
      case 'galacticMushroom':
        this.openGalacticPicker(kind === 'galacticStar' ? 'star' : 'mushroom');
        break;
      case 'galacticOneup':
        this.addGalacticLives();
        break;
      case 'oneup':
        this.livesLeft += LIVES.oneUpValue;
        if (!this.birthday) this.bankedOneUps = bankOneUp().oneUps;
        this.score += SCORE.oneUp;
        this.flashBanner('1-UP!');
        break;
      default:
        this.player.give(kind);
        break;
    }
    play('power');
    this.emitHud();
  }

  private onBlockHit(block: QuestionBlock): void {
    if (this.paused || this.finished) return;
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    // Only a hit from underneath counts.
    if (!body.blocked.up && !body.touching.up) return;
    if (block.isSpent) return;

    const contents = block.bump();
    if (!contents) return;
    play('block');

    if (contents === 'coin') {
      this.coinsTaken += 1;
      this.score += SCORE.coin;
      this.popCoins(block.x, block.y, 1);
      this.emitHud();
      return;
    }

    const pickup = new PowerUpPickup(this, block.x, block.y - 10, contents);
    this.pickups.add(pickup);

    // Henry's rule: a power-up block has an even chance of coins as well.
    // First bump only. Arena blocks refill, and a roll on every refill would
    // turn a boss fight into a coin farm.
    if (block.bumpCount === 1 && Math.random() < COIN_REWARD.blockBonusChance) {
      this.coinsTaken += COIN_REWARD.blockBonus;
      this.score += SCORE.coin * COIN_REWARD.blockBonus;
      this.popCoins(block.x, block.y, COIN_REWARD.blockBonus);
      this.emitHud();
    }
  }

  /** Coins that jump out of a block and vanish, fanned out so each one reads. */
  private popCoins(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const pop = this.add.image(x + (i - (count - 1) / 2) * 26, y - 20, 'pw-coin').setDepth(30);
      this.tweens.add({
        targets: pop,
        y: y - 90,
        alpha: 0,
        delay: i * 60,
        duration: 420,
        onComplete: () => pop.destroy(),
      });
    }
    play('coin');
  }

  private onPlayerTouchEnemy(enemy: Enemy): void {
    if (this.paused || !enemy.active || !this.player.isAlive) return;
    if (this.time.now < enemy.stompContactUntil) return;
    // God Tom's own throw can graze him on the way out; it must keep flying.
    if (this.thrownEnemies.has(enemy)) return;

    const pb = this.player.body as Phaser.Physics.Arcade.Body;
    const eb = enemy.body as Phaser.Physics.Arcade.Body;

    // A stomp: falling or floating, with your feet above the enemy's middle.
    const stomping = (pb.velocity.y > 60 || this.player.isFloating) &&
      pb.bottom < eb.top + eb.height * 0.6;

    if (enemy.def.kind === 'dragon' && (stomping || this.player.isInvincible || this.player.hasGodStar)) {
      if (stomping) this.bounceOffEnemy(enemy, eb.top);
      this.noteEnemyImmune(enemy);
      return;
    }

    // A star or the god mushroom clears anything it touches, instantly.
    if (this.player.isInvincible || this.player.hasGodStar) {
      if (!(stomping && enemy.starActive) && this.elementOnly(enemy)) { this.noteEnemyImmune(enemy); return; }
      play('stomp');
      this.killEnemy(enemy, SCORE.enemyStomp);
      return;
    }

    if (stomping && enemy.def.stompable) {
      if (enemy.starActive) {
        this.player.bounce();
        return;
      }
      play('stomp');
      const damage = enemy.def.stompsToKill ? enemy.def.hp / enemy.def.stompsToKill : 999;
      if (enemy.hit(damage)) {
        this.player.bounce();
        this.killEnemy(enemy, SCORE.enemyStomp);
      } else {
        this.bounceOffEnemy(enemy, eb.top);
      }
      return;
    }

    if (enemy instanceof Knight) return; // Its sword supplies the contact attack.
    if (this.hitPlayer(enemy.def.touchDamage, enemy.x, enemy.owner !== undefined)) this.cameras.main.shake(120, 0.006);
  }

  private bounceOffEnemy(enemy: Enemy, top: number): void {
    this.player.bounce(top);
    enemy.stompContactUntil = this.time.now + PLAYER.stompContactGraceMs;
  }

  private onIcicle(spike: Phaser.Physics.Arcade.Sprite): void {
    this.hitPlayer(5, spike.x); // placeholder: not Henry's number (original icicle damage)
  }

  private onPlayerShot(shot: Projectile): void {
    if (!shot.active || !this.player.isAlive) return;
    if (!shot.motion) shot.pop();
    // Poison dealt Henry's 2 HP per tick. Charge one tick on impact here.
    this.hitPlayer(shot.texture.key === 'proj-poison' ? 2 : shot.damage, shot.x, shot.bossShot);
  }

  private onShotHitsEnemy(shot: Projectile, enemy: Enemy): void {
    if (this.paused || !shot.active || !enemy.active) return;
    if (shot.galacticColour) {
      this.applyGalacticShot(shot, enemy);
      return;
    }
    if (shot.element === 'blueHeart') {
      if (!enemy.def.flies) return;
      shot.pop();
      this.killEnemy(enemy, SCORE.enemyBurned);
      return;
    }
    const allowed = enemy.def.kind === 'waterGuy' ? shot.primroseShot && shot.element === 'lightning' :
      enemy.def.kind === 'poisonFlower' ? shot.element === 'fire' :
      enemy.def.kind !== 'dragon';
    shot.pop();
    if (!allowed) { this.noteEnemyImmune(enemy); return; }
    let damage = shot.damage;
    // Fireballs, and a skin's own shots (Primrose, Shellcracker), beat a Black Widow in one hit.
    if (enemy.def.kind === 'blackWidow' && (shot.element === 'fire' || shot.primroseShot || shot.texture.key === 'proj-backfire')) damage = enemy.hp;
    if (shot.element === 'fire') {
      if (enemy.def.kind === 'knight') damage = enemy.def.hp / KNIGHT_SWORD.fireballHits;
    }
    if (enemy.hit(damage)) this.killEnemy(enemy, SCORE.enemyBurned);
  }

  private elementOnly(enemy: Enemy): boolean {
    return enemy.def.kind === 'waterGuy' || enemy.def.kind === 'poisonFlower' || enemy.def.kind === 'dragon';
  }

  private noteEnemyImmune(enemy: Enemy): void {
    if (this.time.now - this.lastImmuneAt < 550) return; // placeholder: not Henry's number
    this.lastImmuneAt = this.time.now;
    const message = enemy.def.kind === 'waterGuy' ? 'ZAP IT!' :
      enemy.def.kind === 'dragon' ? 'BLUE HEART!' : 'FIRE ONLY!';
    const note = this.add.text(enemy.x, enemy.y - 75, message, { fontFamily: 'monospace', fontSize: '20px', color: '#ffffff', stroke: '#15252d', strokeThickness: 4 }).setOrigin(0.5).setDepth(40); // placeholder: not Henry's number
    this.tweens.add({ targets: note, y: note.y - 35, alpha: 0, duration: 750, onComplete: () => note.destroy() }); // placeholder: not Henry's number
  }

  /** Falling rain uses the normal enemy-shot/platform collision. */
  startBossRain(owner: object, follow: boolean): void {
    const boss = owner as BossBase;
    const cloud = follow ? this.add.image(this.player.x, 100, 'boss-thunder').setScale(0.35).setDepth(20) : undefined; // placeholder: not Henry's number
    let fired = 0;
    const duration = follow ? 5000 : 3500; // Henry's number for the 5s cloud; the 3.5s rain is a placeholder
    const event = this.time.addEvent({ delay: 260, repeat: Math.ceil(duration / 260) - 1, callback: () => { // placeholder: not Henry's number
      if (!boss.active || this.finished) { event.remove(false); cloud?.destroy(); return; }
      if (cloud) cloud.x += (this.player.x - cloud.x) * 0.3; // placeholder: not Henry's number
      const x = cloud ? cloud.x : Phaser.Math.Between(Math.max(100, boss.x - 650), Math.min(this.level.worldWidth - 100, boss.x + 650)); // placeholder: not Henry's number
      // Henry: the Gardener's rain does 10 a drop; the Thunder Raider's chase cloud 4.
      this.shoot(x, 80, { texture: 'proj-water', damage: follow ? 4 : 10, vx: 0, vy: 380, lifetimeMs: 2200, bossShot: true }); // placeholder: not Henry's number (speed, life)
      fired++;
      if (fired >= Math.ceil(duration / 260)) cloud?.destroy();
    } });
  }

  startLightningStrikes(owner: object): void {
    const boss = owner as BossBase;
    for (let i = 0; i < 3; i++) { // Henry's number
      this.time.delayedCall(i * 700, () => { // placeholder: not Henry's number
        if (!boss.active || this.finished) return;
        const x = Phaser.Math.Clamp(this.player.x + (i === 0 ? 0 : (i === 1 ? -130 : 130)), 80, this.level.worldWidth - 80); // placeholder: not Henry's number
        const mark = this.add.rectangle(x, FLOOR_Y - 8, 70, 16, 0xffed65, 0.7).setDepth(20); // placeholder: not Henry's number
        this.time.delayedCall(1000, () => { // Henry's number
          mark.destroy();
          if (!boss.active || this.finished) return;
          const bolt = this.add.rectangle(x, FLOOR_Y / 2, 36, FLOOR_Y, 0xffed8a, 0.8).setDepth(21); // placeholder: not Henry's number
          this.time.delayedCall(180, () => bolt.destroy()); // placeholder: not Henry's number
          if (Math.abs(this.player.x - x) < 42 && this.player.y > FLOOR_Y - 85) {
            this.hitPlayer(15, x, true); // Henry's number
          }
        });
      });
    }
  }

  growPlantWalls(x: number): void {
    this.clearPlantWalls();
    if (!this.plantWalls) return;
    for (const offset of [-190, 190]) { // placeholder: not Henry's number
      const parts = [
        this.add.rectangle(x + offset, 602, 34, 76, 0x388a43).setDepth(18),
        this.add.rectangle(x + offset, 422, 34, 146, 0x388a43).setDepth(18),
      ]; // placeholder: not Henry's number; gap from y 495 to 564 (room for a shot fired mid-hop), level 14 ledges at y 550
      for (const part of parts) { this.plantWalls.add(part); (part.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject(); }
      this.wallPieces.push({ parts, hp: 3 }); // placeholder: not Henry's number
    }
  }

  private clearPlantWalls(): void {
    for (const wall of this.wallPieces) for (const part of wall.parts) part.destroy();
    this.wallPieces = [];
  }

  private onShotHitsWall(shot: Projectile, part: Phaser.GameObjects.Rectangle): void {
    if (!shot.active || shot.element === 'blueHeart') return;
    shot.pop();
    const wall = this.wallPieces.find((w) => w.parts.includes(part));
    if (!wall || shot.element !== 'fire') return;
    wall.hp -= 1;
    if (wall.hp <= 0) { for (const piece of wall.parts) piece.destroy(); this.wallPieces.splice(this.wallPieces.indexOf(wall), 1); }
  }

  private onShotHitsBoss(shot: Projectile): void {
    if (this.paused || !shot.active || shot.element === 'blueHeart' || !this.boss || !this.boss.active) return;
    if (shot.galacticColour) {
      this.applyGalacticShot(shot, this.boss);
      return;
    }
    shot.pop();
    play('stomp');
    // A fireball thrown while transformed hits far harder.
    const source: HitSource = shot.primroseShot ? 'primrose' : this.player.form === 'mushroom' ? 'mushroom' : 'fire';
    if (this.boss.hit(source)) this.defeatBoss();
    this.emitHud();
  }

  private onBossTouch(): void {
    if (this.paused || !this.boss || !this.boss.active || !this.player.isAlive) return;

    const gigalith = this.boss instanceof Gigalith ? this.boss : undefined;
    if (gigalith && this.time.now < gigalith.stompContactUntil) return;

    if (gigalith) {
      const pb = this.player.body as Phaser.Physics.Arcade.Body;
      const bb = gigalith.body as Phaser.Physics.Arcade.Body;
      if ((pb.velocity.y > 60 || this.player.isFloating) && pb.bottom < bb.top + bb.height * 0.6) {
        this.player.bounce(bb.top);
        gigalith.stompContactUntil = this.time.now + PLAYER.stompContactGraceMs;
        play('stomp');
        if (!this.player.isInvincible && !this.player.hasGodStar) {
          if (gigalith.hit('stomp')) this.defeatBoss();
          this.emitHud();
          return;
        }
      }
    }

    // Running into a boss while transformed hurts the boss, not the player.
    if (this.player.isInvincible || this.player.hasGodStar) {
      const now = this.time.now;
      if (now - this.bossContactAt > 600) {
        this.bossContactAt = now;
        const ordinaryHit = this.player.galacticForm && getMode() === 'nearlyImpossible';
        const source: HitSource = ordinaryHit ? 'fire' : this.player.form === 'mushroom' ? 'mushroom' : 'star';
        play('stomp');
        if (this.boss.hit(source)) this.defeatBoss();
        this.emitHud();
      }
      if (this.player.hasGodStar && this.boss.active && (!gigalith || this.time.now >= gigalith.stompContactUntil)) this.hitPlayer(this.boss.def.touchDamage, this.boss.x, true);
      return;
    }

    if (this.hitPlayer(this.boss.def.touchDamage, this.boss.x, true)) this.cameras.main.shake(140, 0.008);
  }

  private killEnemy(enemy: Enemy, points: number): void {
    this.galacticFreezes.get(enemy)?.thaw();
    const reward = enemy.powerUp;
    if (reward && powerUpAllowed(reward, getMode())) {
      if (reward === 'star') this.player.transform(reward, ENEMY_POWER_UP.rewardMs);
      else this.player.give(reward, ENEMY_POWER_UP.rewardMs);
      play('power');
    }
    if (enemy instanceof Knight && enemy.sword === 'super') {
      this.player.give('superSword', ENEMY_POWER_UP.rewardMs);
      play('power');
    }
    this.addGodTomStack(enemy);
    enemy.die();
    this.score += points;
    this.coinsTaken += COIN_REWARD.enemyKill;
    this.emitHud();
  }

  /** A god skin kill adds a speed stack for 9s. */
  private addGodTomStack(enemy: Enemy): void {
    if (!isGodSkin(this.player.skin)) return;
    const speedGain = enemy.def.speed * GOD_TOM.speedFraction;
    this.player.addGodTomStack(speedGain, this.time.now + GOD_TOM.stackDurationMs);
  }

  // -- Player fireballs -----------------------------------------------------

  private throwFireball(galacticColour?: GalacticColour): void {
    const shot = this.playerShots.get(this.player.x, this.player.y) as Projectile | null;
    if (!shot) return;
    const dir = this.player.facing;
    shot.fire(this.player.x + dir * 26, this.player.y - 34, {
      texture: galacticColour ? `proj-galactic-${galacticColour}` : 'proj-playerfire',
      element: galacticColour ? undefined : 'fire',
      galacticColour,
      damage: FIREBALL.damage,
      vx: dir * FIREBALL.speed,
      vy: -120,
      gravity: FIREBALL.gravity,
      bounce: FIREBALL.bounce,
      lifetimeMs: FIREBALL.lifetimeMs,
      spin: dir * 420,
    });
    play('fire');
    this.emitHud();
  }

  private applyGalacticShot(shot: Projectile, target: Enemy | BossBase): void {
    const colour = shot.galacticColour;
    shot.pop();
    if (this.finished || !this.player.isAlive || (target instanceof Enemy && target.held)) return;
    if (colour === 'purple') {
      this.swapGalacticPositions(target);
    } else if (colour === 'blue') {
      this.freezeGalacticTarget(target);
    } else {
      const impact = this.add.image(target.x, target.y - target.displayHeight / 2, 'proj-lightning')
        .setAngle(90).setScale(1.5).setDepth(21); // placeholder: not Henry's number (impact art)
      this.tweens.add({ targets: impact, alpha: 0, duration: 180, onComplete: () => impact.destroy() }); // placeholder: not Henry's number
      if (target instanceof Enemy) {
        if (target.def.kind === 'dragon') this.noteEnemyImmune(target);
        else this.killEnemy(target, SCORE.enemyBurned);
      } else if (target.hit('fire')) {
        this.defeatBoss();
      }
    }
    this.emitHud();
  }

  private swapGalacticPositions(target: Enemy | BossBase): void {
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const targetBody = target.body as Phaser.Physics.Arcade.Body;
    const solids = (left: number, top: number, width: number, height: number) =>
      this.physics.overlapRect(left, top, width, height, false, true).filter(({ gameObject }) =>
        this.solids.contains(gameObject) || this.blocks.contains(gameObject) ||
        this.plantWalls?.contains(gameObject));
    const fits = (body: Phaser.Physics.Arcade.Body, x: number, feet: number) => {
      const left = x - body.width / 2;
      const right = left + body.width;
      const top = feet - body.height;
      return left >= 0 && right <= this.level.worldWidth && feet <= FLOOR_Y &&
        !solids(left, top, body.width, body.height).some((solid) =>
          solid.left < right && solid.right > left && solid.top < feet && solid.bottom > top);
    };
    const px = playerBody.x + playerBody.width / 2;
    const py = playerBody.bottom;
    const tx = targetBody.x + targetBody.width / 2;
    const ty = targetBody.bottom;
    // Require ground under the entire player body, even if the target is flying.
    const hasGround = this.level.platforms.some((p) => p.y === FLOOR_Y &&
      p.x <= tx - playerBody.width / 2 && p.x + p.w >= tx + playerBody.width / 2);
    const stationaryBoss = !(target instanceof Enemy) && target.def.walkSpeed === 0;
    if (stationaryBoss || !fits(playerBody, tx, ty) || !fits(targetBody, px, py) || !hasGround) {
      const puff = this.add.image(tx, targetBody.center.y, 'puff')
        .setTint(0xb16aff).setScale(0.6).setDepth(21); // placeholder: not Henry's number
      this.tweens.add({ targets: puff, scale: 1.1, alpha: 0, duration: 240, onComplete: () => puff.destroy() }); // placeholder: not Henry's number
      const note = this.add.text(tx, targetBody.top, 'NO ROOM', { // placeholder text
        fontFamily: 'monospace', fontSize: '16px', color: '#e4c1ff', stroke: '#29153e', strokeThickness: 3, // placeholder: not Henry's number
      }).setOrigin(0.5).setDepth(40); // placeholder: not Henry's number
      this.tweens.add({ targets: note, y: note.y - 24, alpha: 0, duration: 500, onComplete: () => note.destroy() }); // placeholder: not Henry's number
      return;
    }

    const move = (body: Phaser.Physics.Arcade.Body, x: number, feet: number) => {
      const sprite = body.gameObject as Phaser.Physics.Arcade.Sprite;
      const sx = sprite.scaleX;
      const sy = sprite.scaleY;
      body.reset(x - body.width / 2 + sx * (sprite.displayOriginX - body.offset.x),
        feet - body.height + sy * (sprite.displayOriginY - body.offset.y));
      body.updateFromGameObject();
      body.prev.copy(body.position);
      body.prevFrame.copy(body.position);
    };
    move(playerBody, tx, ty);
    move(targetBody, px, py);
    this.galacticFreezes.get(target)?.aura.setPosition(target.x, targetBody.center.y);
    if (target instanceof Knight && target.galacticFrozen) target.poseSword();
  }

  private freezeGalacticTarget(target: Enemy | BossBase): void {
    this.galacticFreezes.get(target)?.thaw();
    const body = target.body as Phaser.Physics.Arcade.Body;
    const { allowGravity, immovable, moves } = body;
    const duration = target instanceof Enemy ? GALACTIC.freezeEnemyMs : GALACTIC.freezeBossMs;
    target.galacticFrozen = true;
    body.stop().setAllowGravity(false).setImmovable(true);
    body.moves = false;
    const aura = this.add.image(target.x, body.center.y, 'aura-galactic')
      .setDepth(target.depth + 1).setTint(0x79ceff); // placeholder: not Henry's number
    const thaw = () => {
      this.galacticFreezes.delete(target);
      const elapsed = timer.getElapsed();
      timer.remove(false);
      aura.destroy();
      target.galacticFrozen = false;
      if (!target.active) return;
      target.shiftTimers(elapsed);
      body.setAllowGravity(allowGravity).setImmovable(immovable);
      body.moves = moves;
    };
    const timer = this.time.delayedCall(duration, thaw);
    this.galacticFreezes.set(target, { aura, thaw });
  }

  private swingSuperSword(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const reach = 64, height = 50; // placeholder: not Henry's number (existing melee dimensions)
    const x = this.player.facing === 1 ? body.center.x : body.center.x - reach;
    const y = body.center.y - height / 2;
    const rect = new Phaser.Geom.Rectangle(x, y, reach, height);
    const blade = this.add.image(rect.centerX, rect.centerY, 'knight-sword-super').setDepth(21);
    const facing = this.player.facing;
    blade.setAngle(facing * 30); // placeholder: not Henry's number
    this.tweens.add({ targets: blade, angle: facing * 125, alpha: 0, duration: 180, onComplete: () => blade.destroy() }); // placeholder: not Henry's number
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (enemy.active && !enemy.held && Phaser.Geom.Intersects.RectangleToRectangle(rect, enemy.getBounds())) {
        this.killEnemy(enemy, SCORE.enemyBurned);
      }
    }
    if (this.boss?.active && Phaser.Geom.Intersects.RectangleToRectangle(rect, this.boss.getBounds()) &&
        this.boss.hit('superSword')) this.defeatBoss();
    play('stomp');
  }

  private throwBlueHeart(): void {
    const shot = this.playerShots.get(this.player.x, this.player.y) as Projectile | null;
    if (!shot) return;
    shot.fire(this.player.x, this.player.y - this.player.height, {
      texture: 'proj-blueheart',
      element: 'blueHeart',
      damage: 0,
      vx: 0,
      vy: -BLUE_HEART.speed,
      lifetimeMs: BLUE_HEART.lifetimeMs,
    });
    play('fire');
    this.emitHud();
  }

  /** One shot per E press. Both kinds carry their element through the shot pool. */
  private firePrimrose(): void {
    if (!this.player.isAlive || this.player.isFrozen) return;
    const shot = this.playerShots.get(this.player.x, this.player.y) as Projectile | null;
    if (!shot) return;
    const dir = this.player.facing;
    const element = this.primroseNext;
    this.primroseNext = element === 'lightning' ? 'fire' : 'lightning';
    shot.fire(this.player.x + dir * 26, this.player.y - 34, element === 'fire' ? {
      texture: 'proj-playerfire', damage: PRIMROSE_SHOT_DAMAGE, element, primroseShot: true,
      vx: dir * FIREBALL.speed, vy: -120, gravity: FIREBALL.gravity,
      bounce: FIREBALL.bounce, lifetimeMs: FIREBALL.lifetimeMs, spin: dir * 420,
    } : {
      texture: 'proj-lightning', damage: PRIMROSE_SHOT_DAMAGE, element, primroseShot: true,
      vx: dir * 900, vy: 0, lifetimeMs: 1200, // placeholder: not Henry's number
    });
    play('fire');
    this.emitHud();
  }

  private cloudPuff(): void {
    const puff = this.add.image(this.player.x, this.player.y + 4, 'puff').setDepth(19);
    puff.setScale(0.6);
    this.tweens.add({
      targets: puff,
      scale: 1.3,
      alpha: 0,
      y: puff.y + 26,
      duration: 420,
      onComplete: () => puff.destroy(),
    });
    play('hop');
  }

  // -- Skin E attacks ---------------------------------------------------------

  /** E. Melee skins swing a rect in front of the player; Shellcracker shoots. */
  private tryPlayerAttack(now: number): void {
    if (!this.player.canAttack(now)) return;
    const atk = this.player.attackDef;
    if (!atk) return;
    this.player.recordAttack(now);

    if (atk.kind === 'backfire') {
      this.fireBackside(atk.damage);
      play('fire');
      return;
    }

    const bounds = this.player.getBounds();
    const swingW = 64;
    const swingH = 50;
    const rectX = this.player.facing === 1 ? bounds.right : bounds.left - swingW;
    const rectY = bounds.centerY - swingH / 2;
    const rect = new Phaser.Geom.Rectangle(rectX, rectY, swingW, swingH);
    this.showSwing(atk.kind, rectX, rectY, swingW, swingH);

    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active) continue;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(rect, enemy.getBounds())) continue;
      if (this.elementOnly(enemy)) { this.noteEnemyImmune(enemy); continue; }
      // The sword ignores the flat damage and takes a quarter of the target's
      // own max HP — that is what makes it a 4-hit kill on anything, minions
      // included, whatever their raw HP happens to be.
      // Henry: a skin's own attack beats a Black Widow in one hit.
      const damage = enemy.def.kind === 'blackWidow' ? enemy.hp :
        atk.kind === 'sword' ? enemy.def.hp * RAIDER_SWORD_FRACTION : atk.damage;
      if (enemy.hit(damage)) this.killEnemy(enemy, SCORE.enemyBurned);
    }
    play('stomp');
  }

  /**
   * Down Arrow, Kitty suit held: the same kind of melee swing as a skin's E
   * attack, taking an eighth of the target's max HP. Never touches a boss —
   * this only ever loops over `this.enemies`.
   */
  private tryScratch(now: number): void {
    if (!this.player.canScratch(now)) return;
    this.player.recordScratch(now);

    const bounds = this.player.getBounds();
    const swingW = 64;
    const swingH = 50;
    const rectX = this.player.facing === 1 ? bounds.right : bounds.left - swingW;
    const rectY = bounds.centerY - swingH / 2;
    const rect = new Phaser.Geom.Rectangle(rectX, rectY, swingW, swingH);
    this.showSwing('purse', rectX, rectY, swingW, swingH);

    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active || this.thrownEnemies.has(enemy) || enemy === this.carriedEnemy) continue;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(rect, enemy.getBounds())) continue;
      if (this.elementOnly(enemy)) { this.noteEnemyImmune(enemy); continue; }
      const damage = enemy.def.hp * KITTY_SUIT.fraction;
      if (enemy.hit(damage)) this.killEnemy(enemy, SCORE.enemyBurned);
    }
    play('stomp');
  }

  // -- God Tom: pick up and throw --------------------------------------------

  /** E, God Tom: pick up the nearest ordinary enemy in front, or throw one already held. */
  private tryGodTomAction(): void {
    if (this.carriedEnemy) {
      this.throwCarriedEnemy();
      return;
    }

    const dir = this.player.facing;
    const originX = this.player.x + dir * 20;
    let best: Enemy | undefined;
    let bestDist: number = GOD_TOM.pickupRangePx;
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      // Ordinary enemies only — not a galactic minion, and not a boss (bosses
      // are never members of this group in the first place).
      if (!enemy.active || enemy.elite || this.elementOnly(enemy) || this.thrownEnemies.has(enemy)) continue;
      const ahead = (enemy.x - originX) * dir;
      if (ahead < -20 || ahead > GOD_TOM.pickupRangePx) continue;
      // Feet to feet in both directions, so an enemy on another floor or a
      // butterfly overhead is out of reach even when it is straight above.
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = enemy;
      }
    }
    if (!best) return;

    this.galacticFreezes.get(best)?.thaw();
    this.carriedEnemy = best;
    best.held = true;
    (best.body as Phaser.Physics.Arcade.Body).enable = false;
    play('power');
  }

  /** Every frame while an enemy is carried: keep it above God Tom's head. */
  private updateCarriedEnemy(): void {
    if (!this.carriedEnemy) return;
    this.carriedEnemy.setPosition(this.player.x, this.player.y - PLAYER.height - 26);
  }

  /**
   * Dropped mid-carry (a skin switch, death, or a fresh level): set the enemy
   * down and hand its AI back. Never on the kid's head, never inside a wall
   * and never over a pit — if there is no fair spot, it puffs away instead.
   */
  private dropCarriedEnemy(): void {
    const enemy = this.carriedEnemy;
    if (!enemy) return;
    this.carriedEnemy = undefined;
    if (!enemy.active) return;
    const spot = this.findDropSpot(enemy);
    if (!spot) {
      enemy.die();
      return;
    }
    enemy.setPosition(spot.x, spot.y);
    enemy.held = false;
    (enemy.body as Phaser.Physics.Arcade.Body).enable = true;
  }

  /** 70px in front, else 70px behind: inside the level, clear of solids, and on a floor. */
  private findDropSpot(enemy: Enemy): { x: number; y: number } | undefined {
    const w = enemy.def.bodyWidth;
    const h = enemy.def.bodyHeight;
    const feetY = this.player.y;
    for (const side of [1, -1]) {
      const x = this.player.x + this.player.facing * side * 70;
      if (x - w / 2 < 0 || x + w / 2 > this.level.worldWidth) continue;
      // Same small inset as bodyFits, so touching the floor is not "blocked".
      if (this.physics.overlapRect(x - w / 2 + 3, feetY - h + 3, w - 6, h - 6, false, true).length > 0) {
        continue;
      }
      const floored =
        enemy.def.flies || this.physics.overlapRect(x - w / 2, feetY + 1, w, 8, false, true).length > 0;
      if (floored) return { x, y: feetY };
    }
    return undefined;
  }

  private throwCarriedEnemy(): void {
    const enemy = this.carriedEnemy;
    if (!enemy) return;
    this.carriedEnemy = undefined;

    const body = enemy.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setAllowGravity(true);
    const dir = this.player.facing;
    body.setVelocity(dir * GOD_TOM.throwSpeed, -80);
    this.thrownEnemies.set(enemy, this.time.now + GOD_TOM.throwLifetimeMs);
    play('fire');
  }

  /** Removes a thrown enemy from flight-tracking and makes it vanish. Never a kill. */
  private despawnThrown(enemy: Enemy): void {
    this.thrownEnemies.delete(enemy);
    if (enemy.active) enemy.die();
  }

  /** Checks lifetime and wall/ground impact for every enemy currently in flight. */
  private updateThrownEnemies(time: number): void {
    if (this.thrownEnemies.size === 0) return;
    for (const [enemy, dieAt] of this.thrownEnemies) {
      if (!enemy.active) {
        this.thrownEnemies.delete(enemy);
        continue;
      }
      const body = enemy.body as Phaser.Physics.Arcade.Body;
      if (time >= dieAt || body.blocked.left || body.blocked.right || body.blocked.down) {
        this.despawnThrown(enemy);
      }
    }
  }

  /** Two members of `this.enemies` overlapping: only a thrown-vs-ordinary pair does anything. */
  private onEnemyEnemyOverlap(a: Enemy, b: Enemy): void {
    const aThrown = this.thrownEnemies.has(a);
    const bThrown = this.thrownEnemies.has(b);
    if (aThrown === bThrown) return;
    const thrown = aThrown ? a : b;
    const victim = aThrown ? b : a;
    if (!thrown.active || !victim.active || victim === this.carriedEnemy) return;
    this.despawnThrown(thrown);
    if (this.elementOnly(victim)) { this.noteEnemyImmune(victim); return; }
    this.killEnemy(victim, SCORE.enemyBurned);
  }

  /** A thrown enemy touching the boss just falls and dies — never a hit on it. */
  private onThrownHitsBoss(enemy: Enemy): void {
    if (!this.thrownEnemies.has(enemy)) return;
    this.despawnThrown(enemy);
  }

  /** Shellcracker's E: a shot fired opposite the way it is facing. */
  private fireBackside(damage: number): void {
    const shot = this.backfireShots.get(this.player.x, this.player.y) as Projectile | null;
    if (!shot) return;
    const dir = -this.player.facing;
    shot.fire(this.player.x + dir * 26, this.player.y - 34, {
      texture: 'proj-backfire',
      damage,
      vx: dir * 480,
      vy: 0,
      lifetimeMs: 1400,
    });
  }

  /** A short, visible swing for the melee attacks. */
  private showSwing(kind: AttackKind, x: number, y: number, w: number, h: number): void {
    const texture = kind === 'purse' ? 'swing-purse' : kind === 'hammer' ? 'swing-hammer' : 'swing-sword';
    const fx = this.add.image(x + w / 2, y + h / 2, texture).setDepth(21).setAlpha(0.9);
    this.tweens.add({
      targets: fx,
      alpha: 0,
      scale: 1.3,
      duration: 180,
      onComplete: () => fx.destroy(),
    });
  }

  // -- Life cycle -----------------------------------------------------------

  private clearGalacticEffects(): void {
    this.galacticHealthTimer?.remove(false);
    this.galacticHealthTimer = undefined;
    this.galacticHp = 0;
    this.player.clearGalacticPowers();
    for (const { thaw } of this.galacticFreezes.values()) thaw();
    for (const shot of this.playerShots.getChildren() as Projectile[]) {
      if (shot.active && shot.galacticColour) shot.disable();
    }
  }

  private hitPlayer(damage: number, fromX: number, bossDamage = false, allLives = false): boolean {
    if (this.paused || this.finished || !this.player.canTakeHit(bossDamage)) return false;
    play('hurt');
    if (!allLives && this.galacticHp > damage) {
      this.galacticHp -= damage;
      this.player.protectAfterGalacticHit(fromX);
      this.emitHud();
    } else {
      this.killPlayer(allLives);
    }
    return true;
  }

  private killPlayer(allLives = false): void {
    if (this.finished || !this.player.isAlive) return;
    this.clearRainShadows();
    this.dropCarriedEnemy();
    this.clearGalacticEffects();
    this.player.clearForm();
    this.tweens.killTweensOf(this.player);
    this.player.setAlpha(1);
    this.player.setActive(false);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, -420);
    body.enable = false;
    play('die');
    this.deaths += 1;
    this.livesLeft = allLives ? 0 : this.livesLeft - 1;
    this.clearKnightClouds();
    this.emitHud();

    this.tweens.add({
      targets: this.player,
      y: this.player.y - 60,
      angle: 180,
      alpha: 0,
      duration: 620,
      ease: 'Quad.Out',
    });

    if (this.livesLeft <= 0) {
      this.time.delayedCall(900, () => this.runOutOfLives());
      return;
    }
    this.time.delayedCall(PLAYER.respawnDelayMs, () => this.respawn());
  }

  /**
   * Out of lives. A banked 1-UP is spent automatically to save the run;
   * otherwise the level you had not yet finished re-locks. Levels you have
   * actually completed are never taken away.
   */
  private runOutOfLives(): void {
    if (this.finished) return;
    this.finished = true;

    if (this.birthday) {
      this.bankBirthdayRun();
      this.scene.start('Birthday', { card: 'loss', levelId: this.originLevelId });
      return;
    }

    // The hole fight never re-locks anything — win or lose, it is just a
    // rematch. Losing sends the player back to the origin level's start.
    if (this.isHoleFight) {
      play('die');
      this.events.emit('holeLose');
      return;
    }

    if (this.bankedOneUps > 0 && spendOneUp()) {
      this.bankedOneUps -= 1;
      this.livesLeft = Math.max(1, LIVES.perAttempt - 2);
      this.finished = false;
      this.flashBanner('1-UP SAVED YOU!');
      play('power');
      this.time.delayedCall(600, () => this.respawn());
      this.emitHud();
      return;
    }

    const { lockedLevel } = penaliseRunOut();
    play('die');
    this.events.emit('gameover', {
      levelName: this.level.name,
      score: this.score,
      lockedLevel,
    });
  }

  private clearKnightClouds(): void {
    for (const obj of this.enemyShots.getChildren()) {
      const shot = obj as Projectile;
      if (shot.motion?.kind === 'fireCloud') shot.disable();
    }
  }

  private respawn(): void {
    if (this.finished) return;
    const spot = this.safeRespawnSpot(this.bestRespawn());
    this.player.setAngle(0);
    this.player.resetForRespawn(spot.x, spot.y);
    // Clear anything still in the air, so you don't respawn into a fireball.
    this.enemyShots.getChildren().forEach((s) => (s as Projectile).disable());
    this.cameras.main.flash(200, 255, 255, 255);
    this.emitHud();
  }

  /**
   * A safe-ground sample taken while wearing a small skin can still land
   * inside a tunnel slot too narrow for whatever skin the player is wearing
   * now (sampleSafeGround excludes tunnels going forward, but an old sample
   * predating that skin switch can still be on the books). If the current
   * skin's body would not fit at the chosen spot, fall back to the last
   * checkpoint, and if even that fails, the level's own start.
   */
  private safeRespawnSpot(spot: { x: number; y: number }): { x: number; y: number } {
    if (this.bodyFits(this.player.skin, spot.x, spot.y)) return spot;
    if (this.bodyFits(this.player.skin, this.respawnPoint.x, this.respawnPoint.y)) {
      return this.respawnPoint;
    }
    return this.level.playerStart;
  }

  /**
   * Quietly remembers the last patch of ground the player stood on.
   *
   * This is the real fix for "I got halfway and got sent back to the start":
   * checkpoint flags alone meant a death before the first flag rewound the
   * whole level. Now a death costs you the last few steps, never the level.
   */
  private sampleSafeGround(time: number): void {
    if (time - this.safeGroundSampledAt < SAFE_GROUND_SAMPLE_MS) return;
    this.safeGroundSampledAt = time;

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (!body.blocked.down) return;
    if (this.player.isFrozen) return;
    // Do not memorise a spot we are being hurt on.
    if (this.physics.overlap(this.player, this.spikes)) return;
    if (this.physics.overlap(this.player, this.enemies)) return;
    // Nor one inside a tunnel's slot: it may fit the skin worn right now, but
    // a bigger skin worn later could get its respawn body embedded in the
    // wall. See safeRespawnSpot for the belt-and-braces check at respawn time.
    if (this.isInsideAnyTunnel(this.player.x)) return;

    this.safeGround = { x: this.player.x, y: this.player.y };
  }

  /** True if x falls within any of this level's tunnels, plus a margin either
   * side — a spot only a smaller skin can stand in must never count as safe. */
  private isInsideAnyTunnel(x: number): boolean {
    const pad = 30; // placeholder: not Henry's number
    return (this.level.tunnels ?? []).some((t) => x >= t.x - pad && x <= t.x + t.w + pad);
  }

  /** The furthest-along place it is fair to put the player back. */
  private bestRespawn(): { x: number; y: number } {
    return this.safeGround.x > this.respawnPoint.x ? this.safeGround : this.respawnPoint;
  }

  private onCheckpoint(cp: Checkpoint): void {
    if (cp.activated) return;
    cp.activate();
    this.respawnPoint = { x: cp.x, y: cp.y };
    this.safeGround = { x: cp.x, y: cp.y };
    play('power');
    this.flashBanner('CHECKPOINT');
  }

  private wakeBoss(): void {
    if (!this.boss || this.bossAwake) return;
    this.bossAwake = true;
    this.boss.setActive(true);
    if (this.boss instanceof Gigalith) this.boss.startHelpers();
    play('roar');
    this.cameras.main.shake(500, 0.01);
    this.flashBanner(this.boss.def.name.toUpperCase() + '!');
    this.events.emit('boss', { hp: this.boss.hp, maxHp: this.boss.maxHp, name: this.boss.def.name });
  }

  private defeatBoss(): void {
    if (!this.boss) return;
    this.finished = true;
    this.clearGalacticEffects();
    this.emitHud();
    this.clearKnightClouds();
    if (this.boss instanceof Gigalith) {
      this.clearRainShadows();
      for (const obj of this.enemyShots.getChildren()) {
        if ((obj as Projectile).texture.key === 'proj-gigalith-sword') (obj as Projectile).disable();
      }
    }
    if (this.boss.def.clearMinionsOnDeath) this.clearBossMinions(this.boss);
    this.events.emit('boss', { hp: 0, maxHp: this.boss.maxHp, name: this.boss.def.name });
    // A hole fight never runs completeLevel: no coins, no best score, no
    // recordLevelClear — see completeHoleFight().
    this.clearPlantWalls();
    if (this.birthday) {
      for (const shot of this.enemyShots.getChildren() as Projectile[]) shot.disable();
    }
    this.boss.defeat(() => {
      if (this.birthday) {
        this.coinsTaken += COIN_REWARD.boss;
        this.bankBirthdayRun();
        play('win');
        this.scene.stop('UI');
        this.scene.start('Birthday', { card: 'shop', levelId: this.originLevelId, cakeSpot: this.cakeSpot });
      } else if (this.isHoleFight) {
        this.completeHoleFight();
      } else {
        this.completeLevel(true);
      }
    });
  }

  /** Winning the hole fight: no rewards, just a small card, then back to the level. */
  private completeHoleFight(): void {
    this.player.setVelocity(0, 0);
    (this.player.body as Phaser.Physics.Arcade.Body).enable = false;
    play('win');
    this.events.emit('holeWin');
  }

  /** Pops every live minion this boss spawned, each with a small puff. */
  private clearBossMinions(boss: BossBase): void {
    for (const obj of this.enemies.getChildren()) {
      const enemy = obj as Enemy;
      if (!enemy.active || enemy.owner !== boss) continue;
      const puff = this.add
        .image(enemy.x, enemy.y - enemy.def.bodyHeight / 2, 'puff')
        .setDepth(19)
        .setScale(0.5);
      this.tweens.add({
        targets: puff,
        scale: 1.1,
        alpha: 0,
        duration: 320,
        onComplete: () => puff.destroy(),
      });
      enemy.die();
    }
  }

  private completeLevel(wasBoss = false): void {
    if (!wasBoss && (this.paused || this.finished)) return;
    if (this.birthday && this.birthday.stage < BIRTHDAY.bossStage) {
      if (!this.player.isAlive) return;
      this.finished = true;
      play('win');
      this.scene.restart({
        levelId: this.originLevelId,
        birthday: {
          stage: this.birthday.stage + 1,
          lives: this.livesLeft,
          coins: this.birthday.coins + this.coinsTaken,
        },
        cakeSpot: this.cakeSpot,
      });
      return;
    }
    this.finished = true;
    this.clearGalacticEffects();
    this.emitHud();

    this.clearKnightClouds();
    this.score += wasBoss ? SCORE.bossClear : SCORE.levelClear;
    if (wasBoss) this.coinsTaken += COIN_REWARD.boss;
    play('win');

    const clearedBefore = loadSave().clearedLevel;
    const save = recordLevelClear(this.level.id, this.score, this.coinsTaken);
    const lastLevelId = LEVELS[LEVELS.length - 1].id;
    const hasNext = this.level.id < lastLevelId && save.unlockedLevel > this.level.id;
    // Beating the Galactic Raider (level 5) is what unlocks Tiny Guy forever.
    const tinyGuyUnlocked = clearedBefore < 5 && save.clearedLevel >= 5;

    this.player.setVelocity(0, 0);
    (this.player.body as Phaser.Physics.Arcade.Body).enable = false;

    this.events.emit('complete', {
      score: this.score,
      coins: this.coinsTaken,
      deaths: this.deaths,
      levelName: this.level.name,
      nextLevelId: hasNext ? this.level.id + 1 : null,
      isBoss: wasBoss,
      totalCoins: save.totalCoins,
      merchant: wasBoss ? 'bob' : 'boo',
      tinyGuyUnlocked,
    });
  }

  /** Big text across the middle of the screen for a moment. */
  flashBanner(text: string): void {
    const banner = this.add
      .text(VIEW.width / 2, 200, text, {
        fontFamily: 'monospace',
        fontSize: '46px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 7,
        align: 'center',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(60);
    this.tweens.add({
      targets: banner,
      alpha: 0,
      y: 160,
      duration: 1400,
      ease: 'Quad.In',
      onComplete: () => banner.destroy(),
    });
  }

  private hudHeld: PowerUpKind | null = null;
  private hudForm: Player['form'] = 'none';

  private emitHud(): void {
    this.hudHeld = this.player.held;
    this.hudForm = this.player.form;
    const attack = this.player.attackDef;
    this.events.emit('hud', {
      score: this.score,
      coins: (this.birthday?.coins ?? 0) + this.coinsTaken,
      held: this.hudHeld,
      charges: this.player.charges,
      nextGalacticColour: this.hudHeld === 'galacticFireball' ? this.player.nextGalacticColour : null,
      galacticForm: this.player.galacticForm,
      galacticHp: this.galacticHp,
      galacticHealthSeconds: Math.ceil(this.galacticHealthTimer?.getRemainingSeconds() ?? 0),
      deaths: this.deaths,
      lives: this.livesLeft,
      form: this.hudForm,
      formLabel:
        (this.player.galacticForm ? 'Galactic ' : '') +
        (this.player.form === 'star' ? POWERUPS.star.label : POWERUPS.mushroom.label) +
        (this.player.formTotalMs === BOUGHT_FORM_MS ? ' — whole level' : ''),
      formMs: this.player.formRemainingMs,
      formTotalMs: this.player.formTotalMs,
      skinLabel: SKINS[this.player.skin].label,
      attackHint: this.player.skin === 'primrose' ? `E = ${this.primroseNext === 'lightning' ? 'lightning' : 'fireball'}` : attack ? attack.hint : null,
      nearlyImpossible: getMode() === 'nearlyImpossible',
      godTomStacks: this.player.godTomStackCount,
    });
    if (this.boss && this.bossAwake) {
      this.events.emit('boss', {
        hp: this.boss.hp,
        maxHp: this.boss.maxHp,
        name: this.boss.def.name,
      });
    }
  }

  // -- Frame ----------------------------------------------------------------

  update(time: number, delta: number): void {
    // A tap that lands on a paused or finished frame must not fire later.
    if (this.paused) {
      clearTouchTaps();
      return;
    }
    for (const trap of this.traps) trap.update(delta);

    if (this.finished || !this.player.isAlive) {
      clearTouchTaps();
      this.touchingIce = false;
      this.standingOnHole = false;
      return;
    }

    this.sampleSafeGround(time);
    // Keep the transformation timer on screen ticking down.
    if (this.player.isTransformed || this.player.form !== this.hudForm || this.player.held !== this.hudHeld ||
        this.galacticHealthTimer || this.player.held === 'galacticCloud') this.emitHud();

    const k = this.keys;
    const left = k.left.isDown || k.a.isDown || touchInput.left;
    const right = k.right.isDown || k.d.isDown || touchInput.right;
    const jumpDown =
      Phaser.Input.Keyboard.JustDown(k.up) ||
      Phaser.Input.Keyboard.JustDown(k.w) ||
      Phaser.Input.Keyboard.JustDown(k.space) ||
      touchInput.jumpPressed;
    const jumpHeld = k.up.isDown || k.w.isDown || k.space.isDown || touchInput.jumpHeld;
    touchInput.jumpPressed = false;

    this.player.onIce = this.touchingIce;
    const jumped = this.player.handleInput(left, right, jumpDown, jumpHeld, time, delta);
    if (jumped.didJump) play('jump');
    if (jumped.didDoubleJump) this.cloudPuff();

    const downPressed =
      Phaser.Input.Keyboard.JustDown(k.down) ||
      Phaser.Input.Keyboard.JustDown(k.s) ||
      touchInput.downPressed;
    touchInput.downPressed = false;
    if (downPressed) {
      // While standing on the hole, Down enters it instead of using a held power-up.
      if (this.hole && this.standingOnHole && !this.isHoleFight) {
        this.openHole();
      } else {
        const used = this.player.usePowerUp(time);
        if (used === 'fire') this.throwFireball();
        if (used === 'blueHeart') this.throwBlueHeart();
        if (used === 'superSword') this.swingSuperSword();
        if (used === 'purple' || used === 'yellow' || used === 'blue') this.throwFireball(used);
        if (used === 'hop') this.cloudPuff();
        if (!used) this.tryScratch(time);
      }
    }

    const attackPressed = Phaser.Input.Keyboard.JustDown(k.e) || touchInput.attackPressed;
    touchInput.attackPressed = false;
    if (attackPressed) {
      if (isGodSkin(this.player.skin)) this.tryGodTomAction();
      else if (this.player.skin === 'primrose') this.firePrimrose();
      else this.tryPlayerAttack(time);
    }

    this.updateCarriedEnemy();
    this.updateThrownEnemies(time);

    if (this.boss && !this.bossAwake && this.player.x > this.boss.x - 780) this.wakeBoss();

    // Fell off the world.
    if (this.player.y > DEATH_Y) this.killPlayer();

    this.touchingIce = false;
    this.standingOnHole = false;
  }
}
