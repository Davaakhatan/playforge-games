export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.collectibles = data.collectibles || 0;
    this.maxCombo = data.maxCombo || 0;
    this.isNewHighScore = data.isNewHighScore || false;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1);
    bg.fillRect(0, 0, width, height);

    // Game Over title
    this.add.text(width / 2, 150, 'GAME OVER', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#ff4444',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5);

    // Score
    this.add.text(width / 2, 280, `Distance: ${this.finalScore}m`, {
      fontSize: '36px',
      fontFamily: 'Arial',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Collectibles
    this.add.text(width / 2, 330, `Pumpkins: ${this.collectibles}`, {
      fontSize: '26px',
      fontFamily: 'Arial',
      color: '#ff6600'
    }).setOrigin(0.5);

    // Max Combo
    if (this.maxCombo > 0) {
      this.add.text(width / 2, 370, `Max Combo: ${this.maxCombo}x`, {
        fontSize: '26px',
        fontFamily: 'Arial',
        color: '#ffcc00'
      }).setOrigin(0.5);
    }

    // New high score
    if (this.isNewHighScore) {
      const highScoreText = this.add.text(width / 2, 400, 'NEW HIGH SCORE!', {
        fontSize: '32px',
        fontFamily: 'Arial Black',
        color: '#ffcc00',
        stroke: '#000000',
        strokeThickness: 4
      }).setOrigin(0.5);

      this.tweens.add({
        targets: highScoreText,
        scale: 1.1,
        duration: 500,
        yoyo: true,
        repeat: -1
      });
    }

    // Buttons
    const restartButton = this.add.text(width / 2, height - 180, '[ PLAY AGAIN ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#00ff00'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    restartButton.on('pointerover', () => {
      restartButton.setColor('#ffffff');
      restartButton.setScale(1.1);
    });
    restartButton.on('pointerout', () => {
      restartButton.setColor('#00ff00');
      restartButton.setScale(1);
    });
    restartButton.on('pointerdown', () => this.scene.start('GameScene'));

    const menuButton = this.add.text(width / 2, height - 120, '[ MAIN MENU ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    menuButton.on('pointerover', () => {
      menuButton.setColor('#ffffff');
      menuButton.setScale(1.1);
    });
    menuButton.on('pointerout', () => {
      menuButton.setColor('#888888');
      menuButton.setScale(1);
    });
    menuButton.on('pointerdown', () => this.scene.start('MenuScene'));

    // Keyboard shortcuts
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('MenuScene'));

    // Decorative elements
    this.add.image(150, height - 80, 'gravestone-cross').setScale(1).setAlpha(0.5);
    this.add.image(width - 150, height - 80, 'gravestone-cross').setScale(1).setAlpha(0.5).setFlipX(true);
  }
}
