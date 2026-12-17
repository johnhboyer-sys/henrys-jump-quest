import Phaser from 'phaser';

/**
 * Art for the level 6-16 expansions: the kitty, Water Guy and Poison Flower enemies, the new bosses,
 * and their projectiles/props. Same one-function-per-texture pattern as
 * BootScene — see `tex` there. Kept in its own file so the two content slices
 * (skins vs. this expansion) never touch the same source lines.
 */

/** Boss art is drawn on this grid. One cell is 4×4 screen pixels. */
const ART_PX = 4;
const LIGHT_HI = 0.52;
const LIGHT_LO = -0.18;

export type Pal = number | { o?: number; d: number; m: number; l: number };

export interface BossPen {
  ell(cx: number, cy: number, w: number, h: number, pal: Pal): void;
  box(x: number, y: number, w: number, h: number, r: number, pal: Pal): void;
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, pal: Pal): void;
  groove(cx: number, cy: number, w: number, h: number, color: number): void;
  line(x1: number, y1: number, x2: number, y2: number, color: number): void;
  dot(x: number, y: number, color: number): void;
  block(x: number, y: number, w: number, h: number, color: number): void;
}

function lightAt(x: number, y: number, cx: number, cy: number, rx: number, ry: number): number {
  const nx = (x + 0.5 - cx) / (rx || 1);
  const ny = (y + 0.5 - cy) / (ry || 1);
  return -nx * 0.7 - ny * 0.9;
}

function resolve(pal: Pal, edge: boolean, light: number): number {
  if (typeof pal === 'number') return pal;
  if (edge && pal.o != null) return pal.o;
  if (light > LIGHT_HI) return pal.l;
  if (light < LIGHT_LO) return pal.d;
  return pal.m;
}

/** Stepped fills, a 1-cell outline, and top-left shading. Coordinates are in art pixels. */
class Pix {
  readonly cols: number;
  readonly rows: number;
  readonly cells: Int32Array;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Int32Array(cols * rows).fill(-1);
  }

  set(x: number, y: number, c: number): void {
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
    this.cells[y * this.cols + x] = c;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, pal: Pal): void {
    if (rx <= 0 || ry <= 0) return;
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(this.cols - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(this.rows - 1, Math.ceil(cy + ry + 1));
    const inside = (x: number, y: number) => {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      return dx * dx + dy * dy <= 1;
    };
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!inside(x, y)) continue;
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        this.set(x, y, resolve(pal, edge, lightAt(x, y, cx, cy, rx, ry)));
      }
    }
  }

  rrect(x: number, y: number, w: number, h: number, rad: number, pal: Pal): void {
    if (w <= 0 || h <= 0) return;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const hw = w / 2;
    const hh = h / 2;
    const rr = Math.max(0, Math.min(rad, hw, hh));
    const x0 = Math.max(0, Math.floor(x - 1));
    const y0 = Math.max(0, Math.floor(y - 1));
    const x1 = Math.min(this.cols - 1, Math.ceil(x + w + 1));
    const y1 = Math.min(this.rows - 1, Math.ceil(y + h + 1));
    const sd = (px: number, py: number) => {
      const qx = Math.abs(px - cx) - (hw - rr);
      const qy = Math.abs(py - cy) - (hh - rr);
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - rr;
    };
    const inside = (ix: number, iy: number) => sd(ix + 0.5, iy + 0.5) <= 0;
    for (let yy = y0; yy <= y1; yy++) {
      for (let xx = x0; xx <= x1; xx++) {
        if (!inside(xx, yy)) continue;
        const edge = !inside(xx - 1, yy) || !inside(xx + 1, yy) || !inside(xx, yy - 1) || !inside(xx, yy + 1);
        this.set(xx, yy, resolve(pal, edge, lightAt(xx, yy, cx, cy, hw, hh)));
      }
    }
  }

  poly(pts: ReadonlyArray<readonly [number, number]>, pal: Pal): void {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let cx = 0;
    let cy = 0;
    for (const [px, py] of pts) {
      minX = Math.min(minX, px);
      minY = Math.min(minY, py);
      maxX = Math.max(maxX, px);
      maxY = Math.max(maxY, py);
      cx += px;
      cy += py;
    }
    cx /= pts.length;
    cy /= pts.length;
    let rx = 0.001;
    let ry = 0.001;
    for (const [px, py] of pts) {
      rx = Math.max(rx, Math.abs(px - cx));
      ry = Math.max(ry, Math.abs(py - cy));
    }
    const inside = (x: number, y: number) => {
      const px = x + 0.5;
      const py = y + 0.5;
      let inn = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inn = !inn;
      }
      return inn;
    };
    const x0 = Math.max(0, Math.floor(minX - 1));
    const y0 = Math.max(0, Math.floor(minY - 1));
    const x1 = Math.min(this.cols - 1, Math.ceil(maxX + 1));
    const y1 = Math.min(this.rows - 1, Math.ceil(maxY + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!inside(x, y)) continue;
        const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        this.set(x, y, resolve(pal, edge, lightAt(x, y, cx, cy, rx, ry)));
      }
    }
  }

  groove(cx: number, cy: number, rx: number, ry: number, color: number): void {
    const hit = (x: number, y: number, rxx: number, ryy: number) => {
      const dx = (x + 0.5 - cx) / rxx;
      const dy = (y + 0.5 - cy) / ryy;
      return dx * dx + dy * dy <= 1;
    };
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(this.cols - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(this.rows - 1, Math.ceil(cy + ry + 1));
    const irx = Math.max(0.4, rx - 0.85);
    const iry = Math.max(0.4, ry - 0.85);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (hit(x, y, rx, ry) && !hit(x, y, irx, iry)) this.set(x, y, color);
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, color: number): void {
    let ix = Math.round(x0);
    let iy = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - ix);
    const dy = -Math.abs(ty - iy);
    const sx = ix < tx ? 1 : -1;
    const sy = iy < ty ? 1 : -1;
    let err = dx + dy;
    for (let n = 0; n < 80; n++) {
      this.set(ix, iy, color);
      if (ix === tx && iy === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ix += sx; }
      if (e2 <= dx) { err += dx; iy += sy; }
    }
  }
}

