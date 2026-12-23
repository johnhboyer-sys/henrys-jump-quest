// The shared game slice. It knows nothing about pictures: each renderer reads
// this state and the list of events, and draws them its own way.
// Geometry and physics are copied from src/config/levels.ts and src/config/game.ts.

export const VIEW = { w: 1280, h: 720 };
export const FLOOR = 640;
export const WORLD_W = 4480;
export const SHORE_X = 2780; // where Green Hills ends and Shellcracker's Shore begins
const P = { g: 1800, maxFall: 1200, run: 320, accel: 2600, drag: 2200, jump: -760, djump: -700, coyote: 0.11, buffer: 0.14, bounce: -560 };

const ground = (x, w) => ({ x, y: FLOOR, w, h: 80, kind: 'ground' });
const plat = (x, y, w) => ({ x, y, w, h: 24, kind: 'plat' });

export const PLATFORMS = [
  ground(0, 1400), ground(1560, 1040), ground(SHORE_X, 1700),
  plat(520, 500, 200), plat(880, 400, 180), plat(1240, 470, 160),
  plat(1700, 500, 200), plat(2040, 400, 220), plat(2400, 480, 180),
  plat(3260, 460, 200), plat(3960, 460, 200), plat(3610, 330, 200),
];
export const PITS = [[1400, 1560], [2600, 2780]];

const arc = (x, y, n, gap = 56, lift = 46) => {
  const m = (n - 1) / 2;
  return Array.from({ length: n }, (_, i) => ({ x: x + i * gap, y: y - (m * m - (i - m) ** 2) * (lift / Math.max(1, m * m)) }));
};
const row = (x, y, n) => Array.from({ length: n }, (_, i) => ({ x: x + i * 56, y }));

const ENEMY = {
  mushroom: { w: 46, h: 44, speed: 60, stomp: true },
  turtle: { w: 54, h: 42, speed: 70, stomp: true },
  skeleton: { w: 38, h: 54, speed: 65, stomp: true },
  fireFoe: { w: 44, h: 50, speed: 90, stomp: false },
  spider: { w: 46, h: 28, speed: 0, stomp: true },
  butterfly: { w: 70, h: 48, speed: 80, stomp: true, flies: true },
  kitty: { w: 40, h: 34, speed: 110, stomp: true },
  waterGuy: { w: 44, h: 50, speed: 90, stomp: false },
  poisonFlower: { w: 44, h: 50, speed: 0, stomp: false },
  blackWidow: { w: 46, h: 28, speed: 0, stomp: true, hangs: true },
  knight: { w: 46, h: 58, speed: 65, stomp: true },
  dragon: { w: 72, h: 50, speed: 95, stomp: false, flies: true },
  wolf: { w: 48, h: 32, speed: 135, stomp: true },
};
ENEMY.spider.hangs = true;

