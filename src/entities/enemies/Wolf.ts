import Phaser from 'phaser';
import { ENEMIES } from '../../config/enemies';
import type { EnemySpawn } from '../../config/levels';
import { Enemy } from './Enemy';

export class Wolf extends Enemy {
  constructor(scene: Phaser.Scene, spawn: EnemySpawn, elite = false) {
    super(scene, spawn, ENEMIES.wolf, elite);
  }

  protected behave(): void {
    this.patrol();
  }
}
