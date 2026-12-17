import Phaser from 'phaser';
import { VIEW, PHYSICS } from './config/game';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { ShopScene } from './scenes/ShopScene';
import { BirthdayScene } from './scenes/BirthdayScene';
import { HoleScene } from './scenes/HoleScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#10121c',
  // Fixed size, scaled to fit. RESIZE misbehaves inside embedded panes.
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: VIEW.width,
    height: VIEW.height,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PHYSICS.gravity },
      debug: false,
    },
  },
  render: {
    pixelArt: false,
    antialias: true,
  },
  // Touch controls hold down several buttons at once (run + jump + attack),
  // so the input plugin needs more than the default single active pointer.
  input: {
    activePointers: 4,
  },
  scene: [BootScene, MenuScene, GameScene, UIScene, ShopScene, HoleScene, BirthdayScene],
};

const game = new Phaser.Game(config);

// Handy for poking at the game from the browser console.
(window as unknown as { __game: Phaser.Game }).__game = game;
