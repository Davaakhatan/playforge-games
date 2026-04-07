import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';
import { applyRunResult, loadProfile, saveProfile } from '../utils/profile.js';

const COLORS = {
  bg: 0x09110c,
  yard: 0x101912,
  yardEdge: 0x243126,
  line: 0x2e4233,
  text: '#ecf5e8',
  soft: '#9db39e',
  acid: 0x2ad47b,
  ember: 0xff774a,
  sand: 0xfac752,
  blue: 0x69c6ff,
  bad: 0xff655f
};

const ARENA = new Phaser.Geom.Rectangle(120, 120, 1360, 640);

const WAVE_EVENTS = [
  {
    id: 'calm',
    label: 'Calm Window',
    desc: 'A cleaner wave. Fewer infected, better salvage.',
    apply(scene) {
      scene.spawnBudget = Math.max(8, scene.spawnBudget - 4);
      scene.pickupChance += 0.08;
      scene.waveBonus += 90;
    }
  },
  {
    id: 'rush',
    label: 'Runner Rush',
    desc: 'Fast infected flood the lanes.',
    apply(scene) {
      scene.spawnBudget += 4;
      scene.eventBias.runner += 30;
      scene.waveBonus += 130;
    }
  },
  {
    id: 'spore',
    label: 'Spore Leak',
    desc: 'More spitters and hazmats. Safe angles disappear.',
    apply(scene) {
      scene.eventBias.spitter += 24;
      scene.eventBias.hazmat += 20;
      scene.waveBonus += 150;
    }
  },
  {
    id: 'supply',
    label: 'Supply Window',
    desc: 'Two supply crates land early in the wave.',
    apply(scene) {
      scene.supplyDropCount += 2;
      scene.waveBonus += 110;
    }
  }
];

