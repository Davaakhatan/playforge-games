import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';
import playforge from '../utils/PlayforgeSDK.js';
import achievementManager from '../utils/AchievementManager.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Initialize sound manager
    soundManager.init();

    // Notify Playforge Hub that game is loaded
    playforge.notifyGameLoaded();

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
    const title = this.add.text(width / 2, 120, 'SPACE SHOOTER', {
      fontSize: '64px',
      fontFamily: 'Arial Black',
      color: '#00aaff',
      stroke: '#003366',
      strokeThickness: 8
    });
    title.setOrigin(0.5);

    // Subtitle
    const subtitle = this.add.text(width / 2, 190, 'A Playforge Game', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    subtitle.setOrigin(0.5);

    // Play button
    const playButton = this.add.text(width / 2, 320, '[ START GAME ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    playButton.setOrigin(0.5);
    playButton.setInteractive({ useHandCursor: true });

    playButton.on('pointerover', () => {
      playButton.setColor('#ffff00');
      playButton.setScale(1.1);
      soundManager.playMenuSelect();
    });

    playButton.on('pointerout', () => {
      playButton.setColor('#00ff00');
      playButton.setScale(1);
    });

    playButton.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
    });

    // Leaderboard button
    const leaderboardButton = this.add.text(width / 2, 380, '[ LEADERBOARD ]', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffd700'
    });
    leaderboardButton.setOrigin(0.5);
    leaderboardButton.setInteractive({ useHandCursor: true });

    leaderboardButton.on('pointerover', () => {
      leaderboardButton.setColor('#ffff00');
      leaderboardButton.setScale(1.1);
      soundManager.playMenuSelect();
    });

    leaderboardButton.on('pointerout', () => {
      leaderboardButton.setColor('#ffd700');
      leaderboardButton.setScale(1);
    });

    leaderboardButton.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('LeaderboardScene', { returnScene: 'MenuScene' });
    });

    // Achievements button
    const unlocked = achievementManager.getUnlockedCount();
    const total = achievementManager.getTotalCount();
    const achievementsButton = this.add.text(width / 2, 430, `[ ACHIEVEMENTS ${unlocked}/${total} ]`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ff00ff'
    });
    achievementsButton.setOrigin(0.5);
    achievementsButton.setInteractive({ useHandCursor: true });

    achievementsButton.on('pointerover', () => {
      achievementsButton.setColor('#ffff00');
      achievementsButton.setScale(1.1);
      soundManager.playMenuSelect();
    });

    achievementsButton.on('pointerout', () => {
      achievementsButton.setColor('#ff00ff');
      achievementsButton.setScale(1);
    });

    achievementsButton.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('AchievementsScene');
    });

    // Controls info
    const controls = this.add.text(width / 2, 530,
      'WASD/Arrows - Move  |  Space - Shoot  |  B - Bomb  |  ESC - Pause', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#666666',
      align: 'center'
    });
    controls.setOrigin(0.5);

    // Touch controls info (for mobile)
    if (this.sys.game.device.input.touch) {
      const touchInfo = this.add.text(width / 2, 560, 'Touch: Left side to move, Right button to fire', {
        fontSize: '14px',
        fontFamily: 'Arial',
        color: '#00ffff'
      });
      touchInfo.setOrigin(0.5);
    }

    // High score display
    const highScore = localStorage.getItem('spaceShooterHighScore') || 0;
    const highScoreText = this.add.text(width / 2, 590, `High Score: ${highScore}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffaa00'
    });
    highScoreText.setOrigin(0.5);

    // Version info
    const versionText = this.add.text(width - 16, height - 16, 'v2.0 - Enhanced Edition', {
      fontSize: '12px',
      fontFamily: 'Arial',
      color: '#444444'
    });
    versionText.setOrigin(1, 1);

    // Decorative ships
    const ship1 = this.add.image(200, 300, 'ship1');
    ship1.setScale(0.8);
    ship1.setAngle(180);
    this.tweens.add({
      targets: ship1,
      y: 340,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const ship2 = this.add.image(width - 200, 300, 'ship4');
    ship2.setScale(0.8);
    this.tweens.add({
      targets: ship2,
      y: 260,
      duration: 2500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Keyboard shortcut to start
    this.input.keyboard.once('keydown-SPACE', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: null });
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
