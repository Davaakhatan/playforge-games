import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init(data) {
    this.score = data?.score || 0;
    this.partsCollected = 0;
    this.totalParts = 0;
    this.lives = data?.lives || 3;
    this.startTime = 0;
    this.elapsedBeforeLevel = data?.elapsedBeforeLevel || 0;
    this.gameOver = false;
    this.levelComplete = false;
    this.currentLevel = data?.level || 1;
    this.levelCount = 11;

    // Shield and timed speed can persist across levels
    this.speedBoostExpiresAt = data?.speedBoostExpiresAt || 0;
    this.hasSpeedBoost = Boolean(data?.hasSpeedBoost) && this.speedBoostExpiresAt > Date.now();
    this.hasShield = data?.hasShield || false;
    this.extraJumps = 0;
    this.bossCharge = 0;
    this.activeBossCore = null;
    this.bossCoreSpawnTimer = null;

    // Touch control states
    this.touchMoving = false;
    this.touchJumpPressed = false;
    this.touchAttackPressed = false;
    this.joystickVector = { x: 0 };
  }

  // Safe sound play helper (audio files may not exist)
  playSound(key, config = {}) {
    try {
      if (this.sound.get(key) || this.cache.audio.exists(key)) {
        this.sound.play(key, config);
      }
    } catch (e) {
      // Audio not available, ignore
    }
  }

  getLevelElapsedTime() {
    return Date.now() - this.startTime;
  }

  getTotalElapsedTime() {
    return this.elapsedBeforeLevel + this.getLevelElapsedTime();
  }

  syncSpeedBoostTimer() {
    if (this.speedBoostTimer) {
      this.speedBoostTimer.destroy();
      this.speedBoostTimer = null;
    }

    if (!this.hasSpeedBoost) return;

    const remainingMs = this.speedBoostExpiresAt - Date.now();
    if (remainingMs <= 0) {
      this.expireSpeedBoost();
      return;
    }

    this.speedBoostTimer = this.time.delayedCall(remainingMs, () => {
      this.expireSpeedBoost();
    });
  }

  expireSpeedBoost() {
    this.hasSpeedBoost = false;
    this.speedBoostExpiresAt = 0;
    this.speedBoostTimer = null;
    this.updatePowerupIndicators();
  }

  queueBossCoreSpawn(delay = 1200) {
    if (this.bossCoreSpawnTimer) {
      this.bossCoreSpawnTimer.destroy();
      this.bossCoreSpawnTimer = null;
    }

    if (!this.boss || !this.boss.active || this.gameOver || this.levelComplete) return;

    this.bossCoreSpawnTimer = this.time.delayedCall(delay, () => {
      this.bossCoreSpawnTimer = null;
      this.spawnBossCore();
    });
  }

  spawnBossCore(x, y, dropped = false) {
    if (!this.boss || !this.boss.active || this.gameOver || this.levelComplete) return;
    if (this.bossCharge > 0) return;
    if (this.activeBossCore && this.activeBossCore.active) return;

    const spawnX = x ?? Phaser.Math.Clamp(this.boss.x + Phaser.Math.Between(-120, 120), 100, this.cameras.main.width - 100);
    const spawnY = y ?? Phaser.Math.Clamp(this.boss.y - 80, 100, this.cameras.main.height - 180);
    const core = this.createPowerup(spawnX, spawnY, 'core');
    core.setScale(0.75);
    core.setData('dropped', dropped);
    this.activeBossCore = core;

    this.showObjectivePrompt(dropped ? 'CORE DROPPED! GRAB IT!' : 'COLLECT THE PLASMA CORE!', '#ff88ff');
  }

  dropBossCharge() {
    if (this.bossCharge <= 0 || !this.player || !this.player.active) return;

    this.bossCharge = 0;
    this.updatePowerupIndicators();
    this.spawnBossCore(this.player.x, Math.max(120, this.player.y - 40), true);
  }

  fireBossCharge() {
    if (this.bossCharge <= 0 || !this.boss || !this.boss.active) return;

    this.bossCharge = 0;
    this.updatePowerupIndicators();

    const shotOffset = this.player.flipX ? -24 : 24;
    const shot = this.playerProjectiles.create(this.player.x + shotOffset, this.player.y - 10, 'effect15');
    shot.setScale(0.45);
    shot.setTint(0xff88ff);
    shot.body.setAllowGravity(false);
    shot.setData('speed', 520);
    shot.setData('expiresAt', this.time.now + 3000);

    this.playSound('collect', { volume: 0.4 });
    this.showPowerupText('PLASMA SHOT!', '#ff88ff');
  }

  resolveBossProjectileHit(projectile) {
    if (projectile?.active) {
      projectile.destroy();
    }

    if (!this.boss || !this.boss.active) return;

    this.damageBoss();

    if (this.boss && this.boss.active) {
      this.boss.setTint(0xffffff);
      this.time.delayedCall(120, () => {
        if (this.boss && this.boss.active) {
          this.boss.setTint(0xff00ff);
        }
      });
      this.showPowerupText('DIRECT HIT!', '#ff88ff');
      this.queueBossCoreSpawn(1400);
    }
  }

  updateBossProjectiles() {
    if (!this.playerProjectiles) return;

    this.playerProjectiles.children.iterate((projectile) => {
      if (!projectile || !projectile.active) return;

      if (!this.boss || !this.boss.active) {
        projectile.destroy();
        return;
      }

      if (this.time.now >= (projectile.getData('expiresAt') || 0)) {
        projectile.destroy();
        this.queueBossCoreSpawn(900);
        return;
      }

      const dx = this.boss.x - projectile.x;
      const dy = this.boss.y - projectile.y;
      const distance = Math.hypot(dx, dy);

      if (distance <= 34) {
        this.resolveBossProjectileHit(projectile);
        return;
      }

      const speed = projectile.getData('speed') || 520;
      projectile.setVelocity((dx / distance) * speed, (dy / distance) * speed);
      projectile.setAngle(Phaser.Math.RadToDeg(Math.atan2(dy, dx)) + 90);
    });
  }

  resetJumpBoost() {
    if (!this.extraJumps) return;
    this.extraJumps = 0;
    this.updatePowerupIndicators();
  }

  breakShield(message = 'Shield Broken!') {
    this.hasShield = false;
    this.player.clearTint();
    this.dropBossCharge();
    this.resetJumpBoost();
    this.updatePowerupIndicators();
    this.player.setData('invincible', true);
    this.player.setAlpha(0.5);
    this.showPowerupText(message, '#ff6666');
    this.cameras.main.shake(100, 0.005);

    this.time.delayedCall(1000, () => {
      if (!this.player || !this.player.active) return;
      this.player.setData('invincible', false);
      this.player.setAlpha(1);
    });
  }

  damageBoss(amount = 1) {
    if (!this.boss || !this.boss.active) return;

    const currentHealth = this.boss.getData('health') || this.bossMaxHealth;
    const nextHealth = currentHealth - amount;

    if (nextHealth <= 0) {
      this.defeatBoss();
      return;
    }

    this.boss.setData('health', nextHealth);
    if (this.bossHealthBar) {
      this.bossHealthBar.width = 96 * (nextHealth / this.bossMaxHealth);
    }
  }

  freezeGameplay() {
    if (this.bossShootTimer) {
      this.bossShootTimer.paused = true;
    }

    if (this.player?.body) {
      this.player.setVelocity(0, 0);
      this.player.body.enable = false;
    }

    if (!this.physics.world.isPaused) {
      this.physics.world.pause();
    }
  }

  showObjectivePrompt(text, color = '#ff6666') {
    const now = this.time.now;
    if (this.lastObjectivePromptAt && now - this.lastObjectivePromptAt < 1000) {
      return;
    }

    this.lastObjectivePromptAt = now;
    this.showPowerupText(text, color);
  }

  create() {
    const { width, height } = this.cameras.main;

    this.startTime = Date.now();

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0a1a);

    // Stars background
    this.createStarfield(width, height);

    // Create level
    this.createLevel(width, height);

    // Create player
    this.createPlayer(width, height);

    // Create UI
    this.createUI(width);

    // Re-apply temporary power-up timers that survive level transitions
    this.syncSpeedBoostTimer();

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    this.attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Touch controls for mobile
    this.createTouchControls(width, height);

    // ESC to pause
    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    // Collisions
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.overlap(this.player, this.collectibles, this.collectPart, null, this);
    this.physics.add.overlap(this.player, this.hazards, this.hitHazard, null, this);
    this.physics.add.overlap(this.player, this.exitPortal, this.reachExit, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);
  }

  createStarfield(width, height) {
    this.stars = this.add.group();
    for (let i = 0; i < 50; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(Phaser.Math.FloatBetween(0.2, 0.6));
      star.setScale(Phaser.Math.FloatBetween(0.2, 0.5));
      star.setDepth(-10);
      this.stars.add(star);
    }
  }

  createLevel(width, height) {
    this.platforms = this.physics.add.staticGroup();
    this.collectibles = this.physics.add.group();
    this.hazards = this.physics.add.group();
    this.powerups = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.playerProjectiles = this.physics.add.group();

    // Ground platform
    this.createPlatform(width / 2, height - 30, 'station1', 3, 0.8);

    // Get level-specific layout
    const levelData = this.getLevelData(this.currentLevel, width, height);

    levelData.platforms.forEach(p => {
      this.createPlatform(p.x, p.y, p.type, 1, p.scale);
    });

    // Collectible parts
    levelData.parts.forEach((loc, i) => {
      const partNum = (i % 10) + 1;
      const part = this.collectibles.create(loc.x, loc.y, `part${partNum}`);
      part.setScale(0.6);
      part.setTint(0x00ffff);
      part.body.setAllowGravity(false);

      this.tweens.add({
        targets: part,
        y: loc.y - 10,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      this.tweens.add({
        targets: part,
        angle: 360,
        duration: 3000,
        repeat: -1
      });
    });

    this.totalParts = levelData.parts.length;

    // Hazards (meteors)
    levelData.hazards.forEach((loc, i) => {
      const meteor = this.hazards.create(loc.x, loc.y, `meteor${(i % 4) + 1}`);
      meteor.setScale(0.4);
      meteor.body.setAllowGravity(false);
      meteor.setVelocityX(loc.vx);
      meteor.setBounce(1);
      meteor.setCollideWorldBounds(true);

      this.tweens.add({
        targets: meteor,
        angle: 360,
        duration: 2000 + i * 500,
        repeat: -1
      });
    });

    // Power-ups
    if (levelData.powerups) {
      levelData.powerups.forEach(pu => {
        this.createPowerup(pu.x, pu.y, pu.type);
      });
    }

    // Enemies
    if (levelData.enemies) {
      levelData.enemies.forEach(e => {
        this.createEnemy(e.x, e.y, e.type, e.patrol);
      });
    }

    if (levelData.boss) {
      this.createBoss(levelData.boss.x, levelData.boss.y);
    }

    // Exit portal
    const exitPos = levelData.exit || { x: 1150, y: 100 };
    this.exitPortal = this.physics.add.staticImage(exitPos.x, exitPos.y, 'effect15');
    this.exitPortal.setDisplaySize(68,76).refreshBody();
    this.exitPortal.setTint(0x00ff00);
    this.exitPortal.setAlpha(0.3);

    this.tweens.add({
      targets: this.exitPortal,
      scale: 1.4,
      duration: 800,
      yoyo: true,
      repeat: -1
    });

    // Platform to reach exit
    this.createPlatform(exitPos.x, exitPos.y + 60, 'station13', 1, 0.5);
  }

  getLevelData(level, width, height) {
    const levels = {
      1: {
        platforms: [
          { x: 200, y: height - 150, type: 'station2', scale: 0.6 },
          { x: 500, y: height - 250, type: 'station3', scale: 0.6 },
          { x: 800, y: height - 180, type: 'station4', scale: 0.6 },
          { x: 1100, y: height - 300, type: 'station5', scale: 0.6 },
          { x: 300, y: height - 400, type: 'station6', scale: 0.6 },
          { x: 640, y: height - 450, type: 'station7', scale: 0.7 },
          { x: 950, y: height - 400, type: 'station8', scale: 0.6 },
          { x: 150, y: height - 550, type: 'station9', scale: 0.5 },
          { x: 450, y: height - 580, type: 'station10', scale: 0.5 },
          { x: 750, y: height - 560, type: 'station11', scale: 0.5 },
          { x: 1050, y: height - 520, type: 'station12', scale: 0.5 },
        ],
        parts: [
          { x: 200, y: height - 200 }, { x: 500, y: height - 300 },
          { x: 800, y: height - 230 }, { x: 1100, y: height - 350 },
          { x: 300, y: height - 450 }, { x: 640, y: height - 500 },
          { x: 950, y: height - 450 }, { x: 150, y: height - 600 },
        ],
        hazards: [
          { x: 350, y: height - 320, vx: 50 },
          { x: 650, y: height - 380, vx: -40 },
        ],
        powerups: [
          { x: 750, y: height - 610, type: 'speed' }
        ],
        exit: { x: 1150, y: 100 }
      },
      2: {
        platforms: [
          { x: 150, y: height - 120, type: 'station2', scale: 0.5 },
          { x: 350, y: height - 200, type: 'station3', scale: 0.5 },
          { x: 550, y: height - 280, type: 'station4', scale: 0.5 },
          { x: 750, y: height - 200, type: 'station5', scale: 0.5 },
          { x: 950, y: height - 280, type: 'station6', scale: 0.5 },
          { x: 1100, y: height - 180, type: 'station7', scale: 0.5 },
          { x: 200, y: height - 380, type: 'station8', scale: 0.5 },
          { x: 450, y: height - 450, type: 'station9', scale: 0.5 },
          { x: 700, y: height - 400, type: 'station10', scale: 0.5 },
          { x: 900, y: height - 480, type: 'station11', scale: 0.5 },
          { x: 1100, y: height - 380, type: 'station12', scale: 0.5 },
          { x: 300, y: height - 560, type: 'station13', scale: 0.5 },
          { x: 600, y: height - 580, type: 'station14', scale: 0.5 },
          { x: 850, y: height - 600, type: 'station15', scale: 0.5 },
        ],
        parts: [
          { x: 150, y: height - 170 }, { x: 550, y: height - 330 },
          { x: 950, y: height - 330 }, { x: 200, y: height - 430 },
          { x: 700, y: height - 450 }, { x: 1100, y: height - 430 },
          { x: 300, y: height - 610 }, { x: 600, y: height - 630 },
          { x: 850, y: height - 650 },
        ],
        hazards: [
          { x: 300, y: height - 300, vx: 60 },
          { x: 600, y: height - 350, vx: -70 },
          { x: 800, y: height - 500, vx: 50 },
          { x: 500, y: height - 550, vx: -60 },
        ],
        enemies: [
          { x: 450, y: height - 500, type: 'patrol', patrol: 100 },
          { x: 900, y: height - 530, type: 'patrol', patrol: 80 },
        ],
        powerups: [
          { x: 1100, y: height - 230, type: 'shield' },
          { x: 200, y: height - 430, type: 'jump' }
        ],
        exit: { x: 1100, y: 80 }
      },
      3: {
        // Level 3 - Challenging but fair (no boss)
        platforms: [
          { x: 150, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 400, y: height - 180, type: 'station3', scale: 0.5 },
          { x: 250, y: height - 280, type: 'station4', scale: 0.5 },
          { x: 500, y: height - 350, type: 'station5', scale: 0.6 },
          { x: 750, y: height - 280, type: 'station6', scale: 0.5 },
          { x: 950, y: height - 180, type: 'station7', scale: 0.5 },
          { x: 1100, y: height - 100, type: 'station8', scale: 0.5 },
          { x: 150, y: height - 420, type: 'station9', scale: 0.5 },
          { x: 350, y: height - 500, type: 'station10', scale: 0.5 },
          { x: 600, y: height - 550, type: 'station11', scale: 0.6 },
          { x: 850, y: height - 500, type: 'station12', scale: 0.5 },
          { x: 1050, y: height - 420, type: 'station13', scale: 0.5 },
        ],
        parts: [
          { x: 150, y: height - 150 }, { x: 400, y: height - 230 },
          { x: 250, y: height - 330 }, { x: 750, y: height - 330 },
          { x: 1100, y: height - 150 }, { x: 150, y: height - 470 },
          { x: 350, y: height - 550 }, { x: 850, y: height - 550 },
        ],
        hazards: [
          { x: 300, y: height - 350, vx: 45 },
          { x: 800, y: height - 350, vx: -45 },
          { x: 550, y: height - 480, vx: 40 },
        ],
        enemies: [
          { x: 500, y: height - 400, type: 'patrol', patrol: 100 },
        ],
        powerups: [
          { x: 750, y: height - 330, type: 'shield' },
          { x: 600, y: height - 600, type: 'speed' },
          { x: 1050, y: height - 470, type: 'jump' },
        ],
        exit: { x: 1150, y: 100 }
      },
      4: {
        // Level 4 - More platforms, more enemies, faster hazards
        platforms: [
          { x: 120, y: height - 120, type: 'station2', scale: 0.5 },
          { x: 320, y: height - 200, type: 'station3', scale: 0.5 },
          { x: 520, y: height - 150, type: 'station4', scale: 0.5 },
          { x: 720, y: height - 230, type: 'station5', scale: 0.5 },
          { x: 920, y: height - 150, type: 'station6', scale: 0.5 },
          { x: 1120, y: height - 200, type: 'station7', scale: 0.5 },
          { x: 200, y: height - 350, type: 'station8', scale: 0.5 },
          { x: 420, y: height - 420, type: 'station9', scale: 0.5 },
          { x: 640, y: height - 350, type: 'station10', scale: 0.6 },
          { x: 860, y: height - 420, type: 'station11', scale: 0.5 },
          { x: 1060, y: height - 350, type: 'station12', scale: 0.5 },
          { x: 300, y: height - 540, type: 'station13', scale: 0.5 },
          { x: 550, y: height - 600, type: 'station14', scale: 0.5 },
          { x: 800, y: height - 540, type: 'station15', scale: 0.5 },
          { x: 1000, y: height - 600, type: 'station2', scale: 0.5 },
        ],
        parts: [
          { x: 120, y: height - 170 }, { x: 520, y: height - 200 },
          { x: 920, y: height - 200 }, { x: 200, y: height - 400 },
          { x: 640, y: height - 400 }, { x: 1060, y: height - 400 },
          { x: 300, y: height - 590 }, { x: 550, y: height - 650 },
          { x: 800, y: height - 590 }, { x: 1000, y: height - 650 },
        ],
        hazards: [
          { x: 400, y: height - 280, vx: 60 },
          { x: 800, y: height - 280, vx: -60 },
          { x: 350, y: height - 480, vx: 55 },
          { x: 700, y: height - 480, vx: -55 },
        ],
        enemies: [
          { x: 420, y: height - 470, type: 'patrol', patrol: 100 },
          { x: 860, y: height - 470, type: 'patrol', patrol: 80 },
        ],
        powerups: [
          { x: 720, y: height - 280, type: 'shield' },
          { x: 640, y: height - 400, type: 'speed' },
          { x: 550, y: height - 650, type: 'jump' },
        ],
        exit: { x: 1150, y: 80 }
      },
      5: {
        // Level 5 - Final boss level
        platforms: [
          { x: 150, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 350, y: height - 180, type: 'station3', scale: 0.5 },
          { x: 200, y: height - 300, type: 'station4', scale: 0.5 },
          { x: 450, y: height - 380, type: 'station5', scale: 0.6 },
          { x: 700, y: height - 300, type: 'station6', scale: 0.5 },
          { x: 900, y: height - 180, type: 'station7', scale: 0.5 },
          { x: 1100, y: height - 100, type: 'station8', scale: 0.5 },
          { x: 100, y: height - 450, type: 'station9', scale: 0.5 },
          { x: 300, y: height - 530, type: 'station10', scale: 0.5 },
          { x: 550, y: height - 580, type: 'station11', scale: 0.6 },
          { x: 800, y: height - 530, type: 'station12', scale: 0.5 },
          { x: 1050, y: height - 450, type: 'station13', scale: 0.5 },
          { x: 600, y: height - 150, type: 'station14', scale: 0.9 }, // Boss arena
        ],
        parts: [
          { x: 150, y: height - 150 }, { x: 350, y: height - 230 },
          { x: 200, y: height - 350 }, { x: 700, y: height - 350 },
          { x: 1100, y: height - 150 }, { x: 100, y: height - 500 },
          { x: 300, y: height - 580 }, { x: 800, y: height - 580 },
          { x: 1050, y: height - 500 }, { x: 550, y: height - 630 },
        ],
        hazards: [
          { x: 280, y: height - 380, vx: 65 },
          { x: 750, y: height - 380, vx: -65 },
          { x: 400, y: height - 510, vx: 60 },
          { x: 700, y: height - 510, vx: -60 },
        ],
        enemies: [
          { x: 450, y: height - 430, type: 'patrol', patrol: 100 },
          { x: 100, y: height - 500, type: 'stationary' },
          { x: 1050, y: height - 500, type: 'stationary' },
        ],
        powerups: [
          { x: 700, y: height - 350, type: 'shield' },
          { x: 550, y: height - 630, type: 'shield' },
          { x: 900, y: height - 230, type: 'speed' },
          { x: 200, y: height - 350, type: 'jump' },
        ],
        boss: { x: 600, y: height - 220 },
        exit: { x: 600, y: 60 }
      },
      6: {
        // Level 6 - Vertical challenge
        platforms: [
          { x: 100, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 300, y: height - 180, type: 'station3', scale: 0.5 },
          { x: 500, y: height - 260, type: 'station4', scale: 0.5 },
          { x: 300, y: height - 340, type: 'station5', scale: 0.5 },
          { x: 500, y: height - 420, type: 'station6', scale: 0.5 },
          { x: 300, y: height - 500, type: 'station7', scale: 0.5 },
          { x: 500, y: height - 580, type: 'station8', scale: 0.5 },
          { x: 700, y: height - 150, type: 'station9', scale: 0.5 },
          { x: 900, y: height - 230, type: 'station10', scale: 0.5 },
          { x: 1100, y: height - 150, type: 'station11', scale: 0.5 },
          { x: 900, y: height - 380, type: 'station12', scale: 0.5 },
          { x: 1100, y: height - 460, type: 'station13', scale: 0.5 },
          { x: 900, y: height - 540, type: 'station14', scale: 0.5 },
        ],
        parts: [
          { x: 100, y: height - 150 }, { x: 500, y: height - 310 },
          { x: 300, y: height - 390 }, { x: 500, y: height - 470 },
          { x: 300, y: height - 550 }, { x: 500, y: height - 630 },
          { x: 700, y: height - 200 }, { x: 1100, y: height - 200 },
          { x: 900, y: height - 430 }, { x: 1100, y: height - 510 },
        ],
        hazards: [
          { x: 400, y: height - 300, vx: 50 },
          { x: 400, y: height - 460, vx: -50 },
          { x: 800, y: height - 300, vx: 55 },
          { x: 1000, y: height - 400, vx: -55 },
        ],
        enemies: [
          { x: 300, y: height - 550, type: 'patrol', patrol: 80 },
          { x: 900, y: height - 590, type: 'patrol', patrol: 100 },
        ],
        powerups: [
          { x: 300, y: height - 230, type: 'jump' },
          { x: 900, y: height - 280, type: 'shield' },
        ],
        exit: { x: 700, y: 80 }
      },
      7: {
        // Level 7 - Wide open with many enemies
        platforms: [
          { x: 150, y: height - 120, type: 'station2', scale: 0.6 },
          { x: 400, y: height - 120, type: 'station3', scale: 0.6 },
          { x: 650, y: height - 120, type: 'station4', scale: 0.6 },
          { x: 900, y: height - 120, type: 'station5', scale: 0.6 },
          { x: 1100, y: height - 120, type: 'station6', scale: 0.6 },
          { x: 200, y: height - 280, type: 'station7', scale: 0.5 },
          { x: 450, y: height - 350, type: 'station8', scale: 0.5 },
          { x: 700, y: height - 280, type: 'station9', scale: 0.5 },
          { x: 950, y: height - 350, type: 'station10', scale: 0.5 },
          { x: 300, y: height - 480, type: 'station11', scale: 0.5 },
          { x: 600, y: height - 520, type: 'station12', scale: 0.6 },
          { x: 900, y: height - 480, type: 'station13', scale: 0.5 },
          { x: 600, y: height - 650, type: 'station14', scale: 0.5 },
        ],
        parts: [
          { x: 150, y: height - 170 }, { x: 650, y: height - 170 },
          { x: 1100, y: height - 170 }, { x: 200, y: height - 330 },
          { x: 700, y: height - 330 }, { x: 300, y: height - 530 },
          { x: 600, y: height - 570 }, { x: 900, y: height - 530 },
          { x: 600, y: height - 700 },
        ],
        hazards: [
          { x: 300, y: height - 200, vx: 70 },
          { x: 800, y: height - 200, vx: -70 },
          { x: 400, y: height - 420, vx: 65 },
          { x: 750, y: height - 420, vx: -65 },
        ],
        enemies: [
          { x: 450, y: height - 400, type: 'patrol', patrol: 120 },
          { x: 950, y: height - 400, type: 'patrol', patrol: 100 },
          { x: 600, y: height - 570, type: 'stationary' },
        ],
        powerups: [
          { x: 300, y: height - 530, type: 'speed' },
          { x: 600, y: height - 700, type: 'shield' },
          { x: 900, y: height - 530, type: 'jump' },
        ],
        exit: { x: 600, y: 60 }
      },
      8: {
        // Level 8 - Tight corridors
        platforms: [
          { x: 100, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 250, y: height - 180, type: 'station3', scale: 0.4 },
          { x: 400, y: height - 100, type: 'station4', scale: 0.5 },
          { x: 550, y: height - 180, type: 'station5', scale: 0.4 },
          { x: 700, y: height - 100, type: 'station6', scale: 0.5 },
          { x: 850, y: height - 180, type: 'station7', scale: 0.4 },
          { x: 1000, y: height - 100, type: 'station8', scale: 0.5 },
          { x: 1150, y: height - 180, type: 'station9', scale: 0.4 },
          { x: 150, y: height - 320, type: 'station10', scale: 0.4 },
          { x: 350, y: height - 400, type: 'station11', scale: 0.4 },
          { x: 550, y: height - 320, type: 'station12', scale: 0.4 },
          { x: 750, y: height - 400, type: 'station13', scale: 0.4 },
          { x: 950, y: height - 320, type: 'station14', scale: 0.4 },
          { x: 1100, y: height - 400, type: 'station15', scale: 0.4 },
          { x: 300, y: height - 530, type: 'station2', scale: 0.5 },
          { x: 600, y: height - 580, type: 'station3', scale: 0.5 },
          { x: 900, y: height - 530, type: 'station4', scale: 0.5 },
        ],
        parts: [
          { x: 250, y: height - 230 }, { x: 550, y: height - 230 },
          { x: 850, y: height - 230 }, { x: 1150, y: height - 230 },
          { x: 150, y: height - 370 }, { x: 550, y: height - 370 },
          { x: 950, y: height - 370 }, { x: 300, y: height - 580 },
          { x: 600, y: height - 630 }, { x: 900, y: height - 580 },
        ],
        hazards: [
          { x: 320, y: height - 250, vx: 60 },
          { x: 620, y: height - 250, vx: -60 },
          { x: 920, y: height - 250, vx: 55 },
          { x: 450, y: height - 460, vx: 50 },
          { x: 850, y: height - 460, vx: -50 },
        ],
        enemies: [
          { x: 350, y: height - 450, type: 'patrol', patrol: 80 },
          { x: 750, y: height - 450, type: 'patrol', patrol: 80 },
        ],
        powerups: [
          { x: 350, y: height - 450, type: 'shield' },
          { x: 600, y: height - 630, type: 'speed' },
        ],
        exit: { x: 1150, y: 80 }
      },
      9: {
        // Level 9 - Pre-boss gauntlet
        platforms: [
          { x: 100, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 300, y: height - 200, type: 'station3', scale: 0.5 },
          { x: 150, y: height - 320, type: 'station4', scale: 0.5 },
          { x: 400, y: height - 400, type: 'station5', scale: 0.5 },
          { x: 200, y: height - 500, type: 'station6', scale: 0.5 },
          { x: 450, y: height - 580, type: 'station7', scale: 0.5 },
          { x: 650, y: height - 150, type: 'station8', scale: 0.5 },
          { x: 850, y: height - 250, type: 'station9', scale: 0.5 },
          { x: 1050, y: height - 150, type: 'station10', scale: 0.5 },
          { x: 900, y: height - 400, type: 'station11', scale: 0.5 },
          { x: 700, y: height - 500, type: 'station12', scale: 0.5 },
          { x: 950, y: height - 580, type: 'station13', scale: 0.5 },
          { x: 700, y: height - 680, type: 'station14', scale: 0.6 },
        ],
        parts: [
          { x: 100, y: height - 150 }, { x: 300, y: height - 250 },
          { x: 150, y: height - 370 }, { x: 400, y: height - 450 },
          { x: 200, y: height - 550 }, { x: 450, y: height - 630 },
          { x: 650, y: height - 200 }, { x: 1050, y: height - 200 },
          { x: 900, y: height - 450 }, { x: 700, y: height - 550 },
          { x: 950, y: height - 630 }, { x: 700, y: height - 730 },
        ],
        hazards: [
          { x: 250, y: height - 360, vx: 70 },
          { x: 350, y: height - 480, vx: -70 },
          { x: 750, y: height - 320, vx: 65 },
          { x: 850, y: height - 480, vx: -65 },
          { x: 600, y: height - 620, vx: 60 },
        ],
        enemies: [
          { x: 400, y: height - 450, type: 'patrol', patrol: 100 },
          { x: 900, y: height - 450, type: 'patrol', patrol: 100 },
          { x: 700, y: height - 550, type: 'stationary' },
        ],
        powerups: [
          { x: 200, y: height - 550, type: 'shield' },
          { x: 850, y: height - 300, type: 'shield' },
          { x: 700, y: height - 730, type: 'jump' },
          { x: 950, y: height - 630, type: 'speed' },
        ],
        exit: { x: 1150, y: 80 }
      },
      10: {
        // Level 10 - Command carrier boss
        platforms: [
          { x: 100, y: height - 100, type: 'station2', scale: 0.5 },
          { x: 300, y: height - 180, type: 'station3', scale: 0.5 },
          { x: 150, y: height - 300, type: 'station4', scale: 0.5 },
          { x: 400, y: height - 380, type: 'station5', scale: 0.6 },
          { x: 650, y: height - 300, type: 'station6', scale: 0.5 },
          { x: 850, y: height - 180, type: 'station7', scale: 0.5 },
          { x: 1100, y: height - 100, type: 'station8', scale: 0.5 },
          { x: 100, y: height - 450, type: 'station9', scale: 0.5 },
          { x: 300, y: height - 530, type: 'station10', scale: 0.5 },
          { x: 550, y: height - 600, type: 'station11', scale: 0.6 },
          { x: 800, y: height - 530, type: 'station12', scale: 0.5 },
          { x: 1050, y: height - 450, type: 'station13', scale: 0.5 },
          { x: 600, y: height - 150, type: 'station14', scale: 1.0 }, // Boss arena
        ],
        parts: [
          { x: 100, y: height - 150 }, { x: 300, y: height - 230 },
          { x: 150, y: height - 350 }, { x: 650, y: height - 350 },
          { x: 1100, y: height - 150 }, { x: 100, y: height - 500 },
          { x: 300, y: height - 580 }, { x: 800, y: height - 580 },
          { x: 1050, y: height - 500 }, { x: 550, y: height - 650 },
        ],
        hazards: [
          { x: 250, y: height - 380, vx: 75 },
          { x: 750, y: height - 380, vx: -75 },
          { x: 400, y: height - 510, vx: 70 },
          { x: 700, y: height - 510, vx: -70 },
        ],
        enemies: [
          { x: 400, y: height - 430, type: 'patrol', patrol: 120 },
          { x: 100, y: height - 500, type: 'stationary' },
          { x: 1050, y: height - 500, type: 'stationary' },
        ],
        powerups: [
          { x: 650, y: height - 350, type: 'shield' },
          { x: 550, y: height - 650, type: 'shield' },
          { x: 850, y: height - 230, type: 'speed' },
          { x: 150, y: height - 350, type: 'jump' },
          { x: 800, y: height - 580, type: 'shield' },
        ],
        boss: { x: 600, y: height - 220 },
        exit: { x: 600, y: 60 }
      },
      11: {
        // Level 11 - Reactor escape finale
        platforms: [
          { x: 120, y: height - 120, type: 'station2', scale: 0.5 },
          { x: 320, y: height - 210, type: 'station3', scale: 0.5 },
          { x: 540, y: height - 140, type: 'station4', scale: 0.5 },
          { x: 760, y: height - 240, type: 'station5', scale: 0.5 },
          { x: 980, y: height - 150, type: 'station6', scale: 0.5 },
          { x: 1120, y: height - 250, type: 'station7', scale: 0.5 },
          { x: 180, y: height - 360, type: 'station8', scale: 0.5 },
          { x: 420, y: height - 450, type: 'station9', scale: 0.5 },
          { x: 650, y: height - 360, type: 'station10', scale: 0.6 },
          { x: 900, y: height - 470, type: 'station11', scale: 0.5 },
          { x: 1090, y: height - 360, type: 'station12', scale: 0.5 },
          { x: 260, y: height - 590, type: 'station13', scale: 0.5 },
          { x: 560, y: height - 640, type: 'station14', scale: 0.55 },
          { x: 860, y: height - 590, type: 'station15', scale: 0.5 },
          { x: 1080, y: height - 650, type: 'station5', scale: 0.5 },
        ],
        parts: [
          { x: 120, y: height - 170 }, { x: 540, y: height - 190 },
          { x: 980, y: height - 200 }, { x: 180, y: height - 410 },
          { x: 650, y: height - 410 }, { x: 1090, y: height - 410 },
          { x: 260, y: height - 640 }, { x: 560, y: height - 690 },
          { x: 860, y: height - 640 }, { x: 1080, y: height - 700 },
          { x: 420, y: height - 500 }, { x: 900, y: height - 520 },
        ],
        hazards: [
          { x: 240, y: height - 290, vx: 75 },
          { x: 620, y: height - 290, vx: -80 },
          { x: 980, y: height - 320, vx: 75 },
          { x: 360, y: height - 520, vx: 70 },
          { x: 760, y: height - 560, vx: -70 },
          { x: 1030, y: height - 560, vx: 65 },
        ],
        enemies: [
          { x: 420, y: height - 500, type: 'patrol', patrol: 110 },
          { x: 900, y: height - 520, type: 'patrol', patrol: 120 },
          { x: 260, y: height - 640, type: 'stationary' },
          { x: 760, y: height - 290, type: 'stationary' },
        ],
        powerups: [
          { x: 320, y: height - 260, type: 'shield' },
          { x: 650, y: height - 410, type: 'speed' },
          { x: 860, y: height - 640, type: 'jump' },
          { x: 1120, y: height - 300, type: 'shield' },
        ],
        exit: { x: 1150, y: 60 }
      }
    };

    const layout=levels[level] || levels[1];
    for(const item of [...layout.parts,...layout.powerups||[]]){
      item.y=Phaser.Math.Clamp(item.y,46,height-52);
      item.x=Phaser.Math.Clamp(item.x,30,width-30);
    }
    return layout;
  }

  createPowerup(x, y, type) {
    const textures = { speed: 'effect5', shield: 'effect6', jump: 'effect7', core: 'effect15' };
    const colors = { speed: 0xffff00, shield: 0x00ffff, jump: 0x00ff00, core: 0xff88ff };

    const powerup = this.powerups.create(x, y, textures[type] || 'effect5');
    powerup.setScale(0.6);
    powerup.setTint(colors[type] || 0xffffff);
    powerup.body.setAllowGravity(false);
    powerup.setData('type', type);

    this.tweens.add({
      targets: powerup,
      y: y - 8,
      scale: 0.7,
      duration: 600,
      yoyo: true,
      repeat: -1
    });

    return powerup;
  }

  createEnemy(x, y, type, patrol) {
    const enemy = this.enemies.create(x, y, 'ship2');
    enemy.setScale(0.5);
    enemy.setTint(0xff0000);
    enemy.body.setAllowGravity(false);
    enemy.setData('type', type);

    if (type === 'patrol' && patrol) {
      this.tweens.add({
        targets: enemy,
        x: x + patrol,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Linear'
      });
    }

    // Spinning
    this.tweens.add({
      targets: enemy,
      angle: 360,
      duration: 3000,
      repeat: -1
    });
  }

  createBoss(x, y) {
    this.bossMaxHealth = 5;
    this.boss = this.enemies.create(x, y, 'ship7');
    this.boss.setScale(1.2);
    this.boss.setTint(0xff00ff);
    this.boss.body.setAllowGravity(false);
    this.boss.setData('type', 'boss');
    this.boss.setData('health', this.bossMaxHealth);

    // Boss movement pattern
    this.tweens.add({
      targets: this.boss,
      x: x + 150,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Boss health bar
    this.bossHealthBg = this.add.rectangle(x, y - 50, 100, 10, 0x333333);
    this.bossHealthBar = this.add.rectangle(x, y - 50, 96, 6, 0xff0000);

    // Boss shoots
    this.bossShootTimer = this.time.addEvent({
      delay: 2000,
      callback: this.bossShoot,
      callbackScope: this,
      loop: true
    });

    this.time.delayedCall(500, () => {
      if (this.boss && this.boss.active && !this.gameOver && !this.levelComplete) {
        this.showObjectivePrompt('COLLECT A CORE AND PRESS SPACE!', '#ff66ff');
      }
    });

    this.queueBossCoreSpawn(900);
  }

  bossShoot() {
    if (!this.boss || !this.boss.active || this.gameOver) return;

    for (let i = -1; i <= 1; i++) {
      const bullet = this.hazards.create(this.boss.x + i * 30, this.boss.y + 30, 'missile4');
      bullet.setScale(0.4);
      bullet.body.setAllowGravity(false);
      bullet.setVelocityY(200);
      bullet.setTint(0xff00ff);
    }
  }

  collectPowerup(player, powerup) {
    if (this.gameOver || this.levelComplete) return;

    const type = powerup.getData('type');
    if (powerup === this.activeBossCore) {
      this.activeBossCore = null;
    }
    powerup.destroy();
    this.playSound('collect', { volume: 0.5 });

    switch (type) {
      case 'speed':
        this.hasSpeedBoost = true;
        this.speedBoostExpiresAt = Date.now() + 8000;
        this.showPowerupText('SPEED BOOST!', '#ffff00');
        this.syncSpeedBoostTimer();
        break;
      case 'shield':
        this.hasShield = true;
        this.player.setTint(0x00ffff);
        this.showPowerupText('SHIELD!', '#00ffff');
        break;
      case 'jump':
        this.extraJumps = 1;
        this.showPowerupText('TRIPLE JUMP!', '#00ff00');
        break;
      case 'core':
        this.bossCharge = 1;
        this.showPowerupText('CORE READY! PRESS SPACE!', '#ff88ff');
        break;
    }
    this.updatePowerupIndicators();
  }

  hitEnemy(player, enemy) {
    if (this.gameOver || this.levelComplete) return;

    if (this.player.getData('invincible')) return;

    if (this.hasShield) {
      this.breakShield();

      if (enemy.getData('type') !== 'boss' && enemy.active) {
        enemy.destroy();
      }

      return;
    }

    this.loseLife();
  }

  defeatBoss() {
    if (this.bossShootTimer) this.bossShootTimer.destroy();
    if (this.bossCoreSpawnTimer) this.bossCoreSpawnTimer.destroy();
    if (this.bossHealthBg) this.bossHealthBg.destroy();
    if (this.bossHealthBar) this.bossHealthBar.destroy();
    if (this.activeBossCore && this.activeBossCore.active) this.activeBossCore.destroy();
    this.activeBossCore = null;
    this.bossCharge = 0;
    this.updatePowerupIndicators();

    if (this.playerProjectiles) {
      this.playerProjectiles.clear(true, true);
    }

    // Boss explosion
    this.cameras.main.shake(500, 0.02);
    this.playSound('win', { volume: 0.7 });

    const effect = this.add.image(this.boss.x, this.boss.y, 'effect15');
    effect.setScale(2);
    this.tweens.add({
      targets: effect,
      scale: 4,
      alpha: 0,
      duration: 1000,
      onComplete: () => effect.destroy()
    });

    this.boss.destroy();
    this.boss = null;

    this.showPowerupText('BOSS DEFEATED!', '#ff00ff');
    this.score += 1000;
    this.scoreText.setText(`Score: ${this.score}`);
  }

  showPowerupText(text, color) {
    const powerupText = this.add.text(this.player.x, this.player.y - 60, text, {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: color
    });
    powerupText.setOrigin(0.5);

    this.tweens.add({
      targets: powerupText,
      y: powerupText.y - 50,
      alpha: 0,
      duration: 1000,
      onComplete: () => powerupText.destroy()
    });
  }

  createPlatform(x, y, texture, count, scale) {
    for (let i = 0; i < count; i++) {
      const platform = this.platforms.create(x + i * 100, y, texture);
      if(count===3)platform.setPosition(213+i*427,y).setDisplaySize(428,36);
      else platform.setDisplaySize(Phaser.Math.Clamp(platform.width*scale,126,206),24);
      platform.refreshBody();
      if(count===1)Object.assign(platform.body.checkCollision,{left:false,right:false,down:false});
    }
  }

  createPlayer(width, height) {
    this.player = this.physics.add.sprite(100, height - 100, 'astro1');
    this.player.setScale(0.7);
    this.player.setCollideWorldBounds(true);
    this.player.setBounce(0);

    // Player state
    this.player.setData('isJumping', false);
    this.player.setData('canDoubleJump', true);
    this.player.setData('invincible', false);
    this.player.setData('airJumpsUsed', 0);
    this.player.setData('touchJumpConsumed', false);

    if (this.hasShield) {
      this.player.setTint(0x00ffff);
    }
  }

  createUI(width) {
    // Parts counter
    this.partsText = this.add.text(16, 16, `Parts: 0/${this.totalParts}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#00ffff'
    });

    // Lives
    this.livesText = this.add.text(16, 50, `Lives: ${this.lives}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ff6666'
    });

    // Timer
    this.timerText = this.add.text(width - 16, 16, 'Time: 0:00', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffff00'
    });
    this.timerText.setOrigin(1, 0);

    // Level indicator
    this.add.text(width / 2, 16, `Level ${this.currentLevel}/${this.levelCount}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5, 0);

    // Score display
    this.scoreText = this.add.text(16, 84, `Score: ${this.score}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#88ff88'
    });

    // Mute button
    this.isMuted = this.sound.mute;
    this.muteBtn = this.add.text(width - 16, 50, this.isMuted ? '[Sound: OFF]' : '[Sound: ON]', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    this.muteBtn.setOrigin(1, 0);
    this.muteBtn.setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      this.isMuted = !this.isMuted;
      this.sound.mute = this.isMuted;
      this.muteBtn.setText(this.isMuted ? '[Sound: OFF]' : '[Sound: ON]');
    });

    // Power-up indicators
    this.powerupIndicators = this.add.text(width - 16, 80, '', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#ffff00'
    });
    this.powerupIndicators.setOrigin(1, 0);
    this.updatePowerupIndicators();
  }

  updatePowerupIndicators() {
    const indicators = [];
    if (this.hasSpeedBoost) indicators.push('SPEED');
    if (this.hasShield) indicators.push('SHIELD');
    if (this.extraJumps > 0) indicators.push(`JUMPS+${this.extraJumps}`);
    if (this.bossCharge > 0) indicators.push('CORE READY');
    this.powerupIndicators.setText(indicators.join(' | '));
  }

  createTouchControls(width, height) {
    // Only show on touch devices
    if (!this.sys.game.device.input.touch) return;

    // Virtual joystick on left side (horizontal only for platformer)
    const joystickX = 100;
    const joystickY = height - 100;

    this.joystickBase = this.add.circle(joystickX, joystickY, 50, 0x333333, 0.5);
    this.joystickBase.setStrokeStyle(2, 0x666666);
    this.joystickBase.setScrollFactor(0);
    this.joystickBase.setDepth(100);

    this.joystickThumb = this.add.circle(joystickX, joystickY, 25, 0x666666, 0.8);
    this.joystickThumb.setScrollFactor(0);
    this.joystickThumb.setDepth(101);

    // Jump button on right side
    this.jumpButton = this.add.circle(width - 90, height - 100, 45, 0x00cc66, 0.6);
    this.jumpButton.setStrokeStyle(3, 0x00ff88);
    this.jumpButton.setScrollFactor(0);
    this.jumpButton.setDepth(100);
    this.jumpButton.setInteractive();

    const jumpLabel = this.add.text(width - 90, height - 100, 'JUMP', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    jumpLabel.setOrigin(0.5);
    jumpLabel.setScrollFactor(0);
    jumpLabel.setDepth(102);

    if (this.boss) {
      this.attackButton = this.add.circle(width - 200, height - 150, 40, 0xaa33ff, 0.6);
      this.attackButton.setStrokeStyle(3, 0xff88ff);
      this.attackButton.setScrollFactor(0);
      this.attackButton.setDepth(100);
      this.attackButton.setInteractive();

      const attackLabel = this.add.text(width - 200, height - 150, 'FIRE', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff'
      });
      attackLabel.setOrigin(0.5);
      attackLabel.setScrollFactor(0);
      attackLabel.setDepth(102);

      this.attackButton.on('pointerdown', () => {
        this.touchAttackPressed = true;
        this.attackButton.setFillStyle(0xcc55ff);
      });

      this.attackButton.on('pointerup', () => {
        this.touchAttackPressed = false;
        this.attackButton.setFillStyle(0xaa33ff, 0.6);
      });

      this.attackButton.on('pointerout', () => {
        this.touchAttackPressed = false;
        this.attackButton.setFillStyle(0xaa33ff, 0.6);
      });
    }

    // Joystick touch handling
    this.input.on('pointerdown', (pointer) => {
      if (pointer.x < width / 2) {
        this.joystickPointer = pointer;
        this.touchMoving = true;
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (this.touchMoving && this.joystickPointer && pointer.id === this.joystickPointer.id) {
        const dx = pointer.x - this.joystickBase.x;
        const maxDistance = 40;

        // Horizontal movement only for platformer
        const clampedX = Phaser.Math.Clamp(dx, -maxDistance, maxDistance);
        this.joystickThumb.setPosition(this.joystickBase.x + clampedX, this.joystickBase.y);
        this.joystickVector.x = clampedX / maxDistance;
      }
    });

    this.input.on('pointerup', (pointer) => {
      if (this.joystickPointer && pointer.id === this.joystickPointer.id) {
        this.touchMoving = false;
        this.joystickPointer = null;
        this.joystickThumb.setPosition(this.joystickBase.x, this.joystickBase.y);
        this.joystickVector.x = 0;
      }
    });

    // Jump button handling
    this.jumpButton.on('pointerdown', () => {
      this.touchJumpPressed = true;
      this.jumpButton.setFillStyle(0x00ff88);
    });

    this.jumpButton.on('pointerup', () => {
      this.touchJumpPressed = false;
      this.jumpButton.setFillStyle(0x00cc66, 0.6);
    });

    this.jumpButton.on('pointerout', () => {
      this.touchJumpPressed = false;
      this.jumpButton.setFillStyle(0x00cc66, 0.6);
    });
  }

  update() {
    if (this.gameOver || this.levelComplete) return;

    this.updateBossProjectiles();

    // Update timer
    const elapsed = this.getTotalElapsedTime();
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    this.timerText.setText(`Time: ${minutes}:${secs.toString().padStart(2, '0')}`);

    if (this.boss && this.boss.active && this.bossHealthBg && this.bossHealthBar) {
      this.bossHealthBg.setPosition(this.boss.x, this.boss.y - 50);
      this.bossHealthBar.setPosition(this.boss.x, this.boss.y - 50);
    }

    // Player movement - speed boost power-up
    const speed = this.hasSpeedBoost ? 350 : 250;
    const jumpPower = -500;

    // Horizontal movement (keyboard + touch)
    const leftPressed = this.cursors.left.isDown || this.wasd.left.isDown;
    const rightPressed = this.cursors.right.isDown || this.wasd.right.isDown;
    const touchMoveX = this.touchMoving ? this.joystickVector.x : 0;

    if (leftPressed || touchMoveX < -0.3) {
      this.player.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (rightPressed || touchMoveX > 0.3) {
      this.player.setVelocityX(speed);
      this.player.setFlipX(false);
    } else if (this.touchMoving && Math.abs(touchMoveX) > 0.1) {
      // Gradual touch movement
      this.player.setVelocityX(speed * touchMoveX);
      if (touchMoveX < 0) this.player.setFlipX(true);
      else this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
    }

    // Jumping with extra jumps power-up
    const onGround = this.player.body.touching.down || this.player.body.blocked.down;
    const maxAirJumps = 1 + this.extraJumps; // Base double jump + extra jumps

    if (onGround) {
      this.player.setData('isJumping', false);
      this.player.setData('airJumpsUsed', 0);
    }

    // Keyboard jump
    const keyboardJump = Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
                         Phaser.Input.Keyboard.JustDown(this.wasd.up);
    const keyboardAttack = Phaser.Input.Keyboard.JustDown(this.attackKey);

    // Touch jump (only trigger once per press)
    const touchJump = this.touchJumpPressed && !this.player.getData('touchJumpConsumed');
    if (touchJump) {
      this.player.setData('touchJumpConsumed', true);
    }

    if (keyboardJump || touchJump) {
      if (onGround) {
        this.player.setVelocityY(jumpPower);
        this.player.setData('isJumping', true);
        this.playSound('jump', { volume: 0.3 });
      } else {
        const airJumpsUsed = this.player.getData('airJumpsUsed') || 0;
        if (airJumpsUsed < maxAirJumps) {
          this.player.setVelocityY(jumpPower * 0.85);
          this.player.setData('airJumpsUsed', airJumpsUsed + 1);
          this.playSound('jump', { volume: 0.2 });
        }
      }
    }

    if (keyboardAttack || this.touchAttackPressed) {
      this.fireBossCharge();
      this.touchAttackPressed = false;
      if (this.attackButton) {
        this.attackButton.setFillStyle(0xaa33ff, 0.6);
      }
    }

    // Reset touch jump consumed when button released
    if (!this.touchJumpPressed) {
      this.player.setData('touchJumpConsumed', false);
    }

    // Check if player fell off
    if (this.player.y > this.cameras.main.height + 50) {
      this.loseLife();
    }
  }

  collectPart(_player, part) {
    if (this.gameOver || this.levelComplete) return;

    part.destroy();
    this.partsCollected++;
    this.partsText.setText(`Parts: ${this.partsCollected}/${this.totalParts}`);
    this.playSound('collect', { volume: 0.5 });

    // Show collect effect
    const effect = this.add.image(part.x, part.y, 'effect5');
    effect.setScale(0.5);
    effect.setTint(0x00ffff);
    this.tweens.add({
      targets: effect,
      scale: 1.5,
      alpha: 0,
      duration: 300,
      onComplete: () => effect.destroy()
    });

    // Activate exit when all parts collected
    if (this.partsCollected >= this.totalParts) {
      this.exitPortal.setAlpha(1);
      this.exitPortal.setTint(0x00ff00);

      // Flash effect
      this.cameras.main.flash(500, 0, 255, 0);

      const exitText = this.add.text(this.cameras.main.width / 2, 100, 'EXIT UNLOCKED!', {
        fontSize: '32px',
        fontFamily: 'Arial Black',
        color: '#00ff00'
      });
      exitText.setOrigin(0.5);
      this.tweens.add({
        targets: exitText,
        alpha: 0,
        y: 80,
        duration: 2000,
        onComplete: () => exitText.destroy()
      });
    }
  }

  hitHazard(_player, _hazard) {
    if (this.gameOver || this.levelComplete) return;
    if (this.player.getData('invincible')) return;

    // Shield absorbs one hit
    if (this.hasShield) {
      this.breakShield();
      return;
    }

    this.loseLife();
  }

  loseLife() {
    if (this.gameOver || this.levelComplete) return;
    if (this.player.getData('invincible')) return;

    this.dropBossCharge();
    this.resetJumpBoost();
    this.player.setData('airJumpsUsed', 0);
    this.player.setData('touchJumpConsumed', !!this.touchJumpPressed);
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    this.playSound('hurt', { volume: 0.5 });

    if (this.lives <= 0) {
      this.endGame();
      return;
    }

    // Make player invincible briefly
    this.player.setData('invincible', true);
    this.player.setAlpha(0.5);

    // Respawn at start
    this.player.setPosition(100, this.cameras.main.height - 100);
    this.player.setVelocity(0);

    // Flash effect
    this.cameras.main.shake(200, 0.01);

    // Remove invincibility after delay
    this.time.delayedCall(2000, () => {
      this.player.setData('invincible', false);
      this.player.setAlpha(1);
    });
  }

  reachExit() {
    if (this.gameOver) return;
    if (this.partsCollected < this.totalParts) return;
    if (this.levelComplete) return;
    if (this.boss && this.boss.active) {
      this.showObjectivePrompt('DEFEAT THE BOSS FIRST!', '#ff66ff');
      return;
    }

    this.levelComplete = true;
    this.freezeGameplay();
    this.playSound('win', { volume: 0.7 });

    const levelTime = this.getLevelElapsedTime();
    const totalTime = this.getTotalElapsedTime();
    const levelScore = 1000 + Math.max(0, 5000 - Math.floor(levelTime / 100));

    // Check if there are more levels
    const maxLevel = this.levelCount;

    if (this.currentLevel < maxLevel) {
      // Progress to next level
      this.cameras.main.flash(500, 0, 255, 100);

      const nextLevelText = this.add.text(
        this.cameras.main.width / 2,
        this.cameras.main.height / 2,
        `Level ${this.currentLevel} Complete!\n+${levelScore} points`,
        {
          fontSize: '32px',
          fontFamily: 'Arial Black',
          color: '#00ff00',
          align: 'center'
        }
      );
      nextLevelText.setOrigin(0.5);

      this.time.delayedCall(2000, () => {
        this.scene.restart({
          level: this.currentLevel + 1,
          score: (this.score || 0) + levelScore,
          lives: this.lives,
          elapsedBeforeLevel: totalTime,
          hasSpeedBoost: this.hasSpeedBoost,
          speedBoostExpiresAt: this.speedBoostExpiresAt,
          hasShield: this.hasShield
        });
      });
    } else {
      // Final level complete - game won!
      const finalScore = (this.score || 0) + levelScore;

      // Save best score
      const bestScore = parseInt(
        localStorage.getItem('platformerBestScore') ||
        localStorage.getItem('platformerHighScore') ||
        '0',
        10
      ) || 0;
      if (finalScore > bestScore) {
        localStorage.setItem('platformerBestScore', finalScore);
        localStorage.setItem('platformerHighScore', finalScore);
      }

      const bestTime = parseInt(localStorage.getItem('platformerBestTime') || '0', 10) || 0;
      if (!bestTime || totalTime < bestTime) {
        localStorage.setItem('platformerBestTime', totalTime);
      }

      // Victory effect
      this.cameras.main.flash(1000, 0, 255, 100);

      this.time.delayedCall(1500, () => {
        this.scene.start('GameOverScene', {
          won: true,
          score: finalScore,
          time: totalTime,
          parts: this.partsCollected,
          level: this.currentLevel,
          isNewRecord: finalScore > bestScore
        });
      });
    }
  }

  endGame() {
    if (this.gameOver) return;

    this.gameOver = true;
    const totalTime = this.getTotalElapsedTime();
    this.freezeGameplay();

    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', {
        won: false,
        time: totalTime,
        parts: this.partsCollected,
        score: this.score,
        level: this.currentLevel
      });
    });
  }
}
