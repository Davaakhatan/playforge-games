import Phaser from 'phaser';
import { STUDY_THEME } from '../utils/StudyTheme.js';
import StudyAudio from '../utils/StudyAudio.js';

export default class ResultsScene extends Phaser.Scene {
  constructor() {
    super('ResultsScene');
  }

  create(data) {
    this.summary = data.summary;
    this.audioSystem = new StudyAudio(this);
    this.deckAccent = this.summary.deckAccent ?? STUDY_THEME.colors.indigo;
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.drawBackdrop();
    this.createHero();
    this.createStats();
    this.createReviewPanel();
    this.createButtons();
  }

  drawBackdrop() {
    const { colors } = STUDY_THEME;

    this.add.rectangle(800, 500, 1600, 1000, colors.paperAlt);
    this.add.circle(158, 154, 222, colors.haze, 0.82);
    this.add.circle(1426, 180, 166, colors.mint, 0.74);
    this.add.circle(1316, 858, 230, colors.warm, 0.3);
    this.add.circle(286, 840, 214, colors.cyan, 0.08);

    const dots = this.add.graphics();
    dots.fillStyle(colors.border, 0.34);
    for (let x = 116; x < 1488; x += 44) {
      for (let y = 104; y < 928; y += 44) {
        dots.fillCircle(x, y, 1.5);
      }
    }
  }

  createHero() {
    this.createPanel(110, 60, 1380, 164, {
      fill: STUDY_THEME.colors.paper,
      accent: this.deckAccent
    });

    const headline = this.summary.accuracy >= 88
      ? 'LOCKED IN'
      : this.summary.accuracy >= 70
        ? 'GOOD REP'
        : 'KEEP THE LOOP';

    this.add.text(150, 92, headline, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '54px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.add.text(
      152,
      170,
      `${this.summary.deckTitle} | ${this.summary.modeLabel}${this.summary.daily ? ' | daily challenge' : ''}`,
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '24px',
        color: '#5d6f95'
      }
    );

    this.add.text(
      812,
      96,
      `Score ${this.summary.score.toLocaleString()}\nAccuracy ${this.summary.accuracy}% | Max streak ${this.summary.maxStreak}`,
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '26px',
        color: '#3e57ff',
        align: 'left'
      }
    );
  }

  createStats() {
    this.createPanel(110, 248, 860, 368, {
      fill: STUDY_THEME.colors.paperBlue,
      accent: STUDY_THEME.colors.indigo
    });
    this.add.text(150, 280, 'Run Snapshot', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '36px',
      fontStyle: '700',
      color: '#17224a'
    });

    const stats = [
      { label: 'Score', value: this.summary.score.toLocaleString() },
      { label: 'Correct', value: String(this.summary.correctCount) },
      { label: 'Accuracy', value: `${this.summary.accuracy}%` },
      { label: 'Mode best', value: this.summary.bestModeScore.toLocaleString() },
      { label: 'Mastery', value: `${this.summary.masteryBefore}% -> ${this.summary.masteryAfter}%` },
      { label: 'Study streak', value: `${this.summary.streakDays} days` }
    ];

    stats.forEach((entry, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      this.createStatTile(150 + column * 364, 344 + row * 92, 308, 74, entry.label, entry.value);
    });
  }

  createReviewPanel() {
    this.createPanel(1008, 248, 482, 368, {
      fill: this.summary.weakPrompts.length > 0 ? STUDY_THEME.colors.paperWarm : STUDY_THEME.colors.paperMint,
      accent: this.summary.weakPrompts.length > 0 ? STUDY_THEME.colors.gold : STUDY_THEME.colors.leaf
    });
    this.add.text(1044, 280, 'Review Queue', {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '36px',
      fontStyle: '700',
      color: '#17224a'
    });

    this.add.text(
      1044,
      348,
      this.summary.weakPrompts.length > 0
        ? this.summary.weakPrompts.map((entry, index) => `${index + 1}. ${entry}`).join('\n')
        : 'No weak cards this run.\nYou kept the board clean.',
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '22px',
        color: '#23325c',
        lineSpacing: 8,
        wordWrap: { width: 392 }
      }
    );

    this.add.text(
      1044,
      540,
      this.summary.daily
        ? `Daily best: ${this.summary.dailyBest.toLocaleString()}`
        : 'Tip: switch modes and test the same deck from a different angle.',
      {
        fontFamily: STUDY_THEME.fonts.body,
        fontSize: '20px',
        color: '#5d6f95',
        wordWrap: { width: 392 }
      }
    );
  }

  createButtons() {
    this.createPanel(110, 654, 1380, 172, {
      fill: STUDY_THEME.colors.paperViolet,
      accent: this.deckAccent
    });

    this.createButton(176, 710, 296, 68, 'RUN IT AGAIN', () => {
      this.audioSystem.click();
      this.scene.start('GameScene', {
        deckId: this.summary.deckId,
        mode: this.summary.mode,
        daily: this.summary.daily
      });
    }, 'primary');

    this.createButton(500, 710, 296, 68, 'SWAP MODE', () => {
      this.audioSystem.click();
      this.scene.start('GameScene', {
        deckId: this.summary.deckId,
        mode: this.summary.nextMode,
        daily: false
      });
    }, 'accent');

    this.createButton(824, 710, 250, 68, 'MENU', () => {
      this.audioSystem.click();
      this.scene.start('MenuScene');
    }, 'secondary');

    this.createButton(1100, 710, 180, 68, this.audioSystem.isMuted() ? 'MUTED' : 'SOUND', () => {
      this.audioSystem.toggleMute();
      this.scene.restart({ summary: this.summary });
    }, 'secondary', 22);
  }

  createPanel(x, y, width, height, options = {}) {
    const fill = options.fill ?? 0xffffff;
    const accent = options.accent ?? this.deckAccent;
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

  createStatTile(x, y, width, height, label, value) {
    const shadow = this.add.rectangle(x + 8, y + 10, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const card = this.add.rectangle(x, y, width, height, STUDY_THEME.colors.paper, 1).setOrigin(0, 0);
    card.setStrokeStyle(2, STUDY_THEME.colors.border, 1);
    const dot = this.add.circle(x + 24, y + 24, 10, this.deckAccent, 0.18);
    dot.setStrokeStyle(4, this.deckAccent, 0.9);
    this.add.text(x + 16, y + 12, label, {
      fontFamily: STUDY_THEME.fonts.body,
      fontSize: '16px',
      color: '#5d6f95'
    });
    this.add.text(x + 16, y + 34, value, {
      fontFamily: STUDY_THEME.fonts.display,
      fontSize: '24px',
      fontStyle: '700',
      color: '#17224a'
    });
    return { shadow, card };
  }

  createButton(x, y, width, height, label, onClick, style = 'primary', fontSize = 24) {
    const palette = {
      primary: { fill: STUDY_THEME.colors.indigo, border: 0x2b43db, text: '#ffffff' },
      accent: { fill: STUDY_THEME.colors.leaf, border: 0x1ea46d, text: '#ffffff' },
      secondary: { fill: STUDY_THEME.colors.paperBlue, border: STUDY_THEME.colors.border, text: '#17224a' }
    }[style];

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, STUDY_THEME.colors.shadow, 0.1).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const shine = this.add.rectangle(x + 12, y + 9, width - 24, 10, 0xffffff, style === 'secondary' ? 0.35 : 0.18).setOrigin(0, 0);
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
}
