import Phaser from 'phaser';
import { DROP_THEME } from '../utils/DropTheme.js';

const SCORE_KEY = 'dropDiveBestScore';
const DEPTH_KEY = 'dropDiveBestDepth';
const TUTORIAL_KEY = 'dropDiveTutorialDone';
const TUTORIAL_DEPTH = 420;
const DISPLAY_FONT = 'Arial Black, Impact, sans-serif';
const BODY_FONT = 'Verdana, Geneva, sans-serif';

const ZONES = [
  {
    name: 'Twilight Drop',
    accent: '#7cf8ff',
    wash: 0x2ad6ff,
    hazardTint: 0xff784e,
    gateTint: 0xffb366,
    guideTint: 0x7cf8ff
  },
  {
    name: 'Neon Scar',
    accent: '#ff8fc8',
    wash: 0xff5e90,
    hazardTint: 0xff9d66,
    gateTint: 0xffd166,
    guideTint: 0xff8fc8
  },
  {
    name: 'Gilded Fault',
    accent: '#ffe28a',
    wash: 0xffb347,
    hazardTint: 0xff7b54,
    gateTint: 0xffd166,
    guideTint: 0xffe28a
  },
  {
    name: 'Abyss Relay',
    accent: '#9fb4ff',
    wash: 0x6172ff,
    hazardTint: 0xff8f78,
    gateTint: 0xd69aff,
    guideTint: 0x9fb4ff
  },
  {
    name: 'Cryo Sink',
    accent: '#b9fff4',
    wash: 0x59b7ff,
    hazardTint: 0xff9274,
    gateTint: 0xd7ffff,
    guideTint: 0xb9fff4
  }
];

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.launchConfig = data ?? {};
  }

  create() {
    this.audioManager = this.registry.get('dropDiveAudio');
    this.audioManager?.bindSceneInput(this);
    this.audioManager?.setScene(this, 'game');

    this.sceneWidth = this.scale.width;
    this.sceneHeight = this.scale.height;
    this.centerX = this.sceneWidth / 2;
    this.centerY = this.sceneHeight / 2;

    this.bounds = new Phaser.Geom.Rectangle(294, 154, 1140, 768);
    this.laneInset = 128;
    this.laneStride = (this.bounds.width - (this.laneInset * 2)) / 4;
    this.lanes = Phaser.Utils.Array.NumberArray(0, 4).map((index) => this.bounds.x + this.laneInset + (index * this.laneStride));

    this.zoneIndex = 0;
    this.currentZone = ZONES[0];
    this.guideLane = 2;
    this.targetLane = 2;
    this.generatedRows = 0;
    this.spawnAccumulator = 0;
    this.rowSpacing = 96;

    this.score = 0;
    this.distance = 0;
    this.shardsCollected = 0;
    this.bestCombo = 0;
    this.combo = 0;
    this.comboExpiresAt = 0;
    this.slipstreamActiveUntil = 0;
    this.slipstreamsTriggered = 0;
    this.nextSlipstreamCombo = 12;
    this.phaseCharge = 0;
    this.phaseActiveUntil = 0;
    this.magnetActiveUntil = 0;
    this.hull = 3;
    this.maxHull = 3;
    this.shieldCharges = 0;
    this.shieldSaves = 0;
    this.nearMisses = 0;
    this.riftLinesTriggered = 0;
    this.riftRowsRemaining = 0;
    this.nextRiftDepth = 560;
    this.nextMilestoneDepth = 300;
    this.milestonesHit = 0;
    this.playerLaneChanges = 0;
    this.runEnded = false;
    this.hitLockUntil = 0;
    this.launchLiveAt = 0;
    this.launchStarted = false;
    this.countdownEndsAt = null;
    this.tutorialMode = Boolean(this.launchConfig.tutorial) || window.localStorage.getItem(TUTORIAL_KEY) !== '1';
    this.practiceMode = Boolean(this.launchConfig.practice);
    this.tutorialComplete = !this.tutorialMode;
    this.tutorialStage = this.tutorialComplete ? 99 : 0;
    this.tutorialPhaseGifted = false;
    this.tutorialShieldGifted = false;
    this.isTouchDevice = this.sys.game.device.input.touch;
    this.currentSpeed = 0;

    this.drawBackdrop();
    this.createGroups();
    this.createPlayer();
    this.createControls();
    this.createUi();
    this.createTouchControls();
    this.createLaunchOverlay();
    this.setupCollisions();
    this.setZone(0, true);
    this.seedRows();
    this.refreshUi();

    if (this.tutorialMode) {
      this.setLaunchOverlay(
        'TRAINING DIVE',
        'Cut across lanes, hold the shard line, then spend phase only when a row fully breaks.',
        'PRESS SPACE OR TAP BEGIN'
      );
      this.launchButton.bg.setVisible(true);
      this.launchButton.label.setVisible(true);
    } else {
      this.beginLaunchCountdown(2200, 'LOCK IN', 'Read the lane before the shaft goes live.');
    }
  }

  drawBackdrop() {
    this.add.rectangle(this.centerX, this.centerY, this.sceneWidth, this.sceneHeight, DROP_THEME.bg, 1);
    this.add.rectangle(this.centerX, this.centerY, this.sceneWidth - 220, this.sceneHeight - 180, DROP_THEME.bgMid, 1);
    this.add.rectangle(this.bounds.centerX, this.bounds.centerY, this.bounds.width + 54, this.bounds.height + 54, DROP_THEME.bgDeep, 0.96);
    this.add.rectangle(this.bounds.centerX, this.bounds.centerY, this.bounds.width, this.bounds.height, 0x071527, 1)
      .setStrokeStyle(2, DROP_THEME.border, 0.18);

    for (let x = this.bounds.x; x <= this.bounds.right; x += 56) {
      this.add.rectangle(x, this.bounds.centerY, 2, this.bounds.height, DROP_THEME.glowBlue, x % 112 === 0 ? 0.08 : 0.03).setDepth(1);
    }

    for (let y = this.bounds.y; y <= this.bounds.bottom; y += 48) {
      this.add.rectangle(this.bounds.centerX, y, this.bounds.width, 2, DROP_THEME.glowViolet, y % 96 === 0 ? 0.06 : 0.03).setDepth(1);
    }

    this.zoneGlow = this.add.circle(this.bounds.centerX, this.bounds.centerY, 224, this.currentZone.wash, 0.12)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    this.laneGuides = this.lanes.map((x, index) => this.add.rectangle(
      x,
      this.bounds.centerY,
      8,
      this.bounds.height,
      this.currentZone.guideTint,
      index === 2 ? 0.16 : 0.08
    ).setDepth(2));

    this.speedStreaks = [];
    for (let i = 0; i < 20; i += 1) {
      const streak = this.add.rectangle(
        Phaser.Math.Between(this.bounds.x + 18, this.bounds.right - 18),
        Phaser.Math.Between(this.bounds.y - 120, this.bounds.bottom + 120),
        Phaser.Math.Between(2, 5),
        Phaser.Math.Between(24, 88),
        this.currentZone.guideTint,
        Phaser.Math.FloatBetween(0.05, 0.15)
      )
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(2);
      streak.speedFactor = Phaser.Math.FloatBetween(0.55, 1.32);
      this.speedStreaks.push(streak);
    }

    this.add.rectangle(this.centerX, 58, this.sceneWidth, 108, 0x07111f, 0.98).setDepth(5);
    this.add.rectangle(this.centerX, this.sceneHeight - 60, this.sceneWidth, 120, 0x07111f, 0.98).setDepth(5);
  }

  createGroups() {
    this.obstacles = this.physics.add.group({ allowGravity: false, immovable: true });
    this.shards = this.physics.add.group({ allowGravity: false, immovable: true });
    this.pickups = this.physics.add.group({ allowGravity: false, immovable: true });
  }

  createPlayer() {
    this.playerShadow = this.add.ellipse(this.lanes[this.targetLane], 214, 58, 18, 0x000000, 0.34).setDepth(18);
    this.player = this.physics.add.sprite(this.lanes[this.targetLane], 180, 'dd-player')
      .setScale(0.72)
      .setAngle(180)
      .setDepth(30)
      .setImmovable(true);
    this.player.body.setAllowGravity(false);
    this.player.body.setSize(36, 62);
    this.player.body.setOffset(18, 24);
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: 'A',
      right: 'D',
      phase: 'SPACE',
      phaseAlt: 'SHIFT'
    });
  }

  createUi() {
    this.scorePanel = this.createHudPanel(40, 24, 236, 72);
    this.depthPanel = this.createHudPanel(300, 24, 332, 72);
    this.comboPanel = this.createHudPanel(656, 24, 250, 72);
    this.systemPanel = this.createHudPanel(930, 24, 438, 72);
    this.utilityPanel = this.createHudPanel(1392, 24, 188, 72);

    this.scoreLabel = this.add.text(58, 36, 'SCORE', {
      fontFamily: BODY_FONT,
      fontSize: '14px',
      color: DROP_THEME.textMuted,
      letterSpacing: 2
    }).setDepth(11);
    this.scoreText = this.add.text(58, 54, '0', {
      fontFamily: DISPLAY_FONT,
      fontSize: '28px',
      color: DROP_THEME.text
    }).setDepth(11);

    this.depthLabel = this.add.text(318, 36, 'DEPTH', {
      fontFamily: BODY_FONT,
      fontSize: '14px',
      color: DROP_THEME.textMuted,
      letterSpacing: 2
    }).setDepth(11);
    this.depthText = this.add.text(318, 54, '0m', {
      fontFamily: DISPLAY_FONT,
      fontSize: '26px',
      color: DROP_THEME.cyan
    }).setDepth(11);
    this.zoneText = this.add.text(948, 36, this.currentZone.name.toUpperCase(), {
      fontFamily: BODY_FONT,
      fontSize: '16px',
      color: this.currentZone.accent,
      letterSpacing: 1
    }).setDepth(11);

    this.comboLabel = this.add.text(674, 36, 'COMBO', {
      fontFamily: BODY_FONT,
      fontSize: '14px',
      color: DROP_THEME.textMuted,
      letterSpacing: 2
    }).setDepth(11);
    this.comboText = this.add.text(674, 54, 'x1', {
      fontFamily: DISPLAY_FONT,
      fontSize: '26px',
      color: DROP_THEME.yellow
    }).setDepth(11);
    this.statusText = this.add.text(948, 58, 'CALM', {
      fontFamily: DISPLAY_FONT,
      fontSize: '22px',
      color: DROP_THEME.textSoft,
      letterSpacing: 1
    }).setDepth(11);

    this.hullText = this.add.text(1410, 35, 'HULL 3/3', {
      fontFamily: DISPLAY_FONT,
      fontSize: '20px',
      color: DROP_THEME.text
    }).setDepth(11);
    this.shieldText = this.add.text(1410, 60, 'SHIELD NONE', {
      fontFamily: BODY_FONT,
      fontSize: '15px',
      color: DROP_THEME.green,
      letterSpacing: 1
    }).setDepth(11);
    this.phaseStateText = this.add.text(1188, 36, 'PHASE 0%', {
      fontFamily: DISPLAY_FONT,
      fontSize: '18px',
      color: DROP_THEME.textSoft
    }).setDepth(11);
    this.phaseBarBg = this.add.rectangle(1188, 62, 140, 12, DROP_THEME.panelAlt, 0.96)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, DROP_THEME.border, 0.22)
      .setDepth(11);
    this.phaseBarFill = this.add.rectangle(1190, 62, 0, 8, 0xd69aff, 0.92)
      .setOrigin(0, 0.5)
      .setDepth(12);

    this.muteButton = this.createButton(this.sceneWidth - 80, 60, 104, 46, this.audioManager?.getMuteLabel() ?? 'MUTE', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 18, 'secondary');
    this.muteButton.bg.setDepth(12);
    this.muteButton.label.setDepth(13);

    this.systemsBottomPanel = this.createHudPanel(40, 942, 360, 84);
    this.hintPanel = this.createHudPanel(424, 936, 832, 96);
    this.objectivePanel = this.createHudPanel(1280, 942, 408, 84);

    this.systemsInfoText = this.add.text(58, 968, 'SYS: CLEAN', {
      fontFamily: BODY_FONT,
      fontSize: '17px',
      color: DROP_THEME.textSoft,
      wordWrap: { width: 320 }
    }).setDepth(11);

    this.hintText = this.add.text(840, 956, 'Stay on the shard line. Move late, not early.', {
      fontFamily: BODY_FONT,
      fontSize: '20px',
      color: DROP_THEME.text,
      align: 'center',
      wordWrap: { width: 764 }
    }).setOrigin(0.5, 0).setDepth(11);

    this.subHintText = this.add.text(840, 988, 'Slipstream starts at 12 combo. Phase is your panic cancel.', {
      fontFamily: BODY_FONT,
      fontSize: '16px',
      color: DROP_THEME.textMuted,
      align: 'center',
      wordWrap: { width: 764 }
    }).setOrigin(0.5, 0).setDepth(11);

    this.objectiveLabel = this.add.text(1298, 962, 'NEXT EVENT', {
      fontFamily: BODY_FONT,
      fontSize: '14px',
      color: DROP_THEME.textMuted,
      letterSpacing: 2
    }).setDepth(11);
    this.objectiveText = this.add.text(1298, 986, 'Rift in 560m', {
      fontFamily: DISPLAY_FONT,
      fontSize: '24px',
      color: DROP_THEME.text,
      wordWrap: { width: 356 }
    }).setDepth(11);

    this.bannerText = this.add.text(this.centerX, 156, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '42px',
      color: DROP_THEME.text,
      stroke: '#0d3d67',
      strokeThickness: 8,
      letterSpacing: 3
    }).setOrigin(0.5).setDepth(40).setVisible(false);
  }

  createTouchControls() {
    this.touchButtons = [];

    if (!this.isTouchDevice) {
      return;
    }

    const left = this.createTouchButton(162, 884, 112, 'LEFT', () => this.moveLane(-1));
    const right = this.createTouchButton(298, 884, 112, 'RIGHT', () => this.moveLane(1));
    const phase = this.createTouchButton(this.sceneWidth - 190, 884, 194, 'PHASE', () => this.triggerPhase(), true);

    this.touchButtons.push(left, right, phase);
  }

  createLaunchOverlay() {
    this.launchOverlay = {};
    this.launchOverlay.bg = this.add.rectangle(this.centerX, this.centerY, this.sceneWidth, this.sceneHeight, DROP_THEME.bg, 0.52).setDepth(44);
    this.launchOverlay.panel = this.add.rectangle(this.centerX, 486, 930, 292, DROP_THEME.panel, 0.97)
      .setStrokeStyle(2, DROP_THEME.border, 0.3)
      .setDepth(45);
    this.launchOverlay.rule = this.add.rectangle(this.centerX, 360, 430, 3, DROP_THEME.glowBlue, 0.5).setDepth(45);
    this.launchOverlay.title = this.add.text(this.centerX, 388, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '60px',
      color: DROP_THEME.text,
      stroke: '#0d3d67',
      strokeThickness: 6,
      letterSpacing: 2
    }).setOrigin(0.5).setDepth(46);
    this.launchOverlay.body = this.add.text(this.centerX, 454, '', {
      fontFamily: BODY_FONT,
      fontSize: '24px',
      color: DROP_THEME.textSoft,
      align: 'center',
      wordWrap: { width: 786 }
    }).setOrigin(0.5, 0).setDepth(46);
    this.launchOverlay.prompt = this.add.text(this.centerX, 570, '', {
      fontFamily: BODY_FONT,
      fontSize: '20px',
      color: DROP_THEME.magenta,
      align: 'center',
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(46);
    this.launchOverlay.countdown = this.add.text(this.centerX, 626, '', {
      fontFamily: DISPLAY_FONT,
      fontSize: '44px',
      color: DROP_THEME.yellow,
      letterSpacing: 4
    }).setOrigin(0.5).setDepth(46);

    this.launchButton = this.createButton(this.centerX, 626, 300, 58, 'BEGIN TRAINING', () => this.startInteractiveLaunch(), 24, 'primary');
    this.launchButton.bg.setDepth(46).setVisible(false);
    this.launchButton.label.setDepth(47).setVisible(false);
  }

  createHudPanel(x, y, width, height) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panel, 0.95)
      .setStrokeStyle(2, DROP_THEME.border, 0.2)
      .setDepth(10);
    this.add.rectangle(x + 20, y + 14, width - 40, 2, DROP_THEME.borderGlow, 0.16)
      .setOrigin(0, 0.5)
      .setDepth(10);
    return { x, y, width, height };
  }

  createTouchButton(x, y, width, label, onClick, wide = false) {
    const bg = this.add.rectangle(x, y, width, wide ? 82 : 70, DROP_THEME.buttonSecondary, 0.92)
      .setStrokeStyle(2, DROP_THEME.border, 0.24)
      .setDepth(14)
      .setInteractive({ useHandCursor: false });

    const text = this.add.text(x, y, label, {
      fontFamily: DISPLAY_FONT,
      fontSize: wide ? '26px' : '22px',
      color: DROP_THEME.buttonText,
      letterSpacing: 1
    }).setOrigin(0.5).setDepth(15);

    bg.on('pointerdown', () => {
      bg.setFillStyle(DROP_THEME.buttonSecondaryHover, 0.98);
      onClick();
    });
    bg.on('pointerup', () => bg.setFillStyle(DROP_THEME.buttonSecondary, 0.92));
    bg.on('pointerout', () => bg.setFillStyle(DROP_THEME.buttonSecondary, 0.92));

    return { bg, text };
  }

  createButton(x, y, width, height, label, onClick, fontSize = 28, variant = 'secondary') {
    const isPrimary = variant === 'primary';
    const bg = this.add.rectangle(x, y, width, height, isPrimary ? DROP_THEME.buttonPrimary : DROP_THEME.buttonSecondary, 1)
      .setStrokeStyle(2, isPrimary ? DROP_THEME.borderGlow : DROP_THEME.border, isPrimary ? 0.78 : 0.26)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: DISPLAY_FONT,
      fontSize: `${fontSize}px`,
      color: isPrimary ? DROP_THEME.buttonTextDark : DROP_THEME.buttonText,
      letterSpacing: 1
    }).setOrigin(0.5);

    bg.on('pointerover', () => bg.setFillStyle(isPrimary ? DROP_THEME.buttonPrimaryHover : DROP_THEME.buttonSecondaryHover, 1));
    bg.on('pointerout', () => bg.setFillStyle(isPrimary ? DROP_THEME.buttonPrimary : DROP_THEME.buttonSecondary, 1));
    bg.on('pointerdown', () => onClick());

    return { bg, label: text };
  }

  setupCollisions() {
    this.physics.add.overlap(this.player, this.obstacles, this.handleObstacleHit, null, this);
    this.physics.add.overlap(this.player, this.shards, this.collectShard, null, this);
    this.physics.add.overlap(this.player, this.pickups, this.collectPickup, null, this);
  }

  setLaunchOverlay(title, body, prompt = '') {
    this.launchOverlay.title.setText(title);
    this.launchOverlay.body.setText(body);
    this.launchOverlay.prompt.setText(prompt);
    this.launchOverlay.bg.setVisible(true);
    this.launchOverlay.panel.setVisible(true);
    this.launchOverlay.rule.setVisible(true);
    this.launchOverlay.title.setVisible(true);
    this.launchOverlay.body.setVisible(true);
    this.launchOverlay.prompt.setVisible(Boolean(prompt));
    this.launchOverlay.countdown.setVisible(false);
  }

  hideLaunchOverlay() {
    this.launchOverlay.bg.setVisible(false);
    this.launchOverlay.panel.setVisible(false);
    this.launchOverlay.rule.setVisible(false);
    this.launchOverlay.title.setVisible(false);
    this.launchOverlay.body.setVisible(false);
    this.launchOverlay.prompt.setVisible(false);
    this.launchOverlay.countdown.setVisible(false);
    this.launchButton.bg.setVisible(false);
    this.launchButton.label.setVisible(false);
  }

  startInteractiveLaunch() {
    if (this.runEnded || this.launchStarted || this.countdownEndsAt) {
      return;
    }

    this.beginLaunchCountdown(2600, 'READY TO DROP', 'Make one clean cut, then stay on the guide line.');
  }

  beginLaunchCountdown(duration, title, body) {
    this.countdownEndsAt = this.time.now + duration;
    this.setLaunchOverlay(title, body, 'COUNTDOWN LIVE');
    this.launchOverlay.countdown.setVisible(true);
    this.launchButton.bg.setVisible(false);
    this.launchButton.label.setVisible(false);
  }

  finishLaunchCountdown() {
    this.launchStarted = true;
    this.countdownEndsAt = null;
    this.launchLiveAt = this.time.now;
    this.hideLaunchOverlay();
    this.showBanner(this.tutorialComplete ? 'DROP' : 'TRAINING LIVE', this.tutorialComplete ? '#ffd166' : '#d69aff', 820);
  }

  seedRows() {
    for (let y = this.bounds.bottom + 120; y >= this.player.y + 68; y -= this.rowSpacing) {
      this.spawnRow(y);
    }
  }

  getCurrentSpeed() {
    if (!this.launchStarted) {
      return 0;
    }

    const liveSeconds = (this.time.now - this.launchLiveAt) / 1000;
    const warmup = Phaser.Math.Clamp(liveSeconds / (this.tutorialComplete ? 10 : 16), 0, 1);
    let speed = Phaser.Math.Linear(this.tutorialComplete ? 210 : 150, 334, warmup);
    speed += Math.min(this.distance * 0.022, 280);

    if (this.isSlipstreamActive()) {
      speed += 120;
    }
    if (this.isPhaseActive()) {
      speed += 55;
    }

    return Math.min(speed, 890);
  }

  getCurrentZoneIndex() {
    return Math.min(ZONES.length - 1, Math.floor(this.distance / 900));
  }

  setZone(index, immediate = false) {
    this.zoneIndex = index;
    this.currentZone = ZONES[index];
    this.zoneText?.setText(this.currentZone.name.toUpperCase());
    this.zoneText?.setColor(this.currentZone.accent);

    this.zoneGlow?.setFillStyle(this.currentZone.wash, immediate ? 0.12 : 0.1);

    this.laneGuides?.forEach((guide, guideIndex) => {
      guide.setFillStyle(this.currentZone.guideTint, guideIndex === this.targetLane ? 0.16 : 0.08);
    });

    this.speedStreaks?.forEach((streak) => streak.setFillStyle(this.currentZone.guideTint, streak.alpha));

    if (!immediate) {
      this.showBanner(this.currentZone.name.toUpperCase(), this.currentZone.accent, 900);
    }
  }

  moveLane(offset) {
    if (this.runEnded) {
      return;
    }

    const nextLane = Phaser.Math.Clamp(this.targetLane + offset, 0, this.lanes.length - 1);
    if (nextLane === this.targetLane) {
      return;
    }

    this.targetLane = nextLane;
    if(this.launchStarted)this.playerLaneChanges += 1;
    this.audioManager?.playMove();
  }

  triggerPhase() {
    if (!this.launchStarted || this.runEnded || this.phaseCharge < 100 || this.isPhaseActive()) {
      return;
    }

    this.phaseCharge = 0;
    this.phaseActiveUntil = this.time.now + 950;
    this.player.setTint(0xd69aff);
    this.audioManager?.playPhase();
    this.showBanner('PHASE DRIFT', '#d69aff', 650);
  }

  isPhaseActive() {
    return this.time.now < this.phaseActiveUntil;
  }

  isSlipstreamActive() {
    return this.time.now < this.slipstreamActiveUntil;
  }

  isMagnetActive() {
    return this.time.now < this.magnetActiveUntil;
  }

  startRiftSequence() {
    this.riftRowsRemaining = 5;
    this.riftLinesTriggered += 1;
    this.nextRiftDepth += 680;
    this.score += 140;
    this.showBanner('RIFT LINE', '#d69aff', 880);
    this.audioManager?.playRift?.();
  }

  spawnRow(y) {
    if (!this.tutorialComplete) {
      this.spawnTutorialRow(y);
      return;
    }

    if (this.distance >= this.nextRiftDepth && this.riftRowsRemaining === 0) {
      this.startRiftSequence();
    }

    if (this.riftRowsRemaining > 0) {
      this.spawnRiftRow(y);
      return;
    }

    const difficulty = 1 + Math.min(4.8, this.distance / 850);
    let primaryLane = Phaser.Math.Clamp(this.guideLane + Phaser.Math.Between(-1, 1), 0, this.lanes.length - 1);

    if (this.generatedRows < 4) {
      primaryLane = 2;
    }

    this.guideLane = primaryLane;

    const openLanes = new Set([primaryLane]);
    const extraOpen = difficulty < 1.7 ? 2 : difficulty < 3.1 ? 1 : (Math.random() < 0.22 ? 1 : 0);
    while (openLanes.size < 1 + extraOpen) {
      const candidate = Phaser.Math.Clamp(primaryLane + Phaser.Math.Between(-2, 2), 0, this.lanes.length - 1);
      openLanes.add(candidate);
    }

    let blockedLanes = Phaser.Utils.Array.NumberArray(0, this.lanes.length - 1).filter((lane) => !openLanes.has(lane));
    Phaser.Utils.Array.Shuffle(blockedLanes);

    if (blockedLanes.length >= 2 && Math.random() < (0.14 + (difficulty * 0.05))) {
      const sorted = [...blockedLanes].sort((a, b) => a - b);
      let pair = null;
      for (let i = 0; i < sorted.length - 1; i += 1) {
        if (sorted[i + 1] === sorted[i] + 1) {
          pair = [sorted[i], sorted[i + 1]];
          break;
        }
      }

      if (pair) {
        this.spawnWideGate(pair[0], pair[1], y);
        blockedLanes = blockedLanes.filter((lane) => lane !== pair[0] && lane !== pair[1]);
      }
    }

    blockedLanes.forEach((lane, index) => {
      const moving = difficulty > 2.2 && Math.random() < 0.18;
      const roll = Math.random();
      let kind = 'mine';
      if (difficulty > 2.7 && roll < 0.2) {
        kind = 'laser';
      } else if (roll < 0.46) {
        kind = 'gate';
      }

      this.spawnObstacle(lane, y, kind, {
        driftRange: moving ? Phaser.Math.Between(18, 32) : 0,
        driftSpeed: moving ? Phaser.Math.FloatBetween(0.003, 0.006) : 0,
        speedBonus: index * 10,
        spin: kind === 'mine' && Math.random() < 0.55 ? Phaser.Math.Between(-150, 150) : 0
      });
    });

    this.spawnShard(primaryLane, y - 2, true);
    [...openLanes].forEach((lane) => {
      if (lane !== primaryLane && Math.random() < 0.62) {
        this.spawnShard(lane, y - 10, false);
      }
    });

    if (this.generatedRows > 0 && this.generatedRows % 14 === 0) {
      this.spawnPickup(primaryLane, y - 26, this.choosePickupType());
    }

    this.generatedRows += 1;
  }

  spawnTutorialRow(y) {
    const row = this.generatedRows;
    let primaryLane = 2;

    if (row >= 4 && row < 8) {
      primaryLane = row % 2 === 0 ? 1 : 3;
    } else if (row >= 8 && row < 12) {
      primaryLane = row % 2 === 0 ? 3 : 2;
    } else if (row >= 12) {
      primaryLane = Phaser.Math.Clamp(this.guideLane + Phaser.Math.Between(-1, 1), 1, 3);
    }

    this.guideLane = primaryLane;

    const openLanes = new Set([primaryLane]);
    if (primaryLane > 0) {
      openLanes.add(primaryLane - 1);
    }
    if (primaryLane < this.lanes.length - 1) {
      openLanes.add(primaryLane + 1);
    }

    const blockedLanes = Phaser.Utils.Array.NumberArray(0, this.lanes.length - 1).filter((lane) => !openLanes.has(lane));

    if (row >= 4) {
      const hazardLane = blockedLanes[0];
      if (hazardLane !== undefined) {
        this.spawnObstacle(hazardLane, y, row >= 9 ? 'gate' : 'mine', {
          driftRange: 0,
          driftSpeed: 0,
          speedBonus: 0,
          spin: row >= 6 ? 80 : 0
        });
      }
    }

    if (row >= 10 && blockedLanes[1] !== undefined && Math.random() < 0.55) {
      this.spawnObstacle(blockedLanes[1], y - 8, 'laser', {
        driftRange: 0,
        driftSpeed: 0,
        speedBonus: 0,
        spin: 0
      });
    }

    this.spawnShard(primaryLane, y - 2, true);
    [...openLanes].forEach((lane) => {
      if (lane !== primaryLane && Math.random() < 0.7) {
        this.spawnShard(lane, y - 8, false);
      }
    });

    if (!this.tutorialPhaseGifted && row >= 7) {
      this.spawnPickup(primaryLane, y - 26, 'phase');
      this.tutorialPhaseGifted = true;
    }

    if (!this.tutorialShieldGifted && row >= 11) {
      this.spawnPickup(primaryLane, y - 26, 'shield');
      this.tutorialShieldGifted = true;
    }

    this.generatedRows += 1;
  }

  spawnRiftRow(y) {
    const step = 5 - this.riftRowsRemaining;
    const primaryLane = Phaser.Math.Clamp((this.guideLane + (step % 2 === 0 ? 1 : -1)), 1, 3);
    this.guideLane = primaryLane;

    const shards = [primaryLane];
    if (primaryLane > 0) {
      shards.push(primaryLane - 1);
    }
    if (primaryLane < this.lanes.length - 1) {
      shards.push(primaryLane + 1);
    }

    shards.forEach((lane, index) => this.spawnShard(lane, y - (index * 10), index === 0));
    if (primaryLane > 1) {
      this.spawnShard(primaryLane - 2, y - 22, false);
    }
    if (primaryLane < 3) {
      this.spawnShard(primaryLane + 2, y - 28, false);
    }

    const blocked = Phaser.Utils.Array.NumberArray(0, this.lanes.length - 1).filter((lane) => !shards.includes(lane));
    blocked.slice(0, 1).forEach((lane) => {
      this.spawnObstacle(lane, y, step % 2 === 0 ? 'laser' : 'gate', {
        driftRange: 0,
        driftSpeed: 0,
        speedBonus: 0,
        spin: 0
      });
    });

    if (this.riftRowsRemaining === 5 || this.riftRowsRemaining === 2) {
      this.spawnPickup(primaryLane, y - 34, this.riftRowsRemaining === 5 ? 'magnet' : 'shield');
    }

    this.riftRowsRemaining -= 1;
    this.generatedRows += 1;
  }

  choosePickupType() {
    if (this.hull < this.maxHull && Math.random() < 0.24) {
      return 'repair';
    }
    if (this.shieldCharges === 0 && Math.random() < 0.4) {
      return 'shield';
    }
    if (!this.isMagnetActive() && Math.random() < 0.68) {
      return 'magnet';
    }
    return 'phase';
  }

  spawnObstacle(laneIndex, y, kind, options = {}) {
    const x = this.lanes[laneIndex];
    const texture = kind === 'gate' ? 'dd-gate' : kind === 'laser' ? 'dd-laser' : 'dd-mine';
    const obstacle = this.obstacles.create(x, y, texture);
    obstacle.setDepth(24);
    obstacle.body.setAllowGravity(false);
    obstacle.body.setImmovable(true);
    obstacle.setData('kind', kind);
    obstacle.setData('lane', laneIndex);
    obstacle.setData('baseX', x);
    obstacle.setData('driftRange', options.driftRange || 0);
    obstacle.setData('driftSpeed', options.driftSpeed || 0);
    obstacle.setData('seed', Phaser.Math.Between(0, 9999));
    obstacle.setData('speedBonus', options.speedBonus || 0);
    obstacle.setData('spin', options.spin || 0);
    obstacle.setData('nearMissed', false);

    if (kind === 'gate') {
      obstacle.setDisplaySize(118, 30);
      obstacle.setTint(this.currentZone.gateTint);
      obstacle.body.setSize(104, 24);
      obstacle.body.setOffset(24, 12);
    } else if (kind === 'laser') {
      obstacle.setDisplaySize(44, 112);
      obstacle.setTint(this.currentZone.guideTint);
      obstacle.body.setSize(28, 94);
      obstacle.body.setOffset(8, 10);
    } else {
      obstacle.setScale(0.8);
      obstacle.setTint(this.currentZone.hazardTint);
      obstacle.body.setCircle(18, 14, 14);
    }
  }

  spawnWideGate(startLane, endLane, y) {
    const x = (this.lanes[startLane] + this.lanes[endLane]) / 2;
    const width = Math.abs(this.lanes[endLane] - this.lanes[startLane]) + 122;
    const gate = this.obstacles.create(x, y, 'dd-gate');
    gate.setDisplaySize(width, 34);
    gate.setTint(this.currentZone.gateTint);
    gate.setDepth(24);
    gate.body.setAllowGravity(false);
    gate.body.setImmovable(true);
    gate.body.setSize(width - 16, 26);
    gate.body.setOffset(8, 11);
    gate.setData('kind', 'wide-gate');
    gate.setData('baseX', x);
    gate.setData('driftRange', 0);
    gate.setData('driftSpeed', 0);
    gate.setData('seed', 0);
    gate.setData('speedBonus', 0);
    gate.setData('spin', 0);
    gate.setData('nearMissed', false);
  }

  spawnShard(laneIndex, y, isGuide) {
    const shard = this.shards.create(this.lanes[laneIndex], y, 'dd-shard');
    shard.setScale(isGuide ? 0.72 : 0.6);
    shard.setTint(isGuide ? 0x7cf8ff : 0xd69aff);
    shard.setDepth(22);
    shard.body.setAllowGravity(false);
    shard.body.setCircle(12, 12, 12);
    shard.setData('baseX', this.lanes[laneIndex]);
    shard.setData('sway', isGuide ? 0.22 : 0.12);
    shard.setData('seed', Phaser.Math.Between(0, 9999));
  }

  spawnPickup(laneIndex, y, type) {
    const keyByType = {
      repair: 'dd-repair',
      phase: 'dd-phase',
      shield: 'dd-shield',
      magnet: 'dd-magnet'
    };

    const pickup = this.pickups.create(this.lanes[laneIndex], y, keyByType[type] || 'dd-phase');
    pickup.setScale(0.68);
    pickup.setDepth(23);
    pickup.body.setAllowGravity(false);
    pickup.body.setCircle(18, 12, 12);
    pickup.setData('type', type);
    pickup.setData('baseX', this.lanes[laneIndex]);
    pickup.setData('seed', Phaser.Math.Between(0, 9999));
  }

  collectShard(_player, shard) {
    if (!shard.active || this.runEnded) {
      return;
    }

    shard.destroy();
    this.audioManager?.playShard();
    this.shardsCollected += 1;

    const now = this.time.now;
    this.combo = now <= this.comboExpiresAt ? this.combo + 1 : 1;
    this.comboExpiresAt = now + (this.tutorialComplete ? 1450 : 1800);
    this.bestCombo = Math.max(this.bestCombo, this.combo);

    const scoreGain = (26 + (this.combo * 8)) * (this.isSlipstreamActive() ? 2 : 1);
    this.score += scoreGain;
    this.phaseCharge = Math.min(100, this.phaseCharge + (this.isSlipstreamActive() ? 8 : 6));

    if (this.combo >= this.nextSlipstreamCombo) {
      this.startSlipstream();
    } else if (this.combo > 1 && this.combo % 4 === 0) {
      this.showFloatText(`x${this.combo}`, shard.x, shard.y - 26, '#fff1d0', 440);
    }
  }

  collectPickup(_player, pickup) {
    if (!pickup.active || this.runEnded) {
      return;
    }

    const type = pickup.getData('type');
    pickup.destroy();

    if (type === 'repair') {
      this.audioManager?.playPickup();
      this.hull = Math.min(this.maxHull, this.hull + 1);
      this.showBanner('PATCH +1', '#7dff9a', 520);
    } else if (type === 'phase') {
      this.audioManager?.playPickup();
      this.phaseCharge = Math.min(100, this.phaseCharge + 55);
      this.showBanner('PHASE +55%', '#d69aff', 520);
    } else if (type === 'shield') {
      this.audioManager?.playShield?.();
      this.shieldCharges = Math.min(2, this.shieldCharges + 1);
      this.showBanner('SHIELD +1', '#7dff9a', 520);
    } else if (type === 'magnet') {
      this.audioManager?.playMagnet?.();
      this.magnetActiveUntil = this.time.now + 6500;
      this.showBanner('MAGNET LIVE', '#7cf8ff', 520);
    }
  }

  startSlipstream() {
    this.slipstreamActiveUntil = this.time.now + 3800;
    this.slipstreamsTriggered += 1;
    this.nextSlipstreamCombo = this.combo + 10;
    this.audioManager?.playSlipstream();
    this.showBanner('SLIPSTREAM x2', '#fff1d0', 720);
  }

  handleObstacleHit(_player, obstacle) {
    if (!obstacle.active || this.runEnded || !this.launchStarted || this.time.now < this.hitLockUntil) {
      return;
    }

    if (this.isPhaseActive()) {
      this.showFloatText('GHOSTED', obstacle.x, obstacle.y - 18, '#d69aff', 320);
      obstacle.destroy();
      return;
    }

    obstacle.destroy();

    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.shieldSaves += 1;
      this.hitLockUntil = this.time.now + 620;
      this.combo = Math.max(0, this.combo - 2);
      this.comboExpiresAt = this.time.now + 480;
      this.phaseCharge = Math.max(0, this.phaseCharge - 12);
      this.cameras.main.shake(120, 0.0028);
      this.audioManager?.playShield?.();
      this.showBanner('SHIELD SAVE', '#7dff9a', 420);
      return;
    }

    this.hull -= 1;
    this.combo = 0;
    this.comboExpiresAt = 0;
    this.nextSlipstreamCombo = 12;
    this.hitLockUntil = this.time.now + 900;
    this.phaseCharge = Math.max(0, this.phaseCharge - 24);
    this.cameras.main.shake(180, 0.004);
    this.audioManager?.playHit();

    if (this.hull <= 0) {
      this.endRun();
    } else {
      this.showBanner('HULL BREACH', '#ffb09a', 460);
    }
  }

  handleNearMiss(obstacle) {
    obstacle.setData('nearMissed', true);
    this.nearMisses += 1;
    this.score += 24 * Math.max(1, this.combo);
    this.phaseCharge = Math.min(100, this.phaseCharge + 8);
    this.showFloatText('NEAR MISS', obstacle.x, obstacle.y - 16, '#ffd59c', 280);
  }

  handleMilestones() {
    while (this.distance >= this.nextMilestoneDepth) {
      this.milestonesHit += 1;
      const reward = 180 + Math.round(this.nextMilestoneDepth * 0.34);
      this.score += reward;
      this.phaseCharge = Math.min(100, this.phaseCharge + 28);
      if (this.milestonesHit % 2 === 0 && this.shieldCharges < 2) {
        this.shieldCharges += 1;
      }
      this.showBanner(`CACHE +${reward}`, '#ffd166', 620);
      this.audioManager?.playMilestone?.();
      this.nextMilestoneDepth += 300;
    }
  }

  update(time, delta) {
    if (this.runEnded) {
      return;
    }

    const dt = Math.min(delta, 40) / 1000;

    this.handleInput();
    this.updatePlayer(time, dt);
    this.updateBackdrop(this.launchStarted ? dt : dt * 0.16, time);

    if (!this.launchStarted) {
      this.updateLaunchState(time);
      this.refreshUi();
      return;
    }

    this.currentSpeed = this.getCurrentSpeed();
    this.distance += this.currentSpeed * dt * 0.12;
    this.score += this.currentSpeed * dt * (this.isSlipstreamActive() ? 0.9 : 0.54);

    this.updateRows(dt, time);
    if (this.runEnded) return;
    this.updateZone();
    this.updateComboState();
    this.updateTutorialState();
    this.handleMilestones();
    this.refreshUi();
  }

  updateLaunchState(time) {
    this.currentSpeed = 0;

    if (!this.countdownEndsAt) {
      return;
    }

    const remainingMs = this.countdownEndsAt - time;
    const remaining = Math.max(0, Math.ceil(remainingMs / 1000));
    this.launchOverlay.countdown.setVisible(true);
    this.launchOverlay.countdown.setText(remainingMs <= 0 ? 'DROP' : `${remaining}`);

    if (remainingMs <= 0) {
      this.finishLaunchCountdown();
    }
  }

  handleInput() {
    const leftPressed = Phaser.Input.Keyboard.JustDown(this.cursors.left) || Phaser.Input.Keyboard.JustDown(this.keys.left);
    const rightPressed = Phaser.Input.Keyboard.JustDown(this.cursors.right) || Phaser.Input.Keyboard.JustDown(this.keys.right);
    const phasePressed = Phaser.Input.Keyboard.JustDown(this.keys.phase) || Phaser.Input.Keyboard.JustDown(this.keys.phaseAlt);

    if (leftPressed && !rightPressed) {
      this.moveLane(-1);
    }

    if (rightPressed && !leftPressed) {
      this.moveLane(1);
    }

    if (!this.launchStarted) {
      if (this.tutorialMode && !this.countdownEndsAt && phasePressed) {
        this.startInteractiveLaunch();
      }
      return;
    }

    if (phasePressed) {
      this.triggerPhase();
    }
  }

  updatePlayer(time, dt) {
    const targetX = this.lanes[this.targetLane];
    const smoothing = this.isPhaseActive() ? 0.34 : (this.launchStarted ? 0.24 : 0.18);
    this.player.x = Phaser.Math.Linear(this.player.x, targetX, 1 - Math.pow(1 - smoothing, dt * 60));
    this.player.y = 180 + Math.sin(time * 0.01) * 4;
    this.player.angle = 180 + ((targetX - this.player.x) * 0.18);
    this.playerShadow.x = this.player.x;
    this.playerShadow.alpha = this.isPhaseActive() ? 0.16 : 0.34;

    if (!this.isPhaseActive()) {
      this.player.clearTint();
      if (this.time.now < this.hitLockUntil) {
        this.player.setAlpha(0.46 + (Math.sin(time * 0.04) * 0.14));
      } else {
        this.player.setAlpha(1);
      }
    } else {
      this.player.setAlpha(0.68 + (Math.sin(time * 0.03) * 0.12));
    }

    this.player.body?.updateFromGameObject?.();
  }

  updateRows(dt, time) {
    this.spawnAccumulator += this.currentSpeed * dt;
    while (this.spawnAccumulator >= this.rowSpacing) {
      this.spawnAccumulator -= this.rowSpacing;
      this.spawnRow(this.bounds.bottom + 120 + this.spawnAccumulator);
    }

    this.updateScrollerGroup(this.obstacles, dt, time, (obstacle) => {
      if (!obstacle.active) {
        return;
      }

      const lateral = Math.abs(obstacle.x - this.player.x);
      if (
        !obstacle.getData('nearMissed')
        && obstacle.y < this.player.y + 28
        && obstacle.y > this.player.y - 28
        && lateral < 220
        && lateral > 72
      ) {
        this.handleNearMiss(obstacle);
      }
    });

    this.updateScrollerGroup(this.shards, dt, time, (shard) => {
      if (!shard.active) {
        return;
      }

      const sway = shard.getData('sway') || 0;
      if (sway) {
        shard.x = shard.getData('baseX') + Math.sin((time + shard.getData('seed')) * 0.005) * (sway * 18);
      }

      if (this.isMagnetActive()) {
        const distance = Phaser.Math.Distance.Between(shard.x, shard.y, this.player.x, this.player.y);
        if (distance < 170) {
          const pull = Phaser.Math.Clamp(1 - (distance / 170), 0.08, 0.24);
          shard.x = Phaser.Math.Linear(shard.x, this.player.x, pull);
          shard.y = Phaser.Math.Linear(shard.y, this.player.y, pull * 0.75);
        }
      }

      shard.body?.updateFromGameObject?.();
    });

    this.updateScrollerGroup(this.pickups, dt, time, (pickup) => {
      if (!pickup.active) {
        return;
      }

      pickup.rotation += dt * 1.6;
      pickup.x = pickup.getData('baseX') + Math.sin((time + pickup.getData('seed')) * 0.004) * 12;
      pickup.body?.updateFromGameObject?.();
    });
  }

  updateScrollerGroup(group, dt, time, extraUpdate) {
    group.children.iterate((child) => {
      if (!child || !child.active) {
        return;
      }

      const speedBonus = child.getData('speedBonus') || 0;
      child.y -= (this.currentSpeed + speedBonus) * dt;

      const driftRange = child.getData('driftRange') || 0;
      if (driftRange > 0) {
        child.x = child.getData('baseX') + Math.sin((time + child.getData('seed')) * child.getData('driftSpeed')) * driftRange;
      }

      const spin = child.getData('spin') || 0;
      if (spin) {
        child.angle += spin * dt;
      }

      child.body?.updateFromGameObject?.();
      extraUpdate?.(child);

      if (child.y < this.bounds.y - 120) {
        child.destroy();
      }
    });
  }

  updateBackdrop(dt, time) {
    this.zoneGlow.alpha = 0.08 + (Math.sin(time * 0.0018) * 0.02);

    this.laneGuides.forEach((guide, index) => {
      const focus = index === this.targetLane ? 0.08 : 0;
      guide.setFillStyle(this.currentZone.guideTint, 0.06 + focus + (Math.sin((time * 0.0018) + index) * 0.01));
    });

    this.speedStreaks.forEach((streak, index) => {
      streak.y += ((this.currentSpeed || 80) * dt * streak.speedFactor);
      if (streak.y > this.bounds.bottom + 80) {
        streak.y = this.bounds.y - Phaser.Math.Between(40, 180);
        streak.x = Phaser.Math.Between(this.bounds.x + 12, this.bounds.right - 12);
      }
      streak.alpha = 0.06 + (this.isSlipstreamActive() ? 0.06 : 0) + (index % 3 === 0 ? 0.03 : 0);
    });
  }

  updateZone() {
    const zoneIndex = this.getCurrentZoneIndex();
    if (zoneIndex !== this.zoneIndex) {
      this.setZone(zoneIndex);
    }
  }

  updateComboState() {
    if (this.combo > 0 && this.time.now > this.comboExpiresAt) {
      this.combo = 0;
      this.nextSlipstreamCombo = 12;
    }
  }

  updateTutorialState() {
    if (this.tutorialComplete) {
      return;
    }

    if (this.tutorialStage === 0 && this.playerLaneChanges > 0) {
      this.tutorialStage = 1;
      this.showBanner('GOOD CUT', '#7cf8ff', 460);
    }

    if (this.tutorialStage === 1 && this.shardsCollected >= 6) {
      this.tutorialStage = 2;
      this.phaseCharge = Math.max(this.phaseCharge, 100);
      this.showBanner('PHASE READY', '#d69aff', 560);
    }

    if (this.tutorialStage === 2 && (this.isPhaseActive() || this.distance >= 240)) {
      this.tutorialStage = 3;
      this.shieldCharges = Math.max(this.shieldCharges, 1);
      this.showBanner('SHIELD ONLINE', '#7dff9a', 560);
    }

    if (this.distance >= TUTORIAL_DEPTH) {
      this.tutorialComplete = true;
      window.localStorage.setItem(TUTORIAL_KEY, '1');
      this.showBanner('FULL DIVE OPEN', '#fff1d0', 860);
    }
  }

  refreshUi() {
    const depth = Math.floor(this.distance);
    const roundedScore = Math.floor(this.score);
    const phasePercent = this.isPhaseActive() ? 1 : (this.phaseCharge / 100);
    const phaseWidth = Math.max(0, 136 * phasePercent);

    this.scoreText.setText(roundedScore.toLocaleString());
    this.depthText.setText(`${depth.toLocaleString()}m`);
    this.comboText.setText(`x${Math.max(1, this.combo)}`);
    this.comboText.setColor(this.isSlipstreamActive() ? '#fff1d0' : '#ffd166');

    if (!this.launchStarted) {
      this.statusText.setText(this.countdownEndsAt ? 'COUNTDOWN' : 'TRAINING');
      this.statusText.setColor(this.tutorialMode ? '#d69aff' : '#d7c3a0');
    } else if (this.isSlipstreamActive()) {
      this.statusText.setText('SLIP x2');
      this.statusText.setColor('#fff1d0');
    } else if (this.isPhaseActive()) {
      this.statusText.setText('PHASE LIVE');
      this.statusText.setColor('#d69aff');
    } else if (this.isMagnetActive()) {
      this.statusText.setText('MAGNET');
      this.statusText.setColor('#7cf8ff');
    } else {
      this.statusText.setText(`${Math.round(this.currentSpeed)} SPD`);
      this.statusText.setColor('#d7c3a0');
    }

    this.hullText.setText(`HULL ${this.hull}/${this.maxHull}`);
    this.hullText.setColor(this.hull === 1 ? '#ffb09a' : '#fff1d0');
    this.shieldText.setText(`SHIELD ${this.shieldCharges > 0 ? this.shieldCharges : 'NONE'}`);
    this.shieldText.setColor(this.shieldCharges > 0 ? '#7dff9a' : '#c9b090');
    this.phaseStateText.setText(
      this.isPhaseActive()
        ? 'PHASE LIVE'
        : this.phaseCharge >= 100
          ? 'PHASE READY'
          : `PHASE ${Math.round(this.phaseCharge)}%`
    );
    this.phaseStateText.setColor(this.phaseCharge >= 100 || this.isPhaseActive() ? '#e9c8ff' : '#d7c3a0');
    this.phaseBarFill.displayWidth = phaseWidth;
    this.phaseBarFill.setFillStyle(this.phaseCharge >= 100 || this.isPhaseActive() ? 0xd69aff : 0x7cf8ff, phaseWidth > 0 ? 0.92 : 0);

    const magnetSeconds = this.isMagnetActive() ? ((this.magnetActiveUntil - this.time.now) / 1000).toFixed(1) : null;
    const activeSystems = [];
    if (this.shieldCharges > 0) {
      activeSystems.push(`SHIELD ${this.shieldCharges}`);
    }
    if (magnetSeconds) {
      activeSystems.push(`MAGNET ${magnetSeconds}s`);
    }
    if (this.isSlipstreamActive()) {
      activeSystems.push('SLIPSTREAM');
    }
    const compactSystems = activeSystems.map((item) => item
      .replace('SHIELD ', 'SH')
      .replace('MAGNET ', 'MAG ')
      .replace('SLIPSTREAM', 'SLIP'));
    this.systemsInfoText.setText(compactSystems.length > 0 ? `SYS: ${compactSystems.join(' | ')}` : 'SYS: CLEAN');

    if (!this.launchStarted) {
      this.hintText.setText(this.tutorialMode ? 'Training is paused so you can read the lane before it moves.' : 'The launch is slowed. Read the lane, then dive.');
      this.subHintText.setText(this.tutorialMode ? 'Press Space or tap Begin when ready.' : 'The shaft goes live when the countdown ends.');
    } else if (!this.tutorialComplete) {
      if (this.tutorialStage === 0) {
        this.hintText.setText('Make one lane cut.');
        this.subHintText.setText('The first rows are slowed so you can read them.');
      } else if (this.tutorialStage === 1) {
        this.hintText.setText('Hold the shard line to keep combo and fill phase.');
        this.subHintText.setText('Missed shards are fine. Late panic cuts are the real danger.');
      } else if (this.tutorialStage === 2) {
        this.hintText.setText('Phase is full. Press Space to ghost through one bad row.');
        this.subHintText.setText('Use it late, not early.');
      } else {
        this.hintText.setText('Shield is online. It can absorb one bad hit.');
        this.subHintText.setText(`Survive to ${TUTORIAL_DEPTH}m to unlock the full pattern mix.`);
      }
    } else if (this.isSlipstreamActive()) {
      this.hintText.setText('Slipstream is live: score doubles and the shaft sharpens.');
      this.subHintText.setText('Cut once and commit. Over-correcting is the trap.');
    } else if (this.phaseCharge >= 100) {
      this.hintText.setText('Phase is ready. Keep it for the row that fully breaks.');
      this.subHintText.setText('Near misses, milestones, and shard chains refill it fast.');
    } else if (this.isMagnetActive()) {
      this.hintText.setText('Magnet is live. Lean toward safety while loose shards get pulled in.');
      this.subHintText.setText('Use the breathing room to rebuild combo.');
    } else {
      this.hintText.setText('Stay on the shard line. Move late and keep combo alive.');
      this.subHintText.setText('Milestones feed score and phase. Rifts create rich bonus stretches.');
    }

    if (!this.launchStarted && this.tutorialMode) {
      this.objectiveLabel.setText('TRAINING');
      this.objectiveText.setText('MOVE ONCE, THEN START');
      this.objectiveText.setColor('#d69aff');
    } else if (!this.tutorialComplete) {
      this.objectiveLabel.setText('OBJECTIVE');
      if (this.tutorialStage === 0) {
        this.objectiveText.setText('CUT ONE LANE');
        this.objectiveText.setColor('#7cf8ff');
      } else if (this.tutorialStage === 1) {
        this.objectiveText.setText('HOLD 6 SHARDS');
        this.objectiveText.setColor('#ffd166');
      } else if (this.tutorialStage === 2) {
        this.objectiveText.setText('USE PHASE');
        this.objectiveText.setColor('#d69aff');
      } else {
        this.objectiveText.setText(`SURVIVE TO ${TUTORIAL_DEPTH}m`);
        this.objectiveText.setColor('#7dff9a');
      }
    } else if (this.riftRowsRemaining > 0) {
      this.objectiveLabel.setText('RIFT LINE');
      this.objectiveText.setText(`${this.riftRowsRemaining} RICH ROWS LEFT`);
      this.objectiveText.setColor('#d69aff');
    } else {
      const depthToRift = Math.max(0, Math.ceil(this.nextRiftDepth - depth));
      const depthToMilestone = Math.max(0, Math.ceil(this.nextMilestoneDepth - depth));
      this.objectiveLabel.setText('NEXT EVENT');
      this.objectiveText.setText(depthToRift < depthToMilestone ? `RIFT IN ${depthToRift}m` : `CACHE IN ${depthToMilestone}m`);
      this.objectiveText.setColor(depthToRift < depthToMilestone ? '#d69aff' : '#ffd166');
    }
  }

  showBanner(text, color = '#fff1d0', duration = 650) {
    this.bannerText.setText(text);
    this.bannerText.setColor(color);
    this.bannerText.setAlpha(1);
    this.bannerText.setVisible(true);

    if (this.bannerTween) {
      this.bannerTween.stop();
    }

    this.bannerTween = this.tweens.add({
      targets: this.bannerText,
      y: 126,
      alpha: 0,
      duration,
      onStart: () => {
        this.bannerText.y = 156;
      },
      onComplete: () => {
        this.bannerText.setVisible(false);
        this.bannerText.y = 156;
      }
    });
  }

  showFloatText(text, x, y, color = DROP_THEME.text, duration = 420) {
    const label = this.add.text(x, y, text, {
      fontFamily: BODY_FONT,
      fontSize: '18px',
      color
    }).setOrigin(0.5).setDepth(42);

    this.tweens.add({
      targets: label,
      y: y - 26,
      alpha: 0,
      duration,
      onComplete: () => label.destroy()
    });
  }

  endRun() {
    if (this.runEnded) {
      return;
    }

    this.runEnded = true;
    this.physics.pause();

    const finalScore = Math.floor(this.score);
    const finalDepth = Math.floor(this.distance);
    const bestScore = Number(window.localStorage.getItem(SCORE_KEY) || 0);
    const bestDepth = Number(window.localStorage.getItem(DEPTH_KEY) || 0);
    const newBestScore = finalScore > bestScore;
    const newBestDepth = finalDepth > bestDepth;

    if (newBestScore) {
      window.localStorage.setItem(SCORE_KEY, `${finalScore}`);
    }

    if (newBestDepth) {
      window.localStorage.setItem(DEPTH_KEY, `${finalDepth}`);
    }

    this.player.setTint(0xffa38c);
    this.player.setAlpha(0.8);
    this.showBanner('DIVE LOST', '#ffb09a', 800);
    this.audioManager?.playGameOver();

    this.time.delayedCall(900, () => {
      this.scene.start('GameOverScene', {
        score: finalScore,
        depth: finalDepth,
        shards: this.shardsCollected,
        bestCombo: this.bestCombo,
        survivedMs: this.time.now - (this.launchLiveAt || this.time.now),
        zoneName: this.currentZone.name,
        newBestScore,
        newBestDepth,
        nearMisses: this.nearMisses,
        slipstreams: this.slipstreamsTriggered,
        riftLines: this.riftLinesTriggered,
        shieldSaves: this.shieldSaves
      });
    });
  }
}
