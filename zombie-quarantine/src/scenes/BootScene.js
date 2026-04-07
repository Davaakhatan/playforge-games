import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.load.atlasXML(
      'kenney-characters',
      'assets/kenney/topdown/spritesheet_characters.png',
      'assets/kenney/topdown/spritesheet_characters.xml'
    );
    this.load.image('kenney-tiles', 'assets/kenney/topdown/tilesheet_complete_2X.png');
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
    this.makePatternTexture('yard-floor', 'kenney-tiles', 0, 384, 128, 128, 256, 256);
    this.makePatternTexture('yard-floor-cold', 'kenney-tiles', 0, 512, 128, 128, 256, 256);
    this.makePatternTexture('street-grass', 'kenney-tiles', 0, 0, 128, 128, 256, 256);
    this.makePatternTexture('street-dirt', 'kenney-tiles', 128, 0, 128, 128, 256, 256);
    this.makePatternTexture('street-sidewalk', 'kenney-tiles', 256, 0, 128, 128, 256, 256);
    this.makePatternTexture('street-road-yellow', 'kenney-tiles', 384, 0, 128, 128, 256, 256);
    this.makePatternTexture('street-road-white', 'kenney-tiles', 512, 0, 128, 128, 256, 256);
    this.makeShadowTexture();
    this.makeBulletTexture();
    this.makeCropTexture('prop-bush', 'kenney-tiles', 714, 254, 92, 92);
    this.makeCropTexture('prop-rubble', 'kenney-tiles', 798, 344, 104, 78);
    this.makeCropTexture('prop-crate-small', 'kenney-tiles', 778, 234, 44, 44);
    this.makeDroneTexture();
    this.makeOrbTexture('acid-orb', 0x9ded72, 14);
    this.makeCrateTexture();
    this.makeBarrelTexture();
    this.makePickupTexture('pickup-med', 0xdff9ef, 0x29c784, true);
    this.makePickupTexture('pickup-supply', 0xfff4cf, 0xffc75a, false);
    this.makeExplosionTexture();
  }

  makePatternTexture(key, sourceKey, sx, sy, sw, sh, outWidth, outHeight) {
    const source = this.textures.get(sourceKey).getSourceImage();
    const texture = this.textures.createCanvas(key, outWidth, outHeight);
    const context = texture.getContext();

    for (let y = 0; y < outHeight; y += sh) {
      for (let x = 0; x < outWidth; x += sw) {
        context.drawImage(source, sx, sy, sw, sh, x, y, sw, sh);
      }
    }

    texture.refresh();
  }

  makeCropTexture(key, sourceKey, sx, sy, sw, sh) {
    const source = this.textures.get(sourceKey).getSourceImage();
    const texture = this.textures.createCanvas(key, sw, sh);
    const context = texture.getContext();
    context.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
    texture.refresh();
  }

  makeShadowTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3);
    g.fillEllipse(30, 18, 48, 18);
    g.generateTexture('unit-shadow', 60, 36);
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
    g.fillStyle(0x6f5038, 1);
    g.fillRoundedRect(0, 0, 88, 48, 10);
    g.lineStyle(4, 0x2c2117, 1);
    g.strokeRoundedRect(0, 0, 88, 48, 10);
    g.fillStyle(0xe99a3b, 1);
    g.fillRect(12, 18, 64, 12);
    g.lineStyle(4, 0x513623, 1);
    g.lineBetween(16, 0, 72, 48);
    g.lineBetween(72, 0, 16, 48);
    g.generateTexture('barricade', 88, 48);
    g.destroy();
  }

  makeBarrelTexture() {
    const g = this.add.graphics();
    g.fillStyle(0x81372a, 1);
    g.fillRoundedRect(4, 0, 30, 44, 8);
    g.lineStyle(3, 0x2a140d, 1);
    g.strokeRoundedRect(4, 0, 30, 44, 8);
    g.fillStyle(0xffd264, 1);
    g.fillRect(9, 16, 20, 10);
    g.lineStyle(2, 0x4d2317, 1);
    g.lineBetween(8, 9, 30, 9);
    g.lineBetween(8, 35, 30, 35);
    g.generateTexture('barrel', 38, 44);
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
