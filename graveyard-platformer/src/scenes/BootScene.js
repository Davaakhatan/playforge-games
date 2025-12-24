export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    const { width, height } = this.cameras.main;
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);
    this.add.text(width / 2, height / 2 - 50, 'Loading...', { font: '20px Arial', fill: '#fff' }).setOrigin(0.5);

    this.load.on('progress', (v) => {
      progressBar.clear();
      progressBar.fillStyle(0x8b4513, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * v, 30);
    });

    // Characters
    this.load.image('keeper', 'assets/images/character-keeper.png');
    this.load.image('zombie', 'assets/images/character-zombie.png');
    this.load.image('skeleton', 'assets/images/character-skeleton.png');
    this.load.image('ghost', 'assets/images/character-ghost.png');
    this.load.image('vampire', 'assets/images/character-vampire.png');

    // Platforms
    this.load.image('stone-wall', 'assets/images/stone-wall.png');
    this.load.image('brick-wall', 'assets/images/brick-wall.png');
    this.load.image('crypt', 'assets/images/crypt.png');
    this.load.image('crypt-large', 'assets/images/crypt-large.png');

    // Collectibles
    this.load.image('candle', 'assets/images/candle.png');
    this.load.image('lantern', 'assets/images/lantern-candle.png');
    this.load.image('pumpkin', 'assets/images/pumpkin-carved.png');

    // Decorations
    this.load.image('gravestone', 'assets/images/gravestone-cross.png');
    this.load.image('pine', 'assets/images/pine.png');
    this.load.image('fence', 'assets/images/iron-fence.png');
    this.load.image('lightpost', 'assets/images/lightpost-single.png');
  }

  create() { this.scene.start('MenuScene'); }
}
