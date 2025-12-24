export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }
  preload() {
    const { width, height } = this.cameras.main;
    const bar = this.add.graphics();
    this.add.graphics().fillStyle(0x222222, 0.8).fillRect(width/2-160, height/2-25, 320, 50);
    this.load.on('progress', v => bar.clear().fillStyle(0x660066, 1).fillRect(width/2-150, height/2-15, 300*v, 30));
    ['keeper','zombie','skeleton','ghost','vampire'].forEach(c => this.load.image(c, `assets/images/character-${c}.png`));
    this.load.image('wall', 'assets/images/stone-wall.png');
    this.load.image('floor', 'assets/images/road.png');
    this.load.image('door', 'assets/images/crypt-door.png');
    this.load.image('chest', 'assets/images/coffin.png');
    this.load.image('altar', 'assets/images/altar-stone.png');
    this.load.image('candle', 'assets/images/candle.png');
  }
  create() { this.scene.start('MenuScene'); }
}
