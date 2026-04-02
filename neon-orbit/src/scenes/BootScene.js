import Phaser from 'phaser';
import SynthAudio from '../utils/SynthAudio.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.createProceduralTextures();
    if (!this.registry.get('audioManager')) {
      this.registry.set('audioManager', new SynthAudio());
    }
    this.scene.start('MenuScene');
  }

  createProceduralTextures() {
    this.makeTexture('star', 6, 6, (g) => {
      g.fillStyle(0xffffff, 1);
      g.fillCircle(3, 3, 2);
    });

    this.makeTexture('trail', 16, 16, (g) => {
      g.fillStyle(0x6bffef, 1);
      g.fillCircle(8, 8, 5);
    });

    this.makeTexture('player', 72, 72, (g) => {
      g.fillStyle(0x6bffef, 0.2);
      g.fillCircle(36, 36, 26);
      g.lineStyle(4, 0x6bffef, 1);
      g.fillStyle(0xcffff9, 1);
      g.beginPath();
      g.moveTo(36, 6);
      g.lineTo(60, 36);
      g.lineTo(36, 66);
      g.lineTo(12, 36);
      g.closePath();
      g.fillPath();
      g.strokePath();
      g.lineStyle(2, 0x0f2134, 0.9);
      g.strokeLineShape(new Phaser.Geom.Line(20, 36, 52, 36));
    });

    this.makeTexture('shard', 32, 32, (g) => {
      g.lineStyle(2, 0xfff1a8, 1);
      g.fillStyle(0xfff17d, 1);
      g.beginPath();
      g.moveTo(16, 2);
      g.lineTo(28, 16);
      g.lineTo(16, 30);
      g.lineTo(4, 16);
      g.closePath();
      g.fillPath();
      g.strokePath();
    });

    this.makeTexture('rareShard', 36, 36, (g) => {
      g.fillStyle(0xff6bb6, 0.18);
      g.fillCircle(18, 18, 16);
      g.lineStyle(2, 0xff88c2, 1);
      g.fillStyle(0xff4f92, 1);
      g.beginPath();
      g.moveTo(18, 2);
      g.lineTo(32, 18);
      g.lineTo(18, 34);
      g.lineTo(4, 18);
      g.closePath();
      g.fillPath();
      g.strokePath();
    });

    this.makeTexture('orbiter', 42, 42, (g) => {
      g.fillStyle(0xff3c72, 0.18);
      g.fillCircle(21, 21, 18);
      g.lineStyle(3, 0xff4f82, 1);
      g.strokeCircle(21, 21, 14);
      g.fillStyle(0xffafc8, 1);
      g.fillCircle(21, 21, 5);
    });

    this.makeTexture('spike', 34, 84, (g) => {
      g.fillStyle(0xff7c47, 0.18);
      g.fillRoundedRect(8, 8, 18, 68, 8);
      g.lineStyle(2, 0xffb06f, 1);
      g.fillStyle(0xff8a4e, 1);
      g.beginPath();
      g.moveTo(17, 2);
      g.lineTo(30, 30);
      g.lineTo(24, 82);
      g.lineTo(10, 82);
      g.lineTo(4, 30);
      g.closePath();
      g.fillPath();
      g.strokePath();
    });

    this.makeTexture('core', 180, 180, (g) => {
      g.fillStyle(0x6b44ff, 0.15);
      g.fillCircle(90, 90, 70);
      g.fillStyle(0x2cd3ff, 0.2);
      g.fillCircle(90, 90, 44);
      g.lineStyle(4, 0x91fff1, 0.8);
      g.strokeCircle(90, 90, 30);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(90, 90, 10);
    });

    this.makeTexture('pulse', 280, 280, (g) => {
      g.lineStyle(8, 0x91fff1, 0.7);
      g.strokeCircle(140, 140, 102);
      g.lineStyle(3, 0xffffff, 0.5);
      g.strokeCircle(140, 140, 78);
    });
  }

  makeTexture(key, width, height, drawFn) {
    const graphics = this.add.graphics();
    drawFn(graphics);
    graphics.generateTexture(key, width, height);
    graphics.destroy();
  }
}
