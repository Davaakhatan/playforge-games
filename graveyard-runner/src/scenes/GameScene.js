export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.score = 0;
    this.gameSpeed = 300;
    this.isGameOver = false;
    this.isJumping = false;
    this.currentLane = 1; // 0=top, 1=middle, 2=bottom
    this.lanes = [250, 400, 550];
    this.spawnTimer = 0;
    this.speedTimer = 0;
    this.collectibles = 0;
  }

  create() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background layers
    this.createBackground();

    // Ground lanes
    this.createLanes();

    // Player
    this.createPlayer();

    // Groups
    this.obstacles = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.enemies = this.physics.add.group();

    // Collisions
    this.physics.add.overlap(this.player, this.obstacles, this.hitObstacle, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.collectPickup, null, this);

    // UI
    this.createUI();

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      jump: Phaser.Input.Keyboard.KeyCodes.SPACE
    });

    // Spawn initial objects
    this.time.addEvent({
      delay: 1500,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true
    });

    this.time.addEvent({
      delay: 2500,
      callback: this.spawnPickup,
      callbackScope: this,
      loop: true
    });

    this.time.addEvent({
      delay: 4000,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });

    // Speed increase
    this.time.addEvent({
      delay: 5000,
      callback: () => {
        if (!this.isGameOver) {
          this.gameSpeed += 20;
        }
      },
      callbackScope: this,
      loop: true
    });
  }

  createBackground() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Sky gradient
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1);
    bg.fillRect(0, 0, width, height);

    // Scrolling background trees (far)
    this.bgTrees = this.add.tileSprite(width / 2, 150, width, 200, 'pine')
      .setAlpha(0.2).setScale(0.5);

    // Scrolling fence (mid)
    this.bgFence = this.add.tileSprite(width / 2, 180, width, 100, 'fence')
      .setAlpha(0.3).setScale(0.4);
  }

  createLanes() {
    const width = this.cameras.main.width;

    // Lane backgrounds
    const laneGraphics = this.add.graphics();
    laneGraphics.fillStyle(0x3d3d3d, 0.5);

    this.lanes.forEach((y, i) => {
      laneGraphics.fillRect(0, y - 40, width, 80);

      // Lane dividers
      if (i < 2) {
        laneGraphics.lineStyle(2, 0x555555, 0.5);
        laneGraphics.lineBetween(0, y + 40, width, y + 40);
      }
    });

    // Ground line
    laneGraphics.fillStyle(0x2d2d2d, 1);
    laneGraphics.fillRect(0, 600, width, 120);
  }

  createPlayer() {
    this.player = this.physics.add.sprite(150, this.lanes[this.currentLane], 'keeper');
    this.player.setScale(1.2);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(40, 80);

    // Running animation (bobbing)
    this.tweens.add({
      targets: this.player,
      scaleY: 1.15,
      duration: 150,
      yoyo: true,
      repeat: -1
    });
  }

  createUI() {
    // Score (distance)
    this.scoreText = this.add.text(20, 20, 'Distance: 0m', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });

    // Collectibles
    this.collectText = this.add.text(20, 55, 'Pumpkins: 0', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ff6600'
    });

    // Speed indicator
    this.speedText = this.add.text(this.cameras.main.width - 20, 20, 'Speed: 1x', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#00ffff'
    }).setOrigin(1, 0);
  }

  update(time, delta) {
    if (this.isGameOver) return;

    // Update score
    this.score += delta * 0.01 * (this.gameSpeed / 300);
    this.scoreText.setText(`Distance: ${Math.floor(this.score)}m`);
    this.speedText.setText(`Speed: ${(this.gameSpeed / 300).toFixed(1)}x`);

    // Parallax scrolling
    this.bgTrees.tilePositionX += this.gameSpeed * 0.001 * delta;
    this.bgFence.tilePositionX += this.gameSpeed * 0.002 * delta;

    // Input handling
    this.handleInput();

    // Move obstacles, pickups, enemies
    this.moveObjects(this.obstacles, delta);
    this.moveObjects(this.pickups, delta);
    this.moveObjects(this.enemies, delta);

    // Clean up off-screen objects
    this.cleanupObjects();
  }

  handleInput() {
    const upPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
                      Phaser.Input.Keyboard.JustDown(this.wasd.up);
    const downPressed = Phaser.Input.Keyboard.JustDown(this.cursors.down) ||
                        Phaser.Input.Keyboard.JustDown(this.wasd.down);
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
                        Phaser.Input.Keyboard.JustDown(this.wasd.jump);

    if (upPressed && this.currentLane > 0 && !this.isJumping) {
      this.changeLane(-1);
    }
    if (downPressed && this.currentLane < 2 && !this.isJumping) {
      this.changeLane(1);
    }
    if (jumpPressed && !this.isJumping) {
      this.jump();
    }
  }

  changeLane(direction) {
    this.currentLane += direction;
    this.tweens.add({
      targets: this.player,
      y: this.lanes[this.currentLane],
      duration: 200,
      ease: 'Power2'
    });
  }

  jump() {
    this.isJumping = true;
    const startY = this.player.y;

    this.tweens.add({
      targets: this.player,
      y: startY - 100,
      scaleX: 1.3,
      duration: 250,
      ease: 'Power2.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.player,
          y: this.lanes[this.currentLane],
          scaleX: 1.2,
          duration: 250,
          ease: 'Power2.easeIn',
          onComplete: () => {
            this.isJumping = false;
          }
        });
      }
    });
  }

  spawnObstacle() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const obstacleTypes = ['gravestone-cross', 'gravestone-round', 'gravestone-broken', 'coffin', 'rocks'];
    const type = Phaser.Math.RND.pick(obstacleTypes);

    const obstacle = this.obstacles.create(this.cameras.main.width + 100, this.lanes[lane], type);
    obstacle.setScale(0.8);
    obstacle.body.setSize(50, 60);
    obstacle.setData('canJump', true); // Can be jumped over
  }

  spawnPickup() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const pickupTypes = ['pumpkin', 'pumpkin-carved', 'candle', 'lantern'];
    const type = Phaser.Math.RND.pick(pickupTypes);
    const points = type.includes('pumpkin') ? 10 : 5;

    const pickup = this.pickups.create(this.cameras.main.width + 100, this.lanes[lane] - 20, type);
    pickup.setScale(0.7);
    pickup.setData('points', points);

    // Floating animation
    this.tweens.add({
      targets: pickup,
      y: pickup.y - 15,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  spawnEnemy() {
    if (this.isGameOver) return;

    const lane = Phaser.Math.Between(0, 2);
    const enemyTypes = ['zombie', 'skeleton', 'ghost'];
    const type = Phaser.Math.RND.pick(enemyTypes);

    const enemy = this.enemies.create(this.cameras.main.width + 100, this.lanes[lane], type);
    enemy.setScale(1);
    enemy.body.setSize(40, 70);
    enemy.setData('type', type);

    // Ghost floats
    if (type === 'ghost') {
      enemy.setAlpha(0.7);
      this.tweens.add({
        targets: enemy,
        y: enemy.y - 30,
        alpha: 0.9,
        duration: 800,
        yoyo: true,
        repeat: -1
      });
    }
  }

  moveObjects(group, delta) {
    group.getChildren().forEach(obj => {
      obj.x -= this.gameSpeed * delta * 0.001;
    });
  }

  cleanupObjects() {
    [this.obstacles, this.pickups, this.enemies].forEach(group => {
      group.getChildren().forEach(obj => {
        if (obj.x < -100) {
          obj.destroy();
        }
      });
    });
  }

  hitObstacle(player, obstacle) {
    if (this.isJumping && obstacle.getData('canJump')) {
      // Jumped over obstacle - bonus points
      this.score += 5;
      return;
    }
    this.gameOver();
  }

  hitEnemy(player, enemy) {
    if (this.isJumping) {
      // Jumped over enemy - destroy and bonus
      enemy.destroy();
      this.score += 15;
      return;
    }
    this.gameOver();
  }

  collectPickup(player, pickup) {
    const points = pickup.getData('points') || 10;
    this.collectibles++;
    this.score += points;
    this.collectText.setText(`Pumpkins: ${this.collectibles}`);

    // Collection effect
    this.tweens.add({
      targets: pickup,
      scale: 1.5,
      alpha: 0,
      y: pickup.y - 50,
      duration: 200,
      onComplete: () => pickup.destroy()
    });
  }

  gameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;

    // Flash effect
    this.cameras.main.flash(500, 255, 0, 0);
    this.cameras.main.shake(300, 0.02);

    // Stop player
    this.player.setTint(0xff0000);

    // Save high score
    const highScore = localStorage.getItem('runnerHighScore') || 0;
    const finalScore = Math.floor(this.score);
    if (finalScore > highScore) {
      localStorage.setItem('runnerHighScore', finalScore);
    }

    // Transition to game over
    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', {
        score: finalScore,
        collectibles: this.collectibles,
        isNewHighScore: finalScore > highScore
      });
    });
  }
}
