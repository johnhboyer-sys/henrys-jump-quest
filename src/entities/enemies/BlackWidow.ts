import Phaser from 'phaser';
import { ENEMIES } from '../../config/enemies';
import type { EnemySpawn } from '../../config/levels';
import { Spider } from './Spider';

export class BlackWidow extends Spider {
  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false) {
    super(scene, spawn, elite, ENEMIES.blackWidow);
  }
}
