import Phaser from 'phaser';
import { CONFIG, getTileConfig } from '../config/gameConfig.js';

// Decoration mappings for each level
const DECORATIONS = {
  3: { asset: 'bushSand', scale: 0.4, offsetY: -8 },
  4: { asset: 'bushGrass', scale: 0.4, offsetY: -8 },
  5: { asset: 'treeAutumn_low', scale: 0.35, offsetY: -15 },
  6: { asset: 'rockSnow_1', scale: 0.35, offsetY: -5 },
  7: { asset: 'rockStone', scale: 0.35, offsetY: -8 },
  8: { asset: 'flowerBlue', scale: 0.5, offsetY: -5, glow: true },
  9: { asset: 'waveWater', scale: 0.4, offsetY: 0, animate: true },
  10: { asset: 'waveLava', scale: 0.4, offsetY: 0, animate: true, glow: true },
  // Evolved levels with special decorations
  11: { asset: 'pineBlue_mid', scale: 0.35, offsetY: -18, glow: true, pulse: true },
  12: { asset: 'treeGreen_high', scale: 0.35, offsetY: -22, glow: true, sparkle: true },
  13: { asset: 'flowerBlue', scale: 0.6, offsetY: -5, glow: true, rotate: true },
  14: { asset: 'waveLava', scale: 0.5, offsetY: 0, animate: true, glow: true, intense: true },
  15: { asset: 'flowerYellow', scale: 0.6, offsetY: -5, glow: true, rainbow: true, sparkle: true },
};

/**
 * Represents a single tile on the hex grid with decorations
 */
