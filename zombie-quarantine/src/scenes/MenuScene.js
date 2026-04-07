import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';
import { loadProfile } from '../utils/profile.js';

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

const DISTRICTS = [
  { name: 'South Fence', waves: '1-3', note: 'Hold the breach and lock the first gate.', color: 0xff8f59 },
  { name: 'Fuel Yard', waves: '4-6', note: 'Bait packs into tanker blasts.', color: 0xf5cc6b },
  { name: 'Clinic Block', waves: '7-9', note: 'Spitters and hazmats swamp the route.', color: 0x72c6ff },
  { name: 'Extraction Pad', waves: '10-12', note: 'Break the final push and lift out.', color: 0x52d47b }
];

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.profile = loadProfile();
    this.audioSystem = new DeadAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.drawBackdrop();
    this.createHeroPanels();
    this.createDistrictRoute();
    this.createIntelPanels();
    this.createFooter();
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.circle(168, 148, 180, 0xff5a4d, 0.1);
    this.add.circle(1420, 168, 146, 0x69c6ff, 0.1);
    this.add.circle(1326, 776, 214, 0x19241b, 0.72);

    this.add.tileSprite(800, 456, 1450, 770, 'street-road-white').setTint(0x444d52).setAlpha(0.14);
    this.add.tileSprite(800, 152, 1450, 120, 'street-sidewalk').setTint(0x9eadb1).setAlpha(0.36);
    this.add.tileSprite(800, 758, 1450, 120, 'street-sidewalk').setTint(0x9eadb1).setAlpha(0.32);
    this.add.rectangle(800, 450, 1450, 790, 0x0d1510, 0.82).setStrokeStyle(2, COLORS.line, 1);

    const markings = this.add.graphics();
    markings.lineStyle(2, COLORS.line, 0.35);
    markings.lineBetween(124, 108, 1476, 108);
    markings.lineBetween(124, 792, 1476, 792);
    markings.lineBetween(124, 792, 180, 846);
    markings.lineBetween(1420, 792, 1476, 846);

    const stripe = this.add.graphics();
    stripe.fillStyle(COLORS.sand, 1);
    for (let index = 0; index < 11; index += 1) {
      stripe.fillRect(446 + index * 64, 444, 28, 12);
    }

    this.add.image(238, 722, 'prop-bush').setScale(1.1).setAlpha(0.84);
    this.add.image(1320, 720, 'prop-rubble').setScale(1.28).setAlpha(0.82);
    this.add.image(1360, 182, 'prop-crate-small').setScale(1.3).setAlpha(0.9);
  }

  createHeroPanels() {
    this.createPanel(80, 74, 780, 224, COLORS.panel);
    this.createPanel(890, 74, 630, 224, COLORS.panelSoft);

    this.add.text(116, 102, 'ZOMBIE QUARANTINE', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '68px',
      color: COLORS.text
    });

    this.add.text(118, 192, 'A four-district survival campaign inside a collapsing lockdown yard.', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: '#dbe6d8',
      wordWrap: { width: 680 }
    });

    this.add.text(118, 246, 'Twelve waves. Four boss checkpoints. Reach the extraction pad before the fence line disappears.', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '20px',
      color: COLORS.soft,
      wordWrap: { width: 680 }
    });

    this.add.text(924, 106, 'Operator Record', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    this.createStatCard(924, 166, 166, 78, 'BEST WAVE', `${this.profile.stats.bestWave}`);
    this.createStatCard(1110, 166, 166, 78, 'BEST SCORE', `${this.profile.stats.bestScore.toLocaleString()}`);
    this.createStatCard(924, 254, 166, 78, 'RUNS', `${this.profile.stats.runs}`);
    this.createStatCard(1110, 254, 166, 78, 'EVACS', `${this.profile.stats.wins ?? 0}`);

    this.audioButton = this.createButton(1366, 100, 120, 44, 'AUDIO', () => {
      this.audioSystem.toggleMute();
      this.audioSystem.click();
      this.refreshMuteLabel();
    }, 'secondary');
    this.refreshMuteLabel();

    this.add.rectangle(1370, 230, 118, 114, 0x132018, 0.7).setStrokeStyle(2, COLORS.line, 1);
    this.add.image(1350, 246, 'kenney-characters', 'survivor1_machine.png').setScale(2.35).setRotation(-0.22);
    this.add.image(1420, 216, 'kenney-characters', 'zoimbie1_machine.png').setScale(2.25).setRotation(0.24).setTint(0x9fcb74);
    this.add.image(1452, 262, 'kenney-characters', 'zoimbie1_silencer.png').setScale(1.92).setRotation(0.1).setTint(0xcddf75);
  }

  createDistrictRoute() {
    this.createPanel(80, 322, 1440, 192, COLORS.panelGlass);
    this.add.text(116, 350, 'Campaign Route', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    DISTRICTS.forEach((district, index) => {
      const x = 116 + index * 336;
      this.add.rectangle(x, 410, 304, 78, 0x111b15).setOrigin(0, 0).setStrokeStyle(2, COLORS.line, 1);
      this.add.rectangle(x, 410, 14, 78, district.color).setOrigin(0, 0);
      this.add.text(x + 28, 424, district.name, {
        fontFamily: '"Black Ops One", "Arial Black", sans-serif',
        fontSize: '30px',
        color: COLORS.text
      });
      this.add.text(x + 28, 456, `Waves ${district.waves}`, {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '18px',
        color: Phaser.Display.Color.IntegerToColor(district.color).rgba
      });
      this.add.text(x + 124, 452, district.note, {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '16px',
        color: COLORS.soft,
        wordWrap: { width: 160 }
      });
    });
  }

  createIntelPanels() {
    this.createPanel(80, 548, 676, 214, COLORS.panelSoft);
    this.createPanel(786, 548, 734, 214, COLORS.panel);

    this.add.text(116, 580, 'How You Survive', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    this.add.text(
      118,
      634,
      [
        'Move with WASD or arrow keys.',
        'Aim with the pointer and hold click or Space to fire.',
        'Dash through pressure with Shift.',
        'Throw a fire can with Q to clear a lane.'
      ].join('\n'),
      {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '22px',
        color: '#dbe6d8',
        lineSpacing: 10,
        wordWrap: { width: 600 }
      }
    );

    this.add.text(822, 580, 'Why The Run Gets Bigger', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '40px',
      color: COLORS.text
    });

    this.add.text(
      824,
      634,
      [
        'Every cleared wave drafts a new upgrade.',
        'Runner rushes, spore leaks, and supply windows change the pressure.',
        'Bosses arrive at each district gate.',
        'Escort drones, armor, fire-can gel, and overkill chains turn a clean run into a monster score.'
      ].join('\n'),
      {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        color: COLORS.soft,
        lineSpacing: 10,
        wordWrap: { width: 646 }
      }
    );
  }

  createFooter() {
    this.createPanel(80, 786, 1440, 84, COLORS.panel);

    this.add.text(
      116,
      814,
      'Objective: survive through wave 12, clear four district bosses, and make the extraction pad before the yard fully collapses.',
      {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        color: COLORS.soft,
        wordWrap: { width: 760 }
      }
    );

    this.startButton = this.createButton(1100, 802, 260, 52, 'START CAMPAIGN', () => {
      this.audioSystem.click();
      this.scene.start('IntroScene');
    }, 'primary');
  }

  createStatCard(x, y, width, height, label, value) {
    this.add.rectangle(x, y, width, height, 0x111a14).setOrigin(0, 0).setStrokeStyle(2, COLORS.line, 1);
    this.add.text(x + 16, y + 12, label, {
        fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '16px',
      color: COLORS.soft
    });
    this.add.text(x + 16, y + 34, value, {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '30px',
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
      : { fill: COLORS.acid, border: 0x2da361, text: '#081109' };

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, 0x000000, 0.22).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: style === 'secondary' ? '24px' : '28px',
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

  refreshMuteLabel() {
    const label = this.audioSystem.isMuted() ? 'MUTED' : 'AUDIO';
    if (this.audioButton) {
      this.audioButton.text.setText(label);
    }
  }
}
