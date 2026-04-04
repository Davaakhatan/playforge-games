import Phaser from 'phaser';
import { DROP_THEME } from '../utils/DropTheme.js';

const SCORE_KEY = 'dropDiveBestScore';
const DEPTH_KEY = 'dropDiveBestDepth';
const TUTORIAL_KEY = 'dropDiveTutorialDone';
const DISPLAY_FONT = 'Arial Black, Impact, sans-serif';
const BODY_FONT = 'Verdana, Geneva, sans-serif';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.audioManager = this.registry.get('dropDiveAudio');
    this.audioManager?.bindSceneInput(this);
    this.audioManager?.setScene(this, 'menu');

    const bestScore = Number(window.localStorage.getItem(SCORE_KEY) || 0);
    const bestDepth = Number(window.localStorage.getItem(DEPTH_KEY) || 0);
    const tutorialSeen = window.localStorage.getItem(TUTORIAL_KEY) === '1';
    const width = this.scale.width;
    const height = this.scale.height;
    const frameX = 96;
    const frameY = 72;
    const frameWidth = width - 192;
    const leftWidth = 900;
    const rightWidth = frameWidth - leftWidth - 36;

    this.drawBackdrop();

    const heroPanel = this.createPanel(frameX, frameY, leftWidth, 230);
    const runOpensPanel = this.createPanel(frameX, frameY + 254, 432, 316);
    const whyBetterPanel = this.createPanel(frameX + 468, frameY + 254, 432, 316);
    const launchPanel = this.createPanel(frameX, frameY + 594, leftWidth, height - (frameY + 594) - 84);
    const statsPanel = this.createPanel(frameX + leftWidth + 36, frameY, rightWidth, 230);
    const survivalPanel = this.createPanel(frameX + leftWidth + 36, frameY + 254, rightWidth, 178);
    const systemsPanel = this.createPanel(frameX + leftWidth + 36, frameY + 456, rightWidth, height - (frameY + 456) - 84);
    const prepCard = this.createInsetCard(launchPanel.x + 24, launchPanel.y + 58, 408, 190, DROP_THEME.glowBlue);
    const actionCard = this.createInsetCard(launchPanel.x + 468, launchPanel.y + 58, 408, 190, DROP_THEME.glowMagenta);

    this.add.text(heroPanel.x + 28, heroPanel.y + 24, 'DROP DIVE', {
      fontFamily: DISPLAY_FONT,
      fontSize: '102px',
      color: DROP_THEME.text,
      stroke: '#103c67',
      strokeThickness: 8,
      letterSpacing: 4
    });

    this.add.text(heroPanel.x + 28, heroPanel.y + 138,
      'Cut late, hold the shard lane, and turn a clean fall into a score run.',
      {
        fontFamily: BODY_FONT,
        fontSize: '30px',
        color: DROP_THEME.text,
        wordWrap: { width: heroPanel.width - 56 }
      }
    );

    this.add.text(heroPanel.x + 28, heroPanel.y + 192,
      tutorialSeen
        ? 'Start live or jump back into training whenever you want a cleaner warmup.'
        : 'Your first launch starts in training so movement, combo, and phase are taught before the speed ramps.',
      {
        fontFamily: BODY_FONT,
        fontSize: '20px',
        color: tutorialSeen ? DROP_THEME.textSoft : DROP_THEME.magenta,
        wordWrap: { width: heroPanel.width - 56 }
      }
    );

    this.add.text(runOpensPanel.x + 28, runOpensPanel.y + 22, 'How The Run Opens', {
      fontFamily: DISPLAY_FONT,
      fontSize: '34px',
      color: DROP_THEME.text
    });

    this.add.text(runOpensPanel.x + 28, runOpensPanel.y + 76,
      [
        '1. Slide into the shard lane.',
        '2. Hold shards to keep combo alive.',
        '3. Burn phase only when a row breaks.',
        '4. Use shields and magnets to stay deep.'
      ].join('\n'),
      {
        fontFamily: BODY_FONT,
        fontSize: '19px',
        color: DROP_THEME.textSoft,
        lineSpacing: 14,
        wordWrap: { width: runOpensPanel.width - 56 }
      }
    );

    this.add.text(whyBetterPanel.x + 28, whyBetterPanel.y + 22, 'Why It Gets Better', {
      fontFamily: DISPLAY_FONT,
      fontSize: '34px',
      color: DROP_THEME.text
    });

    this.add.text(whyBetterPanel.x + 28, whyBetterPanel.y + 76,
      'The dive starts readable, then adds drifting gates, rift lines, shield saves, magnet pulls, and hotter zones as depth climbs.',
      {
        fontFamily: BODY_FONT,
        fontSize: '19px',
        color: DROP_THEME.textSoft,
        lineSpacing: 10,
        wordWrap: { width: whyBetterPanel.width - 56 }
      }
    );

    this.add.text(launchPanel.x + 28, launchPanel.y + 22, 'Launch Stack', {
      fontFamily: DISPLAY_FONT,
      fontSize: '34px',
      color: DROP_THEME.text
    });

    this.add.text(prepCard.x + 24, prepCard.y + 20, 'Controls', {
      fontFamily: DISPLAY_FONT,
      fontSize: '24px',
      color: DROP_THEME.cyan
    });

    this.add.text(prepCard.x + 24, prepCard.y + 58, 'Left / Right or A / D to cut lanes.\nSpace or Shift to phase.', {
      fontFamily: BODY_FONT,
      fontSize: '20px',
      color: DROP_THEME.text,
      lineSpacing: 12,
      wordWrap: { width: 356 }
    });

    this.add.text(prepCard.x + 24, prepCard.y + 132,
      tutorialSeen
        ? 'Live starts are readable for a beat, then the shaft starts layering pressure.'
        : 'Training pauses the launch and teaches the lane read before the shaft speeds up.',
      {
        fontFamily: BODY_FONT,
        fontSize: '17px',
        color: DROP_THEME.textMuted,
        lineSpacing: 8,
        wordWrap: { width: 356 }
      }
    );

    this.add.text(actionCard.x + 24, actionCard.y + 20, 'Launch', {
      fontFamily: DISPLAY_FONT,
      fontSize: '24px',
      color: DROP_THEME.magenta
    });

    this.add.text(actionCard.x + 24, actionCard.y + 56,
      tutorialSeen
        ? 'Start a live run or reopen practice.'
        : 'Training is the best first run.',
      {
        fontFamily: BODY_FONT,
        fontSize: '18px',
        color: DROP_THEME.textSoft,
        wordWrap: { width: 356 }
      }
    );

    this.add.text(actionCard.x + 24, actionCard.y + 84, 'Training remains available any time.', {
      fontFamily: BODY_FONT,
      fontSize: '16px',
      color: DROP_THEME.textMuted,
      wordWrap: { width: 356 }
    });

    const startRun = (tutorial = !tutorialSeen, practice = false) => {
      this.audioManager?.playStart();
      this.scene.start('GameScene', { tutorial, practice });
    };

    this.startButton = this.createButton(actionCard.x + 204, actionCard.y + 132, 330, 58, tutorialSeen ? 'START DIVE' : 'START TRAINING', () => startRun(), 28, 'primary');
    this.trainingButton = this.createButton(actionCard.x + 204, actionCard.y + 178, 330, 42, 'PRACTICE RUN', () => startRun(true, true), 18, 'secondary');

    this.add.text(statsPanel.x + 28, statsPanel.y + 22, 'Best Dive', {
      fontFamily: DISPLAY_FONT,
      fontSize: '42px',
      color: DROP_THEME.text
    });

    this.createStatCard(statsPanel.x + 28, statsPanel.y + 86, 230, 82, 'Score', `${bestScore.toLocaleString()}`, '#7cf8ff');
    this.createStatCard(statsPanel.x + 278, statsPanel.y + 86, 230, 82, 'Depth', `${bestDepth.toLocaleString()}m`, '#ffd166');
    this.createStatCard(statsPanel.x + 28, statsPanel.y + 188, 230, 58, 'Training', tutorialSeen ? 'Cleared' : 'Ready', tutorialSeen ? '#7dff9a' : '#d69aff', 24);
    this.createStatCard(statsPanel.x + 278, statsPanel.y + 188, 230, 58, 'Run Feel', 'Lane-swap survival', '#fff1d0', 22);

    const shaftCenterX = statsPanel.x + statsPanel.width - 74;
    const shaftTopY = statsPanel.y + 54;
    [shaftCenterX - 32, shaftCenterX - 16, shaftCenterX, shaftCenterX + 16, shaftCenterX + 32].forEach((x, index) => {
      this.add.rectangle(x, shaftTopY + 88, 5, 150, 0x7cf8ff, index === 2 ? 0.18 : 0.08);
    });
    this.add.image(shaftCenterX, shaftTopY + 124, 'dd-player').setScale(0.72).setAngle(180).setAlpha(0.95);
    this.add.image(shaftCenterX - 16, shaftTopY + 58, 'dd-shard').setScale(0.58);
    this.add.image(shaftCenterX + 32, shaftTopY + 22, 'dd-phase').setScale(0.46);

    this.add.text(survivalPanel.x + 28, survivalPanel.y + 22, 'Survival Stack', {
      fontFamily: DISPLAY_FONT,
      fontSize: '38px',
      color: DROP_THEME.text
    });
    this.add.text(survivalPanel.x + 28, survivalPanel.y + 80,
      'Shields cancel one bad hit, magnets pull loose shards, and phase deletes a panic row.',
      {
        fontFamily: BODY_FONT,
        fontSize: '20px',
        color: DROP_THEME.textSoft,
        lineSpacing: 10,
        wordWrap: { width: survivalPanel.width - 56 }
      }
    );

    this.add.text(systemsPanel.x + 28, systemsPanel.y + 22, 'Run Systems', {
      fontFamily: DISPLAY_FONT,
      fontSize: '38px',
      color: DROP_THEME.text
    });

    const systemRows = [
      ['Slipstream', 'Hit combo targets to double score and spike speed.'],
      ['Rift Lines', 'Depth events turn the shaft into shard-rich bonus stretches.'],
      ['Zones', 'Each layer recolors the dive and tightens the pattern mix.']
    ];

    systemRows.forEach(([label, body], index) => {
      const rowY = systemsPanel.y + 84 + (index * 104);
      this.add.text(systemsPanel.x + 28, rowY, label, {
        fontFamily: DISPLAY_FONT,
        fontSize: '30px',
        color: index === 1 ? DROP_THEME.magenta : index === 2 ? DROP_THEME.cyan : DROP_THEME.yellow
      });
      this.add.text(systemsPanel.x + 28, rowY + 44, body, {
        fontFamily: BODY_FONT,
        fontSize: '19px',
        color: DROP_THEME.textSoft,
        lineSpacing: 8,
        wordWrap: { width: systemsPanel.width - 56 }
      });
    });

    this.muteButton = this.createButton(width - 156, 104, 136, 50, this.audioManager?.getMuteLabel() ?? 'MUTE', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 18, 'secondary');

    this.input.keyboard.once('keydown-SPACE', () => startRun());
    this.input.keyboard.once('keydown-ENTER', () => startRun());
    this.input.keyboard.once('keydown-T', () => startRun(true, true));
  }

  drawBackdrop() {
    const width = this.scale.width;
    const height = this.scale.height;
    const centerX = width / 2;
    const centerY = height / 2;

    this.add.rectangle(centerX, centerY, width, height, DROP_THEME.bg, 1);
    this.add.rectangle(centerX, centerY, width - 176, height - 148, DROP_THEME.bgMid, 1);
    this.add.rectangle(centerX, centerY, width - 224, height - 196, DROP_THEME.bgDeep, 1)
      .setStrokeStyle(2, DROP_THEME.border, 0.22);

    for (let x = 128; x <= width - 128; x += 84) {
      this.add.rectangle(x, centerY, 2, height - 260, DROP_THEME.glowBlue, x % 168 === 0 ? 0.12 : 0.05);
    }

    for (let y = 96; y <= height - 96; y += 72) {
      this.add.rectangle(centerX, y, width - 236, 2, DROP_THEME.glowViolet, y % 144 === 0 ? 0.08 : 0.04);
    }

    this.add.circle(292, 164, 146, DROP_THEME.glowMagenta, 0.09);
    this.add.circle(1260, 214, 164, DROP_THEME.glowBlue, 0.08);
    this.add.circle(1210, 804, 142, DROP_THEME.glowViolet, 0.06);
    this.add.rectangle(1340, 280, 180, 320, DROP_THEME.glowBlue, 0.05).setAngle(18);
    this.add.rectangle(360, 796, 120, 260, DROP_THEME.glowMagenta, 0.04).setAngle(-18);
  }

  createPanel(x, y, width, height) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panel, 0.92)
      .setOrigin(0.5)
      .setStrokeStyle(2, DROP_THEME.border, 0.26);
    this.add.rectangle(x + 40, y + 18, 40, 4, DROP_THEME.glowMagenta, 0.7).setOrigin(0, 0.5);
    this.add.rectangle(x + width - 68, y + 18, 32, 2, DROP_THEME.borderGlow, 0.55).setOrigin(0, 0.5);

    return { x, y, width, height };
  }

  createInsetCard(x, y, width, height, accentColor) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panelAlt, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(2, accentColor, 0.22);
    this.add.rectangle(x + 18, y + 18, width - 36, 2, accentColor, 0.4).setOrigin(0, 0.5);
    return { x, y, width, height };
  }

  createStatCard(x, y, width, height, label, value, color, valueSize = 30) {
    this.add.rectangle(x + (width / 2), y + (height / 2), width, height, DROP_THEME.panelSoft, 0.98)
      .setStrokeStyle(2, DROP_THEME.borderSoft, 0.55);
    this.add.rectangle(x + 14, y + 16, width - 28, 2, DROP_THEME.borderGlow, 0.18).setOrigin(0, 0.5);

    this.add.text(x + 14, y + 10, label.toUpperCase(), {
      fontFamily: BODY_FONT,
      fontSize: '15px',
      color: DROP_THEME.textMuted,
      letterSpacing: 1
    });

    this.add.text(x + 14, y + 28, value, {
      fontFamily: DISPLAY_FONT,
      fontSize: `${valueSize}px`,
      color,
      wordWrap: { width: width - 28 }
    });
  }

  createButton(x, y, width, height, label, onClick, fontSize = 28, variant = 'secondary') {
    const isPrimary = variant === 'primary';
    const bg = this.add.rectangle(x, y, width, height, isPrimary ? DROP_THEME.buttonPrimary : DROP_THEME.buttonSecondary, 1)
      .setStrokeStyle(2, isPrimary ? DROP_THEME.borderGlow : DROP_THEME.border, isPrimary ? 0.72 : 0.34)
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
