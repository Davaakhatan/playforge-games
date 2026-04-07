import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    DeadAudio.bootRegistry(this.game);
    this.createTextures();
    if (document.fonts?.ready) {
      document.fonts.ready.finally(() => {
        this.time.delayedCall(80, () => this.scene.start('MenuScene'));
      });
      return;
    }

    this.scene.start('MenuScene');
  }

  createTextures() {
    this.makePlayerTexture();
    this.makeBulletTexture();
    this.makeZombieTexture('zombie-shambler', 0x5b8a47, 0x2f4e2e, 34);
    this.makeZombieTexture('zombie-runner', 0xd16a54, 0x67291f, 28);
    this.makeSpitterTexture();
    this.makeBruteTexture();
    this.makeHazmatTexture();
    this.makeBossTexture();
    this.makeDroneTexture();
    this.makeOrbTexture('acid-orb', 0x9ded72, 14);
    this.makeCrateTexture();
    this.makeBarrelTexture();
    this.makePickupTexture('pickup-med', 0xdff9ef, 0x29c784, true);
    this.makePickupTexture('pickup-supply', 0xfff4cf, 0xffc75a, false);
    this.makeExplosionTexture();
  }

  makePlayerTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0d1310, 0.24);
    g.fillEllipse(26, 30, 26, 12);
    g.fillStyle(0xf5f7ff, 1);
    g.fillCircle(24, 24, 16);
    g.fillStyle(0x1d2c57, 1);
    g.fillTriangle(24, 2, 38, 26, 10, 26);
    g.fillStyle(0x6ad5ff, 1);
    g.fillCircle(24, 24, 7);
    g.fillStyle(0x18211b, 1);
    g.fillRect(20, 30, 8, 12);
    g.fillStyle(0xffc75a, 1);
    g.fillRect(30, 22, 14, 5);
    g.generateTexture('player-survivor', 48, 44);
    g.destroy();
  }

  makeBulletTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xfff5d6, 1);
    g.fillRoundedRect(0, 1, 16, 6, 3);
    g.lineStyle(2, 0xffc75a, 1);
    g.strokeRoundedRect(0, 1, 16, 6, 3);
    g.generateTexture('bullet-round', 16, 8);
    g.destroy();
  }

  makeZombieTexture(key, fill, stroke, size) {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(size / 2 + 3, size - 4, size * 0.58, 10);
    g.fillStyle(fill, 1);
    g.fillCircle(size / 2, size / 2, size / 2 - 2);
    g.lineStyle(3, stroke, 1);
    g.strokeCircle(size / 2, size / 2, size / 2 - 3);
    g.fillStyle(0x101610, 0.95);
    g.fillCircle(size / 2 - 5, size / 2 - 2, 2);
    g.fillCircle(size / 2 + 5, size / 2 - 2, 2);
    g.generateTexture(key, size, size);
    g.destroy();
  }

  makeSpitterTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(23, 31, 28, 10);
    g.fillStyle(0x8dd468, 1);
    g.fillRoundedRect(2, 5, 34, 28, 12);
    g.lineStyle(3, 0x3f6322, 1);
    g.strokeRoundedRect(2, 5, 34, 28, 12);
    g.fillStyle(0x17210f, 1);
    g.fillCircle(20, 18, 4);
    g.fillStyle(0xc1ff80, 1);
    g.fillCircle(29, 20, 3);
    g.generateTexture('zombie-spitter', 40, 38);
    g.destroy();
  }

  makeBruteTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(28, 44, 34, 12);
    g.fillStyle(0x718c65, 1);
    g.fillRoundedRect(2, 2, 48, 48, 16);
    g.lineStyle(4, 0x243325, 1);
    g.strokeRoundedRect(2, 2, 48, 48, 16);
    g.fillStyle(0xff7d66, 0.9);
    g.fillCircle(18, 22, 4);
    g.fillCircle(34, 22, 4);
    g.generateTexture('zombie-brute', 52, 52);
    g.destroy();
  }

  makeHazmatTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(23, 34, 28, 10);
    g.fillStyle(0xb6d56e, 1);
    g.fillRoundedRect(3, 4, 38, 36, 12);
    g.lineStyle(3, 0x475d23, 1);
    g.strokeRoundedRect(3, 4, 38, 36, 12);
    g.fillStyle(0x24300d, 1);
    g.fillCircle(16, 18, 4);
    g.fillCircle(29, 18, 4);
    g.fillStyle(0x8dff50, 1);
    g.fillCircle(22, 29, 6);
    g.generateTexture('zombie-hazmat', 44, 44);
    g.destroy();
  }

  makeBossTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(38, 56, 46, 14);
    g.fillStyle(0x5f7759, 1);
    g.fillRoundedRect(4, 4, 68, 60, 22);
    g.lineStyle(4, 0x202b20, 1);
    g.strokeRoundedRect(4, 4, 68, 60, 22);
    g.fillStyle(0xff7d66, 0.96);
    g.fillCircle(24, 28, 6);
    g.fillCircle(52, 28, 6);
    g.fillStyle(0xfac752, 1);
    g.fillRoundedRect(24, 40, 28, 10, 5);
    g.generateTexture('zombie-boss', 76, 70);
    g.destroy();
  }

  makeDroneTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x0c110d, 0.24);
    g.fillEllipse(18, 26, 20, 8);
    g.fillStyle(0x5cd9ff, 1);
    g.fillRoundedRect(4, 8, 28, 16, 8);
    g.lineStyle(2, 0x1d2c57, 1);
    g.strokeRoundedRect(4, 8, 28, 16, 8);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(18, 16, 4);
    g.generateTexture('drone-escort', 36, 32);
    g.destroy();
  }

  makeOrbTexture(key, fill, size) {
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillCircle(size / 2, size / 2, size / 2);
    g.lineStyle(2, 0xffffff, 0.35);
    g.strokeCircle(size / 2, size / 2, size / 2 - 1);
    g.generateTexture(key, size, size);
    g.destroy();
  }

  makeCrateTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x67553d, 1);
    g.fillRoundedRect(0, 0, 84, 44, 10);
    g.lineStyle(4, 0x241c12, 1);
    g.strokeRoundedRect(0, 0, 84, 44, 10);
    g.lineBetween(28, 0, 28, 44);
    g.lineBetween(56, 0, 56, 44);
    g.generateTexture('barricade', 84, 44);
    g.destroy();
  }

  makeBarrelTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x8a3d29, 1);
    g.fillRoundedRect(4, 0, 28, 42, 8);
    g.lineStyle(3, 0x2a140d, 1);
    g.strokeRoundedRect(4, 0, 28, 42, 8);
    g.fillStyle(0xffc75a, 1);
    g.fillRect(8, 16, 20, 8);
    g.generateTexture('barrel', 36, 42);
    g.destroy();
  }

  makePickupTexture(key, fill, accent, medkit) {
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillRoundedRect(0, 0, 28, 28, 9);
    g.lineStyle(2, accent, 1);
    g.strokeRoundedRect(0, 0, 28, 28, 9);
    g.fillStyle(accent, 1);
    if (medkit) {
      g.fillRect(11, 5, 6, 18);
      g.fillRect(5, 11, 18, 6);
    } else {
      g.fillRect(6, 8, 16, 12);
      g.fillRect(10, 4, 8, 4);
    }
    g.generateTexture(key, 28, 28);
    g.destroy();
  }

  makeExplosionTexture() {
    const g = this.add.graphics();
    g.lineStyle(4, 0xffc75a, 1);
    g.strokeCircle(40, 40, 26);
    g.lineStyle(2, 0xff7d66, 0.8);
    g.strokeCircle(40, 40, 36);
    g.generateTexture('blast-ring', 80, 80);
    g.destroy();
  }
}