/** The long level: Green Hills, then Shellcracker's Shore. */
const HOME = {
  id: 'home', w: WORLD_W, platforms: PLATFORMS, pits: PITS, hops: [430, 1600], wake: 3200, turn: 3500, floor: [3300, 4380], start: 3060,
  coins: [...arc(300, 560, 5), ...row(560, 440, 3), ...row(920, 340, 3), ...arc(1420, 540, 4, 46, 60), ...row(1744, 440, 3), ...row(2080, 340, 4), ...arc(2620, 540, 4, 46, 60), ...row(3300, 400, 3), ...row(3650, 270, 3)],
  blocks: [[620, 380, 'coin'], [684, 380, 'cloud'], [748, 380, 'coin'], [1330, 350, 'coin'], [2140, 270, 'fireball'], [3360, 330, 'fireball'], [4060, 330, 'coin']],
  foes: [['mushroom', 830, FLOOR, 640, 960], ['spider', 640, 556, 640, 640], ['skeleton', 1130, FLOOR, 1010, 1190], ['turtle', 1300, FLOOR, 1225, 1370], ['butterfly', 1660, 420, 1500, 1880], ['mushroom', 1960, FLOOR, 1800, 2080], ['mushroom', 2180, 400, 2070, 2230], ['fireFoe', 2360, FLOOR, 2230, 2530], ['turtle', 3080, FLOOR, 2960, 3200], ['skeleton', 2150, FLOOR, 2100, 2220]],
  boss: { kind: 'shellcracker', name: 'Shellcracker', x: 4000, w: 160, h: 130, hp: 6, rear: true },
};
/** One short scene from each of the other worlds: a run, a gap, then that world's boss. They share a floor plan; the cast is their own. */
const scene = (id, cast, boss, far = 2560) => ({
  id, w: 3100, pits: [[1180, 1340]], hops: [430], wake: 1820, turn: 2120, floor: [1920, 3000], start: 1680,
  platforms: [ground(0, 1180), ground(1340, 1760), plat(520, 500, 200), plat(880, 400, 180), plat(1440, 480, 180), plat(1860, 460, 200), plat(far, 460, 200), plat(2210, 312, 200)],
  coins: [...arc(300, 560, 5), ...row(560, 440, 3), ...row(920, 316, 3), ...arc(1200, 540, 4, 46, 60), ...row(1474, 420, 3), ...row(1900, 400, 3), ...row(2250, 252, 3)],
  blocks: [[620, 380, 'coin'], [684, 380, 'cloud'], [748, 380, 'coin'], [1530, 330, 'fireball'], [1960, 330, 'fireball'], [far + 100, 330, 'coin']],
  foes: cast.map((kind, i) => kind && [kind, ...[[640, 566, 640, 640], [830, FLOOR, 640, 960], [1080, FLOOR, 990, 1140], [1270, 420, 1120, 1480], [960, 400, 905, 1035], [1540, FLOOR, 1420, 1660], [1720, FLOOR, 1690, 1800]][i]]).filter(Boolean),
  boss: { x: 2620, hp: 6, rear: false, ...boss },
});
// places in each cast list: hanging under the first ledge, two on the ground, one in the air over the gap, one on the high ledge, two past the gap
export const LEVELS = {
  home: HOME,
  ice: scene('ice', ['spider', 'kitty', 'turtle', 'butterfly', 'mushroom', 'fireFoe', null], { kind: 'botHead', name: 'Boo Boo Bot Head', w: 170, h: 150, reach: 0.64 }),
  castle: scene('castle', ['blackWidow', 'knight', 'skeleton', 'dragon', 'spider', 'wolf', 'knight'], { kind: 'gigalith', name: 'Gigalith', w: 124, h: 154, reach: 0.9 }, 2770),
  party: scene('party', ['spider', 'kitty', 'turtle', 'butterfly', 'mushroom', 'skeleton', null], { kind: 'cake', name: 'Birthday Cake', w: 172, h: 146 }),
  space: scene('space', ['spider', 'fireFoe', 'skeleton', 'butterfly', 'kitty', 'turtle', 'mushroom'], { kind: 'raider', name: 'Galactic Raider', w: 150, h: 190 }),
  storm: scene('storm', ['blackWidow', 'waterGuy', 'poisonFlower', 'butterfly', 'kitty', 'waterGuy', 'poisonFlower'], { kind: 'thunder', name: 'Thunder Raider', w: 176, h: 160, hover: 46 }),
};

export class Sim {
  constructor(level = 'home') { this.hero = 'tom'; this.bot = true; this.L = LEVELS[level]; this.reset(); }

  /** Go to another world, keeping who is playing. */
  go(level) { this.L = LEVELS[level]; this.prev = {}; this.reset(); }