function pen(p: Pix, ox: number, oy: number): BossPen {
  const s = ART_PX;
  const xOf = (v: number) => (v - ox) / s;
  const yOf = (v: number) => (v - oy) / s;
  return {
    ell(cx, cy, w, h, pal) { p.ellipse(xOf(cx), yOf(cy), w / (2 * s), h / (2 * s), pal); },
    box(x, y, w, h, r, pal) { p.rrect(xOf(x), yOf(y), w / s, h / s, r / s, pal); },
    tri(x1, y1, x2, y2, x3, y3, pal) {
      p.poly([[xOf(x1), yOf(y1)], [xOf(x2), yOf(y2)], [xOf(x3), yOf(y3)]], pal);
    },
    groove(cx, cy, w, h, color) { p.groove(xOf(cx), yOf(cy), w / (2 * s), h / (2 * s), color); },
    line(x1, y1, x2, y2, color) { p.line(xOf(x1), yOf(y1), xOf(x2), yOf(y2), color); },
    dot(x, y, color) { p.set(Math.round(xOf(x)), Math.round(yOf(y)), color); },
    block(x, y, w, h, color) {
      const x0 = Math.round(xOf(x));
      const y0 = Math.round(yOf(y));
      for (let yy = 0; yy < Math.round(h / s); yy++) {
        for (let xx = 0; xx < Math.round(w / s); xx++) p.set(x0 + xx, y0 + yy, color);
      }
    },
  };
}

const EYE_WHITE: Pal = { o: 0x1a100c, d: 0xd5ccb8, m: 0xfff6e8, l: 0xffffff };

/** White of the eye, iris, pupil, and a top-left catchlight. `r` is the old circle radius in screen pixels. */
export function bossEye(a: BossPen, cx: number, cy: number, r: number, iris: Pal, pupil: number): void {
  a.ell(cx, cy, r * 2, r * 2, EYE_WHITE);
  a.ell(cx + r * 0.12, cy + r * 0.16, r * 1.15, r * 1.15, iris);
  a.ell(cx + r * 0.22, cy + r * 0.22, r * 0.48, r * 0.48, pupil);
  a.dot(cx - r * 0.38, cy - r * 0.42, 0xffffff);
}

/**
 * Bake one boss texture. `anchor` 'bottom' sits the grid on the bottom edge
 * when the frame size is not a multiple of 4, so feet stay on that edge.
 * Caller sets NEAREST on the texture; this helper does not touch filtering.
 */
export function drawPixelArt(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  anchor: 'top' | 'bottom',
  paint: (a: BossPen) => void,
): void {
  const cols = Math.floor(w / ART_PX);
  const rows = Math.floor(h / ART_PX);
  const ox = anchor === 'bottom' ? w - cols * ART_PX : 0;
  const oy = anchor === 'bottom' ? h - rows * ART_PX : 0;
  const pix = new Pix(cols, rows);
  paint(pen(pix, ox, oy));
  for (let y = 0; y < rows; y++) {
    let x = 0;
    while (x < cols) {
      const c = pix.cells[y * cols + x];
      if (c < 0) { x++; continue; }
      let x2 = x + 1;
      while (x2 < cols && pix.cells[y * cols + x2] === c) x2++;
      g.fillStyle(c, 1);
      g.fillRect(ox + x * ART_PX, oy + y * ART_PX, (x2 - x) * ART_PX, ART_PX);
      x = x2;
    }
  }
}

function paintCake(a: BossPen): void {
  const berry: Pal = { o: 0x3a1430, d: 0x5c2048, m: 0x792855, l: 0xa04078 };
  const pink: Pal = { o: 0x8a3858, d: 0xc45878, m: 0xeb7b95, l: 0xffb0c4 };
  const frost: Pal = { o: 0xc08898, d: 0xf0b8c8, m: 0xffd3df, l: 0xfff0f4 };
  const cream: Pal = { o: 0xc0a090, d: 0xf0c8a8, m: 0xffedf1, l: 0xffffff };
  const jam: Pal = { o: 0xa06030, d: 0xd08848, m: 0xfcba83, l: 0xffe0b0 };
  const tier: Pal = { o: 0x5c1840, d: 0x802858, m: 0xa23973, l: 0xc85890 };
  const eye: Pal = { o: 0x241018, d: 0x3a2030, m: 0x472542, l: 0x6a3850 };
  a.box(2, 92, 180, 64, 12, berry);
  a.box(8, 90, 168, 54, 10, pink);
  a.box(10, 116, 164, 12, 2, jam);
  a.box(22, 48, 140, 54, 12, tier);
  a.box(20, 46, 144, 30, 10, frost);
  a.box(8, 84, 168, 16, 6, cream);
  for (const x of [28, 52, 76, 100, 124, 148]) a.tri(x - 6, 98, x + 6, 98, x, 112, cream);
  for (const x of [18, 40, 62, 84, 106, 128, 150, 172]) a.ell(x, 104, 12, 12, 0xfff6f8);
  const colours = [
    [0xff597b, 0xc43858, 0xffc0cc],
    [0x53d8e0, 0x2098a8, 0xc8f8ff],
    [0x9e6afa, 0x6840c0, 0xdcc8ff],
    [0xff8c45, 0xd06020, 0xffd0a8],
    [0x6bdd73, 0x309848, 0xc8f8c8],
  ] as const;
  colours.forEach(([mid, dark, light], i) => {
    const x = 36 + i * 26;
    const cx = x + 4;
    a.block(cx - 8, 12, 16, 8, 0xff9838);
    a.block(cx - 6, 8, 12, 6, 0xffe969);
    a.block(cx - 2, 4, 4, 6, 0xfff8d0);
    a.block(cx - 4, 10, 8, 4, 0xfff6a0);
    a.block(x, 20, 12, 32, mid);
    a.block(x, 20, 4, 32, light);
    a.block(x + 8, 20, 4, 32, dark);
    a.block(x, 32, 12, 4, 0xfff0bf);
  });
  bossEye(a, 70, 70, 8, eye, 0x1a0810);
  bossEye(a, 114, 70, 8, eye, 0x1a0810);
  a.box(80, 78, 24, 12, 5, { o: 0x241018, d: 0x3a2030, m: 0x472542, l: 0x5a3044 });
  a.ell(92, 86, 14, 7, { o: 0xa04058, d: 0xd05878, m: 0xff738a, l: 0xffb0c0 });
}

