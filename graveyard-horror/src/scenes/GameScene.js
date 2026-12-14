export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init() {
    this.sanity = 100;
    this.lanternOil = 100;
    this.keysCollected = 0;
    this.keysNeeded = 3;
    this.notesCollected = 0;
    this.totalNotes = 5;
    this.isHiding = false;
    this.isSprinting = false;
    this.caught = false;
    this.escaped = false;
    this.currentHidingSpot = null;
    this.readingNote = false;
    this.currentNote = null;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Set world bounds larger than screen for exploration
    this.physics.world.setBounds(0, 0, width * 2, height * 2);
    this.cameras.main.setBounds(0, 0, width * 2, height * 2);

    // Dark background covering entire world
    this.add.graphics().fillStyle(0x050508, 1).fillRect(0, 0, width * 2, height * 2);

    // Create environment
    this.walls = this.physics.add.staticGroup();
    this.hidingSpots = this.physics.add.staticGroup();
    this.keys = this.physics.add.staticGroup();
    this.notes = this.physics.add.staticGroup();
    this.candles = [];

    this.createEnvironment();

    // Player (depth above darkness layer)
    this.player = this.physics.add.sprite(150, height, 'keeper')
      .setScale(0.8)
      .setDepth(100)
      .setCollideWorldBounds(true);
    this.player.body.setSize(25, 45);

    // Camera follows player
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    // Create enemies
    this.enemies = this.physics.add.group();
    this.createEnemies();

    // Exit gate (bottom right of world)
    this.gate = this.physics.add.staticSprite(width * 2 - 100, height * 2 - 100, 'iron-fence-gate')
      .setScale(1)
      .setTint(0x333333)
      .setDepth(5);

    // Darkness overlay - using RenderTexture for smooth lighting
    this.darkness = this.add.graphics().setDepth(50).setScrollFactor(0);
    this.lightRadius = 280;
    this.baseLightRadius = 280;

    // Sanity effects overlay
    this.sanityOverlay = this.add.graphics().setDepth(45).setScrollFactor(0);
    this.vignetteOverlay = this.add.graphics().setDepth(44).setScrollFactor(0);

    // Minimap
    this.minimapGraphics = this.add.graphics().setDepth(150).setScrollFactor(0);

    // Collisions
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.overlap(this.player, this.keys, this.collectKey, null, this);
    this.physics.add.overlap(this.player, this.notes, this.collectNote, null, this);
    this.physics.add.overlap(this.player, this.gate, this.tryEscape, null, this);

    // Enemy overlap - only when not hiding
    this.physics.add.overlap(this.player, this.enemies, (player, enemy) => {
      if (!this.isHiding && !this.caught) {
        this.caughtByEnemy(enemy);
      }
    });

    // Input
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: 'W', down: 'S', left: 'A', right: 'D',
      hide: 'E', sprint: 'SHIFT'
    });

    // UI Container (fixed to camera)
    this.createUI();

    // Heartbeat timer for tension
    this.heartbeatTime = 0;

    // Ambient effects
    this.createAmbientEffects();

    // ESC to menu
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.readingNote) {
        this.closeNote();
      } else {
        this.scene.start('MenuScene');
      }
    });

    // Note texts for story
    this.noteTexts = [
      "Day 1: The gravekeeper warned me not to come here after dark. I should have listened...",
      "Day 3: I hear them at night. Scratching. Moaning. They know I'm here.",
      "Day 5: The gate is locked. I need THREE KEYS hidden among the graves. The dead guard them.",
      "Day 7: The ghost... it passes through walls. The vampire is fast. The zombie is slow but relentless.",
      "Final Entry: If you're reading this, find the keys. Get to the gate. Don't let them catch you. HIDE when you must."
    ];
  }

  createUI() {
    const { width } = this.cameras.main;

    // Sanity bar
    this.add.text(20, 20, 'SANITY', { fontSize: '14px', color: '#660000' })
      .setDepth(100).setScrollFactor(0);
    this.sanityBarBg = this.add.graphics().setDepth(100).setScrollFactor(0);
    this.sanityBarBg.fillStyle(0x220000, 0.8).fillRect(20, 40, 150, 15);
    this.sanityBar = this.add.graphics().setDepth(101).setScrollFactor(0);

    // Lantern oil bar
    this.add.text(20, 65, 'LANTERN OIL', { fontSize: '14px', color: '#664400' })
      .setDepth(100).setScrollFactor(0);
    this.oilBarBg = this.add.graphics().setDepth(100).setScrollFactor(0);
    this.oilBarBg.fillStyle(0x222200, 0.8).fillRect(20, 85, 150, 15);
    this.oilBar = this.add.graphics().setDepth(101).setScrollFactor(0);

    // Keys display
    this.keyText = this.add.text(20, 115, `Keys: 0/${this.keysNeeded}`, {
      fontSize: '18px', color: '#444444'
    }).setDepth(100).setScrollFactor(0);

    // Notes display
    this.noteText = this.add.text(20, 140, `Notes: 0/${this.totalNotes}`, {
      fontSize: '16px', color: '#333333'
    }).setDepth(100).setScrollFactor(0);

    // Hide prompt
    this.hidePrompt = this.add.text(width / 2, 650, '', {
      fontSize: '20px', color: '#666666'
    }).setOrigin(0.5).setDepth(100).setScrollFactor(0);

    // Controls hint (moved down due to minimap)
    this.add.text(width - 95, 180, 'WASD: Move\nSHIFT: Sprint\nE: Hide', {
      fontSize: '12px', color: '#555555', align: 'center'
    }).setOrigin(0.5, 0).setDepth(100).setScrollFactor(0);

    // Warning text (appears when enemy is near)
    this.warningText = this.add.text(width / 2, 100, '', {
      fontSize: '24px', color: '#880000', fontStyle: 'italic'
    }).setOrigin(0.5).setDepth(100).setScrollFactor(0).setAlpha(0);
  }

  createEnvironment() {
    const { width, height } = this.cameras.main;
    const worldWidth = width * 2;
    const worldHeight = height * 2;

    // Border walls
    for (let x = 0; x < worldWidth; x += 60) {
      this.walls.create(x, 30, 'stone-wall').setScale(0.45).refreshBody();
      this.walls.create(x, worldHeight - 30, 'stone-wall').setScale(0.45).refreshBody();
    }
    for (let y = 0; y < worldHeight; y += 60) {
      this.walls.create(30, y, 'stone-wall').setScale(0.45).refreshBody();
      this.walls.create(worldWidth - 30, y, 'stone-wall').setScale(0.45).refreshBody();
    }

    // Interior maze walls - create rooms and corridors
    const wallLayouts = [
      // Room 1 (top-left area)
      { x: 300, y: 100, h: 5 },
      { x: 300, y: 400, h: 4 },
      { x: 100, y: 350, w: 4 },
      // Room 2 (top-center)
      { x: 600, y: 100, h: 6 },
      { x: 600, y: 500, w: 6 },
      { x: 900, y: 200, h: 5 },
      // Room 3 (top-right)
      { x: 1200, y: 100, h: 4 },
      { x: 1050, y: 350, w: 4 },
      // Room 4 (center)
      { x: 400, y: 600, w: 8 },
      { x: 400, y: 750, h: 4 },
      { x: 700, y: 750, h: 5 },
      // Room 5 (bottom-left)
      { x: 200, y: 900, w: 5 },
      { x: 500, y: 900, h: 4 },
      // Room 6 (bottom-center)
      { x: 700, y: 1000, w: 6 },
      { x: 1000, y: 900, h: 5 },
      // Scattered walls
      { x: 1300, y: 600, h: 6 },
      { x: 1100, y: 800, w: 4 },
      { x: 1500, y: 400, h: 5 },
      { x: 1600, y: 700, w: 3 },
      { x: 200, y: 1200, w: 5 },
      { x: 600, y: 1250, h: 4 },
      { x: 1000, y: 1200, w: 6 },
      { x: 1400, y: 1100, h: 5 },
    ];

    wallLayouts.forEach(layout => {
      if (layout.w) {
        for (let i = 0; i < layout.w; i++) {
          this.walls.create(layout.x + i * 60, layout.y, 'stone-wall').setScale(0.45).refreshBody();
        }
      }
      if (layout.h) {
        for (let i = 0; i < layout.h; i++) {
          this.walls.create(layout.x, layout.y + i * 60, 'stone-wall').setScale(0.45).refreshBody();
        }
      }
    });

    // Hiding spots (coffins, crypts, hay bales)
    const hidingSpotPositions = [
      { x: 200, y: 200, type: 'coffin' },
      { x: 450, y: 300, type: 'crypt-small' },
      { x: 750, y: 150, type: 'hay-bale' },
      { x: 1100, y: 250, type: 'coffin-old' },
      { x: 1400, y: 180, type: 'crypt-small' },
      { x: 250, y: 550, type: 'hay-bale' },
      { x: 550, y: 650, type: 'coffin' },
      { x: 850, y: 550, type: 'crypt-small' },
      { x: 1200, y: 500, type: 'hay-bale' },
      { x: 350, y: 850, type: 'coffin-old' },
      { x: 650, y: 950, type: 'crypt-small' },
      { x: 950, y: 850, type: 'hay-bale' },
      { x: 1300, y: 750, type: 'coffin' },
      { x: 150, y: 1100, type: 'crypt-small' },
      { x: 500, y: 1150, type: 'hay-bale' },
      { x: 850, y: 1100, type: 'coffin-old' },
      { x: 1150, y: 1050, type: 'coffin' },
      { x: 1500, y: 900, type: 'crypt-small' },
    ];

    hidingSpotPositions.forEach(spot => {
      const hidingSpot = this.hidingSpots.create(spot.x, spot.y, spot.type)
        .setScale(0.6)
        .setAlpha(0.9)
        .setDepth(3);
      hidingSpot.body.setSize(60, 40);
    });

    // Keys (3 needed to escape)
    const keyPositions = [
      { x: 1500, y: 300 },  // Top-right area
      { x: 800, y: 900 },   // Center-bottom
      { x: 300, y: 1200 },  // Bottom-left
    ];

    keyPositions.forEach(pos => {
      const key = this.keys.create(pos.x, pos.y, 'key')
        .setScale(0.5)
        .setTint(0xffcc00)
        .setDepth(5);
      this.tweens.add({
        targets: key,
        y: key.y - 8,
        duration: 1000,
        yoyo: true,
        repeat: -1
      });
    });

    // Notes (collectible story items)
    const notePositions = [
      { x: 400, y: 150 },
      { x: 1000, y: 400 },
      { x: 200, y: 750 },
      { x: 1200, y: 850 },
      { x: 700, y: 1300 },
    ];

    notePositions.forEach(pos => {
      const note = this.notes.create(pos.x, pos.y, 'note')
        .setScale(0.4)
        .setTint(0xccaa77)
        .setDepth(4);
      this.tweens.add({
        targets: note,
        alpha: 0.5,
        duration: 800,
        yoyo: true,
        repeat: -1
      });
    });

    // Decorative gravestones
    const gravestoneTypes = ['gravestone-cross', 'gravestone-round', 'gravestone-broken', 'gravestone-decorative'];
    for (let i = 0; i < 40; i++) {
      const x = Phaser.Math.Between(100, worldWidth - 100);
      const y = Phaser.Math.Between(100, worldHeight - 100);
      const type = Phaser.Math.RND.pick(gravestoneTypes);
      this.add.image(x, y, type)
        .setScale(Phaser.Math.FloatBetween(0.3, 0.5))
        .setAlpha(0.4)
        .setDepth(2);
    }

    // Candles that provide safe light (MORE candles for easier navigation)
    const candlePositions = [
      { x: 200, y: 200 }, { x: 400, y: 400 }, { x: 700, y: 250 }, { x: 900, y: 300 },
      { x: 1100, y: 200 }, { x: 1300, y: 400 }, { x: 1500, y: 250 },
      { x: 300, y: 600 }, { x: 600, y: 550 }, { x: 900, y: 600 }, { x: 1200, y: 550 },
      { x: 600, y: 800 }, { x: 1100, y: 700 }, { x: 350, y: 1000 },
      { x: 800, y: 900 }, { x: 500, y: 1100 }, { x: 800, y: 1150 }, { x: 1100, y: 1000 },
      { x: 1400, y: 1000 }, { x: 300, y: 1300 }, { x: 700, y: 1350 }, { x: 1200, y: 1250 },
    ];

    candlePositions.forEach(pos => {
      const candle = this.add.image(pos.x, pos.y, 'candle')
        .setScale(0.5)
        .setDepth(4);
      this.candles.push({ x: pos.x, y: pos.y, radius: 120 });
      // Flickering effect
      this.tweens.add({
        targets: candle,
        alpha: { from: 0.8, to: 1 },
        scaleX: { from: 0.48, to: 0.52 },
        duration: Phaser.Math.Between(100, 200),
        yoyo: true,
        repeat: -1
      });
    });

    // Trees for atmosphere
    for (let i = 0; i < 15; i++) {
      const x = Phaser.Math.Between(100, worldWidth - 100);
      const y = Phaser.Math.Between(100, worldHeight - 100);
      this.add.image(x, y, Phaser.Math.RND.pick(['pine', 'pine-crooked']))
        .setScale(Phaser.Math.FloatBetween(0.6, 1))
        .setAlpha(0.3)
        .setDepth(1);
    }

    // Altar at the center (visual landmark)
    this.add.image(width, height, 'altar')
      .setScale(0.8)
      .setDepth(4);
  }

  createEnemies() {
    const { width, height } = this.cameras.main;

    // Ghost - floats through walls, slow but persistent (SLOWER)
    const ghost = this.enemies.create(width * 2 - 400, 300, 'ghost')
      .setScale(1)
      .setAlpha(0.4)
      .setDepth(8);
    ghost.body.setSize(35, 50);
    ghost.enemyType = 'ghost';
    ghost.speed = 20;  // Slower
    ghost.body.setCollideWorldBounds(true);

    // Zombie - slow but follows relentlessly (SLOWER)
    const zombie = this.enemies.create(width, height * 2 - 300, 'zombie')
      .setScale(0.9)
      .setDepth(8);
    zombie.body.setSize(35, 50);
    zombie.enemyType = 'zombie';
    zombie.speed = 18;  // Slower
    zombie.body.setCollideWorldBounds(true);

    // Vampire - patrols areas (SLOWER, less aggressive)
    const vampire = this.enemies.create(width + 400, height, 'vampire')
      .setScale(0.9)
      .setDepth(8);
    vampire.body.setSize(35, 50);
    vampire.enemyType = 'vampire';
    vampire.speed = 45;  // Slower
    vampire.patrolPoint = { x: width + 400, y: height };
    vampire.patrolRadius = 300;
    vampire.patrolAngle = 0;
    vampire.chasing = false;
    vampire.body.setCollideWorldBounds(true);
  }

  createAmbientEffects() {
    // Fog particles
    const { width, height } = this.cameras.main;
    const worldWidth = width * 2;
    const worldHeight = height * 2;

    // Create subtle fog drifting
    for (let i = 0; i < 20; i++) {
      const fog = this.add.graphics().setDepth(40).setAlpha(0.08);
      fog.fillStyle(0x444466, 1);
      fog.fillCircle(0, 0, Phaser.Math.Between(50, 150));

      fog.x = Phaser.Math.Between(0, worldWidth);
      fog.y = Phaser.Math.Between(0, worldHeight);

      this.tweens.add({
        targets: fog,
        x: fog.x + Phaser.Math.Between(-200, 200),
        y: fog.y + Phaser.Math.Between(-100, 100),
        alpha: { from: 0.05, to: 0.12 },
        duration: Phaser.Math.Between(8000, 15000),
        yoyo: true,
        repeat: -1
      });
    }
  }

  update(time, delta) {
    if (this.caught || this.escaped || this.readingNote) return;

    // Player movement
    this.handlePlayerMovement();

    // Update hiding logic
    this.handleHiding();

    // Update enemies
    this.updateEnemies(delta);

    // Update lantern oil
    this.updateLantern(delta);

    // Update sanity based on proximity to enemies
    this.updateSanity(delta);

    // Update darkness overlay
    this.updateDarkness();

    // Update UI
    this.updateUI();

    // Update minimap
    this.updateMinimap();

    // Check for nearby hiding spots
    this.checkHidingSpotProximity();
  }

  handlePlayerMovement() {
    if (this.isHiding) {
      this.player.setVelocity(0);
      return;
    }

    const baseSpeed = 140;
    const sprintMultiplier = 1.7;
    this.isSprinting = this.wasd.sprint.isDown && this.sanity > 0;
    const speed = this.isSprinting ? baseSpeed * sprintMultiplier : baseSpeed;

    let vx = 0, vy = 0;

    if (this.wasd.left.isDown || this.cursors.left.isDown) {
      vx = -speed;
      this.player.setFlipX(true);
    } else if (this.wasd.right.isDown || this.cursors.right.isDown) {
      vx = speed;
      this.player.setFlipX(false);
    }

    if (this.wasd.up.isDown || this.cursors.up.isDown) {
      vy = -speed;
    } else if (this.wasd.down.isDown || this.cursors.down.isDown) {
      vy = speed;
    }

    // Normalize diagonal movement
    if (vx !== 0 && vy !== 0) {
      vx *= 0.707;
      vy *= 0.707;
    }

    this.player.setVelocity(vx, vy);

    // Sprinting drains sanity faster
    if (this.isSprinting && (vx !== 0 || vy !== 0)) {
      this.sanity -= 0.05;
    }
  }

  handleHiding() {
    // Check if near a hiding spot and E is pressed
    let nearHidingSpot = null;

    this.hidingSpots.children.iterate(spot => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, spot.x, spot.y);
      if (dist < 60) {
        nearHidingSpot = spot;
      }
    });

    if (Phaser.Input.Keyboard.JustDown(this.wasd.hide)) {
      if (this.isHiding) {
        // Exit hiding
        this.isHiding = false;
        this.player.setAlpha(1);
        this.player.setPosition(this.currentHidingSpot.x, this.currentHidingSpot.y + 50);
        this.currentHidingSpot = null;
      } else if (nearHidingSpot) {
        // Enter hiding
        this.isHiding = true;
        this.currentHidingSpot = nearHidingSpot;
        this.player.setAlpha(0.3);
        this.player.setPosition(nearHidingSpot.x, nearHidingSpot.y);
      }
    }
  }

  checkHidingSpotProximity() {
    let nearSpot = false;

    this.hidingSpots.children.iterate(spot => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, spot.x, spot.y);
      if (dist < 60 && !this.isHiding) {
        nearSpot = true;
      }
    });

    if (nearSpot) {
      this.hidePrompt.setText('[E] Hide');
    } else if (this.isHiding) {
      this.hidePrompt.setText('[E] Exit Hiding');
    } else {
      this.hidePrompt.setText('');
    }
  }

  updateEnemies(delta) {
    this.enemies.children.iterate(enemy => {
      if (!enemy || !enemy.active) return;

      const distToPlayer = Phaser.Math.Distance.Between(
        enemy.x, enemy.y, this.player.x, this.player.y
      );

      // Detection range (shorter if player is hiding)
      const detectionRange = this.isHiding ? 80 : 350;
      const canSeePlayer = distToPlayer < detectionRange && !this.isHiding;

      if (enemy.enemyType === 'ghost') {
        // Ghost always drifts toward player but slow
        // Ghosts ignore walls
        enemy.body.checkCollision.none = true;
        if (canSeePlayer || distToPlayer < 500) {
          this.physics.moveToObject(enemy, this.player, enemy.speed);
        }
        // Ghost flickers
        enemy.setAlpha(0.3 + Math.sin(this.time.now / 200) * 0.2);
        enemy.setFlipX(enemy.x > this.player.x);

      } else if (enemy.enemyType === 'zombie') {
        // Zombie always moves toward player, slow but unstoppable
        enemy.body.checkCollision.none = false;
        this.physics.moveToObject(enemy, this.player, canSeePlayer ? enemy.speed * 1.5 : enemy.speed);
        enemy.setFlipX(enemy.x > this.player.x);

      } else if (enemy.enemyType === 'vampire') {
        // Vampire patrols until it sees player, then chases fast
        enemy.body.checkCollision.none = false;

        if (canSeePlayer) {
          enemy.chasing = true;
          enemy.chasingTime = 3000; // Chase for 3 seconds after losing sight
        }

        if (enemy.chasing) {
          this.physics.moveToObject(enemy, this.player, enemy.speed);
          enemy.chasingTime -= delta;
          if (enemy.chasingTime <= 0 && !canSeePlayer) {
            enemy.chasing = false;
          }
        } else {
          // Patrol in circle
          enemy.patrolAngle += 0.01 * Math.min(delta, 50) * 0.06;
          const targetX = enemy.patrolPoint.x + Math.cos(enemy.patrolAngle) * enemy.patrolRadius;
          const targetY = enemy.patrolPoint.y + Math.sin(enemy.patrolAngle) * enemy.patrolRadius;
          this.physics.moveTo(enemy, targetX, targetY, enemy.speed * 0.5);
        }
        enemy.setFlipX(enemy.body.velocity.x < 0);
      }

      // Enemy visibility based on distance and lantern
      const visibility = Math.max(0, Math.min(1, 1 - (distToPlayer - 100) / 400));
      if (enemy.enemyType !== 'ghost') {
        enemy.setAlpha(visibility);
      }
    });
  }

  updateLantern(delta) {
    // Oil depletes over time (slower rate)
    this.lanternOil -= 0.004 * Math.min(delta, 50) * 0.06;

    // Light radius based on oil level (minimum 50% of base)
    const oilFactor = Math.max(0.5, this.lanternOil / 100);
    this.lightRadius = this.baseLightRadius * oilFactor;

    // Flickering effect when low
    if (this.lanternOil < 30) {
      this.lightRadius += Math.sin(this.time.now / 50) * 8;
    }

    if (this.lanternOil <= 0) {
      this.lanternOil = 0;
      this.lightRadius = 100; // Still usable minimal light
    }
  }

  updateSanity(delta) {
    let nearEnemy = false;
    let closestDist = 999;

    this.enemies.children.iterate(enemy => {
      if (!enemy || !enemy.active) return;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (dist < closestDist) closestDist = dist;
      if (dist < 150 && !this.isHiding) {  // Reduced detection range
        nearEnemy = true;
        // Sanity drains slower
        const drainRate = 0.03 * (1 - dist / 150);
        this.sanity -= drainRate * Math.min(delta, 50) * 0.06;
      }
    });

    // Recover sanity faster when safe
    if (!nearEnemy && this.sanity < 100) {
      this.sanity += 0.03 * Math.min(delta, 50) * 0.06;
    }

    // Near candles restores sanity faster
    this.candles.forEach(candle => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, candle.x, candle.y);
      if (dist < candle.radius && this.sanity < 100) {
        this.sanity += 0.05 * Math.min(delta, 50) * 0.06;
      }
    });

    // Hiding restores sanity faster
    if (this.isHiding && this.sanity < 100) {
      this.sanity += 0.05 * Math.min(delta, 50) * 0.06;
    }

    this.sanity = Phaser.Math.Clamp(this.sanity, 0, 100);

    // Warning when enemy is close
    if (closestDist < 200 && !this.isHiding) {
      this.warningText.setText(closestDist < 100 ? 'RUN OR HIDE!' : 'Something is near...');
      this.warningText.setAlpha(1 - closestDist / 200);
    } else {
      this.warningText.setAlpha(0);
    }

    // Death by insanity
    if (this.sanity <= 0 && !this.caught) {
      this.sanityDeath();
    }
  }

  updateDarkness() {
    const { width, height } = this.cameras.main;
    const cam = this.cameras.main;

    this.darkness.clear();

    // Base darkness (reduced opacity for better visibility)
    const baseDarkness = 0.6;
    this.darkness.fillStyle(0x000000, baseDarkness);
    this.darkness.fillRect(0, 0, width, height);

    // Player light (in screen coordinates)
    const playerScreenX = this.player.x - cam.scrollX;
    const playerScreenY = this.player.y - cam.scrollY;

    // Gradient light around player - smoother with more steps
    const steps = 15;
    for (let i = steps; i >= 0; i--) {
      const r = this.lightRadius * (i / steps);
      const alpha = baseDarkness * Math.pow(i / steps, 1.5);
      this.darkness.fillStyle(0x000000, alpha);
      this.darkness.beginPath();
      this.darkness.arc(playerScreenX, playerScreenY, this.lightRadius - r + 10, 0, Math.PI * 2);
      this.darkness.closePath();
      this.darkness.fill();
    }

    // Clear center for good visibility
    this.darkness.fillStyle(0x000000, 0);
    this.darkness.beginPath();
    this.darkness.arc(playerScreenX, playerScreenY, this.lightRadius * 0.5, 0, Math.PI * 2);
    this.darkness.closePath();
    this.darkness.fill();

    // Candle lights (in screen coordinates)
    this.candles.forEach(candle => {
      const candleScreenX = candle.x - cam.scrollX;
      const candleScreenY = candle.y - cam.scrollY;

      // Only render if on screen
      if (candleScreenX > -100 && candleScreenX < width + 100 &&
          candleScreenY > -100 && candleScreenY < height + 100) {
        for (let i = 8; i >= 0; i--) {
          const r = candle.radius * (i / 8);
          const alpha = baseDarkness * Math.pow(i / 8, 1.5);
          this.darkness.fillStyle(0x000000, alpha);
          this.darkness.beginPath();
          this.darkness.arc(candleScreenX, candleScreenY, candle.radius - r + 5, 0, Math.PI * 2);
          this.darkness.closePath();
          this.darkness.fill();
        }
      }
    });

    // Sanity effects overlay
    this.sanityOverlay.clear();
    if (this.sanity < 50) {
      const intensity = (50 - this.sanity) / 50;

      // Red vignette
      this.sanityOverlay.fillStyle(0x440000, intensity * 0.3);
      this.sanityOverlay.fillRect(0, 0, width, height);

      // Screen shake when very low
      if (this.sanity < 25) {
        const shake = (25 - this.sanity) / 25 * 3;
        this.cameras.main.setScroll(
          cam.scrollX + Phaser.Math.Between(-shake, shake),
          cam.scrollY + Phaser.Math.Between(-shake, shake)
        );
      }
    }
  }

  updateUI() {
    // Sanity bar
    this.sanityBar.clear();
    const sanityColor = this.sanity > 50 ? 0x880000 : (this.sanity > 25 ? 0xaa4400 : 0xff0000);
    this.sanityBar.fillStyle(sanityColor, 1);
    this.sanityBar.fillRect(20, 40, 150 * (this.sanity / 100), 15);

    // Oil bar
    this.oilBar.clear();
    const oilColor = this.lanternOil > 50 ? 0xffaa00 : (this.lanternOil > 25 ? 0xff6600 : 0xff3300);
    this.oilBar.fillStyle(oilColor, 1);
    this.oilBar.fillRect(20, 85, 150 * (this.lanternOil / 100), 15);

    // Key text color
    if (this.keysCollected >= this.keysNeeded) {
      this.keyText.setColor('#00ff00');
    } else if (this.keysCollected > 0) {
      this.keyText.setColor('#ffcc00');
    }
  }

  updateMinimap() {
    const { width, height } = this.cameras.main;
    const worldWidth = width * 2;
    const worldHeight = height * 2;

    // Minimap settings
    const mapSize = 150;
    const mapX = width - mapSize - 20;
    const mapY = 20;
    const scale = mapSize / worldWidth;

    this.minimapGraphics.clear();

    // Background
    this.minimapGraphics.fillStyle(0x000000, 0.7);
    this.minimapGraphics.fillRect(mapX, mapY, mapSize, mapSize);
    this.minimapGraphics.lineStyle(2, 0x444444);
    this.minimapGraphics.strokeRect(mapX, mapY, mapSize, mapSize);

    // Gate (exit) - green if keys collected, red if not
    const gateColor = this.keysCollected >= this.keysNeeded ? 0x00ff00 : 0xff4444;
    this.minimapGraphics.fillStyle(gateColor, 1);
    const gateMapX = mapX + (worldWidth - 100) * scale;
    const gateMapY = mapY + (worldHeight - 100) * scale;
    this.minimapGraphics.fillRect(gateMapX - 4, gateMapY - 4, 8, 8);

    // Keys - yellow dots
    this.keys.children.iterate(key => {
      if (key && key.active) {
        this.minimapGraphics.fillStyle(0xffcc00, 1);
        const keyMapX = mapX + key.x * scale;
        const keyMapY = mapY + key.y * scale;
        this.minimapGraphics.fillCircle(keyMapX, keyMapY, 4);
      }
    });

    // Notes - tan dots
    this.notes.children.iterate(note => {
      if (note && note.active) {
        this.minimapGraphics.fillStyle(0xccaa77, 0.8);
        const noteMapX = mapX + note.x * scale;
        const noteMapY = mapY + note.y * scale;
        this.minimapGraphics.fillCircle(noteMapX, noteMapY, 3);
      }
    });

    // Candles - small orange dots
    this.candles.forEach(candle => {
      this.minimapGraphics.fillStyle(0xff8800, 0.5);
      const candleMapX = mapX + candle.x * scale;
      const candleMapY = mapY + candle.y * scale;
      this.minimapGraphics.fillCircle(candleMapX, candleMapY, 2);
    });

    // Enemies - red dots (only show if relatively close)
    this.enemies.children.iterate(enemy => {
      if (enemy && enemy.active) {
        const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
        if (dist < 500) {  // Only show nearby enemies
          this.minimapGraphics.fillStyle(0xff0000, 0.8);
          const enemyMapX = mapX + enemy.x * scale;
          const enemyMapY = mapY + enemy.y * scale;
          this.minimapGraphics.fillCircle(enemyMapX, enemyMapY, 4);
        }
      }
    });

    // Player - white dot
    this.minimapGraphics.fillStyle(0xffffff, 1);
    const playerMapX = mapX + this.player.x * scale;
    const playerMapY = mapY + this.player.y * scale;
    this.minimapGraphics.fillCircle(playerMapX, playerMapY, 5);

    // Player direction indicator
    const dirX = this.player.flipX ? -8 : 8;
    this.minimapGraphics.lineStyle(2, 0xffffff);
    this.minimapGraphics.lineBetween(playerMapX, playerMapY, playerMapX + dirX, playerMapY);
  }

  collectKey(player, key) {
    key.destroy();
    this.keysCollected++;
    this.keyText.setText(`Keys: ${this.keysCollected}/${this.keysNeeded}`);

    // Flash effect
    this.cameras.main.flash(200, 255, 200, 0);

    // Update gate color when all keys collected
    if (this.keysCollected >= this.keysNeeded) {
      this.gate.setTint(0x00ff00);
    }
  }

  collectNote(player, note) {
    note.destroy();
    this.notesCollected++;
    this.noteText.setText(`Notes: ${this.notesCollected}/${this.totalNotes}`);

    // Show note content
    this.showNote(this.noteTexts[this.notesCollected - 1]);
  }

  showNote(text) {
    this.readingNote = true;
    this.physics.pause();
    const { width, height } = this.cameras.main;

    // Dark overlay
    this.noteOverlay = this.add.graphics().setDepth(200).setScrollFactor(0);
    this.noteOverlay.fillStyle(0x000000, 0.8);
    this.noteOverlay.fillRect(0, 0, width, height);

    // Note background
    this.noteBackground = this.add.graphics().setDepth(201).setScrollFactor(0);
    this.noteBackground.fillStyle(0x2a2015, 1);
    this.noteBackground.fillRect(width / 2 - 300, height / 2 - 150, 600, 300);
    this.noteBackground.lineStyle(3, 0x4a3525);
    this.noteBackground.strokeRect(width / 2 - 300, height / 2 - 150, 600, 300);

    // Note text
    this.noteContent = this.add.text(width / 2, height / 2 - 50, text, {
      fontSize: '18px',
      color: '#ccaa77',
      fontStyle: 'italic',
      wordWrap: { width: 550 },
      align: 'center'
    }).setOrigin(0.5).setDepth(202).setScrollFactor(0);

    // Close prompt
    this.closePrompt = this.add.text(width / 2, height / 2 + 100, 'Tap to close • ESC or SPACE', {
      fontSize: '16px',
      color: '#666'
    }).setOrigin(0.5).setDepth(202).setScrollFactor(0);

    this.closePrompt.setInteractive().once('pointerdown',()=>this.closeNote());
    this.noteBackground.setInteractive(new Phaser.Geom.Rectangle(width/2-300,height/2-150,600,300), Phaser.Geom.Rectangle.Contains).once('pointerdown',()=>this.closeNote());
    this.input.keyboard.once('keydown-SPACE', this.closeNote, this);
  }

  closeNote() {
    if (!this.readingNote) return;
    this.readingNote = false;
    this.input.keyboard.off('keydown-SPACE',this.closeNote,this);
    this.physics.resume();
    this.noteOverlay.destroy();
    this.noteBackground.destroy();
    this.noteContent.destroy();
    this.closePrompt.destroy();
  }

  tryEscape(player, gate) {
    if (this.escaped || this.caught || this.readingNote) return;
    if (this.keysCollected < this.keysNeeded) {
      // Show message
      if (!this.gateMessage) {
        this.gateMessage = this.add.text(
          this.player.x, this.player.y - 60,
          `Need ${this.keysNeeded - this.keysCollected} more key(s)!`,
          { fontSize: '16px', color: '#ff4444' }
        ).setOrigin(0.5).setDepth(100);

        this.time.delayedCall(2000, () => {
          if (this.gateMessage) {
            this.gateMessage.destroy();
            this.gateMessage = null;
          }
        });
      }
      return;
    }

    // Escape successful!
    this.escaped = true;
    this.player.setVelocity(0);
    this.physics.pause();
    this.cameras.main.flash(1000, 255, 255, 255);
    this.time.delayedCall(1000, () => {
      this.scene.start('GameOverScene', {
        escaped: true,
        sanity: Math.floor(this.sanity),
        notesCollected: this.notesCollected,
        totalNotes: this.totalNotes
      });
    });
  }

  caughtByEnemy(enemy) {
    if (this.caught || this.escaped || this.isHiding || this.readingNote) return;

    this.caught = true;
    this.player.setVelocity(0);

    // Horror effect
    this.cameras.main.shake(500, 0.02);
    this.cameras.main.flash(500, 100, 0, 0);

    // Enemy jumpscare - zoom in
    this.tweens.add({
      targets: enemy,
      scale: 2,
      alpha: 1,
      duration: 300
    });

    this.player.setTint(0xff0000);
    this.player.setAlpha(0.5);

    this.time.delayedCall(1500, () => {
      this.scene.start('GameOverScene', {
        escaped: false,
        caughtBy: enemy.enemyType,
        notesCollected: this.notesCollected,
        totalNotes: this.totalNotes
      });
    });
  }

  sanityDeath() {
    if (this.caught || this.escaped) return;
    this.caught = true;

    // Madness effect
    this.cameras.main.shake(1000, 0.03);

    const { width, height } = this.cameras.main;
    const madnessOverlay = this.add.graphics().setDepth(100).setScrollFactor(0);
    madnessOverlay.fillStyle(0x220000, 1);
    madnessOverlay.fillRect(0, 0, width, height);

    this.add.text(width / 2, height / 2, 'YOUR MIND SHATTERS...', {
      fontSize: '48px',
      color: '#880000',
      fontStyle: 'italic'
    }).setOrigin(0.5).setDepth(101).setScrollFactor(0);

    this.time.delayedCall(2000, () => {
      this.scene.start('GameOverScene', {
        escaped: false,
        caughtBy: 'insanity',
        notesCollected: this.notesCollected,
        totalNotes: this.totalNotes
      });
    });
  }
}
