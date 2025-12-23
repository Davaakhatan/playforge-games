import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';
import playforge from '../utils/PlayforgeSDK.js';

export default class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LeaderboardScene' });
  }

  init(data) {
    this.returnScene = data.returnScene || 'MenuScene';
    this.playerScore = data.playerScore || null;
    this.playerRank = data.playerRank || null;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0a1a);

    // Animated stars
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(Phaser.Math.FloatBetween(0.3, 0.8));
      star.speed = Phaser.Math.FloatBetween(0.3, 1);
      this.stars.push(star);
    }

    // Title
    const title = this.add.text(width / 2, 50, 'LEADERBOARD', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ffd700',
      stroke: '#664400',
      strokeThickness: 6
    });
    title.setOrigin(0.5);

    // Trophy icon using effect
    const trophy = this.add.image(width / 2 - 140, 50, 'effect15');
    trophy.setScale(0.5);
    trophy.setTint(0xffd700);

    const trophy2 = this.add.image(width / 2 + 140, 50, 'effect15');
    trophy2.setScale(0.5);
    trophy2.setTint(0xffd700);

    // Loading text
    this.loadingText = this.add.text(width / 2, height / 2, 'Loading...', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    this.loadingText.setOrigin(0.5);

    // Leaderboard container
    this.leaderboardContainer = this.add.container(0, 0);

    // Back button
    const backBtn = this.add.text(width / 2, height - 60, '[ BACK ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    backBtn.setOrigin(0.5);
    backBtn.setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => {
      backBtn.setColor('#ffffff');
      backBtn.setScale(1.1);
    });

    backBtn.on('pointerout', () => {
      backBtn.setColor('#888888');
      backBtn.setScale(1);
    });

    backBtn.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start(this.returnScene);
    });

    // Keyboard shortcut
    this.input.keyboard.once('keydown-ESC', () => {
      soundManager.playMenuSelect();
      this.scene.start(this.returnScene);
    });

    // Fetch leaderboard
    this.fetchLeaderboard();
  }

  async fetchLeaderboard() {
    const result = await playforge.getLeaderboard({ limit: 10 });

    this.loadingText.setVisible(false);

    if (!result.success || !result.leaderboard) {
      this.showOfflineLeaderboard();
      return;
    }

    this.displayLeaderboard(result.leaderboard);
  }

  showOfflineLeaderboard() {
    const { width, height } = this.cameras.main;

    // Show local high score when offline
    const highScore = localStorage.getItem('spaceShooterHighScore') || 0;

    const offlineText = this.add.text(width / 2, height / 2 - 40, 'Online leaderboard unavailable', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ff6666'
    });
    offlineText.setOrigin(0.5);

    const localText = this.add.text(width / 2, height / 2 + 20, `Your Local Best: ${highScore}`, {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#ffd700'
    });
    localText.setOrigin(0.5);

    const tipText = this.add.text(width / 2, height / 2 + 70, 'Play from Playforge Hub to compete globally!', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    tipText.setOrigin(0.5);
  }

  displayLeaderboard(leaderboard) {
    const { width } = this.cameras.main;
    const startY = 120;
    const rowHeight = 45;

    // Header
    const headerBg = this.add.rectangle(width / 2, startY, 600, 35, 0x333366, 0.8);
    this.leaderboardContainer.add(headerBg);

    const rankHeader = this.add.text(width / 2 - 250, startY, 'RANK', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    rankHeader.setOrigin(0, 0.5);

    const nameHeader = this.add.text(width / 2 - 100, startY, 'PLAYER', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    nameHeader.setOrigin(0, 0.5);

    const waveHeader = this.add.text(width / 2 + 100, startY, 'WAVE', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    waveHeader.setOrigin(0.5);

    const scoreHeader = this.add.text(width / 2 + 220, startY, 'SCORE', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    scoreHeader.setOrigin(0.5);

    this.leaderboardContainer.add([rankHeader, nameHeader, waveHeader, scoreHeader]);

    // Leaderboard entries
    if (leaderboard.length === 0) {
      const noScores = this.add.text(width / 2, startY + 100, 'No scores yet! Be the first!', {
        fontSize: '20px',
        fontFamily: 'Arial',
        color: '#ffff00'
      });
      noScores.setOrigin(0.5);
      this.leaderboardContainer.add(noScores);
      return;
    }

    leaderboard.forEach((entry, index) => {
      const y = startY + 50 + (index * rowHeight);
      const isPlayer = this.playerRank === entry.rank;

      // Row background
      let bgColor = index % 2 === 0 ? 0x1a1a2a : 0x222244;
      if (isPlayer) bgColor = 0x442244;
      if (index === 0) bgColor = 0x443300; // Gold for 1st
      if (index === 1) bgColor = 0x333333; // Silver for 2nd
      if (index === 2) bgColor = 0x332211; // Bronze for 3rd

      const rowBg = this.add.rectangle(width / 2, y, 600, rowHeight - 5, bgColor, 0.8);
      rowBg.setStrokeStyle(1, isPlayer ? 0xff00ff : 0x333366);

      // Rank with medal colors
      let rankColor = '#ffffff';
      let rankText = `#${entry.rank}`;
      if (entry.rank === 1) { rankColor = '#ffd700'; rankText = '1st'; }
      if (entry.rank === 2) { rankColor = '#c0c0c0'; rankText = '2nd'; }
      if (entry.rank === 3) { rankColor = '#cd7f32'; rankText = '3rd'; }

      const rank = this.add.text(width / 2 - 250, y, rankText, {
        fontSize: '20px',
        fontFamily: 'Arial Black',
        color: rankColor
      });
      rank.setOrigin(0, 0.5);

      // Player name
      const name = this.add.text(width / 2 - 100, y, entry.playerName || 'Anonymous', {
        fontSize: '18px',
        fontFamily: 'Arial',
        color: isPlayer ? '#ff00ff' : '#ffffff'
      });
      name.setOrigin(0, 0.5);

      // Wave
      const wave = this.add.text(width / 2 + 100, y, entry.wave ? `Wave ${entry.wave}` : '-', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#00ffff'
      });
      wave.setOrigin(0.5);

      // Score
      const score = this.add.text(width / 2 + 220, y, entry.score.toLocaleString(), {
        fontSize: '20px',
        fontFamily: 'Arial Black',
        color: '#ffff00'
      });
      score.setOrigin(0.5);

      this.leaderboardContainer.add([rowBg, rank, name, wave, score]);

      // Animate entry
      rowBg.setAlpha(0);
      rank.setAlpha(0);
      name.setAlpha(0);
      wave.setAlpha(0);
      score.setAlpha(0);

      this.tweens.add({
        targets: [rowBg, rank, name, wave, score],
        alpha: 1,
        y: y,
        duration: 300,
        delay: index * 80,
        ease: 'Power2'
      });
    });

    // Show player's rank if not in top 10
    if (this.playerRank && this.playerRank > 10) {
      const y = startY + 50 + (10 * rowHeight) + 20;

      const yourRankText = this.add.text(width / 2, y, `Your Rank: #${this.playerRank}`, {
        fontSize: '22px',
        fontFamily: 'Arial Black',
        color: '#ff00ff'
      });
      yourRankText.setOrigin(0.5);
      this.leaderboardContainer.add(yourRankText);
    }
  }

  update() {
    const { height, width } = this.cameras.main;
    this.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > height) {
        star.y = 0;
        star.x = Phaser.Math.Between(0, width);
      }
    });
  }
}
