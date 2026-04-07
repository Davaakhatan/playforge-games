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

const SLIDES = [
  {
    stamp: '01:17 AM  |  SOUTH FENCE',
    title: 'THE FENCE LINE GOES FIRST',
    body: 'The quarantine wall folds at the southern checkpoint. Radio says hold the breach until the inner gates close.',
    note: 'Runner packs are already in the street.',
    backdrop: 'fence',
    player: { x: 494, y: 418, frame: 'survivor1_machine.png', rotation: -0.18 },
    enemies: [
      { x: 1120, y: 372, frame: 'zoimbie1_stand.png', tint: 0x97c36f, rotation: 0.2 },
      { x: 1194, y: 462, frame: 'zoimbie1_hold.png', tint: 0x8ec067, rotation: -0.2 },
      { x: 1044, y: 532, frame: 'zoimbie1_gun.png', tint: 0xc97059, rotation: 0.08 }
    ]
  },
  {
    stamp: '01:56 AM  |  CLINIC STREET',
    title: 'THE ROUTE TURNS INTO A SLAUGHTER LANE',
    body: 'Spitters flood the clinic road and hazmat cases burst in the triage block. The only way forward is through four districts.',
    note: 'Clear each gate boss or the evac route dies here.',
    backdrop: 'clinic',
    player: { x: 458, y: 500, frame: 'survivor1_hold.png', rotation: -0.42 },
    enemies: [
      { x: 1104, y: 340, frame: 'zoimbie1_silencer.png', tint: 0xcfe27e, rotation: 0.26 },
      { x: 1188, y: 448, frame: 'robot1_machine.png', tint: 0xd8dd73, rotation: -0.08 },
      { x: 1010, y: 550, frame: 'zoimbie1_machine.png', tint: 0x8aa35e, rotation: 0.12 }
    ]
  },
  {
    stamp: '02:24 AM  |  EXTRACTION PAD',
    title: 'ONE CHANCE TO GET OUT',
    body: 'The lift will only land once. Survive twelve waves, break four bosses, and hold the pad long enough to get the convoy airborne.',
    note: 'Tap anywhere or press Space to breach the city.',
    backdrop: 'pad',
    player: { x: 530, y: 404, frame: 'survivor1_machine.png', rotation: -0.08 },
    enemies: [
      { x: 1146, y: 356, frame: 'zoimbie1_machine.png', tint: 0xd2d677, rotation: 0.18, scale: 2.2 },
      { x: 1058, y: 526, frame: 'zoimbie1_silencer.png', tint: 0xc7dc76, rotation: -0.2 },
      { x: 1218, y: 520, frame: 'zoimbie1_gun.png', tint: 0xcb7159, rotation: 0.12 }
    ]
  }
];

export default class IntroScene extends Phaser.Scene {
  constructor() {
    super('IntroScene');
  }

  create() {
    this.audioSystem = new DeadAudio(this);
    this.input.once('pointerdown', () => this.audioSystem.unlock());
    this.input.on('pointerdown', (pointer, gameObjects) => {
      if (gameObjects.length === 0) {
        this.advance();
      }
    });
    this.slideIndex = 0;
    this.slideRefs = [];
    this.keys = this.input.keyboard.addKeys({
      advance: 'SPACE',
      skip: 'ESC'
    });

    this.drawBackdrop();
    this.createChrome();
    this.showSlide(0);
  }

