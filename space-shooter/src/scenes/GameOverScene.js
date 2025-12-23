import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';
import playforge from '../utils/PlayforgeSDK.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.finalWave = data.wave || 1;
    this.isNewHighScore = data.isNewHighScore || false;
    this.globalRank = null; // Will be set after score submission
    this.newAchievements = data.newAchievements || [];
  }

  create() {
    const { width, height } = this.cameras.main;

    // Submit score to Playforge Hub
    this.submitScoreToHub();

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

    // Game Over title
    const title = this.add.text(width / 2, 100, 'GAME OVER', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#ff3333',
      stroke: '#660000',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    // Stats
    const scoreText = this.add.text(width / 2, 200, `Final Score: ${this.finalScore}`, {
      fontSize: '36px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    scoreText.setOrigin(0.5);

    const waveText = this.add.text(width / 2, 250, `Waves Survived: ${this.finalWave}`, {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    waveText.setOrigin(0.5);

    // New high score celebration
    if (this.isNewHighScore) {
      const highScoreText = this.add.text(width / 2, 320, 'NEW HIGH SCORE!', {
        fontSize: '32px',
        fontFamily: 'Arial Black',
        color: '#ffff00'
      });
      highScoreText.setOrigin(0.5);

      // Pulsing animation
      this.tweens.add({
        targets: highScoreText,
        scale: 1.2,
        duration: 500,
        yoyo: true,
        repeat: -1
      });

      // Celebratory particles
      for (let i = 0; i < 20; i++) {
        const partNum = Phaser.Math.Between(43, 56);
        const particle = this.add.image(
          width / 2 + Phaser.Math.Between(-200, 200),
          320,
          `part${partNum}`
        );
        particle.setScale(0.5);
        particle.setTint(Phaser.Math.Between(0xffff00, 0xff00ff));

        this.tweens.add({
          targets: particle,
          y: particle.y + Phaser.Math.Between(100, 300),
          x: particle.x + Phaser.Math.Between(-100, 100),
          alpha: 0,
          angle: Phaser.Math.Between(-360, 360),
          duration: 2000,
          delay: i * 100,
          onComplete: () => particle.destroy()
        });
      }
    }

    // Show new achievements
    if (this.newAchievements.length > 0) {
      this.showAchievementUnlocks(width);
    }

    // Play again button
    const playAgainButton = this.add.text(width / 2, 420, '[ PLAY AGAIN ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    playAgainButton.setOrigin(0.5);
    playAgainButton.setInteractive({ useHandCursor: true });

    playAgainButton.on('pointerover', () => {
      playAgainButton.setColor('#ffff00');
      playAgainButton.setScale(1.1);
      soundManager.playMenuSelect();
    });

    playAgainButton.on('pointerout', () => {
      playAgainButton.setColor('#00ff00');
      playAgainButton.setScale(1);
    });

    playAgainButton.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
    });

    // Global rank display (will be updated after score submission)
    this.rankText = this.add.text(width / 2, 290, 'Submitting score...', {
      fontSize: '22px',
      fontFamily: 'Arial',
      color: '#00ffff'
    });
    this.rankText.setOrigin(0.5);

    // Leaderboard button
    const leaderboardButton = this.add.text(width / 2, 480, '[ LEADERBOARD ]', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffd700'
    });
    leaderboardButton.setOrigin(0.5);
    leaderboardButton.setInteractive({ useHandCursor: true });

    leaderboardButton.on('pointerover', () => {
      leaderboardButton.setColor('#ffff00');
      leaderboardButton.setScale(1.1);
    });

    leaderboardButton.on('pointerout', () => {
      leaderboardButton.setColor('#ffd700');
      leaderboardButton.setScale(1);
    });

    leaderboardButton.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('LeaderboardScene', {
        returnScene: 'GameOverScene',
        playerScore: this.finalScore,
        playerRank: this.globalRank
      });
    });

    // Menu button
    const menuButton = this.add.text(width / 2, 530, '[ MAIN MENU ]', {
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
      soundManager.playMenuSelect();
      this.scene.start('MenuScene');
    });

    // Tips
    const tips = [
      'TIP: Collect coins to buy upgrades in the shop!',
      'TIP: Boss battles appear every 5 waves!',
      'TIP: Homing missiles track enemies automatically!',
      'TIP: The laser beam deals continuous damage!',
      'TIP: Spread shot hits multiple enemies at once!'
    ];
    const randomTip = Phaser.Utils.Array.GetRandom(tips);

    const tipText = this.add.text(width / 2, 600, randomTip, {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#00aaff'
    });
    tipText.setOrigin(0.5);

    // Keyboard shortcuts
    this.input.keyboard.once('keydown-SPACE', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
    });

    this.input.keyboard.once('keydown-ESC', () => {
      soundManager.playMenuSelect();
      this.scene.start('MenuScene');
    });
  }

  showAchievementUnlocks(width) {
    const startY = 360;
    const spacing = 35;

    const achievementTitle = this.add.text(width / 2, startY - 30, 'ACHIEVEMENTS UNLOCKED!', {
      fontSize: '20px',
      fontFamily: 'Arial Black',
      color: '#ffd700'
    });
    achievementTitle.setOrigin(0.5);

    this.tweens.add({
      targets: achievementTitle,
      scale: 1.1,
      duration: 500,
      yoyo: true,
      repeat: -1
    });

    this.newAchievements.forEach((achievement, index) => {
      const y = startY + index * spacing;

      // Icon
      const icon = this.add.image(width / 2 - 120, y, achievement.icon);
      icon.setScale(0.4);

      // Name
      const name = this.add.text(width / 2 - 90, y, achievement.name, {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff'
      });
      name.setOrigin(0, 0.5);

      // Animate in
      icon.setAlpha(0);
      name.setAlpha(0);
      icon.setX(width / 2 - 150);

      this.tweens.add({
        targets: [icon, name],
        alpha: 1,
        x: '+=30',
        duration: 500,
        delay: index * 200,
        ease: 'Power2'
      });
    });
  }

  async submitScoreToHub() {
    try {
      const result = await playforge.submitScore({
        score: this.finalScore,
        wave: this.finalWave,
        metadata: {
          isNewHighScore: this.isNewHighScore,
        },
      });

      if (result.success && result.entry) {
        console.log('Score submitted to Playforge Hub:', result);
        this.globalRank = result.entry.rank;

        // Update rank display if it exists
        if (this.rankText) {
          this.rankText.setText(`Global Rank: #${this.globalRank}`);
          this.rankText.setVisible(true);
        }

        // Notify hub of game over
        playforge.notifyGameOver({
          score: this.finalScore,
          wave: this.finalWave,
          rank: result.entry.rank,
        });
      }
    } catch (error) {
      console.error('Failed to submit score:', error);
    }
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
