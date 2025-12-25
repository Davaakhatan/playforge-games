import Phaser from 'phaser';
import { CONFIG } from '../config/gameConfig.js';
import { soundManager } from '../utils/SoundManager.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.highestLevel = data.highestLevel || 1;
    this.moveCount = data.moveCount || 0;
    this.isNewHighScore = data.isNewHighScore || false;
    this.gameMode = data.gameMode || CONFIG.MODES.ENDLESS;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.cameras.main.setBackgroundColor(CONFIG.COLORS.BACKGROUND);

    // Game Over title
    const titleText = this.isNewHighScore ? 'NEW HIGH SCORE!' : 'GAME OVER';
    const titleColor = this.isNewHighScore ? '#ffdd44' : '#ffffff';

    const title = this.add.text(width / 2, 100, titleText, {
      fontSize: '48px',
      fontFamily: 'Arial, sans-serif',
      color: titleColor,
      fontStyle: 'bold'
    }).setOrigin(0.5);

    // Animate title if new high score
    if (this.isNewHighScore) {
      this.tweens.add({
        targets: title,
        scale: 1.1,
        duration: 500,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });
    }

    // Score display
    this.add.text(width / 2, 200, `Score: ${this.finalScore}`, {
      fontSize: '36px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Stats
    const statsY = 280;
    const statsSpacing = 40;

    this.add.text(width / 2, statsY, `Highest Level: ${this.highestLevel}`, {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    this.add.text(width / 2, statsY + statsSpacing, `Total Moves: ${this.moveCount}`, {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    // Mode played
    const modeNames = {
      [CONFIG.MODES.ENDLESS]: 'Endless Mode',
      [CONFIG.MODES.TIMED_60]: 'Timed (60s)',
      [CONFIG.MODES.TIMED_90]: 'Timed (90s)',
      [CONFIG.MODES.TIMED_120]: 'Timed (120s)',
      [CONFIG.MODES.TWO_PLAYER]: '2 Player',
      [CONFIG.MODES.PUZZLE]: 'Puzzle Mode'
    };

    this.add.text(width / 2, statsY + statsSpacing * 2, modeNames[this.gameMode], {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#888888'
    }).setOrigin(0.5);

    // Buttons
    const buttonY = 450;
    const buttonSpacing = 70;

    this.createButton(width / 2, buttonY, 'PLAY AGAIN', () => {
      this.scene.start('GameScene', { mode: this.gameMode });
    });

    this.createButton(width / 2, buttonY + buttonSpacing, 'MAIN MENU', () => {
      this.scene.start('MenuScene');
    });

    // Display achievement badges based on level reached
    this.displayAchievements();
  }

  createButton(x, y, text, callback) {
    const bg = this.add.rectangle(x, y, 250, 50, CONFIG.COLORS.UI_SECONDARY, 1);
    bg.setStrokeStyle(2, CONFIG.COLORS.ACCENT);

    const label = this.add.text(x, y, text, {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff'
    }).setOrigin(0.5);

    bg.setInteractive({ useHandCursor: true });

    bg.on('pointerover', () => {
      bg.setFillStyle(CONFIG.COLORS.ACCENT);
      soundManager.playHover();
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(CONFIG.COLORS.UI_SECONDARY);
    });

    bg.on('pointerdown', () => {
      soundManager.playClick();
      callback();
    });

    return { bg, label };
  }

  displayAchievements() {
    const { width, height } = this.cameras.main;

    // Show tile evolution achieved
    const tiles = CONFIG.TILE_LEVELS.slice(0, this.highestLevel);
    const startX = width / 2 - (tiles.length - 1) * 25;

    this.add.text(width / 2, height - 100, 'Tiles Unlocked:', {
      fontSize: '18px',
      fontFamily: 'Arial, sans-serif',
      color: '#666666'
    }).setOrigin(0.5);

    tiles.forEach((tile, i) => {
      const img = this.add.image(startX + i * 50, height - 50, tile.asset);
      img.setScale(0.35);

      // Pop-in animation
      img.setScale(0);
      this.tweens.add({
        targets: img,
        scale: 0.35,
        duration: 200,
        delay: i * 100,
        ease: 'Back.easeOut'
      });
    });
  }
}
