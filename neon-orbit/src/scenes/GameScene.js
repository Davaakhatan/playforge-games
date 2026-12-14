import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.score = 0;
    this.combo = 0;
    this.longestCombo = 0;
    this.comboExpiresAt = 0;
    this.comboWindowMs = 1800;
    this.phase = 0;
    this.stage = 1;
    this.collectedTotal = 0;
    this.lives = 3;
    this.gameOver = false;
    this.startedAt = 0;
    this.invulnerableUntil = 0;
    this.lastRingShiftAt = 0;
    this.nextOrbiterSpawnAt = 0;
    this.nextSpikeSpawnAt = 0;
    this.nextTrailAt = 0;
    this.lastObjectivePromptAt = 0;
    this.isTouchDevice = false;
  }

  create() {
    const { width, height } = this.scale;
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('game');
    this.audioManager?.bindSceneInput(this);
    this.isTouchDevice = this.sys.game.device.input.touch;
    this.center = new Phaser.Math.Vector2(width / 2, height / 2 + 20);
    this.rings = [110, 190, 270];
    this.startedAt = this.time.now;

    this.add.rectangle(width / 2, height / 2, width, height, 0x050813);
    this.backdrop = this.add.graphics();
    this.phaseBar = this.add.graphics();
    this.createStars(width, height);

    this.core = this.add.image(this.center.x, this.center.y, 'core');
    this.core.setAlpha(0.82);
    this.core.setScale(0.84);

    this.shards = [];
    this.orbiters = [];
    this.spikes = [];
    this.player = {
      angle: -Math.PI / 2,
      ringIndex: 1,
      currentRadius: this.rings[1],
      targetRadius: this.rings[1],
      direction: 1,
      baseSpeed: 2.5,
      sprite: this.add.image(0, 0, 'player')
    };
    this.player.sprite.setScale(0.88);

    this.createUi(width, height);
    this.bindControls();
    this.createTouchControls(width, height);

    for (let i = 0; i < 4; i++) {
      this.spawnShard();
    }

    for (let i = 0; i < 2; i++) {
      this.spawnOrbiter();
    }

    this.nextOrbiterSpawnAt = this.time.now + 1800;
    this.nextSpikeSpawnAt = this.time.now + 1300;

    this.showBanner('SURVIVE THE ORBIT', '#6bffef');
    this.updatePlayerPosition();
    this.refreshUi();
  }

  createStars(width, height) {
    this.stars = [];
    for (let i = 0; i < 140; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setScale(Phaser.Math.FloatBetween(0.25, 1.25));
      star.setAlpha(Phaser.Math.FloatBetween(0.15, 0.9));
      star.speed = Phaser.Math.FloatBetween(6, 34);
      this.stars.push(star);
    }
  }

  createUi(width, height) {
    this.scoreText = this.add.text(24, 20, 'Score 0', {
      fontSize: '28px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#f5fbff'
    });

    this.stageText = this.add.text(24, 58, 'Stage 1', {
      fontSize: '20px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#87b9da'
    });

    this.comboText = this.add.text(24, 90, 'Combo x1', {
      fontSize: '20px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#fff4a8'
    });

    this.livesText = this.add.text(width - 24, 20, 'Lives 3', {
      fontSize: '24px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#ff9bad'
    });
    this.livesText.setOrigin(1, 0);

    this.timeText = this.add.text(width - 24, 54, 'Time 0:00', {
      fontSize: '18px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#89a7bf'
    });
    this.timeText.setOrigin(1, 0);

    this.phaseText = this.add.text(width / 2, 24, 'PULSE 0%', {
      fontSize: '18px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#6bffef'
    });
    this.phaseText.setOrigin(0.5, 0);

    this.hintText = this.add.text(width / 2, height - 34, 'Switch rings with W/S. Spend full pulse with SPACE.', {
      fontSize: '16px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#6f83a0'
    });
    this.hintText.setOrigin(0.5, 1);
    this.tweens.add({
      targets: this.hintText,
      alpha: 0.18,
      delay: 2600,
      duration: 2000
    });

    this.bannerText = this.add.text(width / 2, 96, '', {
      fontSize: '30px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#6bffef'
    });
    this.bannerText.setOrigin(0.5);
    this.bannerText.setAlpha(0);

    this.muteButton = this.add.text(width - 24, 86, this.audioManager?.getMuteLabel() || '[ SOUND ON ]', {
      fontSize: '14px',
      fontFamily: '"Trebuchet MS", sans-serif',
      color: '#93a8c2'
    });
    this.muteButton.setOrigin(1, 0);
    this.muteButton.setInteractive({ useHandCursor: true });
    this.muteButton.on('pointerdown', () => {
      this.audioManager?.unlock();
      this.audioManager?.toggleMuted();
      this.muteButton.setText(this.audioManager?.getMuteLabel() || '[ SOUND ON ]');
    });
  }

  bindControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      pulse: Phaser.Input.Keyboard.KeyCodes.SHIFT
    });

    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    if (!this.isTouchDevice) {
      this.input.on('pointerdown', (pointer) => {
        if (this.gameOver) return;
        if (pointer.y < 120 && pointer.x > this.scale.width - 220) return;

        this.audioManager?.unlock();
        const dx = pointer.x - this.center.x;
        const dy = pointer.y - this.center.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        this.setDirection(dx < 0 ? -1 : 1);

        if (distance < this.rings[1] - 16) {
          this.shiftRing(-1);
        } else if (distance > this.rings[1] + 16) {
          this.shiftRing(1);
        }
      });
    }
  }

  createTouchControls(width, height) {
    if (!this.isTouchDevice) return;

    this.touchButtons = {};
    this.touchButtons.left = this.createTouchButton(92, height - 88, 44, 'L', () => {
      this.audioManager?.unlock();
      this.setDirection(-1);
    });

    this.touchButtons.right = this.createTouchButton(194, height - 88, 44, 'R', () => {
      this.audioManager?.unlock();
      this.setDirection(1);
    });

    this.touchButtons.inward = this.createTouchButton(width - 188, height - 118, 38, 'IN', () => {
      this.audioManager?.unlock();
      this.shiftRing(-1);
    });

    this.touchButtons.outward = this.createTouchButton(width - 98, height - 118, 38, 'OUT', () => {
      this.audioManager?.unlock();
      this.shiftRing(1);
    });

    this.touchButtons.pulse = this.createTouchButton(width - 144, height - 52, 52, 'PULSE', () => {
      this.audioManager?.unlock();
      this.castPulse();
    });

    this.hintText.setText('Tap L/R to spin, IN/OUT to switch rings, and PULSE when charged.');
  }

  createTouchButton(x, y, radius, label, onDown) {
    const shape = this.add.circle(x, y, radius, 0x102133, 0.42);
    shape.setStrokeStyle(3, 0x6bffef, 0.4);
    shape.setDepth(10);
    shape.setScrollFactor(0);
    shape.setInteractive();

    const text = this.add.text(x, y, label, {
      fontSize: label.length > 2 ? '15px' : '20px',
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color: '#d7fbff'
    });
    text.setOrigin(0.5);
    text.setDepth(11);
    text.setScrollFactor(0);

    shape.on('pointerdown', () => {
      onDown();
      this.refreshTouchControls();
    });

    return { shape, text };
  }

  angleDistance(a, b) {
    return Math.abs(Phaser.Math.Angle.Wrap(a - b));
  }

  setDirection(direction) {
    if (this.player.direction !== direction) {
      this.audioManager?.playUiTap();
    }

    this.player.direction = direction;
  }

  showBanner(text, color) {
    this.bannerText.setText(text);
    this.bannerText.setColor(color);
    this.bannerText.setAlpha(1);
    this.bannerText.y = 96;

    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({
      targets: this.bannerText,
      y: 72,
      alpha: 0,
      duration: 1400,
      ease: 'Cubic.easeOut'
    });
  }

  showFloatText(text, x, y, color = '#ffffff', fontSize = '20px') {
    const popup = this.add.text(x, y, text, {
      fontSize,
      fontFamily: '"Arial Black", "Trebuchet MS", sans-serif',
      color
    });
    popup.setOrigin(0.5);

    this.tweens.add({
      targets: popup,
      y: y - 32,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy()
    });
  }

  refreshTouchControls() {
    if (!this.touchButtons) return;

    const applyState = (button, active, readyTint = 0x6bffef) => {
      button.shape.setFillStyle(active ? readyTint : 0x102133, active ? 0.72 : 0.42);
      button.shape.setStrokeStyle(3, active ? readyTint : 0x6bffef, active ? 0.9 : 0.4);
    };

    applyState(this.touchButtons.left, this.player.direction < 0);
    applyState(this.touchButtons.right, this.player.direction > 0);
    applyState(this.touchButtons.inward, false);
    applyState(this.touchButtons.outward, false);
    applyState(this.touchButtons.pulse, this.phase >= 100, this.phase >= 100 ? 0xfff17d : 0x6bffef);
  }

  refreshUi() {
    const multiplier = this.getMultiplier();
    const elapsedMs = this.time.now - this.startedAt;
    const elapsedSeconds = Math.floor(elapsedMs / 1000);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    const stageProgress = this.collectedTotal - (this.stage - 1) * 10;

    this.scoreText.setText(`Score ${this.score}`);
    this.stageText.setText(`Stage ${this.stage}  •  ${stageProgress}/10`);
    this.comboText.setText(`Combo x${multiplier}  (${this.combo})`);
    this.livesText.setText(`Lives ${this.lives}`);
    this.timeText.setText(`Time ${minutes}:${seconds.toString().padStart(2, '0')}`);
    this.phaseText.setText(this.phase >= 100 ? 'PULSE READY' : `PULSE ${Math.floor(this.phase)}%`);
    this.phaseText.setColor(this.phase >= 100 ? '#fff4a8' : '#6bffef');
    this.refreshTouchControls();
  }

  getMultiplier() {
    return Math.min(1 + Math.floor(this.combo / 5), 8);
  }

  shiftRing(delta) {
    if (this.gameOver) return;
    if (this.time.now - this.lastRingShiftAt < 140) return;

    const nextRing = Phaser.Math.Clamp(this.player.ringIndex + delta, 0, this.rings.length - 1);
    if (nextRing === this.player.ringIndex) return;

    this.lastRingShiftAt = this.time.now;
    this.player.ringIndex = nextRing;
    this.player.targetRadius = this.rings[nextRing];
    this.audioManager?.playShift();

    const marker = this.add.image(this.center.x, this.center.y, 'pulse');
    marker.setScale(this.rings[nextRing] / 102);
    marker.setAlpha(0.25);
    marker.setTint(0x6bffef);
    this.tweens.add({
      targets: marker,
      alpha: 0,
      scale: marker.scale + 0.08,
      duration: 300,
      onComplete: () => marker.destroy()
    });
  }

  spawnShard() {
    const rare = Phaser.Math.Between(1, 9) === 1;
    let angle = 0;
    let ringIndex = 0;
    let safe = false;

    for (let attempt = 0; attempt < 16; attempt++) {
      angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      ringIndex = Phaser.Math.Between(0, this.rings.length - 1);

      if (this.angleDistance(angle, this.player.angle) < 0.38 && ringIndex === this.player.ringIndex) {
        continue;
      }

      safe = this.shards.every((shard) => {
        return shard.ringIndex !== ringIndex || this.angleDistance(shard.angle, angle) > 0.32;
      });

      if (safe) break;
    }

    const sprite = this.add.image(0, 0, rare ? 'rareShard' : 'shard');
    sprite.setScale(rare ? 0.82 : 0.7);
    sprite.setBlendMode(Phaser.BlendModes.ADD);
    this.shards.push({
      sprite,
      ringIndex,
      angle,
      rare,
      pulse: Phaser.Math.FloatBetween(0, Math.PI * 2)
    });
  }

  spawnOrbiter() {
    const speed = Phaser.Math.FloatBetween(0.72, 1.2) + this.stage * 0.045;
    const ringIndex = Phaser.Math.Between(0, this.rings.length - 1);
    const sprite = this.add.image(0, 0, 'orbiter');
    sprite.setScale(0.78);
    sprite.setBlendMode(Phaser.BlendModes.ADD);

    this.orbiters.push({
      sprite,
      ringIndex,
      angle: Phaser.Math.FloatBetween(-Math.PI, Math.PI),
      speed,
      direction: Phaser.Math.Between(0, 1) === 0 ? -1 : 1
    });
  }

  spawnSpike() {
    const angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
    const warning = this.add.graphics();
    warning.lineStyle(4, 0xffa36f, 0.7);
    warning.strokeLineShape(new Phaser.Geom.Line(
      this.center.x + Math.cos(angle) * (this.rings[0] - 20),
      this.center.y + Math.sin(angle) * (this.rings[0] - 20),
      this.center.x + Math.cos(angle) * (this.rings[this.rings.length - 1] + 38),
      this.center.y + Math.sin(angle) * (this.rings[this.rings.length - 1] + 38)
    ));
    warning.setAlpha(0);
    warning.setDepth(2);
    warning.setBlendMode(Phaser.BlendModes.ADD);
    this.audioManager?.playAlert();

    this.tweens.add({
      targets: warning,
      alpha: 1,
      duration: 120,
      yoyo: true,
      repeat: 2,
      onComplete: () => warning.destroy()
    });

    this.time.delayedCall(320, () => {
      if (this.gameOver) return;

      const sprite = this.add.image(0, 0, 'spike');
      sprite.setScale(0.8);
      sprite.setBlendMode(Phaser.BlendModes.ADD);

      this.spikes.push({
        sprite,
        angle,
        radius: this.rings[this.rings.length - 1] + 80,
        speed: 135 + this.stage * 11
      });
    });
  }

  emitBurst(x, y, tint, count = 8) {
    for (let i = 0; i < count; i++) {
      const particle = this.add.image(x, y, 'trail');
      particle.setScale(Phaser.Math.FloatBetween(0.3, 0.8));
      particle.setTint(tint);
      particle.setBlendMode(Phaser.BlendModes.ADD);

      const angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      const distance = Phaser.Math.FloatBetween(20, 70);
      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.05,
        duration: Phaser.Math.Between(280, 520),
        ease: 'Cubic.easeOut',
        onComplete: () => particle.destroy()
      });
    }
  }

  updatePlayerPosition() {
    this.player.sprite.x = this.center.x + Math.cos(this.player.angle) * this.player.currentRadius;
    this.player.sprite.y = this.center.y + Math.sin(this.player.angle) * this.player.currentRadius;
    this.player.sprite.rotation = this.player.angle + (this.player.direction > 0 ? Math.PI / 2 : -Math.PI / 2);
  }

  collectShard(index) {
    const shard = this.shards[index];
    if (!shard) return;

    const wasPulseReady = this.phase >= 100;
    const scoreGain = (shard.rare ? 250 : 100) * this.getMultiplier() + this.stage * 15;
    this.score += scoreGain;
    this.combo += 1;
    this.longestCombo = Math.max(this.longestCombo, this.combo);
    this.collectedTotal += 1;
    this.phase = Math.min(100, this.phase + (shard.rare ? 32 : 18));
    this.comboExpiresAt = this.time.now + Math.max(900, this.comboWindowMs - this.stage * 22);
    this.audioManager?.playCollect(shard.rare);
    this.showFloatText(`+${scoreGain}`, shard.sprite.x, shard.sprite.y - 12, shard.rare ? '#ff9ecf' : '#fff4a8', shard.rare ? '22px' : '18px');

    this.emitBurst(shard.sprite.x, shard.sprite.y, shard.rare ? 0xff75b8 : 0xfff17d, shard.rare ? 16 : 10);
    shard.sprite.destroy();
    this.shards.splice(index, 1);

    this.tweens.add({
      targets: this.core,
      scale: 0.95,
      duration: 120,
      yoyo: true
    });

    if (this.collectedTotal >= this.stage * 10) {
      this.stage += 1;
      this.phase = Math.min(100, this.phase + 20);
      this.showBanner(`STAGE ${this.stage}`, '#fff4a8');
      this.emitBurst(this.center.x, this.center.y, 0x6bffef, 20);
      this.audioManager?.playStageUp();
      this.cameras.main.flash(180, 107, 255, 239, false);

      if (this.stage % 2 === 0) {
        this.spawnOrbiter();
      }
    }

    if (!wasPulseReady && this.phase >= 100) {
      this.showBanner('PULSE READY', '#91fff1');
      this.audioManager?.playAlert();
    }

    this.refreshUi();
  }

  takeHit(sourceX, sourceY) {
    if (this.time.now < this.invulnerableUntil || this.gameOver) return;

    this.lives -= 1;
    this.combo = 0;
    this.comboExpiresAt = 0;
    this.phase = Math.max(0, this.phase - 22);
    this.invulnerableUntil = this.time.now + 1500;
    this.player.sprite.setTint(0xff8ca4);
    this.cameras.main.shake(180, 0.006);
    this.emitBurst(sourceX, sourceY, 0xff5b82, 18);
    this.audioManager?.playHit();
    this.showFloatText('-1 LIFE', sourceX, sourceY - 18, '#ff9bad', '18px');

    this.time.delayedCall(1500, () => {
      if (!this.player?.sprite.active) return;
      this.player.sprite.clearTint();
    });

    this.refreshUi();

    if (this.lives <= 0) {
      this.endRun();
    }
  }

  castPulse() {
    if (this.gameOver) return;
    if (this.phase < 100) {
      if (this.time.now - this.lastObjectivePromptAt > 700) {
        this.lastObjectivePromptAt = this.time.now;
        this.showFloatText('PULSE NOT READY', this.player.sprite.x, this.player.sprite.y - 44, '#7bc8df', '16px');
      }
      return;
    }

    this.phase = 0;
    let cleared = 0;
    const pulseRange = 168;
    this.audioManager?.playPulse();

    const destroyHazard = (sprite) => {
      cleared += 1;
      this.emitBurst(sprite.x, sprite.y, 0x91fff1, 10);
      sprite.destroy();
    };

    this.orbiters = this.orbiters.filter((orbiter) => {
      const distance = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        orbiter.sprite.x,
        orbiter.sprite.y
      );

      if (distance <= pulseRange) {
        destroyHazard(orbiter.sprite);
        return false;
      }

      return true;
    });

    this.spikes = this.spikes.filter((spike) => {
      const distance = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        spike.sprite.x,
        spike.sprite.y
      );

      if (distance <= pulseRange) {
        destroyHazard(spike.sprite);
        return false;
      }

      return true;
    });

    const wave = this.add.image(this.player.sprite.x, this.player.sprite.y, 'pulse');
    wave.setScale(0.12);
    wave.setAlpha(0.88);
    wave.setTint(0x91fff1);
    wave.setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: wave,
      scale: 1.08,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => wave.destroy()
    });

    if (cleared > 0) {
      this.score += cleared * 90;
      this.showBanner(`PULSE +${cleared}`, '#91fff1');
      this.showFloatText(`+${cleared * 90}`, this.player.sprite.x, this.player.sprite.y - 58, '#91fff1', '18px');
    } else {
      this.showBanner('PULSE FIRED', '#91fff1');
    }

    this.refreshUi();
  }

  endRun() {
    if (this.gameOver) return;

    this.gameOver = true;
    this.player.sprite.setVisible(false);
    const runTime = this.time.now - this.startedAt;
    this.audioManager?.playGameOver();

    const finalScore = this.score;
    const bestScore = parseInt(localStorage.getItem('neonOrbitBestScore') || '0', 10) || 0;
    const bestStage = parseInt(localStorage.getItem('neonOrbitBestStage') || '1', 10) || 1;
    const isNewBest = finalScore > bestScore;

    if (isNewBest) {
      localStorage.setItem('neonOrbitBestScore', String(finalScore));
    }

    if (this.stage > bestStage) {
      localStorage.setItem('neonOrbitBestStage', String(this.stage));
    }

    this.cameras.main.flash(500, 255, 90, 130);
    this.emitBurst(this.center.x, this.center.y, 0xff6b9b, 28);

    this.time.delayedCall(1100, () => {
      this.scene.start('GameOverScene', {
        score: finalScore,
        stage: this.stage,
        time: runTime,
        longestCombo: this.longestCombo,
        isNewBest
      });
    });
  }

  updateBackdrop(time, delta) {
    this.backdrop.clear();

    for (const star of this.stars) {
      star.y += (star.speed * delta) / 1000;
      if (star.y > this.scale.height + 4) {
        star.y = -4;
        star.x = Phaser.Math.Between(0, this.scale.width);
      }
    }

    const glow = 0.18 + 0.05 * Math.sin(time / 260);
    for (let i = 0; i < this.rings.length; i++) {
      const active = i === this.player.ringIndex;
      this.backdrop.lineStyle(active ? 5 : 3, active ? 0x6bffef : 0x22425f, active ? 0.82 : 0.35 + glow);
      this.backdrop.strokeCircle(this.center.x, this.center.y, this.rings[i]);
    }

    this.backdrop.lineStyle(1, 0x6bffef, 0.18);
    this.backdrop.strokeLineShape(new Phaser.Geom.Line(
      this.center.x,
      this.center.y,
      this.player.sprite.x,
      this.player.sprite.y
    ));

    this.phaseBar.clear();
    const comboFill = this.combo > 0
      ? Phaser.Math.Clamp((this.comboExpiresAt - time) / Math.max(900, this.comboWindowMs - this.stage * 22), 0, 1)
      : 0;
    const stageProgress = Phaser.Math.Clamp((this.collectedTotal - (this.stage - 1) * 10) / 10, 0, 1);

    this.phaseBar.fillStyle(0x081521, 0.85);
    this.phaseBar.fillRoundedRect(this.scale.width / 2 - 140, 52, 280, 14, 7);
    this.phaseBar.fillStyle(this.phase >= 100 ? 0xfff17d : 0x6bffef, 1);
    this.phaseBar.fillRoundedRect(this.scale.width / 2 - 138, 54, 276 * (this.phase / 100), 10, 6);

    this.phaseBar.fillStyle(0x081521, 0.75);
    this.phaseBar.fillRoundedRect(24, 118, 220, 10, 5);
    this.phaseBar.fillStyle(0xffa8cb, 0.95);
    this.phaseBar.fillRoundedRect(26, 120, 216 * comboFill, 6, 4);

    this.phaseBar.fillStyle(0x081521, 0.75);
    this.phaseBar.fillRoundedRect(this.scale.width - 244, 108, 220, 10, 5);
    this.phaseBar.fillStyle(0xfff17d, 0.95);
    this.phaseBar.fillRoundedRect(this.scale.width - 242, 110, 216 * stageProgress, 6, 4);
  }

  update(time, delta) {
    this.updateBackdrop(time, delta);

    if (this.gameOver) {
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.left) || Phaser.Input.Keyboard.JustDown(this.keys.left)) {
      this.setDirection(-1);
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.right) || Phaser.Input.Keyboard.JustDown(this.keys.right)) {
      this.setDirection(1);
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.keys.up)) {
      this.shiftRing(-1);
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.keys.down)) {
      this.shiftRing(1);
    }

    if (
      Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.pulse)
    ) {
      this.castPulse();
    }

    if (this.combo > 0 && time > this.comboExpiresAt) {
      this.combo = 0;
      this.refreshUi();
    }

    if (time >= this.nextOrbiterSpawnAt) {
      this.spawnOrbiter();
      this.nextOrbiterSpawnAt = time + Math.max(950, 2400 - this.stage * 110);
    }

    if (time >= this.nextSpikeSpawnAt) {
      this.spawnSpike();
      this.nextSpikeSpawnAt = time + Math.max(700, 1700 - this.stage * 80);
    }

    while (this.shards.length < Math.min(6, 3 + Math.floor(this.stage / 2))) {
      this.spawnShard();
    }

    const dt = Math.min(delta, 50) / 1000;
    this.player.currentRadius = Phaser.Math.Linear(
      this.player.currentRadius,
      this.player.targetRadius,
      Math.min(1, dt * 10)
    );

    const angularSpeed = this.player.baseSpeed + Math.min(this.stage, 18) * 0.05 + Math.min(this.combo, 30) * 0.018;
    this.player.angle += this.player.direction * angularSpeed * dt;
    this.updatePlayerPosition();

    if (time >= this.nextTrailAt) {
      this.nextTrailAt = time + 38;
      const trail = this.add.image(this.player.sprite.x, this.player.sprite.y, 'trail');
      trail.setScale(0.55);
      trail.setTint(this.time.now < this.invulnerableUntil ? 0xff8ca4 : 0x6bffef);
      trail.setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: trail,
        alpha: 0,
        scale: 0.1,
        duration: 240,
        onComplete: () => trail.destroy()
      });
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const shard = this.shards[i];
      shard.pulse += dt * 4;
      shard.sprite.x = this.center.x + Math.cos(shard.angle) * this.rings[shard.ringIndex];
      shard.sprite.y = this.center.y + Math.sin(shard.angle) * this.rings[shard.ringIndex];
      shard.sprite.scale = (shard.rare ? 0.82 : 0.7) + Math.sin(shard.pulse) * 0.06;
      shard.sprite.angle += (shard.rare ? 120 : 90) * dt;

      if (
        this.angleDistance(this.player.angle, shard.angle) < 0.12 &&
        Math.abs(this.player.currentRadius - this.rings[shard.ringIndex]) < 26
      ) {
        this.collectShard(i);
      }
    }

    for (let i = this.orbiters.length - 1; i >= 0; i--) {
      const orbiter = this.orbiters[i];
      orbiter.angle += orbiter.direction * orbiter.speed * dt;
      orbiter.sprite.x = this.center.x + Math.cos(orbiter.angle) * this.rings[orbiter.ringIndex];
      orbiter.sprite.y = this.center.y + Math.sin(orbiter.angle) * this.rings[orbiter.ringIndex];
      orbiter.sprite.rotation += 1.5 * dt;

      if (
        this.time.now >= this.invulnerableUntil &&
        this.angleDistance(this.player.angle, orbiter.angle) < 0.12 &&
        Math.abs(this.player.currentRadius - this.rings[orbiter.ringIndex]) < 28
      ) {
        this.takeHit(orbiter.sprite.x, orbiter.sprite.y);
      }
    }

    for (let i = this.spikes.length - 1; i >= 0; i--) {
      const spike = this.spikes[i];
      spike.radius -= spike.speed * dt;
      spike.sprite.x = this.center.x + Math.cos(spike.angle) * spike.radius;
      spike.sprite.y = this.center.y + Math.sin(spike.angle) * spike.radius;
      spike.sprite.rotation = spike.angle + Math.PI / 2;

      if (spike.radius < this.rings[0] - 40) {
        spike.sprite.destroy();
        this.spikes.splice(i, 1);
        continue;
      }

      if (
        this.time.now >= this.invulnerableUntil &&
        this.angleDistance(this.player.angle, spike.angle) < 0.1 &&
        Math.abs(this.player.currentRadius - spike.radius) < 24
      ) {
        this.takeHit(spike.sprite.x, spike.sprite.y);
      }
    }

    if (this.time.now < this.invulnerableUntil) {
      this.player.sprite.setAlpha(0.35 + 0.35 * Math.sin(time / 65));
    } else {
      this.player.sprite.setAlpha(1);
    }

    this.core.setScale(0.84 + 0.03 * Math.sin(time / 260) + this.stage * 0.0025);
    this.refreshUi();
  }
}