function paintGigalith(a: BossPen): void {
  const cape: Pal = { o: 0x16141c, d: 0x2a2834, m: 0x363342, l: 0x524e60 };
  const caper: Pal = { o: 0x3a1824, d: 0x6a2838, m: 0x853a50, l: 0xb05868 };
  const armour: Pal = { o: 0x10141c, d: 0x242a36, m: 0x343c4c, l: 0x586278 };
  const steel: Pal = { o: 0x2a3442, d: 0x5a6878, m: 0x8391a3, l: 0xc5d0dc };
  const boot: Pal = { o: 0x242a34, d: 0x4a5566, m: 0x6a7888, l: 0x98a6b4 };
  const paul: Pal = { o: 0x1c2430, d: 0x3a4858, m: 0x526177, l: 0x8aa0b4 };
  const helm: Pal = { o: 0x14181e, d: 0x3a4452, m: 0x687888, l: 0xa8b6c4 };
  const skin: Pal = { o: 0x3a2420, d: 0x7a5048, m: 0xa16e65, l: 0xd09a88 };
  const gaunt: Pal = { o: 0x5a4830, d: 0xb89868, m: 0xe2c58c, l: 0xffe8b8 };
  const gold: Pal = { o: 0x6a5010, d: 0xc49830, m: 0xffe27a, l: 0xfff6c0 };
  a.tri(21, 133, 42, 55, 79, 143, cape);
  a.tri(22, 124, 49, 53, 75, 137, caper);
  a.box(45, 48, 87, 91, 16, armour);
  a.box(50, 104, 34, 40, 6, armour);
  a.box(94, 104, 34, 40, 6, armour);
  a.box(45, 140, 44, 14, 4, boot);
  a.box(91, 140, 48, 14, 4, boot);
  a.box(52, 52, 75, 57, 12, steel);
  a.tri(59, 62, 115, 62, 90, 89, { o: 0x5a6878, d: 0x9aa8b4, m: 0xbcc8d2, l: 0xe8f0f4 });
  a.box(52, 107, 75, 10, 2, { o: 0x1c2430, d: 0x343e4e, m: 0x4b586d, l: 0x6a7888 });
  a.box(83, 103, 15, 18, 3, gold);
  a.ell(46, 66, 40, 36, paul);
  a.ell(132, 65, 42, 36, paul);
  a.ell(46, 60, 32, 20, { o: 0x3a4858, d: 0x7a8c9e, m: 0xa2b2c3, l: 0xd8e4ee });
  a.ell(132, 59, 34, 20, { o: 0x3a4858, d: 0x7a8c9e, m: 0xa2b2c3, l: 0xd8e4ee });
  a.box(131, 70, 26, 32, 8, { o: 0x2a3442, d: 0x4a5868, m: 0x677689, l: 0x98a6b6 });
  a.box(61, 6, 60, 50, 12, helm);
  a.box(70, 10, 42, 8, 2, { o: 0x687888, d: 0xb0bcc6, m: 0xc5d1da, l: 0xf0f6fa });
  a.box(74, 26, 40, 12, 3, { o: 0x101318, d: 0x1c2028, m: 0x242730, l: 0x3a404c });
  a.block(100, 29, 14, 4, 0xffcc77);
  a.block(104, 30, 6, 2, 0xfff0c0);
  a.line(94, 40, 94, 50, 0x414b5b);
  a.line(103, 40, 103, 50, 0x414b5b);
  a.line(112, 40, 112, 50, 0x414b5b);
  a.box(24, 76, 32, 32, 8, armour);
  a.box(28, 96, 24, 22, 6, skin);
  a.ell(40, 118, 30, 26, gaunt);
  a.ell(36, 114, 10, 8, 0xfff0c8);
}

function paintGardener(a: BossPen): void {
  const soil: Pal = { o: 0x24140c, d: 0x4a301c, m: 0x6b472d, l: 0x9a6a42 };
  const over: Pal = { o: 0x102010, d: 0x246838, m: 0x438c54, l: 0x78c080 };
  const hat: Pal = { o: 0x101c0c, d: 0x1c3818, m: 0x314f27, l: 0x527848 };
  const can: Pal = { o: 0x1c3040, d: 0x487088, m: 0x6d9dbc, l: 0xb4d4e8 };
  const eye: Pal = { o: 0x243028, d: 0x8aaa70, m: 0xc9e3a0, l: 0xf4ffe0 };
  a.ell(95, 100, 150, 112, soil);
  a.groove(95, 96, 110, 70, 0x24140c);
  a.ell(78, 88, 36, 24, { o: 0x24140c, d: 0x5a3c24, m: 0x7a5638, l: 0xa87850 });
  a.ell(116, 92, 34, 22, { o: 0x24140c, d: 0x5a3c24, m: 0x7a5638, l: 0xa87850 });
  a.box(64, 92, 68, 68, 8, over);
  a.ell(98, 118, 10, 10, 0xf1e4b8);
  a.ell(98, 118, 5, 5, 0x243018);
  a.box(30, 34, 130, 14, 4, hat);
  a.box(52, 6, 86, 36, 10, hat);
  a.box(58, 30, 74, 8, 3, { o: 0x101c0c, d: 0x3a6830, m: 0x527848, l: 0x78a060 });
  bossEye(a, 72, 76, 11, eye, 0x142018);
  bossEye(a, 116, 76, 11, eye, 0x142018);
  a.line(86, 88, 110, 88, 0x243018);
  a.box(142, 102, 28, 40, 5, can);
  a.box(146, 98, 20, 8, 2, { o: 0x1c3040, d: 0x88b0c8, m: 0xb4d4e8, l: 0xe8f6ff });
  a.block(166, 108, 8, 8, 0xd0e8f8);
  a.block(170, 112, 8, 16, 0x6d9dbc);
  a.block(166, 124, 8, 8, 0xd0e8f8);
  a.block(128, 104, 16, 8, 0x6d9dbc);
  a.ell(126, 108, 12, 12, { o: 0x1c3040, d: 0x88b0c8, m: 0xd0e8f8, l: 0xf4fcff });
}

function paintThunder(a: BossPen): void {
  const cloud: Pal = { o: 0x101820, d: 0x243044, m: 0x3a4c68, l: 0x7a94b8 };
  const cloudH: Pal = { o: 0x101820, d: 0x304058, m: 0x4a6284, l: 0x9ab4d4 };
  const eye: Pal = { o: 0x101820, d: 0x6890c0, m: 0xb8d6ff, l: 0xf0f8ff };
  a.ell(90, 88, 160, 70, cloud);
  a.ell(48, 64, 72, 70, cloud);
  a.ell(140, 66, 74, 72, cloud);
  a.ell(96, 48, 92, 86, cloudH);
  bossEye(a, 68, 78, 10, eye, 0x101820);
  bossEye(a, 118, 78, 10, eye, 0x101820);
  a.line(52, 66, 76, 74, 0x101820);
  a.line(134, 66, 110, 74, 0x101820);
  const steps = [
    [100, 100, 24, 12],
    [76, 108, 28, 12],
    [104, 116, 24, 12],
    [84, 124, 20, 12],
  ] as const;
  for (const [x, y, w, h] of steps) a.block(x - 4, y - 4, w + 8, h + 4, 0x6a5010);
  for (const [x, y, w, h] of steps) a.block(x, y, w, h, 0xffe967);
  for (const [x, y, w] of steps) a.block(x + 4, y, Math.max(4, w - 8), 8, 0xfffce0);
}

