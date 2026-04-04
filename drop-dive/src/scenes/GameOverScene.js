import Phaser from 'phaser';
import { DROP_THEME } from '../utils/DropTheme.js';

const SCORE_KEY = 'dropDiveBestScore';
const DEPTH_KEY = 'dropDiveBestDepth';
const DISPLAY_FONT = 'Arial Black, Impact, sans-serif';
const BODY_FONT = 'Verdana, Geneva, sans-serif';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.summary = data ?? {};
  }

  create() {
    this.audioManager = this.registry.get('dropDiveAudio');
    this.audioManager?.bindSceneInput(this);
    this.audioManager?.setScene(this, 'gameover');
    this.audioManager?.playGameOver();

    const summary = {
      score: 0,
      depth: 0,
      shards: 0,
      bestCombo: 0,
      survivedMs: 0,
      zoneName: 'Twilight Drop',
      newBestScore: false,
      newBestDepth: false,
      nearMisses: 0,
      slipstreams: 0,
      riftLines: 0,
      shieldSaves: 0,
      ...this.summary
    };

    const bestScore = Number(window.localStorage.getItem(SCORE_KEY) || 0);
    const bestDepth = Number(window.localStorage.getItem(DEPTH_KEY) || 0);
    const survivedSeconds = Math.max(1, Math.round(summary.survivedMs / 1000));
    const width = this.scale.width;
    const centerX = width / 2;

    this.drawBackdrop();

    this.add.text(centerX, 112, 'DIVE BLOWN', {
      fontFamily: DISPLAY_FONT,
      fontSize: '92px',
      color: DROP_THEME.text,
      stroke: '#0d3d67',
      strokeThickness: 8,
      letterSpacing: 3
    }).setOrigin(0.5);

    this.add.text(centerX, 204,
      `You made it through ${summary.zoneName}. Bank the data, read the pattern, and dive again.`,
      {
        fontFamily: BODY_FONT,
        fontSize: '24px',
        color: DROP_THEME.textSoft,
        align: 'center',
        wordWrap: { width: 1100 }
      }
    ).setOrigin(0.5);

    const mainPanel = this.createPanel(120, 264, 1488, 516);
    const footerPanel = this.createPanel(120, 804, 1488, 120);

    const stats = [
      ['Score', `${summary.score.toLocaleString()}`, '#7cf8ff'],
      ['Depth', `${summary.depth.toLocaleString()}m`, '#ffd166'],
      ['Shards', `${summary.shards}`, '#d69aff'],
      ['Best combo', `x${summary.bestCombo}`, '#fff1d0'],
      ['Time', `${survivedSeconds}s`, '#7dff9a'],
      ['Zone', summary.zoneName.toUpperCase(), '#ffd8c8'],
      ['Rift lines', `${summary.riftLines}`, '#d69aff'],
      ['Shield saves', `${summary.shieldSaves}`, '#7dff9a']
    ];

    stats.forEach(([label, value, color], index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const cardX = mainPanel.x + 34 + (col * 728);
      const cardY = mainPanel.y + 34 + (row * 106);
      this.createStatCard(cardX, cardY, 692, 88, label, value, color, label === 'Zone' ? 28 : 36);
    });

    const records = [];
    if (summary.newBestScore) {
      records.push('NEW BEST SCORE');
    }
    if (summary.newBestDepth) {
      records.push('DEEPEST DROP');
    }

    this.add.text(footerPanel.x + 28, footerPanel.y + 14,
      `Best score ${bestScore.toLocaleString()} | Best depth ${bestDepth.toLocaleString()}m`,
      {
        fontFamily: BODY_FONT,
        fontSize: '22px',
        color: DROP_THEME.text,
        wordWrap: { width: 1428 }
      }
    );

    this.add.text(footerPanel.x + 28, footerPanel.y + 48,
      `Near ${summary.nearMisses} | Slip ${summary.slipstreams} | Rifts ${summary.riftLines} | Shields ${summary.shieldSaves}`,
      {
        fontFamily: BODY_FONT,
        fontSize: '18px',
        color: DROP_THEME.textSoft,
        wordWrap: { width: 1428 }
      }
    );

    this.add.text(footerPanel.x + 28, footerPanel.y + 78,
      records.length > 0
        ? records.join(' | ')
        : 'Good runs come from late cuts, clean shard lines, and holding phase until the row is truly bad.',
      {
        fontFamily: BODY_FONT,
        fontSize: '17px',
        color: records.length > 0 ? DROP_THEME.magenta : DROP_THEME.textMuted,
        wordWrap: { width: 1428 }
      }
    );

    this.retryButton = this.createButton(centerX - 176, 982, 304, 62, 'DIVE AGAIN', () => this.scene.start('GameScene'), 28, 'primary');
    this.menuButton = this.createButton(centerX + 176, 982, 304, 62, 'MAIN MENU', () => this.scene.start('MenuScene'), 28, 'secondary');

    this.muteButton = this.createButton(width - 156, 118, 136, 50, this.audioManager?.getMuteLabel() ?? 'MUTE', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 18, 'secondary');

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  drawBackdrop() {
    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    this.add.rectangle(centerX, centerY, width, height, DROP_THEME.bg, 1);
    this.add.rectangle(centerX, centerY, width - 180, height - 164, DROP_THEME.bgMid, 1);
    this.add.rectangle(centerX, centerY, width - 228, height - 212, DROP_THEME.bgDeep, 1)
      .setStrokeStyle(2, DROP_THEME.border, 0.22);

    for (let x = 128; x <= width - 128; x += 60) {
      this.add.rectangle(x, centerY, 2, height - 284, DROP_THEME.glowBlue, x % 120 === 0 ? 0.09 : 0.04);
    }

    for (let y = 104; y <= height - 104; y += 58) {
      this.add.rectangle(centerX, y, width - 240, 2, DROP_THEME.glowViolet, y % 116 === 0 ? 0.07 : 0.03);
    }

    this.add.circle(284, 170, 128, DROP_THEME.glowMagenta, 0.08);
    this.add.circle(1290, 764, 166, DROP_THEME.glowBlue, 0.08);
  }

  createPanel(x, y, width, height) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panel, 0.96)
      .setStrokeStyle(2, DROP_THEME.border, 0.24);
    this.add.rectangle(x + 32, y + 18, 44, 4, DROP_THEME.glowMagenta, 0.7).setOrigin(0, 0.5);
    return { x, y, width, height };
  }

  createStatCard(x, y, width, height, label, value, color, valueSize = 34) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panelAlt, 0.98)
      .setStrokeStyle(2, DROP_THEME.borderSoft, 0.46);
    this.add.rectangle(x + 16, y + 18, width - 32, 2, DROP_THEME.borderGlow, 0.16).setOrigin(0, 0.5);

    this.add.text(x + 16, y + 9, label.toUpperCase(), {
      fontFamily: BODY_FONT,
      fontSize: '15px',
      color: DROP_THEME.textMuted,
      letterSpacing: 1
    });

    this.add.text(x + 16, y + 28, value, {
      fontFamily: DISPLAY_FONT,
      fontSize: `${valueSize}px`,
      color,
      wordWrap: { width: width - 32 }
    });
  }

  createButton(x, y, width, height, label, onClick, fontSize = 28, variant = 'secondary') {
    const isPrimary = variant === 'primary';
    const bg = this.add.rectangle(x, y, width, height, isPrimary ? DROP_THEME.buttonPrimary : DROP_THEME.buttonSecondary, 1)
      .setStrokeStyle(2, isPrimary ? DROP_THEME.borderGlow : DROP_THEME.border, isPrimary ? 0.78 : 0.28)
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
}
