import Phaser from 'phaser';

/**
 * Art for the level 6-16 expansions: the kitty, Water Guy and Poison Flower enemies, the new bosses,
 * and their projectiles/props. Same one-function-per-texture pattern as
 * BootScene — see `tex` there. Kept in its own file so the two content slices
 * (skins vs. this expansion) never touch the same source lines.
 */
export function makeExpansionArt(scene: Phaser.Scene): void {
  /** Draw into a throwaway Graphics and bake it into a texture. */
  function tex(key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void): void {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  // placeholder: not Henry's number (cake, hat and candy geometry)
  const drawCake = (g: Phaser.GameObjects.Graphics) => {
    g.fillStyle(0x792855).fillRoundedRect(2, 90, 180, 66, 14);
    g.fillStyle(0xeb7b95).fillRoundedRect(7, 87, 170, 60, 11);
    g.fillStyle(0xfcba83).fillRect(7, 117, 170, 10);
    g.fillStyle(0xa23973).fillRoundedRect(22, 47, 140, 56, 12);
    g.fillStyle(0xffd3df).fillRoundedRect(21, 47, 142, 28, 10);
    g.fillStyle(0xffedf1).fillRoundedRect(6, 85, 172, 19, 9);
    for (let x = 18; x < 172; x += 22) {
      g.fillCircle(x, 103, 7);
      g.fillStyle(0xffedf1);
    }
    const colours = [0xff597b, 0x53d8e0, 0x9e6afa, 0xff8c45, 0x6bdd73];
    for (const [i, colour] of colours.entries()) {
      const x = 41 + i * 25;
      g.fillStyle(colour).fillRoundedRect(x, 22, 9, 34, 3);
      g.fillStyle(0xfff0bf).fillRect(x, 35, 9, 5);
      g.fillStyle(0xff9838).fillEllipse(x + 4, 15, 10, 19);
      g.fillStyle(0xffe969).fillEllipse(x + 4, 17, 5, 10);
    }
    g.fillStyle(0x472542).fillCircle(70, 72, 6).fillCircle(115, 72, 6);
    g.fillRoundedRect(82, 76, 20, 10, 5);
    g.fillStyle(0xff738a).fillEllipse(92, 84, 13, 5);
  };
  tex('boss-birthdayCake', 184, 156, drawCake);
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
  tex('boss-gigalith', 174, 154, (g) => {
    g.fillStyle(0x363342).fillTriangle(21, 133, 42, 55, 79, 143);
    g.fillStyle(0x853a50).fillTriangle(22, 124, 49, 53, 75, 137);
    g.fillStyle(0x202733).fillRoundedRect(45, 48, 87, 91, 17);
    g.fillStyle(0x414b5b).fillRoundedRect(50, 104, 34, 48, 8);
    g.fillRoundedRect(94, 104, 34, 48, 8);
    g.fillStyle(0x778598).fillRoundedRect(45, 140, 44, 14, 5);
    g.fillRoundedRect(91, 140, 48, 14, 5);
    g.fillStyle(0x8391a3).fillRoundedRect(52, 52, 75, 57, 13);
    g.fillStyle(0xbcc8d2).fillTriangle(59, 62, 115, 62, 90, 89);
    g.fillStyle(0x4b586d).fillRect(52, 107, 75, 10);
    g.fillStyle(0xc3a16c).fillRoundedRect(83, 103, 15, 18, 3);
    g.fillStyle(0x526177).fillEllipse(46, 66, 40, 37);
    g.fillEllipse(132, 65, 42, 38);
    g.fillStyle(0xa2b2c3).fillEllipse(46, 60, 36, 23);
    g.fillEllipse(132, 59, 38, 23);
    g.fillStyle(0x677689).fillRoundedRect(131, 69, 28, 33, 9);
    g.fillStyle(0x2a303c).fillRoundedRect(61, 4, 60, 53, 13);
    g.fillStyle(0x909eaf).fillRoundedRect(65, 6, 55, 48, 10);
    g.fillStyle(0xc5d1da).fillRect(70, 10, 42, 7);
    g.fillStyle(0x242730).fillRect(77, 25, 43, 10);
    g.fillStyle(0xffcc77).fillRect(101, 28, 13, 3);
    g.lineStyle(2, 0x414b5b).lineBetween(94, 39, 94, 49);
    g.lineBetween(103, 39, 103, 49);
    g.lineBetween(112, 39, 112, 49);
    g.fillStyle(0x414b5b).fillRoundedRect(23, 77, 40, 47, 8);
    g.fillStyle(0xa16e65).fillRoundedRect(27, 80, 32, 40, 6);
    g.fillStyle(0xe2c58c).fillTriangle(32, 93, 54, 93, 43, 85);
    g.fillRect(35, 95, 16, 11);
  });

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
      g.fillStyle(0x7b4a2e); g.fillRect(10, 42, 6, 14); // placeholder: not Henry's number
      if (name === 'super') {
        g.fillStyle(0xf18b26); g.fillRect(10, 45, 6, 2); g.fillRect(10, 50, 6, 2); // placeholder: not Henry's number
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
  tex('boss-gardener', 190, 170, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x6b472d, 1); g.fillEllipse(95, 98, 155, 120); g.fillStyle(0x438c54, 1); g.fillRoundedRect(62, 82, 72, 78, 8); // placeholder: not Henry's number
    g.fillStyle(0x314f27, 1); g.fillRect(32, 31, 126, 12); g.fillRoundedRect(55, 4, 82, 35, 9); // placeholder: not Henry's number
    g.fillStyle(0xc9e3a0, 1); g.fillCircle(72, 79, 10); g.fillCircle(116, 79, 10); // placeholder: not Henry's number
    g.fillStyle(0x1c3029, 1); g.fillCircle(72, 79, 4); g.fillCircle(116, 79, 4); // placeholder: not Henry's number
    g.fillStyle(0x6d9dbc, 1); g.fillRoundedRect(142, 100, 34, 42, 6); g.lineStyle(6, 0x6d9dbc, 1); g.strokeCircle(174, 109, 12); // placeholder: not Henry's number
  });
  tex('boss-thunder', 190, 140, (g) => { // placeholder: not Henry's number
    g.fillStyle(0x303e59, 1); g.fillEllipse(90, 84, 164, 76); g.fillCircle(49, 60, 38); g.fillCircle(95, 46, 48); g.fillCircle(139, 62, 39); // placeholder: not Henry's number
    g.fillStyle(0xb8d6ff, 1); g.fillCircle(68, 80, 8); g.fillCircle(117, 80, 8); // placeholder: not Henry's number
    g.fillStyle(0x192638, 1); g.fillCircle(68, 81, 4); g.fillCircle(117, 81, 4); // placeholder: not Henry's number
    g.fillStyle(0xffe967, 1); g.fillTriangle(91, 96, 109, 96, 91, 130); g.fillTriangle(91, 130, 79, 130, 101, 107); // placeholder: not Henry's number
  });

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

  tex('boss-shellcrackerMom', 190, 190, (g) => {
    // Big blonde hair, behind and above the head
    g.fillStyle(0xf2d24a, 1);
    g.fillEllipse(105, 46, 170, 90);
    g.fillStyle(0xe0bd35, 1);
    g.fillEllipse(105, 70, 160, 60);
    // Shell
    g.fillStyle(0x3a8f5e, 1);
    g.fillEllipse(105, 118, 150, 108);
    g.fillStyle(0x2e7048, 1);
    g.fillEllipse(105, 132, 150, 72);
    g.lineStyle(4, 0x1f4d30, 1);
    g.strokeEllipse(105, 122, 128, 86);
    // Hair fringe over the forehead
    g.fillStyle(0xf2d24a, 1);
    g.fillEllipse(48, 78, 70, 34);
    g.fillEllipse(150, 78, 50, 30);
    // Head
    g.fillStyle(0x8fd88a, 1);
    g.fillEllipse(40, 114, 66, 58);
    // Eyelashes + big friendly-but-mean eyes
    g.fillStyle(0xffffff, 1);
    g.fillCircle(38, 102, 12);
    g.fillCircle(60, 100, 12);
    g.fillStyle(0xd11a7a, 1);
    g.fillCircle(35, 103, 5.5);
    g.fillCircle(57, 101, 5.5);
    g.lineStyle(2.5, 0x1f4d30, 1);
    g.lineBetween(24, 90, 48, 96);
    g.lineBetween(74, 88, 52, 95);
    // Jaw + lipstick mouth
    g.fillStyle(0xc9678f, 1);
    g.fillEllipse(38, 128, 26, 10);
    // Feet
    g.fillStyle(0x6bc45a, 1);
    g.fillRoundedRect(52, 162, 40, 26, 10);
    g.fillRoundedRect(122, 162, 40, 26, 10);
  });

  // -- Kitty Raider --------------------------------------------------------

  tex('boss-kittyRaider', 170, 200, (g) => {
    // Tail
    g.fillStyle(0x6b53c4, 1);
    g.fillTriangle(150, 150, 168, 110, 160, 170);
    // Cloak/cape
    g.fillStyle(0x2a1d54, 1);
    g.fillTriangle(85, 70, 160, 198, 10, 198);
    g.fillStyle(0x372a6e, 1);
    g.fillTriangle(85, 84, 142, 194, 28, 194);
    // Shoulder & chest armour
    g.fillStyle(0x6b5bb0, 1);
    g.fillRoundedRect(20, 88, 40, 26, 10);
    g.fillRoundedRect(110, 88, 40, 26, 10);
    g.fillStyle(0x4a3a8f, 1);
    g.fillRoundedRect(52, 92, 66, 56, 12);
    g.fillStyle(0x7a68c4, 1);
    g.fillRoundedRect(60, 100, 50, 18, 8);
    // Head
    g.fillStyle(0xb9895a, 1);
    g.fillEllipse(85, 46, 68, 56);
    // Ears — pointy, over an armoured band
    g.fillStyle(0x5b4aa3, 1);
    g.fillRoundedRect(52, 18, 66, 20, 10);
    g.fillStyle(0xb9895a, 1);
    g.fillTriangle(56, 24, 66, 2, 76, 22);
    g.fillTriangle(94, 22, 104, 2, 114, 24);
    g.fillStyle(0xd8ae7e, 1);
    g.fillTriangle(61, 20, 67, 8, 72, 19);
    g.fillTriangle(98, 19, 103, 8, 109, 20);
    // Eyes
    g.fillStyle(0xffffff, 1);
    g.fillCircle(72, 46, 8);
    g.fillCircle(98, 46, 8);
    g.fillStyle(0x7ef0ff, 1);
    g.fillCircle(72, 46, 4);
    g.fillCircle(98, 46, 4);
    // Nose + whiskers
    g.fillStyle(0x6b4a33, 1);
    g.fillTriangle(82, 54, 88, 54, 85, 58);
    g.lineStyle(1.4, 0xffffff, 0.85);
    g.lineBetween(56, 52, 76, 51);
    g.lineBetween(56, 58, 76, 57);
    g.lineBetween(94, 51, 114, 52);
    g.lineBetween(94, 57, 114, 58);
    // Crest
    g.fillStyle(0xffe27a, 1);
    g.fillTriangle(85, 0, 96, 18, 74, 18);
  });

  // -- Shellcracker's Dad ("Boo Boo Bot Head") ------------------------------

  function drawDad(g: Phaser.GameObjects.Graphics, angry: boolean): void {
    // Brown hair tuft
    g.fillStyle(0x5a3a20, 1);
    g.fillEllipse(105, 30, 90, 40);
    g.fillTriangle(70, 20, 90, -6, 100, 22);
    g.fillTriangle(100, 20, 118, -8, 130, 20);
    // Shell
    g.fillStyle(0x6b7a3a, 1);
    g.fillEllipse(105, 98, 150, 110);
    g.fillStyle(0x54602c, 1);
    g.fillEllipse(105, 112, 150, 74);
    g.fillStyle(0xd8c98a, 1);
    for (const [sx, sy] of [
      [70, 54],
      [105, 44],
      [140, 54],
      [55, 80],
      [155, 80],
    ] as const) {
      g.fillTriangle(sx - 12, sy + 16, sx + 12, sy + 16, sx, sy - 12);
    }
    g.lineStyle(4, 0x333d18, 1);
    g.strokeEllipse(105, 102, 128, 88);
    // Head
    g.fillStyle(0x8aa050, 1);
    g.fillEllipse(38, 94, 66, 58);
    // Jaw + fangs
    g.fillStyle(0xf5d94a, 1);
    g.fillTriangle(4, 90, 40, 80, 40, 100);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(12, 96, 20, 96, 16, 108);
    g.fillTriangle(26, 98, 34, 98, 30, 110);
    // Very angry eyes
    g.fillStyle(0xffffff, 1);
    g.fillCircle(36, 82, 11);
    g.fillCircle(58, 80, 11);
    g.fillStyle(angry ? 0xff2020 : 0xd11a1a, 1);
    g.fillCircle(33, 83, 5.5);
    g.fillCircle(55, 81, 5.5);
    g.lineStyle(5, 0x2a3312, 1);
    g.lineBetween(20, 66, 46, 76);
    g.lineBetween(74, 64, 50, 75);
    // Feet
    g.fillStyle(0x76863f, 1);
    g.fillRoundedRect(52, 142, 40, 26, 10);
    g.fillRoundedRect(122, 142, 40, 26, 10);
  }

  tex('boss-shellcrackerDad', 190, 170, (g) => drawDad(g, false));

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
