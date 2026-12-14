export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init() {
    this.score = 0;
    this.wave = 1;
    this.kills = 0;
    this.killsForWave = 5;
    this.playerHealth = 100;
    this.isGameOver = false;
    this.lastFired = 0;
    this.fireRate = 200;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    // Obstacles (cover)
    this.obstacles = this.physics.add.staticGroup();
    this.createObstacles();

    // Player
    this.player = this.physics.add.sprite(width/2, height/2, 'keeper').setDisplaySize(56,64).setCollideWorldBounds(true).setDepth(10);
    this.player.body.setSize(this.player.width * 0.8, this.player.height * 0.9);

    // Bullets
    this.bullets = this.physics.add.group({ defaultKey: 'candle', maxSize: 50 });

    // Enemies
    this.enemies = this.physics.add.group();

    // Pickups
    this.pickups = this.physics.add.group();

    // Collisions
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.enemies, this.obstacles);
    this.physics.add.overlap(this.bullets, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.playerHit, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.collectPickup, null, this);

    // Input
    this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' });
    this.input.on('pointerdown', () => this.shoot());

    // UI
    this.createUI();

    // Start first wave
    this.spawnWave();

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createObstacles() {
    const { width, height } = this.cameras.main;
    const positions = [
      { x: 200, y: 200 }, { x: width - 200, y: 200 },
      { x: 200, y: height - 200 }, { x: width - 200, y: height - 200 },
      { x: width/2, y: 150 }, { x: width/2, y: height - 150 },
      { x: 400, y: height/2 }, { x: width - 400, y: height/2 },
    ];

    positions.forEach((p, i) => {
      const type = i % 2 === 0 ? 'gravestone' : 'gravestone2';
      this.obstacles.create(p.x, p.y, type).setScale(0.8).refreshBody();
    });
  }

  createUI() {
    this.healthText = this.add.text(20, 20, `Health: ${this.playerHealth}`, { fontSize: '24px', color: '#ff6666' }).setDepth(100);
    this.scoreText = this.add.text(20, 55, `Score: ${this.score}`, { fontSize: '24px', color: '#ffffff' }).setDepth(100);
    this.waveText = this.add.text(this.cameras.main.width/2, 20, `Wave ${this.wave}`, { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5, 0).setDepth(100);
    this.killsText = this.add.text(this.cameras.main.width - 20, 20, `Kills: ${this.kills}/${this.killsForWave}`, { fontSize: '24px', color: '#00ffff' }).setOrigin(1, 0).setDepth(100);
  }

  spawnWave() {
    this.killsForWave = 5 + this.wave * 3;
    this.kills = 0;
    this.killsText.setText(`Kills: ${this.kills}/${this.killsForWave}`);

    // Wave announcement
    const ann = this.add.text(this.cameras.main.width/2, this.cameras.main.height/2, `WAVE ${this.wave}`, { fontSize: '64px', fontFamily: 'Arial Black', color: '#ff0000', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(200);
    this.tweens.add({ targets: ann, alpha: 0, scale: 2, duration: 1500, onComplete: () => ann.destroy() });

    // Spawn enemies over time
    const enemyCount = this.killsForWave;
    for (let i = 0; i < enemyCount; i++) {
      this.time.delayedCall(i * 800, () => this.spawnEnemy());
    }
  }

  spawnEnemy() {
    if (this.isGameOver) return;

    const { width, height } = this.cameras.main;
    const side = Phaser.Math.Between(0, 3);
    let x, y;

    switch(side) {
      case 0: x = -50; y = Phaser.Math.Between(50, height - 50); break;
      case 1: x = width + 50; y = Phaser.Math.Between(50, height - 50); break;
      case 2: x = Phaser.Math.Between(50, width - 50); y = -50; break;
      default: x = Phaser.Math.Between(50, width - 50); y = height + 50;
    }

    const types = this.wave < 3 ? ['zombie'] : this.wave < 5 ? ['zombie', 'skeleton'] : ['zombie', 'skeleton', 'ghost'];
    if (this.wave >= 5 && this.wave % 5 === 0 && this.enemies.getLength() === 0) types.push('vampire');

    const type = Phaser.Math.RND.pick(types);
    const enemy = this.enemies.create(x, y, type).setScale(1);
    enemy.setDisplaySize(48,56);
      enemy.body.setSize(enemy.width * 0.8, enemy.height * 0.9);
    enemy.setData('type', type);
    enemy.setData('health', type === 'vampire' ? 5 : type === 'ghost' ? 2 : 1);
    enemy.setData('speed', type === 'ghost' ? 120 : type === 'skeleton' ? 100 : 80);
    enemy.setData('damage', type === 'vampire' ? 30 : 10);

    if (type === 'ghost') enemy.setAlpha(0.7);
    if (type === 'vampire') enemy.setTint(0xff0000).setDisplaySize(65,72);
  }

  shoot() {
    if (this.isGameOver) return;
    const time = this.time.now;
    if (time < this.lastFired + this.fireRate) return;
    this.lastFired = time;

    const bullet = this.bullets.get(this.player.x, this.player.y);
    if (!bullet) return;

    bullet.enableBody(true,this.player.x,this.player.y,true,true);
    const life = (bullet.getData('life') || 0) + 1;
    bullet.setData('life',life);
    bullet.setActive(true).setVisible(true).setScale(0.5).setTint(0x00ffff);
    bullet.setDisplaySize(14,20); bullet.body.setSize(bullet.width,bullet.height);

    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.input.x, this.input.y);
    this.physics.velocityFromRotation(angle, 600, bullet.body.velocity);
    bullet.setRotation(angle);

    // Destroy after 2 seconds
    this.time.delayedCall(2000, () => { if (bullet.active && bullet.getData('life')===life) bullet.disableBody(true,true); });
  }

  hitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.body?.enable) return;
    bullet.disableBody(true,true);

    let health = enemy.getData('health') - 1;
    enemy.setData('health', health);

    if (health <= 0) {
      const points = enemy.getData('type') === 'vampire' ? 100 : enemy.getData('type') === 'ghost' ? 30 : 10;
      this.score += points;
      this.kills++;
      this.scoreText.setText(`Score: ${this.score}`);
      this.killsText.setText(`Kills: ${this.kills}/${this.killsForWave}`);

      enemy.disableBody(true,false);
      // Death effect
      this.tweens.add({ targets: enemy, alpha: 0, scale: 0.5, duration: 200, onComplete: () => enemy.destroy() });

      // Drop pickup chance
      if (Phaser.Math.Between(1, 100) <= 20) {
        const pickup = this.pickups.create(enemy.x, enemy.y, 'pumpkin').setScale(0.5);
        pickup.setData('type', 'health');
        this.tweens.add({ targets: pickup, y: pickup.y - 10, duration: 500, yoyo: true, repeat: -1 });
      }

      // Check wave complete
      if (this.kills >= this.killsForWave) {
        this.wave++;
        this.waveText.setText(`Wave ${this.wave}`);
        this.time.delayedCall(2000, () => this.spawnWave());
      }
    } else {
      enemy.setTint(0xffffff);
      this.time.delayedCall(100, () => enemy.clearTint());
    }
  }

  playerHit(player, enemy) {
    if (!enemy.body?.enable || this.isGameOver) return;
    const damage = enemy.getData('damage') || 10;
    this.playerHealth -= damage;
    this.healthText.setText(`Health: ${this.playerHealth}`);

    enemy.destroy();
    // Replace escapes so every wave still has enough targets.
    this.time.delayedCall(750, () => this.spawnEnemy());
    this.cameras.main.shake(100, 0.01);
    player.setTint(0xff0000);
    this.time.delayedCall(200, () => player.clearTint());

    if (this.playerHealth <= 0) this.gameOver();
  }

  collectPickup(player, pickup) {
    if(!pickup.body.enable)return;
    pickup.body.enable=false;
    if (pickup.getData('type') === 'health') {
      this.playerHealth = Math.min(100, this.playerHealth + 25);
      this.healthText.setText(`Health: ${this.playerHealth}`);
    }
    this.tweens.add({ targets: pickup, alpha: 0, scale: 1, duration: 200, onComplete: () => pickup.destroy() });
  }

  update() {
    if (this.isGameOver) return;

    if(this.input.activePointer.isDown)this.shoot();
    // Player movement
    const speed = 200;
    this.player.setVelocity(0);

    if (this.wasd.left.isDown) this.player.setVelocityX(-speed);
    else if (this.wasd.right.isDown) this.player.setVelocityX(speed);
    if (this.wasd.up.isDown) this.player.setVelocityY(-speed);
    else if (this.wasd.down.isDown) this.player.setVelocityY(speed);
    this.player.body.velocity.limit(speed);

    // Player rotation toward mouse
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.input.x, this.input.y);
    this.player.setFlipX(this.input.x < this.player.x);

    // Enemy AI - move toward player
    this.enemies.getChildren().forEach(enemy => {
      if (!enemy.body?.enable) return;
      const speed = enemy.getData('speed') || 80;
      this.physics.moveToObject(enemy, this.player, speed);
      enemy.setFlipX(enemy.x > this.player.x);
    });
  }

  gameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.cameras.main.flash(500, 255, 0, 0);

    const highScore = localStorage.getItem('shooterHighScore') || 0;
    if (this.score > highScore) localStorage.setItem('shooterHighScore', this.score);

    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', { score: this.score, wave: this.wave, newRecord: this.score > highScore });
    });
  }
}
