export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    this.add.text(width/2, 100, 'GRAVEYARD', { fontSize: '64px', fontFamily: 'Arial Black', color: '#4a4a00', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width/2, 170, 'DEFENSE', { fontSize: '56px', fontFamily: 'Arial Black', color: '#ffcc00', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    ['cross', 'pillar', 'fire', 'lantern', 'altar'].forEach((t, i) => {
      const img = this.add.image(300 + i * 170, height/2, t).setScale(0.8);
      this.tweens.add({ targets: img, y: img.y - 10, duration: 800 + i * 100, yoyo: true, repeat: -1 });
    });

    const highWave = localStorage.getItem('defenseHighWave') || 0;
    this.add.text(width/2, height/2 + 120, `Best Wave: ${highWave}`, { fontSize: '24px', color: '#ffcc00' }).setOrigin(0.5);

    const btn = this.add.text(width/2, height/2 + 180, '[ DEFEND ]', { fontSize: '40px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene'));

    this.add.text(width/2, height - 60, 'Click to place towers | Defend your crypt!', { fontSize: '18px', color: '#888' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
