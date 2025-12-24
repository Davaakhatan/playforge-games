export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    const { width, height } = this.cameras.main;
    const bar = this.add.graphics();
    this.add.graphics().fillStyle(0x222222, 0.8).fillRect(width/2 - 160, height/2 - 25, 320, 50);
    this.add.text(width/2, height/2 - 50, 'Loading...', { font: '20px Arial', fill: '#fff' }).setOrigin(0.5);
    this.load.on('progress', v => bar.clear().fillStyle(0x4a4a00, 1).fillRect(width/2 - 150, height/2 - 15, 300*v, 30));

    ['zombie', 'skeleton', 'ghost', 'vampire'].forEach(e => this.load.image(e, `assets/images/character-${e}.png`));
    this.load.image('cross', 'assets/images/cross.png');
    this.load.image('pillar', 'assets/images/pillar-large.png');
    this.load.image('fire', 'assets/images/fire-basket.png');
    this.load.image('lantern', 'assets/images/lightpost-single.png');
    this.load.image('altar', 'assets/images/altar-stone.png');
    this.load.image('crypt', 'assets/images/crypt-large.png');
  }

  create() { this.scene.start('MenuScene'); }
}
