import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';

const COLORS = {
  bg: 0x09110c,
  panel: 0x142018,
  panelSoft: 0x1c2a20,
  line: 0x2e4233,
  text: '#ecf5e8',
  soft: '#9db39e',
  acid: 0x2ad47b,
  ember: 0xff774a,
  sand: 0xfac752
};

export default class ResultsScene extends Phaser.Scene {
  constructor() {
    super('ResultsScene');
  }

  create(data) {
    this.summary = data.summary;
    this.audioSystem = new DeadAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.drawBackdrop();
    this.createHero();
    this.createStats();
    this.createActions();
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.circle(188, 156, 200, 0x153223, 0.88);
    this.add.circle(1422, 192, 160, 0x241510, 0.86);
    this.add.circle(1290, 800, 220, 0x1d2a19, 0.7);

    const dots = this.add.graphics();
    dots.fillStyle(COLORS.line, 0.42);
    for (let x = 120; x < 1486; x += 48) {
      for (let y = 96; y < 846; y += 48) {
        dots.fillCircle(x, y, 1.4);
      }
    }
  }

  createHero() {
    this.createPanel(150, 88, 1300, 188, COLORS.panel);

    const headline = this.summary.wave >= 8
      ? 'YARD HELD'
      : this.summary.wave >= 5
        ? 'ONE MORE WAVE'
        : 'OVERRUN';

    this.add.text(188, 126, headline, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '74px',
      color: COLORS.text
    });

    this.add.text(
      188,
      208,
      `Wave ${this.summary.wave} | Score ${this.summary.score.toLocaleString()} | Kills ${this.summary.kills}`,
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '28px',
        color: '#dce8d8'
      }
    );
  }

  createStats() {
    this.createPanel(150, 324, 820, 316, COLORS.panelSoft);
    this.add.text(188, 360, 'Run Snapshot', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    const stats = [
      `Waves survived  ${this.summary.wave}`,
      `Kill count  ${this.summary.kills}`,
      `Longest chain  ${this.summary.longestCombo}`,
      `Upgrades drafted  ${this.summary.upgrades}`,
      `Best wave record  ${this.summary.bestWave}`,
      `Best score record  ${this.summary.bestScore.toLocaleString()}`
    ];

    stats.forEach((line, index) => {
      this.add.text(190 + (index % 2) * 360, 432 + Math.floor(index / 2) * 62, line, {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '24px',
        color: index % 2 === 0 ? '#dce8d8' : COLORS.soft
      });
    });

    this.createPanel(1006, 324, 444, 316, COLORS.panel);
    this.add.text(1044, 360, 'Operator Notes', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '36px',
      color: COLORS.text
    });
    this.add.text(
      1044,
      440,
      this.summary.wave >= 6
        ? 'The yard stayed stable long enough to build a real run. Lean into damage, drone fire, and fire-can upgrades before the next brute checkpoint.'
        : 'The opening waves need cleaner movement. Dash through pressure earlier, use barrels sooner, and do not give runners a straight lane.',
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '24px',
        color: COLORS.soft,
        wordWrap: { width: 338 },
        lineSpacing: 8
      }
    );
  }

  createActions() {
    this.retryButton = this.createButton(744, 706, 260, 72, 'RUN IT BACK', () => {
      this.audioSystem.click();
      this.scene.start('GameScene');
    }, 'primary');

    this.menuButton = this.createButton(1032, 706, 220, 72, 'MAIN MENU', () => {
      this.audioSystem.click();
      this.scene.start('MenuScene');
    }, 'secondary');
  }

  createPanel(x, y, width, height, fill) {
    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.22);
    shadow.fillRoundedRect(x + 14, y + 18, width, height, 26);

    const panel = this.add.graphics();
    panel.fillStyle(fill, 1);
    panel.lineStyle(2, COLORS.line, 1);
    panel.fillRoundedRect(x, y, width, height, 26);
    panel.strokeRoundedRect(x, y, width, height, 26);
  }

  createButton(x, y, width, height, label, onClick, style) {
    const palette = style === 'secondary'
      ? { fill: COLORS.panelSoft, border: COLORS.line, text: COLORS.text }
      : { fill: COLORS.ember, border: 0xc05a33, text: '#1a0d09' };

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, 0x000000, 0.2).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '26px',
      color: palette.text
    }).setOrigin(0.5);

    const zone = this.add.zone(x, y, width, height).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    zone.on('pointerover', () => {
      button.y = y - 2;
      text.y = y + height / 2 - 2;
    });
    zone.on('pointerout', () => {
      button.y = y;
      text.y = y + height / 2;
    });

    return { button, text, zone, shadow };
  }
}
