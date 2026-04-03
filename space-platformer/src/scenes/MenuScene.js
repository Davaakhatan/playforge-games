import Phaser from 'phaser';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background stars
    this.stars = [];
    for (let i = 0; i < 100; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(Phaser.Math.FloatBetween(0.3, 1));
      star.setScale(Phaser.Math.FloatBetween(0.3, 0.8));
      star.speed = Phaser.Math.FloatBetween(0.2, 0.8);
      this.stars.push(star);
    }

    // Title
    const title = this.add.text(width / 2, 120, 'SPACE STATION ESCAPE', {
      fontSize: '56px',
      fontFamily: 'Arial Black',
      color: '#00ff88',
      stroke: '#003322',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    // Subtitle
    const subtitle = this.add.text(width / 2, 190, 'A Playforge Platformer', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    subtitle.setOrigin(0.5);

    // Animated astronaut
    const astronaut = this.add.image(width / 2, 320, 'astro1');
    astronaut.setScale(1.5);
    this.tweens.add({
      targets: astronaut,
      y: 340,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Play button
    const playButton = this.add.text(width / 2, 450, '[ START GAME ]', {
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

    // Controls
    const controls = this.add.text(width / 2, 540,
      'CONTROLS:\nArrow Keys / WASD - Move & Jump\nSpace - Fire plasma core in boss fights\nCollect all parts and clear 11 levels to escape!', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#666666',
      align: 'center'
    });
    controls.setOrigin(0.5);

    // Best run stats
    const bestScore = parseInt(
      localStorage.getItem('platformerBestScore') ||
      localStorage.getItem('platformerHighScore') ||
      '0',
      10
    ) || 0;
    const bestTime = parseInt(localStorage.getItem('platformerBestTime') || '0', 10) || 0;
    const bestStatsText = this.add.text(
      width / 2,
      620,
      `Best Score: ${bestScore}${bestTime ? `\nFastest Escape: ${this.formatTime(bestTime)}` : ''}`,
      {
        fontSize: '20px',
        fontFamily: 'Arial',
        color: '#ffaa00',
        align: 'center'
      }
    );
    bestStatsText.setOrigin(0.5);

    // Version
    this.add.text(width - 16, height - 16, 'v1.1', {
      fontSize: '12px',
      fontFamily: 'Arial',
      color: '#444444'
    }).setOrigin(1, 1);

    // Keyboard shortcut
    this.input.keyboard.once('keydown-SPACE', () => {
      this.scene.start('GameScene');
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      this.scene.start('GameScene');
    });
  }

  formatTime(ms) {
    if (!ms) return '--:--';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  update() {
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
