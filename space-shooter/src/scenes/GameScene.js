import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';
import playforge from '../utils/PlayforgeSDK.js';
import achievementManager from '../utils/AchievementManager.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init(data) {
    // Get player data from shop or start fresh
    const playerData = data?.playerData || {};

    this.score = playerData.score || 0;
    this.lives = playerData.lives || 3;
    this.wave = playerData.wave || 1;
    this.coins = playerData.coins || 0;
    this.weapon = playerData.weapon || 'laser';
    this.weaponLevel = playerData.weaponLevel || 1;
    this.speedLevel = playerData.speedLevel || 1;
    this.shieldLevel = playerData.shieldLevel || 0;

    this.isShieldActive = false;
    this.isRapidFire = false;
    this.lastFired = 0;
    this.fireRate = 200;
    this.gameOver = false;
    this.isBossWave = this.wave % 5 === 0;
    this.bossDefeated = false;
    this.boss = null;

    // Touch controls state
    this.touchMoving = false;
    this.touchShooting = false;
    this.joystickBase = null;
    this.joystickThumb = null;
    this.joystickPointer = null;

    // Pause state
    this.isPaused = false;
    this.pauseMenu = null;

    // Wave spawning state - prevents early wave completion
    this.waveSpawning = true;

    // Astronauts rescued count
    this.astronautsRescued = 0;

    // Bomb inventory
    this.bombs = playerData.bombs || 0;

    // Magnet effect
    this.isMagnetActive = false;

    // Session stats for achievements
    this.sessionKills = 0;
    this.sessionBossKills = 0;
    this.sessionCoins = 0;
    this.sessionBombsUsed = 0;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Initialize sound
    soundManager.init();

    // Notify Playforge Hub that game has started
    if (this.wave === 1) {
      playforge.notifyGameStart();
    }
    soundManager.startMusic();

    // Parallax starfield background
    this.createStarfield(width, height);

    // Player ship
    this.createPlayer(width, height);

    // Groups
    this.bullets = this.physics.add.group({ maxSize: 100, runChildUpdate: true });
    this.enemyBullets = this.physics.add.group({ maxSize: 150, runChildUpdate: true });
    this.enemies = this.physics.add.group();
    this.meteors = this.physics.add.group();
    this.powerups = this.physics.add.group();
    this.explosions = this.add.group();
    this.beams = this.add.group(); // For laser beam weapon
    this.floatingCoins = this.physics.add.group(); // Visual coins to collect
    this.astronauts = this.physics.add.group(); // Astronauts to rescue

    // Background decorations
    this.createBackgroundDecorations(width, height);

    // UI
    this.createUI(width);

    // Controls
    this.createControls();

    // Touch controls for mobile
    this.createTouchControls(width, height);

    // Collisions
    this.setupCollisions();

    // Start wave
    if (this.isBossWave) {
      this.spawnBoss();
    } else {
      this.spawnWave();
    }

    // Timers
    this.setupTimers();
  }

  createStarfield(width, height) {
    this.starsBack = this.add.group();
    this.starsMid = this.add.group();
    this.starsFront = this.add.group();

    for (let i = 0; i < 40; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(0.3);
      star.setData('speed', 0.5);
      this.starsBack.add(star);
    }

    for (let i = 0; i < 25; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(0.6);
      star.setData('speed', 1);
      this.starsMid.add(star);
    }

    for (let i = 0; i < 15; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'bigStar'
      );
      star.setAlpha(0.9);
      star.setData('speed', 2);
      this.starsFront.add(star);
    }
  }

  createBackgroundDecorations(width, height) {
    // Scrolling space station parts in the far background
    this.bgDecorations = this.add.group();

    // Add a few station/building elements scrolling slowly
    for (let i = 0; i < 3; i++) {
      const decorType = Phaser.Math.Between(1, 15);
      const decor = this.add.image(
        Phaser.Math.Between(50, width - 50),
        Phaser.Math.Between(-200, height),
        `station${decorType}`
      );
      decor.setScale(0.15);
      decor.setAlpha(0.2);
      decor.setDepth(-10);
      decor.setData('speed', 0.3);
      this.bgDecorations.add(decor);
    }

    // Add some rocket parts floating
    for (let i = 0; i < 2; i++) {
      const rocketPartNum = Phaser.Math.Between(1, 20);
      const rocketPart = this.add.image(
        Phaser.Math.Between(50, width - 50),
        Phaser.Math.Between(-100, height),
        `rocketPart${rocketPartNum}`
      );
      rocketPart.setScale(0.12);
      rocketPart.setAlpha(0.15);
      rocketPart.setDepth(-10);
      rocketPart.setData('speed', 0.4);
      rocketPart.setAngle(Phaser.Math.Between(0, 360));
      this.bgDecorations.add(rocketPart);
    }
  }

  createPlayer(width, height) {
    this.player = this.physics.add.sprite(width / 2, height - 80, 'ship1');
    this.player.setCollideWorldBounds(true);
    this.player.setScale(0.6);
    this.player.setAngle(180);

    this.engineFlame = this.add.image(this.player.x, this.player.y + 35, 'effect6');
    this.engineFlame.setScale(0.4);
    this.engineFlame.setAngle(180);

    this.shieldSprite = this.add.image(this.player.x, this.player.y, 'shield');
    this.shieldSprite.setVisible(false);
  }

  createUI(width) {
    this.scoreText = this.add.text(16, 16, `Score: ${this.score}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });

    this.livesText = this.add.text(16, 50, `Lives: ${this.lives}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ff6666'
    });

    this.coinsText = this.add.text(16, 84, `Coins: ${this.coins}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffd700'
    });

    this.waveText = this.add.text(width - 16, 16, `Wave: ${this.wave}`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: this.isBossWave ? '#ff0000' : '#ffff00'
    });
    this.waveText.setOrigin(1, 0);

    this.weaponText = this.add.text(width - 16, 50, `Weapon: ${this.weapon.toUpperCase()}`, {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#00ffff'
    });
    this.weaponText.setOrigin(1, 0);

    // Bomb counter
    this.bombText = this.add.text(16, 118, `Bombs: ${this.bombs}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ff6600'
    });

    // Mute button
    this.muteBtn = this.add.text(width - 16, 80, '[Sound: ON]', {
      fontSize: '14px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    this.muteBtn.setOrigin(1, 0);
    this.muteBtn.setInteractive({ useHandCursor: true });
    this.muteBtn.on('pointerdown', () => {
      const muted = soundManager.toggleMute();
      this.muteBtn.setText(muted ? '[Sound: OFF]' : '[Sound: ON]');
    });
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // ESC key for pause menu
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.escKey.on('down', () => {
      if (this.gameOver) return;
      this.togglePause();
    });

    // B key for bomb
    this.bombKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.bombKey.on('down', () => {
      if (this.gameOver || this.isPaused) return;
      this.useBomb();
    });
  }

  togglePause() {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.showPauseMenu();
      this.physics.pause();
      soundManager.stopMusic();
    } else {
      this.hidePauseMenu();
      this.physics.resume();
      soundManager.startMusic();
    }
  }

  showPauseMenu() {
    const { width, height } = this.cameras.main;

    // Darken background
    this.pauseOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    this.pauseOverlay.setDepth(200);

    // Pause menu container
    this.pauseMenu = this.add.container(width / 2, height / 2);
    this.pauseMenu.setDepth(201);

    // Title
    const title = this.add.text(0, -120, 'PAUSED', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ffffff'
    });
    title.setOrigin(0.5);

    // Resume button
    const resumeBtn = this.add.text(0, -30, '[ RESUME ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    resumeBtn.setOrigin(0.5);
    resumeBtn.setInteractive({ useHandCursor: true });
    resumeBtn.on('pointerover', () => resumeBtn.setColor('#ffff00'));
    resumeBtn.on('pointerout', () => resumeBtn.setColor('#00ff00'));
    resumeBtn.on('pointerdown', () => this.togglePause());

    // Restart button
    const restartBtn = this.add.text(0, 30, '[ RESTART ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#ffaa00'
    });
    restartBtn.setOrigin(0.5);
    restartBtn.setInteractive({ useHandCursor: true });
    restartBtn.on('pointerover', () => restartBtn.setColor('#ffff00'));
    restartBtn.on('pointerout', () => restartBtn.setColor('#ffaa00'));
    restartBtn.on('pointerdown', () => {
      soundManager.stopMusic();
      this.scene.start('GameScene', { playerData: null });
    });

    // Main menu button
    const menuBtn = this.add.text(0, 90, '[ MAIN MENU ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#888888'
    });
    menuBtn.setOrigin(0.5);
    menuBtn.setInteractive({ useHandCursor: true });
    menuBtn.on('pointerover', () => menuBtn.setColor('#ffffff'));
    menuBtn.on('pointerout', () => menuBtn.setColor('#888888'));
    menuBtn.on('pointerdown', () => {
      soundManager.stopMusic();
      this.scene.start('MenuScene');
    });

    // Instructions
    const instructions = this.add.text(0, 160, 'Press ESC to resume', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#666666'
    });
    instructions.setOrigin(0.5);

    this.pauseMenu.add([title, resumeBtn, restartBtn, menuBtn, instructions]);
  }

  hidePauseMenu() {
    if (this.pauseOverlay) {
      this.pauseOverlay.destroy();
      this.pauseOverlay = null;
    }
    if (this.pauseMenu) {
      this.pauseMenu.destroy();
      this.pauseMenu = null;
    }
  }

  createTouchControls(width, height) {
    // Check if touch device
    if (!this.sys.game.device.input.touch) return;

    // Virtual joystick on left side
    const joystickX = 120;
    const joystickY = height - 120;

    this.joystickBase = this.add.circle(joystickX, joystickY, 60, 0x333333, 0.5);
    this.joystickBase.setStrokeStyle(2, 0x666666);
    this.joystickBase.setScrollFactor(0);
    this.joystickBase.setDepth(100);

    this.joystickThumb = this.add.circle(joystickX, joystickY, 30, 0x666666, 0.8);
    this.joystickThumb.setScrollFactor(0);
    this.joystickThumb.setDepth(101);

    this.joystickVector = { x: 0, y: 0 };

    // Fire button on right side
    this.fireButton = this.add.circle(width - 100, height - 120, 50, 0xff3333, 0.6);
    this.fireButton.setStrokeStyle(3, 0xff6666);
    this.fireButton.setScrollFactor(0);
    this.fireButton.setDepth(100);
    this.fireButton.setInteractive();

    const fireLabel = this.add.text(width - 100, height - 120, 'FIRE', {
      fontSize: '18px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    fireLabel.setOrigin(0.5);
    fireLabel.setScrollFactor(0);
    fireLabel.setDepth(102);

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
        const dy = pointer.y - this.joystickBase.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const maxDistance = 50;

        if (distance < maxDistance) {
          this.joystickThumb.setPosition(pointer.x, pointer.y);
          this.joystickVector.x = dx / maxDistance;
          this.joystickVector.y = dy / maxDistance;
        } else {
          const angle = Math.atan2(dy, dx);
          this.joystickThumb.setPosition(
            this.joystickBase.x + Math.cos(angle) * maxDistance,
            this.joystickBase.y + Math.sin(angle) * maxDistance
          );
          this.joystickVector.x = Math.cos(angle);
          this.joystickVector.y = Math.sin(angle);
        }
      }
    });

    this.input.on('pointerup', (pointer) => {
      if (this.joystickPointer && pointer.id === this.joystickPointer.id) {
        this.touchMoving = false;
        this.joystickPointer = null;
        this.joystickThumb.setPosition(this.joystickBase.x, this.joystickBase.y);
        this.joystickVector.x = 0;
        this.joystickVector.y = 0;
      }
    });

    // Fire button handling
    this.fireButton.on('pointerdown', () => {
      this.touchShooting = true;
      this.fireButton.setFillStyle(0xff6666);
    });

    this.fireButton.on('pointerup', () => {
      this.touchShooting = false;
      this.fireButton.setFillStyle(0xff3333, 0.6);
    });

    this.fireButton.on('pointerout', () => {
      this.touchShooting = false;
      this.fireButton.setFillStyle(0xff3333, 0.6);
    });
  }

  setupCollisions() {
    this.physics.add.overlap(this.bullets, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.bullets, this.meteors, this.hitMeteor, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.meteors, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.enemyBullets, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);
    this.physics.add.overlap(this.player, this.floatingCoins, this.collectCoin, null, this);
    this.physics.add.overlap(this.player, this.astronauts, this.rescueAstronaut, null, this);
  }

  setupTimers() {
    if (!this.isBossWave) {
      this.time.addEvent({
        delay: 1500,
        callback: this.enemyShoot,
        callbackScope: this,
        loop: true
      });

      this.time.addEvent({
        delay: 3000,
        callback: this.spawnMeteor,
        callbackScope: this,
        loop: true
      });
    }

    this.time.addEvent({
      delay: 8000,
      callback: this.spawnPowerup,
      callbackScope: this,
      loop: true
    });

    // Astronaut rescue - spawn stranded astronauts periodically
    this.time.addEvent({
      delay: 12000,
      callback: this.spawnAstronaut,
      callbackScope: this,
      loop: true
    });
  }

  update(time) {
    if (this.gameOver || this.isPaused) return;

    const { height, width } = this.cameras.main;

    // Update starfield
    this.updateStarfield(height, width);

    // Player movement
    this.updatePlayerMovement();

    // Update effects
    this.engineFlame.setPosition(this.player.x, this.player.y + 35);
    this.engineFlame.setVisible(true);

    if (this.isShieldActive) {
      this.shieldSprite.setPosition(this.player.x, this.player.y);
    }

    // Shooting
    const currentFireRate = this.isRapidFire ? this.fireRate / 3 : this.fireRate;
    const isShooting = this.spaceKey.isDown || this.touchShooting;

    if (isShooting && time > this.lastFired) {
      this.shoot();
      this.lastFired = time + currentFireRate;
    }

    // Update beam weapon if active
    if (this.weapon === 'beam' && isShooting) {
      this.updateBeam();
    } else {
      this.clearBeam();
    }

    // Magnet effect - attract coins to player
    if (this.isMagnetActive) {
      this.floatingCoins.getChildren().forEach(coin => {
        if (!coin.active || coin.getData('collected')) return;
        const angle = Phaser.Math.Angle.Between(coin.x, coin.y, this.player.x, this.player.y);
        const speed = 300;
        coin.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      });
    }

    // Clean up off-screen objects
    this.cleanupOffscreen(height, width);

    // Check wave completion
    this.checkWaveCompletion();

    // Update boss
    if (this.boss && this.boss.active) {
      this.updateBoss();
    }
  }

  updateStarfield(height, width) {
    [this.starsBack, this.starsMid, this.starsFront].forEach(layer => {
      layer.getChildren().forEach(star => {
        star.y += star.getData('speed');
        if (star.y > height) {
          star.y = 0;
          star.x = Phaser.Math.Between(0, width);
        }
      });
    });

    // Update background decorations
    if (this.bgDecorations) {
      this.bgDecorations.getChildren().forEach(decor => {
        decor.y += decor.getData('speed');
        if (decor.y > height + 100) {
          decor.y = -100;
          decor.x = Phaser.Math.Between(50, width - 50);
          decor.setAngle(Phaser.Math.Between(0, 360));
        }
      });
    }
  }

  updatePlayerMovement() {
    const baseSpeed = 350;
    const speed = baseSpeed + (this.speedLevel - 1) * 40;
    this.player.setVelocity(0);

    // Keyboard controls
    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.player.setVelocityX(-speed);
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.player.setVelocityX(speed);
    }

    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      this.player.setVelocityY(-speed);
    } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
      this.player.setVelocityY(speed);
    }

    // Touch controls (joystick)
    if (this.touchMoving && this.joystickVector) {
      this.player.setVelocityX(this.joystickVector.x * speed);
      this.player.setVelocityY(this.joystickVector.y * speed);
    }
  }

  shoot() {
    switch (this.weapon) {
      case 'spread':
        this.shootSpread();
        break;
      case 'beam':
        // Beam is handled in update
        soundManager.playBeam();
        break;
      case 'missile':
        this.shootMissile();
        break;
      default:
        this.shootLaser();
    }
  }

  shootLaser() {
    soundManager.playLaser();
    const missileTypes = ['missile1', 'missile2', 'missile3'];
    const missileType = Phaser.Utils.Array.GetRandom(missileTypes);
    const damage = this.weaponLevel;

    const bullet = this.bullets.get(this.player.x, this.player.y - 40, missileType);
    if (bullet) {
      bullet.setActive(true);
      bullet.setVisible(true);
      bullet.setScale(0.6);
      bullet.setAngle(180);
      bullet.setVelocityY(-600);
      bullet.setData('damage', damage);
    }

    if (this.isRapidFire) {
      const bullet2 = this.bullets.get(this.player.x - 20, this.player.y - 30, missileType);
      const bullet3 = this.bullets.get(this.player.x + 20, this.player.y - 30, missileType);
      [bullet2, bullet3].forEach(b => {
        if (b) {
          b.setActive(true);
          b.setVisible(true);
          b.setScale(0.5);
          b.setAngle(180);
          b.setVelocityY(-550);
          b.setData('damage', damage);
        }
      });
    }
  }

  shootSpread() {
    soundManager.playSpreadShot();
    const angles = [-20, 0, 20];
    if (this.weaponLevel >= 3) {
      angles.push(-35, 35);
    }
    if (this.weaponLevel >= 5) {
      angles.push(-50, 50);
    }

    angles.forEach(angle => {
      const bullet = this.bullets.get(this.player.x, this.player.y - 30, 'missile2');
      if (bullet) {
        bullet.setActive(true);
        bullet.setVisible(true);
        bullet.setScale(0.5);

        const rad = Phaser.Math.DegToRad(angle - 90);
        const speed = 550;
        bullet.setVelocity(Math.cos(rad) * speed, Math.sin(rad) * speed);
        bullet.setAngle(angle + 180);
        bullet.setData('damage', Math.ceil(this.weaponLevel / 2));
      }
    });
  }

  shootMissile() {
    soundManager.playMissile();
    const missileCount = Math.min(this.weaponLevel, 3);

    for (let i = 0; i < missileCount; i++) {
      this.time.delayedCall(i * 100, () => {
        if (this.gameOver) return;

        const offsetX = (i - (missileCount - 1) / 2) * 25;
        const missile = this.bullets.get(this.player.x + offsetX, this.player.y - 30, 'missile5');

        if (missile) {
          missile.setActive(true);
          missile.setVisible(true);
          missile.setScale(0.6);
          missile.setAngle(180);
          missile.setVelocityY(-400);
          missile.setData('damage', this.weaponLevel + 1);
          missile.setData('homing', true);

          // Add homing behavior
          this.time.addEvent({
            delay: 50,
            callback: () => this.updateHomingMissile(missile),
            repeat: 40
          });
        }
      });
    }
  }

  updateHomingMissile(missile) {
    if (!missile.active) return;

    const enemies = this.enemies.getChildren().filter(e => e.active);
    if (enemies.length === 0) return;

    // Find closest enemy
    let closestEnemy = null;
    let closestDist = Infinity;

    enemies.forEach(enemy => {
      const dist = Phaser.Math.Distance.Between(missile.x, missile.y, enemy.x, enemy.y);
      if (dist < closestDist) {
        closestDist = dist;
        closestEnemy = enemy;
      }
    });

    if (closestEnemy && closestDist < 400) {
      const angle = Phaser.Math.Angle.Between(missile.x, missile.y, closestEnemy.x, closestEnemy.y);
      const currentAngle = Math.atan2(missile.body.velocity.y, missile.body.velocity.x);
      const turnSpeed = 0.1;

      let newAngle = currentAngle + (angle - currentAngle) * turnSpeed;
      const speed = 450;

      missile.setVelocity(Math.cos(newAngle) * speed, Math.sin(newAngle) * speed);
      missile.setRotation(newAngle + Math.PI / 2);
    }
  }

  updateBeam() {
    this.clearBeam();

    const beamWidth = 8 + this.weaponLevel * 2;
    const beam = this.add.rectangle(
      this.player.x,
      this.player.y / 2 - 20,
      beamWidth,
      this.player.y - 40,
      0x00ffff,
      0.7
    );
    beam.setData('damage', this.weaponLevel * 0.5);
    this.beams.add(beam);

    // Check beam collision with enemies
    this.enemies.getChildren().forEach(enemy => {
      if (enemy.active && Math.abs(enemy.x - this.player.x) < beamWidth / 2 + 20) {
        if (enemy.y < this.player.y - 40) {
          const damage = beam.getData('damage');
          const health = enemy.getData('health') - damage;
          enemy.setData('health', health);

          if (health <= 0) {
            this.createExplosion(enemy.x, enemy.y, enemy.getData('isBoss'));
            const points = enemy.getData('points');
            this.score += points;
            const coinCount = enemy.getData('isBoss') ? 20 : Math.ceil(points / 50);
            this.spawnCoins(enemy.x, enemy.y, coinCount);
            this.updateUI();

            if (enemy.getData('isBoss')) {
              soundManager.playBossDeath();
              this.bossDefeated = true;
              this.boss = null;
            } else {
              soundManager.playExplosion();
            }

            enemy.destroy();
          }
        }
      }
    });
  }

  clearBeam() {
    this.beams.clear(true, true);
  }

  spawnWave() {
    // Mark wave as spawning to prevent early completion
    this.waveSpawning = true;

    // Enemies: start with 4, add 1 per wave
    const enemyCount = 4 + this.wave;
    const { width } = this.cameras.main;

    const waveAnnounce = this.add.text(width / 2, 300, `WAVE ${this.wave}`, {
      fontSize: '56px',
      fontFamily: 'Arial Black',
      color: '#ffff00',
      stroke: '#ff6600',
      strokeThickness: 6
    });
    waveAnnounce.setOrigin(0.5);

    // Show tip about shop on first wave
    if (this.wave === 1) {
      const tipText = this.add.text(width / 2, 360, 'Complete wave to access UPGRADE SHOP!', {
        fontSize: '18px',
        fontFamily: 'Arial',
        color: '#00ffaa'
      });
      tipText.setOrigin(0.5);
      this.tweens.add({
        targets: tipText,
        alpha: 0,
        duration: 3000,
        delay: 2000,
        onComplete: () => tipText.destroy()
      });
    }

    this.tweens.add({
      targets: waveAnnounce,
      alpha: 0,
      scale: 1.5,
      duration: 2000,
      onComplete: () => waveAnnounce.destroy()
    });

    // Spawn enemies with 600ms delay between each
    for (let i = 0; i < enemyCount; i++) {
      const isLastEnemy = i === enemyCount - 1;
      this.time.delayedCall(i * 600 + 500, () => {
        if (this.gameOver) return;
        this.spawnEnemy();

        // Mark spawning complete after last enemy
        if (isLastEnemy) {
          this.waveSpawning = false;
        }
      });
    }
  }

  spawnBoss() {
    // Mark wave as spawning to prevent early completion
    this.waveSpawning = true;

    const { width } = this.cameras.main;

    soundManager.playBossWarning();

    // Boss warning
    const warningText = this.add.text(width / 2, 300, 'WARNING: BOSS INCOMING!', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#ff0000',
      stroke: '#660000',
      strokeThickness: 6
    });
    warningText.setOrigin(0.5);

    this.tweens.add({
      targets: warningText,
      alpha: 0,
      duration: 500,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        warningText.destroy();
        this.createBoss(width);
      }
    });
  }

  createBoss(width) {
    const bossHealth = 50 + this.wave * 10;

    this.boss = this.enemies.create(width / 2, -100, 'ship7');
    this.boss.setScale(1.5);
    this.boss.setData('health', bossHealth);
    this.boss.setData('maxHealth', bossHealth);
    this.boss.setData('points', 2000 + this.wave * 500);
    this.boss.setData('isBoss', true);
    this.boss.setData('phase', 1);

    // Boss health bar
    this.bossHealthBarBg = this.add.rectangle(width / 2, 140, 400, 20, 0x333333);
    this.bossHealthBar = this.add.rectangle(width / 2, 140, 396, 16, 0xff0000);
    this.bossHealthBarBg.setDepth(50);
    this.bossHealthBar.setDepth(51);

    const bossLabel = this.add.text(width / 2, 115, 'BOSS', {
      fontSize: '20px',
      fontFamily: 'Arial Black',
      color: '#ff0000'
    });
    bossLabel.setOrigin(0.5);
    bossLabel.setDepth(50);

    // Boss entrance
    this.tweens.add({
      targets: this.boss,
      y: 150,
      duration: 2000,
      ease: 'Power2',
      onComplete: () => {
        this.startBossAttackPattern();
      }
    });
  }

  startBossAttackPattern() {
    if (!this.boss || !this.boss.active) return;

    // Boss is ready, wave spawning complete
    this.waveSpawning = false;

    // Boss movement pattern
    this.tweens.add({
      targets: this.boss,
      x: this.boss.x + 200,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Boss shooting pattern
    this.bossShootTimer = this.time.addEvent({
      delay: 800,
      callback: () => this.bossShoot(),
      loop: true
    });
  }

  bossShoot() {
    if (!this.boss || !this.boss.active || this.gameOver) return;

    const phase = this.boss.getData('phase');

    // Pattern based on phase
    if (phase === 1) {
      // Spread shot
      for (let i = -2; i <= 2; i++) {
        const bullet = this.enemyBullets.get(this.boss.x + i * 30, this.boss.y + 40, 'missile7');
        if (bullet) {
          bullet.setActive(true);
          bullet.setVisible(true);
          bullet.setScale(0.6);
          const angle = Phaser.Math.DegToRad(90 + i * 15);
          bullet.setVelocity(Math.cos(angle) * 200, Math.sin(angle) * 200);
          bullet.setRotation(angle + Math.PI / 2);
        }
      }
    } else if (phase === 2) {
      // Circular pattern
      for (let i = 0; i < 8; i++) {
        const bullet = this.enemyBullets.get(this.boss.x, this.boss.y + 30, 'missile10');
        if (bullet) {
          bullet.setActive(true);
          bullet.setVisible(true);
          bullet.setScale(0.5);
          const angle = Phaser.Math.DegToRad(i * 45);
          bullet.setVelocity(Math.cos(angle) * 180, Math.sin(angle) * 180);
          bullet.setRotation(angle + Math.PI / 2);
        }
      }
    } else {
      // Aimed shots + spread
      const angle = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y);
      for (let i = -1; i <= 1; i++) {
        const bullet = this.enemyBullets.get(this.boss.x, this.boss.y + 40, 'missile4');
        if (bullet) {
          bullet.setActive(true);
          bullet.setVisible(true);
          bullet.setScale(0.7);
          const spreadAngle = angle + i * 0.2;
          bullet.setVelocity(Math.cos(spreadAngle) * 250, Math.sin(spreadAngle) * 250);
          bullet.setRotation(spreadAngle + Math.PI / 2);
        }
      }
    }

    soundManager.playHit();
  }

  updateBoss() {
    if (!this.boss || !this.boss.active) return;

    const health = this.boss.getData('health');
    const maxHealth = this.boss.getData('maxHealth');
    const healthPercent = health / maxHealth;

    // Update health bar
    if (this.bossHealthBar) {
      this.bossHealthBar.width = 396 * healthPercent;
    }

    // Phase transitions
    if (healthPercent < 0.3 && this.boss.getData('phase') !== 3) {
      this.boss.setData('phase', 3);
      this.boss.setTint(0xff0000);
    } else if (healthPercent < 0.6 && this.boss.getData('phase') === 1) {
      this.boss.setData('phase', 2);
      this.boss.setTint(0xffaa00);
    }
  }

  spawnEnemy() {
    const { width } = this.cameras.main;
    const x = Phaser.Math.Between(60, width - 60);
    const y = -60;

    // More enemy ship varieties with different behaviors
    const enemyTypes = [
      { ship: 'ship2', health: 1, speed: 70, points: 80, scale: 0.45 },   // Fast scout
      { ship: 'ship3', health: 2, speed: 55, points: 120, scale: 0.5 },   // Light fighter
      { ship: 'ship4', health: 1, speed: 60, points: 100, scale: 0.5 },   // Basic
      { ship: 'ship5', health: 1, speed: 80, points: 150, scale: 0.45 },  // Agile
      { ship: 'ship6', health: 2, speed: 50, points: 200, scale: 0.55 },  // Medium
      { ship: 'ship7', health: 4, speed: 40, points: 400, scale: 0.6 },   // Heavy
      { ship: 'ship8', health: 2, speed: 70, points: 250, scale: 0.5 },   // Elite
      { ship: 'ship9', health: 3, speed: 55, points: 350, scale: 0.55 }, // Captain
    ];

    let typeIndex;
    const rand = Math.random();
    if (this.wave <= 2) {
      typeIndex = rand < 0.7 ? 0 : 1;
    } else if (this.wave <= 4) {
      typeIndex = rand < 0.4 ? 0 : rand < 0.7 ? 1 : rand < 0.9 ? 2 : 3;
    } else {
      typeIndex = Math.floor(rand * enemyTypes.length);
    }

    const enemyType = enemyTypes[typeIndex];
    const enemy = this.enemies.create(x, y, enemyType.ship);

    enemy.setScale(enemyType.scale);
    enemy.setData('health', enemyType.health + Math.floor(this.wave / 3));
    enemy.setData('maxHealth', enemyType.health + Math.floor(this.wave / 3));
    enemy.setData('speed', enemyType.speed + this.wave * 5);
    enemy.setData('points', enemyType.points);
    enemy.setData('isBoss', false);
    enemy.setVelocityY(enemy.getData('speed'));

    if (typeIndex === 1 || typeIndex === 4) {
      this.tweens.add({
        targets: enemy,
        x: enemy.x + Phaser.Math.Between(-120, 120),
        duration: 800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  spawnMeteor() {
    if (this.gameOver) return;

    const { width } = this.cameras.main;
    const meteorNum = Phaser.Math.Between(1, 4);
    const x = Phaser.Math.Between(50, width - 50);

    const meteor = this.meteors.create(x, -80, `meteor${meteorNum}`);
    meteor.setScale(Phaser.Math.FloatBetween(0.3, 0.5));
    meteor.setData('health', 2);
    meteor.setVelocityY(Phaser.Math.Between(80, 150));
    meteor.setVelocityX(Phaser.Math.Between(-30, 30));
    meteor.setAngularVelocity(Phaser.Math.Between(-100, 100));
  }

  enemyShoot() {
    if (this.gameOver) return;

    const activeEnemies = this.enemies.getChildren().filter(e => e.active && e.y > 50 && !e.getData('isBoss'));
    if (activeEnemies.length === 0) return;

    const shooterCount = Math.min(activeEnemies.length, Math.ceil(this.wave / 2));
    for (let i = 0; i < shooterCount; i++) {
      const shooter = Phaser.Utils.Array.GetRandom(activeEnemies);
      if (shooter) {
        const bulletTypes = ['missile4', 'missile7', 'missile10'];
        const bulletType = Phaser.Utils.Array.GetRandom(bulletTypes);

        const bullet = this.enemyBullets.get(shooter.x, shooter.y + 30, bulletType);
        if (bullet) {
          bullet.setActive(true);
          bullet.setVisible(true);
          bullet.setScale(0.5);

          const angle = Phaser.Math.Angle.Between(shooter.x, shooter.y, this.player.x, this.player.y);
          const speed = 180 + this.wave * 8;
          bullet.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
          bullet.setRotation(angle + Math.PI / 2);
        }
      }
    }
  }

  hitEnemy(bullet, enemy) {
    const damage = bullet.getData('damage') || 1;
    bullet.destroy();

    const health = enemy.getData('health') - damage;
    enemy.setData('health', health);

    soundManager.playHit();

    if (health <= 0) {
      const isBoss = enemy.getData('isBoss');
      this.createExplosion(enemy.x, enemy.y, isBoss);

      const points = enemy.getData('points');
      this.score += points;

      // Track kills for achievements
      this.sessionKills++;
      if (isBoss) this.sessionBossKills++;

      // Spawn visual coins instead of adding directly
      const coinCount = isBoss ? 20 : Math.ceil(points / 50);
      this.spawnCoins(enemy.x, enemy.y, coinCount);

      this.updateUI();

      if (isBoss) {
        soundManager.playBossDeath();
        this.bossDefeated = true;
        this.boss = null;
        if (this.bossShootTimer) {
          this.bossShootTimer.destroy();
        }
        if (this.bossHealthBar) {
          this.bossHealthBar.destroy();
          this.bossHealthBarBg.destroy();
        }
      } else {
        soundManager.playExplosion();
      }

      enemy.destroy();
    } else {
      const maxHealth = enemy.getData('maxHealth');
      const damagePercent = health / maxHealth;
      if (damagePercent < 0.5) {
        enemy.setTint(0xff8888);
      } else {
        enemy.setTint(0xffffff);
        this.time.delayedCall(100, () => {
          if (enemy.active) enemy.clearTint();
        });
      }
    }
  }

  hitMeteor(bullet, meteor) {
    const damage = bullet.getData('damage') || 1;
    bullet.destroy();

    const health = meteor.getData('health') - damage;
    meteor.setData('health', health);

    if (health <= 0) {
      this.createExplosion(meteor.x, meteor.y, true);
      this.score += 50;
      this.spawnCoins(meteor.x, meteor.y, 2);
      this.updateUI();
      soundManager.playExplosion();
      meteor.destroy();
    } else {
      meteor.setTint(0xff6666);
      this.time.delayedCall(100, () => {
        if (meteor.active) meteor.clearTint();
      });
    }
  }

  createExplosion(x, y, big = false) {
    soundManager.playExplosion(big);

    const effectNums = big ? [10, 11, 12, 13, 14, 15, 16] : [1, 2, 3, 4, 5];
    const effectNum = Phaser.Utils.Array.GetRandom(effectNums);

    const explosion = this.add.image(x, y, `effect${effectNum}`);
    explosion.setScale(big ? 1.5 : 1.2);
    this.explosions.add(explosion);

    this.tweens.add({
      targets: explosion,
      scale: explosion.scale * 2.5,
      alpha: 0,
      duration: big ? 600 : 400,
      onComplete: () => explosion.destroy()
    });

    const debrisCount = big ? 12 : 8;
    for (let i = 0; i < debrisCount; i++) {
      const partNum = Phaser.Math.Between(43, 56);
      const debris = this.add.image(x, y, `part${partNum}`);
      debris.setScale(0.4);

      this.tweens.add({
        targets: debris,
        x: x + Phaser.Math.Between(-150, 150),
        y: y + Phaser.Math.Between(-150, 150),
        alpha: 0,
        angle: Phaser.Math.Between(-360, 360),
        duration: big ? 1000 : 700,
        onComplete: () => debris.destroy()
      });
    }
  }

  hitPlayer(_player, projectile) {
    if (this.isShieldActive) {
      projectile.destroy();
      return;
    }

    projectile.destroy();
    this.createExplosion(this.player.x, this.player.y);
    soundManager.playExplosion();

    this.lives--;
    this.updateUI();

    if (this.lives <= 0) {
      this.endGame();
    } else {
      this.player.setAlpha(0.5);
      this.isShieldActive = true;
      this.shieldSprite.setVisible(true);

      const shieldDuration = 2000 + this.shieldLevel * 1000;

      this.tweens.add({
        targets: this.player,
        alpha: 1,
        duration: 100,
        yoyo: true,
        repeat: Math.floor(shieldDuration / 200)
      });

      this.time.delayedCall(shieldDuration, () => {
        this.player.setAlpha(1);
        this.isShieldActive = false;
        this.shieldSprite.setVisible(false);
      });
    }
  }

  spawnPowerup() {
    if (this.gameOver) return;

    const { width } = this.cameras.main;

    const powerupTypes = [
      { texture: 'part47', type: 'health', color: 0x00ff00 },
      { texture: 'part48', type: 'rapid', color: 0xffff00 },
      { texture: 'part49', type: 'shield', color: 0x00ffff },
      { texture: 'part50', type: 'bomb', color: 0xff6600 },
      { texture: 'part51', type: 'magnet', color: 0xff00ff },
    ];

    const powerupType = Phaser.Utils.Array.GetRandom(powerupTypes);

    const powerup = this.powerups.create(
      Phaser.Math.Between(50, width - 50),
      -30,
      powerupType.texture
    );
    powerup.setScale(1.2);
    powerup.setTint(powerupType.color);
    powerup.setVelocityY(100);
    powerup.setData('type', powerupType.type);

    this.tweens.add({
      targets: powerup,
      scale: 1.4,
      duration: 400,
      yoyo: true,
      repeat: -1
    });
  }

  spawnCoins(x, y, count) {
    // Use parts that look like collectibles for coins
    const coinTextures = ['part1', 'part2', 'part3', 'part4', 'part5'];

    for (let i = 0; i < count; i++) {
      const coinTexture = Phaser.Utils.Array.GetRandom(coinTextures);
      const coin = this.floatingCoins.create(x, y, coinTexture);

      coin.setScale(0.5);
      coin.setTint(0xffd700); // Gold tint

      // Scatter coins outward then fall down
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.Between(80, 180);
      coin.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 50
      );

      // Add gravity-like effect
      coin.setData('collected', false);

      // Spinning animation
      this.tweens.add({
        targets: coin,
        angle: 360,
        duration: 1000,
        repeat: -1
      });

      // Slow down and fall after scatter
      this.time.delayedCall(300, () => {
        if (coin.active) {
          coin.setVelocity(0, 80);
        }
      });
    }
  }

  collectCoin(_player, coin) {
    if (coin.getData('collected')) return;
    coin.setData('collected', true);

    this.coins += 5;
    this.sessionCoins += 5;
    soundManager.playPowerup();
    this.updateUI();

    // Quick collect animation
    this.tweens.add({
      targets: coin,
      scale: 0,
      alpha: 0,
      y: coin.y - 30,
      duration: 200,
      onComplete: () => coin.destroy()
    });
  }

  spawnAstronaut() {
    if (this.gameOver) return;

    const { width } = this.cameras.main;
    const astroNum = Phaser.Math.Between(1, 18);

    const astronaut = this.astronauts.create(
      Phaser.Math.Between(80, width - 80),
      -50,
      `astro${astroNum}`
    );

    astronaut.setScale(0.6);
    astronaut.setVelocityY(40);
    astronaut.setVelocityX(Phaser.Math.Between(-20, 20));

    // Floating/tumbling animation
    this.tweens.add({
      targets: astronaut,
      angle: Phaser.Math.Between(-30, 30),
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Pulsing glow effect
    this.tweens.add({
      targets: astronaut,
      scale: 0.7,
      duration: 800,
      yoyo: true,
      repeat: -1
    });

    // "HELP!" indicator
    const helpText = this.add.text(astronaut.x, astronaut.y - 40, 'RESCUE ME!', {
      fontSize: '12px',
      fontFamily: 'Arial',
      color: '#ffff00'
    });
    helpText.setOrigin(0.5);
    astronaut.setData('helpText', helpText);

    // Blinking text
    this.tweens.add({
      targets: helpText,
      alpha: 0.3,
      duration: 500,
      yoyo: true,
      repeat: -1
    });
  }

  rescueAstronaut(_player, astronaut) {
    const helpText = astronaut.getData('helpText');
    if (helpText) helpText.destroy();

    astronaut.destroy();
    this.astronautsRescued++;

    // Big bonus for rescue
    const bonus = 500;
    this.score += bonus;
    this.coins += 25;
    soundManager.playPowerup();
    this.updateUI();

    // Show rescue message
    this.showPowerupText(`RESCUED! +${bonus}`, '#ff00ff');
  }

  collectPowerup(_player, powerup) {
    const type = powerup.getData('type');
    powerup.destroy();
    soundManager.playPowerup();

    switch (type) {
      case 'health':
        this.lives = Math.min(this.lives + 1, 5);
        this.showPowerupText('+1 LIFE', '#00ff00');
        break;

      case 'rapid':
        this.isRapidFire = true;
        this.showPowerupText('RAPID FIRE!', '#ffff00');
        this.time.delayedCall(6000, () => {
          this.isRapidFire = false;
        });
        break;

      case 'shield':
        this.isShieldActive = true;
        this.shieldSprite.setVisible(true);
        this.showPowerupText('SHIELD!', '#00ffff');
        const shieldDuration = 6000 + this.shieldLevel * 2000;
        this.time.delayedCall(shieldDuration, () => {
          this.isShieldActive = false;
          this.shieldSprite.setVisible(false);
        });
        break;

      case 'bomb':
        this.bombs++;
        this.showPowerupText('+1 BOMB (Press B)', '#ff6600');
        break;

      case 'magnet':
        this.isMagnetActive = true;
        this.showPowerupText('COIN MAGNET!', '#ff00ff');
        this.time.delayedCall(8000, () => {
          this.isMagnetActive = false;
        });
        break;
    }

    this.updateUI();
  }

  showPowerupText(text, color) {
    const powerupText = this.add.text(this.player.x, this.player.y - 60, text, {
      fontSize: '28px',
      fontFamily: 'Arial Black',
      color: color,
      stroke: '#000000',
      strokeThickness: 4
    });
    powerupText.setOrigin(0.5);

    this.tweens.add({
      targets: powerupText,
      y: powerupText.y - 60,
      alpha: 0,
      scale: 1.3,
      duration: 1000,
      onComplete: () => powerupText.destroy()
    });
  }

  updateUI() {
    this.scoreText.setText(`Score: ${this.score}`);
    this.livesText.setText(`Lives: ${this.lives}`);
    this.coinsText.setText(`Coins: ${this.coins}`);
    this.bombText.setText(`Bombs: ${this.bombs}`);
  }

  useBomb() {
    if (this.bombs <= 0) return;

    this.bombs--;
    this.sessionBombsUsed++;
    this.updateUI();
    soundManager.playBossDeath();

    const { width, height } = this.cameras.main;

    // Screen flash effect
    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff);
    flash.setDepth(100);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      onComplete: () => flash.destroy()
    });

    // Expanding shockwave
    const shockwave = this.add.circle(this.player.x, this.player.y, 10, 0xff6600, 0.8);
    shockwave.setStrokeStyle(4, 0xffff00);
    this.tweens.add({
      targets: shockwave,
      radius: Math.max(width, height),
      alpha: 0,
      duration: 600,
      onComplete: () => shockwave.destroy()
    });

    // Destroy all enemies (except boss, damage boss instead)
    let totalPoints = 0;
    let killCount = 0;
    this.enemies.getChildren().forEach(enemy => {
      if (!enemy.active) return;

      if (enemy.getData('isBoss')) {
        // Damage boss by 30%
        const damage = Math.floor(enemy.getData('maxHealth') * 0.3);
        const newHealth = enemy.getData('health') - damage;
        enemy.setData('health', Math.max(1, newHealth));
        enemy.setTint(0xffffff);
        this.time.delayedCall(200, () => {
          if (enemy.active) enemy.clearTint();
        });
      } else {
        totalPoints += enemy.getData('points');
        killCount++;
        this.createExplosion(enemy.x, enemy.y);
        enemy.destroy();
      }
    });

    // Track kills from bomb
    this.sessionKills += killCount;

    // Destroy all enemy bullets
    this.enemyBullets.getChildren().forEach(bullet => {
      if (bullet.active) bullet.destroy();
    });

    // Destroy all meteors
    this.meteors.getChildren().forEach(meteor => {
      if (meteor.active) {
        this.createExplosion(meteor.x, meteor.y);
        meteor.destroy();
      }
    });

    // Add score
    this.score += totalPoints;
    this.updateUI();

    this.showPowerupText(`BOMB! +${totalPoints}`, '#ff6600');
  }

  cleanupOffscreen(height, width) {
    this.bullets.getChildren().forEach(bullet => {
      if (bullet.y < -20 || bullet.y > height + 20) bullet.destroy();
    });

    this.enemyBullets.getChildren().forEach(bullet => {
      if (bullet.y > height + 20 || bullet.x < -20 || bullet.x > width + 20) bullet.destroy();
    });

    this.enemies.getChildren().forEach(enemy => {
      if (enemy.y > height + 100 && !enemy.getData('isBoss')) enemy.destroy();
    });

    this.meteors.getChildren().forEach(meteor => {
      if (meteor.y > height + 100) meteor.destroy();
    });

    // Cleanup coins
    this.floatingCoins.getChildren().forEach(coin => {
      if (coin.y > height + 50) coin.destroy();
    });

    // Cleanup astronauts and their help text
    this.astronauts.getChildren().forEach(astronaut => {
      const helpText = astronaut.getData('helpText');
      if (helpText && helpText.active) {
        helpText.setPosition(astronaut.x, astronaut.y - 40);
      }
      if (astronaut.y > height + 100) {
        if (helpText) helpText.destroy();
        astronaut.destroy();
      }
    });
  }

  checkWaveCompletion() {
    // Don't check while enemies are still spawning
    if (this.waveSpawning) return;

    const activeEnemies = this.enemies.countActive();

    if (this.isBossWave) {
      if (this.bossDefeated && activeEnemies === 0) {
        this.goToShop();
      }
    } else {
      if (activeEnemies === 0) {
        this.goToShop();
      }
    }
  }

  goToShop() {
    // Prevent multiple triggers
    if (this.waveSpawning) return;
    this.waveSpawning = true;

    soundManager.stopMusic();

    this.wave++;

    // Save player data and go to shop
    const playerData = {
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      coins: this.coins,
      weapon: this.weapon,
      weaponLevel: this.weaponLevel,
      speedLevel: this.speedLevel,
      shieldLevel: this.shieldLevel,
      bombs: this.bombs
    };

    this.time.delayedCall(1000, () => {
      this.scene.start('ShopScene', { playerData });
    });
  }

  endGame() {
    this.gameOver = true;
    this.engineFlame.setVisible(false);
    soundManager.stopMusic();

    this.createExplosion(this.player.x, this.player.y, true);
    this.player.setVisible(false);

    if (this.bossShootTimer) {
      this.bossShootTimer.destroy();
    }

    this.enemies.getChildren().forEach(enemy => {
      enemy.setVelocity(0);
    });

    const highScore = localStorage.getItem('spaceShooterHighScore') || 0;
    if (this.score > highScore) {
      localStorage.setItem('spaceShooterHighScore', this.score);
    }

    // Update achievement stats
    const newAchievements = achievementManager.updateStats({
      totalKills: this.sessionKills,
      highestWave: this.wave,
      bossesDefeated: this.sessionBossKills,
      astronautsRescued: this.astronautsRescued,
      totalCoins: this.sessionCoins,
      highScore: this.score,
      bombsUsed: this.sessionBombsUsed,
      gamesPlayed: 1
    });

    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', {
        score: this.score,
        wave: this.wave,
        isNewHighScore: this.score > highScore,
        newAchievements: newAchievements
      });
    });
  }
}