function paintMom(a: BossPen): void {
  const hair: Pal = { o: 0x7a5c10, d: 0xc9a22a, m: 0xf2d24a, l: 0xfff4b0 };
  const shell: Pal = { o: 0x143024, d: 0x2a6844, m: 0x3a8f5e, l: 0x68c484 };
  const head: Pal = { o: 0x1a4024, d: 0x58a858, m: 0x8fd88a, l: 0xd0f4b8 };
  const lip: Pal = { o: 0x6a2848, d: 0xa04868, m: 0xc9678f, l: 0xf4a8c0 };
  const pink: Pal = { o: 0x6a0848, d: 0xa01460, m: 0xd11a7a, l: 0xff58a0 };
  const foot: Pal = { o: 0x1a4018, d: 0x3e8a32, m: 0x6bc45a, l: 0x98e080 };
  a.ell(105, 44, 166, 84, hair);
  a.ell(105, 118, 150, 108, shell);
  a.groove(105, 122, 120, 78, 0x143024);
  a.ell(48, 78, 70, 34, hair);
  a.ell(152, 78, 48, 30, hair);
  a.box(52, 162, 40, 26, 10, foot);
  a.box(122, 162, 40, 26, 10, foot);
  a.line(22, 88, 44, 96, 0x143024);
  a.line(74, 86, 52, 96, 0x143024);
  a.ell(40, 114, 66, 58, head);
  bossEye(a, 36, 104, 11, pink, 0x3a0620);
  bossEye(a, 56, 102, 11, pink, 0x3a0620);
  a.ell(38, 128, 28, 12, lip);
  a.ell(38, 130, 14, 6, 0xff8aa8);
}

function paintKitty(a: BossPen): void {
  const cloak: Pal = { o: 0x100818, d: 0x1c1438, m: 0x2a1d54, l: 0x463888 };
  const cloak2: Pal = { o: 0x181038, d: 0x282058, m: 0x372a6e, l: 0x5a48a4 };
  const plate: Pal = { o: 0x241848, d: 0x4a3c90, m: 0x6b5bb0, l: 0x9a88e0 };
  const chest: Pal = { o: 0x1c1440, d: 0x342868, m: 0x4a3a8f, l: 0x6e58b8 };
  const breast: Pal = { o: 0x342868, d: 0x5848a0, m: 0x7a68c4, l: 0xb0a0ea };
  const helm: Pal = { o: 0x1c1448, d: 0x3c3080, m: 0x5b4aa3, l: 0x8c78d4 };
  const gold: Pal = { o: 0x6a5010, d: 0xc49830, m: 0xffe27a, l: 0xfff6c0 };
  const fur: Pal = { o: 0x3a2414, d: 0x8a6438, m: 0xb9895a, l: 0xe8c498 };
  const ear: Pal = { o: 0x6a4830, d: 0xb08860, m: 0xd8ae7e, l: 0xf4d8b0 };
  const tail: Pal = { o: 0x2a1848, d: 0x4a3890, m: 0x6b53c4, l: 0x9880ea };
  const glow: Pal = { o: 0x084858, d: 0x2a98b0, m: 0x7ef0ff, l: 0xe8ffff };
  a.ell(148, 158, 30, 44, tail);
  a.box(150, 124, 16, 36, 6, tail);
  a.tri(85, 70, 160, 200, 10, 200, cloak);
  a.tri(85, 84, 142, 194, 28, 194, cloak2);
  a.box(20, 88, 40, 26, 10, plate);
  a.box(110, 88, 40, 26, 10, plate);
  a.box(52, 92, 66, 56, 12, chest);
  a.box(60, 100, 50, 18, 8, breast);
  a.ell(85, 48, 70, 58, fur);
  a.box(52, 20, 66, 18, 8, helm);
  a.tri(56, 24, 66, 4, 76, 22, fur);
  a.tri(94, 22, 104, 4, 114, 24, fur);
  a.tri(61, 20, 67, 10, 72, 19, ear);
  a.tri(98, 19, 103, 10, 109, 20, ear);
  a.tri(85, 2, 96, 18, 74, 18, gold);
  bossEye(a, 72, 48, 9, glow, 0x083038);
  bossEye(a, 98, 48, 9, glow, 0x083038);
  a.tri(80, 56, 90, 56, 85, 64, 0x4a3018);
  a.line(58, 52, 74, 50, 0xfff6e8);
  a.line(58, 58, 74, 58, 0xfff6e8);
  a.line(96, 50, 112, 52, 0xfff6e8);
  a.line(96, 58, 112, 58, 0xfff6e8);
}

function paintDad(a: BossPen): void {
  const hair: Pal = { o: 0x24140c, d: 0x3e2414, m: 0x5a3a20, l: 0x8a5c38 };
  const shell: Pal = { o: 0x242c10, d: 0x465228, m: 0x6b7a3a, l: 0x96a858 };
  const scute: Pal = { o: 0x242c10, d: 0x546030, m: 0x7c8c48, l: 0xa8b868 };
  const head: Pal = { o: 0x2a3314, d: 0x5c7434, m: 0x8aa050, l: 0xb8cc78 };
  const foot: Pal = { o: 0x2a3314, d: 0x546030, m: 0x76863f, l: 0x9aaa58 };
  const spike: Pal = { o: 0x5a5030, d: 0xb0a070, m: 0xd8c98a, l: 0xf4e8c0 };
  const jaw: Pal = { o: 0x6a5410, d: 0xc49a22, m: 0xf5d94a, l: 0xfff4a8 };
  const red: Pal = { o: 0x6a0808, d: 0xa01010, m: 0xd11a1a, l: 0xff4444 };
  a.ell(105, 30, 90, 40, hair);
  a.tri(70, 22, 90, 2, 100, 24, hair);
  a.tri(100, 22, 118, 2, 130, 22, hair);
  a.ell(105, 98, 150, 110, shell);
  a.groove(105, 102, 120, 80, 0x242c10);
  a.ell(90, 78, 36, 24, scute);
  a.ell(126, 84, 36, 24, scute);
  a.ell(108, 108, 44, 26, scute);
  for (const [sx, sy] of [[70, 54], [105, 44], [140, 54], [55, 80], [155, 80]] as const) {
    a.tri(sx, sy - 12, sx - 12, sy + 16, sx + 12, sy + 16, spike);
  }
  a.box(52, 142, 40, 26, 10, foot);
  a.box(122, 142, 40, 26, 10, foot);
  a.line(16, 66, 42, 74, 0x1c220c);
  a.line(76, 64, 52, 74, 0x1c220c);
  a.ell(38, 94, 66, 58, head);
  a.tri(4, 90, 40, 80, 40, 100, jaw);
  a.tri(12, 94, 22, 94, 17, 112, 0xfff8ee);
  a.tri(26, 96, 36, 96, 31, 114, 0xfff8ee);
  bossEye(a, 34, 84, 10, red, 0x3a0606);
  bossEye(a, 54, 82, 10, red, 0x3a0606);
}

