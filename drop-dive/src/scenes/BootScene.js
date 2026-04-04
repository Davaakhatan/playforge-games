import Phaser from 'phaser';
import DropAudio from '../utils/DropAudio.js';
import { DROP_THEME } from '../utils/DropTheme.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.createTextures();

    let audioManager = this.registry.get('dropDiveAudio');
    if (!audioManager) {
      audioManager = new DropAudio();
      this.registry.set('dropDiveAudio', audioManager);
    }

    this.scene.start('MenuScene');
  }

  createTextures() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });

    graphics.clear();
    graphics.fillStyle(0x1b2130, 0);
    graphics.fillRoundedRect(0, 0, 72, 112, 28);
    graphics.fillStyle(DROP_THEME.panelAlt, 1);
    graphics.fillRoundedRect(12, 8, 48, 96, 22);
    graphics.fillStyle(DROP_THEME.glowBlue, 1);
    graphics.fillRoundedRect(22, 14, 28, 60, 14);
    graphics.fillStyle(0xffd166, 1);
    graphics.fillTriangle(24, 76, 48, 76, 36, 98);
    graphics.lineStyle(4, DROP_THEME.borderGlow, 0.9);
    graphics.strokeRoundedRect(12, 8, 48, 96, 22);
    graphics.generateTexture('dd-player', 72, 112);

    graphics.clear();
    graphics.fillStyle(0x7cf8ff, 1);
    graphics.fillPoints([
      new Phaser.Geom.Point(24, 0),
      new Phaser.Geom.Point(48, 24),
      new Phaser.Geom.Point(24, 48),
      new Phaser.Geom.Point(0, 24)
    ], true);
    graphics.lineStyle(3, 0xe8ffff, 0.9);
    graphics.strokePoints([
      new Phaser.Geom.Point(24, 0),
      new Phaser.Geom.Point(48, 24),
      new Phaser.Geom.Point(24, 48),
      new Phaser.Geom.Point(0, 24)
    ], true);
    graphics.generateTexture('dd-shard', 48, 48);

    graphics.clear();
    graphics.fillStyle(0xff784e, 1);
    graphics.fillCircle(32, 32, 22);
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      const x = 32 + Math.cos(angle) * 26;
      const y = 32 + Math.sin(angle) * 26;
      graphics.fillTriangle(32, 32, x, y, 32 + Math.cos(angle + 0.24) * 18, 32 + Math.sin(angle + 0.24) * 18);
    }
    graphics.fillStyle(0x2f1011, 1);
    graphics.fillCircle(32, 32, 8);
    graphics.generateTexture('dd-mine', 64, 64);

    graphics.clear();
    graphics.fillStyle(0x4ee8ff, 1);
    graphics.fillRoundedRect(0, 12, 152, 24, 10);
    graphics.fillStyle(0x11233f, 1);
    graphics.fillRoundedRect(10, 18, 132, 12, 6);
    graphics.lineStyle(3, DROP_THEME.glowBlue, 0.85);
    graphics.strokeRoundedRect(0, 12, 152, 24, 10);
    graphics.generateTexture('dd-gate', 152, 48);

    graphics.clear();
    graphics.fillStyle(0xff6ed9, 0.92);
    graphics.fillRoundedRect(14, 0, 32, 104, 12);
    graphics.fillStyle(0x24103a, 1);
    graphics.fillRoundedRect(20, 10, 20, 84, 8);
    graphics.lineStyle(3, 0xffd6ff, 0.8);
    graphics.strokeRoundedRect(14, 0, 32, 104, 12);
    graphics.generateTexture('dd-laser', 60, 104);

    graphics.clear();
    graphics.fillStyle(0x7dff9a, 1);
    graphics.fillCircle(30, 30, 24);
    graphics.fillStyle(0x10301c, 1);
    graphics.fillRect(24, 10, 12, 40);
    graphics.fillRect(10, 24, 40, 12);
    graphics.generateTexture('dd-repair', 60, 60);

    graphics.clear();
    graphics.fillStyle(0xd69aff, 1);
    graphics.fillCircle(30, 30, 24);
    graphics.lineStyle(4, 0xffebff, 0.75);
    graphics.strokeCircle(30, 30, 18);
    graphics.strokeCircle(30, 30, 24);
    graphics.generateTexture('dd-phase', 60, 60);

    graphics.clear();
    graphics.fillStyle(0x7dff9a, 1);
    graphics.fillPoints([
      new Phaser.Geom.Point(30, 2),
      new Phaser.Geom.Point(54, 16),
      new Phaser.Geom.Point(54, 44),
      new Phaser.Geom.Point(30, 58),
      new Phaser.Geom.Point(6, 44),
      new Phaser.Geom.Point(6, 16)
    ], true);
    graphics.fillStyle(0x133321, 1);
    graphics.fillPoints([
      new Phaser.Geom.Point(30, 12),
      new Phaser.Geom.Point(44, 20),
      new Phaser.Geom.Point(44, 40),
      new Phaser.Geom.Point(30, 48),
      new Phaser.Geom.Point(16, 40),
      new Phaser.Geom.Point(16, 20)
    ], true);
    graphics.lineStyle(3, 0xdffff0, 0.82);
    graphics.strokePoints([
      new Phaser.Geom.Point(30, 2),
      new Phaser.Geom.Point(54, 16),
      new Phaser.Geom.Point(54, 44),
      new Phaser.Geom.Point(30, 58),
      new Phaser.Geom.Point(6, 44),
      new Phaser.Geom.Point(6, 16)
    ], true);
    graphics.generateTexture('dd-shield', 60, 60);

    graphics.clear();
    graphics.fillStyle(0x7cf8ff, 1);
    graphics.fillRoundedRect(6, 8, 14, 38, 7);
    graphics.fillRoundedRect(40, 8, 14, 38, 7);
    graphics.fillRoundedRect(14, 34, 32, 14, 7);
    graphics.fillStyle(0x101827, 1);
    graphics.fillRoundedRect(14, 14, 8, 24, 4);
    graphics.fillRoundedRect(38, 14, 8, 24, 4);
    graphics.fillStyle(0xffd166, 1);
    graphics.fillCircle(30, 48, 6);
    graphics.lineStyle(3, 0xe8ffff, 0.8);
    graphics.strokeRoundedRect(6, 8, 14, 38, 7);
    graphics.strokeRoundedRect(40, 8, 14, 38, 7);
    graphics.generateTexture('dd-magnet', 60, 60);

    graphics.clear();
    graphics.fillStyle(0xfff0bd, 1);
    graphics.fillCircle(12, 12, 10);
    graphics.generateTexture('dd-flare', 24, 24);

    graphics.clear();
    graphics.fillStyle(0x8ef8ff, 1);
    graphics.fillRoundedRect(0, 0, 18, 46, 8);
    graphics.generateTexture('dd-trail', 18, 46);

    graphics.clear();
    graphics.lineStyle(4, 0xffffff, 0.9);
    graphics.strokeTriangle(6, 30, 30, 18, 30, 42);
    graphics.generateTexture('dd-arrow', 36, 60);
  }
}
