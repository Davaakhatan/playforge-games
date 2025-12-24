export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      font: '20px Arial',
      fill: '#ffffff'
    }).setOrigin(0.5);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x8b4513, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    // Load characters
    this.load.image('keeper', 'assets/images/character-keeper.png');
    this.load.image('zombie', 'assets/images/character-zombie.png');
    this.load.image('skeleton', 'assets/images/character-skeleton.png');
    this.load.image('ghost', 'assets/images/character-ghost.png');

    // Load obstacles
    this.load.image('gravestone-cross', 'assets/images/gravestone-cross.png');
    this.load.image('gravestone-round', 'assets/images/gravestone-round.png');
    this.load.image('gravestone-broken', 'assets/images/gravestone-broken.png');
    this.load.image('coffin', 'assets/images/coffin.png');
    this.load.image('rocks', 'assets/images/rocks.png');

    // Load collectibles
    this.load.image('pumpkin', 'assets/images/pumpkin.png');
    this.load.image('pumpkin-carved', 'assets/images/pumpkin-carved.png');
    this.load.image('candle', 'assets/images/candle.png');
    this.load.image('lantern', 'assets/images/lantern-candle.png');

    // Load environment
    this.load.image('pine', 'assets/images/pine.png');
    this.load.image('fence', 'assets/images/fence.png');
  }

  create() {
    this.scene.start('MenuScene');
  }
}