export function makeExpansionArt(scene: Phaser.Scene): void {
  /** Draw into a throwaway Graphics and bake it into a texture. */
  function tex(key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void, crisp = false): void {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
    if (crisp) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  // placeholder: not Henry's number (cake, hat and candy geometry)
  tex('boss-birthdayCake', 184, 156, (g) => drawPixelArt(g, 184, 156, 'top', paintCake), true);
  tex('birthday-cake', 44, 38, (g) => {
    g.fillStyle(0x792855).fillRoundedRect(1, 20, 42, 17, 5);
    g.fillStyle(0xeb7b95).fillRoundedRect(3, 18, 38, 16, 4);
    g.fillStyle(0xffe1ed).fillRoundedRect(3, 16, 38, 9, 4);
    g.fillStyle(0xfcba83).fillRect(3, 29, 38, 3);
    for (let x = 10; x <= 34; x += 8) {
      g.fillStyle(0x6852c8).fillRect(x - 1, 8, 3, 10);
      g.fillStyle(0xffac3e).fillEllipse(x, 5, 5, 8);
    }
  });
  tex('birthday-hat', 28, 28, (g) => {
    g.fillStyle(0x682455).fillTriangle(2, 25, 12, 3, 27, 25);
    g.fillStyle(0xfc537e).fillTriangle(4, 24, 12, 5, 25, 24);
    g.fillStyle(0xffd75a).fillTriangle(8, 15, 15, 11, 19, 17);
    g.fillStyle(0x72e6e9).fillTriangle(5, 23, 20, 17, 24, 23);
    g.fillStyle(0xfff3b0).fillCircle(12, 4, 4);
    g.fillRoundedRect(3, 23, 23, 4, 2);
  });
  [0xff4f64, 0xff9c42, 0xffda43, 0x54cf67, 0xa382ff].forEach((colour, i) => {
    tex(`proj-skittle-${i}`, 16, 16, (g) => {
      g.fillStyle(0x532b5b).fillCircle(8, 8, 8);
      g.fillStyle(colour).fillCircle(8, 8, 6);
      g.fillStyle(0xffffff, 0.8).fillEllipse(6, 5, 5, 3);
    });
  });

  // placeholder: not Henry's number (knight, sword and stone tile geometry)
  tex('boss-gigalith', 174, 154, (g) => drawPixelArt(g, 174, 154, 'bottom', paintGigalith), true);

  tex('proj-gigalith-sword', 24, 78, (g) => {
    g.fillStyle(0x59463d).fillRect(9, 1, 6, 17);
    g.fillStyle(0xc7a66c).fillRoundedRect(1, 15, 22, 7, 3);
    g.fillStyle(0x8693a6).fillRect(5, 22, 14, 41);
    g.fillTriangle(5, 63, 19, 63, 12, 78);
    g.fillStyle(0xe0eaf1).fillRect(12, 22, 5, 40);
    g.fillTriangle(12, 62, 17, 62, 12, 75);
  });

  for (const [kind, height] of [['ground', 64], ['platform', 24]] as const) {
    tex(`tile-${kind}-stone`, 64, height, (g) => {
      g.fillStyle(0x363b47).fillRect(0, 0, 64, height);
      for (let y = 2; y < height; y += 21) {
        const seam = y === 23 ? 18 : 40;
        g.fillStyle(0x6e7887).fillRect(1, y, seam - 2, 17);
        g.fillRect(seam + 1, y, 63 - seam, 17);
        g.fillStyle(0x8994a1).fillRect(1, y, seam - 2, 3);
        g.fillRect(seam + 1, y, 63 - seam, 3);
      }
      g.fillStyle(0xa0acba).fillRect(0, 0, 64, 3);
    });
  }

  // placeholder: not Henry's number (galactic projectile and health art).
  for (const [colour, rim, core] of [
    ['purple', 0x9251ee, 0xe8baff],
    ['yellow', 0xe5ab23, 0xfff48d],
    ['blue', 0x487ce9, 0xa6f4ff],
  ] as const) {
    tex(`proj-galactic-${colour}`, 32, 32, (g) => {
      g.fillStyle(rim, 0.35);
      g.fillCircle(16, 16, 16);
      g.fillStyle(rim);
      g.fillCircle(16, 16, 12);
      g.fillStyle(core);
      g.fillCircle(16, 16, 7);
      g.fillStyle(0xffffff);
      g.fillCircle(13, 13, 2);
      g.fillCircle(19, 13, 2);
      g.fillRect(4, 19, 4, 1);
      g.fillRect(23, 7, 4, 1);
    });
  }

  tex('pw-galactic-health', 46, 32, (g) => {
    g.fillStyle(0x381c62);
    g.fillRoundedRect(0, 4, 46, 24, 6);
    g.fillStyle(0xa458ef);
    g.fillRoundedRect(4, 8, 38, 16, 4);
    g.fillStyle(0xf4dfff);
    g.fillRect(21, 10, 4, 12);
    g.fillRect(17, 14, 12, 4);
  });

  // The thrown Blue Heart points up and leaves a small blue trail.
  tex('proj-blueheart', 24, 28, (g) => { // placeholder: not Henry's number
    g.fillStyle(0xa7edff, 1); g.fillTriangle(7, 18, 17, 18, 12, 27); // placeholder: not Henry's number
    g.fillStyle(0x258eea, 1); g.fillTriangle(2, 12, 22, 12, 12, 1); // placeholder: not Henry's number
    g.fillCircle(7, 13, 5); g.fillCircle(17, 13, 5); // placeholder: not Henry's number
    g.fillStyle(0xa7edff, 1); g.fillCircle(12, 7, 2); // placeholder: not Henry's number
  });

  tex('enemy-skeleton', 50, 60, (g) => { // placeholder: not Henry's number
    g.lineStyle(6, 0xc3b69b); g.lineBetween(24, 22, 24, 47); g.lineBetween(24, 43, 14, 56); g.lineBetween(24, 43, 34, 56); // placeholder: not Henry's number
    g.lineStyle(5, 0xe9dcc0); g.lineBetween(17, 29, 8, 43); g.lineBetween(31, 29, 42, 39); // placeholder: not Henry's number
    g.fillStyle(0xf5ead2); g.fillRoundedRect(10, 2, 30, 24, 8); g.fillRoundedRect(15, 20, 20, 9, 3); // placeholder: not Henry's number
    g.fillEllipse(24, 32, 23, 5); g.fillEllipse(24, 39, 20, 5); g.fillEllipse(24, 46, 18, 5); // placeholder: not Henry's number
    g.fillStyle(0x312b35); g.fillCircle(19, 13, 4); g.fillCircle(31, 13, 4); g.fillTriangle(25, 16, 22, 21, 28, 21); // placeholder: not Henry's number
  });

  for (const widow of [false, true]) {
    tex(widow ? 'enemy-blackWidow' : 'enemy-spider', 62, 38, (g) => { // placeholder: not Henry's number
      g.lineStyle(4, widow ? 0x272134 : 0x59425a); // placeholder: not Henry's number
      for (const x of [13, 23, 39, 49]) { // placeholder: not Henry's number
        g.beginPath(); g.moveTo(31, 25); g.lineTo(x, 15); g.lineTo(x - 6, 34); g.strokePath(); // placeholder: not Henry's number
        g.beginPath(); g.moveTo(31, 27); g.lineTo(x + 4, 23); g.lineTo(x + 8, 37); g.strokePath(); // placeholder: not Henry's number
      }
      g.fillStyle(widow ? 0x231d2e : 0x8b5d87); g.fillEllipse(31, 18, 36, 30); g.fillEllipse(32, 28, 25, 17); // placeholder: not Henry's number
      if (widow) {
        g.fillStyle(0xff4356); g.fillTriangle(23, 8, 39, 8, 31, 17); g.fillTriangle(23, 24, 39, 24, 31, 15); // placeholder: not Henry's number
      }
      g.fillStyle(0xffdc8d); g.fillCircle(26, 28, 2); g.fillCircle(37, 28, 2); // placeholder: not Henry's number
      g.fillStyle(0xfff4d9); g.fillTriangle(24, 32, 29, 32, 27, 37); g.fillTriangle(35, 32, 40, 32, 37, 37); // placeholder: not Henry's number
    });
  }

  tex('enemy-knight', 54, 64, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x334259); g.fillRoundedRect(8, 25, 38, 29, 8); g.fillRoundedRect(9, 51, 15, 13, 3); g.fillRoundedRect(30, 51, 15, 13, 3); // placeholder: not Henry's number
    g.fillStyle(0xa3b3c6); g.fillRoundedRect(12, 5, 34, 28, 9); g.fillRoundedRect(13, 31, 28, 20, 6); // placeholder: not Henry's number
    g.fillStyle(0xe5edf0); g.fillRoundedRect(15, 8, 27, 10, 4); g.fillCircle(10, 35, 8); g.fillCircle(44, 35, 8); // placeholder: not Henry's number
    g.fillStyle(0x34435a); g.fillRoundedRect(19, 18, 24, 7, 2); // placeholder: not Henry's number
    g.fillStyle(0xf5df90); g.fillCircle(34, 21, 2); g.fillCircle(40, 21, 2); // placeholder: not Henry's number
  });

  const swordColors = [
    ['gray', 0xa6b7c9, 0x52657c],
    ['blue', 0x60dfff, 0x2c6ccc],
    ['red', 0xfb654b, 0x9d3235],
    ['super', 0x9144e7, 0x6a2eaa],
  ] as const; // placeholder: not Henry's number
  for (const [name, blade, guard] of swordColors) {
    tex(`knight-sword-${name}`, 26, 60, (g) => { // placeholder: not Henry's number
      g.fillStyle(blade); g.fillTriangle(6, 12, 20, 12, 13, 1); g.fillRoundedRect(6, 11, 14, 30, 2); // placeholder: not Henry's number
      if (name === 'super') {
        // Twin curved bands run diagonally across the purple blade.
        g.lineStyle(3, 0xff9e2c); g.beginPath(); g.moveTo(8, 32); g.lineTo(12, 28); g.lineTo(16, 26); g.lineTo(18, 21); g.strokePath(); // placeholder: not Henry's number
        g.lineStyle(3, 0x3dc5ff); g.beginPath(); g.moveTo(8, 38); g.lineTo(12, 34); g.lineTo(16, 32); g.lineTo(18, 27); g.strokePath(); // placeholder: not Henry's number
      } else {
        g.lineStyle(2, 0xe6f4ff, 0.8); g.lineBetween(11, 12, 11, 38); // placeholder: not Henry's number
      }
      if (name === 'super') {
        // Henry's drawing: thick brown and orange stripes, a little purple.
        g.fillStyle(0x7b4a2e); g.fillRect(9, 42, 8, 14);
        g.fillStyle(0xf18b26); g.fillRect(9, 45, 8, 3); g.fillRect(9, 53, 8, 3);
        g.fillStyle(0x9144e7); g.fillRect(9, 50, 8, 2);
      } else {
        g.fillStyle(0x7b4a2e); g.fillRect(10, 42, 6, 14); // placeholder: not Henry's number
      }
      g.fillStyle(guard); g.fillRoundedRect(2, 39, 22, 6, 3); g.fillCircle(13, 56, 4); // placeholder: not Henry's number
    });
  }

  tex('enemy-dragon', 86, 60, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x265a49); g.fillTriangle(46, 39, 8, 7, 21, 38); g.fillTriangle(57, 39, 39, 2, 38, 41); // placeholder: not Henry's number
    g.fillStyle(0x64bb78); g.fillTriangle(38, 46, 1, 58, 16, 35); g.fillEllipse(48, 42, 55, 34); g.fillRoundedRect(56, 15, 28, 27, 8); // placeholder: not Henry's number
    g.fillStyle(0xcde592); g.fillEllipse(48, 48, 30, 18); g.fillTriangle(56, 17, 60, 5, 66, 17); g.fillTriangle(68, 17, 74, 4, 77, 17); // placeholder: not Henry's number
    g.fillStyle(0xffe071); g.fillCircle(72, 24, 5); g.fillStyle(0x203830); g.fillEllipse(73, 24, 3, 7); g.fillCircle(81, 34, 2); // placeholder: not Henry's number
  });

  tex('enemy-wolf', 62, 40, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x57627b); g.fillTriangle(19, 27, 1, 10, 5, 31); g.fillEllipse(28, 26, 43, 22); // placeholder: not Henry's number
    g.fillRoundedRect(13, 29, 9, 11, 3); g.fillRoundedRect(38, 29, 9, 11, 3); // placeholder: not Henry's number
    g.fillStyle(0x8592a6); g.fillEllipse(45, 21, 26, 24); g.fillTriangle(35, 15, 32, 1, 45, 11); g.fillTriangle(45, 14, 49, 2, 53, 15); // placeholder: not Henry's number
    g.fillStyle(0xb6c0ca); g.fillRoundedRect(44, 21, 17, 10, 4); g.fillStyle(0x252a3b); g.fillCircle(58, 23, 3); // placeholder: not Henry's number
    g.fillStyle(0xffcf62); g.fillCircle(49, 18, 3); g.fillStyle(0xfff7ed); g.fillTriangle(50, 29, 56, 29, 52, 36); // placeholder: not Henry's number
  });

  tex('proj-boomerang', 26, 26, (g) => { // placeholder: not Henry's number
    g.lineStyle(6, 0x713f25); g.beginPath(); g.moveTo(4, 20); g.lineTo(14, 8); g.lineTo(22, 17); g.strokePath(); // placeholder: not Henry's number
    g.lineStyle(3, 0xffba69); g.beginPath(); g.moveTo(4, 19); g.lineTo(14, 7); g.lineTo(22, 16); g.strokePath(); // placeholder: not Henry's number
  });

  tex('proj-dragon-lightning', 22, 22, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x699cff); g.fillCircle(11, 11, 10); g.fillStyle(0xfff0a3); // placeholder: not Henry's number
    g.fillTriangle(11, 3, 6, 12, 15, 10); g.fillTriangle(15, 10, 10, 19, 8, 11); // placeholder: not Henry's number
  });

  tex('proj-knight-cloud', 34, 34, (g) => { // placeholder: not Henry's number
    g.fillStyle(0xb93442); g.fillCircle(10, 19, 9); g.fillCircle(24, 19, 9); g.fillCircle(17, 24, 9); // placeholder: not Henry's number
    g.fillStyle(0xf36331); g.fillTriangle(3, 21, 17, 2, 27, 21); g.fillEllipse(17, 21, 28, 16); // placeholder: not Henry's number
    g.fillStyle(0xffc655); g.fillTriangle(10, 23, 19, 10, 24, 23); g.fillEllipse(17, 24, 16, 8); // placeholder: not Henry's number
  });

  // New expansion textures: all sizes and shapes are placeholders, not Henry's numbers.
  tex('enemy-waterGuy', 52, 58, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x177bd1, 1); g.fillTriangle(26, 1, 2, 39, 50, 39); g.fillEllipse(26, 39, 48, 34); // placeholder: not Henry's number
    g.fillStyle(0x69d8ff, 1); g.fillEllipse(17, 38, 14, 20); // placeholder: not Henry's number
    g.fillStyle(0xffffff, 1); g.fillCircle(20, 38, 5); g.fillCircle(34, 38, 5); // placeholder: not Henry's number
    g.fillStyle(0x17345a, 1); g.fillCircle(20, 39, 2); g.fillCircle(34, 39, 2); // placeholder: not Henry's number
  });
  tex('enemy-poisonFlower', 56, 60, (g) => { // placeholder: not Henry's number
    g.lineStyle(7, 0x3a9b3d, 1); g.lineBetween(28, 58, 28, 27); // placeholder: not Henry's number
    g.fillStyle(0x3a9b3d, 1); g.fillEllipse(17, 48, 23, 12); g.fillEllipse(39, 44, 23, 12); // placeholder: not Henry's number
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.fillStyle(0xa243c1, 1); g.fillCircle(28 + Math.cos(a) * 15, 21 + Math.sin(a) * 15, 10); } // placeholder: not Henry's number
    g.fillStyle(0xe8c842, 1); g.fillCircle(28, 21, 10); g.fillStyle(0x26252a, 1); g.fillCircle(24, 19, 2); g.fillCircle(32, 19, 2); // placeholder: not Henry's number
  });
  tex('proj-water', 24, 28, (g) => { g.fillStyle(0x45baff, 1); g.fillTriangle(12, 1, 2, 18, 22, 18); g.fillEllipse(12, 19, 20, 16); }); // placeholder: not Henry's number
  tex('proj-poison', 26, 26, (g) => { g.fillStyle(0x80d14b, 1); g.fillCircle(13, 13, 11); g.fillStyle(0xc8ff87, 1); g.fillCircle(9, 9, 4); }); // placeholder: not Henry's number
  tex('boss-gardener', 190, 170, (g) => drawPixelArt(g, 190, 170, 'top', paintGardener), true);
  tex('boss-thunder', 190, 140, (g) => drawPixelArt(g, 190, 140, 'top', paintThunder), true);

  // -- Kitty enemy ------------------------------------------------------------

  tex('enemy-kitty', 58, 46, (g) => {
    // Tail, swishing behind
    g.fillStyle(0xe8933d, 1);
    g.fillTriangle(50, 30, 58, 8, 54, 34);
    // Body
    g.fillStyle(0xf0a24a, 1);
    g.fillEllipse(28, 30, 40, 26);
    // Head
    g.fillEllipse(16, 22, 26, 22);
    // Ears — pointy
    g.fillTriangle(4, 14, 12, 2, 16, 15);
    g.fillTriangle(16, 15, 20, 2, 26, 13);
    g.fillStyle(0xffd9b0, 1);
    g.fillTriangle(7, 12, 11, 6, 13, 13);
    g.fillTriangle(17, 13, 20, 6, 23, 12);
    // Eyes
    g.fillStyle(0xffffff, 1);
    g.fillCircle(11, 21, 3.6);
    g.fillCircle(20, 20, 3.6);
    g.fillStyle(0x2f7a3a, 1);
    g.fillCircle(11, 21, 1.8);
    g.fillCircle(20, 20, 1.8);
    // Nose + whiskers
    g.fillStyle(0xc9678f, 1);
    g.fillTriangle(14, 25, 17, 25, 15.5, 27);
    g.lineStyle(1.2, 0xffffff, 0.9);
    g.lineBetween(2, 24, 13, 23);
    g.lineBetween(2, 28, 13, 27);
    g.lineBetween(19, 23, 30, 21);
    g.lineBetween(19, 27, 30, 26);
    // Paws
    g.fillStyle(0xf0a24a, 1);
    g.fillRoundedRect(14, 38, 10, 8, 4);
    g.fillRoundedRect(30, 38, 10, 8, 4);
  });

  // -- Shellcracker's Mom -------------------------------------------------------

  tex('boss-shellcrackerMom', 190, 190, (g) => drawPixelArt(g, 190, 190, 'top', paintMom), true);

  // -- Kitty Raider --------------------------------------------------------

  tex('boss-kittyRaider', 170, 200, (g) => drawPixelArt(g, 170, 200, 'top', paintKitty), true);

  // -- Shellcracker's Dad ("Boo Boo Bot Head") ------------------------------

  tex('boss-shellcrackerDad', 190, 170, (g) => drawPixelArt(g, 190, 170, 'top', paintDad), true);

  // -- Projectiles & props --------------------------------------------------

  // Mom & Dad's spanking hand.
  tex('proj-hand', 30, 26, (g) => {
    g.fillStyle(0xf6c9a0, 1);
    g.fillEllipse(15, 15, 22, 18);
    g.fillRoundedRect(9, 2, 4, 12, 2);
    g.fillRoundedRect(14, 0, 4, 13, 2);
    g.fillRoundedRect(19, 2, 4, 12, 2);
    g.fillRoundedRect(23, 6, 4, 11, 2);
  });

  // The short-range hand-whip / spank swipe: a visible arc plus its invisible
  // hitbox, same pattern as the Raider's sword.
  tex('hand-whip-arc', 150, 110, (g) => {
    g.fillStyle(0xffb3d0, 0.5);
    g.fillEllipse(75, 55, 145, 100);
    g.fillStyle(0xffe0ec, 0.55);
    g.fillEllipse(75, 55, 105, 66);
    g.fillStyle(0xffffff, 0.7);
    g.fillEllipse(75, 55, 62, 30);
  });
  tex('hand-whip-hit', 140, 100, (g) => {
    g.fillStyle(0xffffff, 0.001);
    g.fillRect(0, 0, 140, 100);
  });

  // Kitty Raider's furball.
  tex('proj-furball', 28, 28, (g) => {
    g.fillStyle(0xd9974a, 0.4);
    g.fillCircle(14, 14, 13);
    g.fillStyle(0xc4813a, 1);
    g.fillCircle(14, 14, 10);
    g.lineStyle(1.4, 0xa5672a, 0.8);
    g.lineBetween(6, 8, 10, 14);
    g.lineBetween(20, 7, 16, 13);
    g.lineBetween(7, 20, 12, 16);
    g.lineBetween(21, 19, 16, 15);
  });

  // Kitty Raider's scratch marks: a visible claw-mark arc, and its invisible
  // hitbox, same pattern as the Raider's sword.
  tex('scratch-arc', 260, 150, (g) => {
    g.lineStyle(10, 0xff5d8f, 0.7);
    g.lineBetween(20, 30, 230, 70);
    g.lineBetween(15, 65, 235, 105);
    g.lineBetween(20, 100, 230, 138);
    g.lineStyle(4, 0xffe0ea, 0.8);
    g.lineBetween(20, 30, 230, 70);
    g.lineBetween(15, 65, 235, 105);
    g.lineBetween(20, 100, 230, 138);
  });
  tex('scratch-hit', 240, 130, (g) => {
    g.fillStyle(0xffffff, 0.001);
    g.fillRect(0, 0, 240, 130);
  });

  // Boo Boo Bot Head's laser bolt.
  tex('proj-laser', 40, 14, (g) => {
    g.fillStyle(0xff3030, 0.4);
    g.fillEllipse(20, 7, 40, 14);
    g.fillStyle(0xff5040, 1);
    g.fillEllipse(20, 7, 30, 8);
    g.fillStyle(0xffe0d0, 1);
    g.fillEllipse(20, 7, 16, 4);
  });

  // Glasses he puts on before the laser-eye attack.
  tex('prop-glasses', 60, 22, (g) => {
    g.lineStyle(3, 0x1a1a1a, 1);
    g.strokeCircle(16, 11, 10);
    g.strokeCircle(44, 11, 10);
    g.lineBetween(26, 11, 34, 11);
    g.lineBetween(6, 9, 0, 5);
    g.lineBetween(54, 9, 60, 5);
    g.fillStyle(0x7ef0ff, 0.6);
    g.fillCircle(16, 11, 7);
    g.fillCircle(44, 11, 7);
  });

  // The computer he gets out to call in reinforcements.
  tex('prop-computer', 44, 32, (g) => {
    g.fillStyle(0x5a5a66, 1);
    g.fillRoundedRect(2, 2, 40, 22, 3);
    g.fillStyle(0x7ef0ff, 1);
    g.fillRoundedRect(5, 5, 34, 16, 2);
    g.fillStyle(0x2a2a33, 1);
    g.fillRoundedRect(0, 24, 44, 6, 2);
  });
}


/** Keep the hat on the head through bobbing, flips, jumps and spins. */
export function addBirthdayHat(
  source: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
  wearing: () => boolean = () => true,
): void {
  const scene = source.scene;
  const hat = scene.add.image(source.x, source.y, 'birthday-hat').setOrigin(0.5, 1).setDepth(source.depth + 1); // placeholder: not Henry's number (hat anchor)
  const sync = () => {
    if (hat.depth !== source.depth + 1) hat.setDepth(source.depth + 1);
    const offset = (5 - source.displayOriginY) * source.scaleY; // placeholder: not Henry's number (brim overlaps the head)
    hat.setPosition(source.x - Math.sin(source.rotation) * offset, source.y + Math.cos(source.rotation) * offset)
      .setRotation(source.rotation)
      .setScale(source.scaleX, source.scaleY)
      .setFlipX(source.flipX)
      .setAlpha(source.alpha)
      .setVisible(source.visible && wearing());
  };
  sync();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, sync);
  source.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, sync);
    hat.destroy();
  });
}
