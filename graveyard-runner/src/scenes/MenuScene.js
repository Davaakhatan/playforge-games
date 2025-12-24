export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Dark gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1);
    bg.fillRect(0, 0, width, height);

    // Ground
    const ground = this.add.graphics();
    ground.fillStyle(0x2d2d2d, 1);
    ground.fillRect(0, height - 150, width, 150);

    // Background trees
    for (let i = 0; i < 8; i++) {
      this.add.image(100 + i * 160, height - 200, 'pine').setAlpha(0.3).setScale(0.8);
    }

    // Title
    this.add.text(width / 2, 120, 'HALLOWEEN', {
      fontSize: '72px',
      fontFamily: 'Arial Black',
      color: '#ff6600',
      stroke: '#000000',
      strokeThickness: 8
    }).setOrigin(0.5);

    this.add.text(width / 2, 200, 'RUNNER', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#8b4513',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5);

    // Animated keeper
    this.keeper = this.add.image(width / 2, height / 2 - 20, 'keeper').setScale(2);
    this.tweens.add({
      targets: this.keeper,
      y: this.keeper.y - 15,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Decorative pumpkins
    this.add.image(200, height - 100, 'pumpkin-carved').setScale(1.5);
    this.add.image(width - 200, height - 100, 'pumpkin-carved').setScale(1.5).setFlipX(true);

    // High score
    const highScore = localStorage.getItem('runnerHighScore') || 0;
    this.add.text(width / 2, height / 2 + 80, `Best: ${highScore}m`, {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#ffcc00'
    }).setOrigin(0.5);

    // Start button
    const startButton = this.add.text(width / 2, height / 2 + 150, '[ START ]', {
      fontSize: '36px',
      fontFamily: 'Arial',
      color: '#00ff00'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startButton.on('pointerover', () => {
      startButton.setColor('#ffffff');
      startButton.setScale(1.1);
    });
    startButton.on('pointerout', () => {
      startButton.setColor('#00ff00');
      startButton.setScale(1);
    });
    startButton.on('pointerdown', () => this.scene.start('GameScene'));

    // Controls info
    this.add.text(width / 2, height - 80, 'UP/DOWN or W/S - Change Lane  |  SPACE - Jump', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5);

    // Keyboard start
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GameScene'));
  }
}
