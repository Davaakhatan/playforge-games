import Phaser from 'phaser';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.score = data?.score || 0;
    this.stage = data?.stage || 1;
    this.timeAlive = data?.time || 0;
    this.longestCombo = data?.longestCombo || 0;
    this.isNewBest = data?.isNewBest || false;
  }

  create() {
    const { width, height } = this.scale;
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('gameover');
    this.audioManager?.bindSceneInput(this);
    this.audioManager?.playGameOver();
    const center = new Phaser.Math.Vector2(width / 2, height / 2 + 20);

    this.add.rectangle(width / 2, height / 2, width, height, 0x050813);
    this.backdrop = this.add.graphics();
    this.stars = [];

    for (let i = 0; i < 120; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setScale(Phaser.Math.FloatBetween(0.25, 1.25));
      star.setAlpha(Phaser.Math.FloatBetween(0.15, 0.9));
      star.speed = Phaser.Math.FloatBetween(8, 44);
      this.stars.push(star);
    }

    const core = this.add.image(center.x, center.y, 'core');
    core.setScale(0.78);
    core.setAlpha(0.6);

    this.tweens.add({
      targets: core,
      scale: 0.88,
      alpha: 0.82,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const title = this.add.text(width / 2, 100, 'RUN COLLAPSED', {
      fontSize: '58px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#ffb2c5',
      stroke: '#23101b',
      strokeThickness: 10
    });
    title.setOrigin(0.5);

    const stats = [
      `Score ${this.score}`,
      `Stage ${this.stage}`,
      `Longest Combo ${this.longestCombo}`,
      `Time ${this.formatTime(this.timeAlive)}`
    ].join('\n');

    const statsText = this.add.text(width / 2, 286, stats, {
      fontSize: '28px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#f4fbff',
      align: 'center',
      lineSpacing: 12
    });
    statsText.setOrigin(0.5);

    const bestScore = parseInt(localStorage.getItem('neonOrbitBestScore') || '0', 10) || 0;
    const bestStage = parseInt(localStorage.getItem('neonOrbitBestStage') || '1', 10) || 1;

    const bestText = this.add.text(width / 2, 430, `Best Score ${bestScore}   •   Best Stage ${bestStage}`, {
      fontSize: '21px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#ffd36f'
    });
    bestText.setOrigin(0.5);

    if (this.isNewBest) {
      const record = this.add.text(width / 2, 470, 'NEW BEST SCORE', {
        fontSize: '26px',
        fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
        color: '#fff4a8'
      });
      record.setOrigin(0.5);

      this.tweens.add({
        targets: record,
        scale: 1.1,
        duration: 600,
        yoyo: true,
        repeat: -1
      });
    }

    const retryButton = this.add.text(width / 2, 556, '[ RUN AGAIN ]', {
      fontSize: '34px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#6bffef'
    });
    retryButton.setOrigin(0.5);
    retryButton.setInteractive({ useHandCursor: true });
    retryButton.on('pointerover', () => {
      this.audioManager?.playUiTap();
      retryButton.setScale(1.06);
      retryButton.setColor('#fff3a0');
    });
    retryButton.on('pointerout', () => {
      retryButton.setScale(1);
      retryButton.setColor('#6bffef');
    });
    retryButton.on('pointerdown', () => {
      this.audioManager?.unlock();
      this.audioManager?.playStart();
      this.scene.start('GameScene');
    });

    const menuButton = this.add.text(width / 2, 610, '[ MENU ]', {
      fontSize: '22px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#93a8c2'
    });
    menuButton.setOrigin(0.5);
    menuButton.setInteractive({ useHandCursor: true });
    menuButton.on('pointerover', () => {
      this.audioManager?.playUiTap();
      menuButton.setScale(1.06);
      menuButton.setColor('#ffffff');
    });
    menuButton.on('pointerout', () => {
      menuButton.setScale(1);
      menuButton.setColor('#93a8c2');
    });
    menuButton.on('pointerdown', () => {
      this.audioManager?.unlock();
      this.audioManager?.playUiTap();
      this.scene.start('MenuScene');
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
    this.input.keyboard.once('keydown-ESC', () => {
      this.audioManager?.unlock();
      this.audioManager?.playUiTap();
      this.scene.start('MenuScene');
    });
  }

  formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  update(time, delta) {
    this.backdrop.clear();
    this.backdrop.lineStyle(3, 0x19334d, 0.6);
    this.backdrop.strokeCircle(this.scale.width / 2, this.scale.height / 2 + 20, 110);
    this.backdrop.lineStyle(3, 0x234d73, 0.5 + 0.05 * Math.sin(time / 400));
    this.backdrop.strokeCircle(this.scale.width / 2, this.scale.height / 2 + 20, 190);
    this.backdrop.lineStyle(3, 0x346991, 0.35 + 0.05 * Math.sin(time / 550));
    this.backdrop.strokeCircle(this.scale.width / 2, this.scale.height / 2 + 20, 270);

    for (const star of this.stars) {
      star.y += (star.speed * delta) / 1000;
      if (star.y > this.scale.height + 4) {
        star.y = -4;
        star.x = Phaser.Math.Between(0, this.scale.width);
      }
    }
  }
}
