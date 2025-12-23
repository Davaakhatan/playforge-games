import Phaser from 'phaser';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Animated starfield background
    this.stars = [];
    for (let i = 0; i < 100; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(Phaser.Math.FloatBetween(0.3, 1));
      star.speed = Phaser.Math.FloatBetween(0.5, 2);
      this.stars.push(star);
    }

    // Title
    const title = this.add.text(width / 2, 150, 'SPACE SHOOTER', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#00aaff',
      stroke: '#003366',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    // Subtitle
    const subtitle = this.add.text(width / 2, 220, 'A Playforge Game', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    subtitle.setOrigin(0.5);

    // Play button
    const playButton = this.add.text(width / 2, 350, '[ START GAME ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    playButton.setOrigin(0.5);
    playButton.setInteractive({ useHandCursor: true });

    playButton.on('pointerover', () => {
      playButton.setColor('#ffff00');
      playButton.setScale(1.1);
    });

    playButton.on('pointerout', () => {
      playButton.setColor('#00ff00');
      playButton.setScale(1);
    });

    playButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    // Controls info
    const controls = this.add.text(width / 2, 480,
      'CONTROLS:\nArrow Keys / WASD - Move\nSpace - Shoot\nCollect power-ups to survive!', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#666666',
      align: 'center'
    });
    controls.setOrigin(0.5);

    // High score display
    const highScore = localStorage.getItem('spaceShooterHighScore') || 0;
    const highScoreText = this.add.text(width / 2, 560, `High Score: ${highScore}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffaa00'
    });
    highScoreText.setOrigin(0.5);

    // Keyboard shortcut to start
    this.input.keyboard.once('keydown-SPACE', () => {
      this.scene.start('GameScene');
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      this.scene.start('GameScene');
    });
  }

  update() {
    // Animate stars
    const { height } = this.cameras.main;
    this.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > height) {
        star.y = 0;
        star.x = Phaser.Math.Between(0, this.cameras.main.width);
      }
    });
  }
}