  update(time) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.advance)) {
      this.advance();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.skip)) {
      this.startRun();
    }

    if (!this.actorRefs) {
      return;
    }

    const bob = Math.sin(time * 0.01) * 4;
    if (this.actorRefs.player) {
      this.actorRefs.player.y = this.actorRefs.player.baseY + bob * 0.4;
    }
    this.actorRefs.enemies.forEach((enemyRef, index) => {
      enemyRef.y = enemyRef.baseY + Math.sin(time * 0.012 + index) * 6;
      enemyRef.setFrame(Math.floor(time / 160 + index) % 2 === 0 ? enemyRef.frames[0] : enemyRef.frames[1]);
    });
  }

  drawBackdrop() {
    this.add.rectangle(800, 450, 1600, 900, COLORS.bg);
    this.add.tileSprite(800, 450, 1600, 900, 'street-road-white').setTint(0x262d2c).setAlpha(0.3);
    this.add.circle(186, 134, 176, 0xff4b3f, 0.08);
    this.add.circle(1416, 152, 170, 0x69c6ff, 0.08);
    this.add.circle(1336, 792, 220, 0x7ee06b, 0.06);

    this.sirenLeft = this.add.circle(246, 132, 160, 0xff5b4b, 0.06);
    this.sirenRight = this.add.circle(1352, 132, 160, 0x6bcaff, 0.06);
    this.tweens.add({ targets: this.sirenLeft, alpha: 0.16, yoyo: true, duration: 480, repeat: -1 });
    this.tweens.add({ targets: this.sirenRight, alpha: 0.14, yoyo: true, duration: 520, repeat: -1, delay: 140 });
  }

  createChrome() {
    this.add.rectangle(800, 450, 1440, 790, 0x0d1510, 0.78).setStrokeStyle(2, COLORS.line, 1);
    this.scenePanel = this.add.rectangle(800, 380, 1320, 520, 0x101711, 0.9).setStrokeStyle(2, COLORS.line, 1);
    this.textPanel = this.add.rectangle(800, 718, 1320, 150, COLORS.panel, 1).setStrokeStyle(2, COLORS.line, 1);

    this.stampText = this.add.text(166, 642, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '22px',
      color: '#ffd9af'
    });
    this.titleText = this.add.text(164, 668, '', {
      fontFamily: '"Black Ops One", "Arial Black", sans-serif',
      fontSize: '46px',
      color: COLORS.text,
      wordWrap: { width: 980 }
    });
    this.bodyText = this.add.text(166, 728, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '26px',
      color: '#dbe6d8',
      wordWrap: { width: 930 },
      lineSpacing: 6
    });
    this.noteText = this.add.text(1126, 696, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '20px',
      color: COLORS.sand,
      wordWrap: { width: 280 },
      align: 'right'
    }).setOrigin(1, 0);

    this.progressText = this.add.text(1160, 780, '', {
      fontFamily: '"Rajdhani", "Trebuchet MS", sans-serif',
      fontSize: '18px',
      color: COLORS.soft
    });

    this.skipButton = this.createButton(1278, 106, 146, 46, 'SKIP', () => this.startRun(), 'secondary');
    this.nextButton = this.createButton(1114, 790, 244, 52, 'NEXT', () => this.advance(), 'primary');
  }

  showSlide(index) {
    this.clearActors();
    const slide = SLIDES[index];

    this.drawSlideBackdrop(slide.backdrop);
    this.stampText.setText(slide.stamp);
    this.titleText.setText(slide.title);
    this.bodyText.setText(slide.body);
    this.noteText.setText(slide.note);
    this.progressText.setText(`${index + 1} / ${SLIDES.length}`);
    this.nextButton.text.setText(index === SLIDES.length - 1 ? 'BREACH THE CITY' : 'NEXT');

    const player = this.add.image(slide.player.x, slide.player.y, 'kenney-characters', slide.player.frame)
      .setScale(3.5)
      .setRotation(slide.player.rotation)
      .setDepth(10);
    player.baseY = slide.player.y;

    const enemies = slide.enemies.map((enemy) => {
      const ref = this.add.image(enemy.x, enemy.y, 'kenney-characters', enemy.frame)
        .setScale(enemy.scale ?? 3)
        .setRotation(enemy.rotation)
        .setTint(enemy.tint)
        .setDepth(10);
      ref.baseY = enemy.y;
      ref.frames = [enemy.frame, enemy.frame.includes('stand') ? enemy.frame.replace('stand', 'hold') : enemy.frame];
      return ref;
    });

    this.actorRefs = { player, enemies };
  }

  drawSlideBackdrop(kind) {
    this.slideRefs.forEach((ref) => ref.destroy());
    this.slideRefs = [];

    const refs = [];

    if (kind === 'fence') {
      refs.push(this.add.tileSprite(800, 380, 1320, 520, 'street-road-yellow').setTint(0x545a57).setDepth(1));
      refs.push(this.add.tileSprite(240, 380, 240, 520, 'street-grass').setTint(0x4a6848).setDepth(1));
      refs.push(this.add.tileSprite(1360, 380, 240, 520, 'street-grass').setTint(0x4a6848).setDepth(1));
      const g = this.add.graphics().setDepth(2);
      g.fillStyle(0xf5cc6b, 1);
      for (let y = 146; y < 620; y += 72) {
        g.fillRect(786, y, 28, 26);
      }
      g.lineStyle(4, 0xff8f59, 1);
      g.lineBetween(140, 192, 1460, 192);
      refs.push(g);
    } else if (kind === 'clinic') {
      refs.push(this.add.tileSprite(800, 380, 1320, 520, 'street-sidewalk').setTint(0xc0ced6).setDepth(1));
      refs.push(this.add.tileSprite(800, 388, 1320, 182, 'street-road-white').setTint(0x494f54).setDepth(2));
      const g = this.add.graphics().setDepth(3);
      g.fillStyle(0xf0f3f5, 1);
      for (let x = 254; x < 1346; x += 82) {
        g.fillRect(x, 332, 36, 112);
      }
      refs.push(g);
    } else {
      refs.push(this.add.tileSprite(800, 380, 1320, 520, 'street-road-white').setTint(0x454d4f).setDepth(1));
      refs.push(this.add.tileSprite(800, 610, 1320, 90, 'street-sidewalk').setTint(0x9eb2bb).setDepth(2));
      const g = this.add.graphics().setDepth(3);
      g.lineStyle(6, 0xf5cc6b, 1);
      g.strokeCircle(1048, 374, 118);
      g.lineStyle(3, 0xecf4eb, 0.8);
      g.strokeCircle(1048, 374, 82);
      g.lineBetween(1048, 268, 1048, 480);
      g.lineBetween(942, 374, 1154, 374);
      refs.push(g);
    }

    refs.push(this.add.image(1224, 274, 'prop-crate-small').setScale(1.6).setDepth(4));
    refs.push(this.add.image(320, 280, 'prop-bush').setScale(1.28).setDepth(3).setAlpha(0.92));
    refs.push(this.add.image(1298, 526, 'prop-rubble').setScale(1.4).setDepth(4).setAlpha(0.92));

    this.slideRefs = refs;
  }

  clearActors() {
    if (!this.actorRefs) {
      return;
    }
    this.actorRefs.player.destroy();
    this.actorRefs.enemies.forEach((enemy) => enemy.destroy());
    this.actorRefs = null;
  }

  advance() {
    this.audioSystem.click();
    if (this.slideIndex >= SLIDES.length - 1) {
      this.startRun();
      return;
    }
    this.slideIndex += 1;
    this.showSlide(this.slideIndex);
  }

  startRun() {
    this.audioSystem.click();
    this.scene.start('GameScene');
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
      fontSize: '24px',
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
