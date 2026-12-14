import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';
import { applyRunResult, loadProfile, saveProfile } from '../utils/profile.js';
import { fitText } from '../utils/fitText.js';

const COLORS = {
  bg: 0x09110c,
  yard: 0x101912,
  yardEdge: 0x243126,
  line: 0x2e4233,
  panel: 0x101913,
  panelSoft: 0x17231b,
  panelGlass: 0x203228,
  text: '#ecf5e8',
  soft: '#9db39e',
  acid: 0x2ad47b,
  ember: 0xff774a,
  sand: 0xfac752,
  blue: 0x69c6ff,
  bad: 0xff655f
};

const ARENA = new Phaser.Geom.Rectangle(120, 148, 1360, 604);
const CAMPAIGN_WAVES = 15;

const DISTRICTS = [
  {
    id: 'south-fence',
    name: 'South Fence',
    range: '1-3',
    story: 'Fence line gone. Hold the breach while the first gate cycles shut.',
    objective: 'Seal the fence break and keep runners out of the fuel route.',
    floorTint: 0x7a8479,
    overlayTint: 0x77806f,
    bias: { runner: 6, spitter: 0, hazmat: 0, brute: 0, crawler: 16 },
    layout: {
      barricades: [
        [352, 260],
        [782, 250],
        [1132, 318],
        [570, 560],
        [1042, 560]
      ],
      barrels: [
        [248, 462],
        [710, 412],
        [1234, 462],
        [928, 632]
      ]
    }
  },
  {
    id: 'apartment-row',
    name: 'Apartment Row',
    range: '4-6',
    story: 'Courtyards and stairwells turn the block into a funnel. Packs drop off balconies and slam the alley mouth.',
    objective: 'Clear the apartment lane and stop the surge pouring out of the access stair.',
    floorTint: 0x6d7a6c,
    overlayTint: 0x819087,
    bias: { runner: 12, spitter: 0, hazmat: 0, brute: 3, crawler: 18 },
    layout: {
      barricades: [
        [288, 232],
        [288, 646],
        [640, 240],
        [966, 586],
        [1240, 344]
      ],
      barrels: [
        [470, 442],
        [736, 326],
        [864, 618],
        [1118, 468]
      ]
    }
  },
  {
    id: 'clinic-street',
    name: 'Clinic Street',
    range: '7-9',
    story: 'The triage wing is full of leaks. Safe angles disappear under acid.',
    objective: 'Punch through spit lanes and keep the clinic road from collapsing.',
    floorTint: 0x6b7d86,
    overlayTint: 0x7d8c95,
    bias: { runner: 6, spitter: 16, hazmat: 18, brute: 8, crawler: 8 },
    layout: {
      barricades: [
        [322, 242],
        [804, 228],
        [1210, 274],
        [474, 566],
        [940, 574]
      ],
      barrels: [
        [230, 618],
        [598, 420],
        [830, 642],
        [1128, 446],
        [1288, 592]
      ]
    }
  },
  {
    id: 'fuel-yard',
    name: 'Fuel Yard',
    range: '10-12',
    story: 'Tankers are burning. Every blast buys space, but one bad lane turns the whole depot into a trap.',
    objective: 'Hold the tanker yard and chain explosions to keep the route open.',
    floorTint: 0x866f5e,
    overlayTint: 0x8b785f,
    bias: { runner: 10, spitter: 4, hazmat: 10, brute: 10, crawler: 8 },
    layout: {
      barricades: [
        [296, 286],
        [650, 236],
        [1020, 240],
        [1230, 474],
        [762, 596]
      ],
      barrels: [
        [424, 458],
        [598, 516],
        [876, 378],
        [1080, 620],
        [1280, 376]
      ]
    }
  },
  {
    id: 'extraction-roof',
    name: 'Extraction Roof',
    range: '13-15',
    story: 'The helicopter only lands once. Clear the roof, break the final push, and hold the lights until the convoy lifts.',
    objective: 'Hold the rooftop pad through the last breaker wave and secure extraction.',
    floorTint: 0x819a83,
    overlayTint: 0x8fa88d,
    bias: { runner: 12, spitter: 10, hazmat: 12, brute: 18, crawler: 12 },
    layout: {
      barricades: [
        [314, 280],
        [560, 246],
        [1038, 254],
        [1272, 312],
        [800, 572]
      ],
      barrels: [
        [412, 618],
        [624, 454],
        [970, 452],
        [1178, 624],
        [1360, 468]
      ]
    }
  }
];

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
  },
  {
    id: 'blackout',
    label: 'Blackout Sweep',
    desc: 'The lights dip. Crawlers and runners slip deeper before you spot them.',
    apply(scene) {
      scene.eventBias.runner += 18;
      scene.eventBias.crawler += 24;
      scene.waveBonus += 125;
    }
  },
  {
    id: 'siege',
    label: 'Siege Line',
    desc: 'Heavy infected pile into the barricades.',
    apply(scene) {
      scene.spawnBudget += 3;
      scene.eventBias.brute += 16;
      scene.waveBonus += 145;
    }
  },
  {
    id: 'alarm',
    label: 'Alarm Trip',
    desc: 'Car alarms drag more infected into the lane.',
    apply(scene) {
      scene.spawnBudget += 2;
      scene.eventBias.runner += 14;
      scene.eventBias.spitter += 8;
      scene.waveBonus += 120;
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
  },
  {
    id: 'stims',
    label: 'Adrenaline Shot',
    desc: 'Sprint speed climbs and dash invulnerability lasts longer.',
    max: 3,
    apply(scene) {
      scene.moveSpeed += 18;
      scene.dashInvulnMs += 40;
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
    this.moveSpeed = 240;
    this.fireRate = 220;
    this.bulletSpeed = 860;
    this.bulletDamage = 28;
    this.bulletPierce = 0;
    this.projectilesPerShot = 1;
    this.spreadAngle = 0.08;
    this.lastShotAt = -9999;
    this.dashCooldown = 1300;
    this.dashPower = 520;
    this.dashInvulnMs = 220;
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
    this.eventBias = { runner: 0, spitter: 0, hazmat: 0, brute: 0, crawler: 0 };
    this.supplyDropCount = 0;
    this.bossWave = false;
    this.currentDistrict = null;
    this.upgradeCounts = {};
    this.upgradesTaken = [];
    this.overlayRefs = [];
    this.overlayZones = [];
    this.pauseRefs = [];
    this.pauseZones = [];
    this.pauseReturnMode = 'fight';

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
    this.add.tileSprite(800, 450, 1500, 820, 'yard-floor-cold').setTint(0x68736c).setAlpha(0.08);
  }

  createArena() {
    this.add.rectangle(800, 450, 1420, 664, 0x0d1710).setStrokeStyle(2, COLORS.line, 1);
    this.yardFloor = this.add.tileSprite(800, 450, ARENA.width, ARENA.height, 'street-road-white').setTint(0x4e5558).setAlpha(0.98);
    this.yardOverlay = this.add.tileSprite(800, 450, ARENA.width, ARENA.height, 'street-sidewalk').setTint(0x859199).setAlpha(0.1);
    this.yardFrame = this.add.rectangle(800, 450, ARENA.width, ARENA.height, COLORS.yard, 0.12).setStrokeStyle(2, COLORS.yardEdge, 1);
    this.districtDecorRefs = [];

    this.barricades = this.physics.add.staticGroup();
    this.barrels = this.physics.add.staticGroup();
  }

  createGroups() {
    this.enemies = this.physics.add.group();
    this.bullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
    this.pickups = this.physics.add.group();
    this.blasts = this.add.group();
  }

  createPlayer() {
    this.playerShadow = this.add.image(800, 456, 'unit-shadow').setDepth(4).setAlpha(0.34);
    this.player = this.physics.add.image(800, 440, 'kenney-characters', 'survivor1_machine.png');
    this.player.setScale(1.26);
    this.player.setCircle(14, 12, 12);
    this.player.setCollideWorldBounds(true);
    this.player.setDamping(true);
    this.player.setDrag(0.0016);
    this.player.setMaxVelocity(260, 260);
    this.player.setDepth(5.4);
    this.physics.world.setBounds(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  }

  createHud() {
    this.add.rectangle(800, 52, 1440, 88, COLORS.panel).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(800, 846, 1440, 94, COLORS.panel).setStrokeStyle(2, COLORS.line, 1);

    this.add.rectangle(244, 52, 244, 58, COLORS.panelSoft).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(500, 52, 210, 58, COLORS.panelSoft).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(724, 52, 190, 58, COLORS.panelSoft).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(928, 52, 170, 58, COLORS.panelSoft).setStrokeStyle(2, COLORS.line, 1);
    this.add.rectangle(1174, 52, 300, 58, COLORS.panelSoft).setStrokeStyle(2, COLORS.line, 1);

    this.waveText = this.add.text(136, 20, 'Wave 1', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: COLORS.text
    });
    this.districtText = this.add.text(136, 48, 'South Fence', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '17px',
      color: COLORS.soft
    });
    this.timerText = this.add.text(420, 26, '00.0s', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '34px',
      color: '#fac752'
    });
    this.scoreText = this.add.text(650, 26, '0', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '34px',
      color: '#2ad47b'
    });
    this.healthText = this.add.text(858, 22, 'HP 6/6', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: COLORS.text
    });
    this.chainText = this.add.text(858, 50, 'CHAIN x0', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '17px',
      color: '#69c6ff'
    });
    this.eventText = this.add.text(1040, 18, 'Calm Window', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: '#fac752'
    });
    this.objectiveText = this.add.text(1040, 44, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '14px',
      color: '#dbe6d8',
      wordWrap: { width: 264 }
    });
    this.audioButton = this.createHudButton(1352, 18, 120, 44, 'AUDIO', () => {
      this.audioSystem.toggleMute();
      this.refreshHud();
    });

    this.statusText = this.add.text(136, 804, 'Lockdown active.', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: COLORS.text
    });
    this.storyText = this.add.text(136, 840, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: COLORS.soft,
      wordWrap: { width: 790 }
    });
    this.cooldownText = this.add.text(1004, 804, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: COLORS.soft,
      align: 'right',
      wordWrap: { width: 420 }
    });
    this.helperText = this.add.text(1004, 840, 'WASD move | hold click or Space to fire | Shift dash | Q fire can', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: '#d7e2d6',
      align: 'right',
      wordWrap: { width: 420 }
    });
  }

  createHudButton(x, y, width, height, label, onClick) {
    const button = this.add.rectangle(x, y, width, height, COLORS.panelGlass).setOrigin(0, 0);
    button.setStrokeStyle(2, COLORS.line, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '20px',
      color: COLORS.text
    }).setOrigin(0.5);
    const textBaseY = y + height / 2 + 1;
    text.setY(textBaseY);
    fitText(text, { width: width - 22, height: height - 12, minSize: 14, maxSize: 20, wrap: false });
    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    zone.on('pointerover', () => {
      button.y = y - 1;
      text.y = textBaseY - 1;
    });
    zone.on('pointerout', () => {
      button.y = y;
      text.y = textBaseY;
    });
    return { button, text, zone, textBaseY };
  }

  createOverlayButton(x, y, width, height, label, onClick, style) {
    const palette = style === 'secondary'
      ? { fill: COLORS.panelGlass, border: COLORS.line, text: COLORS.text }
      : { fill: COLORS.acid, border: 0x209555, text: '#081109' };

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, 0x000000, 0.24).setOrigin(0, 0).setDepth(42);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0).setDepth(42);
    button.setStrokeStyle(2, palette.border, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '26px',
      color: palette.text
    }).setOrigin(0.5).setDepth(43);
    const textBaseY = y + height / 2 + 2;
    text.setY(textBaseY);
    fitText(text, { width: width - 26, height: height - 14, minSize: 16, maxSize: 26, wrap: false });

    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setDepth(44).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    zone.on('pointerover', () => {
      button.y = y - 2;
      text.y = textBaseY - 2;
    });
    zone.on('pointerout', () => {
      button.y = y;
      text.y = textBaseY;
    });

    return { shadow, button, text, zone, textBaseY };
  }

  getDistrictForWave(wave) {
    return DISTRICTS.find((district, index) => {
      const start = index * 3 + 1;
      const end = start + 2;
      return wave >= start && wave <= end;
    }) || DISTRICTS[DISTRICTS.length - 1];
  }

  syncDistrictState(force = false) {
    const district = this.getDistrictForWave(this.wave);

    if (!force && this.currentDistrict?.id === district.id) {
      return district;
    }

    this.currentDistrict = district;
    this.applyDistrictLayout(district);
    this.showDistrictBanner(district);
    return district;
  }

  applyDistrictLayout(district) {
    this.districtDecorRefs.forEach((ref) => ref.destroy());
    this.districtDecorRefs = [];

    const refs = [];
    const graphics = this.add.graphics().setDepth(1.2);
    refs.push(graphics);

    if (district.id === 'south-fence') {
      this.yardFloor.setTexture('street-road-yellow');
      this.yardFloor.setTint(0x4c5257);
      this.yardOverlay.setTexture('street-sidewalk');
      this.yardOverlay.setTint(0x9aacb1);
      this.yardOverlay.setAlpha(0.12);
      refs.push(this.add.tileSprite(248, 450, 250, 604, 'street-grass').setTint(0x4a6a49).setDepth(1.1));
      refs.push(this.add.tileSprite(1352, 450, 250, 604, 'street-grass').setTint(0x4a6a49).setDepth(1.1));
      refs.push(this.add.tileSprite(420, 450, 94, 604, 'street-sidewalk').setTint(0x98aab1).setDepth(1.15));
      refs.push(this.add.tileSprite(1180, 450, 94, 604, 'street-sidewalk').setTint(0x98aab1).setDepth(1.15));
      graphics.fillStyle(0xf4cd70, 1);
      for (let y = 180; y < 700; y += 72) {
        graphics.fillRect(790, y, 20, 28);
      }
      graphics.lineStyle(4, 0xff8f59, 1);
      graphics.lineBetween(454, 188, 1146, 188);
      graphics.lineBetween(454, 214, 1146, 214);
    } else if (district.id === 'apartment-row') {
      this.yardFloor.setTexture('street-sidewalk');
      this.yardFloor.setTint(0xbec8bf);
      this.yardOverlay.setTexture('street-road-white');
      this.yardOverlay.setTint(0x474e51);
      this.yardOverlay.setAlpha(0.18);
      refs.push(this.add.tileSprite(800, 448, 332, 604, 'street-road-white').setTint(0x4a5052).setDepth(1.16));
      refs.push(this.add.tileSprite(250, 450, 250, 604, 'street-grass').setTint(0x4d6949).setDepth(1.12));
      refs.push(this.add.tileSprite(1350, 450, 250, 604, 'street-grass').setTint(0x4d6949).setDepth(1.12));
      refs.push(this.add.tileSprite(520, 246, 220, 122, 'street-sidewalk').setTint(0xd6dfd8).setDepth(1.18).setAlpha(0.82));
      refs.push(this.add.tileSprite(1110, 652, 236, 132, 'street-sidewalk').setTint(0xd6dfd8).setDepth(1.18).setAlpha(0.82));
      graphics.lineStyle(4, 0xecf3ef, 1);
      graphics.strokeRect(634, 146, 332, 604);
      graphics.lineBetween(632, 448, 968, 448);
      graphics.lineStyle(2, 0xf5cc6b, 0.9);
      graphics.lineBetween(800, 180, 800, 718);
    } else if (district.id === 'clinic-street') {
      this.yardFloor.setTexture('street-sidewalk');
      this.yardFloor.setTint(0xc0cdd4);
      this.yardOverlay.setTexture('street-road-white');
      this.yardOverlay.setTint(0x4d5459);
      this.yardOverlay.setAlpha(0.24);
      refs.push(this.add.tileSprite(800, 438, 1360, 188, 'street-road-white').setTint(0x4d5459).setDepth(1.16));
      refs.push(this.add.tileSprite(800, 232, 1360, 138, 'street-sidewalk').setTint(0xd5e0e7).setDepth(1.15).setAlpha(0.82));
      refs.push(this.add.tileSprite(800, 662, 1360, 118, 'street-sidewalk').setTint(0xd5e0e7).setDepth(1.15).setAlpha(0.82));
      graphics.fillStyle(0xf7f8f8, 1);
      for (let x = 236; x < 1366; x += 78) {
        graphics.fillRect(x, 356, 34, 164);
      }
    } else if (district.id === 'fuel-yard') {
      this.yardFloor.setTexture('street-dirt');
      this.yardFloor.setTint(0x8a6f5f);
      this.yardOverlay.setTexture('street-road-yellow');
      this.yardOverlay.setTint(0x4c5257);
      this.yardOverlay.setAlpha(0.38);
      refs.push(this.add.tileSprite(800, 492, 1180, 224, 'street-road-yellow').setTint(0x474d52).setDepth(1.16));
      refs.push(this.add.tileSprite(800, 206, 1180, 122, 'street-sidewalk').setTint(0xadb9bf).setDepth(1.14).setAlpha(0.7));
      refs.push(this.add.tileSprite(800, 694, 1180, 100, 'street-sidewalk').setTint(0xadb9bf).setDepth(1.14).setAlpha(0.68));
      graphics.lineStyle(4, 0xf5cc6b, 1);
      graphics.strokeRect(332, 318, 936, 348);
      for (let x = 378; x < 1220; x += 96) {
        graphics.lineBetween(x, 426, x + 42, 426);
      }
    } else {
      this.yardFloor.setTexture('street-road-white');
      this.yardFloor.setTint(0x5a6062);
      this.yardOverlay.setTexture('street-sidewalk');
      this.yardOverlay.setTint(0x91a59c);
      this.yardOverlay.setAlpha(0.2);
      refs.push(this.add.tileSprite(800, 188, 1360, 108, 'street-sidewalk').setTint(0xb1c1b8).setDepth(1.12));
      refs.push(this.add.tileSprite(800, 710, 1360, 98, 'street-sidewalk').setTint(0xb1c1b8).setDepth(1.12));
      refs.push(this.add.tileSprite(250, 450, 250, 604, 'street-road-white').setTint(0x464d50).setDepth(1.1).setAlpha(0.2));
      refs.push(this.add.tileSprite(1350, 450, 250, 604, 'street-road-white').setTint(0x464d50).setDepth(1.1).setAlpha(0.2));
      graphics.lineStyle(6, 0xf5cc6b, 1);
      graphics.strokeCircle(800, 450, 148);
      graphics.lineStyle(3, 0xecf4eb, 0.8);
      graphics.strokeCircle(800, 450, 102);
      graphics.lineBetween(800, 310, 800, 590);
      graphics.lineBetween(660, 450, 940, 450);
    }

    refs.push(this.add.image(292, 250, 'prop-bush').setScale(1.05).setDepth(1.22).setAlpha(0.84));
    refs.push(this.add.image(1288, 624, 'prop-rubble').setScale(1.12).setDepth(1.22).setAlpha(0.78));
    refs.push(this.add.image(1184, 236, 'prop-crate-small').setScale(1.25).setDepth(1.22).setAlpha(0.9));
    this.districtDecorRefs = refs;

    this.barricades.clear(true, true);
    district.layout.barricades.forEach(([x, y]) => {
      const barricade = this.barricades.create(x, y, 'barricade');
      barricade.setScale(1);
      barricade.refreshBody();
    });

    this.barrels.clear(true, true);
    district.layout.barrels.forEach(([x, y]) => {
      const barrel = this.barrels.create(x, y, 'barrel');
      barrel.triggered = false;
      barrel.refreshBody();
    });
  }

  showDistrictBanner(district) {
    const panel = this.add.rectangle(800, 116, 860, 78, 0x09130e, 0.88).setDepth(22).setStrokeStyle(2, COLORS.line, 1);
    const title = this.add.text(800, 92, district.name.toUpperCase(), {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '38px',
      color: COLORS.text
    }).setOrigin(0.5).setDepth(23);
    const body = this.add.text(800, 126, district.story, {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: COLORS.soft,
      wordWrap: { width: 760 }
    }).setOrigin(0.5, 0).setDepth(23);

    fitText(title, { width: 760, height: 38, minSize: 26, maxSize: 38 });
    fitText(body, { width: 760, height: 40, minSize: 14, maxSize: 18 });

    this.tweens.add({
      targets: [panel, title, body],
      alpha: 0,
      duration: 520,
      delay: 1800,
      onComplete: () => {
        panel.destroy();
        title.destroy();
        body.destroy();
      }
    });
  }

  bindInput() {
    this.keys = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
      fire: 'SPACE',
      dash: 'SHIFT',
      can: 'Q',
      pause: 'ESC'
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

    if (Phaser.Input.Keyboard.JustDown(this.keys.pause)) {
      if (this.mode === 'paused') {
        this.closePauseOverlay();
      } else if (this.mode === 'fight' || this.mode === 'draft') {
        this.openPauseOverlay();
      }
      this.refreshHud();
      return;
    }

    if (this.mode === 'paused') {
      this.refreshHud();
      return;
    }

    this.playerShadow.setPosition(this.player.x, this.player.y + 18);
    this.handlePlayerMovement(time);
    this.updateDrone(time, delta);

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

    if(this.mode==='fight' && time-this.lastDashAt<115)return;
    const speed = this.moveSpeed;
    this.playerMoveActive = moveX !== 0 || moveY !== 0;
    if (moveX !== 0 || moveY !== 0) {
      const vector = new Phaser.Math.Vector2(moveX, moveY).normalize().scale(speed);
      this.player.setVelocity(vector.x, vector.y);
    } else {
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
      this.invulnerableUntil = Math.max(this.invulnerableUntil, time + this.dashInvulnMs);
      if (this.dashBlastLevel > 0) {
        this.createExplosion(originX, originY, 48 + this.dashBlastLevel * 18, 18 + this.dashBlastLevel * 12, false);
      }
      this.audioSystem.click();
    }

    this.updatePlayerAppearance(time);
  }

  handleAim() {
    const target = this.getAimPoint();
    this.player.rotation = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
  }

  updatePlayerAppearance(time) {
    const firing = this.input.activePointer.isDown || this.keys.fire.isDown;
    const dashing = time - this.lastDashAt < 150;
    let frame = 'survivor1_stand.png';

    if (dashing) {
      frame = 'survivor1_reload.png';
    } else if (firing) {
      frame = Math.floor(time / 90) % 2 === 0 ? 'survivor1_machine.png' : 'survivor1_gun.png';
    } else if (this.playerMoveActive || this.player.body.speed > 24) {
      frame = Math.floor(time / 140) % 2 === 0 ? 'survivor1_hold.png' : 'survivor1_stand.png';
    }

    this.player.setFrame(frame);
    const bob = this.playerMoveActive ? Math.sin(time * 0.02) * 0.02 : 0;
    this.player.setScale(1.26 + bob);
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
      if (enemy.shadow) {
        enemy.shadow.setPosition(enemy.x, enemy.y + 16);
      }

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
      } else if (enemy.kind === 'crawler') {
        const drift = Math.sin(time * 0.008 + enemy.wobble) * 0.7;
        this.physics.velocityFromRotation(angle + drift, enemy.speed, enemy.body.velocity);
      } else if (enemy.kind === 'hazmat') {
        this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
      } else {
        this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
      }

      this.updateEnemyAppearance(enemy, time, distance);
      enemy.rotation = angle;
    });
  }

  updateEnemyAppearance(enemy, time, distance) {
    if (!enemy.frames?.length) {
      return;
    }

    let cadence = 200;
    if (enemy.kind === 'runner') {
      cadence = 90;
    } else if (enemy.kind === 'crawler') {
      cadence = 80;
    } else if (enemy.kind === 'boss') {
      cadence = 120;
    } else if (enemy.kind === 'brute') {
      cadence = 170;
    }

    const frameIndex = Math.floor((time + enemy.animSeed) / cadence) % enemy.frames.length;
    enemy.setFrame(enemy.frames[frameIndex]);

    let scale = enemy.baseScale;
    if (enemy.kind === 'crawler') {
      scale += Math.sin((time + enemy.animSeed) * 0.03) * 0.06;
    } else if (distance > 34) {
      scale += Math.sin((time + enemy.animSeed) * 0.018) * 0.03;
    }

    if (enemy.kind === 'boss') {
      scale += Math.sin((time + enemy.animSeed) * 0.012) * 0.04;
    }

    enemy.setScale(scale);
    if (enemy.shadow) {
      enemy.shadow.setScale(enemy.shadowBaseScale + Math.sin((time + enemy.animSeed) * 0.018) * 0.02);
    }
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
    const forwardX = Math.cos(baseAngle);
    const forwardY = Math.sin(baseAngle);
    const sideX = -forwardY;
    const sideY = forwardX;
    const muzzleX = this.player.x + forwardX * 28 + sideX * 2;
    const muzzleY = this.player.y + forwardY * 28 + sideY * 2;

    for (let index = 0; index < this.projectilesPerShot; index += 1) {
      const offset = (index - spreadCenter) * this.spreadAngle;
      const angle = baseAngle + offset;
      const spreadShift = (index - spreadCenter) * 5;
      const bullet = this.bullets.create(
        muzzleX + sideX * spreadShift,
        muzzleY + sideY * spreadShift,
        'bullet-round'
      );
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
    const crawlerGate = 40 - this.eventBias.crawler;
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
    } else if (this.wave >= 2 && roll > crawlerGate) {
      kind = 'crawler';
    }

    const table = {
      shambler: {
        frame: 'zoimbie1_stand.png',
        frames: ['zoimbie1_stand.png', 'zoimbie1_hold.png'],
        hp: 42,
        speed: 58 + this.wave * 1.2,
        score: 32,
        touch: 1,
        scale: 1.06,
        tint: 0x9bc56f
      },
      crawler: {
        frame: 'zoimbie1_hold.png',
        frames: ['zoimbie1_hold.png', 'zoimbie1_stand.png'],
        hp: 22 + this.wave * 2,
        speed: 82 + this.wave * 1.3,
        score: 36,
        touch: 1,
        scale: 0.84,
        tint: 0x7ecb61
      },
      runner: {
        frame: 'zoimbie1_gun.png',
        frames: ['zoimbie1_gun.png', 'zoimbie1_machine.png', 'zoimbie1_hold.png'],
        hp: 28 + this.wave,
        speed: 98 + this.wave * 1.7,
        score: 42,
        touch: 1,
        scale: 0.96,
        tint: 0xcf765d
      },
      spitter: {
        frame: 'zoimbie1_silencer.png',
        frames: ['zoimbie1_silencer.png', 'zoimbie1_hold.png'],
        hp: 36 + this.wave * 2,
        speed: 54 + this.wave,
        score: 50,
        touch: 1,
        scale: 1.04,
        tint: 0xc4dc76,
        spit: true
      },
      hazmat: {
        frame: 'robot1_machine.png',
        frames: ['robot1_machine.png', 'robot1_gun.png'],
        hp: 54 + this.wave * 4,
        speed: 64 + this.wave * 1.1,
        score: 68,
        touch: 1,
        scale: 1.04,
        tint: 0xd7df72,
        burst: true
      },
      brute: {
        frame: 'zoimbie1_machine.png',
        frames: ['zoimbie1_machine.png', 'zoimbie1_gun.png'],
        hp: 126 + this.wave * 14,
        speed: 43 + this.wave,
        score: 104,
        touch: 2,
        scale: 1.28,
        tint: 0x8da85f
      }
    };

    const config = table[kind];
    const enemy = this.enemies.create(x, y, 'kenney-characters', config.frame);
    enemy.kind = kind;
    enemy.hp = config.hp;
    enemy.speed = config.speed;
    enemy.scoreValue = config.score;
    enemy.touchDamage = config.touch;
    enemy.nextTouchAt = 0;
    enemy.nextSpitAt = 0;
    enemy.nextChargeAt = 0;
    enemy.wobble = Phaser.Math.FloatBetween(0, Math.PI * 2);
    enemy.animSeed = Phaser.Math.Between(0, 800);
    enemy.frames = config.frames;
    enemy.baseTint = config.tint;
    enemy.baseScale = config.scale;
    enemy.setTint(config.tint);
    enemy.setScale(config.scale);
    enemy.setDepth(kind === 'brute' ? 4 : 3);
    enemy.body.setAllowGravity(false);
    enemy.setCollideWorldBounds(true);
    enemy.shadowBaseScale = config.scale * 0.74;
    enemy.shadow = this.add.image(x, y + 16, 'unit-shadow').setDepth(enemy.depth - 0.1).setAlpha(0.26).setScale(enemy.shadowBaseScale);
  }

  spawnBoss() {
    const enemy = this.enemies.create(Phaser.Math.Between(ARENA.x + 80, ARENA.right - 80), ARENA.y + 22, 'kenney-characters', 'zoimbie1_machine.png');
    enemy.kind = 'boss';
    enemy.hp = 380 + this.wave * 46;
    enemy.speed = 44 + this.wave * 1.2;
    enemy.scoreValue = 420 + this.wave * 40;
    enemy.touchDamage = 2;
    enemy.nextTouchAt = 0;
    enemy.nextSpitAt = 0;
    enemy.nextChargeAt = this.time.now + 1200;
    enemy.animSeed = Phaser.Math.Between(0, 800);
    enemy.frames = ['zoimbie1_machine.png', 'zoimbie1_gun.png', 'zoimbie1_silencer.png'];
    enemy.baseTint = 0xd0d67d;
    enemy.baseScale = 1.54;
    enemy.setTint(enemy.baseTint);
    enemy.setScale(enemy.baseScale);
    enemy.setDepth(5);
    enemy.body.setAllowGravity(false);
    enemy.setCollideWorldBounds(true);
    enemy.shadowBaseScale = 1.2;
    enemy.shadow = this.add.image(enemy.x, enemy.y + 20, 'unit-shadow').setDepth(4.6).setAlpha(0.3).setScale(enemy.shadowBaseScale);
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
        enemy.setTint(enemy.baseTint ?? 0xffffff);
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
    enemy.shadow?.destroy();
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

    this.health = Math.max(0, this.health - amount);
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
    this.syncDistrictState(this.wave === 1);
    this.bossWave = this.wave % 3 === 0 || this.wave === CAMPAIGN_WAVES;
    this.waveTimeLeft = 20 + Math.min(16, this.wave * 1.5) + (this.bossWave ? 9 : 0);
    this.spawnBudget = 10 + this.wave * 5;
    this.spawnAccumulator = 300;
    this.waveBonus = 0;
    this.eventBias = { runner: 0, spitter: 0, hazmat: 0, brute: 0, crawler: 0 };
    this.supplyDropCount = 0;
    this.currentEvent = this.pickWaveEvent();
    Object.entries(this.currentDistrict.bias).forEach(([key, value]) => {
      this.eventBias[key] += value;
    });
    this.currentEvent.apply(this);
    this.clearOverlay();
    this.statusText.setText(this.bossWave ? `Boss wave ${this.wave}. ${this.currentDistrict.name} is breaking.` : `Wave ${this.wave} active. ${this.currentDistrict.name} holding.`);
    this.storyText.setText(this.currentDistrict.story);
    this.objectiveText.setText(this.currentDistrict.objective);
    this.eventText.setText(this.bossWave ? `BOSS | ${this.currentEvent.label}` : this.currentEvent.label);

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
    this.enemies.children.each((enemy) => enemy?.shadow?.destroy());
    this.enemies.clear(true, true);
    if (this.wave >= CAMPAIGN_WAVES) {
      this.finishRun(true);
      return;
    }

    this.statusText.setText(`Wave ${this.wave} cleared. Draft one upgrade.`);
    this.storyText.setText(`Route update: ${this.currentDistrict.name} stabilized. Gear up before the next breach.`);
    this.objectiveText.setText('Pick one upgrade and breach deeper.');
    this.eventText.setText('DRAFT WINDOW');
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
    panel.fillStyle(COLORS.panel, 1);
    panel.lineStyle(2, COLORS.line, 1);
    panel.fillRoundedRect(184, 164, 1232, 506, 28);
    panel.strokeRoundedRect(184, 164, 1232, 506, 28);
    this.overlayRefs.push(panel);

    const title = this.add.text(800, 206, `WAVE ${this.wave} CLEARED`, {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '48px',
      color: COLORS.text
    }).setOrigin(0.5).setDepth(31);
    const subtitle = this.add.text(800, 246, 'Pick one tool. The next district breach starts the moment you commit.', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: COLORS.soft
    }).setOrigin(0.5).setDepth(31);
    fitText(title, { width: 900, height: 48, minSize: 34, maxSize: 48 });
    fitText(subtitle, { width: 900, height: 28, minSize: 16, maxSize: 22 });
    this.overlayRefs.push(title, subtitle);

    choices.forEach((upgrade, index) => {
      this.createUpgradeCard(244 + index * 372, 320, 332, 270, upgrade);
    });
  }

  createUpgradeCard(x, y, width, height, upgrade) {
    const shadow = this.add.rectangle(x + 10, y + 12, width, height, 0x000000, 0.2).setOrigin(0, 0).setDepth(31);
    const card = this.add.rectangle(x, y, width, height, COLORS.panelSoft).setOrigin(0, 0).setDepth(31);
    card.setStrokeStyle(2, COLORS.line, 1);
    const header = this.add.rectangle(x, y, width, 62, upgrade.id === 'blast' ? COLORS.ember : COLORS.acid).setOrigin(0, 0).setDepth(31);
    const title = this.add.text(x + 20, y + 14, upgrade.label, {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '30px',
      color: upgrade.id === 'blast' ? '#1c0c09' : '#081109'
    }).setDepth(31);
    const body = this.add.text(x + 20, y + 84, upgrade.desc, {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '20px',
      color: COLORS.soft,
      wordWrap: { width: width - 40 },
      lineSpacing: 6
    }).setDepth(31);
    const take = this.add.text(x + 20, y + 212, 'TAKE UPGRADE', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '26px',
      color: COLORS.text
    }).setDepth(31);
    const flavor = this.add.text(x + 20, y + 238, 'One pick only. Next breach starts immediately.', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '14px',
      color: '#cfe2cf',
      wordWrap: { width: width - 40 }
    }).setDepth(31);

    fitText(title, { width: width - 40, height: 34, minSize: 20, maxSize: 30 });
    fitText(body, { width: width - 40, height: 108, minSize: 15, maxSize: 20 });
    fitText(take, { width: width - 40, height: 28, minSize: 20, maxSize: 26 });
    fitText(flavor, { width: width - 40, height: 34, minSize: 12, maxSize: 14 });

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
      take.y = y + 208;
      flavor.y = y + 234;
    });
    zone.on('pointerout', () => {
      card.y = y;
      header.y = y;
      title.y = y + 14;
      body.y = y + 84;
      take.y = y + 212;
      flavor.y = y + 238;
    });

    this.overlayRefs.push(shadow, card, header, title, body, take, flavor);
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
    this.storyText.setText(upgrade.desc);
  }

  clearOverlay() {
    this.overlayRefs.forEach((ref) => ref.destroy());
    this.overlayRefs = [];
    this.overlayZones.forEach((zone) => zone.destroy());
    this.overlayZones = [];
  }

  openPauseOverlay() {
    this.pauseReturnMode = this.mode;
    this.mode = 'paused';
    this.physics.world.pause();

    const overlay = this.add.rectangle(800, 450, 1600, 900, 0x000000, 0.5).setDepth(40);
    const panel = this.add.rectangle(800, 450, 620, 320, COLORS.panel, 1).setDepth(41).setStrokeStyle(2, COLORS.line, 1);
    const title = this.add.text(800, 336, 'LOCKDOWN PAUSED', {
      fontFamily: '"Black Ops One", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    }).setOrigin(0.5).setDepth(42);
    const body = this.add.text(800, 390, 'Resume the yard, or fall back to the main menu.\nEsc also resumes instantly.', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: COLORS.soft,
      align: 'center'
    }).setOrigin(0.5).setDepth(42);
    fitText(title, { width: 520, height: 40, minSize: 28, maxSize: 40 });
    fitText(body, { width: 500, height: 58, minSize: 16, maxSize: 22 });

    const resume = this.createOverlayButton(626, 490, 220, 56, 'RESUME', () => {
      this.audioSystem.click();
      this.closePauseOverlay();
    }, 'primary');
    const menu = this.createOverlayButton(862, 490, 220, 56, 'MAIN MENU', () => {
      this.audioSystem.click();
      this.clearPauseOverlay();
      this.scene.start('MenuScene');
    }, 'secondary');

    this.pauseRefs.push(overlay, panel, title, body, resume.shadow, resume.button, resume.text, menu.shadow, menu.button, menu.text);
    this.pauseZones.push(resume.zone, menu.zone);
    this.statusText.setText('Pause menu open.');
    this.storyText.setText('Resume to keep the run, or back out to the main menu.');
  }

  clearPauseOverlay() {
    this.pauseRefs.forEach((ref) => ref.destroy());
    this.pauseRefs = [];
    this.pauseZones.forEach((zone) => zone.destroy());
    this.pauseZones = [];
  }

  closePauseOverlay() {
    this.clearPauseOverlay();
    this.mode = this.pauseReturnMode;
    if (this.pauseReturnMode === 'fight') {
      this.physics.world.resume();
    } else {
      this.physics.world.pause();
    }
  }

  ensureDrone() {
    if (!this.drone) {
      this.drone = this.add.image(this.player.x + 34, this.player.y - 26, 'drone-escort').setDepth(6);
    }
  }

  updateDrone(time, delta) {
    if (!this.drone) {
      return;
    }

    this.droneOrbit += Math.min(50, delta) * 0.0024;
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
    this.districtText.setText(`${this.currentDistrict?.name ?? 'South Fence'} | ${this.currentDistrict?.range ?? '1-3'}`);
    this.timerText.setText(`${this.waveTimeLeft.toFixed(1)}s`);
    this.scoreText.setText(this.score.toLocaleString());
    this.healthText.setText(`HP ${this.health}/${this.maxHealth}`);
    this.chainText.setText(`CHAIN x${this.comboCount}`);
    this.cooldownText.setText(
      `Dash ${dashLeft <= 0 ? 'ready' : `${dashLeft.toFixed(1)}s`}\nFire can ${canLeft <= 0 ? 'ready' : `${canLeft.toFixed(1)}s`}`
    );
    this.audioButton.text.setText(this.audioSystem.isMuted() ? 'MUTED' : 'AUDIO');

    fitText(this.waveText, { width: 188, height: 28, minSize: 20, maxSize: 28 });
    fitText(this.districtText, { width: 196, height: 18, minSize: 13, maxSize: 17 });
    fitText(this.timerText, { width: 164, height: 34, minSize: 22, maxSize: 34, wrap: false });
    fitText(this.scoreText, { width: 150, height: 34, minSize: 20, maxSize: 34, wrap: false });
    fitText(this.healthText, { width: 120, height: 28, minSize: 18, maxSize: 28, wrap: false });
    fitText(this.chainText, { width: 120, height: 18, minSize: 12, maxSize: 17, wrap: false });
    fitText(this.eventText, { width: 264, height: 24, minSize: 14, maxSize: 22, wrap: false });
    fitText(this.objectiveText, { width: 264, height: 34, minSize: 10, maxSize: 14 });
    fitText(this.statusText, { width: 790, height: 30, minSize: 18, maxSize: 28 });
    fitText(this.storyText, { width: 790, height: 42, minSize: 14, maxSize: 18 });
    fitText(this.cooldownText, { width: 420, height: 42, minSize: 14, maxSize: 18 });
    fitText(this.helperText, { width: 420, height: 42, minSize: 13, maxSize: 18 });
    fitText(this.audioButton.text, { width: 92, height: 20, minSize: 14, maxSize: 20, wrap: false });
    this.audioButton.text.setY(this.audioButton.textBaseY);
  }

  finishRun(won = false) {
    if (this.mode === 'dead') {
      return;
    }

    this.mode = 'dead';
    this.physics.world.pause();
    this.clearOverlay();
    this.enemies.children.each((enemy) => enemy?.shadow?.destroy());
    this.audioSystem.loss();

    const nextProfile = applyRunResult(this.profile, {
      wave: this.wave,
      score: this.score,
      kills: this.kills,
      won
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
          bestScore: nextProfile.stats.bestScore,
          won,
          districtName: this.currentDistrict?.name ?? 'South Fence'
        }
      });
    });
  }
}