export default class Tile extends Phaser.GameObjects.Container {
  constructor(scene, x, y, level = 1, specialType = null) {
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

    // Special tile properties
    this.specialType = specialType; // 'wild', '2x', '3x', or null
    this.specialBadge = null;
    this.wildShimmer = null;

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

    // Glow effect (behind tile for high levels - level 8+ gets glow)
    if (this._level >= 8) {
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

    // Add special tile effects
    if (this.specialType) {
      this.createSpecialEffects();
    }

    // Set initial scale for spawn animation
    this.setScale(0);
  }

  createSpecialEffects() {
    if (this.specialType === 'wild') {
      // Wild tile: Rainbow shimmer effect
      this.wildShimmer = this.scene.add.circle(0, 0, 35, 0xffffff, 0.3);
      this.add(this.wildShimmer);
      this.sendToBack(this.wildShimmer);

      // Rainbow color cycling
      this.wildTween = this.scene.tweens.addCounter({
        from: 0,
        to: 360,
        duration: 1500,
        repeat: -1,
        onUpdate: (tween) => {
          const hue = tween.getValue();
          const color = Phaser.Display.Color.HSLToColor(hue / 360, 1, 0.6);
          this.wildShimmer.setFillStyle(color.color, 0.4);
          this.tileSprite.setTint(color.color);
        }
      });

      // Pulsing animation
      this.scene.tweens.add({
        targets: this.wildShimmer,
        scale: 1.3,
        alpha: 0.2,
        duration: 800,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });

      // Wild badge
      this.specialBadge = this.scene.add.text(0, -25, '★', {
        fontSize: '20px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0.5);
      this.add(this.specialBadge);

      // Rotate star
      this.scene.tweens.add({
        targets: this.specialBadge,
        angle: 360,
        duration: 3000,
        repeat: -1,
        ease: 'Linear'
      });

    } else if (this.specialType === '2x' || this.specialType === '3x') {
      // Multiplier tile: Badge with multiplier value
      const multiplierColor = this.specialType === '3x' ? 0xffdd00 : 0x44ff44;

      // Glow behind badge
      const badgeGlow = this.scene.add.circle(15, -20, 15, multiplierColor, 0.5);
      this.add(badgeGlow);

      this.scene.tweens.add({
        targets: badgeGlow,
        scale: 1.3,
        alpha: 0.2,
        duration: 600,
        yoyo: true,
        repeat: -1
      });

      // Badge background
      const badgeBg = this.scene.add.circle(15, -20, 12, multiplierColor, 1);
      this.add(badgeBg);

      // Badge text
      this.specialBadge = this.scene.add.text(15, -20, this.specialType, {
        fontSize: '12px',
        fontFamily: 'Arial, sans-serif',
        color: '#000000',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      this.add(this.specialBadge);

      // Bounce animation for badge
      this.scene.tweens.add({
        targets: [badgeBg, this.specialBadge, badgeGlow],
        y: '-=3',
        duration: 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

    } else if (this.specialType === 'bomb') {
      // Bomb tile: Pulsing red/orange glow with bomb icon
      this.bombGlow = this.scene.add.circle(0, 0, 40, 0xff4500, 0.4);
      this.add(this.bombGlow);
      this.sendToBack(this.bombGlow);

      // Pulsing danger glow
      this.scene.tweens.add({
        targets: this.bombGlow,
        scale: 1.4,
        alpha: 0.15,
        duration: 400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      // Color shift from orange to red
      this.bombTween = this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 800,
        yoyo: true,
        repeat: -1,
        onUpdate: (tween) => {
          const t = tween.getValue();
          const r = Math.floor(255);
          const g = Math.floor(69 + (140 - 69) * (1 - t));
          const b = Math.floor(0);
          const color = Phaser.Display.Color.GetColor(r, g, b);
          this.bombGlow.setFillStyle(color, 0.4);
          this.tileSprite.setTint(color);
        }
      });

      // Bomb icon badge
      this.specialBadge = this.scene.add.text(0, -28, '💣', {
        fontSize: '18px'
      }).setOrigin(0.5);
      this.add(this.specialBadge);

      // Shake animation for bomb icon
      this.scene.tweens.add({
        targets: this.specialBadge,
        angle: { from: -8, to: 8 },
        duration: 150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

    } else if (this.specialType === 'freeze') {
      // Freeze tile: Blue icy appearance, immovable
      this.freezeGlow = this.scene.add.circle(0, 0, 38, 0x00bfff, 0.4);
      this.add(this.freezeGlow);
      this.sendToBack(this.freezeGlow);

      // Icy shimmer
      this.freezeTween = this.scene.tweens.addCounter({
        from: 0.3,
        to: 0.6,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        onUpdate: (tween) => {
          this.freezeGlow.setAlpha(tween.getValue());
        }
      });

      // Apply icy tint
      this.tileSprite.setTint(0x87ceeb);

      // Ice crystal badge
      this.specialBadge = this.scene.add.text(0, -28, '❄️', {
        fontSize: '18px'
      }).setOrigin(0.5);
      this.add(this.specialBadge);

      // Gentle rotate
      this.scene.tweens.add({
        targets: this.specialBadge,
        angle: 360,
        duration: 6000,
        repeat: -1,
        ease: 'Linear'
      });

      // Ice particles occasionally
      this.iceParticleTimer = this.scene.time.addEvent({
        delay: 800,
        callback: () => this.createIceParticle(),
        loop: true
      });
    }
  }

  createIceParticle() {
    if (!this.scene || !this.active) return;

    const particle = this.scene.add.star(
      this.x + Phaser.Math.Between(-15, 15),
      this.y + Phaser.Math.Between(-25, 0),
      6, 2, 4, 0x00bfff
    );
    particle.setScale(0);
    particle.setDepth(this.depth + 1);

    this.scene.tweens.add({
      targets: particle,
      scale: 0.5,
      y: particle.y + 15,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => particle.destroy()
    });
  }

  createGlowEffect(color) {
    const config = getTileConfig(this._level);
    const isEvolved = config.evolved;
    const isRainbow = config.rainbow;

    // Evolved levels get bigger, more intense glow
    const glowSize = isEvolved ? 45 : 35;
    const glowAlpha = isEvolved ? 0.5 : 0.3;

    // Create pulsing glow circle behind the tile
    this.glowEffect = this.scene.add.circle(0, 0, glowSize, color, glowAlpha);
    this.add(this.glowEffect);
    this.sendToBack(this.glowEffect);

    // Rainbow effect for celestial level
    if (isRainbow) {
      this.rainbowTween = this.scene.tweens.addCounter({
        from: 0,
        to: 360,
        duration: 2000,
        repeat: -1,
        onUpdate: (tween) => {
          const hue = tween.getValue();
          const color = Phaser.Display.Color.HSLToColor(hue / 360, 1, 0.5);
          this.glowEffect.setFillStyle(color.color, glowAlpha);
          this.tileSprite.setTint(color.color);
        }
      });
    }

    // Pulsing animation - faster and more intense for evolved
    this.scene.tweens.add({
      targets: this.glowEffect,
      scale: isEvolved ? 1.5 : 1.3,
      alpha: isEvolved ? 0.2 : 0.1,
      duration: isEvolved ? 600 : 1000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    // Add outer ring for evolved levels
    if (isEvolved) {
      this.outerRing = this.scene.add.circle(0, 0, 50, color, 0);
      this.outerRing.setStrokeStyle(2, color, 0.5);
      this.add(this.outerRing);
      this.sendToBack(this.outerRing);

      this.scene.tweens.add({
        targets: this.outerRing,
        scale: 1.3,
        alpha: 0,
        duration: 1500,
        ease: 'Power2',
        repeat: -1
      });
    }
  }

  updateDecoration() {
    // Remove old decoration and effects
    if (this.decoration) {
      if (this.decorationTween) {
        this.decorationTween.stop();
      }
      this.decoration.destroy();
      this.decoration = null;
    }
    if (this.sparkleTimer) {
      this.sparkleTimer.remove();
      this.sparkleTimer = null;
    }

    // Get decoration config - use highest defined level for levels beyond 15
    const decLevel = Math.min(this._level, 15);
    const decConfig = DECORATIONS[decLevel];
    const tileConfig = getTileConfig(this._level);
    const intensity = tileConfig.intensity || 1;

    if (decConfig) {
      this.decoration = this.scene.add.image(0, decConfig.offsetY, decConfig.asset);
      this.decoration.setScale(decConfig.scale * (1 + intensity * 0.1));
      this.add(this.decoration);

      // Animated decorations (waves)
      if (decConfig.animate) {
        const speed = decConfig.intense ? 300 : 500;
        const amplitude = decConfig.intense ? 5 : 3;
        this.decorationTween = this.scene.tweens.add({
          targets: this.decoration,
          y: decConfig.offsetY - amplitude,
          duration: speed / (1 + intensity * 0.2),
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1
        });
      }

      // Pulse effect
      if (decConfig.pulse) {
        this.scene.tweens.add({
          targets: this.decoration,
          scale: decConfig.scale * 1.2 * (1 + intensity * 0.1),
          duration: 800,
          ease: 'Sine.easeInOut',
          yoyo: true,
          repeat: -1
        });
      }

      // Rotate effect
      if (decConfig.rotate) {
        this.scene.tweens.add({
          targets: this.decoration,
          angle: 360,
          duration: 3000 / (1 + intensity * 0.3),
          ease: 'Linear',
          repeat: -1
        });
      }

      // Sparkle effect - spawn particles periodically
      if (decConfig.sparkle || this._level >= 12) {
        this.sparkleTimer = this.scene.time.addEvent({
          delay: 500 / (1 + intensity * 0.5),
          callback: () => this.createSparkleParticle(),
          loop: true
        });
      }

      // Bring level text to front
      this.bringToTop(this.levelText);
    }

    // Apply tint for evolved levels
    if (tileConfig.evolved && !tileConfig.rainbow) {
      this.tileSprite.setTint(tileConfig.color);
    }
  }

  createSparkleParticle() {
    if (!this.scene || !this.active) return;

    const config = getTileConfig(this._level);
    const sparkle = this.scene.add.star(
      this.x + Phaser.Math.Between(-15, 15),
      this.y + Phaser.Math.Between(-20, 5),
      4, 2, 5, config.color
    );
    sparkle.setScale(0);
    sparkle.setDepth(this.depth + 1);

    this.scene.tweens.add({
      targets: sparkle,
      scale: 0.8,
      y: sparkle.y - 20,
      alpha: 0,
      angle: 180,
      duration: 600,
      ease: 'Power2',
      onComplete: () => sparkle.destroy()
    });
  }

  updateGraphics() {
    const config = getTileConfig(this._level);
    this.tileSprite.setTexture(config.asset);
    this.levelText.setText(this._level.toString());

    // Update decoration
    this.updateDecoration();

    // Add or update glow for high levels (8+)
    if (this._level >= 8) {
      // Remove old glow effects to recreate with new color
      if (this.glowEffect) {
        this.glowEffect.destroy();
        this.glowEffect = null;
      }
      if (this.outerRing) {
        this.outerRing.destroy();
        this.outerRing = null;
      }
      if (this.rainbowTween) {
        this.rainbowTween.stop();
        this.rainbowTween = null;
      }
      this.createGlowEffect(config.color);
      this.sendToBack(this.glowEffect);
      if (this.outerRing) {
        this.sendToBack(this.outerRing);
      }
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
    const intensity = config.intensity || 1;
    const particleCount = Math.min(8 + this._level * 2 + intensity * 3, 30);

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
      // Stop all animations and timers
      if (this.decorationTween) {
        this.decorationTween.stop();
      }
      if (this.sparkleTimer) {
        this.sparkleTimer.remove();
      }
      if (this.rainbowTween) {
        this.rainbowTween.stop();
      }
      if (this.wildTween) {
        this.wildTween.stop();
      }
      if (this.bombTween) {
        this.bombTween.stop();
      }
      if (this.freezeTween) {
        this.freezeTween.stop();
      }
      if (this.iceParticleTimer) {
        this.iceParticleTimer.remove();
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
