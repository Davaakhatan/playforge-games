export default class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }

  init(data) {
    this.win = data.win || false;
    this.souls = data.souls || 0;
    this.time = data.time || 0;
    this.newRecord = data.newRecord || false;
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    // Title
    const title = this.win ? 'LEVEL COMPLETE!' : 'GAME OVER';
    const color = this.win ? '#00ff00' : '#ff4444';
    this.add.text(width / 2, 150, title, { fontSize: '56px', fontFamily: 'Arial Black', color, stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    // Stats
    this.add.text(width / 2, 280, `Souls Collected: ${this.souls}`, { fontSize: '28px', color: '#00ffff' }).setOrigin(0.5);
    this.add.text(width / 2, 330, `Time: ${this.time}s`, { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5);

    if (this.newRecord) {
      const rec = this.add.text(width / 2, 390, 'NEW RECORD!', { fontSize: '32px', fontFamily: 'Arial Black', color: '#ff00ff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
      this.tweens.add({ targets: rec, scale: 1.1, duration: 500, yoyo: true, repeat: -1 });
    }

    // Buttons
    const playBtn = this.add.text(width / 2, height - 180, this.win ? '[ NEXT LEVEL ]' : '[ TRY AGAIN ]', { fontSize: '32px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    playBtn.on('pointerover', () => playBtn.setColor('#fff').setScale(1.1));
    playBtn.on('pointerout', () => playBtn.setColor('#00ff00').setScale(1));
    playBtn.on('pointerdown', () => this.scene.start('GameScene'));

    const menuBtn = this.add.text(width / 2, height - 120, '[ MAIN MENU ]', { fontSize: '28px', color: '#888' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerover', () => menuBtn.setColor('#fff').setScale(1.1));
    menuBtn.on('pointerout', () => menuBtn.setColor('#888').setScale(1));
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
