import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';

const COLORS = {
  bg: 0x070d0a,
  panel: 0x101913,
  panelSoft: 0x17231b,
  panelGlass: 0x203228,
  line: 0x33483a,
  text: '#edf4eb',
  soft: '#a0b59f',
  acid: 0x52d47b,
  ember: 0xff8f59,
  sand: 0xf5cc6b,
  blue: 0x72c6ff
};

const DISTRICT_NAMES = ['South Fence', 'Fuel Yard', 'Clinic Block', 'Extraction Pad'];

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
    this.createCampaignPanel();
    this.createActions();
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.circle(190, 154, 190, 0x163122, 0.82);
    this.add.circle(1420, 180, 154, 0x241510, 0.86);
    this.add.circle(1294, 792, 214, 0x1d291b, 0.72);
    this.add.tileSprite(800, 458, 1440, 780, 'yard-floor-cold').setTint(0x6a7470).setAlpha(0.08);
    this.add.rectangle(800, 450, 1440, 790, 0x0d1510, 0.82).setStrokeStyle(2, COLORS.line, 1);
  }

  createHero() {
    this.createPanel(110, 74, 1380, 186, COLORS.panel);

    const headline = this.summary.won
      ? 'EXTRACTION SECURED'
      : this.summary.wave >= 9
        ? 'HOLDOUT BROKEN'
        : this.summary.wave >= 5
          ? 'LINE BENT'
          : 'YARD LOST';

    this.add.text(152, 104, headline, {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '64px',
      color: this.summary.won ? '#f4f8f2' : '#ffd2bf'
    });

    const routeLine = this.summary.won
      ? 'The pad cleared. The convoy got out.'
      : `Run ended in ${this.summary.districtName}.`;

    this.add.text(156, 190, `${routeLine} Wave ${this.summary.wave} | Score ${this.summary.score.toLocaleString()} | Kills ${this.summary.kills}`, {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '24px',
      color: '#dbe6d8',
      wordWrap: { width: 1080 }
    });

    this.add.image(1310, 180, 'kenney-characters', 'survivor1_machine.png').setScale(2.4).setRotation(-0.24);
    this.add.image(1392, 178, 'kenney-characters', 'zoimbie1_machine.png').setScale(2.2).setRotation(0.2).setTint(0x9ac16f);
  }

  createStats() {
    this.createPanel(110, 292, 746, 430, COLORS.panelSoft);
    this.add.text(148, 324, 'Run Snapshot', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    const cards = [
      { x: 148, y: 386, label: 'WAVES', value: `${this.summary.wave}` },
      { x: 384, y: 386, label: 'KILLS', value: `${this.summary.kills}` },
      { x: 620, y: 386, label: 'CHAIN', value: `x${this.summary.longestCombo}` },
      { x: 148, y: 504, label: 'UPGRADES', value: `${this.summary.upgrades}` },
      { x: 384, y: 504, label: 'BEST WAVE', value: `${this.summary.bestWave}` },
      { x: 620, y: 504, label: 'BEST SCORE', value: `${this.summary.bestScore.toLocaleString()}` }
    ];

    cards.forEach((card) => this.createStatCard(card.x, card.y, 198, 96, card.label, card.value));

    this.add.text(
      148,
      634,
      this.summary.won
        ? 'Route note: the extraction pad held long enough for a clean lift. Higher scores now come from harder chain play and faster boss clears.'
        : 'Route note: runner lanes and spit angles snowball fast after district two. Use dash earlier, keep barrels live, and take drone or fire-can upgrades before the next boss gate.',
      {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        color: COLORS.soft,
        wordWrap: { width: 660 },
        lineSpacing: 6
      }
    );
  }

  createCampaignPanel() {
    this.createPanel(884, 292, 606, 430, COLORS.panel);
    this.add.text(922, 324, 'District Route', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    DISTRICT_NAMES.forEach((name, index) => {
      const reached = this.summary.wave >= index * 3 + 1;
      const cleared = this.summary.wave >= (index + 1) * 3 || (this.summary.won && index === 3);
      const fill = cleared ? 0x1c3625 : reached ? 0x26321e : 0x101712;
      const accent = cleared ? COLORS.acid : reached ? COLORS.sand : COLORS.line;
      const x = 924;
      const y = 390 + index * 72;

      this.add.rectangle(x, y, 528, 56, fill).setOrigin(0, 0).setStrokeStyle(2, accent, 1);
      this.add.rectangle(x, y, 14, 56, accent).setOrigin(0, 0);
      this.add.text(x + 28, y + 10, name, {
        fontFamily: '"Black Ops One", "Arial Black", sans-serif',
        fontSize: '28px',
        color: COLORS.text
      });
      this.add.text(x + 278, y + 15, cleared ? 'CLEARED' : reached ? 'REACHED' : 'LOCKED', {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '18px',
        color: cleared ? '#c1ffd2' : reached ? '#ffe29d' : COLORS.soft
      });
      this.add.text(x + 386, y + 15, `Boss ${index + 1}`, {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '18px',
        color: COLORS.soft
      });
    });

    this.add.text(
      924,
      686,
      this.summary.won
        ? 'Campaign complete. Replay for cleaner chains, stronger boss times, and a better evac score.'
        : `Deepest district: ${this.summary.districtName}. Best route record remains wave ${this.summary.bestWave}.`,
      {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        color: COLORS.soft,
        wordWrap: { width: 510 }
      }
    );
  }

  createActions() {
    this.retryButton = this.createButton(720, 776, 250, 64, 'RUN IT BACK', () => {
      this.audioSystem.click();
      this.scene.start('GameScene');
    }, 'primary');

    this.menuButton = this.createButton(994, 776, 220, 64, 'MAIN MENU', () => {
      this.audioSystem.click();
      this.scene.start('MenuScene');
    }, 'secondary');
  }

  createStatCard(x, y, width, height, label, value) {
    this.add.rectangle(x, y, width, height, 0x111a14).setOrigin(0, 0).setStrokeStyle(2, COLORS.line, 1);
    this.add.text(x + 16, y + 10, label, {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '16px',
      color: COLORS.soft
    });
    this.add.text(x + 16, y + 36, value, {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '38px',
      color: COLORS.text
    });
  }

  createPanel(x, y, width, height, fill) {
    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.24);
    shadow.fillRoundedRect(x + 12, y + 16, width, height, 28);

    const panel = this.add.graphics();
    panel.fillStyle(fill, 1);
    panel.lineStyle(2, COLORS.line, 1);
    panel.fillRoundedRect(x, y, width, height, 28);
    panel.strokeRoundedRect(x, y, width, height, 28);
  }

  createButton(x, y, width, height, label, onClick, style) {
    const palette = style === 'secondary'
      ? { fill: COLORS.panelGlass, border: COLORS.line, text: COLORS.text }
      : { fill: COLORS.ember, border: 0xc56a3d, text: '#180d08' };

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, 0x000000, 0.22).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '28px',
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

    return { shadow, button, text, zone };
  }
}
