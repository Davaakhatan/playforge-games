import Phaser from 'phaser';
import {
  getSelectedSkin,
  getProfileStats,
  getUnlockedSkinIds,
  getNewlyUnlockedSkins
} from '../utils/profile.js';

const BEST_HAUL_KEY = 'oneMoreRoomBestHaul';
const BEST_ROOM_KEY = 'oneMoreRoomBestRoom';
const BEST_FLOW_KEY = 'oneMoreRoomBestFlow';

const SECTOR_THEMES = [
  {
    id: 'ember-yard',
    name: 'EMBER YARD',
    wash: 0xff7f3f,
    halo: 0xffd166,
    obstacleTint: 0x9b6440,
    droneTint: 0xff8f78,
    bruteTint: 0xc47a44,
    turretTint: 0xffcf82,
    accent: '#ffd166'
  },
  {
    id: 'brass-vault',
    name: 'BRASS VAULT',
    wash: 0xd6b24b,
    halo: 0xfff0b0,
    obstacleTint: 0x8e7036,
    droneTint: 0xd8be72,
    bruteTint: 0xffc875,
    turretTint: 0xffe1a8,
    accent: '#ffe19f'
  },
  {
    id: 'midnight-archive',
    name: 'MIDNIGHT ARCHIVE',
    wash: 0x735dff,
    halo: 0xd2b2ff,
    obstacleTint: 0x5a4678,
    droneTint: 0xa591ff,
    bruteTint: 0xbf8cff,
    turretTint: 0xe4ccff,
    accent: '#d7c0ff'
  },
  {
    id: 'glacier-relay',
    name: 'GLACIER RELAY',
    wash: 0x59b7ff,
    halo: 0xb7f0ff,
    obstacleTint: 0x53738a,
    droneTint: 0x93d8ff,
    bruteTint: 0x7ef0ff,
    turretTint: 0xd8fbff,
    accent: '#bdefff'
  },
  {
    id: 'solar-foundry',
    name: 'SOLAR FOUNDRY',
    wash: 0xffb347,
    halo: 0xffee9d,
    obstacleTint: 0x8d6238,
    droneTint: 0xffd17d,
    bruteTint: 0xffa561,
    turretTint: 0xfff1c3,
    accent: '#ffe0a0'
  },
  {
    id: 'toxic-atrium',
    name: 'TOXIC ATRIUM',
    wash: 0x8bc34a,
    halo: 0xdfff9e,
    obstacleTint: 0x587334,
    droneTint: 0xc7ff7c,
    bruteTint: 0x9ae25d,
    turretTint: 0xebffc4,
    accent: '#dfff9d'
  },
  {
    id: 'blacksite-spire',
    name: 'BLACKSITE SPIRE',
    wash: 0x6172ff,
    halo: 0xc4cbff,
    obstacleTint: 0x49527d,
    droneTint: 0x9ba9ff,
    bruteTint: 0x7f8af5,
    turretTint: 0xe4e7ff,
    accent: '#d3d9ff'
  },
  {
    id: 'null-chapel',
    name: 'NULL CHAPEL',
    wash: 0xff83c8,
    halo: 0xffd8ef,
    obstacleTint: 0x7a4f63,
    droneTint: 0xffb7df,
    bruteTint: 0xff98c8,
    turretTint: 0xffe3f2,
    accent: '#ffd4ec'
  }
];

const ROOM_MODIFIERS = [
  {
    id: 'rush',
    name: 'RUSH',
    description: 'More enemies. Faster movers. Better payouts.',
    enemyCountBonus: 2,
    enemySpeedMult: 1.15,
    rewardMult: 1.18
  },
  {
    id: 'fortified',
    name: 'FORTIFIED',
    description: 'Thicker targets. Better room bonuses.',
    enemyHpMult: 1.24,
    rewardMult: 1.2
  },
  {
    id: 'volatile',
    name: 'VOLATILE',
    description: 'Enemy shots run hotter and faster.',
    enemyBulletSpeedBonus: 70,
    rewardMult: 1.16
  },
  {
    id: 'recovery',
    name: 'RECOVERY',
    description: 'Lighter room. Free repair after the clear.',
    enemyCountBonus: -2,
    healOnClear: 1,
    rewardMult: 0.94
  },
  {
    id: 'pinch',
    name: 'PINCH',
    description: 'Extra cover. Tighter lanes. Better salvage.',
    extraObstacleCount: 1,
    rewardMult: 1.14
  },
  {
    id: 'sniper-nest',
    name: 'SNIPER NEST',
    description: 'Seers and hotter shots crowd the room.',
    enemyBulletSpeedBonus: 90,
    seerBonus: 2,
    rewardMult: 1.22
  },
  {
    id: 'hunter-grid',
    name: 'HUNTER GRID',
    description: 'More elite bodies and richer kill payouts.',
    eliteBias: 1,
    enemyCountBonus: 1,
    rewardMult: 1.24
  },
  {
    id: 'sealed',
    name: 'SEALED',
    description: 'Extra cover and heavier targets.',
    extraObstacleCount: 2,
    enemyHpMult: 1.1,
    rewardMult: 1.22
  }
];

const WARDEN_MODIFIER = {
  id: 'lockdown',
  name: 'LOCKDOWN',
  description: 'Dense room, harder fire, and a warden payout spike.',
  enemyCountBonus: 1,
  enemyHpMult: 1.08,
  enemyBulletSpeedBonus: 55,
  extraObstacleCount: 1,
  rewardMult: 1.32
};

