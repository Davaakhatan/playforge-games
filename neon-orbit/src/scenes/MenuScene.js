import Phaser from 'phaser';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.scale;
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('menu');
    this.audioManager?.bindSceneInput(this);
    this.center = new Phaser.Math.Vector2(width / 2, height / 2 + 10);
    this.rings = [120, 200, 280];

    this.add.rectangle(width / 2, height / 2, width, height, 0x050813);
    this.backdrop = this.add.graphics();
    this.createStars(width, height);

    this.core = this.add.image(this.center.x, this.center.y, 'core');
    this.core.setAlpha(0.75);
    this.core.setScale(0.85);

    this.pulseHalo = this.add.image(this.center.x, this.center.y, 'pulse');
    this.pulseHalo.setScale(0.95);
    this.pulseHalo.setAlpha(0.1);
    this.pulseHalo.setTint(0x6bffef);

    this.decals = [];
    for (let i = 0; i < 14; i++) {
      const ringIndex = i % this.rings.length;
      const sprite = this.add.image(0, 0, i % 4 === 0 ? 'rareShard' : 'shard');
      sprite.setScale(i % 4 === 0 ? 0.7 : 0.55);
      sprite.setAlpha(i % 4 === 0 ? 0.8 : 0.65);
      this.decals.push({
        sprite,
        ringIndex,
        angle: (Math.PI * 2 * i) / 14,
        speed: 0.08 + ringIndex * 0.03
      });
    }

    const title = this.add.text(width / 2, 112, 'NEON ORBIT', {
      fontSize: '68px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#cffff9',
      stroke: '#11263c',
      strokeThickness: 10
    });
    title.setOrigin(0.5);

    const subtitle = this.add.text(width / 2, 176, 'Switch rings. Chain shards. Survive the reactor loop.', {
      fontSize: '22px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#7bc8df'
    });
    subtitle.setOrigin(0.5);

    const startButton = this.add.text(width / 2, 530, '[ START RUN ]', {
      fontSize: '34px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#6bffef'
    });
    startButton.setOrigin(0.5);
    startButton.setInteractive({ useHandCursor: true });
    startButton.on('pointerover', () => {
      this.audioManager?.playUiTap();
      startButton.setColor('#fff3a0');
      startButton.setScale(1.06);
    });
    startButton.on('pointerout', () => {
      startButton.setColor('#6bffef');
      startButton.setScale(1);
    });
    startButton.on('pointerdown', () => {
      this.audioManager?.unlock();
      this.audioManager?.playStart();
      this.scene.start('GameScene');
    });

    const controls = this.sys.game.device.input.touch
      ? [
          'TOUCH LEFT / RIGHT: choose spin direction',
          'TAP IN / OUT buttons: switch rings',
          'TAP PULSE when charged',
          'Chain shards to keep the multiplier alive'
        ].join('\n')
      : [
          'LEFT / RIGHT: choose spin direction',
          'UP / DOWN: hop between orbit rings',
          'SPACE: release pulse when meter is full',
          'Score multiplies by keeping the combo alive'
        ].join('\n');

    const controlsText = this.add.text(width / 2, 612, controls, {
      fontSize: '17px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#89a7bf',
      align: 'center',
      lineSpacing: 6
    });
    controlsText.setOrigin(0.5);

    const bestScore = parseInt(localStorage.getItem('neonOrbitBestScore') || '0', 10) || 0;
    const bestStage = parseInt(localStorage.getItem('neonOrbitBestStage') || '1', 10) || 1;

    const stats = this.add.text(width - 28, 28, `Best Score ${bestScore}\nBest Stage ${bestStage}`, {
      fontSize: '18px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#ffd36f',
      align: 'right',
      lineSpacing: 8
    });
    stats.setOrigin(1, 0);

    this.add.text(28, 28, 'Arcade survival\nOriginal procedural art', {
      fontSize: '17px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#7b8aa9',
      lineSpacing: 8
    });

    this.muteButton = this.add.text(width - 28, height - 28, this.audioManager?.getMuteLabel() || '[ SOUND ON ]', {
      fontSize: '16px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#93a8c2'
    });
    this.muteButton.setOrigin(1, 1);
    this.muteButton.setInteractive({ useHandCursor: true });
    this.muteButton.on('pointerdown', () => {
      this.audioManager?.unlock();
      this.audioManager?.toggleMuted();
      this.muteButton.setText(this.audioManager?.getMuteLabel() || '[ SOUND ON ]');
    });

    this.tweens.add({
      targets: this.core,
      scale: 0.92,
      alpha: 0.95,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.tweens.add({
      targets: this.pulseHalo,
      angle: 360,
      alpha: 0.2,
      duration: 12000,
      repeat: -1
    });

    this.input.keyboard.once('keydown-SPACE', () => {
      this.audioManager?.unlock();
      this.audioManager?.playStart();
      this.scene.start('GameScene');
    });
    this.input.keyboard.once('keydown-ENTER', () => {
      this.audioManager?.unlock();
      this.audioManager?.playStart();
      this.scene.start('GameScene');
    });
  }

  createStars(width, height) {
    this.stars = [];
    for (let i = 0; i < 120; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setScale(Phaser.Math.FloatBetween(0.3, 1.4));
      star.setAlpha(Phaser.Math.FloatBetween(0.2, 0.9));
      star.speed = Phaser.Math.FloatBetween(8, 40);
      this.stars.push(star);
    }
  }

  drawBackdrop(time) {
    this.backdrop.clear();

    const pulse = 0.18 + 0.05 * Math.sin(time / 400);
    this.backdrop.lineStyle(3, 0x15365a, 0.9);
    this.backdrop.strokeCircle(this.center.x, this.center.y, this.rings[0]);
    this.backdrop.lineStyle(3, 0x214a72, 0.7 + pulse);
    this.backdrop.strokeCircle(this.center.x, this.center.y, this.rings[1]);
    this.backdrop.lineStyle(3, 0x376696, 0.45 + pulse);
    this.backdrop.strokeCircle(this.center.x, this.center.y, this.rings[2]);
  }

  update(time, delta) {
    this.drawBackdrop(time);
    this.pulseHalo.rotation += delta * 0.00008;

    for (const star of this.stars) {
      star.y += (star.speed * delta) / 1000;
      if (star.y > this.scale.height + 6) {
        star.y = -6;
        star.x = Phaser.Math.Between(0, this.scale.width);
      }
    }

    for (const decal of this.decals) {
      decal.angle += (decal.speed * delta) / 1000;
      const radius = this.rings[decal.ringIndex];
      decal.sprite.x = this.center.x + Math.cos(decal.angle) * radius;
      decal.sprite.y = this.center.y + Math.sin(decal.angle) * radius;
      decal.sprite.angle += 35 * (delta / 1000);
    }
  }
}
