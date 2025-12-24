export default class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }
  init(data) { this.depth = data.depth || 1; this.gold = data.gold || 0; this.newRecord = data.newRecord || false; }
  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.text(width/2, 120, 'YOU DIED', { fontSize: '64px', fontFamily: 'Arial Black', color: '#ff4444', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(width/2, 260, `Depth Reached: ${this.depth}`, { fontSize: '36px', color: '#cc00cc' }).setOrigin(0.5);
    this.add.text(width/2, 320, `Gold Collected: ${this.gold}`, { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5);
    if (this.newRecord) {
      const rec = this.add.text(width/2, 380, 'NEW RECORD!', { fontSize: '32px', fontFamily: 'Arial Black', color: '#00ff00' }).setOrigin(0.5);
      this.tweens.add({ targets: rec, scale: 1.1, duration: 500, yoyo: true, repeat: -1 });
    }
    const btn = this.add.text(width/2, height - 150, '[ TRY AGAIN ]', { fontSize: '32px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
