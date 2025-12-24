export default class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }
  init(data) { this.day = data.day || 1; this.money = data.money || 0; }
  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.text(width/2, 120, 'BANKRUPT!', { fontSize: '64px', fontFamily: 'Arial Black', color: '#ff4444', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(width/2, 260, `Days Survived: ${this.day}`, { fontSize: '36px', color: '#fff' }).setOrigin(0.5);
    this.add.text(width/2, 320, `Total Earnings: $${this.money}`, { fontSize: '28px', color: '#cccc00' }).setOrigin(0.5);

    const btn = this.add.text(width/2, height - 150, '[ TRY AGAIN ]', { fontSize: '32px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));

    const menuBtn = this.add.text(width/2, height - 100, '[ MAIN MENU ]', { fontSize: '24px', color: '#888' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
