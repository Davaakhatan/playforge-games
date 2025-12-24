export default class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Dark background
    this.add.graphics().fillStyle(0x050508, 1).fillRect(0, 0, width, height);

    // Fog effect in background
    for (let i = 0; i < 10; i++) {
      const fog = this.add.graphics().setAlpha(0.05);
      fog.fillStyle(0x333355, 1);
      fog.fillCircle(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), Phaser.Math.Between(80, 200));
      this.tweens.add({
        targets: fog,
        x: Phaser.Math.Between(-50, 50),
        alpha: { from: 0.03, to: 0.08 },
        duration: Phaser.Math.Between(5000, 10000),
        yoyo: true,
        repeat: -1
      });
    }

    // Title - "THE" small
    this.add.text(width / 2, 80, 'THE', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#330000',
      letterSpacing: 10
    }).setOrigin(0.5);

    // Main title
    const title = this.add.text(width / 2, 150, 'GRAVEYARD', {
      fontSize: '84px',
      fontFamily: 'Arial Black',
      color: '#660000',
      stroke: '#000000',
      strokeThickness: 8
    }).setOrigin(0.5);

    // Pulsing title effect
    this.tweens.add({
      targets: title,
      alpha: { from: 1, to: 0.7 },
      duration: 2000,
      yoyo: true,
      repeat: -1
    });

    // Subtitle
    this.add.text(width / 2, 230, 'Do not look behind you...', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#333333',
      fontStyle: 'italic'
    }).setOrigin(0.5);

    // Lantern image with flickering
    const lantern = this.add.image(width / 2, height / 2 + 30, 'lantern').setScale(2.5);
    this.tweens.add({
      targets: lantern,
      alpha: { from: 0.9, to: 0.5 },
      scaleX: { from: 2.45, to: 2.55 },
      scaleY: { from: 2.45, to: 2.55 },
      duration: 150,
      yoyo: true,
      repeat: -1
    });

    // Light glow around lantern
    const glow = this.add.graphics();
    glow.fillStyle(0xffaa44, 0.1);
    glow.fillCircle(width / 2, height / 2 + 30, 120);
    this.tweens.add({
      targets: glow,
      alpha: { from: 0.15, to: 0.05 },
      duration: 200,
      yoyo: true,
      repeat: -1
    });

    // Enter button
    const enterBtn = this.add.text(width / 2, height / 2 + 180, '[ ENTER THE GRAVEYARD ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: '#550000'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    enterBtn.on('pointerover', () => {
      enterBtn.setColor('#aa0000');
      enterBtn.setScale(1.05);
    });
    enterBtn.on('pointerout', () => {
      enterBtn.setColor('#550000');
      enterBtn.setScale(1);
    });
    enterBtn.on('pointerdown', () => this.startGame());

    // Instructions
    const instructions = [
      'WASD / Arrows - Move',
      'SHIFT - Sprint (drains sanity)',
      'E - Hide in coffins, crypts, hay',
      '',
      'Find 3 KEYS to unlock the gate',
      'Collect NOTES to learn the story',
      'Avoid the undead... or HIDE',
      'Stay near candles to restore sanity'
    ];

    instructions.forEach((text, i) => {
      this.add.text(width / 2, height - 200 + i * 22, text, {
        fontSize: '14px',
        fontFamily: 'Arial',
        color: text === '' ? '#000' : '#444444'
      }).setOrigin(0.5);
    });

    // Keyboard start
    this.input.keyboard.once('keydown-SPACE', () => this.startGame());
    this.input.keyboard.once('keydown-ENTER', () => this.startGame());

    // Decorative gravestones
    this.add.image(100, height - 60, 'gravestone-cross').setScale(0.6).setAlpha(0.3);
    this.add.image(width - 100, height - 60, 'gravestone-round').setScale(0.6).setAlpha(0.3);
    this.add.image(200, height - 40, 'gravestone-broken').setScale(0.4).setAlpha(0.2);
    this.add.image(width - 200, height - 40, 'gravestone-decorative').setScale(0.4).setAlpha(0.2);
  }

  startGame() {
    // Fade to black before starting
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.time.delayedCall(500, () => {
      this.scene.start('GameScene');
    });
  }
}
