import Phaser from 'phaser';
import {
  SKINS,
  getSkinCarouselData,
  saveSelectedSkin
} from '../utils/profile.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.audioManager = this.registry.get('audioManager');
    this.audioManager?.setScene('menu');
    this.audioManager?.bindSceneInput(this);

    const { stats, unlockedIds, selectedId } = getSkinCarouselData();
    this.bestHaul = stats.bestHaul;
    this.bestRoom = stats.bestRoom;
    this.bestFlow = stats.bestFlow;
    this.unlockedSkinIds = unlockedIds;
    this.selectedSkinId = selectedId;
    this.skinIndex = Math.max(0, SKINS.findIndex((skin) => skin.id === selectedId));

    this.cameras.main.setBackgroundColor('#120d0a');
    this.drawBackdrop();

    const controlsCopy = this.sys.game.device.input.touch
      ? 'Move with the left pad. Tap BREACH to dash. Weapon fire is automatic.'
      : 'Move with WASD or arrow keys. Dash with Space or Shift. Weapon fire is automatic.';

    this.add.text(126, 94, 'ONE MORE ROOM', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '64px',
      color: '#fff4d1',
      stroke: '#4d2515',
      strokeThickness: 8,
      letterSpacing: 3
    });

    this.add.text(130, 158, 'Clear the chamber. Take a perk. Decide whether greed wins.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '20px',
      color: '#ffd08a'
    });

    this.drawPanel(118, 206, 678, 182);
    this.add.text(148, 246, 'Run Rhythm', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '28px',
      color: '#fff4d1',
      letterSpacing: 1
    });

    const hookCopy = [
      '- Sector palettes and modifiers shift the vault every few rooms.',
      '- Perfect clears grow flow. Contracts and rerolls change greedy calls.',
      '- Dividends and skins reward deeper disciplined runs.'
    ].join('\n');

    this.add.text(150, 286, hookCopy, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#f8e6c0',
      wordWrap: { width: 610 },
      lineSpacing: 4
    });

    this.drawPanel(118, 410, 678, 170);
    this.add.text(148, 450, 'Controls', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '28px',
      color: '#fff4d1',
      letterSpacing: 1
    });

    this.add.text(150, 490, controlsCopy, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#ffd08a',
      wordWrap: { width: 610 },
      lineSpacing: 4
    });

    this.add.text(150, 548, 'Every 4th room pays a dividend. Every 5th room is a warden chamber.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#d9b783',
      wordWrap: { width: 610 },
      lineSpacing: 4
    });

    this.startButton = this.createButton(458, 652, 330, 68, 'BREACH FIRST ROOM', '#ffcf7a', '#2c170f', () => {
      this.startRun();
    });

    this.drawPanel(846, 102, 408, 186);
    this.add.text(874, 128, 'Best haul', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '22px',
      color: '#d5b47d'
    });

    this.add.text(874, 160, `$${this.bestHaul.toLocaleString()}`, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '58px',
      color: '#fff4d1',
      letterSpacing: 2
    });

    this.createStatChip(876, 238, 110, 'ROOM', `${this.bestRoom}`, '#ffd166');
    this.createStatChip(998, 238, 110, 'FLOW', `x${this.bestFlow}`, '#fff0bd');
    this.createStatChip(1120, 238, 110, 'SKINS', `${this.unlockedSkinIds.length}/${SKINS.length}`, '#c7f4ff');

    this.drawPanel(846, 308, 408, 120);
    this.add.text(874, 338, 'Intel', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '28px',
      color: '#fff4d1'
    });

    this.add.text(874, 376, 'Seers, contracts, and sector dividends make deep runs less predictable.', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '16px',
      color: '#f8e6c0',
      wordWrap: { width: 350 },
      lineSpacing: 4
    });

    this.drawPanel(846, 444, 408, 246);
    this.add.text(874, 474, 'Skin Bay', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '28px',
      color: '#fff4d1'
    });

    this.skinPreviewTrail = this.add.image(932, 564, 'omr-pulse')
      .setScale(0.68)
      .setAlpha(0.26);

    this.skinPreview = this.add.image(932, 554, 'omr-player')
      .setScale(0.68)
      .setRotation(-0.28);

    this.skinNameText = this.add.text(1016, 512, '', {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '24px',
      color: '#fff4d1',
      wordWrap: { width: 190 }
    });

    this.skinFlavorText = this.add.text(1016, 546, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#edd7ae',
      wordWrap: { width: 190 },
      lineSpacing: 2
    });

    this.skinUnlockText = this.add.text(1016, 586, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#d5b47d',
      wordWrap: { width: 190 }
    });

    this.skinStateText = this.add.text(1016, 614, '', {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#f3deb6',
      letterSpacing: 2
    });

    this.prevSkinButton = this.createButton(912, 646, 46, 34, '<', '#fff4d1', '#2c170f', () => this.cycleSkin(-1), 22);
    this.nextSkinButton = this.createButton(966, 646, 46, 34, '>', '#fff4d1', '#2c170f', () => this.cycleSkin(1), 22);
    this.equipSkinButton = this.createButton(1134, 646, 176, 36, 'EQUIP', '#fff4d1', '#2c170f', () => this.equipSkin(), 20);

    this.muteButton = this.createButton(1172, 90, 144, 48, this.audioManager?.getMuteLabel() ?? 'MUTE', '#f7e0ba', '#24140f', () => {
      this.audioManager?.toggleMuted();
      this.audioManager?.playUi();
      this.muteButton.label.setText(this.audioManager?.getMuteLabel() ?? 'MUTE');
    }, 20);

    this.updateSkinDisplay();

    this.tweens.add({
      targets: this.skinPreview,
      y: this.skinPreview.y - 8,
      rotation: -0.18,
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    this.tweens.add({
      targets: this.skinPreviewTrail,
      alpha: 0.14,
      scaleX: 0.94,
      scaleY: 0.94,
      duration: 900,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    this.input.keyboard.on('keydown-ENTER', () => this.startRun());
    this.input.keyboard.on('keydown-SPACE', () => this.startRun());
    this.input.keyboard.on('keydown-LEFT', () => this.cycleSkin(-1));
    this.input.keyboard.on('keydown-RIGHT', () => this.cycleSkin(1));
  }

  drawBackdrop() {
    const graphics = this.add.graphics();
    graphics.fillStyle(0x1d120d, 1);
    graphics.fillRect(0, 0, 1366, 768);

    graphics.fillStyle(0x2f1b11, 1);
    graphics.fillRoundedRect(58, 50, 1250, 664, 32);

    graphics.fillStyle(0x1b100c, 1);
    graphics.fillRoundedRect(72, 64, 1222, 636, 26);

    graphics.lineStyle(2, 0xffd166, 0.12);
    for (let x = 72; x <= 1294; x += 56) {
      graphics.lineBetween(x, 64, x, 700);
    }

    for (let y = 64; y <= 700; y += 56) {
      graphics.lineBetween(72, y, 1294, y);
    }

    graphics.fillStyle(0xff8b3d, 0.08);
    graphics.fillCircle(212, 156, 170);
    graphics.fillStyle(0xffd166, 0.04);
    graphics.fillCircle(1140, 172, 160);
    graphics.fillStyle(0x3b2215, 1);
    graphics.fillRoundedRect(88, 78, 724, 612, 24);
    graphics.fillStyle(0x22140f, 1);
    graphics.fillRoundedRect(826, 78, 456, 612, 24);
  }

  drawPanel(x, y, width, height) {
    return this.add.rectangle(x + (width * 0.5), y + (height * 0.5), width, height, 0x2a1811, 0.9)
      .setStrokeStyle(2, 0xffd166, 0.2);
  }

  createStatChip(x, y, width, label, value, valueColor) {
    this.add.rectangle(x + (width * 0.5), y + 24, width, 56, 0x1f120d, 0.96)
      .setStrokeStyle(2, 0xffd166, 0.16);

    this.add.text(x + 14, y + 8, label, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '14px',
      color: '#cca970',
      letterSpacing: 2
    });

    this.add.text(x + 14, y + 24, value, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: '28px',
      color: valueColor,
      letterSpacing: 1
    });
  }

  createButton(x, y, width, height, label, color, fillColor, onClick, fontSize = 28) {
    const baseFill = Phaser.Display.Color.HexStringToColor(fillColor).color;
    const hoverFill = Phaser.Display.Color.ValueToColor(baseFill).brighten(18).color;

    const bg = this.add.rectangle(x, y, width, height, baseFill, 1)
      .setStrokeStyle(2, 0xffd166, 0.28)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: 'Impact, Trebuchet MS, sans-serif',
      fontSize: `${fontSize}px`,
      color,
      letterSpacing: 1
    }).setOrigin(0.5);

    bg.on('pointerover', () => {
      bg.setFillStyle(hoverFill, 1);
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(baseFill, 1);
    });

    bg.on('pointerdown', () => {
      onClick();
    });

    return { bg, label: text };
  }

  cycleSkin(direction) {
    this.skinIndex = Phaser.Math.Wrap(this.skinIndex + direction, 0, SKINS.length);
    this.audioManager?.playUi();
    this.updateSkinDisplay();
  }

  equipSkin() {
    const skin = SKINS[this.skinIndex];
    if (!this.unlockedSkinIds.includes(skin.id)) {
      return;
    }

    this.selectedSkinId = saveSelectedSkin(skin.id);
    this.audioManager?.playUpgrade();
    this.updateSkinDisplay();
  }

  updateSkinDisplay() {
    const skin = SKINS[this.skinIndex];
    const unlocked = this.unlockedSkinIds.includes(skin.id);
    const equipped = skin.id === this.selectedSkinId;

    this.skinPreview.setTint(skin.playerTint);
    this.skinPreviewTrail.setTint(skin.trailTint);
    this.skinNameText.setText(skin.name);
    this.skinNameText.setColor(skin.uiAccent);
    this.skinFlavorText.setText(skin.flavorText ?? '');
    this.skinUnlockText.setText(unlocked ? '' : `Unlock: ${skin.unlockText}`);
    this.skinStateText.setText(unlocked ? (equipped ? 'EQUIPPED' : 'UNLOCKED') : 'LOCKED');
    this.skinStateText.setColor(unlocked ? '#f3deb6' : '#d7967c');

    this.equipSkinButton.label.setText(unlocked ? (equipped ? 'EQUIPPED' : 'EQUIP') : 'LOCKED');
    this.equipSkinButton.bg.input.enabled = unlocked && !equipped;
    this.equipSkinButton.bg.alpha = unlocked && !equipped ? 1 : 0.56;
    this.equipSkinButton.label.alpha = unlocked && !equipped ? 1 : 0.74;
  }

  async startRun() {
    await this.audioManager?.unlock();
    this.audioManager?.playStart();
    this.scene.start('GameScene');
  }
}
