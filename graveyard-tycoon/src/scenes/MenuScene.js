export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }
  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.text(width/2, 100, 'GRAVEYARD', { fontSize: '64px', fontFamily: 'Arial Black', color: '#666600', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width/2, 170, 'TYCOON', { fontSize: '56px', fontFamily: 'Arial Black', color: '#cccc00', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(width/2, 230, 'Build & Manage Your Cemetery Empire', { fontSize: '20px', color: '#888' }).setOrigin(0.5);

    ['gravestone1', 'crypt', 'bench', 'lantern', 'tree'].forEach((item, i) => {
      const img = this.add.image(250 + i * 180, height/2, item).setScale(0.7);
      this.tweens.add({ targets: img, y: img.y - 8, duration: 700 + i * 80, yoyo: true, repeat: -1 });
    });

    const best = localStorage.getItem('tycoonBestMoney') || 0;
    this.add.text(width/2, height/2 + 120, `Best Earnings: $${best}`, { fontSize: '24px', color: '#cccc00' }).setOrigin(0.5);

    const btn = this.add.text(width/2, height/2 + 180, '[ START BUSINESS ]', { fontSize: '36px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));
    this.add.text(width/2, height - 50, 'Click to place items | Earn money from visitors!', { fontSize: '18px', color: '#888' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
