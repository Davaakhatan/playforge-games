import Phaser from 'phaser';
import RoomAudio from '../utils/RoomAudio.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.createTextures();

    if (!this.registry.has('audioManager')) {
      this.registry.set('audioManager', new RoomAudio());
    }

    this.scene.start('MenuScene');
  }

  createTextures() {
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });

    graphics.clear();
    graphics.fillStyle(0x28170f, 1);
    graphics.fillRoundedRect(4, 4, 120, 120, 26);
    graphics.lineStyle(6, 0xffd166, 1);
    graphics.strokeRoundedRect(4, 4, 120, 120, 26);
    graphics.fillStyle(0xffd166, 1);
    graphics.fillTriangle(64, 18, 104, 92, 64, 76);
    graphics.fillStyle(0xff8b3d, 1);
    graphics.fillTriangle(64, 110, 24, 36, 64, 52);
    graphics.generateTexture('omr-player', 128, 128);

    graphics.clear();
    graphics.fillStyle(0xfff4d1, 1);
    graphics.fillRoundedRect(0, 3, 28, 10, 6);
    graphics.fillStyle(0xff8b3d, 1);
    graphics.fillRoundedRect(20, 4, 8, 8, 3);
    graphics.generateTexture('omr-bullet', 28, 16);

    graphics.clear();
    graphics.fillStyle(0xff6f61, 1);
    graphics.fillCircle(32, 32, 24);
    graphics.lineStyle(5, 0x2e120f, 1);
    graphics.strokeCircle(32, 32, 24);
    graphics.fillStyle(0x1b0f0e, 1);
    graphics.fillCircle(32, 32, 8);
    graphics.generateTexture('omr-drone', 64, 64);

    graphics.clear();
    graphics.fillStyle(0x8f4f2a, 1);
    graphics.fillRoundedRect(8, 8, 80, 80, 18);
    graphics.lineStyle(5, 0xfbd38d, 0.9);
    graphics.strokeRoundedRect(8, 8, 80, 80, 18);
    graphics.fillStyle(0x2b170f, 1);
    graphics.fillRect(26, 26, 18, 18);
    graphics.fillRect(52, 26, 18, 18);
    graphics.fillRect(34, 54, 28, 10);
    graphics.generateTexture('omr-brute', 96, 96);

    graphics.clear();
    graphics.fillStyle(0x46251a, 1);
    graphics.fillTriangle(48, 8, 88, 88, 8, 88);
    graphics.lineStyle(5, 0xffd166, 0.95);
    graphics.strokeTriangle(48, 8, 88, 88, 8, 88);
    graphics.fillStyle(0xff7f50, 1);
    graphics.fillCircle(48, 56, 12);
    graphics.generateTexture('omr-turret', 96, 96);

    graphics.clear();
    graphics.fillStyle(0x2a1930, 1);
    graphics.fillRoundedRect(12, 20, 72, 56, 22);
    graphics.lineStyle(5, 0xc7f4ff, 0.95);
    graphics.strokeRoundedRect(12, 20, 72, 56, 22);
    graphics.fillStyle(0x7d87f5, 1);
    graphics.fillEllipse(48, 48, 44, 18);
    graphics.fillStyle(0xfde6ff, 1);
    graphics.fillCircle(48, 48, 6);
    graphics.generateTexture('omr-seer', 96, 96);

    graphics.clear();
    graphics.fillStyle(0xff8b3d, 1);
    graphics.fillCircle(12, 12, 10);
    graphics.fillStyle(0xffeb99, 1);
    graphics.fillCircle(12, 12, 4);
    graphics.generateTexture('omr-enemy-bullet', 24, 24);

    graphics.clear();
    graphics.fillStyle(0x2a1912, 1);
    graphics.fillRoundedRect(6, 6, 116, 116, 18);
    graphics.fillStyle(0x3d2518, 1);
    graphics.fillRoundedRect(16, 16, 96, 96, 14);
    graphics.lineStyle(6, 0x9b6440, 0.9);
    graphics.strokeRoundedRect(12, 12, 104, 104, 16);
    graphics.generateTexture('omr-obstacle', 128, 128);

    graphics.clear();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(16, 16, 13);
    graphics.generateTexture('omr-pulse', 32, 32);

    graphics.clear();
    graphics.fillStyle(0xffd166, 1);
    graphics.fillCircle(18, 18, 18);
    graphics.fillStyle(0xff8b3d, 1);
    graphics.fillCircle(18, 18, 8);
    graphics.generateTexture('omr-heart', 36, 36);

    graphics.destroy();
  }
}
