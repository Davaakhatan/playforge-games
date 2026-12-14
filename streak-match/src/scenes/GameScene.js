import Phaser from 'phaser';
import { getDeckById } from '../data/decks.js';
import { MODE_COPY, STUDY_THEME, formatModeLabel } from '../utils/StudyTheme.js';
import StudyAudio from '../utils/StudyAudio.js';
import {
  applySessionResult,
  getDeckMasteryPercent,
  getMasteryValue,
  getTodayKey,
  hasSeenTutorial,
  loadProfile,
  markTutorialSeen,
  saveProfile
} from '../utils/profile.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create(data) {
    this.inputLocked=false;
    this.profile = loadProfile();
    this.audioSystem = new StudyAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.deck = getDeckById(data.deckId);
    this.mode = data.mode ?? 'match';
    this.daily = Boolean(data.daily);
    this.playedOn = getTodayKey();
    this.deckAccent = this.deck.accent;
    this.modeAccent = this.mode === 'match' ? STUDY_THEME.colors.cyan : STUDY_THEME.colors.violet;

    this.maxTime = this.mode === 'match' ? 78 : 70;
    if (this.daily) {
      this.maxTime -= 6;
    }

    this.timeRemaining = this.maxTime;
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.focusCharge = 0;
    this.focusBoost = 0;
    this.freezeMs = 0;
    this.correctCount = 0;
    this.questionCount = 0;
    this.roundIndex = 0;
    this.finished = false;
    this.running = false;
    this.recentIds = [];
    this.correctIds = new Set();
    this.weakIds = new Set();
    this.boardZones = [];
    this.masteryBefore = getDeckMasteryPercent(this.profile, this.deck);

    this.drawBackdrop();
    this.createTopBar();
    this.createPlayPanels();
    this.createFooter();
    this.createTimerLoop();
    this.bindKeys();
    this.refreshHud();

    if (!hasSeenTutorial(this.profile, this.mode)) {
      this.showTutorial();
    } else {
      this.beginRun();
    }
  }

  drawBackdrop() {
    const { colors } = STUDY_THEME;

    this.add.rectangle(800, 500, 1600, 1000, colors.paperAlt);
    this.add.circle(164, 160, 220, colors.haze, 0.82);
    this.add.circle(1442, 182, 172, colors.mint, 0.72);
    this.add.circle(1324, 858, 226, colors.warm, 0.28);
    this.add.circle(264, 834, 204, colors.cyan, 0.08);

    const dots = this.add.graphics();
    dots.fillStyle(colors.border, 0.34);
    for (let x = 116; x < 1488; x += 44) {
      for (let y = 94; y < 932; y += 44) {
        dots.fillCircle(x, y, 1.4);
      }
    }

    const chips = [
      { x: 148, y: 118, width: 108, fill: this.deckAccent, angle: -7 },
      { x: 1334, y: 114, width: 96, fill: this.modeAccent, angle: 8 }
    ];

    chips.forEach(({ x, y, width, fill, angle }) => {
      const graphic = this.add.graphics();
      graphic.fillStyle(fill, 0.16);
      graphic.fillRoundedRect(-width / 2, -16, width, 32, 16);
      graphic.setPosition(x, y);
      graphic.setAngle(angle);
    });
  }

  createTopBar() {
    this.createPanel(90, 38, 420, 102, {
      fill: STUDY_THEME.colors.paper,
      accent: this.deckAccent
    });
    this.createPanel(532, 38, 300, 102, {
      fill: STUDY_THEME.colors.paperBlue,
      accent: STUDY_THEME.colors.indigo
    });
    this.createPanel(854, 38, 210, 102, {
      fill: STUDY_THEME.colors.paperWarm,
      accent: STUDY_THEME.colors.gold
    });
    this.createPanel(1086, 38, 250, 102, {
      fill: STUDY_THEME.colors.paperViolet,
      accent: this.modeAccent
    });
    this.createPanel(1358, 38, 150, 102, {
      fill: STUDY_THEME.colors.paperMint,
      accent: STUDY_THEME.colors.leaf
    });

    this.metaTitle = this.add.text(118, 62, '', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '32px',
      fontStyle: '700',
      color: '#17224a'
    });
    this.metaSubtitle = this.add.text(118, 102, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95'
    });

    this.scoreText = this.add.text(560, 60, '0', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '46px',
      fontStyle: '700',
      color: '#3e57ff'
    });
    this.scoreLabel = this.add.text(560, 108, 'score | streak x1', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95'
    });

    this.timerText = this.add.text(882, 60, '78.0s', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '42px',
      fontStyle: '700',
      color: '#17224a'
    });
    this.timerLabel = this.add.text(882, 108, 'time left', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95'
    });

    this.focusLabel = this.add.text(1114, 60, 'FOCUS', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#17224a'
    });
    this.focusBarBack = this.add.rectangle(1114, 104, 190, 18, STUDY_THEME.colors.paperBlue).setOrigin(0, 0.5);
    this.focusBarBack.setStrokeStyle(3, STUDY_THEME.colors.ink, 0.12);
    this.focusBarFill = this.add.rectangle(1114, 104, 0, 18, this.modeAccent).setOrigin(0, 0.5);
    this.focusValueText = this.add.text(1114, 118, 'build 0%', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '16px',
      color: '#5d6f95'
    });

    this.muteButton = this.createButton(1382, 52, 106, 38, 'AUDIO', () => {
      this.audioSystem.toggleMute();
      this.refreshMuteLabel();
    }, 'secondary');
    this.menuButton = this.createButton(1382, 96, 106, 28, 'MENU', () => {
      this.audioSystem.click();
      this.scene.start('MenuScene');
    }, 'secondary', 18);
    this.refreshMuteLabel();
  }

  createPlayPanels() {
    this.createPanel(90, 162, 1040, 628, {
      fill: STUDY_THEME.colors.paper,
      accent: this.deckAccent
    });
    this.createPanel(1160, 162, 350, 628, {
      fill: STUDY_THEME.colors.paperWarm,
      accent: this.modeAccent
    });

    this.playHeader = this.add.text(124, 184, '', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '30px',
      fontStyle: '700',
      color: '#17224a'
    });
    this.playHint = this.add.text(124, 220, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95',
      wordWrap: { width: 900 }
    });

    this.boardLayer = this.add.container(0, 0);
    this.sideHeader = this.add.text(1188, 188, 'Live Notes', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '30px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.sideMain = this.add.text(1188, 236, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '21px',
      color: '#23325c',
      lineSpacing: 6,
      wordWrap: { width: 280 }
    });

    this.sideStats = this.add.text(1188, 414, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '19px',
      color: '#5d6f95',
      lineSpacing: 6,
      wordWrap: { width: 280 }
    });

    this.weakHeader = this.add.text(1188, 596, 'Weak Lane', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '26px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.weakText = this.add.text(1188, 638, 'No misses yet.', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95',
      lineSpacing: 5,
      wordWrap: { width: 280 }
    });
  }

  createFooter() {
    this.createPanel(90, 816, 1420, 118, {
      fill: STUDY_THEME.colors.paperBlue,
      accent: this.deckAccent
    });

    this.statusText = this.add.text(120, 842, '', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '30px',
      fontStyle: '700',
      color: '#17224a'
    });
    this.helperText = this.add.text(120, 882, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95',
      wordWrap: { width: 1280 }
    });
  }

  createTimerLoop() {
    this.timerEvent = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        if (!this.running || this.finished) {
          return;
        }

        if (this.freezeMs > 0) {
          this.freezeMs = Math.max(0, this.freezeMs - 100);
          this.refreshHud();
          return;
        }

        this.timeRemaining = Math.max(0, (Math.round(this.timeRemaining * 10) - 1) / 10);
        this.refreshHud();

        if (this.timeRemaining <= 0) {
          this.finishRun();
        }
      }
    });
  }

  bindKeys() {
    if (!this.input.keyboard) {
      return;
    }

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.finished) {
        this.audioSystem.click();
        this.scene.start('MenuScene');
      }
    });

    ['ONE', 'TWO', 'THREE', 'FOUR', 'NUMPAD_ONE', 'NUMPAD_TWO', 'NUMPAD_THREE', 'NUMPAD_FOUR']
      .forEach((keyCode, index) => {
        this.input.keyboard.on(`keydown-${keyCode}`, () => {
          if (this.mode !== 'flash' || !this.running || !this.flashOptions?.length) {
            return;
          }

          const option = this.flashOptions[index % 4];
          if (option) {
            this.answerFlash(option);
          }
        });
      });
  }

  showTutorial() {
    const overlay = this.add.container(0, 0).setDepth(40);
    overlay.add(this.add.rectangle(800, 500, 1600, 1000, 0x17224a, 0.34));

    const cardShadow = this.add.rectangle(812, 514, 980, 560, STUDY_THEME.colors.shadow, 0.14);
    const card = this.add.rectangle(800, 500, 980, 560, STUDY_THEME.colors.paper, 1);
    card.setStrokeStyle(3, STUDY_THEME.colors.ink, 0.12);
    const band = this.add.rectangle(420, 236, 148, 26, this.modeAccent, 0.9).setOrigin(0, 0).setAngle(-2);
    const chip = this.add.rectangle(420, 278, 168, 34, this.modeAccent, 0.14).setOrigin(0, 0);
    chip.setStrokeStyle(1, this.modeAccent, 0.45);
    const chipText = this.add.text(497, 287, this.daily ? 'DAILY DRILL' : 'FIRST-RUN GUIDE', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '14px',
      color: '#23325c'
    }).setOrigin(0.5);
    overlay.add([cardShadow, card, band, chip, chipText]);

    overlay.add(this.add.text(800, 260, MODE_COPY[this.mode].tutorialTitle, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '50px',
      fontStyle: '700',
      color: '#17224a'
    }).setOrigin(0.5));

    overlay.add(this.add.text(
      800,
      324,
      `${this.deck.title} | ${formatModeLabel(this.mode)}${this.daily ? ' | Daily challenge' : ''}`,
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '22px',
        color: '#5d6f95'
      }
    ).setOrigin(0.5));

    MODE_COPY[this.mode].tutorialSteps.forEach((line, index) => {
      overlay.add(this.add.text(430, 394 + index * 78, `${index + 1}. ${line}`, {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '24px',
        color: '#23325c',
        wordWrap: { width: 730 }
      }));
    });

    overlay.add(this.add.text(
      430,
      652,
      this.mode === 'match'
        ? 'Goal: clear boards cleanly and keep the streak alive.'
        : 'Goal: keep recall fast enough to stop the timer from collapsing.',
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '21px',
        color: '#3e57ff',
        wordWrap: { width: 740 }
      }
    ));

    const startButton = this.createButton(640, 760, 320, 64, 'BEGIN DRILL', () => {
      this.audioSystem.click();
      const nextProfile = markTutorialSeen(this.profile, this.mode);
      this.profile = nextProfile;
      saveProfile(nextProfile);
      startButton.zone.destroy();
      overlay.destroy(true);
      this.beginRun();
    }, 'primary');

    overlay.add([startButton.shadow, startButton.button, startButton.shine, startButton.base, startButton.text]);
    startButton.shadow.setDepth(41);
    startButton.button.setDepth(41);
    startButton.shine.setDepth(41);
    startButton.base.setDepth(41);
    startButton.text.setDepth(41);
    startButton.zone.setDepth(41);
  }

  beginRun() {
    this.running = true;
    this.statusText.setText(this.daily ? 'Daily board is live.' : 'Run is live.');
    this.helperText.setText(
      this.mode === 'match'
        ? 'Tap a term, then its match. Wrong pairs cost 2.5s.'
        : 'Pick the strongest answer fast. Keys 1-4 also work.'
    );
    this.startNextRound();
  }

  startNextRound() {
    if (this.finished) {
      return;
    }

    this.roundIndex += 1;
    this.clearBoard();
    this.selectedLeft = null;
    this.selectedRight = null;

    if (this.mode === 'match') {
      this.buildMatchRound();
    } else {
      this.buildFlashRound();
    }

    this.refreshHud();
  }

  buildMatchRound() {
    this.playHeader.setText(`Round ${this.roundIndex} | Match the pairs`);
    this.playHint.setText('Tap a term on the left, then lock its match on the right.');

    this.leftCards = [];
    this.rightCards = [];

    const items = this.pickItems(4);
    const prompts = items;
    const answers = Phaser.Utils.Array.Shuffle([...items]);
    const startY = 292;
    const leftX = 246;
    const rightX = 670;
    const cardHeight = 100;
    const gap = 114;

    this.boardLayer.add(this.add.text(176, 252, 'PROMPTS', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#5d6f95'
    }));
    this.boardLayer.add(this.add.text(600, 252, 'MATCHES', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#5d6f95'
    }));

    prompts.forEach((item, index) => {
      const card = this.createAnswerCard(leftX, startY + index * gap, 360, cardHeight, item.prompt, 'TERM', item, 'left');
      this.leftCards.push(card);
    });

    answers.forEach((item, index) => {
      const card = this.createAnswerCard(
        rightX,
        startY + index * gap,
        360,
        cardHeight,
        item.answer,
        'MATCH',
        item,
        'right'
      );
      this.rightCards.push(card);
    });
  }

  buildFlashRound() {
    this.playHeader.setText(`Round ${this.roundIndex} | Flash recall`);
    this.playHint.setText('Read the prompt card, then hit the best answer before the timer slips.');

    const [correctItem] = this.pickItems(1);
    this.currentFlashItem = correctItem;
    const decoys = this.pickDecoys(correctItem, 3);
    const options = Phaser.Utils.Array.Shuffle([correctItem, ...decoys]);

    const promptShadow = this.add.rectangle(616, 338, 780, 150, STUDY_THEME.colors.shadow, 0.1).setOrigin(0.5);
    const promptPanel = this.add.rectangle(610, 330, 780, 150, STUDY_THEME.colors.paper, 1).setOrigin(0.5);
    promptPanel.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const promptRibbon = this.add.circle(230, 264, 12, this.modeAccent, 0.18);
    promptRibbon.setStrokeStyle(4, this.modeAccent, 0.9);
    const promptHeader = this.add.text(238, 250, 'PROMPT', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#5d6f95'
    });
    const promptText = this.add.text(610, 330, correctItem.prompt, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '34px',
      fontStyle: '700',
      color: '#17224a',
      align: 'center',
      wordWrap: { width: 660 }
    }).setOrigin(0.5);
    this.boardLayer.add([promptShadow, promptPanel, promptRibbon, promptHeader, promptText]);

    this.flashOptions = [];
    const coords = [
      { x: 262, y: 472 },
      { x: 648, y: 472 },
      { x: 262, y: 618 },
      { x: 648, y: 618 }
    ];

    options.forEach((item, index) => {
      const option = this.createFlashOption(
        coords[index].x,
        coords[index].y,
        334,
        118,
        `${index + 1}`,
        item.answer,
        item,
        item.id === correctItem.id
      );
      this.flashOptions.push(option);
    });
  }

  createAnswerCard(x, y, width, height, body, label, item, side) {
    const container = this.add.container(x, y);
    const accentColor = side === 'left' ? this.deckAccent : this.modeAccent;
    const shadow = this.add.rectangle(10, 12, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const card = this.add.rectangle(0, 0, width, height, STUDY_THEME.colors.paper, 1).setOrigin(0, 0);
    const border = this.add.rectangle(0, 0, width, height).setOrigin(0, 0);
    border.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const accentBar = this.add.circle(side === 'left' ? 28 : width - 28, 28, 12, accentColor, 0.18);
    accentBar.setStrokeStyle(4, accentColor, 0.9);
    const labelChip = this.add.rectangle(54, 16, 74, 22, accentColor, 0.14).setOrigin(0, 0);
    labelChip.setStrokeStyle(1, accentColor, 0.42);
    const labelText = this.add.text(91, 27, label, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '13px',
      color: '#4d5c81'
    }).setOrigin(0.5);
    const bodyText = this.add.text(20, 46, body, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '22px',
      color: '#17224a',
      wordWrap: { width: width - 40 }
    });

    container.add([shadow, card, border, accentBar, labelChip, labelText, bodyText]);
    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this.onMatchCardPicked(cardObject));
    zone.on('pointerover', () => {
      if (!cardObject.matched) {
        shadow.alpha = 0.18;
      }
    });
    zone.on('pointerout', () => {
      if (!cardObject.matched) {
        shadow.alpha = 0.12;
      }
    });
    this.boardZones.push(zone);

    const cardObject = {
      root: container,
      shadow,
      card,
      border,
      item,
      side,
      matched: false,
      labelChip,
      accentBar,
      zone
    };

    this.boardLayer.add(container);
    return cardObject;
  }

  createFlashOption(x, y, width, height, keyLabel, body, item, correct) {
    const container = this.add.container(x, y);
    const shadow = this.add.rectangle(10, 12, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const card = this.add.rectangle(0, 0, width, height, STUDY_THEME.colors.paper, 1).setOrigin(0, 0);
    const border = this.add.rectangle(0, 0, width, height).setOrigin(0, 0);
    border.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const accentBand = this.add.circle(32, 32, 14, this.modeAccent, 0.18);
    accentBand.setStrokeStyle(4, this.modeAccent, 0.9);
    const pill = this.add.rectangle(58, 18, 42, 30, this.modeAccent, 0.14).setOrigin(0, 0);
    pill.setStrokeStyle(1, this.modeAccent, 0.42);
    const keyText = this.add.text(79, 35, keyLabel, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '16px',
      fontStyle: '700',
      color: '#4d5c81'
    }).setOrigin(0.5);
    const bodyText = this.add.text(22, 60, body, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '20px',
      color: '#17224a',
      wordWrap: { width: width - 44 }
    });

    container.add([shadow, card, border, accentBand, pill, keyText, bodyText]);
    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    this.boardZones.push(zone);

    const option = {
      root: container,
      shadow,
      card,
      border,
      item,
      correct,
      pill,
      accentBand,
      zone
    };

    zone.on('pointerdown', () => this.answerFlash(option));
    zone.on('pointerover', () => {
      if (!option.locked) {
        shadow.alpha = 0.18;
      }
    });
    zone.on('pointerout', () => {
      if (!option.locked) {
        shadow.alpha = 0.12;
      }
    });
    this.boardLayer.add(container);
    return option;
  }

  onMatchCardPicked(cardObject) {
    if (this.inputLocked || !this.running || this.finished || cardObject.matched) {
      return;
    }

    this.audioSystem.click();

    if (cardObject.side === 'left') {
      if (this.selectedLeft && this.selectedLeft !== cardObject) {
        this.setCardSelected(this.selectedLeft, false);
      }
      this.selectedLeft = cardObject;
      this.setCardSelected(cardObject, true);
    } else {
      if (this.selectedRight && this.selectedRight !== cardObject) {
        this.setCardSelected(this.selectedRight, false);
      }
      this.selectedRight = cardObject;
      this.setCardSelected(cardObject, true);
    }

    if (this.selectedLeft && this.selectedRight) {
      const left = this.selectedLeft;
      const right = this.selectedRight;
      this.selectedLeft = null;
      this.selectedRight = null;

      if (left.item.id === right.item.id) {
        this.resolveCorrect([left.item.id], [left, right], 2.1);
      } else {
        this.resolveWrong([left.item.id, right.item.id], [left, right], 2.5);
      }
    }
  }

  answerFlash(option) {
    if (this.inputLocked || !this.running || this.finished || option.locked) {
      return;
    }

    this.audioSystem.click();

    if (option.correct) {
      this.resolveCorrect([option.item.id], [option], 1.5, 0.9);
    } else {
      const correctOption = this.flashOptions.find((entry) => entry.correct);
      this.resolveWrong([this.currentFlashItem?.id].filter(Boolean), [option, correctOption], 2.1);
    }
  }

  resolveCorrect(cardIds, visuals, timeBonus, basePoints = 1) {
    this.questionCount += 1;
    this.correctCount += 1;
    this.streak += 1;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    this.timeRemaining = Math.min(this.maxTime, this.timeRemaining + timeBonus);

    const streakBand = 1 + Math.min(3, Math.floor((this.streak - 1) / 4));
    const focusBand = this.focusBoost > 0 ? 2 : 1;
    const points = Math.round((this.mode === 'match' ? 110 : 95) * streakBand * focusBand * basePoints);
    this.score += points;
    this.focusCharge = Math.min(100, this.focusCharge + 24);

    if (this.focusBoost > 0) {
      this.focusBoost -= 1;
    }

    cardIds.forEach((cardId) => {
      this.correctIds.add(cardId);
      this.rememberCard(cardId);
    });

    this.audioSystem.correct();
    this.statusText.setText(`Locked in +${points}`);
    this.helperText.setText(`Streak x${streakBand}${focusBand > 1 ? ' | Focus burst live' : ''}`);

    visuals.filter(Boolean).forEach((visual) => {
      visual.card.setFillStyle(0xeafff6, 1);
      visual.border.setStrokeStyle(2, 0x15b779, 1);
      if (visual.labelChip) {
        visual.labelChip.setFillStyle(0x15b779, 0.18);
      }
      if (visual.pill) {
        visual.pill.setFillStyle(0x15b779, 0.18);
      }
      visual.locked = true;
      visual.zone.disableInteractive();
    });

    if (this.focusCharge >= 100) {
      this.activateFocusBurst();
    }

    if (this.mode === 'match') {
      visuals.forEach((visual) => {
        visual.matched = true;
      });

      this.time.delayedCall(240, () => {
        visuals.forEach((visual) => {
          if (visual?.root) {
            visual.root.alpha = 0.35;
          }
        });

        const done = this.leftCards.every((entry) => entry.matched) && this.rightCards.every((entry) => entry.matched);
        if (done) {
          this.time.delayedCall(260, () => this.startNextRound());
        }
      });
    } else {
      this.flashOptions.forEach((entry) => {
        entry.locked = true;
        entry.zone.disableInteractive();
        if (entry.correct) {
          entry.card.setFillStyle(0xeafff6, 1);
          entry.border.setStrokeStyle(2, 0x15b779, 1);
          entry.pill.setFillStyle(0x15b779, 0.18);
        }
      });

      this.time.delayedCall(340, () => this.startNextRound());
    }

    this.refreshHud();
  }

  resolveWrong(cardIds, visuals, timePenalty) {
    this.questionCount += 1;
    this.streak = 0;
    this.focusCharge = Math.max(0, this.focusCharge - 28);
    this.focusBoost = 0;
    this.timeRemaining = Math.max(0, this.timeRemaining - timePenalty);
    cardIds.forEach((cardId) => this.weakIds.add(cardId));
    this.audioSystem.wrong();
    this.statusText.setText(`Missed. -${timePenalty.toFixed(1)}s`);
    this.helperText.setText('Weak cards come back sooner. Read it once, then hit it clean next pass.');

    visuals.filter(Boolean).forEach((visual) => {
      visual.card.setFillStyle(0xffefef, 1);
      visual.border.setStrokeStyle(2, 0xef4444, 1);
      if (visual.labelChip) {
        visual.labelChip.setFillStyle(0xef4444, 0.14);
      }
      if (visual.pill) {
        visual.pill.setFillStyle(0xef4444, 0.14);
      }
    });

    this.inputLocked=true;
    this.time.delayedCall(220, () => {
      this.inputLocked=false;
      visuals.filter(Boolean).forEach((visual) => {
        if (visual.matched) {
          return;
        }
        visual.card.setFillStyle(
          STUDY_THEME.colors.paper,
          1
        );
        visual.border.setStrokeStyle(3, STUDY_THEME.colors.ink, 0.12);
        if (visual.labelChip) {
          visual.labelChip.setFillStyle(visual.side === 'left' ? this.deckAccent : this.modeAccent, 0.16);
        }
        if (visual.pill) {
          visual.pill.setFillStyle(this.modeAccent, 0.16);
        }
      });
    });

    this.refreshHud();

    if (this.timeRemaining <= 0) {
      this.finishRun();
    }
  }

  activateFocusBurst() {
    this.focusCharge = 0;
    this.focusBoost = 3;
    this.freezeMs = 2500;
    this.timeRemaining = Math.min(this.maxTime, this.timeRemaining + 4);
    this.audioSystem.burst();
    this.statusText.setText('Focus burst armed.');
    this.helperText.setText('Next three correct answers score double, and the timer pauses for a moment.');
  }

  clearBoard() {
    this.boardLayer.removeAll(true);
    this.boardZones.forEach((zone) => zone.destroy());
    this.boardZones = [];
  }

  refreshHud() {
    const accuracy = this.questionCount > 0
      ? Math.round((this.correctCount / this.questionCount) * 100)
      : 100;
    const streakBand = 1 + Math.min(3, Math.floor(this.streak / 4));
    const weakLabels = [...this.weakIds]
      .slice(-4)
      .map((cardId) => this.findCard(cardId)?.prompt ?? cardId);

    this.metaTitle.setText(this.deck.title);
    this.metaSubtitle.setText(
      `${formatModeLabel(this.mode)} | ${this.daily ? 'daily challenge' : this.deck.subtitle}`
    );
    this.scoreText.setText(this.score.toLocaleString());
    this.scoreLabel.setText(`streak x${streakBand} | clean hits ${this.correctCount}`);
    this.timerText.setText(`${this.timeRemaining.toFixed(1)}s`);
    this.timerLabel.setText(this.freezeMs > 0 ? 'timer paused by focus' : 'time left');
    this.focusBarFill.width = 190 * (this.focusCharge / 100);
    this.focusValueText.setText(
      this.focusBoost > 0
        ? `burst live | ${this.focusBoost} answers left`
        : `build ${Math.round(this.focusCharge)}%`
    );

    this.sideMain.setText(
      this.mode === 'match'
        ? 'Pair clean. Wrong links cost time, and weak cards cycle back in.'
        : 'Read once, answer once, move. Long streaks make the run worth more.'
    );

    this.sideStats.setText(
      [
        `Accuracy: ${accuracy}%`,
        `Best streak: ${this.maxStreak}`,
        `Deck mastery: ${getDeckMasteryPercent(this.profile, this.deck)}%`,
        `Daily: ${this.daily ? 'fixed seed' : 'free run'}`
      ].join('\n')
    );

    this.weakText.setText(
      weakLabels.length > 0
        ? weakLabels.map((label, index) => `${index + 1}. ${label}`).join('\n')
        : 'No misses yet.'
    );
  }

  pickItems(count, excludedIds = []) {
    const excluded = new Set(excludedIds);

    return [...this.deck.cards]
      .filter((card) => !excluded.has(card.id))
      .map((card) => {
        const mastery = getMasteryValue(this.profile, this.deck.id, card.id);
        const weakBoost = this.weakIds.has(card.id) ? 1.8 : 0;
        const recentPenalty = this.recentIds.includes(card.id) ? 1.6 : 0;
        const randomness = Phaser.Math.FloatBetween(0, 1.25);
        const priority = (5 - mastery) * 1.7 + weakBoost + randomness - recentPenalty;

        return { card, priority };
      })
      .sort((a, b) => b.priority - a.priority)
      .slice(0, count)
      .map((entry) => entry.card);
  }

  pickDecoys(correctItem, count) {
    return Phaser.Utils.Array.Shuffle(
      this.deck.cards.filter((card) => card.id !== correctItem.id)
    ).slice(0, count);
  }

  rememberCard(cardId) {
    this.recentIds = [cardId, ...this.recentIds.filter((entry) => entry !== cardId)].slice(0, 8);
  }

  findCard(cardId) {
    return this.deck.cards.find((card) => card.id === cardId);
  }

  setCardSelected(card, selected) {
    if (!card || card.matched) {
      return;
    }

    const accentColor = card.side === 'right' ? this.modeAccent : this.deckAccent;
    card.card.setFillStyle(accentColor, selected ? 0.14 : 0.05);
    card.border.setStrokeStyle(2, selected ? accentColor : STUDY_THEME.colors.border, 1);
    card.shadow.alpha = selected ? 0.2 : 0.12;
  }

  finishRun() {
    if (this.finished) {
      return;
    }

    this.finished = true;
    this.running = false;
    this.audioSystem.finish();

    const result = {
      playedOn: this.playedOn,
      deckId: this.deck.id,
      mode: this.mode,
      score: this.score,
      correctCount: this.correctCount,
      questionCount: this.questionCount,
      maxStreak: this.maxStreak,
      correctIds: [...this.correctIds],
      weakIds: [...this.weakIds],
      daily: this.daily
    };

    const nextProfile = applySessionResult(this.profile, result);
    saveProfile(nextProfile);

    this.scene.start('ResultsScene', {
      summary: {
        ...result,
        deckTitle: this.deck.title,
        modeLabel: formatModeLabel(this.mode),
        accuracy: this.questionCount > 0
          ? Math.round((this.correctCount / this.questionCount) * 100)
          : 100,
        masteryBefore: this.masteryBefore,
        masteryAfter: getDeckMasteryPercent(nextProfile, this.deck),
        weakPrompts: [...this.weakIds].slice(-4).map((cardId) => this.findCard(cardId)?.prompt ?? cardId),
        nextMode: this.mode === 'match' ? 'flash' : 'match',
        bestModeScore: nextProfile.stats.bestByMode[this.mode],
        dailyBest: nextProfile.daily.best,
        streakDays: nextProfile.streak.count,
        deckAccent: this.deckAccent
      }
    });
  }

  createPanel(x, y, width, height, options = {}) {
    const fill = options.fill ?? 0xffffff;
    const accent = options.accent ?? this.modeAccent ?? STUDY_THEME.colors.indigo;
    const shadow = this.add.graphics();
    shadow.fillStyle(STUDY_THEME.colors.shadow, 0.1);
    shadow.fillRoundedRect(x + 12, y + 16, width, height, 30);

    const panel = this.add.graphics();
    panel.fillStyle(fill, 1);
    panel.lineStyle(2, STUDY_THEME.colors.border, 1);
    panel.fillRoundedRect(x, y, width, height, 30);
    panel.strokeRoundedRect(x, y, width, height, 30);

    const wash = this.add.graphics();
    wash.fillStyle(accent, 0.08);
    wash.fillRoundedRect(x + 18, y + 18, width - 36, 64, 22);
    const dotA = this.add.circle(x + 32, y + 34, 8, accent, 0.85);
    const dotB = this.add.circle(x + 56, y + 34, 5, accent, 0.34);
    return { shadow, panel, wash, dotA, dotB };
  }

  createButton(x, y, width, height, label, onClick, style = 'primary', fontSize = 20) {
    const palette = {
      primary: { fill: STUDY_THEME.colors.indigo, border: 0x2b43db, text: '#ffffff' },
      secondary: { fill: STUDY_THEME.colors.paperBlue, border: STUDY_THEME.colors.border, text: '#17224a' }
    }[style];

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const shine = this.add.rectangle(
      x + 12,
      y + 9,
      width - 24,
      10,
      0xffffff,
      style === 'secondary' ? 0.35 : 0.18
    ).setOrigin(0, 0);
    const base = this.add.rectangle(x + 12, y + height - 12, width - 24, 4, palette.border, 0.22).setOrigin(0, 0);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: `${fontSize}px`,
      fontStyle: '700',
      color: palette.text
    }).setOrigin(0.5);

    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    zone.on('pointerover', () => {
      button.y -= 2;
      shine.y -= 2;
      base.y -= 2;
      text.y -= 2;
    });
    zone.on('pointerout', () => {
      button.y = y;
      shine.y = y + 10;
      base.y = y + height - 12;
      text.y = y + height / 2;
    });

    return { shadow, button, shine, base, text, zone };
  }

  refreshMuteLabel() {
    const muted = this.audioSystem.isMuted();
    this.muteButton.button.setFillStyle(muted ? STUDY_THEME.colors.paperWarm : STUDY_THEME.colors.paper, 1);
    this.muteButton.text.setText(muted ? 'MUTED' : 'AUDIO');
  }
}