const UPGRADE_DEFS = [
  {
    id: 'rapid',
    label: 'Burst Stock',
    desc: 'Fire rate climbs and the rifle settles faster.',
    max: 3,
    apply(scene) {
      scene.fireRate = Math.max(90, scene.fireRate - 26);
    }
  },
  {
    id: 'spread',
    label: 'Forked Muzzle',
    desc: 'Add one more round per burst and widen the spray.',
    max: 3,
    apply(scene) {
      scene.projectilesPerShot = Math.min(4, scene.projectilesPerShot + 1);
      scene.spreadAngle += 0.08;
    }
  },
  {
    id: 'damage',
    label: 'Hot Rounds',
    desc: 'Each shot hits harder and brutes drop sooner.',
    max: 4,
    apply(scene) {
      scene.bulletDamage += 8;
    }
  },
  {
    id: 'pierce',
    label: 'Slug Core',
    desc: 'Rounds pierce through the first body they hit.',
    max: 2,
    apply(scene) {
      scene.bulletPierce += 1;
    }
  },
  {
    id: 'armor',
    label: 'Armor Plate',
    desc: 'Raise max health and patch the suit immediately.',
    max: 3,
    apply(scene) {
      scene.maxHealth += 1;
      scene.health = Math.min(scene.maxHealth, scene.health + 2);
    }
  },
  {
    id: 'field-kit',
    label: 'Field Kit',
    desc: 'Patch one health after each cleared wave.',
    max: 3,
    apply(scene) {
      scene.waveHeal += 1;
    }
  },
  {
    id: 'dash',
    label: 'Shock Boots',
    desc: 'Dash comes back faster and covers more ground.',
    max: 3,
    apply(scene) {
      scene.dashCooldown = Math.max(550, scene.dashCooldown - 180);
      scene.dashPower += 36;
    }
  },
  {
    id: 'burn-dash',
    label: 'Incendiary Soles',
    desc: 'Dashing leaves a small blast where you break through.',
    max: 2,
    apply(scene) {
      scene.dashBlastLevel += 1;
    }
  },
  {
    id: 'blast',
    label: 'Fire Can Gel',
    desc: 'The incendiary can lands hotter and wider.',
    max: 3,
    apply(scene) {
      scene.canDamage += 18;
      scene.canRadius += 18;
    }
  },
  {
    id: 'sentry',
    label: 'Escort Drone',
    desc: 'An armed drone circles you and picks off stragglers.',
    max: 2,
    apply(scene) {
      scene.sentryLevel += 1;
      scene.ensureDrone();
    }
  },
  {
    id: 'scavenge',
    label: 'Scavenger Rig',
    desc: 'More supply drops and a small salvage payout now.',
    max: 2,
    apply(scene) {
      scene.pickupChance += 0.08;
      scene.score += 120;
    }
  },
  {
    id: 'chain',
    label: 'Overkill Meter',
    desc: 'Kill chains last longer and score scales harder.',
    max: 2,
    apply(scene) {
      scene.comboWindow += 300;
      scene.chainBonus += 0.2;
    }
  }
];

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.profile = loadProfile();
    this.audioSystem = new DeadAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.mode = 'fight';
    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.longestCombo = 0;
    this.maxHealth = 6;
    this.health = 6;
    this.fireRate = 220;
    this.bulletSpeed = 860;
    this.bulletDamage = 28;
    this.bulletPierce = 0;
    this.projectilesPerShot = 1;
    this.spreadAngle = 0.08;
    this.lastShotAt = -9999;
    this.dashCooldown = 1300;
    this.dashPower = 520;
    this.lastDashAt = -9999;
    this.invulnerableUntil = 0;
    this.canCooldown = 7000;
    this.canDamage = 76;
    this.canRadius = 128;
    this.lastCanAt = -9999;
    this.pickupChance = 0.18;
    this.comboCount = 0;
    this.comboUntil = 0;
    this.comboWindow = 1800;
    this.chainBonus = 0.25;
    this.waveHeal = 0;
    this.sentryLevel = 0;
    this.sentryNextShotAt = 0;
    this.drone = null;
    this.droneOrbit = 0;
    this.dashBlastLevel = 0;
    this.currentEvent = null;
    this.waveBonus = 0;
    this.eventBias = { runner: 0, spitter: 0, hazmat: 0, brute: 0 };
    this.supplyDropCount = 0;
    this.bossWave = false;
    this.upgradeCounts = {};
    this.upgradesTaken = [];
    this.overlayRefs = [];
    this.overlayZones = [];

    this.drawBackdrop();
    this.createArena();
    this.createGroups();
    this.createPlayer();
    this.createHud();
    this.bindInput();
    this.setupColliders();
    this.startWave();
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.circle(176, 150, 210, 0x153223, 0.9);
    this.add.circle(1430, 176, 160, 0x241510, 0.84);
    this.add.circle(1312, 796, 222, 0x1d2a19, 0.72);
  }

  createArena() {
    this.add.rectangle(800, 440, 1420, 700, 0x0d1710).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(800, 440, ARENA.width, ARENA.height, COLORS.yard).setStrokeStyle(2, COLORS.yardEdge, 1);

    const markings = this.add.graphics();
    markings.lineStyle(2, 0x233125, 0.9);
    for (let x = ARENA.x + 80; x < ARENA.right - 60; x += 160) {
      markings.lineBetween(x, ARENA.y + 24, x + 50, ARENA.y + 24);
      markings.lineBetween(x, ARENA.bottom - 24, x + 50, ARENA.bottom - 24);
    }
    for (let y = ARENA.y + 72; y < ARENA.bottom - 48; y += 120) {
      markings.lineBetween(ARENA.x + 30, y, ARENA.right - 30, y);
    }

    this.barricades = this.physics.add.staticGroup();
    [
      [390, 280],
      [780, 260],
      [1160, 320],
      [520, 560],
      [1030, 560]
    ].forEach(([x, y]) => {
      this.barricades.create(x, y, 'barricade');
    });

    this.barrels = this.physics.add.staticGroup();
    [
      [282, 460],
      [714, 420],
      [1248, 470],
      [930, 638]
    ].forEach(([x, y]) => {
      const barrel = this.barrels.create(x, y, 'barrel');
      barrel.triggered = false;
    });
  }

  createGroups() {
    this.enemies = this.physics.add.group();
    this.bullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.blasts = this.add.group();
  }

  createPlayer() {
    this.player = this.physics.add.image(800, 440, 'player-survivor');
    this.player.setCircle(14, 6, 6);
    this.player.setCollideWorldBounds(true);
    this.player.setDamping(true);
    this.player.setDrag(0.0016);
    this.player.setMaxVelocity(260, 260);
    this.player.setDepth(5);
    this.physics.world.setBounds(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  }

  createHud() {
    this.add.rectangle(800, 48, 1440, 70, 0x101912).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(800, 842, 1440, 82, 0x101912).setStrokeStyle(2, COLORS.line, 1);

    this.waveText = this.add.text(128, 24, 'Wave 1', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: COLORS.text
    });
    this.timerText = this.add.text(364, 24, '00.0s', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: '#fac752'
    });
    this.scoreText = this.add.text(620, 24, '0', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: '#2ad47b'
    });
    this.healthText = this.add.text(856, 24, 'HP 6/6', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: COLORS.text
    });
    this.chainText = this.add.text(1090, 24, 'CHAIN x0', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: '#69c6ff'
    });
    this.audioButton = this.createHudButton(1346, 16, 122, 34, 'AUDIO', () => {
      this.audioSystem.toggleMute();
      this.refreshHud();
    });

    this.statusText = this.add.text(128, 812, 'Lockdown active.', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: COLORS.text
    });
    this.eventText = this.add.text(540, 812, '', {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: '#fac752'
    });
    this.helperText = this.add.text(128, 848, 'WASD move | hold click or Space to fire | Shift dash | Q fire can', {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: COLORS.soft
    });
    this.cooldownText = this.add.text(1096, 812, '', {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: COLORS.soft,
      align: 'right'
    });
  }

  createHudButton(x, y, width, height, label, onClick) {
    const button = this.add.rectangle(x, y, width, height, 0x18241c).setOrigin(0, 0);
    button.setStrokeStyle(2, COLORS.line, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: COLORS.text
    }).setOrigin(0.5);
    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    zone.on('pointerover', () => {
      button.y = y - 1;
      text.y = y + height / 2 - 1;
    });
    zone.on('pointerout', () => {
      button.y = y;
      text.y = y + height / 2;
    });
    return { button, text, zone };
  }

  bindInput() {
    this.keys = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
      fire: 'SPACE',
      dash: 'SHIFT',
      can: 'Q'
    });
    this.cursors = this.input.keyboard.createCursorKeys();
  }

  setupColliders() {
    this.physics.add.collider(this.player, this.barricades);
    this.physics.add.collider(this.player, this.barrels);
    this.physics.add.collider(this.enemies, this.barricades);
    this.physics.add.collider(this.enemies, this.barrels);

    this.physics.add.collider(this.bullets, this.barricades, (bullet) => bullet.destroy());
    this.physics.add.collider(this.enemyBullets, this.barricades, (orb) => orb.destroy());

    this.physics.add.overlap(this.bullets, this.enemies, this.handleBulletEnemy, null, this);
    this.physics.add.overlap(this.enemyBullets, this.player, this.handleAcidPlayer, null, this);
    this.physics.add.overlap(this.enemies, this.player, this.handleEnemyTouch, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.handlePickup, null, this);
    this.physics.add.overlap(this.bullets, this.barrels, this.handleBarrelShot, null, this);
  }

  update(time, delta) {
    if (this.mode === 'dead') {
      return;
    }

    this.handlePlayerMovement(time);
    this.updateDrone(time);

    if (this.mode === 'fight') {
      this.handleAim();
      this.handleCombat(time);
      this.handleWave(delta, time);
      this.updateEnemies(time);
      this.updateComboWindow(time);
    }

    this.refreshHud();
  }

  handlePlayerMovement(time) {
    const left = this.keys.left.isDown || this.cursors.left.isDown;
    const right = this.keys.right.isDown || this.cursors.right.isDown;
    const up = this.keys.up.isDown || this.cursors.up.isDown;
    const down = this.keys.down.isDown || this.cursors.down.isDown;

    let moveX = 0;
    let moveY = 0;
    if (left) moveX -= 1;
    if (right) moveX += 1;
    if (up) moveY -= 1;
    if (down) moveY += 1;

    const speed = 240;
    if (moveX !== 0 || moveY !== 0) {
      const vector = new Phaser.Math.Vector2(moveX, moveY).normalize().scale(speed);
      this.player.setVelocity(vector.x, vector.y);
    } else if (this.mode !== 'fight') {
      this.player.setVelocity(0, 0);
    }

    if (this.mode === 'fight' && Phaser.Input.Keyboard.JustDown(this.keys.dash) && time - this.lastDashAt >= this.dashCooldown) {
      const originX = this.player.x;
      const originY = this.player.y;
      const dashVector = moveX !== 0 || moveY !== 0
        ? new Phaser.Math.Vector2(moveX, moveY).normalize()
        : new Phaser.Math.Vector2(
            this.input.activePointer.worldX - this.player.x,
            this.input.activePointer.worldY - this.player.y
          ).normalize();
      this.player.setVelocity(dashVector.x * this.dashPower, dashVector.y * this.dashPower);
      this.lastDashAt = time;
      this.invulnerableUntil = Math.max(this.invulnerableUntil, time + 220);
      if (this.dashBlastLevel > 0) {
        this.createExplosion(originX, originY, 48 + this.dashBlastLevel * 18, 18 + this.dashBlastLevel * 12, false);
      }
      this.audioSystem.click();
    }
  }

  handleAim() {
    const target = this.getAimPoint();
    this.player.rotation = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y) + Math.PI / 2;
  }

  handleCombat(time) {
    const pointer = this.input.activePointer;
    const wantsFire = pointer.isDown || this.keys.fire.isDown;

    if (wantsFire && time - this.lastShotAt >= this.fireRate) {
      const target = this.getAimPoint();
      this.fireBurst(target.x, target.y);
      this.lastShotAt = time;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.can) && time - this.lastCanAt >= this.canCooldown) {
      const target = this.getAimPoint();
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
      const reach = Math.min(260, Phaser.Math.Distance.Between(this.player.x, this.player.y, target.x, target.y));
      const blastX = this.player.x + Math.cos(angle) * reach;
      const blastY = this.player.y + Math.sin(angle) * reach;
      this.createExplosion(blastX, blastY, this.canRadius, this.canDamage);
      this.lastCanAt = time;
      this.statusText.setText('Fire can out. Yard lane burned.');
      this.audioSystem.explosion();
    }
  }

  handleWave(delta, time) {
    this.waveTimeLeft = Math.max(0, this.waveTimeLeft - delta / 1000);
    this.spawnAccumulator += delta;

    const cadence = Math.max(240, 820 - this.wave * 46);
    while (this.spawnBudget > 0 && this.spawnAccumulator >= cadence) {
      this.spawnAccumulator -= cadence;
      this.spawnBudget -= 1;
      this.spawnEnemy();
    }

    if (this.waveTimeLeft <= 0) {
      this.endWave();
      return;
    }

    if (time > this.invulnerableUntil && this.player.tintTopLeft !== 0xffffff) {
      this.player.clearTint();
    }
  }

  updateEnemies(time) {
    this.enemies.children.each((enemy) => {
      if (!enemy?.active) {
        return;
      }

      const distance = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);

      if (enemy.kind === 'spitter') {
        if (distance > 280) {
          this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
        } else if (distance < 180) {
          this.physics.velocityFromRotation(angle + Math.PI, enemy.speed * 0.8, enemy.body.velocity);
        } else {
          enemy.body.setVelocity(0, 0);
        }

        if (time >= enemy.nextSpitAt && distance < 420) {
          enemy.nextSpitAt = time + Phaser.Math.Between(1500, 2100);
          this.spawnAcid(enemy, angle);
        }
      } else if (enemy.kind === 'boss') {
        const chargeWindow = time >= enemy.nextChargeAt;
        const moveSpeed = chargeWindow ? enemy.speed * 2.3 : enemy.speed;
        if (chargeWindow) {
          enemy.nextChargeAt = time + 2800;
        }
        this.physics.velocityFromRotation(angle, moveSpeed, enemy.body.velocity);
      } else if (enemy.kind === 'hazmat') {
        this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
      } else {
        this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
      }

      enemy.rotation = angle + Math.PI / 2;
    });
  }

  updateComboWindow(time) {
    if (this.comboCount > 0 && time > this.comboUntil) {
      this.comboCount = 0;
    }
  }

  getAimPoint() {
    const pointer = this.input.activePointer;
    if (pointer && (pointer.worldX || pointer.worldY)) {
      return { x: pointer.worldX, y: pointer.worldY };
    }

    const nearest = this.getNearestEnemy();
    return nearest ? { x: nearest.x, y: nearest.y } : { x: this.player.x, y: this.player.y - 100 };
  }

  getNearestEnemy() {
    let nearest = null;
    let best = Infinity;

    this.enemies.children.each((enemy) => {
      if (!enemy?.active) {
        return;
      }
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (distance < best) {
        best = distance;
        nearest = enemy;
      }
    });

    return nearest;
  }

  fireBurst(targetX, targetY) {
    const baseAngle = Phaser.Math.Angle.Between(this.player.x, this.player.y, targetX, targetY);
    const spreadCenter = (this.projectilesPerShot - 1) / 2;

    for (let index = 0; index < this.projectilesPerShot; index += 1) {
      const offset = (index - spreadCenter) * this.spreadAngle;
      const angle = baseAngle + offset;
      const bullet = this.bullets.create(this.player.x, this.player.y, 'bullet-round');
      bullet.rotation = angle;
      bullet.damage = this.bulletDamage;
      bullet.pierce = this.bulletPierce;
      bullet.setDepth(4);
      bullet.body.setAllowGravity(false);
      bullet.setSize(14, 8);
      this.physics.velocityFromRotation(angle, this.bulletSpeed, bullet.body.velocity);
    }

    this.audioSystem.shoot();
  }

  spawnEnemy() {
    const edge = Phaser.Math.Between(0, 3);
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Phaser.Math.Between(ARENA.x + 20, ARENA.right - 20);
      y = ARENA.y + 8;
    } else if (edge === 1) {
      x = ARENA.right - 8;
      y = Phaser.Math.Between(ARENA.y + 20, ARENA.bottom - 20);
    } else if (edge === 2) {
      x = Phaser.Math.Between(ARENA.x + 20, ARENA.right - 20);
      y = ARENA.bottom - 8;
    } else {
      x = ARENA.x + 8;
      y = Phaser.Math.Between(ARENA.y + 20, ARENA.bottom - 20);
    }

    const roll = Phaser.Math.Between(1, 100);
    let kind = 'shambler';
    const runnerGate = 58 - this.eventBias.runner;
    const spitterGate = 80 - this.eventBias.spitter;
    const hazmatGate = 88 - this.eventBias.hazmat;
    const bruteGate = 95 - this.eventBias.brute;

    if (this.wave >= 5 && roll > bruteGate) {
      kind = 'brute';
    } else if (this.wave >= 4 && roll > hazmatGate) {
      kind = 'hazmat';
    } else if (this.wave >= 3 && roll > spitterGate) {
      kind = 'spitter';
    } else if (this.wave >= 2 && roll > runnerGate) {
      kind = 'runner';
    }

    const table = {
      shambler: { texture: 'zombie-shambler', hp: 40, speed: 58 + this.wave * 1.2, score: 32, touch: 1 },
      runner: { texture: 'zombie-runner', hp: 26, speed: 94 + this.wave * 1.6, score: 40, touch: 1 },
      spitter: { texture: 'zombie-spitter', hp: 34, speed: 52 + this.wave, score: 48, touch: 1, spit: true },
      hazmat: { texture: 'zombie-hazmat', hp: 52 + this.wave * 3, speed: 62 + this.wave * 1.1, score: 64, touch: 1, burst: true },
      brute: { texture: 'zombie-brute', hp: 118 + this.wave * 12, speed: 42 + this.wave, score: 96, touch: 2 }
    };

    const config = table[kind];
    const enemy = this.enemies.create(x, y, config.texture);
    enemy.kind = kind;
    enemy.hp = config.hp;
    enemy.speed = config.speed;
    enemy.scoreValue = config.score;
    enemy.touchDamage = config.touch;
    enemy.nextTouchAt = 0;
    enemy.nextSpitAt = 0;
    enemy.nextChargeAt = 0;
    enemy.setDepth(kind === 'brute' ? 4 : 3);
    enemy.body.setAllowGravity(false);
    enemy.setCollideWorldBounds(true);
  }

  spawnBoss() {
    const enemy = this.enemies.create(Phaser.Math.Between(ARENA.x + 80, ARENA.right - 80), ARENA.y + 22, 'zombie-boss');
    enemy.kind = 'boss';
    enemy.hp = 380 + this.wave * 46;
    enemy.speed = 44 + this.wave * 1.2;
    enemy.scoreValue = 420 + this.wave * 40;
    enemy.touchDamage = 2;
    enemy.nextTouchAt = 0;
    enemy.nextSpitAt = 0;
    enemy.nextChargeAt = this.time.now + 1200;
    enemy.setDepth(5);
    enemy.body.setAllowGravity(false);
    enemy.setCollideWorldBounds(true);
  }

  spawnAcid(enemy, angle) {
    const orb = this.enemyBullets.create(enemy.x, enemy.y, 'acid-orb');
    orb.damage = 1;
    orb.setDepth(4);
    orb.body.setAllowGravity(false);
    this.physics.velocityFromRotation(angle, 260, orb.body.velocity);
  }

  handleBulletEnemy(bullet, enemy) {
    this.damageEnemy(enemy, bullet.damage);
    if (bullet.pierce > 0) {
      bullet.pierce -= 1;
    } else {
      bullet.destroy();
    }
  }

  handleAcidPlayer(orb) {
    orb.destroy();
    this.damagePlayer(1);
  }

  handleEnemyTouch(player, enemy) {
    const now = this.time.now;
    if (now < enemy.nextTouchAt) {
      return;
    }

    enemy.nextTouchAt = now + 700;
    const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, player.x, player.y);
    this.damagePlayer(enemy.touchDamage ?? 1, Math.cos(angle) * 160, Math.sin(angle) * 160);
  }

  handlePickup(player, pickup) {
    pickup.destroy();
    if (pickup.kind === 'med') {
      this.health = Math.min(this.maxHealth, this.health + 1);
      this.statusText.setText('Field med taken. Suit patched.');
    } else {
      this.score += 60;
      this.lastShotAt -= 80;
      this.lastCanAt -= 450;
      this.statusText.setText('Supply cache grabbed. Rifle and fire can recharge faster.');
    }
    this.audioSystem.pickup();
  }

  handleBarrelShot(bullet, barrel) {
    bullet.destroy();
    this.triggerBarrel(barrel);
  }

  triggerBarrel(barrel) {
    if (!barrel.active || barrel.triggered) {
      return;
    }

    barrel.triggered = true;
    this.createExplosion(barrel.x, barrel.y, 112, 78);
    barrel.destroy();
  }

  damageEnemy(enemy, damage) {
    if (!enemy?.active) {
      return;
    }

    enemy.hp -= damage;
    enemy.setTintFill(0xffffff);
    this.time.delayedCall(70, () => {
      if (enemy?.active) {
        enemy.clearTint();
      }
    });

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
    } else {
      this.audioSystem.hit();
    }
  }

  killEnemy(enemy) {
    if (!enemy?.active) {
      return;
    }

    const { x, y, kind } = enemy;
    enemy.destroy();
    this.kills += 1;
    this.comboCount = this.time.now <= this.comboUntil ? this.comboCount + 1 : 1;
    this.comboUntil = this.time.now + this.comboWindow;
    this.longestCombo = Math.max(this.longestCombo, this.comboCount);

    const chainMult = 1 + Math.min(2.2, Math.floor(this.comboCount / 3) * this.chainBonus);
    this.score += Math.round(enemy.scoreValue * chainMult);
    this.audioSystem.zombieDown();

    if (kind === 'hazmat') {
      this.createExplosion(x, y, 96, 44, false);
      this.statusText.setText('Hazmat rupture. Acid burst in play.');
    }

    if (kind === 'boss') {
      this.score += 260;
      this.spawnSupplyDrop(x - 18, y + 12, 'pickup-med');
      this.spawnSupplyDrop(x + 22, y - 8, 'pickup-supply');
      this.statusText.setText('Boss down. Yard lane cleared.');
    }

    if (Math.random() < this.pickupChance) {
      const texture = Math.random() < 0.38 ? 'pickup-med' : 'pickup-supply';
      this.spawnSupplyDrop(x, y, texture);
    }
  }

  damagePlayer(amount, knockbackX = 0, knockbackY = 0) {
    if (this.time.now < this.invulnerableUntil) {
      return;
    }

    this.health -= amount;
    this.invulnerableUntil = this.time.now + 850;
    this.player.setTintFill(0xffb3b0);
    if (knockbackX || knockbackY) {
      this.player.setVelocity(knockbackX, knockbackY);
    }

    if (this.health <= 0) {
      this.finishRun();
      return;
    }

    this.statusText.setText('Hit taken. Hold the yard.');
    this.audioSystem.hit();
  }

  createExplosion(x, y, radius, damage, scoreBurst = true) {
    const ring = this.add.image(x, y, 'blast-ring').setDepth(8).setScale(0.25).setAlpha(0.96);
    this.tweens.add({
      targets: ring,
      scale: 1.8,
      alpha: 0,
      duration: 260,
      onComplete: () => ring.destroy()
    });

    this.enemies.children.each((enemy) => {
      if (!enemy?.active) {
        return;
      }
      const distance = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (distance <= radius) {
        this.damageEnemy(enemy, Math.round(damage * (1 - distance / radius * 0.55)));
      }
    });

    this.barrels.children.each((barrel) => {
      if (!barrel?.active || barrel.triggered) {
        return;
      }
      if (Phaser.Math.Distance.Between(x, y, barrel.x, barrel.y) <= radius + 14) {
        barrel.triggered = true;
        this.time.delayedCall(50, () => this.triggerBarrel(barrel));
      }
    });

    if (scoreBurst) {
      this.score += 24;
    }
  }

  spawnSupplyDrop(x, y, texture) {
    const pickup = this.pickups.create(x, y, texture);
    pickup.kind = texture === 'pickup-med' ? 'med' : 'supply';
    pickup.body.setAllowGravity(false);
  }

  startWave() {
    this.mode = 'fight';
    this.physics.world.resume();
    this.bossWave = this.wave % 5 === 0;
    this.waveTimeLeft = 22 + Math.min(16, this.wave * 1.6) + (this.bossWave ? 10 : 0);
    this.spawnBudget = 10 + this.wave * 5;
    this.spawnAccumulator = 300;
    this.waveBonus = 0;
    this.eventBias = { runner: 0, spitter: 0, hazmat: 0, brute: 0 };
    this.supplyDropCount = 0;
    this.currentEvent = this.pickWaveEvent();
    this.currentEvent.apply(this);
    this.clearOverlay();
    this.statusText.setText(this.bossWave ? `Boss wave ${this.wave}. Yard gate breached.` : `Wave ${this.wave} active. Yard sealed.`);
    this.helperText.setText(this.currentEvent.desc);
    this.eventText.setText(this.bossWave ? `Boss event | ${this.currentEvent.label}` : this.currentEvent.label);

    if (this.waveHeal > 0 && this.wave > 1) {
      this.health = Math.min(this.maxHealth, this.health + this.waveHeal);
    }

    for (let index = 0; index < this.supplyDropCount; index += 1) {
      const texture = index % 2 === 0 ? 'pickup-supply' : 'pickup-med';
      this.spawnSupplyDrop(
        Phaser.Math.Between(ARENA.x + 90, ARENA.right - 90),
        Phaser.Math.Between(ARENA.y + 90, ARENA.bottom - 90),
        texture
      );
    }

    if (this.bossWave) {
      this.spawnBoss();
    }

    this.audioSystem.wave();
  }

  endWave() {
    if (this.mode !== 'fight') {
      return;
    }

    this.mode = 'draft';
    this.physics.world.pause();
    this.enemyBullets.clear(true, true);
    const surviving = this.enemies.countActive(true);
    const clearBonus = surviving === 0 ? 180 : 90;
    this.score += clearBonus + this.wave * 40 + this.waveBonus;
    this.enemies.clear(true, true);
    this.statusText.setText(`Wave ${this.wave} cleared. Draft one upgrade.`);
    this.helperText.setText('Take a stronger tool now. The next wave starts as soon as you pick.');
    this.eventText.setText('Draft window');
    this.openUpgradeDraft();
  }

  pickWaveEvent() {
    const pool = [...WAVE_EVENTS];
    return pool[Phaser.Math.Between(0, pool.length - 1)];
  }

  openUpgradeDraft() {
    const choices = this.pickUpgradeChoices(3);
    const overlay = this.add.rectangle(800, 450, 1600, 900, 0x000000, 0.42).setDepth(30);
    this.overlayRefs.push(overlay);

    const panel = this.add.graphics().setDepth(31);
    panel.fillStyle(0x101912, 1);
    panel.lineStyle(2, COLORS.line, 1);
    panel.fillRoundedRect(220, 180, 1160, 470, 28);
    panel.strokeRoundedRect(220, 180, 1160, 470, 28);
    this.overlayRefs.push(panel);

    const title = this.add.text(800, 226, 'QUARANTINE UPGRADE DRAFT', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '46px',
      color: COLORS.text
    }).setOrigin(0.5).setDepth(31);
    this.overlayRefs.push(title);

    choices.forEach((upgrade, index) => {
      this.createUpgradeCard(286 + index * 350, 306, 300, 246, upgrade);
    });
  }

  createUpgradeCard(x, y, width, height, upgrade) {
    const shadow = this.add.rectangle(x + 10, y + 12, width, height, 0x000000, 0.2).setOrigin(0, 0).setDepth(31);
    const card = this.add.rectangle(x, y, width, height, 0x18241c).setOrigin(0, 0).setDepth(31);
    card.setStrokeStyle(2, COLORS.line, 1);
    const header = this.add.rectangle(x, y, width, 58, upgrade.id === 'blast' ? COLORS.ember : COLORS.acid).setOrigin(0, 0).setDepth(31);
    const title = this.add.text(x + 20, y + 14, upgrade.label, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: upgrade.id === 'blast' ? '#1c0c09' : '#081109'
    }).setDepth(31);
    const body = this.add.text(x + 20, y + 84, upgrade.desc, {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: COLORS.soft,
      wordWrap: { width: width - 40 },
      lineSpacing: 6
    }).setDepth(31);
    const take = this.add.text(x + 20, y + 196, 'TAKE UPGRADE', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '24px',
      color: COLORS.text
    }).setDepth(31);

    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setDepth(32).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.audioSystem.click();
      this.applyUpgrade(upgrade);
      this.wave += 1;
      this.startWave();
    });
    zone.on('pointerover', () => {
      card.y = y - 4;
      header.y = y - 4;
      title.y = y + 10;
      body.y = y + 80;
      take.y = y + 192;
    });
    zone.on('pointerout', () => {
      card.y = y;
      header.y = y;
      title.y = y + 14;
      body.y = y + 84;
      take.y = y + 196;
    });

    this.overlayRefs.push(shadow, card, header, title, body, take);
    this.overlayZones.push(zone);
  }

  pickUpgradeChoices(count) {
    const available = UPGRADE_DEFS.filter((upgrade) =>
      (this.upgradeCounts[upgrade.id] ?? 0) < upgrade.max
    );
    return Phaser.Utils.Array.Shuffle([...available]).slice(0, count);
  }

  applyUpgrade(upgrade) {
    this.upgradeCounts[upgrade.id] = (this.upgradeCounts[upgrade.id] ?? 0) + 1;
    this.upgradesTaken.push(upgrade.id);
    upgrade.apply(this);
    this.statusText.setText(`${upgrade.label} installed.`);
    this.helperText.setText(upgrade.desc);
  }

  clearOverlay() {
    this.overlayRefs.forEach((ref) => ref.destroy());
    this.overlayRefs = [];
    this.overlayZones.forEach((zone) => zone.destroy());
    this.overlayZones = [];
  }

  ensureDrone() {
    if (!this.drone) {
      this.drone = this.add.image(this.player.x + 34, this.player.y - 26, 'drone-escort').setDepth(6);
    }
  }

  updateDrone(time) {
    if (!this.drone) {
      return;
    }

    this.droneOrbit += 0.04;
    this.drone.x = this.player.x + Math.cos(this.droneOrbit) * 38;
    this.drone.y = this.player.y + Math.sin(this.droneOrbit) * 28 - 6;
    this.drone.rotation = this.droneOrbit + Math.PI / 2;

    if (this.mode !== 'fight' || this.sentryLevel <= 0 || time < this.sentryNextShotAt) {
      return;
    }

    const target = this.getNearestEnemy();
    if (!target || Phaser.Math.Distance.Between(this.drone.x, this.drone.y, target.x, target.y) > 520) {
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.drone.x, this.drone.y, target.x, target.y);
    const bullet = this.bullets.create(this.drone.x, this.drone.y, 'bullet-round');
    bullet.rotation = angle;
    bullet.damage = 18 + this.sentryLevel * 6;
    bullet.pierce = 0;
    bullet.setTint(0x69c6ff);
    bullet.setDepth(4);
    bullet.body.setAllowGravity(false);
    bullet.setSize(14, 8);
    this.physics.velocityFromRotation(angle, this.bulletSpeed * 0.9, bullet.body.velocity);
    this.sentryNextShotAt = time + Math.max(380, 640 - this.sentryLevel * 110);
  }

  refreshHud() {
    const dashLeft = Math.max(0, (this.dashCooldown - (this.time.now - this.lastDashAt)) / 1000);
    const canLeft = Math.max(0, (this.canCooldown - (this.time.now - this.lastCanAt)) / 1000);

    this.waveText.setText(this.bossWave ? `Boss ${this.wave}` : `Wave ${this.wave}`);
    this.timerText.setText(`${this.waveTimeLeft.toFixed(1)}s`);
    this.scoreText.setText(this.score.toLocaleString());
    this.healthText.setText(`HP ${this.health}/${this.maxHealth}`);
    this.chainText.setText(`CHAIN x${this.comboCount}`);
    this.eventText.setText(this.eventText.text || (this.currentEvent ? this.currentEvent.label : ''));
    this.cooldownText.setText(`Dash ${dashLeft <= 0 ? 'ready' : `${dashLeft.toFixed(1)}s`}   Fire can ${canLeft <= 0 ? 'ready' : `${canLeft.toFixed(1)}s`}`);
    this.audioButton.text.setText(this.audioSystem.isMuted() ? 'MUTED' : 'AUDIO');
  }

  finishRun() {
    if (this.mode === 'dead') {
      return;
    }

    this.mode = 'dead';
    this.physics.world.pause();
    this.clearOverlay();
    this.audioSystem.loss();

    const nextProfile = applyRunResult(this.profile, {
      wave: this.wave,
      score: this.score,
      kills: this.kills
    });
    saveProfile(nextProfile);

    this.time.delayedCall(280, () => {
      this.scene.start('ResultsScene', {
        summary: {
          wave: this.wave,
          score: this.score,
          kills: this.kills,
          longestCombo: this.longestCombo,
          upgrades: this.upgradesTaken.length,
          bestWave: nextProfile.stats.bestWave,
          bestScore: nextProfile.stats.bestScore
        }
      });
    });
  }
}
