export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init() {
    this.soulsCollected = 0;
    this.totalSouls = 10;
    this.lives = 3;
    this.canDoubleJump = false;
    this.isInvincible = false;
    this.levelComplete = false;
    this.elapsedMs = 0;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    // Platforms
    this.platforms = this.physics.add.staticGroup();
    this.createLevel();

    // Player
    this.player = this.physics.add.sprite(100, height - 150, 'keeper').setDisplaySize(52, 64).setCollideWorldBounds(true).setBounce(0);
    this.player.body.setSize(this.player.width * 0.76, this.player.height * 0.95);

    // Enemies
    this.enemies = this.physics.add.group();
    this.createEnemies();

    // Collectibles (souls/candles)
    this.souls = this.physics.add.group();
    this.createSouls();

    // Exit portal
    this.exit = this.physics.add.staticImage(width - 100, height - 180, 'crypt').setDisplaySize(84, 92).refreshBody().setAlpha(0.3).setTint(0x888888);

    // Collisions
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);
    this.physics.add.overlap(this.player, this.souls, this.collectSoul, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.player, this.exit, this.reachExit, null, this);

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D', jump: 'SPACE' });

    // UI
    this.createUI();

    // ESC to menu
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createLevel() {
    const { width, height } = this.cameras.main;

    // Ground
    for (let i = 0; i < 20; i++) {
      this.platforms.create(i * 70, height - 40, 'stone-wall').setDisplaySize(70, 32).refreshBody();
    }

    // Platforms
    const platformData = [
      { x: 200, y: height - 180, count: 3 },
      { x: 500, y: height - 280, count: 4 },
      { x: 150, y: height - 380, count: 3 },
      { x: 700, y: height - 180, count: 3 },
      { x: 900, y: height - 320, count: 4 },
      { x: 600, y: height - 450, count: 3 },
      { x: 1000, y: height - 500, count: 3 },
      { x: 300, y: height - 550, count: 2 },
    ];

    platformData.forEach(p => {
      for (let i = 0; i < p.count; i++) {
        const ledge=this.platforms.create(p.x + i * 70, p.y, 'brick-wall').setDisplaySize(70, 32).refreshBody();
        Object.assign(ledge.body.checkCollision,{left:false,right:false,down:false});
      }
    });

    // Decorations
    this.add.image(100, height - 80, 'gravestone').setScale(0.6).setAlpha(0.5);
    this.add.image(400, height - 80, 'lightpost').setScale(0.6).setAlpha(0.5);
    this.add.image(800, height - 80, 'gravestone').setScale(0.6).setAlpha(0.5);
  }

  createEnemies() {
    const { height } = this.cameras.main;

    const enemyData = [
      { x: 350, y: height - 220, type: 'zombie', patrol: 100 },
      { x: 600, y: height - 320, type: 'skeleton', patrol: 120 },
      { x: 950, y: height - 360, type: 'zombie', patrol: 80 },
      { x: 700, y: height - 490, type: 'ghost', patrol: 150 },
    ];

    enemyData.forEach(e => {
      const enemy = this.enemies.create(e.x, e.y, e.type).setScale(0.9);
      enemy.setData('startX', e.x);
      enemy.setData('patrol', e.patrol);
      enemy.setData('direction', 1);
      enemy.setData('type', e.type);
      enemy.setCollideWorldBounds(true);
      enemy.body.setSize(40, 70);

      if (e.type === 'ghost') {
        enemy.setAlpha(0.7);
        enemy.body.setAllowGravity(false);
      }
    });
  }

  createSouls() {
    const { width, height } = this.cameras.main;

    const soulPositions = [
      { x: 250, y: height - 250 }, { x: 550, y: height - 350 },
      { x: 180, y: height - 450 }, { x: 750, y: height - 250 },
      { x: 950, y: height - 390 }, { x: 650, y: height - 520 },
      { x: 1050, y: height - 570 }, { x: 350, y: height - 620 },
      { x: 500, y: height - 130 }, { x: 850, y: height - 130 },
    ];

    soulPositions.forEach((pos, i) => {
      const soul = this.souls.create(pos.x, pos.y, 'candle').setDisplaySize(32, 38);
      soul.body.setAllowGravity(false);
      this.tweens.add({ targets: soul, y: pos.y - 10, duration: 800 + i * 50, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });

    this.totalSouls = soulPositions.length;
  }

  createUI() {
    this.soulsText = this.add.text(20, 20, `Souls: 0/${this.totalSouls}`, { fontSize: '24px', color: '#00ffff' });
    this.livesText = this.add.text(20, 55, `Lives: ${this.lives}`, { fontSize: '24px', color: '#ff6666' });
    this.timerText = this.add.text(this.cameras.main.width - 20, 20, 'Time: 0s', { fontSize: '24px', color: '#ffcc00' }).setOrigin(1, 0);
  }

  update(time, delta) {
    if (!this.levelComplete) this.elapsedMs += delta;
    if (this.levelComplete) return;

    // Timer
    const elapsed = Math.floor(this.elapsedMs / 1000);
    this.timerText.setText(`Time: ${elapsed}s`);

    // Player movement
    const speed = 250;
    const onGround = this.player.body.touching.down || this.player.body.blocked.down;
    if(onGround)this.canDoubleJump=true;

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.player.setVelocityX(-speed);
      this.player.setFlipX(true);
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.player.setVelocityX(speed);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
    }

    // Jump
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
                        Phaser.Input.Keyboard.JustDown(this.wasd.up) ||
                        Phaser.Input.Keyboard.JustDown(this.wasd.jump);

    if (jumpPressed) {
      if (onGround) {
        this.player.setVelocityY(-450);
        this.canDoubleJump = true;
      } else if (this.canDoubleJump) {
        this.player.setVelocityY(-400);
        this.canDoubleJump = false;
      }
    }

    // Enemy patrol
    this.enemies.getChildren().forEach(enemy => {
      const startX = enemy.getData('startX');
      const patrol = enemy.getData('patrol');
      let dir = enemy.getData('direction');

      if (enemy.getData('type') === 'ghost') {
        enemy.y = this.cameras.main.height - 490 + Math.sin(time / 500) * 16;
      }

      enemy.x += dir * 90 * delta/1000;
      if (enemy.x > startX + patrol || enemy.x < startX - patrol) {
        dir *= -1;
        enemy.setData('direction', dir);
        enemy.setFlipX(dir < 0);
      }
    });

    // Fall death
    if (this.player.y > this.cameras.main.height) {
      this.loseLife();
    }
  }

  collectSoul(player, soul) {
    if (!soul.body?.enable || this.levelComplete) return;
    soul.body.enable=false;
    this.tweens.add({ targets: soul, scale: 1, alpha: 0, y: soul.y - 50, duration: 200, onComplete: () => soul.destroy() });
    this.soulsCollected++;
    this.soulsText.setText(`Souls: ${this.soulsCollected}/${this.totalSouls}`);

    if (this.soulsCollected >= this.totalSouls) {
      this.unlockExit();
    }
  }

  unlockExit() {
    this.exit.setAlpha(1).setTint(0x00ff00);
    this.tweens.add({ targets: this.exit, alpha: 0.6, duration: 500, yoyo: true, repeat: -1 });
    this.add.text(this.cameras.main.width / 2, 100, 'EXIT UNLOCKED!', { fontSize: '32px', color: '#00ff00', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
  }

  hitEnemy(player, enemy) {
    if (this.isInvincible || this.levelComplete || this.lives <= 0) return;
    this.loseLife();
  }

  loseLife() {
    if (this.isInvincible || this.levelComplete || this.lives <= 0) return;
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    this.cameras.main.shake(200, 0.02);

    if (this.lives <= 0) {
      this.scene.start('GameOverScene', { win: false, souls: this.soulsCollected, time: Math.floor(this.elapsedMs / 1000) });
      return;
    }

    // Respawn
    this.isInvincible = true;
    this.player.setPosition(100, this.cameras.main.height - 150).setVelocity(0);
    this.canDoubleJump = false;
    this.player.setTint(0xff0000);
    this.time.delayedCall(2000, () => { this.isInvincible = false; this.player.clearTint(); });
  }

  reachExit() {
    if (this.soulsCollected < this.totalSouls || this.levelComplete) return;
    this.levelComplete = true;
    const time = Math.floor(this.elapsedMs / 1000);

    const best = localStorage.getItem('platformerHighScore') || 9999;
    if (time < best) localStorage.setItem('platformerHighScore', time);

    this.cameras.main.flash(500, 0, 255, 0);
    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', { win: true, souls: this.soulsCollected, time, newRecord: time < best });
    });
  }
}
