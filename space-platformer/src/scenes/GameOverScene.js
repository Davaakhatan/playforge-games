import Phaser from 'phaser';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.won = data.won || false;
    this.completionTime = data.time || 0;
    this.partsCollected = data.parts || 0;
    this.isNewRecord = data.isNewRecord || false;
    this.finalScore = data.score || 0;
    this.finalLevel = data.level || 1;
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
      star.speed = Phaser.Math.FloatBetween(0.5, 2);
      this.stars.push(star);
    }

    if (this.won) {
      this.showVictory(width);
    } else {
      this.showDefeat(width);
    }

    // Play again button
    const playAgainButton = this.add.text(width / 2, 450, '[ PLAY AGAIN ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    playAgainButton.setOrigin(0.5);
    playAgainButton.setInteractive({ useHandCursor: true });

    playAgainButton.on('pointerover', () => {
      playAgainButton.setColor('#ffff00');
      playAgainButton.setScale(1.1);
    });

    playAgainButton.on('pointerout', () => {
      playAgainButton.setColor('#00ff00');
      playAgainButton.setScale(1);
    });

    playAgainButton.on('pointerdown', () => {
      this.scene.start('GameScene');
    });

    // Menu button
    const menuButton = this.add.text(width / 2, 510, '[ MAIN MENU ]', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    menuButton.setOrigin(0.5);
    menuButton.setInteractive({ useHandCursor: true });

    menuButton.on('pointerover', () => {
      menuButton.setColor('#ffffff');
      menuButton.setScale(1.1);
    });

    menuButton.on('pointerout', () => {
      menuButton.setColor('#888888');
      menuButton.setScale(1);
    });

    menuButton.on('pointerdown', () => {
      this.scene.start('MenuScene');
    });

    // Keyboard shortcuts
    this.input.keyboard.once('keydown-SPACE', () => {
      this.scene.start('GameScene');
    });

    this.input.keyboard.once('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });
  }

  showVictory(width) {
    const title = this.add.text(width / 2, 80, 'ALL LEVELS COMPLETE!', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#00ff88',
      stroke: '#003322',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    const astronaut = this.add.image(width / 2, 190, 'astro1');
    astronaut.setScale(1.3);
    this.tweens.add({
      targets: astronaut,
      angle: 360,
      duration: 2000,
      repeat: -1
    });

    // Score display
    const scoreText = this.add.text(width / 2, 280, `Final Score: ${this.finalScore}`, {
      fontSize: '36px',
      fontFamily: 'Arial Black',
      color: '#ffff00'
    });
    scoreText.setOrigin(0.5);

    const timeText = this.add.text(width / 2, 330, `Total Time: ${this.formatTime(this.completionTime)}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    timeText.setOrigin(0.5);

    const levelText = this.add.text(width / 2, 365, `Levels Completed: ${this.finalLevel}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    levelText.setOrigin(0.5);

    if (this.isNewRecord) {
      const recordText = this.add.text(width / 2, 405, 'NEW HIGH SCORE!', {
        fontSize: '28px',
        fontFamily: 'Arial Black',
        color: '#ff00ff'
      });
      recordText.setOrigin(0.5);

      this.tweens.add({
        targets: recordText,
        scale: 1.2,
        duration: 500,
        yoyo: true,
        repeat: -1
      });
    }
  }

  showDefeat(width) {
    const title = this.add.text(width / 2, 100, 'MISSION FAILED', {
      fontSize: '56px',
      fontFamily: 'Arial Black',
      color: '#ff3333',
      stroke: '#660000',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    const astronaut = this.add.image(width / 2, 220, 'astro1');
    astronaut.setScale(1.2);
    astronaut.setTint(0x666666);

    const statsText = this.add.text(width / 2, 330,
      `Level Reached: ${this.finalLevel}\nScore: ${this.finalScore}\nParts Collected: ${this.partsCollected}\nTime: ${this.formatTime(this.completionTime)}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#aaaaaa',
      align: 'center'
    });
    statsText.setOrigin(0.5);
  }

  formatTime(ms) {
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
