import Phaser from 'phaser';
import { CONFIG } from '../config/gameConfig.js';
import { soundManager } from '../utils/SoundManager.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.cameras.main.setBackgroundColor(CONFIG.COLORS.BACKGROUND);

    // Create animated background particles
    this.createBackgroundParticles();

    // Create animated hex grid background
    this.createHexBackground();

    // Title with glow effect
    this.createTitle();

    // Display decorative tiles with evolution animation
    this.createDecorativeTiles();

    // Mode buttons
    this.createButtons();

    // Stats display
    this.createStatsDisplay();

    // Controls hint
    this.add.text(width / 2, height - 30, 'Swipe to merge • Local duel alternates for 30 moves', {
      fontSize: '14px',
      fontFamily: 'Arial, sans-serif',
      color: '#555555'
    }).setOrigin(0.5);

    // Initialize sound on interaction
    this.input.once('pointerdown', () => {
      soundManager.init();
      soundManager.resume();
      soundManager.playClick();
    });

    this.input.keyboard.once('keydown', () => {
      soundManager.init();
      soundManager.resume();
    });
  }

  createBackgroundParticles() {
    const { width, height } = this.cameras.main;

    // Floating particles
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const size = Phaser.Math.Between(2, 5);
      const alpha = Phaser.Math.FloatBetween(0.1, 0.3);

      const particle = this.add.circle(x, y, size, 0xffffff, alpha);

      // Floating animation
      this.tweens.add({
        targets: particle,
        y: y - Phaser.Math.Between(50, 150),
        alpha: 0,
        duration: Phaser.Math.Between(3000, 6000),
        ease: 'Sine.easeInOut',
        repeat: -1,
        delay: Phaser.Math.Between(0, 3000),
        onRepeat: () => {
          particle.x = Phaser.Math.Between(0, width);
          particle.y = height + 20;
          particle.alpha = alpha;
        }
      });
    }
  }

  createHexBackground() {
    const { width, height } = this.cameras.main;

    // Draw faint hex grid pattern
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0xffffff, 0.05);

    const hexSize = 40;
    const rows = Math.ceil(height / (hexSize * 1.5)) + 1;
    const cols = Math.ceil(width / (hexSize * Math.sqrt(3))) + 1;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * hexSize * Math.sqrt(3) + (row % 2) * hexSize * Math.sqrt(3) / 2;
        const y = row * hexSize * 1.5;

        graphics.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = x + Math.cos(angle) * hexSize * 0.8;
          const py = y + Math.sin(angle) * hexSize * 0.8;
          if (i === 0) {
            graphics.moveTo(px, py);
          } else {
            graphics.lineTo(px, py);
          }
        }
        graphics.closePath();
        graphics.strokePath();
      }
    }
  }

  createTitle() {
    const { width } = this.cameras.main;

    // Glow behind title
    const glow = this.add.text(width / 2, 80, 'HEX MERGE', {
      fontSize: '72px',
      fontFamily: 'Arial, sans-serif',
      color: '#e94560'
    }).setOrigin(0.5).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);

    // Pulse glow
    this.tweens.add({
      targets: glow,
      alpha: 0.5,
      scale: 1.05,
      duration: 1500,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    // Main title
    const title = this.add.text(width / 2, 80, 'HEX MERGE', {
      fontSize: '72px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold',
      shadow: { offsetX: 3, offsetY: 3, color: '#000000', blur: 8, fill: true }
    }).setOrigin(0.5);

    // Subtitle with typing effect
    const subtitle = this.add.text(width / 2, 145, '', {
      fontSize: '22px',
      fontFamily: 'Arial, sans-serif',
      color: '#aaaaaa'
    }).setOrigin(0.5);

    const subtitleText = 'Merge tiles to evolve terrain!';
    let charIndex = 0;

    this.time.addEvent({
      delay: 50,
      repeat: subtitleText.length - 1,
      callback: () => {
        subtitle.setText(subtitleText.substring(0, ++charIndex));
      }
    });
  }

  createDecorativeTiles() {
    const { width } = this.cameras.main;

    // Show tile evolution chain
    const tiles = [
      { asset: 'tileStone_full', label: '1' },
      { asset: 'tileDirt_full', label: '2' },
      { asset: 'tileGrass_full', label: '3' },
      { asset: 'tileMagic_full', label: '7' },
      { asset: 'tileLava_full', label: '9' },
    ];

    const startX = width / 2 - (tiles.length - 1) * 50;

    tiles.forEach((tile, i) => {
      // Container for tile + label
      const x = startX + i * 100;
      const y = 220;

      // Tile image
      const img = this.add.image(x, y, tile.asset);
      img.setScale(0.55);

      // Level badge
      const badge = this.add.circle(x + 20, y + 20, 12, 0x000000, 0.7);
      const label = this.add.text(x + 20, y + 20, tile.label, {
        fontSize: '14px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold'
      }).setOrigin(0.5);

      // Arrow between tiles
      if (i < tiles.length - 1) {
        const arrow = this.add.text(x + 50, y, '→', {
          fontSize: '24px',
          color: '#555555'
        }).setOrigin(0.5);
      }

      // Staggered floating animation
      this.tweens.add({
        targets: [img, badge, label],
        y: y - 8,
        duration: 1200 + i * 150,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: i * 100
      });

      // Hover effect
      img.setInteractive();
      img.on('pointerover', () => {
        this.tweens.add({
          targets: img,
          scale: 0.7,
          duration: 150,
          ease: 'Back.easeOut'
        });
        soundManager.playHover();
      });
      img.on('pointerout', () => {
        this.tweens.add({
          targets: img,
          scale: 0.55,
          duration: 150,
          ease: 'Power2'
        });
      });
    });
  }

  createButtons() {
    const { width } = this.cameras.main;
    const buttonY = 320;
    const buttonSpacing = 60;

    const buttons = [
      { text: 'ENDLESS MODE', mode: CONFIG.MODES.ENDLESS, recommended: true },
      { text: 'TIMED 60s', mode: CONFIG.MODES.TIMED_60 },
      { text: 'TIMED 90s', mode: CONFIG.MODES.TIMED_90 },
      { text: '2 PLAYERS', mode: CONFIG.MODES.TWO_PLAYER },
    ];

    buttons.forEach((btn, i) => {
      this.createButton(width / 2, buttonY + i * buttonSpacing, btn.text, () => {
        this.startGame(btn.mode);
      }, btn.recommended);
    });
  }

  createButton(x, y, text, callback, recommended = false) {
    // Button container
    const container = this.add.container(x, y);

    // Button background with gradient effect
    const bg = this.add.rectangle(0, 0, 260, 48, CONFIG.COLORS.UI_SECONDARY, 1);
    bg.setStrokeStyle(2, recommended ? 0xffdd44 : CONFIG.COLORS.ACCENT);
    container.add(bg);

    // Shine effect overlay
    const shine = this.add.rectangle(-130, 0, 40, 48, 0xffffff, 0.1);
    container.add(shine);

    // Button text
    const label = this.add.text(0, 0, text, {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5);
    container.add(label);

    // Recommended badge
    if (recommended) {
      const badge = this.add.text(130, -20, '★', {
        fontSize: '16px',
        color: '#ffdd44'
      }).setOrigin(0.5);
      container.add(badge);

      // Pulse badge
      this.tweens.add({
        targets: badge,
        scale: 1.3,
        duration: 500,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });
    }

    // Make interactive
    bg.setInteractive({ useHandCursor: true });

    // Shine animation loop
    this.tweens.add({
      targets: shine,
      x: 130,
      duration: 1500,
      ease: 'Power2',
      repeat: -1,
      repeatDelay: 2000
    });

    bg.on('pointerover', () => {
      bg.setFillStyle(CONFIG.COLORS.ACCENT);
      this.tweens.add({
        targets: container,
        scale: 1.05,
        duration: 100,
        ease: 'Power2'
      });
      soundManager.playHover();
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(CONFIG.COLORS.UI_SECONDARY);
      this.tweens.add({
        targets: container,
        scale: 1,
        duration: 100,
        ease: 'Power2'
      });
    });

    bg.on('pointerdown', () => {
      soundManager.playClick();

      // Click animation
      this.tweens.add({
        targets: container,
        scale: 0.95,
        duration: 50,
        yoyo: true,
        onComplete: callback
      });
    });

    return container;
  }

  createStatsDisplay() {
    const { width, height } = this.cameras.main;

    // High score
    const highScore = localStorage.getItem('hexMergeHighScore') || 0;

    // Stats container
    const statsY = height - 90;

    // Trophy icon + high score
    this.add.text(width / 2 - 80, statsY, '🏆', {
      fontSize: '28px'
    }).setOrigin(0.5);

    this.add.text(width / 2, statsY, `Best: ${highScore}`, {
      fontSize: '28px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffdd44',
      fontStyle: 'bold',
      shadow: { offsetX: 2, offsetY: 2, color: '#000000', blur: 4, fill: true }
    }).setOrigin(0, 0.5);

    // Animate if high score exists
    if (highScore > 0) {
      const scoreText = this.add.text(width / 2, statsY, `Best: ${highScore}`, {
        fontSize: '28px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffdd44',
        fontStyle: 'bold',
        shadow: { offsetX: 2, offsetY: 2, color: '#000000', blur: 4, fill: true }
      }).setOrigin(0, 0.5);

      // Subtle pulse
      this.tweens.add({
        targets: scoreText,
        scale: 1.05,
        duration: 1000,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });
    }
  }

  startGame(mode) {
    // Fade out transition
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { mode });
    });
  }
}
