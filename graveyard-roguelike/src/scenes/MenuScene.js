export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }
  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.text(width/2, 100, 'CRYPT', { fontSize: '72px', fontFamily: 'Arial Black', color: '#660066', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width/2, 180, 'CRAWLER', { fontSize: '56px', fontFamily: 'Arial Black', color: '#cc00cc', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const keeper = this.add.image(width/2, height/2, 'keeper').setScale(2.5);
    this.tweens.add({ targets: keeper, y: keeper.y - 15, duration: 1000, yoyo: true, repeat: -1 });
    const best = localStorage.getItem('roguelikeBest') || 0;
    this.add.text(width/2, height/2 + 120, `Best Depth: ${best}`, { fontSize: '24px', color: '#cc00cc' }).setOrigin(0.5);
    const btn = this.add.text(width/2, height/2 + 180, '[ ENTER CRYPT ]', { fontSize: '36px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));
    this.add.text(width/2, height - 50, 'WASD - Move | SPACE - Attack | Permadeath!', { fontSize: '18px', color: '#888' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