  reset() {
    this.t = 0;
    this.events = [];
    this.score = 0; this.coins = 0; this.lives = 5;
    this.power = null; this.ammo = 0;
    this.won = 0;
    this.cam = 0;
    this.shake = 0;
    this.p = { x: 160, y: FLOOR, vx: 0, vy: 0, w: 42, h: 58, face: 1, ground: true, run: 0, squash: 0, inv: 0, dead: 0, coyote: 0, buf: 0, air: 0, safe: 160, spin: 0, shot: 0 };
    this.coinList = this.L.coins.map((c, i) => ({ ...c, i, got: false }));
    this.blocks = this.L.blocks.map(([x, y, has], i) => ({ x, y, has, i, used: false, bump: 0 }));
    this.enemies = this.L.foes.map(([kind, x, y, left, right]) => ({ kind, ...ENEMY[kind], x, y, y0: y, left, right, dir: -1, t: x * 0.013, dead: 0, id: x }));
    this.items = []; this.shots = []; this.fires = [];
    const B = this.L.boss;
    this.boss = { kind: B.kind, name: B.name, back: B.rear, hover: B.hover || 0, x: B.x, y: FLOOR, vx: 0, vy: 0, w: B.w, h: B.h, face: -1, hp: B.hp, max: B.hp, state: 'sleep', t: 0, hurt: 0, dead: 0, walk: 0, mouth: 0, look: -1, rear: 0, ease: 0 };
  }

  emit(type, x, y, extra) { this.events.push({ type, x, y, ...extra }); }
  takeEvents() { const e = this.events; this.events = []; return e; }

  solids(x) { return this.L.platforms.filter((s) => x > s.x - 60 && x < s.x + s.w + 60); }

  /** A simple player for the demo reel, until someone takes the controls. */
  think() {
    const p = this.p, b = this.boss, key = { right: true, left: false, jump: false, use: false };
    const near = (d) => this.enemies.some((e) => !e.dead && Math.abs(e.y - p.y) < 50 && e.x > p.x && e.x - p.x < d);
    const pit = this.L.pits.some(([a]) => p.x > a - 70 && p.x < a + 17);
    // A hop that began too early to clear the pit: brake and land on the near side.
    if (p.ground) this.from = p.x;
    if (!p.ground && this.L.pits.some(([a]) => this.from < a - 71 && p.x > a - 130 && p.x < a)) { key.right = false; key.left = p.vx > 0; }
    if (p.ground && (near(120) || pit)) this.hold = 0.36;
    if (p.ground && this.L.hops.some((x) => p.x > x && p.x < x + 14)) this.hold = 0.36;
    if (b.state !== 'sleep' && !b.dead && p.x > this.L.wake + 50) {
      const d = b.x - p.x;
      key.right = d > 20; key.left = d < -20;
      if (p.ground && Math.abs(d) < 260 && Math.abs(d) > 120) this.hold = 0.36;
      if (p.ground && Math.abs(d) <= 120) { key.right = p.x < this.L.turn; key.left = !key.right; this.hold = 0.36; }
      if (this.ammo && Math.random() < 0.02) key.use = true;
    }
    if (this.won) { key.right = key.left = false; if (p.ground) this.hold = 0.2; }
    this.hold = Math.max(0, (this.hold || 0) - 1 / 120);
    key.jump = this.hold > 0 && !(p.ground && this.prev?.jump); // let go for a frame so the next press counts
    return key;
  }

