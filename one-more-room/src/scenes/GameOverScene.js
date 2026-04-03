import Phaser from 'phaser';

const BEST_HAUL_KEY = 'oneMoreRoomBestHaul';
const BEST_ROOM_KEY = 'oneMoreRoomBestRoom';
const BEST_FLOW_KEY = 'oneMoreRoomBestFlow';

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.summary = data;
  }

  create() {
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('gameover');
    this.audioManager?.bindSceneInput(this);

    const summary = this.summary ?? {
      outcome: 'busted',
      finalScore: 0,
      fullHaul: 0,
      room: 0,
      kills: 0,
      salvageRatio: 0.35,
      durationMs: 0,
      upgrades: [],
      flowChain: 0,
      contractsCleared: 0,
      sectorName: 'EMBER YARD',
      newUnlocks: []
    };

    const {
      outcome,
      finalScore,
      fullHaul,
      room,
      kills,
      salvageRatio,
      durationMs,
      upgrades = [],
      flowChain = 0,
      contractsCleared = 0,
      sectorName = 'EMBER YARD',
      newUnlocks = []
    } = summary;

    if (outcome === 'busted') {
      this.audioManager?.playGameOver();
    } else {
      this.audioManager?.playCashout();
    }
    if (newUnlocks.length > 0) {
      this.audioManager?.playUnlock();
    }

    this.cameras.main.setBackgroundColor('#120d0a');
    this.drawBackdrop();

    const busted = outcome === 'busted';
    const header = busted ? 'BUSTED' : 'BANKED';
    const subtitle = busted
      ? `You only salvaged ${Math.round(salvageRatio * 100)}% of the run, but the depth map still grows.`
      : 'You left before greed buried the haul.';

    this.add.text(683, 110, header, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '78px',
      color: busted ? '#ff9b8c' : '#fff4d1',
      stroke: '#4d2515',
      strokeThickness: 10,
      letterSpacing: 3
    }).setOrigin(0.5);

    this.add.text(683, 182, subtitle, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#ffd08a',
      wordWrap: { width: 760 },
      align: 'center'
    }).setOrigin(0.5);

    this.add.text(683, 214, `Deepest sector: ${sectorName}.`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#e7c78f',
      wordWrap: { width: 760 },
      align: 'center'
    }).setOrigin(0.5);

    this.add.rectangle(683, 400, 900, 286, 0x1b110d, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.24);

    const durationSeconds = Math.max(1, Math.round(durationMs / 1000));
    const bestHaul = Number(window.localStorage.getItem(BEST_HAUL_KEY) || 0);
    const bestRoom = Number(window.localStorage.getItem(BEST_ROOM_KEY) || 0);
    const bestFlow = Number(window.localStorage.getItem(BEST_FLOW_KEY) || 0);

    const stats = [
      ['Banked haul', `$${finalScore.toLocaleString()}`],
      ['Run haul', `$${fullHaul.toLocaleString()}`],
      ['Room reached', `${room}`],
      ['Contracts', `${contractsCleared}`],
      ['Kills', `${kills}`],
      ['Flow chain', `x${flowChain}`],
      ['Run time', `${durationSeconds}s`],
      ['Salvage rate', `${Math.round(salvageRatio * 100)}%`]
    ];

    stats.forEach(([label, value], index) => {
      const row = Math.floor(index / 2);
      const column = index % 2;
      const x = 506 + (column * 352);
      const y = 306 + (row * 68);
      this.createStatCard(x, y, 290, 60, label, value);
    });

    this.add.rectangle(683, 578, 900, 86, 0x1b110d, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.18);

    this.add.text(683, 552, `Best haul: $${bestHaul.toLocaleString()} | Best room: ${bestRoom} | Best flow: x${bestFlow}`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#e6cf9e',
      wordWrap: { width: 820 },
      align: 'center'
    }).setOrigin(0.5);

    this.add.text(683, 580, upgrades.length > 0 ? `Last perks: ${upgrades.slice(-3).join(' | ')}` : 'No perks taken', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: '#e6cf9e',
      wordWrap: { width: 820 },
      align: 'center'
    }).setOrigin(0.5);

    this.add.text(683, 608, newUnlocks.length > 0 ? `New skins: ${newUnlocks.slice(0, 2).join(' | ')}` : 'No new skin unlocks this run', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '15px',
      color: newUnlocks.length > 0 ? '#c7f4ff' : '#c8ae81',
      wordWrap: { width: 820 },
      align: 'center'
    }).setOrigin(0.5);

    this.retryButton = this.createButton(548, 650, 258, 58, 'RUN IT BACK', () => this.restartRun());
    this.menuButton = this.createButton(818, 650, 258, 58, 'MAIN MENU', () => this.returnToMenu());

    this.muteButton = this.createButton(1108, 104, 128, 46, this.audioManager?.getMuteLabel() ?? 'MUTE', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 18);

    this.input.keyboard.on('keydown-ENTER', () => this.restartRun());
    this.input.keyboard.on('keydown-SPACE', () => this.restartRun());
    this.input.keyboard.on('keydown-ESC', () => this.returnToMenu());
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x120d0a, 1);
    graphics.fillRect(0, 0, 1366, 768);
    graphics.fillStyle(0x261710, 1);
    graphics.fillRoundedRect(156, 72, 1054, 624, 34);
    graphics.fillStyle(0x1a100c, 1);
    graphics.fillRoundedRect(170, 86, 1026, 596, 28);
    graphics.lineStyle(2, 0xffd166, 0.12);

    for (let x = 170; x <= 1196; x += 52) {
      graphics.lineBetween(x, 86, x, 682);
    }

    for (let y = 86; y <= 682; y += 52) {
      graphics.lineBetween(170, y, 1196, y);
    }

    graphics.fillStyle(0xff8b3d, 0.08);
    graphics.fillCircle(250, 136, 124);
    graphics.fillStyle(0xffd166, 0.05);
    graphics.fillCircle(1114, 624, 152);
  }

  createStatCard(x, y, width, height, label, value) {
    this.add.rectangle(x, y, width, height, 0x22140f, 0.94)
      .setStrokeStyle(2, 0xffd166, 0.14);

    const left = x - (width / 2) + 18;
    const top = y - (height / 2) + 10;

    this.add.text(left, top, label, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#d8b882'
    });

    this.add.text(left, top + 18, value, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '30px',
      color: '#fff4d1',
      letterSpacing: 1
    });
  }

  createButton(x, y, width, height, label, onClick, fontSize = 28) {
    const bg = this.add.rectangle(x, y, width, height, 0x2a1811, 1)
      .setStrokeStyle(2, 0xffd166, 0.28)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: `${fontSize}px`,
      color: '#fff4d1',
      letterSpacing: 1
    }).setOrigin(0.5);

    bg.on('pointerover', () => bg.setFillStyle(0x3b2316, 1));
    bg.on('pointerout', () => bg.setFillStyle(0x2a1811, 1));
    bg.on('pointerdown', () => onClick());

    return { bg, label: text };
  }

  restartRun() {
    this.audioManager?.playStart();
    this.scene.start('GameScene');
  }

  returnToMenu() {
    this.audioManager?.playUi();
    this.scene.start('MenuScene');
  }
}
