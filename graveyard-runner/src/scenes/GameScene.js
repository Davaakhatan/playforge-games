export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.score = 0;
    this.gameSpeed = 300;
    this.baseGameSpeed = 300;
    this.isGameOver = false;
    this.isJumping = false;
    this.isSliding = false;
    this.currentLane = 1;
    this.lanes = [250, 400, 550];
    this.collectibles = 0;

    // Combo system
    this.combo = 0;
    this.comboTimer = 0;
    this.comboMultiplier = 1;
    this.maxCombo = 0;

    // Power-ups
    this.hasShield = false;
    this.hasMagnet = false;
    this.hasSlowMo = false;
    this.hasDoubleScore = false;
    this.shieldTimer = 0;
    this.magnetTimer = 0;
    this.slowMoTimer = 0;
    this.doubleScoreTimer = 0;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background layers
    this.createBackground();

    // Fog effect
    this.createFog();

    // Ground lanes
    this.createLanes();

    // Player
    this.createPlayer();

    // Particle emitters
    this.createParticles();

    // Groups
    this.obstacles = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.enemies = this.physics.add.group();
    this.powerups = this.physics.add.group();

    // Collisions
    this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.collectPickup, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);

    // UI
    this.createUI();

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      jump: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    // Spawners
    this.time.addEvent({ delay: 1200, callback: this.spawnObstacle, callbackScope: this, loop: true });
    this.time.addEvent({ delay: 800, callback: this.spawnPickup, callbackScope: this, loop: true });
    this.time.addEvent({ delay: 3500, callback: this.spawnEnemy, callbackScope: this, loop: true });
    this.time.addEvent({ delay: 8000, callback: this.spawnPowerup, callbackScope: this, loop: true });

    // Speed increase
    this.time.addEvent({
      delay: 5000,
      callback: () => {
        if (!this.isGameOver) {
          this.baseGameSpeed += 15;
        }
      },
      callbackScope: this,
      loop: true
    });

    // Dust particles while running
    this.time.addEvent({
      delay: 100,
      callback: () => {
        if (!this.isGameOver && !this.isJumping) {
          this.dustEmitter.explode(2, this.player.x - 20, this.player.y + 40);
        }
      },
      callbackScope: this,
      loop: true
    });

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createBackground() {
    const { width, height } = this.cameras.main;

    // Animated gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0a0a1e, 0x0a0a1e, 0x1a0a2e, 0x1a0a2e, 1);
    bg.fillRect(0, 0, width, height);

    // Moon
    this.add.circle(width - 150, 100, 50, 0xffffcc, 0.8);
    this.add.circle(width - 140, 95, 15, 0x0a0a1e, 1); // Crater effect

    // Stars
    for (let i = 0; i < 50; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, 200),
        Phaser.Math.Between(1, 3),
        0xffffff,
        Phaser.Math.FloatBetween(0.3, 1)
      );
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(500, 2000),
        yoyo: true,
        repeat: -1
      });
    }

    // Parallax layers
    this.bgTrees = this.add.tileSprite(width / 2, 150, width, 200, 'pine').setAlpha(0.15).setScale(0.6);
    this.bgFence = this.add.tileSprite(width / 2, 190, width, 100, 'fence').setAlpha(0.25).setScale(0.5);
  }

  createFog() {
    const { width, height } = this.cameras.main;

    // Moving fog layers
    this.fog1 = this.add.graphics();
    this.fog1.fillStyle(0x666688, 0.1);
    this.fog1.fillRect(0, 200, width, 100);

    this.fog2 = this.add.graphics();
    this.fog2.fillStyle(0x666688, 0.05);
    this.fog2.fillRect(0, 500, width, 150);
  }

  createLanes() {
    const { width } = this.cameras.main;

    const laneGraphics = this.add.graphics();

    // Lane backgrounds with gradient effect
    this.lanes.forEach((y, i) => {
      laneGraphics.fillStyle(0x2a2a3a, 0.6);
      laneGraphics.fillRect(0, y - 45, width, 90);

      // Lane glow
      laneGraphics.lineStyle(2, 0x4a4a6a, 0.3);
      laneGraphics.lineBetween(0, y - 45, width, y - 45);
      laneGraphics.lineBetween(0, y + 45, width, y + 45);
    });

    // Ground
    laneGraphics.fillStyle(0x1a1a2a, 1);
    laneGraphics.fillRect(0, 610, width, 110);
  }

  createPlayer() {
    this.player = this.physics.add.sprite(150, this.lanes[this.currentLane], 'keeper');
    this.player.setScale(1.2);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(40, 80);
    this.player.setDepth(10);

    // Running animation
    this.runTween = this.tweens.add({
      targets: this.player,
      scaleY: 1.15,
      duration: 120,
      yoyo: true,
      repeat: -1
    });

    // Shield visual (hidden initially)
    this.shieldVisual = this.add.circle(this.player.x, this.player.y, 50, 0x00ffff, 0.3);
    this.shieldVisual.setVisible(false);
    this.shieldVisual.setDepth(9);
  }

  createParticles() {
    // Dust particles
    this.dustEmitter = this.add.particles(0, 0, 'candle', {
      scale: { start: 0.1, end: 0 },
      alpha: { start: 0.5, end: 0 },
      speed: { min: 10, max: 30 },
      lifespan: 300,
      gravityY: -50,
      tint: 0x8b7355
    });

    // Sparkle particles for pickups
    this.sparkleEmitter = this.add.particles(0, 0, 'candle', {
      scale: { start: 0.3, end: 0 },
      alpha: { start: 1, end: 0 },
      speed: { min: 50, max: 150 },
      lifespan: 500,
      gravityY: 100,
      tint: 0xffcc00,
      emitting: false
    });

    // Power-up collect particles
    this.powerupEmitter = this.add.particles(0, 0, 'candle', {
      scale: { start: 0.5, end: 0 },
      alpha: { start: 1, end: 0 },
      speed: { min: 100, max: 200 },
      lifespan: 600,
      emitting: false
    });
  }

  createUI() {
    const { width } = this.cameras.main;

    // Score with shadow
    this.add.text(22, 22, '', { fontSize: '28px', color: '#000000' });
    this.scoreText = this.add.text(20, 20, 'Distance: 0m', {
      fontSize: '28px',
      fontFamily: 'Arial Black',
      color: '#ffffff'
    });

    // Combo display
    this.comboText = this.add.text(width / 2, 80, '', {
      fontSize: '36px',
      fontFamily: 'Arial Black',
      color: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setAlpha(0);

    // Multiplier
    this.multiplierText = this.add.text(20, 55, 'x1', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });

    // Collectibles
    this.collectText = this.add.text(20, 85, 'Pumpkins: 0', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ff6600'
    });

    // Speed indicator
    this.speedText = this.add.text(width - 20, 20, 'Speed: 1.0x', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#00ffff'
    }).setOrigin(1, 0);

    // Power-up indicators
    this.powerupIcons = this.add.container(width - 20, 60);
    this.shieldIcon = this.add.text(0, 0, '🛡️', { fontSize: '24px' }).setOrigin(1, 0).setAlpha(0);
    this.magnetIcon = this.add.text(0, 30, '🧲', { fontSize: '24px' }).setOrigin(1, 0).setAlpha(0);
    this.slowIcon = this.add.text(0, 60, '⏱️', { fontSize: '24px' }).setOrigin(1, 0).setAlpha(0);
    this.doubleIcon = this.add.text(0, 90, '2️⃣', { fontSize: '24px' }).setOrigin(1, 0).setAlpha(0);
    this.powerupIcons.add([this.shieldIcon, this.magnetIcon, this.slowIcon, this.doubleIcon]);

    // Controls hint
    this.add.text(width / 2, this.cameras.main.height - 20, 'UP/DOWN: Lane | SPACE: Jump | DOWN (hold): Slide', {
      fontSize: '14px',
      color: '#666666'
    }).setOrigin(0.5);
  }

  update(time, delta) {
    if (this.isGameOver) return;

    // Apply slow-mo effect
    this.gameSpeed = this.hasSlowMo ? this.baseGameSpeed * 0.5 : this.baseGameSpeed;

    // Update score
    const scoreMultiplier = this.hasDoubleScore ? 2 : 1;
    this.score += delta * 0.01 * (this.gameSpeed / 300) * this.comboMultiplier * scoreMultiplier;
    this.scoreText.setText(`Distance: ${Math.floor(this.score)}m`);
    this.speedText.setText(`Speed: ${(this.gameSpeed / 300).toFixed(1)}x`);

    // Update combo timer
    if (this.combo > 0) {
      this.comboTimer -= delta;
      if (this.comboTimer <= 0) {
        this.resetCombo();
      }
    }

    // Update power-up timers
    this.updatePowerups(delta);

    // Parallax scrolling
    const scrollSpeed = this.gameSpeed * delta * 0.001;
    this.bgTrees.tilePositionX += scrollSpeed * 0.3;
    this.bgFence.tilePositionX += scrollSpeed * 0.6;

    // Update shield position
    if (this.hasShield) {
      this.shieldVisual.setPosition(this.player.x, this.player.y);
    }

    // Magnet effect
    if (this.hasMagnet) {
      this.attractPickups(delta);
    }

    // Input handling
    this.handleInput();

    // Move objects
    this.moveObjects(this.obstacles, delta);
    this.moveObjects(this.pickups, delta);
    this.moveObjects(this.enemies, delta);
    this.moveObjects(this.powerups, delta);

    // Cleanup
    this.cleanupObjects();
  }

  handleInput() {
    const upJustPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.wasd.up);
    const downJustPressed = Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.wasd.down);
    const downHeld = this.cursors.down.isDown || this.wasd.down.isDown;
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.space) || Phaser.Input.Keyboard.JustDown(this.wasd.jump);

    // Lane change (up)
    if (upJustPressed && this.currentLane > 0 && !this.isJumping && !this.isSliding) {
      this.changeLane(-1);
    }

    // Lane change (down) or slide
    if (downJustPressed && !this.isJumping && !this.isSliding) {
      if (this.currentLane < 2) {
        this.changeLane(1);
      }
    }

    // Slide (hold down)
    if (downHeld && !this.isJumping && !this.isSliding && this.currentLane === 2) {
      this.startSlide();
    }

    // End slide when key released
    if (!downHeld && this.isSliding) {
      this.endSlide();
    }

    // Jump
    if (jumpPressed && !this.isJumping && !this.isSliding) {
      this.jump();
    }
  }

  changeLane(direction) {
    this.currentLane += direction;
    this.tweens.add({
      targets: this.player,
      y: this.lanes[this.currentLane],
      duration: 150,
      ease: 'Power2'
    });
  }

  jump() {
    this.isJumping = true;
    const startY = this.player.y;

    // Jump up
    this.tweens.add({
      targets: this.player,
      y: startY - 120,
      scaleX: 1.1,
      scaleY: 1.3,
      duration: 200,
      ease: 'Power2.easeOut',
      onComplete: () => {
        // Fall down
        this.tweens.add({
          targets: this.player,
          y: this.lanes[this.currentLane],
          scaleX: 1.2,
          scaleY: 1.2,
          duration: 200,
          ease: 'Power2.easeIn',
          onComplete: () => {
            this.isJumping = false;
            // Land dust
            this.dustEmitter.explode(5, this.player.x, this.player.y + 40);
            this.cameras.main.shake(50, 0.005);
          }
        });
      }
    });
  }

  startSlide() {
    this.isSliding = true;
    this.player.body.setSize(40, 40);
    this.player.setScale(1.4, 0.6);

    // Slide dust trail
    this.dustEmitter.explode(8, this.player.x - 20, this.player.y + 20);
  }

  endSlide() {
    this.isSliding = false;
    this.player.body.setSize(40, 80);
    this.tweens.add({
      targets: this.player,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 100
    });
  }

  spawnObstacle() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const obstacleTypes = ['gravestone-cross', 'gravestone-round', 'gravestone-broken', 'coffin', 'rocks'];
    const type = Phaser.Math.RND.pick(obstacleTypes);
    const isHigh = Phaser.Math.Between(0, 100) < 30; // 30% chance of high obstacle

    const obstacle = this.obstacles.create(this.cameras.main.width + 100, this.lanes[lane], type);
    obstacle.setScale(isHigh ? 1 : 0.7);
    obstacle.body.setSize(50, isHigh ? 80 : 50);
    obstacle.setData('canJump', true);
    obstacle.setData('isHigh', isHigh);
    obstacle.setData('canSlide', isHigh); // Can slide under high obstacles

    if (isHigh) {
      obstacle.setTint(0xcccccc); // Slightly different color for high obstacles
    }
  }

  spawnPickup() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const pickupTypes = ['pumpkin', 'pumpkin-carved', 'candle', 'lantern'];
    const type = Phaser.Math.RND.pick(pickupTypes);
    const points = type.includes('pumpkin') ? 15 : 8;

    const pickup = this.pickups.create(this.cameras.main.width + 100, this.lanes[lane] - 20, type);
    pickup.setScale(0.6);
    pickup.setData('points', points);
    pickup.setData('baseY', pickup.y);

    // Floating + rotating animation
    this.tweens.add({
      targets: pickup,
      y: pickup.y - 15,
      angle: 10,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Glow effect
    pickup.setTint(0xffffcc);
  }

  spawnEnemy() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const enemyTypes = ['zombie', 'skeleton', 'ghost'];
    const type = Phaser.Math.RND.pick(enemyTypes);

    const enemy = this.enemies.create(this.cameras.main.width + 100, this.lanes[lane], type);
    enemy.setScale(0.9);
    enemy.body.setSize(40, 70);
    enemy.setData('type', type);

    if (type === 'ghost') {
      enemy.setAlpha(0.6);
      this.tweens.add({
        targets: enemy,
        y: enemy.y - 40,
        alpha: 0.9,
        duration: 600,
        yoyo: true,
        repeat: -1
      });
    } else {
      // Walking animation for zombies/skeletons
      this.tweens.add({
        targets: enemy,
        scaleY: 0.85,
        duration: 200,
        yoyo: true,
        repeat: -1
      });
    }
  }

  spawnPowerup() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const powerupTypes = ['shield', 'magnet', 'slowmo', 'double'];
    const type = Phaser.Math.RND.pick(powerupTypes);
    const colors = { shield: 0x00ffff, magnet: 0xff00ff, slowmo: 0x00ff00, double: 0xffff00 };

    const powerup = this.add.circle(this.cameras.main.width + 100, this.lanes[lane] - 30, 25, colors[type], 0.8);
    this.physics.add.existing(powerup);
    powerup.setData('type', type);
    this.powerups.add(powerup);

    // Pulsing glow
    this.tweens.add({
      targets: powerup,
      scale: 1.3,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1
    });

    // Icon inside
    const icons = { shield: '🛡️', magnet: '🧲', slowmo: '⏱️', double: '2X' };
    const icon = this.add.text(powerup.x, powerup.y, icons[type], { fontSize: '20px' }).setOrigin(0.5);
    powerup.setData('icon', icon);
  }

  moveObjects(group, delta) {
    const speed = this.gameSpeed * delta * 0.001;
    [...group.getChildren()].forEach(obj => {
      obj.x -= speed;
      // Move icon with powerup
      const icon = obj.getData?.('icon');
      if (icon) icon.x = obj.x;
    });
  }

  cleanupObjects() {
    [this.obstacles, this.pickups, this.enemies, this.powerups].forEach(group => {
      [...group.getChildren()].forEach(obj => {
        if (obj.x < -100) {
          const icon = obj.getData?.('icon');
          if (icon) icon.destroy();
          obj.destroy();
        }
      });
    });
  }

  attractPickups(delta) {
    const magnetRange = 200;
    this.pickups.getChildren().forEach(pickup => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, pickup.x, pickup.y);
      if (dist < magnetRange) {
        const angle = Phaser.Math.Angle.Between(pickup.x, pickup.y, this.player.x, this.player.y);
        pickup.x += Math.cos(angle) * Math.min(dist, delta * 0.3);
        pickup.y += Math.sin(angle) * Math.min(dist, delta * 0.3);
      }
    });
  }

  hitObstacle(player, obstacle) {
    // Shield protection
    if (this.hasShield) {
      this.removeShield();
      obstacle.destroy();
      this.cameras.main.shake(100, 0.01);
      return;
    }

    // Jumped over
    if (this.isJumping && obstacle.getData('canJump')) {
      this.addScore(10);
      this.showFloatingText('+10 JUMP!', obstacle.x, obstacle.y - 50, '#00ff00');
      return;
    }

    // Slid under high obstacle
    if (this.isSliding && obstacle.getData('canSlide')) {
      this.addScore(15);
      this.showFloatingText('+15 SLIDE!', obstacle.x, obstacle.y - 50, '#00ffff');
      return;
    }

    this.gameOver();
  }

  hitEnemy(player, enemy) {
    // Shield protection
    if (this.hasShield) {
      this.removeShield();
      enemy.destroy();
      this.addScore(20);
      this.cameras.main.shake(100, 0.01);
      return;
    }

    if (this.isJumping) {
      this.sparkleEmitter.explode(10, enemy.x, enemy.y);
      enemy.destroy();
      this.addScore(25);
      this.addCombo();
      this.showFloatingText('+25 STOMP!', enemy.x, enemy.y - 50, '#ff00ff');
      return;
    }

    this.gameOver();
  }

  collectPickup(player, pickup) {
    if(!pickup.body?.enable)return;
    pickup.body.enable=false;
    const points = pickup.getData('points') || 10;
    const multipliedPoints = points * this.comboMultiplier * (this.hasDoubleScore ? 2 : 1);

    this.collectibles++;
    this.addScore(multipliedPoints);
    this.addCombo();
    this.collectText.setText(`Pumpkins: ${this.collectibles}`);

    // Particles
    this.sparkleEmitter.explode(8, pickup.x, pickup.y);

    // Floating score text
    this.showFloatingText(`+${Math.floor(multipliedPoints)}`, pickup.x, pickup.y - 30, '#ffcc00');

    // Collection animation
    this.tweens.add({
      targets: pickup,
      scale: 1.5,
      alpha: 0,
      y: pickup.y - 60,
      duration: 200,
      onComplete: () => pickup.destroy()
    });
  }

  collectPowerup(player, powerup) {
    if(!powerup.body?.enable)return;
    powerup.body.enable=false;
    const type = powerup.getData('type');
    const icon = powerup.getData('icon');
    if (icon) icon.destroy();

    // Particles
    this.powerupEmitter.setParticleTint(powerup.fillColor);
    this.powerupEmitter.explode(15, powerup.x, powerup.y);

    // Apply power-up
    switch (type) {
      case 'shield':
        this.activateShield();
        break;
      case 'magnet':
        this.activateMagnet();
        break;
      case 'slowmo':
        this.activateSlowMo();
        break;
      case 'double':
        this.activateDoubleScore();
        break;
    }

    this.showFloatingText(type.toUpperCase() + '!', powerup.x, powerup.y - 50, '#ffffff');
    this.cameras.main.flash(200, 255, 255, 255, false);
    powerup.destroy();
  }

  activateShield() {
    this.hasShield = true;
    this.shieldTimer = 8000;
    this.shieldVisual.setVisible(true);
    this.shieldIcon.setAlpha(1);

    this.tweens.add({
      targets: this.shieldVisual,
      scale: 1.2,
      alpha: 0.5,
      duration: 500,
      yoyo: true,
      repeat: -1
    });
  }

  removeShield() {
    this.hasShield = false;
    this.shieldVisual.setVisible(false);
    this.shieldIcon.setAlpha(0);
    this.cameras.main.flash(200, 0, 255, 255, false);
  }

  activateMagnet() {
    this.hasMagnet = true;
    this.magnetTimer = 10000;
    this.magnetIcon.setAlpha(1);
    this.player.setTint(0xff00ff);
  }

  activateSlowMo() {
    this.hasSlowMo = true;
    this.slowMoTimer = 6000;
    this.slowIcon.setAlpha(1);
    this.cameras.main.setZoom(1.05);
  }

  activateDoubleScore() {
    this.hasDoubleScore = true;
    this.doubleScoreTimer = 12000;
    this.doubleIcon.setAlpha(1);
  }

  updatePowerups(delta) {
    if (this.hasShield) {
      this.shieldTimer -= delta;
      if (this.shieldTimer <= 0) this.removeShield();
    }
    if (this.hasMagnet) {
      this.magnetTimer -= delta;
      if (this.magnetTimer <= 0) {
        this.hasMagnet = false;
        this.magnetIcon.setAlpha(0);
        this.player.clearTint();
      }
    }
    if (this.hasSlowMo) {
      this.slowMoTimer -= delta;
      if (this.slowMoTimer <= 0) {
        this.hasSlowMo = false;
        this.slowIcon.setAlpha(0);
        this.cameras.main.setZoom(1);
      }
    }
    if (this.hasDoubleScore) {
      this.doubleScoreTimer -= delta;
      if (this.doubleScoreTimer <= 0) {
        this.hasDoubleScore = false;
        this.doubleIcon.setAlpha(0);
      }
    }
  }

  addScore(points) {
    this.score += points;
  }

  addCombo() {
    this.combo++;
    this.comboTimer = 2000; // 2 seconds to maintain combo
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    // Update multiplier
    if (this.combo >= 20) this.comboMultiplier = 4;
    else if (this.combo >= 10) this.comboMultiplier = 3;
    else if (this.combo >= 5) this.comboMultiplier = 2;
    else this.comboMultiplier = 1;

    this.multiplierText.setText(`x${this.comboMultiplier}`);
    this.multiplierText.setColor(this.comboMultiplier > 1 ? '#ffcc00' : '#00ff00');

    // Show combo
    this.comboText.setText(`${this.combo} COMBO!`);
    this.comboText.setAlpha(1);
    this.comboText.setScale(1.5);
    this.tweens.add({
      targets: this.comboText,
      scale: 1,
      duration: 200
    });

    // Screen effect for big combos
    if (this.combo % 10 === 0) {
      this.cameras.main.flash(100, 255, 200, 0, false);
    }
  }

  resetCombo() {
    if (this.combo >= 5) {
      this.showFloatingText(`${this.combo}x COMBO ENDED`, this.cameras.main.width / 2, 150, '#ff6666');
    }
    this.combo = 0;
    this.comboMultiplier = 1;
    this.multiplierText.setText('x1').setColor('#00ff00');
    this.tweens.add({
      targets: this.comboText,
      alpha: 0,
      duration: 300
    });
  }

  showFloatingText(text, x, y, color) {
    const floatText = this.add.text(x, y, text, {
      fontSize: '24px',
      fontFamily: 'Arial Black',
      color: color,
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: floatText,
      y: y - 80,
      alpha: 0,
      scale: 1.5,
      duration: 800,
      onComplete: () => floatText.destroy()
    });
  }

  gameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;

    // Effects
    this.cameras.main.flash(500, 255, 0, 0);
    this.cameras.main.shake(500, 0.03);
    this.cameras.main.setZoom(1);

    // Stop player
    this.player.setTint(0xff0000);
    if (this.runTween) this.runTween.stop();

    // Save high score
    const highScore = localStorage.getItem('runnerHighScore') || 0;
    const finalScore = Math.floor(this.score);
    if (finalScore > highScore) {
      localStorage.setItem('runnerHighScore', finalScore);
    }

    // Transition
    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', {
        score: finalScore,
        collectibles: this.collectibles,
        maxCombo: this.maxCombo,
        isNewHighScore: finalScore > highScore
      });
    });
  }
}