  step(dt, input) {
    if (this.stop > 0) { this.stop -= dt; return; } // a hit holds the picture still for a moment
    this.t += dt;
    const p = this.p, k = this.bot ? this.think() : input;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.won) { this.won += dt; if (this.won > 7) { const { hero, bot } = this; this.reset(); this.hero = hero; this.bot = bot; this.emit('restart', 160, FLOOR); return; } }
    this.stepPlayer(dt, k, p);
    this.stepWorld(dt, p);
    if (this.boss) this.stepBoss(dt, this.boss, p);
    const want = Math.max(0, Math.min(this.L.w - VIEW.w, p.x - 480 + p.face * 40));
    this.cam += (want - this.cam) * Math.min(1, dt * 5);
    this.prev = { ...k };
  }

  stepPlayer(dt, k, p) {
    const pressed = k.jump && !this.prev?.jump;
    p.inv = Math.max(0, p.inv - dt); p.shot = Math.max(0, p.shot - dt);
    p.squash += (0 - p.squash) * Math.min(1, dt * 11);
    p.spin = Math.max(0, p.spin - dt * 2.4);
    if (p.dead) {
      p.dead += dt; p.vy += P.g * dt; p.y += p.vy * dt;
      if (p.dead > 0.9) {
        if (this.lives <= 0) { const { hero, bot } = this; this.reset(); this.hero = hero; this.bot = bot; this.emit('restart', 160, FLOOR); return; }
        Object.assign(p, { dead: 0, x: p.safe, y: FLOOR, vx: 0, vy: 0, inv: 2.2 }); this.emit('respawn', p.x, p.y - 30);
      }
      return;
    }
    const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
    if (dir) { p.vx = Math.max(-P.run, Math.min(P.run, p.vx + dir * P.accel * (p.ground ? 1 : 0.85) * dt)); p.face = dir; }
    else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), P.drag * dt);
    p.coyote = p.ground ? P.coyote : p.coyote - dt;
    p.buf = pressed ? P.buffer : p.buf - dt;
    if (p.buf > 0 && p.coyote > 0) { p.vy = P.jump; p.buf = p.coyote = 0; p.ground = false; p.squash = -0.32; this.emit('jump', p.x, p.y); }
    else if (pressed && p.air > 0 && p.coyote <= 0) { p.vy = P.djump; p.air--; p.spin = 1; p.squash = -0.3; this.emit('djump', p.x, p.y); }
    if (!k.jump && p.vy < -260 && !p.bounced) p.vy += 2600 * dt;
    if (p.vy >= 0) p.bounced = false;
    p.vy = Math.min(P.maxFall, p.vy + P.g * dt);
    const py = p.y, was = p.ground, fall = p.vy;
    p.x += p.vx * dt; p.y += p.vy * dt; p.ground = false;
    p.x = Math.max(24, Math.min(this.L.w - 24, p.x));
    for (const s of this.solids(p.x)) {
      const over = p.x + 17 > s.x && p.x - 17 < s.x + s.w;
      if (over && p.vy >= 0 && py <= s.y + 3 && p.y >= s.y) { p.y = s.y; p.vy = 0; p.ground = true; }
      else if (s.kind === 'ground' && p.y > s.y + 6 && over) { p.x = p.x < s.x + s.w / 2 ? s.x - 17 : s.x + s.w + 17; p.vx = 0; }
    }
    for (const b of this.blocks) {
      const top = b.y - 28, bot = b.y + 28;
      if (Math.abs(p.x - b.x) > 46) continue;
      if (p.vy >= 0 && py <= top + 3 && p.y >= top) { p.y = top; p.vy = 0; p.ground = true; }
      else if (p.vy < 0 && py - p.h >= bot - 4 && p.y - p.h < bot && Math.abs(p.x - b.x) < 40) { p.y = bot + p.h; p.vy = 60; this.hitBlock(b); }
    }
    if (p.ground) {
      if (!was && fall > 300) { p.squash = Math.min(0.34, fall / 2600); this.emit('land', p.x, p.y); }
      p.air = this.power === 'cloud' ? 1 : 0;
      p.run += Math.abs(p.vx) * dt * 0.034;
      if (Math.abs(p.vx) > 200 && Math.floor(p.run / Math.PI) !== p.lastStep) { p.lastStep = Math.floor(p.run / Math.PI); this.emit('step', p.x - p.face * 14, p.y); }
      if (p.y === FLOOR && !this.L.pits.some(([a, b]) => p.x > a - 90 && p.x < b + 40)) p.safe = p.x;
    }
    if (p.y > 860) this.die(true);
    if (k.use && !this.prev?.use && this.power === 'fireball' && this.ammo > 0 && p.shot <= 0) {
      this.ammo--; p.shot = 0.32;
      this.shots.push({ x: p.x + p.face * 26, y: p.y - 34, vx: p.face * 620, vy: -60, t: 0 });
      this.emit('shoot', p.x + p.face * 30, p.y - 34);
      if (!this.ammo) this.power = null;
    }
  }

  hitBlock(b) {
    b.bump = 1;
    if (b.used) return;
    b.used = true; this.emit('block', b.x, b.y);
    if (b.has === 'coin') { this.coins++; this.score += 10; this.emit('coin', b.x, b.y - 50); }
    else this.items.push({ kind: b.has, x: b.x, y: b.y - 28, t: 0, vy: -320, vx: 50, dead: false });
  }

  die(fell) {
    const p = this.p;
    if (this.bot && !fell) return;
    if (p.inv > 0 && !fell) return;
    if (!this.bot) this.lives--;
    p.dead = 0.001; p.vy = fell ? 0 : -560; p.ground = false; this.shake = 0.5;
    this.emit('hurt', p.x, Math.min(p.y - 30, 700));
  }

  stepWorld(dt, p) {
    const touch = (o, w, h) => Math.abs(p.x - o.x) < (p.w + w) / 2 - 4 && p.y > o.y - h && p.y - p.h < o.y;
    for (const c of this.coinList) if (!c.got && Math.abs(c.x - p.x) < 34 && Math.abs(c.y - (p.y - 29)) < 44) { c.got = true; this.coins++; this.score += 10; this.emit('coin', c.x, c.y); }
    for (const b of this.blocks) b.bump = Math.max(0, b.bump - dt * 4);
    for (const it of this.items) {
      it.t += dt; it.vy += 1200 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
      for (const s of this.solids(it.x)) if (it.vy > 0 && it.x > s.x && it.x < s.x + s.w && it.y > s.y && it.y < s.y + 40) { it.y = s.y; it.vy = 0; }
      if (it.t > 0.3 && !p.dead && touch(it, 40, 40)) { it.dead = true; this.power = it.kind; this.ammo = it.kind === 'fireball' ? 12 : 0; if (it.kind === 'cloud') p.air = 1; this.score += 150; this.emit('power', p.x, p.y - 30, { kind: it.kind }); }
    }
    this.items = this.items.filter((i) => !i.dead && i.y < 900);
    for (const s of this.shots) {
      s.t += dt; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      for (const q of this.solids(s.x)) if (s.vy > 0 && s.x > q.x && s.x < q.x + q.w && s.y + 10 > q.y && s.y < q.y + 30) { s.y = q.y - 10; s.vy *= -0.62; }
      for (const e of this.enemies) if (!e.dead && Math.abs(e.x - s.x) < e.w / 2 + 8 && s.y > e.y - e.h - 8 && s.y < e.y + 8) { this.kill(e, 'burn'); s.t = 9; }
      const b = this.boss;
      if (!b.dead && b.state !== 'sleep' && Math.abs(b.x - s.x) < b.w / 2 && s.y > b.y - b.h && s.y < b.y) { s.t = 9; this.hitBoss(0.5, s.x, s.y); }
      if (s.t > 2.2) this.emit('fizz', s.x, s.y);
    }
    this.shots = this.shots.filter((s) => s.t <= 2.2);
    for (const e of this.enemies) {
      e.t += dt;
      if (e.dead) { e.dead += dt; continue; }
      if (e.hangs) e.y = e.y0 + 8 + Math.sin(e.t * 1.6) * 12;
      else { e.x += e.dir * e.speed * dt; if (e.x < e.left) e.dir = 1; if (e.x > e.right) e.dir = -1; }
      if (e.flies) e.y = e.y0 + Math.sin(e.t * 2.4) * 34;
      if (p.dead || !touch(e, e.w, e.h)) continue;
      if (p.vy > 60 && p.y < e.y - e.h * 0.35 && (e.stomp || this.bot)) { this.kill(e, 'stomp'); p.vy = P.bounce; p.bounced = true; p.squash = -0.25; if (this.power === 'cloud') p.air = 1; }
      else if (this.bot) this.kill(e, 'stomp');
      else this.die();
    }
  }

  kill(e, how) { e.dead = 0.001; e.how = how; this.score += 50; this.stop = 0.045; this.emit('stomp', e.x, e.y - e.h / 2, { kind: e.kind, how }); }

  hitBoss(n, x, y) {
    const b = this.boss;
    if (b.hurt > 0 && n >= 1) return;
    this.stop = 0.085; b.hp -= n; b.hurt = 0.7; this.shake = 0.4; this.emit('bosshit', x, y);
    if (b.hp <= 0) { b.dead = 0.001; b.vy = -620; this.score += 2000; this.won = 0.001; this.shake = 1; this.fires = []; this.emit('bossdie', b.x, b.y - 70); }
  }

  // Shellcracker's fire comes out of his backside, and he marches at you
  // backwards. This matches the real game (BossBase.faceTarget): keep it.
  stepBoss(dt, b, p) {
    b.hurt = Math.max(0, b.hurt - dt); b.t += dt;
    if (b.dead) { b.dead += dt; b.vy += 1300 * dt; b.y += b.vy * dt; return; }
    if (b.state === 'sleep') { if (p.x > this.L.wake) { b.state = 'roar'; b.t = 0; this.shake = 0.8; this.emit('roar', b.x, b.y - 80); } return; }
    if (b.state !== 'leap') b.face = p.x > b.x ? 1 : -1;
    b.look = b.state === 'roar' || !b.back ? b.face : -b.face; const aim = (b.state === 'tell' && b.next === 'fire') || b.state === 'fire' ? 1 : 0; b.rear += ((b.back ? aim : 0) - b.rear) * Math.min(1, dt * 9); b.charge = (b.charge || 0) + (aim - (b.charge || 0)) * Math.min(1, dt * 7);
    b.ease = Math.max(0, b.ease - dt * 1.1); // the relief afterwards
    if (b.state === 'tell' && aim && b.t > (b.puff ?? 0)) { b.puff = b.t + 0.2; this.emit(b.back ? 'toot' : 'charge', b.x + b.face * (b.back ? 104 : b.w * 0.5), b.y - (b.back ? 52 : b.h * 0.55)); }
    if (b.state === 'roar') { b.mouth = 1; if (b.t > 1.1) { b.state = 'walk'; b.t = 0; } }
    if (b.state === 'walk') {
      b.mouth = 0; b.x += b.face * 105 * (b.ease > 0.3 ? 0.15 : 1) * dt; b.walk += dt * 6;
      if (b.t > 2) { b.n = (b.n || 0) + 1; b.state = 'tell'; b.next = b.n % 3 === 0 ? 'leap' : 'fire'; b.t = 0; }
    }
    if (b.state === 'tell') { if (b.t > (aim ? 1.05 : 0.85)) { b.state = b.next; b.t = 0; b.fired = 0; b.puff = 0; if (b.next === 'leap') { b.vy = -760; b.vx = b.face * 260; } } }
    if (b.state === 'fire') {
      if (b.t > b.fired * 0.28 && b.fired < 3) { b.fired++; const y = b.y - (b.back ? 52 : b.h * 0.78), x = b.x + b.face * (b.back ? 100 : b.w * (this.L.boss.reach || 0.42)); this.fires.push({ x, y, vx: b.face * 300, vy: b.back ? (b.fired - 2) * 34 - 8 : 0, t: 0, to: b.back ? null : FLOOR - 46 + (b.fired - 2) * 14 }); this.emit('bossfire', x, y); }
      if (b.t > 1.1) { b.state = 'walk'; b.t = 0; if (b.back) { b.ease = 1; this.emit('relief', b.x + b.look * 70, b.y - 130); } }
    }
    if (b.state === 'leap') { b.vy += 1500 * dt; b.y += b.vy * dt; b.x += b.vx * dt; if (b.y >= FLOOR) { b.y = FLOOR; b.state = 'walk'; b.t = 0; this.shake = 0.7; this.emit('slam', b.x, b.y); } }
    b.x = Math.max(this.L.floor[0], Math.min(this.L.floor[1], b.x));
    for (const f of this.fires) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.to) f.y += (f.to - f.y) * Math.min(1, dt * 5);
      if (!p.dead && Math.hypot(f.x - p.x, f.y - (p.y - 29)) < 34) { f.t = 9; this.die(); }
    }
    this.fires = this.fires.filter((f) => f.t < 3.2);
    if (p.dead || Math.abs(p.x - b.x) > b.w / 2 + 12 || p.y < b.y - b.h - 4 || p.y - p.h > b.y) return;
    if (p.vy > 60 && p.y < b.y - b.h * 0.54) { this.hitBoss(1, p.x, p.y); p.vy = -640; p.bounced = true; p.squash = -0.3; if (this.power === 'cloud') p.air = 1; }
    else if (!b.hurt) this.die();
  }
}
