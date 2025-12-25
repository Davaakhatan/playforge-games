import Phaser from 'phaser';
import { CONFIG, getTileConfig } from '../config/gameConfig.js';

// Decoration mappings for each level
const DECORATIONS = {
  3: { asset: 'bushGrass', scale: 0.4, offsetY: -8 },
  4: { asset: 'treeGreen_low', scale: 0.35, offsetY: -15 },
  5: { asset: 'treeAutumn_mid', scale: 0.35, offsetY: -18 },
  6: { asset: 'rockSnow_1', scale: 0.35, offsetY: -5 },
  7: { asset: 'flowerBlue', scale: 0.5, offsetY: -5, glow: true },
  8: { asset: 'waveWater', scale: 0.4, offsetY: 0, animate: true },
  9: { asset: 'waveLava', scale: 0.4, offsetY: 0, animate: true, glow: true },
};

/**
 * Represents a single tile on the hex grid with decorations
 */
export default class Tile extends Phaser.GameObjects.Container {
  constructor(scene, x, y, level = 1) {
    super(scene, x, y);

    this.scene = scene;
    this._level = level;
    this.hexQ = 0;
    this.hexR = 0;
    this.isMoving = false;
    this.isMerging = false;
    this.decoration = null;
    this.glowEffect = null;
    this.decorationTween = null;

    // Create tile sprite
    this.createTileGraphics();

    scene.add.existing(this);
  }

  get level() {
    return this._level;
  }

  set level(value) {
    this._level = value;
    this.updateGraphics();
  }

  createTileGraphics() {
    const config = getTileConfig(this._level);

    // Glow effect (behind tile for high levels)
    if (this._level >= 7) {
      this.createGlowEffect(config.color);
    }

    // Main tile sprite
    this.tileSprite = this.scene.add.image(0, 0, config.asset);
    this.tileSprite.setScale(0.65);
    this.add(this.tileSprite);

    // Add decoration if level >= 3
    this.updateDecoration();

    // Level indicator text
    this.levelText = this.scene.add.text(0, 18, this._level.toString(), {
      fontSize: '16px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5);
    this.add(this.levelText);

    // Set initial scale for spawn animation
    this.setScale(0);
  }

  createGlowEffect(color) {
    // Create pulsing glow circle behind the tile
    this.glowEffect = this.scene.add.circle(0, 0, 35, color, 0.3);
    this.add(this.glowEffect);
    this.sendToBack(this.glowEffect);

    // Pulsing animation
    this.scene.tweens.add({
      targets: this.glowEffect,
      scale: 1.3,
      alpha: 0.1,
      duration: 1000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
  }

  updateDecoration() {
    // Remove old decoration
    if (this.decoration) {
      if (this.decorationTween) {
        this.decorationTween.stop();
      }
      this.decoration.destroy();
      this.decoration = null;
    }

    // Add new decoration based on level
    const decConfig = DECORATIONS[this._level];
    if (decConfig) {
      this.decoration = this.scene.add.image(0, decConfig.offsetY, decConfig.asset);
      this.decoration.setScale(decConfig.scale);
      this.add(this.decoration);

      // Animated decorations (waves)
      if (decConfig.animate) {
        this.decorationTween = this.scene.tweens.add({
          targets: this.decoration,
          y: decConfig.offsetY - 3,
          duration: 500,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1
        });
      }

      // Bring level text to front
      this.bringToTop(this.levelText);
    }
  }

  updateGraphics() {
    const config = getTileConfig(this._level);
    this.tileSprite.setTexture(config.asset);
    this.levelText.setText(this._level.toString());

    // Update decoration
    this.updateDecoration();

    // Add glow for high levels
    if (this._level >= 7 && !this.glowEffect) {
      this.createGlowEffect(config.color);
      this.sendToBack(this.glowEffect);
    }
  }

  setHexPosition(q, r) {
    this.hexQ = q;
    this.hexR = r;
  }

  spawn() {
    return new Promise((resolve) => {
      // Bounce spawn animation
      this.scene.tweens.add({
        targets: this,
        scale: { from: 0, to: 1.1 },
        duration: 150,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: this,
            scale: 1,
            duration: 100,
            ease: 'Power2',
            onComplete: resolve
          });
        }
      });

      // Rotation wobble
      this.scene.tweens.add({
        targets: this,
        angle: { from: -10, to: 0 },
        duration: 200,
        ease: 'Elastic.easeOut'
      });
    });
  }

  moveTo(x, y, duration = CONFIG.SLIDE_DURATION) {
    return new Promise((resolve) => {
      this.isMoving = true;

      // Squash and stretch effect
      this.scene.tweens.add({
        targets: this,
        scaleX: 0.9,
        scaleY: 1.1,
        duration: duration / 2,
        ease: 'Power2',
        yoyo: true
      });

      this.scene.tweens.add({
        targets: this,
        x: x,
        y: y,
        duration: duration,
        ease: 'Power2',
        onComplete: () => {
          this.isMoving = false;
          resolve();
        }
      });
    });
  }

  merge() {
    return new Promise((resolve) => {
      this.isMerging = true;

      // Big pop effect with rotation
      this.scene.tweens.add({
        targets: this,
        scale: 1.4,
        angle: 15,
        duration: CONFIG.MERGE_DURATION / 2,
        ease: 'Back.easeOut',
        yoyo: true,
        onComplete: () => {
          this.isMerging = false;
          this.angle = 0;
          resolve();
        }
      });

      // Flash white
      this.tileSprite.setTint(0xffffff);
      this.scene.time.delayedCall(100, () => {
        this.tileSprite.clearTint();
      });

      // Create particle effect
      this.createMergeParticles();

      // Create ring effect
      this.createRingEffect();
    });
  }

  createMergeParticles() {
    const config = getTileConfig(this._level);
    const particleCount = Math.min(8 + this._level * 2, 20);

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 / particleCount) * i + Math.random() * 0.3;
      const distance = 30 + Math.random() * 30;
      const size = 3 + Math.random() * 4;

      const particle = this.scene.add.circle(
        this.x,
        this.y,
        size,
        config.color
      );

      this.scene.tweens.add({
        targets: particle,
        x: this.x + Math.cos(angle) * distance,
        y: this.y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0,
        duration: 300 + Math.random() * 200,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      });
    }

