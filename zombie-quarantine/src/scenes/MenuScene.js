import Phaser from 'phaser';
import DeadAudio from '../utils/DeadAudio.js';
import { loadProfile } from '../utils/profile.js';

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

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.profile = loadProfile();
    this.audioSystem = new DeadAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());

    this.drawBackdrop();
    this.createHero();
    this.createRunPanel();
    this.createIntelPanel();
    this.createFooter();
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.rectangle(800, 450, 1440, 820, 0x0d1710, 1).setStrokeStyle(2, COLORS.line, 1);
    this.add.circle(172, 144, 180, 0x173324, 0.9);
    this.add.circle(1426, 164, 150, 0x20140f, 0.88);
    this.add.circle(1328, 792, 220, 0x1e291a, 0.72);

    const markings = this.add.graphics();
    markings.lineStyle(2, COLORS.line, 0.34);
    markings.lineBetween(140, 108, 1460, 108);
    markings.lineBetween(140, 788, 1460, 788);
    markings.lineBetween(140, 788, 194, 842);
    markings.lineBetween(1406, 788, 1460, 842);

    const stripe = this.add.graphics();
    const y = 804;
    for (let index = 0; index < 18; index += 1) {
      stripe.fillStyle(index % 2 === 0 ? COLORS.sand : 0x121813, 0.94);
      stripe.fillTriangle(150 + index * 72, y, 182 + index * 72, y, 166 + index * 72, y + 28);
    }
  }

  createHero() {
    this.createPanel(120, 86, 840, 220, COLORS.panel);
    this.add.text(156, 118, 'ZOMBIE QUARANTINE', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '70px',
      color: COLORS.text
    });
    this.add.text(158, 204, 'Top-down survival inside a lockdown yard.', {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '28px',
      color: '#dce8d8'
    });
    this.add.text(
      158,
      248,
      'Hold the line, throw fire, pick upgrades between waves, and stop the yard from getting overrun.',
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '20px',
        color: COLORS.soft,
        wordWrap: { width: 720 }
      }
    );
  }

  createRunPanel() {
    this.createPanel(1000, 86, 480, 220, COLORS.panelSoft);
    this.add.text(1034, 122, 'Run Record', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '34px',
      color: COLORS.text
    });
    this.add.text(1038, 186, `Best wave  ${this.profile.stats.bestWave}`, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '34px',
      color: '#2ad47b'
    });
    this.add.text(1038, 226, `Best score  ${this.profile.stats.bestScore.toLocaleString()}`, {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '24px',
      color: '#ecf5e8'
    });
    this.add.text(1038, 262, `Runs logged  ${this.profile.stats.runs}`, {
      fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
      fontSize: '24px',
      color: COLORS.soft
    });

    this.muteButton = this.createButton(1330, 118, 118, 44, 'AUDIO', () => {
      this.audioSystem.toggleMute();
      this.audioSystem.click();
      this.refreshMuteLabel();
    }, 'secondary');
    this.refreshMuteLabel();
  }

  createIntelPanel() {
    this.createPanel(120, 346, 1360, 324, COLORS.panelSoft);
    this.add.text(156, 382, 'Yard Intel', {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: '38px',
      color: COLORS.text
    });

    this.add.text(
      158,
      450,
      [
        'Move with WASD or arrow keys.',
        'Aim with the pointer. Hold click or Space to fire.',
        'Dash through pressure with Shift.',
        'Throw a fire can with Q.',
        'Survive the timer, draft one upgrade, and hold for one more wave.'
      ].join('\n'),
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '25px',
        color: '#dce8d8',
        lineSpacing: 8
      }
    );

    this.add.text(
      900,
      448,
      [
        'Enemy mix:',
        'Shamblers flood lanes.',
        'Runners break open mistakes.',
        'Spitters poison safe angles.',
        'Brutes arrive later and push through cover.'
      ].join('\n'),
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '24px',
        color: COLORS.soft,
        lineSpacing: 8
      }
    );
  }

  createFooter() {
    this.startButton = this.createButton(1026, 718, 240, 70, 'START LOCKDOWN', () => {
      this.audioSystem.click();
      this.scene.start('GameScene');
    }, 'primary');

    this.add.text(
      120,
      724,
      'Tip: exploding barrels clear crowds, and clean kill chains push the score much harder than panic spraying.',
      {
        fontFamily: '"Space Grotesk", "Trebuchet MS", sans-serif',
        fontSize: '22px',
        color: COLORS.soft,
        wordWrap: { width: 780 }
      }
    );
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
      : { fill: COLORS.acid, border: 0x1a9f5e, text: '#071109' };

    const shadow = this.add.rectangle(x + 8, y + 10, width, height, 0x000000, 0.2).setOrigin(0, 0);
    const button = this.add.rectangle(x, y, width, height, palette.fill).setOrigin(0, 0);
    button.setStrokeStyle(2, palette.border, 1);
    const text = this.add.text(x + width / 2, y + height / 2, label, {
      fontFamily: '"Bangers", "Arial Black", "Trebuchet MS", sans-serif',
      fontSize: style === 'secondary' ? '22px' : '26px',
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

  refreshMuteLabel() {
    this.muteButton.text.setText(this.audioSystem.isMuted() ? 'MUTED' : 'AUDIO');
  }
}
