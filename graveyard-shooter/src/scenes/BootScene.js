export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    const { width, height } = this.cameras.main;
    const bar = this.add.graphics();
    const box = this.add.graphics();
    box.fillStyle(0x222222, 0.8).fillRect(width/2 - 160, height/2 - 25, 320, 50);
    this.add.text(width/2, height/2 - 50, 'Loading...', { font: '20px Arial', fill: '#fff' }).setOrigin(0.5);
    this.load.on('progress', v => { bar.clear().fillStyle(0x8b0000, 1).fillRect(width/2 - 150, height/2 - 15, 300*v, 30); });

    // Characters
    ['keeper', 'zombie', 'skeleton', 'ghost', 'vampire'].forEach(c =>
      this.load.image(c, `assets/images/character-${c}.png`));

    // Environment
    this.load.image('gravestone', 'assets/images/gravestone-cross.png');
    this.load.image('gravestone2', 'assets/images/gravestone-round.png');
    this.load.image('crypt', 'assets/images/crypt.png');
    this.load.image('fence', 'assets/images/iron-fence.png');
    this.load.image('rocks', 'assets/images/rocks.png');

    // Items
    this.load.image('shovel', 'assets/images/shovel.png');
    this.load.image('candle', 'assets/images/candle.png');
    this.load.image('pumpkin', 'assets/images/pumpkin-carved.png');
    this.load.image('fire', 'assets/images/fire-basket.png');
  }

  create() { this.scene.start('MenuScene'); }
}
