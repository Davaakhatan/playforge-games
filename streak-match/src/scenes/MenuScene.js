import Phaser from 'phaser';
import { getAllDecks, getDailyChallenge } from '../data/decks.js';
import { MODE_COPY, STUDY_THEME, formatModeLabel } from '../utils/StudyTheme.js';
import StudyAudio from '../utils/StudyAudio.js';
import {
  getDeckMasteryPercent,
  getTodayKey,
  loadProfile
} from '../utils/profile.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
    this.selectedDeckId = 'cell-lab';
    this.selectedMode = 'match';
  }

  create() {
    this.profile = loadProfile();
    this.audioSystem = new StudyAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());
    this.decks = getAllDecks();
    this.daily = getDailyChallenge(getTodayKey());
    this.selectedDeckId ||= this.decks[0].id;
    this.selectedMode ||= 'match';

    this.drawBackdrop();
    this.createHeroPanel();
    this.createProfilePanel();
    this.createDeckPanel();
    this.createModePanel();
    this.createFooterPanel();
    this.createHeroBadges();
    this.refreshSelectionUi();
  }

  drawBackdrop() {
    const { colors } = STUDY_THEME;

    this.add.rectangle(800, 500, 1600, 1000, colors.paperAlt);
    this.add.circle(150, 148, 220, colors.haze, 0.82);
    this.add.circle(1436, 186, 164, colors.mint, 0.74);
    this.add.circle(1372, 848, 230, colors.warm, 0.32);
    this.add.circle(262, 832, 212, colors.cyan, 0.08);

    const dots = this.add.graphics();
    dots.fillStyle(colors.border, 0.38);
    for (let x = 116; x < 1488; x += 44) {
      for (let y = 104; y < 928; y += 44) {
        dots.fillCircle(x, y, 1.5);
      }
    }

    const cards = [
      { x: 128, y: 112, fill: colors.paperWarm, stroke: colors.gold, angle: -8 },
      { x: 1326, y: 116, fill: colors.paperMint, stroke: colors.leaf, angle: 7 },
      { x: 1260, y: 822, fill: colors.paperViolet, stroke: colors.violet, angle: -6 }
    ];

    cards.forEach(({ x, y, fill, stroke, angle }) => {
      const graphic = this.add.graphics();
      graphic.fillStyle(fill, 0.94);
      graphic.lineStyle(2, stroke, 0.32);
      graphic.fillRoundedRect(-48, -30, 96, 60, 18);
      graphic.strokeRoundedRect(-48, -30, 96, 60, 18);
      graphic.setPosition(x, y);
      graphic.setAngle(angle);
    });
  }

  createHeroPanel() {
    this.createPanel(90, 58, 900, 246, {
      fill: STUDY_THEME.colors.paper,
      accent: STUDY_THEME.colors.indigo
    });

    this.add.text(126, 92, 'STREAK MATCH', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '60px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.add.text(
      128,
      184,
      'Fast recall loops that look like a study app, not another game reskin.',
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '28px',
        color: '#23325c',
        wordWrap: { width: 760 }
      }
    );

    this.add.text(
      128,
      246,
      'Pick a deck, chase a streak, and let weak cards surface again until they finally stick.',
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '20px',
        color: '#5d6f95',
        wordWrap: { width: 760 }
      }
    );
  }

  createProfilePanel() {
    this.createPanel(1030, 58, 480, 246, {
      fill: STUDY_THEME.colors.paperMint,
      accent: STUDY_THEME.colors.leaf
    });

    this.add.text(1062, 92, 'Study Streak', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '30px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.streakValue = this.add.text(1064, 132, `${this.profile.streak.count} days`, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '42px',
      fontStyle: '700',
      color: '#3e57ff'
    });

    this.add.text(1064, 184, 'One clean drill a day keeps the streak alive.', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95',
      wordWrap: { width: 288 }
    });

    this.bestMatchValue = this.createStatTile(1064, 222, 174, 58, 'BEST MATCH');
    this.bestFlashValue = this.createStatTile(1250, 222, 174, 58, 'BEST FLASH');

    this.muteButton = this.createButton(1394, 82, 98, 38, 'SOUND', () => {
      this.audioSystem.toggleMute();
      this.audioSystem.click();
      this.refreshMuteLabel();
    }, 'secondary');

    this.refreshMuteLabel();
  }

  createDeckPanel() {
    this.createPanel(90, 340, 900, 394, {
      fill: STUDY_THEME.colors.paperBlue,
      accent: STUDY_THEME.colors.cyan
    });
    this.add.text(126, 370, 'Pick A Deck', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '42px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.deckButtons = [];

    this.decks.forEach((deck, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = 126 + column * 392;
      const y = 442 + row * 132;
      const button = this.createDeckCard(deck, x, y);
      this.deckButtons.push(button);
    });
  }

  createModePanel() {
    this.createPanel(1030, 340, 480, 394, {
      fill: STUDY_THEME.colors.paperViolet,
      accent: STUDY_THEME.colors.violet
    });
    this.add.text(1064, 370, 'Choose The Loop', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '36px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.modeButtons = ['match', 'flash'].map((mode, index) =>
      this.createModeCard(mode, 1064, 442 + index * 138)
    );
  }

  createFooterPanel() {
    this.createPanel(90, 764, 1420, 166, {
      fill: STUDY_THEME.colors.paperWarm,
      accent: STUDY_THEME.colors.gold
    });

    this.dailyInfo = this.add.text(126, 794, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '22px',
      color: '#23325c',
      wordWrap: { width: 640 }
    });

    this.masteryInfo = this.add.text(126, 850, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95',
      wordWrap: { width: 660 }
    });

    this.playButton = this.createButton(1034, 812, 190, 58, 'START MODE', () => {
      this.audioSystem.click();
      this.scene.start('GameScene', {
        deckId: this.selectedDeckId,
        mode: this.selectedMode,
        daily: false
      });
    }, 'primary');

    this.dailyButton = this.createButton(1260, 812, 190, 58, 'DAILY RUN', () => {
      this.audioSystem.click();
      this.scene.start('GameScene', {
        deckId: this.daily.deckId,
        mode: this.daily.mode,
        daily: true
      });
    }, 'accent');
  }

  createHeroBadges() {
    this.createChip(128, 76, 152, 34, 'QUICK RECALL', STUDY_THEME.colors.indigo);
    this.createChip(298, 76, 126, 34, 'DAILY XP', STUDY_THEME.colors.cyan);
  }

  createDeckCard(deck, x, y) {
    const container = this.add.container(x, y);
    const shadow = this.add.rectangle(12, 14, 360, 110, STUDY_THEME.colors.shadow, 0.12).setOrigin(0, 0);
    const card = this.add.rectangle(0, 0, 360, 110, STUDY_THEME.colors.paper, 1).setOrigin(0, 0);
    const border = this.add.rectangle(0, 0, 360, 110).setOrigin(0, 0);
    border.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const accent = this.add.circle(34, 32, 13, deck.accent, 0.18);
    accent.setStrokeStyle(4, deck.accent, 0.92);
    const chip = this.add.rectangle(244, 16, 98, 24, deck.accent, 0.14).setOrigin(0, 0);
    chip.setStrokeStyle(1, deck.accent, 0.42);
    const chipText = this.add.text(300, 28, `${deck.cards.length} cards`, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '12px',
      color: '#4d5c81'
    }).setOrigin(0.5);
    const title = this.add.text(62, 16, deck.title, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#17224a'
    });
    const subtitle = this.add.text(62, 48, deck.subtitle, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#5d6f95'
    });
    const mastery = this.add.text(62, 76, '', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '16px',
      color: '#23325c'
    });

    container.add([shadow, card, border, accent, chip, chipText, title, subtitle, mastery]);
    const zone = this.add.zone(x, y, 360, 110).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.audioSystem.click();
      this.selectedDeckId = deck.id;
      this.refreshSelectionUi();
    });
    zone.on('pointerover', () => {
      shadow.alpha = 0.22;
    });
    zone.on('pointerout', () => {
      shadow.alpha = 0.14;
    });

    return { container, card, border, mastery, chip, chipText, zone, deck };
  }

  createModeCard(mode, x, y) {
    const accent = mode === 'match' ? STUDY_THEME.colors.cyan : STUDY_THEME.colors.violet;
    const container = this.add.container(x, y);
    const shadow = this.add.rectangle(12, 14, 412, 116, STUDY_THEME.colors.shadow, 0.12).setOrigin(0, 0);
    const card = this.add.rectangle(0, 0, 412, 116, STUDY_THEME.colors.paper, 1).setOrigin(0, 0);
    const border = this.add.rectangle(0, 0, 412, 116).setOrigin(0, 0);
    border.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const ribbon = this.add.circle(32, 32, 13, accent, 0.18);
    ribbon.setStrokeStyle(4, accent, 0.9);
    const tag = this.add.rectangle(254, 18, 134, 24, accent, 0.14).setOrigin(0, 0);
    tag.setStrokeStyle(1, accent, 0.42);
    const tagText = this.add.text(321, 28, mode === 'match' ? 'PAIR + TIME' : 'FAST RECALL', {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '12px',
      color: '#4d5c81'
    }).setOrigin(0.5);
    const title = this.add.text(60, 16, formatModeLabel(mode), {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '28px',
      fontStyle: '700',
      color: '#17224a'
    });
    const body = this.add.text(24, 52, MODE_COPY[mode].blurb, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '18px',
      color: '#4d5c81',
      wordWrap: { width: 354 }
    });

    container.add([shadow, card, border, ribbon, tag, tagText, title, body]);
    const zone = this.add.zone(x, y, 412, 116).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      this.audioSystem.click();
      this.selectedMode = mode;
      this.refreshSelectionUi();
    });
    zone.on('pointerover', () => {
      shadow.alpha = 0.22;
    });
    zone.on('pointerout', () => {
      shadow.alpha = 0.14;
    });

    return { container, card, border, tag, zone, mode, accent };
  }

  createStatTile(x, y, width, height, label) {
    const shadow = this.add.rectangle(x + 8, y + 10, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const card = this.add.rectangle(x, y, width, height, STUDY_THEME.colors.paper).setOrigin(0, 0);
    card.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const labelText = this.add.text(x + 16, y + 10, label, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '14px',
      color: '#5d6f95'
    });
    const valueText = this.add.text(x + 16, y + 28, '0', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#17224a'
    });

    return { shadow, card, labelText, valueText };
  }

  createPanel(x, y, width, height, options = {}) {
    const fill = options.fill ?? 0xffffff;
    const accent = options.accent ?? STUDY_THEME.colors.indigo;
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
    wash.fillRoundedRect(x + 18, y + 18, width - 36, 66, 22);
    const dotA = this.add.circle(x + 32, y + 34, 8, accent, 0.85);
    const dotB = this.add.circle(x + 56, y + 34, 5, accent, 0.34);
    return { shadow, panel, wash, dotA, dotB };
  }

  createButton(x, y, width, height, label, onClick, style = 'primary', fontSize = 21) {
    const palette = {
      primary: { fill: STUDY_THEME.colors.indigo, border: 0x2b43db, text: '#ffffff' },
      accent: { fill: STUDY_THEME.colors.leaf, border: 0x1ea46d, text: '#ffffff' },
      secondary: { fill: STUDY_THEME.colors.paperBlue, border: STUDY_THEME.colors.border, text: '#17224a' }
    }[style];

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const shine = this.add.rectangle(x + 12, y + 9, width - 24, 10, 0xffffff, style === 'secondary' ? 0.35 : 0.16).setOrigin(0, 0);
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

  createChip(x, y, width, height, label, fill) {
    const chip = this.add.rectangle(x, y, width, height, fill, 0.14).setOrigin(0, 0);
    chip.setStrokeStyle(1, fill, 0.5);
    this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '14px',
      color: '#23325c'
    }).setOrigin(0.5);
  }

  refreshSelectionUi() {
    const selectedDeck = this.decks.find((deck) => deck.id === this.selectedDeckId) ?? this.decks[0];
    const masteryPercent = getDeckMasteryPercent(this.profile, selectedDeck);
    const dailyModeLabel = formatModeLabel(this.daily.mode);

    this.streakValue.setText(`${this.profile.streak.count} days`);
    this.bestMatchValue.valueText.setText(this.profile.stats.bestByMode.match.toLocaleString());
    this.bestFlashValue.valueText.setText(this.profile.stats.bestByMode.flash.toLocaleString());

    this.deckButtons.forEach(({ deck, card, border, mastery, chip }) => {
      const active = deck.id === selectedDeck.id;
      card.setFillStyle(active ? deck.accent : STUDY_THEME.colors.paper, active ? 0.12 : 1);
      border.setStrokeStyle(3, active ? deck.accent : STUDY_THEME.colors.ink, active ? 0.9 : 0.12);
      chip.setFillStyle(deck.accent, active ? 0.24 : 0.14);
      mastery.setText(`${getDeckMasteryPercent(this.profile, deck)}% mastered`);
    });

    this.modeButtons.forEach(({ mode, card, border, tag, accent }) => {
      const active = mode === this.selectedMode;
      card.setFillStyle(active ? accent : STUDY_THEME.colors.paper, active ? 0.12 : 1);
      border.setStrokeStyle(3, active ? accent : STUDY_THEME.colors.ink, active ? 0.9 : 0.12);
      tag.setFillStyle(accent, active ? 0.24 : 0.14);
    });

    this.dailyInfo.setText(
      `Daily run: ${this.daily.deckTitle} | ${dailyModeLabel} | Best ${this.profile.daily.best.toLocaleString()}`
    );
    this.masteryInfo.setText(
      `${selectedDeck.title} | ${masteryPercent}% mastery | ${selectedDeck.cards.length} cards`
    );
  }

  refreshMuteLabel() {
    const muted = this.audioSystem.isMuted();
    this.muteButton.button.setFillStyle(muted ? STUDY_THEME.colors.paperWarm : STUDY_THEME.colors.paper, 1);
    this.muteButton.text.setText(muted ? 'MUTED' : 'AUDIO');
  }
}
