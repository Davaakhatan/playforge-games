import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.isShieldActive = false;
    this.isRapidFire = false;
    this.lastFired = 0;
    this.fireRate = 200;
    this.gameOver = false;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Parallax starfield background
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

    // Player ship (ship1 - blue fighter)
    this.player = this.physics.add.sprite(width / 2, height - 80, 'ship1');
    this.player.setCollideWorldBounds(true);
    this.player.setScale(0.6);
    this.player.setAngle(180);

    // Engine flame effect
    this.engineFlame = this.add.image(this.player.x, this.player.y + 35, 'effect6');
    this.engineFlame.setScale(0.4);
    this.engineFlame.setAngle(180);

    // Shield visual (hidden by default)
    this.shieldSprite = this.add.image(this.player.x, this.player.y, 'shield');
    this.shieldSprite.setVisible(false);

    // Groups
    this.bullets = this.physics.add.group({ maxSize: 60, runChildUpdate: true });
    this.enemyBullets = this.physics.add.group({ maxSize: 100, runChildUpdate: true });
    this.enemies = this.physics.add.group();
    this.meteors = this.physics.add.group();
    this.powerups = this.physics.add.group();
    this.explosions = this.add.group();

    // UI
    this.scoreText = this.add.text(16, 16, 'Score: 0', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });

    this.livesText = this.add.text(16, 50, 'Lives: 3', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ff6666'
    });

    this.waveText = this.add.text(width - 16, 16, 'Wave: 1', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffff00'
    });
    this.waveText.setOrigin(1, 0);

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    });
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Collisions
    this.physics.add.overlap(this.bullets, this.enemies, this.hitEnemy, null, this);
    this.physics.add.overlap(this.bullets, this.meteors, this.hitMeteor, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.meteors, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.enemyBullets, this.hitPlayer, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);

    // Start spawning
    this.spawnWave();

    // Enemy shooting timer
    this.time.addEvent({
      delay: 1500,
      callback: this.enemyShoot,
      callbackScope: this,
      loop: true
    });

    // Meteor spawn timer
    this.time.addEvent({
      delay: 3000,
      callback: this.spawnMeteor,
      callbackScope: this,
      loop: true
    });

    // Powerup spawn timer
    this.time.addEvent({
      delay: 8000,
      callback: this.spawnPowerup,
      callbackScope: this,
      loop: true
    });
  }

  update(time) {
    if (this.gameOver) return;

    const { height, width } = this.cameras.main;

    // Update parallax starfield
    [this.starsBack, this.starsMid, this.starsFront].forEach(layer => {
      layer.getChildren().forEach(star => {
        star.y += star.getData('speed');
        if (star.y > height) {
          star.y = 0;
          star.x = Phaser.Math.Between(0, width);
        }
      });
    });

    // Player movement
    const speed = 350;
    this.player.setVelocity(0);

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

    // Update engine flame position
    this.engineFlame.setPosition(this.player.x, this.player.y + 35);
    this.engineFlame.setVisible(true);

    // Update shield position
    if (this.isShieldActive) {
      this.shieldSprite.setPosition(this.player.x, this.player.y);
    }

    // Shooting
    const currentFireRate = this.isRapidFire ? this.fireRate / 3 : this.fireRate;
    if (this.spaceKey.isDown && time > this.lastFired) {
      this.shoot();
      this.lastFired = time + currentFireRate;
    }

    // Clean up off-screen objects
    this.bullets.getChildren().forEach(bullet => {
      if (bullet.y < -20) bullet.destroy();
    });

    this.enemyBullets.getChildren().forEach(bullet => {
      if (bullet.y > height + 20 || bullet.x < -20 || bullet.x > width + 20) bullet.destroy();
    });

    this.enemies.getChildren().forEach(enemy => {
      if (enemy.y > height + 100) enemy.destroy();
    });

    this.meteors.getChildren().forEach(meteor => {
      if (meteor.y > height + 100) meteor.destroy();
    });

    // Check if wave is complete
    if (this.enemies.countActive() === 0) {
      this.wave++;
      this.waveText.setText(`Wave: ${this.wave}`);
      this.spawnWave();
    }
  }

  shoot() {
    // Different missile types for variety
    const missileTypes = ['missile1', 'missile2', 'missile3'];
    const missileType = Phaser.Utils.Array.GetRandom(missileTypes);

    const bullet = this.bullets.get(this.player.x, this.player.y - 40, missileType);
    if (bullet) {
      bullet.setActive(true);
      bullet.setVisible(true);
      bullet.setScale(0.6);
      bullet.setAngle(180);
      bullet.setVelocityY(-600);
    }

    // Triple shot if rapid fire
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
        }
      });
    }
  }

  spawnWave() {
    const enemyCount = 4 + this.wave * 2;
    const { width } = this.cameras.main;

    // Wave announcement
    const waveAnnounce = this.add.text(width / 2, 300, `WAVE ${this.wave}`, {
      fontSize: '56px',
      fontFamily: 'Arial Black',
      color: '#ffff00',
      stroke: '#ff6600',
      strokeThickness: 6
    });
    waveAnnounce.setOrigin(0.5);
    this.tweens.add({
      targets: waveAnnounce,
      alpha: 0,
      scale: 1.5,
      duration: 2000,
      onComplete: () => waveAnnounce.destroy()
    });

    for (let i = 0; i < enemyCount; i++) {
      this.time.delayedCall(i * 400, () => {
        if (this.gameOver) return;
        this.spawnEnemy();
      });
    }
  }

  spawnEnemy() {
    const { width } = this.cameras.main;
    const x = Phaser.Math.Between(60, width - 60);
    const y = -60;

    // Different enemy types with different ships
    const enemyTypes = [
      { ship: 'ship4', health: 1, speed: 120, points: 100, scale: 0.5 },
      { ship: 'ship5', health: 1, speed: 180, points: 150, scale: 0.45 },
      { ship: 'ship6', health: 2, speed: 100, points: 200, scale: 0.55 },
      { ship: 'ship7', health: 4, speed: 60, points: 400, scale: 0.6 },
      { ship: 'ship8', health: 2, speed: 140, points: 250, scale: 0.5 },
      { ship: 'ship9', health: 3, speed: 90, points: 350, scale: 0.55 },
    ];

    // Weight towards easier enemies early game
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
    enemy.setVelocityY(enemy.getData('speed'));

    // Movement patterns for certain enemy types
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

    const activeEnemies = this.enemies.getChildren().filter(e => e.active && e.y > 50);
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
    bullet.destroy();

    const health = enemy.getData('health') - 1;
    enemy.setData('health', health);

    if (health <= 0) {
      this.createExplosion(enemy.x, enemy.y);
      this.score += enemy.getData('points');
      this.scoreText.setText(`Score: ${this.score}`);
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
    bullet.destroy();

    const health = meteor.getData('health') - 1;
    meteor.setData('health', health);

    if (health <= 0) {
      this.createExplosion(meteor.x, meteor.y, true);
      this.score += 50;
      this.scoreText.setText(`Score: ${this.score}`);
      meteor.destroy();
    } else {
      meteor.setTint(0xff6666);
      this.time.delayedCall(100, () => {
        if (meteor.active) meteor.clearTint();
      });
    }
  }

  createExplosion(x, y, small = false) {
    // Use effect sprites for explosion
    const effectNums = small ? [1, 2, 3, 4, 5] : [10, 11, 12, 13, 14, 15, 16];
    const effectNum = Phaser.Utils.Array.GetRandom(effectNums);

    const explosion = this.add.image(x, y, `effect${effectNum}`);
    explosion.setScale(small ? 0.6 : 1.2);
    this.explosions.add(explosion);

    this.tweens.add({
      targets: explosion,
      scale: explosion.scale * 2.5,
      alpha: 0,
      duration: 400,
      onComplete: () => explosion.destroy()
    });

    // Add debris particles using parts
    const debrisCount = small ? 4 : 8;
    for (let i = 0; i < debrisCount; i++) {
      const partNum = Phaser.Math.Between(43, 56);
      const debris = this.add.image(x, y, `part${partNum}`);
      debris.setScale(0.4);

      this.tweens.add({
        targets: debris,
        x: x + Phaser.Math.Between(-100, 100),
        y: y + Phaser.Math.Between(-100, 100),
        alpha: 0,
        angle: Phaser.Math.Between(-360, 360),
        duration: 700,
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

    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);

    if (this.lives <= 0) {
      this.endGame();
    } else {
      this.player.setAlpha(0.5);
      this.isShieldActive = true;
      this.shieldSprite.setVisible(true);

      this.tweens.add({
        targets: this.player,
        alpha: 1,
        duration: 100,
        yoyo: true,
        repeat: 10
      });

      this.time.delayedCall(2000, () => {
        this.player.setAlpha(1);
        this.isShieldActive = false;
        this.shieldSprite.setVisible(false);
      });
    }
  }

  spawnPowerup() {
    if (this.gameOver) return;

    const { width } = this.cameras.main;

    // Use parts as powerups with different tints
    const powerupTypes = [
      { texture: 'part47', type: 'health', color: 0x00ff00 },
      { texture: 'part48', type: 'rapid', color: 0xffff00 },
      { texture: 'part49', type: 'shield', color: 0x00ffff },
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

  collectPowerup(_player, powerup) {
    const type = powerup.getData('type');
    powerup.destroy();

    switch (type) {
      case 'health':
        this.lives = Math.min(this.lives + 1, 5);
        this.livesText.setText(`Lives: ${this.lives}`);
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
        this.time.delayedCall(6000, () => {
          this.isShieldActive = false;
          this.shieldSprite.setVisible(false);
        });
        break;
    }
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

  endGame() {
    this.gameOver = true;
    this.engineFlame.setVisible(false);

    // Big explosion on player
    this.createExplosion(this.player.x, this.player.y);
    this.player.setVisible(false);

    this.enemies.getChildren().forEach(enemy => {
      enemy.setVelocity(0);
    });

    const highScore = localStorage.getItem('spaceShooterHighScore') || 0;
    if (this.score > highScore) {
      localStorage.setItem('spaceShooterHighScore', this.score);
    }

    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', {
        score: this.score,
        wave: this.wave,
        isNewHighScore: this.score > highScore
      });
    });
  }
}
