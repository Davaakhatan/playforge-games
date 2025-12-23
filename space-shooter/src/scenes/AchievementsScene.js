import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';
import achievementManager from '../utils/AchievementManager.js';

export default class AchievementsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AchievementsScene' });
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
    const title = this.add.text(width / 2, 50, 'ACHIEVEMENTS', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ffd700',
      stroke: '#664400',
      strokeThickness: 6
    });
    title.setOrigin(0.5);

    // Progress text
    const unlocked = achievementManager.getUnlockedCount();
    const total = achievementManager.getTotalCount();
    const progressText = this.add.text(width / 2, 95, `${unlocked}/${total} Unlocked`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    progressText.setOrigin(0.5);

    // Stats section
    this.createStatsSection(width);

    // Achievements grid
    this.createAchievementsGrid(width, height);

    // Back button
    const backBtn = this.add.text(width / 2, height - 50, '[ BACK ]', {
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
      this.scene.start('MenuScene');
    });

    // Keyboard shortcut
    this.input.keyboard.once('keydown-ESC', () => {
      soundManager.playMenuSelect();
      this.scene.start('MenuScene');
    });
  }

  createStatsSection(width) {
    const stats = achievementManager.getStats();
    const y = 140;

    const statsText = this.add.text(width / 2, y,
      `Total Kills: ${stats.totalKills}  |  Bosses: ${stats.bossesDefeated}  |  ` +
      `Rescued: ${stats.astronautsRescued}  |  High Score: ${stats.highScore}`,
      {
        fontSize: '14px',
        fontFamily: 'Arial',
        color: '#666666'
      }
    );
    statsText.setOrigin(0.5);
  }

  createAchievementsGrid(width, height) {
    const achievements = achievementManager.getAllAchievements();
    const startY = 180;
    const itemHeight = 70;
    const columns = 2;
    const itemWidth = 550;

    achievements.forEach((achievement, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = width / 2 + (col - 0.5) * (itemWidth / 2 + 20);
      const y = startY + row * itemHeight;

      if (y > height - 120) return; // Don't overflow

      // Background box
      const boxColor = achievement.unlocked ? 0x2a3a2a : 0x1a1a2a;
      const borderColor = achievement.unlocked ? 0x44aa44 : 0x333366;
      const box = this.add.rectangle(x, y, itemWidth / 2 - 10, itemHeight - 10, boxColor, 0.8);
      box.setStrokeStyle(2, borderColor);

      // Icon
      const icon = this.add.image(x - itemWidth / 4 + 40, y, achievement.icon);
      icon.setScale(0.6);
      if (!achievement.unlocked) {
        icon.setTint(0x333333);
        icon.setAlpha(0.5);
      }

      // Name
      const nameColor = achievement.unlocked ? '#ffffff' : '#666666';
      const name = this.add.text(x - itemWidth / 4 + 80, y - 12, achievement.name, {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: nameColor
      });

      // Description
      const descColor = achievement.unlocked ? '#aaaaaa' : '#444444';
      const desc = this.add.text(x - itemWidth / 4 + 80, y + 8, achievement.description, {
        fontSize: '12px',
        fontFamily: 'Arial',
        color: descColor
      });

      // Progress bar for locked achievements
      if (!achievement.unlocked) {
        const progress = achievementManager.getProgress(achievement.id);
        const barWidth = 100;
        const barX = x + itemWidth / 4 - 70;

        // Background bar
        this.add.rectangle(barX, y, barWidth, 8, 0x333333);
        // Progress fill
        if (progress > 0) {
          const fillWidth = (barWidth - 2) * (progress / 100);
          const fill = this.add.rectangle(barX - (barWidth - fillWidth) / 2, y, fillWidth, 6, 0x4444aa);
        }
        // Progress text
        this.add.text(barX + barWidth / 2 + 10, y, `${Math.floor(progress)}%`, {
          fontSize: '10px',
          fontFamily: 'Arial',
          color: '#666666'
        }).setOrigin(0, 0.5);
      } else {
        // Checkmark for unlocked
        const check = this.add.text(x + itemWidth / 4 - 30, y, '✓', {
          fontSize: '24px',
          fontFamily: 'Arial',
          color: '#44aa44'
        });
        check.setOrigin(0.5);
      }
    });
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