    // Sparkles for high levels
    if (this._level >= 5) {
      this.createSparkles();
    }
  }

  createSparkles() {
    const config = getTileConfig(this._level);

    for (let i = 0; i < 6; i++) {
      const sparkle = this.scene.add.star(
        this.x + Phaser.Math.Between(-20, 20),
        this.y + Phaser.Math.Between(-20, 20),
        4, 2, 6, config.color
      );
      sparkle.setScale(0);

      this.scene.tweens.add({
        targets: sparkle,
        scale: 1,
        alpha: 0,
        angle: 180,
        duration: 400,
        delay: i * 50,
        ease: 'Power2',
        onComplete: () => sparkle.destroy()
      });
    }
  }

  createRingEffect() {
    const config = getTileConfig(this._level);

    const ring = this.scene.add.circle(this.x, this.y, 10, config.color, 0);
    ring.setStrokeStyle(3, config.color, 1);

    this.scene.tweens.add({
      targets: ring,
      scale: 3,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => ring.destroy()
    });
  }

  destroyAnimated() {
    return new Promise((resolve) => {
      // Stop decoration animation
      if (this.decorationTween) {
        this.decorationTween.stop();
      }

      this.scene.tweens.add({
        targets: this,
        scale: 0,
        alpha: 0,
        angle: 45,
        duration: 150,
        ease: 'Power2',
        onComplete: () => {
          this.destroy();
          resolve();
        }
      });
    });
  }

  levelUp() {
    this._level++;
    this.updateGraphics();
    return this.merge();
  }

  highlight(enabled = true) {
    if (enabled) {
      this.tileSprite.setTint(0xffffaa);
      this.scene.tweens.add({
        targets: this,
        scale: 1.1,
        duration: 100,
        ease: 'Power2'
      });
    } else {
      this.tileSprite.clearTint();
      this.scene.tweens.add({
        targets: this,
        scale: 1,
        duration: 100,
        ease: 'Power2'
      });
    }
  }

  // Wiggle animation when tile can't move
  wiggle() {
    this.scene.tweens.add({
      targets: this,
      x: this.x + 5,
      duration: 50,
      yoyo: true,
      repeat: 3,
      ease: 'Power2'
    });
  }

  // Idle bounce animation
  idleBounce() {
    this.scene.tweens.add({
      targets: this,
      y: this.y - 5,
      duration: 300,
      yoyo: true,
      ease: 'Sine.easeInOut'
    });
  }
}