const CONTRACTS = [
  {
    id: 'no-breach',
    name: 'NO BREACH',
    description: 'Finish without dashing.',
    rewardLabel: '+1 reroll + cash'
  },
  {
    id: 'clean-cut',
    name: 'CLEAN CUT',
    description: 'Take no damage this room.',
    rewardLabel: '+1 patch + cash'
  },
  {
    id: 'tempo',
    name: 'TEMPO CUT',
    description: 'Clear before the timer burns out.',
    rewardLabel: '+1 next-room ward + cash'
  },
  {
    id: 'hold-line',
    name: 'HOLD THE LINE',
    description: 'Finish with every ward intact.',
    rewardLabel: '+4% salvage + cash',
    requiresWard: true
  },
  {
    id: 'warden-bounty',
    name: 'WARDEN BOUNTY',
    description: 'Drop the warden before the clock burns out.',
    rewardLabel: '+1 reroll + patch + cash',
    wardenOnly: true
  }
];

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('game');
    this.audioManager?.bindSceneInput(this);
    this.skin = getSelectedSkin();
    this.previousUnlockedSkinIds = getUnlockedSkinIds(getProfileStats());

    this.bounds = new Phaser.Geom.Rectangle(124, 108, 1118, 552);
    this.rng = new Phaser.Math.RandomDataGenerator([`${Date.now()}`]);
    this.startedAt = this.time.now;
    this.isTouchDevice = this.sys.game.device.input.touch;

    this.roomNumber = 0;
    this.haul = 0;
    this.kills = 0;
    this.maxHealth = 5;
    this.health = 5;
    this.damage = 18;
    this.fireDelay = 320;
    this.moveSpeed = 265;
    this.pierce = 0;
    this.greedBonus = 0;
    this.salvageRatio = 0.35;
    this.perfectBonusBoost = 0;
    this.dashCooldown = 1700;
    this.dashDamage = 34;
    this.deathBurstDamage = 0;
    this.roomBonusBoost = 0;
    this.contractRewardMult = 0;
    this.sectorDividendBonus = 0;
    this.baseWardCharges = 0;
    this.roomWardCharges = 0;
    this.roomStartingWardCharges = 0;
    this.bonusNextRoomWards = 0;
    this.rerolls = 2;
    this.lastShotAt = -9999;
    this.lastDashAt = -9999;
    this.dashActiveUntil = 0;
    this.invulnerableUntil = 0;
    this.lastTrailAt = 0;
    this.choiceActive = false;
    this.runEnded = false;
    this.roomDamageTaken = 0;
    this.roomStartedAt = 0;
    this.roomDashed = false;
    this.contractsCleared = 0;
    this.perfectChain = 0;
    this.bestPerfectChainThisRun = 0;
    this.isWardenRoom = false;
    this.currentSector = SECTOR_THEMES[0];
    this.currentModifier = ROOM_MODIFIERS[0];
    this.currentContract = null;
    this.choiceOptions = [];
    this.upgradeHistory = [];
    this.pendingDashFromTouch = false;
    this.touchState = {
      up: false,
      down: false,
      left: false,
      right: false
    };
    this.lastMoveDir = new Phaser.Math.Vector2(1, 0);

    this.physics.world.setBounds(this.bounds.x, this.bounds.y, this.bounds.width, this.bounds.height);
    this.cameras.main.setBackgroundColor('#120d0a');

    this.drawBackdrop();
    this.createGroups();
    this.createPlayer();
    this.createControls();
    this.createUi();
    this.createChoiceUi();
    this.createTouchControls();
    this.buildUpgradeCatalog();
    this.setupCollisions();
    this.startNextRoom();
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x120d0a, 1);
    graphics.fillRect(0, 0, 1366, 768);

    graphics.fillStyle(0x1a110d, 1);
    graphics.fillRect(this.bounds.x - 22, this.bounds.y - 22, this.bounds.width + 44, this.bounds.height + 44);

    graphics.fillStyle(0x20140e, 1);
    graphics.fillRect(this.bounds.x, this.bounds.y, this.bounds.width, this.bounds.height);

    graphics.lineStyle(2, 0xffd166, 0.14);
    for (let x = this.bounds.x; x <= this.bounds.right; x += 48) {
      graphics.lineBetween(x, this.bounds.y, x, this.bounds.bottom);
    }

    for (let y = this.bounds.y; y <= this.bounds.bottom; y += 48) {
      graphics.lineBetween(this.bounds.x, y, this.bounds.right, y);
    }

    graphics.lineStyle(4, 0xffd166, 0.22);
    graphics.strokeRect(this.bounds.x - 4, this.bounds.y - 4, this.bounds.width + 8, this.bounds.height + 8);

    graphics.fillStyle(0xff8b3d, 0.05);
    graphics.fillCircle(this.bounds.centerX, this.bounds.centerY, 290);
    graphics.fillStyle(0xffd166, 0.03);
    graphics.fillCircle(this.bounds.centerX, this.bounds.centerY, 180);

    this.sectorWash = this.add.rectangle(this.bounds.centerX, this.bounds.centerY, this.bounds.width, this.bounds.height, 0xff7f3f, 0.08)
      .setDepth(1);

    this.sectorHalo = this.add.circle(this.bounds.centerX, this.bounds.centerY, 244, 0xffd166, 0.06)
      .setDepth(2)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.roomGlow = this.add.rectangle(this.bounds.centerX, this.bounds.centerY, this.bounds.width + 30, this.bounds.height + 30, 0xff8b3d, 0.08)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3);

    this.lowHealthGlow = this.add.rectangle(this.bounds.centerX, this.bounds.centerY, this.bounds.width + 20, this.bounds.height + 20, 0xff5a54, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(4);

    this.add.rectangle(683, 42, 1366, 84, 0x130d0b, 0.92);
    this.add.rectangle(683, 728, 1366, 80, 0x130d0b, 0.92);
  }

  createGroups() {
    this.obstacles = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group();
    this.playerBullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
  }

  createPlayer() {
    this.playerShadow = this.add.ellipse(this.bounds.centerX, this.bounds.centerY + 20, 42, 16, 0x000000, 0.36)
      .setDepth(8);

    this.player = this.physics.add.sprite(this.bounds.centerX, this.bounds.centerY, 'omr-player')
      .setDepth(20)
      .setScale(0.44)
      .setCollideWorldBounds(true)
      .setDamping(true)
      .setDrag(0.08)
      .setMaxVelocity(980, 980);

    this.player.body.setCircle(26, 38, 38);
    this.player.setTint(this.skin.playerTint);
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
      dash: 'SPACE',
      dashAlt: 'SHIFT'
    });
  }

  createUi() {
    this.topLeftHud = this.add.rectangle(244, 42, 352, 64, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.topCenterHud = this.add.rectangle(592, 42, 250, 64, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.topRightHud = this.add.rectangle(890, 42, 296, 64, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.topUtilityHud = this.add.rectangle(1194, 42, 244, 64, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.bottomLeftHud = this.add.rectangle(234, 704, 296, 72, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.bottomCenterHud = this.add.rectangle(683, 704, 360, 72, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);
    this.bottomRightHud = this.add.rectangle(1092, 704, 312, 72, 0x1a100c, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.12)
      .setDepth(49);

    this.roomText = this.add.text(96, 18, 'ROOM 1', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '26px',
      color: '#fff4d1',
      letterSpacing: 1
    }).setDepth(50);

    this.haulText = this.add.text(264, 18, '$0', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '24px',
      color: '#ffd166',
      letterSpacing: 1
    }).setDepth(50);

    this.salvageText = this.add.text(476, 18, 'BUST $0', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      color: '#d7b37d'
    }).setDepth(50);

    this.flowText = this.add.text(476, 44, 'FLOW x1', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#f2d7a2'
    }).setDepth(50);

    this.sectorText = this.add.text(96, 44, 'S1 | EMBER YARD', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#ffd08a',
      letterSpacing: 1,
      wordWrap: { width: 228 }
    }).setDepth(50);

    this.upgradeText = this.add.text(100, 680, 'PERKS: none yet', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#d8b882',
      wordWrap: { width: 258 },
      lineSpacing: 4
    }).setDepth(50);

    this.objectiveText = this.add.text(683, 684, 'Clear the chamber.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#fff0cc',
      align: 'center',
      wordWrap: { width: 320 },
      lineSpacing: 4
    }).setOrigin(0.5).setDepth(50);

    this.contractText = this.add.text(954, 676, 'Contract: none yet.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#d8b882',
      wordWrap: { width: 248 },
      lineSpacing: 3
    }).setDepth(50);

    this.modifierText = this.add.text(954, 702, 'Modifier: standard room.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#d8b882',
      wordWrap: { width: 248 },
      lineSpacing: 3
    }).setDepth(50);

    this.dashText = this.add.text(766, 18, 'BREACH READY', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      color: '#ffd08a'
    }).setDepth(50);

    this.metaText = this.add.text(766, 44, 'REROLLS 2', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#d8b882',
      wordWrap: { width: 248 }
    }).setDepth(50);

    this.warningText = this.add.text(683, 84, 'LOW HP', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '26px',
      color: '#ff9b8c',
      letterSpacing: 3
    }).setOrigin(0.5).setDepth(55).setVisible(false);

    this.healthIcon = this.add.image(1104, 41, 'omr-heart')
      .setScale(0.5)
      .setDepth(50);
    this.healthText = this.add.text(1124, 41, 'HP 5/5', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '22px',
      color: '#ffd166',
      letterSpacing: 1
    }).setOrigin(0, 0.5).setDepth(50);

    this.muteButton = this.createButton(1258, 41, 96, 44, this.audioManager?.getMuteLabel() ?? 'MUTE', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 18, 0x28170f, '#ffd166');
    this.muteButton.bg.setDepth(51);
    this.muteButton.label.setDepth(52);

    this.bottomHudElements = [
      this.bottomLeftHud,
      this.bottomCenterHud,
      this.bottomRightHud,
      this.upgradeText,
      this.objectiveText,
      this.contractText,
      this.modifierText
    ];
  }

  createChoiceUi() {
    this.choicePanel = this.add.rectangle(683, 402, 1008, 452, 0x1a100c, 0.97)
      .setStrokeStyle(2, 0xffd166, 0.26)
      .setDepth(60)
      .setVisible(false);

    this.choiceTitle = this.add.text(683, 224, 'ROOM CLEARED', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '44px',
      color: '#fff4d1',
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(61).setVisible(false);

    this.choiceSubtitle = this.add.text(683, 282, 'Take a perk and push deeper, or cash out the haul now.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '17px',
      color: '#ffd08a',
      align: 'center',
      wordWrap: { width: 760 }
    }).setOrigin(0.5).setDepth(61).setVisible(false);

    this.choiceRiskText = this.add.text(683, 326, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#dfb78a',
      align: 'center',
      wordWrap: { width: 760 }
    }).setOrigin(0.5).setDepth(61).setVisible(false);

    this.choiceHelperText = this.add.text(683, 610, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#ccb083',
      align: 'center',
      wordWrap: { width: 760 }
    }).setOrigin(0.5).setDepth(61).setVisible(false);

    const cardX = [390, 683, 976];
    this.choiceCards = cardX.map((x) => this.createChoiceCard(x, 446));

    this.rerollButton = this.createButton(554, 572, 220, 54, 'REROLL 2', () => this.rerollChoices(), 24, 0x24140f, '#f5ddaf');
    this.rerollButton.bg.setDepth(61).setVisible(false);
    this.rerollButton.label.setDepth(62).setVisible(false);
    this.rerollButton.bg.input.enabled = false;

    this.cashButton = this.createButton(822, 572, 308, 54, 'CASH OUT', () => this.cashOut(), 24, 0x2c170f, '#fff0cc');
    this.cashButton.bg.setDepth(61).setVisible(false);
    this.cashButton.label.setDepth(62).setVisible(false);
    this.cashButton.bg.input.enabled = false;
  }

  createTouchControls() {
    this.input.on('gameout',()=>{for(const k in this.touchState)this.touchState[k]=false});
    this.touchButtons = [];

    if (!this.isTouchDevice) {
      return;
    }

    const padStyle = { fill: 0x2c190f, alpha: 0.82, stroke: 0xffd166 };
    const left = this.createTouchButton(144, 616, 88, 88, 'L', padStyle, () => this.setTouchDirection('left', true), () => this.setTouchDirection('left', false));
    const right = this.createTouchButton(276, 616, 88, 88, 'R', padStyle, () => this.setTouchDirection('right', true), () => this.setTouchDirection('right', false));
    const up = this.createTouchButton(210, 550, 88, 88, 'U', padStyle, () => this.setTouchDirection('up', true), () => this.setTouchDirection('up', false));
    const down = this.createTouchButton(210, 682, 88, 88, 'D', padStyle, () => this.setTouchDirection('down', true), () => this.setTouchDirection('down', false));
    const dash = this.createTouchButton(1188, 622, 198, 96, 'BREACH', { fill: 0x442311, alpha: 0.92, stroke: 0xffd166 }, () => this.triggerTouchDash(), null, true);

    this.touchButtons.push(left, right, up, down, dash);
    this.touchPadLabel = this.add.text(210, 486, 'TOUCH MOVE', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#c7a777',
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(53);

    this.touchDashLabel = this.add.text(1188, 548, 'TOUCH DASH', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#c7a777',
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(53);
  }

  createTouchButton(x, y, width, height, label, style, onDown, onUp, rounded = false) {
    const bg = rounded
      ? this.add.rectangle(x, y, width, height, style.fill, style.alpha)
      : this.add.circle(x, y, width * 0.5, style.fill, style.alpha);

    bg.setStrokeStyle(2, style.stroke, 0.3)
      .setDepth(52)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: false });

    const text = this.add.text(x, y, label, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: rounded ? '28px' : '26px',
      color: '#fff4d1',
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(53).setScrollFactor(0);

    if (onDown) {
      bg.on('pointerdown', () => onDown());
    }

    if (onUp) {
      const release = () => onUp();
      bg.on('pointerup', release);
      bg.on('pointerout', release);
    }

    return { bg, text, label, key: label };
  }

  setTouchDirection(direction, value) {
    this.touchState[direction] = value;
    this.refreshTouchControls();
  }

  triggerTouchDash() {
    this.pendingDashFromTouch = true;
    this.refreshTouchControls();
  }

  refreshTouchControls() {
    if (!this.isTouchDevice) {
      return;
    }

    this.touchButtons.forEach((button) => {
      if (button.label === 'BREACH') {
        const ready = this.time.now >= this.lastDashAt + this.dashCooldown;
        button.bg.setFillStyle(ready ? 0x4a2612 : 0x2b1811, ready ? 0.94 : 0.72);
        button.text.setAlpha(ready ? 1 : 0.55);
        return;
      }

      const keyMap = { L: 'left', R: 'right', U: 'up', D: 'down' };
      const active = this.touchState[keyMap[button.label]];
      button.bg.setFillStyle(active ? 0x5a3119 : 0x2c190f, active ? 0.98 : 0.82);
      button.text.setAlpha(active ? 1 : 0.82);
    });
  }

  buildUpgradeCatalog() {
    this.upgradeCatalog = [
      {
        id: 'damage',
        title: 'Hard Caliber',
        description: '+8 weapon damage.',
        apply: () => {
          this.damage += 8;
        }
      },
      {
        id: 'rpm',
        title: 'Quick Hands',
        description: 'Fire 16% faster.',
        apply: () => {
          this.fireDelay = Math.max(120, Math.round(this.fireDelay * 0.84));
        }
      },
      {
        id: 'speed',
        title: 'Light Boots',
        description: '+30 move speed and shorter dash cooldown.',
        apply: () => {
          this.moveSpeed += 30;
          this.dashCooldown = Math.max(700, this.dashCooldown - 140);
        }
      },
      {
        id: 'pierce',
        title: 'Drill Rounds',
        description: 'Shots pierce one extra target.',
        apply: () => {
          this.pierce += 1;
        }
      },
      {
        id: 'plating',
        title: 'Patch Plating',
        description: '+1 max health and heal 1.',
        apply: () => {
          this.maxHealth += 1;
          this.health = Math.min(this.maxHealth, this.health + 1);
        }
      },
      {
        id: 'greed',
        title: 'Golden Circuit',
        description: '+20% haul from kills and room bonuses.',
        apply: () => {
          this.greedBonus += 0.2;
        }
      },
      {
        id: 'salvage',
        title: 'Insurance Stamp',
        description: 'Bust salvage rises by 10%.',
        apply: () => {
          this.salvageRatio = Math.min(0.85, this.salvageRatio + 0.1);
        }
      },
      {
        id: 'impact',
        title: 'Breach Frame',
        description: 'Dash collisions hit much harder.',
        apply: () => {
          this.dashDamage += 18;
        }
      },
      {
        id: 'loaded-dice',
        title: 'Loaded Dice',
        description: '+1 reroll and better perfect bonuses.',
        apply: () => {
          this.rerolls += 1;
          this.perfectBonusBoost += 0.1;
        }
      },
      {
        id: 'ghost-lining',
        title: 'Ghost Lining',
        description: 'Start every room with a ward charge.',
        apply: () => {
          this.baseWardCharges += 1;
          this.roomWardCharges += 1;
        }
      },
      {
        id: 'cascade-shells',
        title: 'Cascade Shells',
        description: 'Enemy deaths blast nearby threats.',
        apply: () => {
          this.deathBurstDamage += 18;
        }
      },
      {
        id: 'contract-broker',
        title: 'Contract Broker',
        description: 'Contract rewards and sector dividends pay more.',
        apply: () => {
          this.contractRewardMult += 0.35;
          this.sectorDividendBonus += 0.2;
        }
      },
      {
        id: 'deep-pockets',
        title: 'Deep Pockets',
        description: 'Immediate cash plus stronger room bonuses.',
        apply: () => {
          this.haul += 180 + (this.roomNumber * 24);
          this.roomBonusBoost += 0.12;
        }
      }
    ];
  }

  getSectorLevel(roomNumber = this.roomNumber) {
    return Math.floor((Math.max(1, roomNumber) - 1) / 4) + 1;
  }

  getSectorTheme(roomNumber = this.roomNumber) {
    const index = (this.getSectorLevel(roomNumber) - 1) % SECTOR_THEMES.length;
    return SECTOR_THEMES[index];
  }

  pickRoomModifier() {
    if (this.isWardenRoom) {
      return WARDEN_MODIFIER;
    }

    if (this.roomNumber === 1) {
      return {
        id: 'steady',
        name: 'STEADY',
        description: 'No tricks yet. Learn the room and survive.',
        rewardMult: 1
      };
    }

    return this.rng.pick(ROOM_MODIFIERS);
  }

  pickRoomContract() {
    if (this.roomNumber === 1) {
      return null;
    }

    const pool = CONTRACTS.filter((contract) => {
      if (contract.wardenOnly && !this.isWardenRoom) {
        return false;
      }

      if (!contract.wardenOnly && this.isWardenRoom && contract.id === 'tempo') {
        return false;
      }

      if (contract.requiresWard && this.roomWardCharges <= 0) {
        return false;
      }

      return !contract.wardenOnly || this.isWardenRoom;
    });

    if (pool.length === 0) {
      return null;
    }

    const contract = { ...this.rng.pick(pool) };

    if (contract.id === 'tempo') {
      contract.deadlineMs = Math.max(9500, 15500 - (this.roomNumber * 260));
    } else if (contract.id === 'warden-bounty') {
      contract.deadlineMs = Math.max(12000, 20500 - (this.roomNumber * 210));
    }

    return contract;
  }

  applySectorTheme() {
    const accent = this.currentSector.accent;
    this.sectorWash.setFillStyle(this.currentSector.wash, 0.08);
    this.sectorHalo.setFillStyle(this.currentSector.halo, 0.06);
    this.roomGlow.setFillStyle(this.currentSector.wash, this.isWardenRoom ? 0.12 : 0.08);
    this.sectorText.setText(`SECTOR ${this.getSectorLevel()} | ${this.currentSector.name}`);
    this.sectorText.setColor(accent);
    this.modifierText.setText(`Modifier: ${this.currentModifier.name} - ${this.currentModifier.description}`);
    this.modifierText.setColor(accent);
    this.flowText.setColor(accent);
  }

  setupCollisions() {
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.enemies, this.obstacles);
    this.physics.add.collider(this.playerBullets, this.obstacles, (bullet) => bullet.destroy());
    this.physics.add.collider(this.enemyBullets, this.obstacles, (bullet) => bullet.destroy());

    this.physics.add.overlap(this.playerBullets, this.enemies, this.handlePlayerBulletHit, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.handlePlayerEnemyOverlap, null, this);
    this.physics.add.overlap(this.player, this.enemyBullets, this.handleEnemyBulletHit, null, this);
  }

  createChoiceCard(x, y) {
    const bg = this.add.rectangle(x, y, 240, 186, 0x2c190f, 1)
      .setStrokeStyle(2, 0xffd166, 0.28)
      .setDepth(61)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    const title = this.add.text(x, y - 46, '', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '22px',
      color: '#fff4d1',
      align: 'center',
      wordWrap: { width: 188 }
    }).setOrigin(0.5).setDepth(62).setVisible(false);

    const body = this.add.text(x, y + 8, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#f7dfb7',
      align: 'center',
      wordWrap: { width: 188 },
      lineSpacing: 2
    }).setOrigin(0.5).setDepth(62).setVisible(false);

    const footer = this.add.text(x, y + 68, 'TAKE PERK', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#d4b07a',
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(62).setVisible(false);

    const card = { bg, title, body, footer, option: null };

    bg.on('pointerover', () => {
      if (!this.choiceActive) {
        return;
      }
      bg.setFillStyle(0x3a2215, 1);
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(0x2c190f, 1);
    });

    bg.on('pointerdown', () => {
      if (!this.choiceActive || !card.option) {
        return;
      }
      this.selectUpgrade(card.option);
    });

    bg.input.enabled = false;
    return card;
  }

  createButton(x, y, width, height, label, onClick, fontSize = 28, fillColor = 0x2a1811, textColor = '#fff4d1') {
    const bg = this.add.rectangle(x, y, width, height, fillColor, 1)
      .setStrokeStyle(2, 0xffd166, 0.28)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: `${fontSize}px`,
      color: textColor,
      letterSpacing: 1
    }).setOrigin(0.5);

    bg.on('pointerover', () => bg.setFillStyle(Math.min(fillColor + 0x111111, 0xffffff), 1));
    bg.on('pointerout', () => bg.setFillStyle(fillColor, 1));
    bg.on('pointerdown', () => onClick());

    return { bg, label: text };
  }

  startNextRoom() {
    this.roomNumber += 1;
    this.choiceActive = false;
    this.isWardenRoom = this.roomNumber % 5 === 0;
    this.currentSector = this.getSectorTheme(this.roomNumber);
    this.currentModifier = this.pickRoomModifier();
    this.roomDamageTaken = 0;
    this.roomWardCharges = this.baseWardCharges + this.bonusNextRoomWards;
    this.roomStartingWardCharges = this.roomWardCharges;
    this.bonusNextRoomWards = 0;
    this.roomStartedAt = this.time.now;
    this.roomDashed = false;
    this.pendingDashFromTouch = false;
    this.hideChoiceUi();
    this.clearDynamicObjects();
    this.generateRoomLayout();
    this.applySectorTheme();
    this.currentContract = this.pickRoomContract();

    const playerSpawn = this.findPlayerSpawnPoint();
    this.player.setPosition(playerSpawn.x, playerSpawn.y);
    this.player.setVelocity(0, 0);
    this.player.setTint(this.skin.playerTint);
    this.player.alpha = 1;

    this.spawnRoomEnemies();

    const roomBanner = this.isWardenRoom ? `WARDEN ROOM ${this.roomNumber}` : `ROOM ${this.roomNumber}`;
    const roomColor = this.isWardenRoom ? '#ffb09a' : this.currentSector.accent;
    if (this.roomNumber === 1 || (this.roomNumber - 1) % 4 === 0) {
      this.showBanner(`SECTOR ${this.getSectorLevel()} | ${this.currentSector.name}`, this.currentSector.accent);
      this.time.delayedCall(180, () => {
        if (!this.runEnded && !this.choiceActive) {
          this.showBanner(roomBanner, roomColor);
        }
      });
    } else {
      this.showBanner(roomBanner, roomColor);
    }
    this.audioManager?.playUi();
    this.updateObjectiveText();
    this.refreshUi();
  }

  clearDynamicObjects() {
    this.clearGroup(this.playerBullets);
    this.clearGroup(this.enemyBullets);
    this.clearGroup(this.enemies);
    this.obstacles.clear(true, true);
  }

  clearGroup(group) {
    group.clear(true, true);
  }

  generateRoomLayout() {
    const centerX = this.bounds.centerX;
    const centerY = this.bounds.centerY;

    const layouts = [
      [
        { x: centerX, y: centerY, w: 210, h: 44 },
        { x: centerX, y: centerY, w: 44, h: 210 }
      ],
      [
        { x: centerX - 256, y: centerY - 112, w: 132, h: 132 },
        { x: centerX + 256, y: centerY + 112, w: 132, h: 132 },
        { x: centerX - 256, y: centerY + 112, w: 132, h: 132 },
        { x: centerX + 256, y: centerY - 112, w: 132, h: 132 }
      ],
      [
        { x: centerX - 220, y: centerY, w: 54, h: 256 },
        { x: centerX + 220, y: centerY, w: 54, h: 256 },
        { x: centerX, y: centerY - 156, w: 228, h: 48 },
        { x: centerX, y: centerY + 156, w: 228, h: 48 }
      ],
      [
        { x: centerX - 196, y: centerY - 146, w: 178, h: 44 },
        { x: centerX + 196, y: centerY + 146, w: 178, h: 44 },
        { x: centerX - 196, y: centerY + 146, w: 44, h: 178 },
        { x: centerX + 196, y: centerY - 146, w: 44, h: 178 }
      ],
      [
        { x: centerX - 310, y: centerY, w: 130, h: 130 },
        { x: centerX + 310, y: centerY, w: 130, h: 130 },
        { x: centerX, y: centerY - 178, w: 130, h: 130 },
        { x: centerX, y: centerY + 178, w: 130, h: 130 }
      ],
      [
        { x: centerX - 248, y: centerY - 160, w: 152, h: 42 },
        { x: centerX - 248, y: centerY + 54, w: 42, h: 168 },
        { x: centerX + 248, y: centerY + 160, w: 152, h: 42 },
        { x: centerX + 248, y: centerY - 54, w: 42, h: 168 }
      ],
      [
        { x: centerX, y: centerY - 202, w: 360, h: 40 },
        { x: centerX, y: centerY + 202, w: 360, h: 40 },
        { x: centerX - 280, y: centerY, w: 48, h: 228 },
        { x: centerX + 280, y: centerY, w: 48, h: 228 }
      ],
      [
        { x: centerX - 156, y: centerY, w: 124, h: 124 },
        { x: centerX + 156, y: centerY, w: 124, h: 124 },
        { x: centerX, y: centerY - 156, w: 124, h: 124 },
        { x: centerX, y: centerY + 156, w: 124, h: 124 },
        { x: centerX, y: centerY, w: 64, h: 64 }
      ]
    ];

    const selected = Phaser.Utils.Array.GetRandom(layouts);
    selected.forEach((piece) => {
      const obstacle = this.obstacles.create(piece.x, piece.y, 'omr-obstacle');
      obstacle.setDisplaySize(piece.w, piece.h);
      obstacle.refreshBody();
      obstacle.setTint(this.currentSector.obstacleTint);
    });

    const extraObstacleCount = (this.roomNumber >= 4 ? 1 : 0) + (this.currentModifier.extraObstacleCount ?? 0);
    for (let index = 0; index < extraObstacleCount; index += 1) {
      const extraPosition = this.findOpenPoint(120, 68);
      const extra = this.obstacles.create(extraPosition.x, extraPosition.y, 'omr-obstacle');
      extra.setDisplaySize(92, 92);
      extra.refreshBody();
      extra.setTint(Math.min(this.currentSector.obstacleTint + 0x111111, 0xffffff));
    }
  }

  findPlayerSpawnPoint() {
    const candidates = [
      { x: this.bounds.centerX, y: this.bounds.centerY },
      { x: this.bounds.centerX, y: this.bounds.centerY + 190 },
      { x: this.bounds.centerX, y: this.bounds.centerY - 190 },
      { x: this.bounds.centerX - 280, y: this.bounds.centerY },
      { x: this.bounds.centerX + 280, y: this.bounds.centerY },
      { x: this.bounds.x + 92, y: this.bounds.y + 92 },
      { x: this.bounds.right - 92, y: this.bounds.y + 92 },
      { x: this.bounds.x + 92, y: this.bounds.bottom - 92 },
      { x: this.bounds.right - 92, y: this.bounds.bottom - 92 }
    ];

    for (const candidate of candidates) {
      if (this.isPointOpen(candidate.x, candidate.y, 48)) {
        return candidate;
      }
    }

    return { x: this.bounds.centerX, y: this.bounds.bottom - 96 };
  }

  findOpenPoint(minPlayerDistance = 220, clearance = 70) {
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const x = this.rng.integerInRange(this.bounds.x + clearance, this.bounds.right - clearance);
      const y = this.rng.integerInRange(this.bounds.y + clearance, this.bounds.bottom - clearance);

      if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < minPlayerDistance) {
        continue;
      }

      if (this.isPointOpen(x, y, clearance)) {
        return { x, y };
      }
    }

    return { x: this.bounds.x + 80, y: this.bounds.y + 80 };
  }

  isPointOpen(x, y, clearance) {
    return this.obstacles.children.entries.every((obstacle) => {
      if (!obstacle.active) {
        return true;
      }

      const bounds = obstacle.getBounds();
      const padded = new Phaser.Geom.Rectangle(
        bounds.x - clearance,
        bounds.y - clearance,
        bounds.width + (clearance * 2),
        bounds.height + (clearance * 2)
      );
      return !padded.contains(x, y);
    });
  }

  pickEnemyType() {
    const eliteBias = this.currentModifier.eliteBias ?? 0;
    const seerBias = this.currentModifier.seerBonus ?? 0;
    const roll = this.rng.frac();

    const seerChance = this.roomNumber >= 4 ? 0.08 + (seerBias * 0.06) + (eliteBias * 0.03) : 0;
    const turretChance = this.roomNumber >= 3 ? 0.16 + (eliteBias * 0.04) : 0;
    const bruteChance = this.roomNumber >= 2 ? 0.24 + (eliteBias * 0.05) : 0;

    if (roll < seerChance) {
      return 'seer';
    }

    if (roll < seerChance + turretChance) {
      return 'turret';
    }

    if (roll < seerChance + turretChance + bruteChance) {
      return 'brute';
    }

    return 'drone';
  }

  spawnRoomEnemies() {
    if (this.isWardenRoom) {
      const supportCount = 5 + Math.floor(this.roomNumber / 2) + (this.currentModifier.enemyCountBonus ?? 0);
      for (let i = 0; i < supportCount; i += 1) {
        const type = this.roomNumber >= 7 && i % 4 === 3 ? 'seer' : this.pickEnemyType();
        const point = this.findSpawnPoint();
        this.createEnemy(type, point.x, point.y);
      }

      const wardenPoint = this.findSpawnPoint(340);
      this.createEnemy('warden', wardenPoint.x, wardenPoint.y);
      return;
    }

    const count = Math.max(2, 4 + this.roomNumber + Math.floor(this.roomNumber / 2) + (this.currentModifier.enemyCountBonus ?? 0));
    for (let i = 0; i < count; i += 1) {
      const type = this.pickEnemyType();
      const point = this.findSpawnPoint();
      this.createEnemy(type, point.x, point.y);
    }
  }

  createEnemy(type, x, y) {
    const roomScale = 1 + (this.roomNumber * 0.06);
    const hpMultiplier = this.currentModifier.enemyHpMult ?? 1;
    const speedMultiplier = this.currentModifier.enemySpeedMult ?? 1;
    const configByType = {
      drone: {
        texture: 'omr-drone',
        hp: Math.round(20 * roomScale * hpMultiplier),
        speed: Math.round((95 + (this.roomNumber * 7)) * speedMultiplier),
        value: 14 + (this.roomNumber * 2),
        size: 0.62,
        tint: this.currentSector.droneTint
      },
      brute: {
        texture: 'omr-brute',
        hp: Math.round(48 * roomScale * hpMultiplier),
        speed: Math.round((64 + (this.roomNumber * 5)) * speedMultiplier),
        value: 28 + (this.roomNumber * 4),
        size: 0.72,
        tint: this.currentSector.bruteTint
      },
      turret: {
        texture: 'omr-turret',
        hp: Math.round(30 * roomScale * hpMultiplier),
        speed: 0,
        value: 24 + (this.roomNumber * 4),
        size: 0.68,
        tint: this.currentSector.turretTint
      },
      seer: {
        texture: 'omr-seer',
        hp: Math.round(26 * roomScale * hpMultiplier),
        speed: Math.round((84 + (this.roomNumber * 5)) * speedMultiplier),
        value: 30 + (this.roomNumber * 4),
        size: 0.68,
        tint: this.currentSector.halo
      },
      warden: {
        texture: 'omr-brute',
        hp: Math.round(140 * roomScale * (hpMultiplier + 0.12)),
        speed: Math.round((82 + (this.roomNumber * 4)) * Math.max(1, speedMultiplier)),
        value: 180 + (this.roomNumber * 18),
        size: 0.92,
        tint: 0xffc875
      }
    };

    const config = configByType[type];
    const enemy = this.physics.add.sprite(x, y, config.texture)
      .setDepth(type === 'warden' ? 19 : 18)
      .setScale(config.size * 0.68)
      .setAlpha(0.18);

    enemy.enemyType = type;
    enemy.hp = config.hp;
    enemy.speed = config.speed;
    enemy.value = config.value;
    enemy.shootDelay = type === 'warden'
      ? Math.max(780, 1400 - (this.roomNumber * 32))
      : type === 'seer'
        ? Math.max(980, 1900 - (this.roomNumber * 48))
        : Math.max(650, 1500 - (this.roomNumber * 60));
    enemy.nextShotAt = this.time.now + this.rng.integerInRange(500, 1200);
    enemy.nextChargeAt = this.time.now + this.rng.integerInRange(700, 1400);
    enemy.chargeUntil = 0;
    enemy.chargeAngle = 0;
    enemy.pendingSniperShot = false;
    enemy.baseTint = config.tint;
    enemy.spawnProtectedUntil = this.time.now + 380;
    enemy.setTint(enemy.baseTint);

    if (type === 'brute') {
      enemy.body.setCircle(28, 20, 20);
    } else if (type === 'turret') {
      enemy.body.setCircle(24, 24, 24);
      enemy.body.setImmovable(true);
    } else if (type === 'seer') {
      enemy.body.setCircle(22, 20, 20);
    } else if (type === 'warden') {
      enemy.body.setCircle(30, 18, 18);
    } else {
      enemy.body.setCircle(20, 12, 12);
    }

    this.enemies.add(enemy);

    const burst = this.add.image(x, y, 'omr-pulse')
      .setScale(0.12)
      .setTint(type === 'warden' ? 0xffb09a : 0xffd166)
      .setAlpha(0.48)
      .setDepth(14);

    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 2.6,
      scaleY: 2.6,
      duration: 240,
      onComplete: () => burst.destroy()
    });

    this.tweens.add({
      targets: enemy,
      alpha: 1,
      scaleX: config.size,
      scaleY: config.size,
      duration: 260,
      ease: 'Back.Out'
    });

    return enemy;
  }

  findSpawnPoint(minPlayerDistance = 260) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const side = this.rng.pick(['top', 'right', 'bottom', 'left']);
      let x = this.bounds.centerX;
      let y = this.bounds.centerY;

      if (side === 'top') {
        x = this.rng.integerInRange(this.bounds.x + 40, this.bounds.right - 40);
        y = this.bounds.y + 40;
      } else if (side === 'right') {
        x = this.bounds.right - 40;
        y = this.rng.integerInRange(this.bounds.y + 40, this.bounds.bottom - 40);
      } else if (side === 'bottom') {
        x = this.rng.integerInRange(this.bounds.x + 40, this.bounds.right - 40);
        y = this.bounds.bottom - 40;
      } else {
        x = this.bounds.x + 40;
        y = this.rng.integerInRange(this.bounds.y + 40, this.bounds.bottom - 40);
      }

      if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < minPlayerDistance) {
        continue;
      }

      if (this.isPointOpen(x, y, 64)) {
        return { x, y };
      }
    }

    return { x: this.bounds.x + 60, y: this.bounds.y + 60 };
  }

  update(time) {
    this.roomGlow.alpha = 0.06 + (Math.sin(time * 0.0014) * 0.02);
    this.lowHealthGlow.alpha = this.health <= 2 && !this.choiceActive && !this.runEnded
      ? 0.03 + (Math.sin(time * 0.012) * 0.03)
      : 0;

    this.playerShadow.setPosition(this.player.x, this.player.y + 18);
    this.cleanupBullets(time);
    this.refreshUi(time);
    this.refreshTouchControls();

    if (this.runEnded) {
      return;
    }

    if (this.choiceActive) {
      this.player.setVelocity(0, 0);
      return;
    }

    this.updatePlayer(time);
    this.updateAutoFire(time);
    this.updateEnemies(time);
    this.player.alpha = time < this.invulnerableUntil && Math.floor(time / 80) % 2 === 0 ? 0.46 : 1;
  }

  updatePlayer(time) {
    if (time < this.dashActiveUntil) {
      if (time - this.lastTrailAt > 28) {
        this.lastTrailAt = time;
        const echo = this.add.image(this.player.x, this.player.y, 'omr-player')
          .setScale(0.42)
          .setAlpha(0.24)
          .setTint(this.skin.trailTint)
          .setDepth(14);

        this.tweens.add({
          targets: echo,
          alpha: 0,
          scaleX: 0.62,
          scaleY: 0.62,
          duration: 180,
          onComplete: () => echo.destroy()
        });
      }
      return;
    }

    const moveX = (this.cursors.left.isDown || this.keys.left.isDown || this.touchState.left ? -1 : 0)
      + (this.cursors.right.isDown || this.keys.right.isDown || this.touchState.right ? 1 : 0);
    const moveY = (this.cursors.up.isDown || this.keys.up.isDown || this.touchState.up ? -1 : 0)
      + (this.cursors.down.isDown || this.keys.down.isDown || this.touchState.down ? 1 : 0);

    const direction = new Phaser.Math.Vector2(moveX, moveY);

    if (direction.lengthSq() > 0) {
      direction.normalize();
      this.lastMoveDir.copy(direction);
    }

    this.player.setVelocity(direction.x * this.moveSpeed, direction.y * this.moveSpeed);

    if (direction.lengthSq() > 0) {
      this.player.rotation = Phaser.Math.Angle.RotateTo(this.player.rotation, direction.angle(), 0.16);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.dash) || Phaser.Input.Keyboard.JustDown(this.keys.dashAlt) || this.pendingDashFromTouch) {
      this.pendingDashFromTouch = false;
      this.tryDash(time);
    }
  }

  tryDash(time) {
    if (time < this.lastDashAt + this.dashCooldown || this.lastMoveDir.lengthSq() === 0) {
      return;
    }

    this.roomDashed = true;
    this.lastDashAt = time;
    this.dashActiveUntil = time + 140;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, time + 240);
    this.player.setVelocity(this.lastMoveDir.x * 820, this.lastMoveDir.y * 820);
    this.audioManager?.playDash();
    this.cameras.main.shake(70, 0.0026);
  }

  updateAutoFire(time) {
    if (time < this.lastShotAt + this.fireDelay) {
      return;
    }

    const target = this.getNearestEnemy();
    if (!target) {
      return;
    }

    this.lastShotAt = time;
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
    const bullet = this.playerBullets.create(this.player.x, this.player.y, 'omr-bullet')
      .setDepth(16)
      .setRotation(angle)
      .setTint(this.skin.bulletTint);

    bullet.damage = this.damage;
    bullet.remainingPierce = this.pierce;
    bullet.expireAt = time + 1450;
    bullet.body.allowGravity = false;
    bullet.body.setCircle(6, 3, 3);
    this.physics.velocityFromRotation(angle, 620, bullet.body.velocity);

    this.audioManager?.playShoot();
  }

  getNearestEnemy() {
    let nearest = null;
    let nearestDistance = Number.POSITIVE_INFINITY;

    this.enemies.children.iterate((enemy) => {
      if (!enemy?.active) {
        return;
      }

      const distance = Phaser.Math.Distance.Squared(this.player.x, this.player.y, enemy.x, enemy.y);
      if (distance < nearestDistance) {
        nearest = enemy;
        nearestDistance = distance;
      }
    });

    return nearest;
  }

  updateEnemies(time) {
    this.enemies.children.iterate((enemy) => {
      if (!enemy?.active) {
        return;
      }

      if (time < enemy.spawnProtectedUntil) {
        enemy.setVelocity(0, 0);
        enemy.alpha = 0.3 + (Math.sin(time * 0.02) * 0.2);
        return;
      }

      enemy.alpha = 1;

      if (enemy.enemyType === 'turret') {
        enemy.setVelocity(0, 0);
        enemy.rotation += 0.01;

        if (time >= enemy.nextShotAt) {
          enemy.nextShotAt = time + enemy.shootDelay + this.rng.integerInRange(-120, 120);
          this.fireEnemyShot(enemy, time);
        }
        return;
      }

      if (enemy.enemyType === 'seer') {
        const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
        const distance = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);

        if (enemy.pendingSniperShot && time >= enemy.chargeUntil) {
          enemy.pendingSniperShot = false;
          this.fireEnemyShot(enemy, time, true);
        }

        if (time < enemy.chargeUntil) {
          enemy.setVelocity(0, 0);
          enemy.rotation = enemy.chargeAngle || angle;
          return;
        }

        if (time >= enemy.nextShotAt) {
          enemy.chargeAngle = angle;
          enemy.chargeUntil = time + 620;
          enemy.nextShotAt = time + enemy.shootDelay + this.rng.integerInRange(-110, 140);
          enemy.pendingSniperShot = true;
          this.showSeerTelegraph(enemy, enemy.chargeAngle, 620);
          enemy.setVelocity(0, 0);
          return;
        }

        const retreatAngle = distance < 240 ? angle + Math.PI : angle + Math.sin(time * 0.0035 + enemy.x) * 0.85;
        this.physics.velocityFromRotation(retreatAngle, enemy.speed, enemy.body.velocity);
        enemy.rotation = angle;
        return;
      }

      if (enemy.enemyType === 'brute' || enemy.enemyType === 'warden') {
        if (time >= enemy.nextChargeAt && time >= enemy.chargeUntil) {
          enemy.chargeAngle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          enemy.chargeUntil = time + (enemy.enemyType === 'warden' ? 460 : 380);
          enemy.nextChargeAt = time + (enemy.enemyType === 'warden' ? 2200 : 1700) + this.rng.integerInRange(-120, 260);
        }

        if (time < enemy.chargeUntil) {
          this.physics.velocityFromRotation(enemy.chargeAngle, enemy.speed * (enemy.enemyType === 'warden' ? 2.4 : 2.2), enemy.body.velocity);
          enemy.rotation = enemy.chargeAngle;
        } else {
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          const drift = enemy.enemyType === 'warden' ? Math.sin(time * 0.004 + enemy.x) * 0.35 : 0;
          this.physics.velocityFromRotation(angle + drift, enemy.speed, enemy.body.velocity);
          enemy.rotation = angle;
        }

        if (enemy.enemyType === 'warden' && time >= enemy.nextShotAt) {
          enemy.nextShotAt = time + enemy.shootDelay + this.rng.integerInRange(-140, 140);
          this.fireEnemyShot(enemy, time);
        }
        return;
      }

      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      this.physics.velocityFromRotation(angle, enemy.speed, enemy.body.velocity);
      enemy.rotation = angle;
    });
  }

  fireEnemyShot(enemy, time, charged = false) {
    if (!enemy.active || this.choiceActive || this.runEnded) {
      return;
    }

    const baseAngle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
    const spreads = charged
      ? [enemy.chargeAngle ?? baseAngle]
      : enemy.enemyType === 'warden'
        ? [-0.22, 0, 0.22]
        : [Phaser.Math.DegToRad(this.rng.integerInRange(-7, 7))];
    const modifierBulletBonus = this.currentModifier.enemyBulletSpeedBonus ?? 0;

    spreads.forEach((spread) => {
      const bullet = this.enemyBullets.create(enemy.x, enemy.y, 'omr-enemy-bullet')
        .setDepth(16);

      const angle = charged ? spread : baseAngle + spread;
      bullet.expireAt = time + (charged ? 2600 : 2200);
      bullet.damage = 1;
      bullet.body.allowGravity = false;
      bullet.body.setCircle(10, 2, 2);

      if (charged) {
        bullet.setTint(this.currentSector.halo);
        bullet.setScale(1.12);
      } else if (enemy.enemyType === 'warden') {
        bullet.setTint(0xffc875);
      } else {
        bullet.setTint(this.currentSector.turretTint);
      }

      const speed = charged
        ? 430 + (this.roomNumber * 12) + modifierBulletBonus
        : enemy.enemyType === 'warden'
          ? 320 + (this.roomNumber * 8) + modifierBulletBonus
          : 260 + (this.roomNumber * 10) + modifierBulletBonus;
      this.physics.velocityFromRotation(angle, speed, bullet.body.velocity);
    });
  }

  showSeerTelegraph(enemy, angle, duration) {
    const beam = this.add.rectangle(enemy.x, enemy.y, 460, 4, enemy.baseTint ?? 0xffd166, 0.42)
      .setOrigin(0, 0.5)
      .setRotation(angle)
      .setDepth(12);

    this.tweens.add({
      targets: beam,
      alpha: 0,
      duration,
      onComplete: () => beam.destroy()
    });
  }

  cleanupBullets(time) {
    const expandedBounds = new Phaser.Geom.Rectangle(this.bounds.x - 80, this.bounds.y - 80, this.bounds.width + 160, this.bounds.height + 160);

    this.playerBullets.children.each((bullet) => {
      if (!bullet.active) {
        return;
      }
      if (time >= bullet.expireAt || !expandedBounds.contains(bullet.x, bullet.y)) {
        bullet.destroy();
      }
    });

    this.enemyBullets.children.each((bullet) => {
      if (!bullet.active) {
        return;
      }
      if (time >= bullet.expireAt || !expandedBounds.contains(bullet.x, bullet.y)) {
        bullet.destroy();
      }
    });
  }

  handlePlayerBulletHit(bullet, enemy) {
    if (!bullet.active || !enemy.active || this.choiceActive) {
      return;
    }

    enemy.hp -= bullet.damage;
    this.flashEnemy(enemy, enemy.enemyType === 'warden' ? 0xffb09a : 0xffd166);

    if (enemy.hp <= 0) {
      if (bullet.remainingPierce > 0) {
        bullet.remainingPierce -= 1;
        bullet.damage *= 0.9;
      } else {
        bullet.destroy();
      }

      this.destroyEnemy(enemy);
      return;
    }

    if (bullet.remainingPierce > 0) {
      bullet.remainingPierce -= 1;
      bullet.damage *= 0.9;
    } else {
      bullet.destroy();
    }
  }

  handlePlayerEnemyOverlap(player, enemy) {
    if (!enemy.active || this.choiceActive || this.runEnded) {
      return;
    }

    if (this.time.now < this.dashActiveUntil) {
      enemy.hp -= this.dashDamage;
      this.flashEnemy(enemy, 0xff8b3d);
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      this.physics.velocityFromRotation(angle, 340, enemy.body.velocity);

      if (enemy.hp <= 0) {
        this.destroyEnemy(enemy);
      }
      return;
    }

    this.takeDamage(1, enemy.x, enemy.y);
  }

  handleEnemyBulletHit(player, bullet) {
    if (!bullet.active || this.choiceActive || this.runEnded) {
      return;
    }

    bullet.destroy();
    this.takeDamage(1, bullet.x, bullet.y);
  }

  takeDamage(amount, sourceX, sourceY) {
    const time = this.time.now;
    if (time < this.invulnerableUntil || this.runEnded) {
      return;
    }

    if (this.roomWardCharges > 0) {
      this.roomWardCharges -= 1;
      this.invulnerableUntil = time + 320;
      this.audioManager?.playShield();
      this.showFloatText('WARD BLOCK', this.player.x, this.player.y - 56, '#c7f4ff', 760);

      const wardPulse = this.add.image(this.player.x, this.player.y, 'omr-pulse')
        .setTint(this.skin.trailTint)
        .setScale(0.18)
        .setDepth(15);

      this.tweens.add({
        targets: wardPulse,
        alpha: 0,
        scaleX: 3,
        scaleY: 3,
        duration: 220,
        onComplete: () => wardPulse.destroy()
      });
      return;
    }

    const wasCleanRoom = this.roomDamageTaken === 0;
    this.roomDamageTaken += Math.min(this.health, amount);
    this.health = Math.max(0, this.health - amount);
    this.invulnerableUntil = time + 900;
    this.dashActiveUntil = 0;
    this.audioManager?.playHit();
    this.cameras.main.shake(100, 0.004);

    if (typeof sourceX === 'number' && typeof sourceY === 'number') {
      const angle = Phaser.Math.Angle.Between(sourceX, sourceY, this.player.x, this.player.y);
      this.physics.velocityFromRotation(angle, 280, this.player.body.velocity);
    }

    this.showFloatText('-1', this.player.x, this.player.y - 42, '#ff9b8c');
    if (wasCleanRoom) {
      this.showFloatText('FLOW BROKEN', this.player.x, this.player.y - 72, '#ffb09a', 720);
    }

    if (this.health <= 0) {
      this.endRun('busted');
    }
  }

  destroyEnemy(enemy) {
    if (!enemy.active) {
      return;
    }

    const multiplier = (((1 + ((this.roomNumber - 1) * 0.16)) + this.greedBonus) * (this.currentModifier.rewardMult ?? 1));
    const value = Math.round(enemy.value * multiplier);
    this.haul += value;
    this.kills += 1;

    this.showFloatText(`+$${value}`, enemy.x, enemy.y - 24, enemy.enemyType === 'warden' ? '#ffcf9c' : '#ffd166');

    const burst = this.add.image(enemy.x, enemy.y, 'omr-pulse')
      .setTint(enemy.enemyType === 'warden' ? 0xffb09a : 0xffd166)
      .setScale(enemy.enemyType === 'warden' ? 0.36 : 0.2)
      .setDepth(14);

    this.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: enemy.enemyType === 'warden' ? 4.2 : 2.4,
      scaleY: enemy.enemyType === 'warden' ? 4.2 : 2.4,
      duration: enemy.enemyType === 'warden' ? 280 : 180,
      onComplete: () => burst.destroy()
    });

    if (this.deathBurstDamage > 0) {
      const chainVictims = [];
      this.enemies.children.iterate((other) => {
        if (!other?.active || other === enemy) {
          return;
        }

        const distance = Phaser.Math.Distance.Between(enemy.x, enemy.y, other.x, other.y);
        if (distance > 118) {
          return;
        }

        other.hp -= this.deathBurstDamage;
        this.flashEnemy(other, this.skin.trailTint);
        if (other.hp <= 0) {
          chainVictims.push(other);
        }
      });

      chainVictims.forEach((victim) => this.destroyEnemy(victim));
    }

    enemy.destroy();

    if (this.enemies.countActive(true) === 0) {
      this.clearRoom();
    }
  }

  resolveContract() {
    if (!this.currentContract) {
      return null;
    }

    const elapsed = this.time.now - this.roomStartedAt;
    let success = false;

    switch (this.currentContract.id) {
      case 'no-breach':
        success = !this.roomDashed;
        break;
      case 'clean-cut':
        success = this.roomDamageTaken === 0;
        break;
      case 'tempo':
        success = elapsed <= this.currentContract.deadlineMs;
        break;
      case 'hold-line':
        success = this.roomWardCharges === this.roomStartingWardCharges;
        break;
      case 'warden-bounty':
        success = elapsed <= this.currentContract.deadlineMs;
        break;
      default:
        success = false;
    }

    if (!success) {
      this.showFloatText(`CONTRACT LOST: ${this.currentContract.name}`, this.bounds.centerX, this.bounds.y + 130, '#d7967c', 980);
      return { success: false, contract: this.currentContract };
    }

    this.contractsCleared += 1;
    const contractBaseBonus = this.currentContract.id === 'warden-bounty'
      ? 170 + (this.roomNumber * 48)
      : 78 + (this.roomNumber * 34);
    const contractBonus = Math.round(contractBaseBonus * (1 + this.contractRewardMult));
    this.haul += contractBonus;

    let utilityText = '';
    if (this.currentContract.id === 'no-breach') {
      this.rerolls += 1;
      utilityText = '+1 REROLL';
    } else if (this.currentContract.id === 'clean-cut') {
      if (this.health < this.maxHealth) {
        this.health += 1;
        utilityText = '+1 PATCH';
      } else {
        this.haul += 45;
        utilityText = '+$45';
      }
    } else if (this.currentContract.id === 'tempo') {
      this.bonusNextRoomWards += 1;
      utilityText = '+1 NEXT ROOM WARD';
    } else if (this.currentContract.id === 'hold-line') {
      this.salvageRatio = Math.min(0.85, this.salvageRatio + 0.04);
      utilityText = '+4% SALVAGE';
    } else if (this.currentContract.id === 'warden-bounty') {
      this.rerolls += 1;
      if (this.health < this.maxHealth) {
        this.health += 1;
        utilityText = '+1 REROLL | +1 PATCH';
      } else {
        utilityText = '+1 REROLL';
      }
    }

    this.showFloatText(`CONTRACT +$${contractBonus}`, this.bounds.centerX, this.bounds.y + 130, '#c7f4ff', 1150);
    if (utilityText) {
      this.showFloatText(utilityText, this.bounds.centerX, this.bounds.y + 164, '#dff7ff', 1150);
    }

    return {
      success: true,
      contract: this.currentContract,
      contractBonus,
      utilityText
    };
  }

  clearRoom() {
    if (this.choiceActive || this.runEnded) {
      return;
    }

    this.choiceActive = true;
    this.clearGroup(this.playerBullets);
    this.clearGroup(this.enemyBullets);
    this.player.setVelocity(0, 0);

    const roomBonusBase = this.isWardenRoom ? 220 + (this.roomNumber * 70) : 90 + (this.roomNumber * 46);
    const modifierRewardMult = this.currentModifier.rewardMult ?? 1;
    const roomBonus = Math.round(roomBonusBase * (1 + this.greedBonus + this.roomBonusBoost) * modifierRewardMult);
    this.haul += roomBonus;

    let perfectBonus = 0;
    if (this.roomDamageTaken === 0) {
      this.perfectChain += 1;
      this.bestPerfectChainThisRun = Math.max(this.bestPerfectChainThisRun, this.perfectChain);
      perfectBonus = Math.round((45 + (this.roomNumber * 28)) * (1 + this.greedBonus + this.perfectBonusBoost) * (1 + ((this.perfectChain - 1) * 0.35)));
      this.haul += perfectBonus;
      this.showBanner(`PERFECT x${this.perfectChain}`, '#fff0bd');

      if (this.perfectChain % 3 === 0 && this.health < this.maxHealth) {
        this.health += 1;
        this.showFloatText('+1 PATCH', this.player.x, this.player.y - 56, '#fff0bd', 900);
      }
    } else {
      this.perfectChain = 0;
    }

    this.audioManager?.playClear();
    this.cameras.main.flash(180, 255, 214, 155);
    this.cameras.main.shake(120, 0.003);
    this.showFloatText(`ROOM BONUS +$${roomBonus}`, this.bounds.centerX, this.bounds.y + 34, '#fff0bd', 1150);
    if (perfectBonus > 0) {
      this.showFloatText(`FLOW BONUS +$${perfectBonus}`, this.bounds.centerX, this.bounds.y + 66, '#ffe8a8', 1280);
    }

    if ((this.currentModifier.healOnClear ?? 0) > 0 && this.health < this.maxHealth) {
      const healAmount = Math.min(this.currentModifier.healOnClear, this.maxHealth - this.health);
      this.health += healAmount;
      this.showFloatText(`+${healAmount} PATCH`, this.bounds.centerX, this.bounds.y + 98, '#c7f4ff', 1150);
    }

    this.resolveContract();

    if (!this.isWardenRoom && this.roomNumber % 4 === 0) {
      const dividend = Math.round((150 + (this.roomNumber * 40)) * (1 + this.sectorDividendBonus));
      this.haul += dividend;
      this.rerolls += 1;
      this.showBanner(`SECTOR ${this.getSectorLevel()} SECURED`, this.currentSector.accent);
      this.showFloatText(`DIVIDEND +$${dividend}`, this.bounds.centerX, this.bounds.y + 198, this.currentSector.accent, 1150);
      this.showFloatText('+1 REROLL', this.bounds.centerX, this.bounds.y + 232, '#fff0bd', 1150);
    }

    this.showChoiceUi();
  }

  getChoiceOptions() {
    return Phaser.Utils.Array.Shuffle([...this.upgradeCatalog]).slice(0, 3);
  }

  showChoiceUi() {
    this.choiceOptions = this.getChoiceOptions();
    this.renderChoiceOptions();

    this.choiceTitle.setText(this.isWardenRoom ? `WARDEN ${this.roomNumber} CRACKED` : `ROOM ${this.roomNumber} CRACKED`);
    this.choiceSubtitle.setText('Take a perk, reroll a weak draft, or bank the haul now.');
    this.choiceRiskText.setText(`BANK NOW $${this.haul.toLocaleString()} | BUST LATER $${this.getSalvageAmount().toLocaleString()}`);
    this.choiceHelperText.setText(`${this.currentSector.name} | ${this.currentModifier.name} | CT ${this.contractsCleared} | RR ${this.rerolls}`);

    this.setBottomHudVisible(false);
    this.choicePanel.setVisible(true);
    this.choiceTitle.setVisible(true);
    this.choiceSubtitle.setVisible(true);
    this.choiceRiskText.setVisible(true);
    this.choiceHelperText.setVisible(true);
    this.cashButton.bg.setVisible(true);
    this.cashButton.label.setVisible(true);
    this.cashButton.label.setText(`BANK $${this.haul.toLocaleString()}`);
    this.cashButton.bg.input.enabled = true;

    this.rerollButton.bg.setVisible(true);
    this.rerollButton.label.setVisible(true);
    this.rerollButton.label.setText(this.rerolls > 0 ? `REROLL ${this.rerolls}` : 'NO REROLLS');
    this.rerollButton.bg.input.enabled = this.rerolls > 0;
    this.rerollButton.bg.alpha = this.rerolls > 0 ? 1 : 0.5;
  }

  renderChoiceOptions() {
    this.choiceCards.forEach((card, index) => {
      const option = this.choiceOptions[index];
      card.option = option;
      card.title.setText(option.title);
      card.body.setText(option.description);
      card.bg.setVisible(true);
      card.title.setVisible(true);
      card.body.setVisible(true);
      card.footer.setVisible(true);
      card.bg.input.enabled = true;
    });
  }

  rerollChoices() {
    if (!this.choiceActive || this.rerolls <= 0) {
      return;
    }

    this.rerolls -= 1;
    this.choiceOptions = this.getChoiceOptions();
    this.renderChoiceOptions();
    this.choiceHelperText.setText(`${this.currentSector.name} | ${this.currentModifier.name} | CT ${this.contractsCleared} | RR ${this.rerolls}`);
    this.rerollButton.label.setText(this.rerolls > 0 ? `REROLL ${this.rerolls}` : 'NO REROLLS');
    this.rerollButton.bg.input.enabled = this.rerolls > 0;
    this.rerollButton.bg.alpha = this.rerolls > 0 ? 1 : 0.5;
    this.audioManager?.playUi();
    this.showFloatText('REROLLED', this.bounds.centerX, this.choicePanel.y - 122, '#f4dbac', 680);
  }

  hideChoiceUi() {
    this.setBottomHudVisible(true);
    this.choicePanel.setVisible(false);
    this.choiceTitle.setVisible(false);
    this.choiceSubtitle.setVisible(false);
    this.choiceRiskText.setVisible(false);
    this.choiceHelperText.setVisible(false);
    this.cashButton.bg.setVisible(false);
    this.cashButton.label.setVisible(false);
    this.cashButton.bg.input.enabled = false;
    this.rerollButton.bg.setVisible(false);
    this.rerollButton.label.setVisible(false);
    this.rerollButton.bg.input.enabled = false;

    this.choiceCards.forEach((card) => {
      card.option = null;
      card.bg.setVisible(false);
      card.title.setVisible(false);
      card.body.setVisible(false);
      card.footer.setVisible(false);
      card.bg.input.enabled = false;
      card.bg.setFillStyle(0x2c190f, 1);
    });
  }

  selectUpgrade(option) {
    this.audioManager?.playUpgrade();
    option.apply();
    this.upgradeHistory.push(option.title);
    this.hideChoiceUi();
    this.showBanner(option.title.toUpperCase(), '#ffd166');
    this.time.delayedCall(260, () => {
      if (!this.runEnded) {
        this.startNextRoom();
      }
    });
  }

  cashOut() {
    if (this.runEnded) {
      return;
    }

    this.audioManager?.playCashout();
    this.endRun('cashed');
  }

  endRun(outcome) {
    if (this.runEnded) {
      return;
    }

    this.runEnded = true;
    this.choiceActive = true;
    this.pendingDashFromTouch = false;
    this.hideChoiceUi();
    this.clearGroup(this.playerBullets);
    this.clearGroup(this.enemyBullets);
    this.player.setVelocity(0, 0);

    const fullHaul = Math.round(this.haul);
    const finalScore = outcome === 'cashed' ? fullHaul : this.getSalvageAmount();

    const bestHaul = Number(window.localStorage.getItem(BEST_HAUL_KEY) || 0);
    const bestRoom = Number(window.localStorage.getItem(BEST_ROOM_KEY) || 0);
    const bestFlow = Number(window.localStorage.getItem(BEST_FLOW_KEY) || 0);
    const updatedStats = {
      bestHaul: Math.max(bestHaul, finalScore),
      bestRoom: Math.max(bestRoom, this.roomNumber),
      bestFlow: Math.max(bestFlow, this.bestPerfectChainThisRun)
    };
    window.localStorage.setItem(BEST_HAUL_KEY, `${updatedStats.bestHaul}`);
    window.localStorage.setItem(BEST_ROOM_KEY, `${updatedStats.bestRoom}`);
    window.localStorage.setItem(BEST_FLOW_KEY, `${updatedStats.bestFlow}`);
    const newUnlocks = getNewlyUnlockedSkins(this.previousUnlockedSkinIds, updatedStats);

    if (outcome === 'busted') {
      this.audioManager?.playGameOver();
      this.showBanner('BUSTED', '#ff9b8c');
    } else {
      this.showBanner('BANKED', '#fff0bd');
    }

    if (newUnlocks.length > 0) {
      this.audioManager?.playUnlock();
      this.showFloatText(`UNLOCKED: ${newUnlocks.map((skin) => skin.name).join(', ')}`, this.bounds.centerX, this.bounds.centerY + 58, '#c7f4ff', 1500);
    }

    this.time.delayedCall(720, () => {
      this.scene.start('GameOverScene', {
        outcome,
        finalScore,
        fullHaul,
        room: this.roomNumber,
        kills: this.kills,
        salvageRatio: this.salvageRatio,
        durationMs: this.time.now - this.startedAt,
        upgrades: this.upgradeHistory,
        flowChain: this.bestPerfectChainThisRun,
        contractsCleared: this.contractsCleared,
        sectorName: this.currentSector.name,
        newUnlocks: newUnlocks.map((skin) => skin.name)
      });
    });
  }

  getSalvageAmount() {
    return Math.round(this.haul * this.salvageRatio);
  }

  getContractStatusText() {
    if (!this.currentContract) {
      return 'CONTRACT: none';
    }

    if (this.currentContract.deadlineMs) {
      const remainingSeconds = Math.max(0, Math.ceil((this.currentContract.deadlineMs - (this.time.now - this.roomStartedAt)) / 1000));
      return `CONTRACT: ${this.currentContract.name} | ${remainingSeconds}s`;
    }

    return `CONTRACT: ${this.currentContract.name}`;
  }

  getModifierStatusText() {
    const shortById = {
      steady: 'Learn the room.',
      rush: 'More enemies. Faster movers.',
      fortified: 'Thicker targets. Better payout.',
      volatile: 'Enemy shots run hotter.',
      recovery: 'Lighter room. Free repair.',
      pinch: 'Extra cover. Better salvage.',
      'sniper-nest': 'Seers and hotter shots.',
      'hunter-grid': 'More elites. Richer kills.',
      sealed: 'Extra cover. Heavier targets.',
      lockdown: 'Dense room. Warden spike.'
    };

    const summary = shortById[this.currentModifier.id] ?? this.currentModifier.description;
    return `MOD: ${this.currentModifier.name} | ${summary}`;
  }

  setBottomHudVisible(visible) {
    this.bottomHudElements.forEach((element) => element.setVisible(visible));
  }

  updateObjectiveText() {
    const remaining = this.enemies.countActive(true);
    if (this.isWardenRoom) {
      const wardenAlive = this.enemies.children.entries.some((enemy) => enemy.active && enemy.enemyType === 'warden');
      this.objectiveText.setText(wardenAlive
        ? `Crack the warden. ${remaining} threats remain.`
        : 'Cleanup remains. Finish the chamber.');
      return;
    }

    this.objectiveText.setText(`Clear ${remaining} hostiles. Then decide if one more room is worth it.`);
  }

  refreshUi(time) {
    this.roomText.setText(`ROOM ${this.roomNumber}`);
    this.haulText.setText(`$${Math.round(this.haul).toLocaleString()}`);
    this.salvageText.setText(`BUST $${this.getSalvageAmount().toLocaleString()}`);
    this.sectorText.setText(`S${this.getSectorLevel()} | ${this.currentSector.name}`);
    this.modifierText.setText(this.getModifierStatusText());
    this.contractText.setText(this.getContractStatusText());
    this.contractText.setColor(this.currentContract?.deadlineMs && (this.currentContract.deadlineMs - ((time ?? this.time.now) - this.roomStartedAt)) < 4000
      ? '#ffb09a'
      : this.currentSector.accent);

    const liveFlow = this.roomDamageTaken === 0 ? this.perfectChain + 1 : 0;
    if (liveFlow > 0) {
      this.flowText.setText(`FLOW x${liveFlow}`);
      this.flowText.setColor(liveFlow >= 3 ? '#fff0bd' : '#f2d7a2');
    } else {
      this.flowText.setText('FLOW BROKEN');
      this.flowText.setColor('#d79378');
    }

    const dashRemaining = Math.max(0, this.lastDashAt + this.dashCooldown - this.time.now);
    if (dashRemaining <= 0) {
      this.dashText.setText('BREACH READY');
      this.dashText.setColor('#ffd08a');
    } else {
      this.dashText.setText(`BREACH ${Math.ceil(dashRemaining / 100) / 10}s`);
      this.dashText.setColor('#d8b882');
    }

    const wardText = this.roomStartingWardCharges > 0 ? ` | W ${this.roomWardCharges}/${this.roomStartingWardCharges}` : '';
    this.metaText.setText(this.isWardenRoom
      ? `WARDEN | RR ${this.rerolls}${wardText}`
      : `RR ${this.rerolls} | CT ${this.contractsCleared}${wardText}`);

    this.upgradeText.setText(
      this.upgradeHistory.length > 0
        ? `PERKS: ${this.upgradeHistory.slice(-2).join(' | ')}`
        : 'PERKS: none yet'
    );

    this.healthText.setText(`HP ${this.health}/${this.maxHealth}`);
    this.healthText.setColor(this.health <= 2 ? '#ffb09a' : '#ffd166');
    this.healthIcon.setTint(this.health <= 2 ? 0xff8b7f : 0xffd166);

    const lowHealthActive = this.health <= 2 && !this.choiceActive && !this.runEnded;
    this.warningText.setVisible(lowHealthActive);
    if (lowHealthActive) {
      this.warningText.alpha = 0.68 + (Math.sin((time ?? this.time.now) * 0.012) * 0.24);
    }

    if (!this.choiceActive && !this.runEnded) {
      this.updateObjectiveText();
    }
  }

  showBanner(text, color = '#fff4d1') {
    const banner = this.add.text(this.bounds.centerX, this.bounds.centerY - 8, text, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '58px',
      color,
      stroke: '#3b2115',
      strokeThickness: 8,
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(80);

    this.tweens.add({
      targets: banner,
      y: banner.y - 34,
      alpha: 0,
      duration: 640,
      ease: 'Quad.easeOut',
      onComplete: () => banner.destroy()
    });
  }

  showFloatText(text, x, y, color = '#fff0bd', duration = 540) {
    const label = this.add.text(x, y, text, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '24px',
      color,
      stroke: '#29160e',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(70);

    this.tweens.add({
      targets: label,
      y: y - 28,
      alpha: 0,
      duration,
      ease: 'Quad.easeOut',
      onComplete: () => label.destroy()
    });
  }

  flashEnemy(enemy, tint) {
    enemy.setTint(tint);
    this.time.delayedCall(70, () => {
      if (enemy.active) {
        enemy.setTint(enemy.baseTint ?? 0xffffff);
      }
    });
  }
}
