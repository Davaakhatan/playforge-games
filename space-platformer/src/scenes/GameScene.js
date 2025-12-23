import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.score = 0;
    this.partsCollected = 0;
    this.totalParts = 0;
    this.lives = 3;
    this.startTime = 0;
    this.gameOver = false;
    this.levelComplete = false;
    this.currentLevel = 1;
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

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });

    // ESC to pause
    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    // Collisions
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.overlap(this.player, this.collectibles, this.collectPart, null, this);
    this.physics.add.overlap(this.player, this.hazards, this.hitHazard, null, this);
    this.physics.add.overlap(this.player, this.exitPortal, this.reachExit, null, this);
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

    // Ground platform
    this.createPlatform(width / 2, height - 30, 'station1', 3, 0.8);

    // Level layout - platforms at various positions
    const platformLayout = [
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
    ];

    platformLayout.forEach(p => {
      this.createPlatform(p.x, p.y, p.type, 1, p.scale);
    });

    // Collectible parts
    const partLocations = [
      { x: 200, y: height - 200 },
      { x: 500, y: height - 300 },
      { x: 800, y: height - 230 },
      { x: 1100, y: height - 350 },
      { x: 300, y: height - 450 },
      { x: 640, y: height - 500 },
      { x: 950, y: height - 450 },
      { x: 150, y: height - 600 },
      { x: 750, y: height - 610 },
      { x: 1050, y: height - 570 },
    ];

    partLocations.forEach((loc, i) => {
      const partNum = (i % 10) + 1;
      const part = this.collectibles.create(loc.x, loc.y, `part${partNum}`);
      part.setScale(0.6);
      part.setTint(0x00ffff);
      part.body.setAllowGravity(false);

      // Floating animation
      this.tweens.add({
        targets: part,
        y: loc.y - 10,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      // Spinning
      this.tweens.add({
        targets: part,
        angle: 360,
        duration: 3000,
        repeat: -1
      });
    });

    this.totalParts = partLocations.length;

    // Hazards (meteors)
    const hazardLocations = [
      { x: 350, y: height - 320, vx: 50 },
      { x: 650, y: height - 380, vx: -40 },
      { x: 550, y: height - 500, vx: 60 },
      { x: 850, y: height - 480, vx: -50 },
    ];

    hazardLocations.forEach((loc, i) => {
      const meteor = this.hazards.create(loc.x, loc.y, `meteor${(i % 4) + 1}`);
      meteor.setScale(0.4);
      meteor.body.setAllowGravity(false);
      meteor.setVelocityX(loc.vx);
      meteor.setBounce(1);
      meteor.setCollideWorldBounds(true);

      // Rotating
      this.tweens.add({
        targets: meteor,
        angle: 360,
        duration: 2000 + i * 500,
        repeat: -1
      });
    });

    // Exit portal (top right)
    this.exitPortal = this.physics.add.staticImage(1150, 100, 'effect15');
    this.exitPortal.setScale(1.2);
    this.exitPortal.setTint(0x00ff00);
    this.exitPortal.setAlpha(0.3); // Inactive until all parts collected

    // Pulsing portal
    this.tweens.add({
      targets: this.exitPortal,
      scale: 1.4,
      duration: 800,
      yoyo: true,
      repeat: -1
    });

    // Platform to reach exit
    this.createPlatform(1150, 160, 'station13', 1, 0.5);
  }

  createPlatform(x, y, texture, count, scale) {
    for (let i = 0; i < count; i++) {
      const platform = this.platforms.create(x + i * 100, y, texture);
      platform.setScale(scale);
      platform.refreshBody();
    }
  }

  createPlayer(width, height) {
    this.player = this.physics.add.sprite(100, height - 100, 'astro1');
    this.player.setScale(0.7);
    this.player.setCollideWorldBounds(true);
    this.player.setBounce(0.1);

    // Player state
    this.player.setData('isJumping', false);
    this.player.setData('canDoubleJump', true);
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
    this.add.text(width / 2, 16, `Level ${this.currentLevel}`, {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#888888'
    }).setOrigin(0.5, 0);
  }

  update() {
    if (this.gameOver || this.levelComplete) return;

    // Update timer
    const elapsed = Date.now() - this.startTime;
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    this.timerText.setText(`Time: ${minutes}:${secs.toString().padStart(2, '0')}`);

    // Player movement
    const speed = 250;
    const jumpPower = -450;

    // Horizontal movement
    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.player.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.player.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
    }

    // Jumping
    const onGround = this.player.body.touching.down;

    if (onGround) {
      this.player.setData('isJumping', false);
      this.player.setData('canDoubleJump', true);
    }

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(this.wasd.up)) {
      if (onGround) {
        this.player.setVelocityY(jumpPower);
        this.player.setData('isJumping', true);
        this.sound.play('jump', { volume: 0.3 });
      } else if (this.player.getData('canDoubleJump')) {
        this.player.setVelocityY(jumpPower * 0.85);
        this.player.setData('canDoubleJump', false);
        this.sound.play('jump', { volume: 0.2 });
      }
    }

    // Check if player fell off
    if (this.player.y > this.cameras.main.height + 50) {
      this.loseLife();
    }
  }

  collectPart(_player, part) {
    part.destroy();
    this.partsCollected++;
    this.partsText.setText(`Parts: ${this.partsCollected}/${this.totalParts}`);
    this.sound.play('collect', { volume: 0.5 });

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
    if (this.player.getData('invincible')) return;

    this.loseLife();
  }

  loseLife() {
    if (this.player.getData('invincible')) return;

    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    this.sound.play('hurt', { volume: 0.5 });

    if (this.lives <= 0) {
      this.endGame(false);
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
    if (this.partsCollected < this.totalParts) return;
    if (this.levelComplete) return;

    this.levelComplete = true;
    this.sound.play('win', { volume: 0.7 });

    const completionTime = Date.now() - this.startTime;

    // Save best time
    const bestTime = localStorage.getItem('platformerHighScore') || Infinity;
    if (completionTime < bestTime) {
      localStorage.setItem('platformerHighScore', completionTime);
    }

    // Victory effect
    this.cameras.main.flash(1000, 0, 255, 100);

    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', {
        won: true,
        time: completionTime,
        parts: this.partsCollected,
        isNewRecord: completionTime < bestTime
      });
    });
  }

  endGame(won) {
    this.gameOver = true;

    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', {
        won: false,
        time: Date.now() - this.startTime,
        parts: this.partsCollected
      });
    });
  }
}
