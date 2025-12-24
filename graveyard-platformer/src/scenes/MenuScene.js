export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.graphics().fillStyle(0x2d2d2d, 1).fillRect(0, height - 100, width, 100);

    // Title
    this.add.text(width / 2, 100, 'SPOOKY', { fontSize: '72px', fontFamily: 'Arial Black', color: '#9932cc', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width / 2, 180, 'PLATFORMER', { fontSize: '56px', fontFamily: 'Arial Black', color: '#ff6600', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    // Keeper
    const keeper = this.add.image(width / 2, height / 2, 'keeper').setScale(2);
    this.tweens.add({ targets: keeper, y: keeper.y - 15, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // High score
    const highScore = localStorage.getItem('platformerHighScore') || 0;
    this.add.text(width / 2, height / 2 + 100, `Best Time: ${highScore}s`, { fontSize: '24px', color: '#ffcc00' }).setOrigin(0.5);

    // Start button
    const btn = this.add.text(width / 2, height / 2 + 160, '[ START ]', { fontSize: '36px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));

    // Controls
    this.add.text(width / 2, height - 50, 'ARROWS/WASD - Move  |  SPACE/UP - Jump (Double Jump!)', { fontSize: '18px', color: '#888' }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GameScene'));
  }
}
