export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.cameras.main;

    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    this.add.text(width/2, 100, 'GRAVEYARD', { fontSize: '64px', fontFamily: 'Arial Black', color: '#8b0000', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width/2, 170, 'SHOOTER', { fontSize: '56px', fontFamily: 'Arial Black', color: '#ff4444', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    const keeper = this.add.image(width/2, height/2, 'keeper').setScale(2.5);
    this.tweens.add({ targets: keeper, angle: 5, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Decorations
    this.add.image(200, height - 100, 'gravestone').setScale(1.2).setAlpha(0.5);
    this.add.image(width - 200, height - 100, 'gravestone2').setScale(1.2).setAlpha(0.5);

    const highScore = localStorage.getItem('shooterHighScore') || 0;
    this.add.text(width/2, height/2 + 120, `High Score: ${highScore}`, { fontSize: '24px', color: '#ffcc00' }).setOrigin(0.5);

    const btn = this.add.text(width/2, height/2 + 180, '[ FIGHT ]', { fontSize: '40px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));

    this.add.text(width/2, height - 60, 'WASD - Move  |  Mouse - Aim & Shoot', { fontSize: '18px', color: '#888' }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
