export default class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }

  init(data) {
    this.score = data.score || 0;
    this.wave = data.wave || 1;
    this.newRecord = data.newRecord || false;
  }

  create() {
    const { width, height } = this.cameras.main;

    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    this.add.text(width/2, 120, 'GAME OVER', { fontSize: '64px', fontFamily: 'Arial Black', color: '#ff4444', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    this.add.text(width/2, 260, `Score: ${this.score}`, { fontSize: '36px', color: '#fff' }).setOrigin(0.5);
    this.add.text(width/2, 320, `Waves Survived: ${this.wave}`, { fontSize: '28px', color: '#ffcc00' }).setOrigin(0.5);

    if (this.newRecord) {
      const rec = this.add.text(width/2, 390, 'NEW HIGH SCORE!', { fontSize: '32px', fontFamily: 'Arial Black', color: '#00ff00', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
      this.tweens.add({ targets: rec, scale: 1.1, duration: 500, yoyo: true, repeat: -1 });
    }

    const playBtn = this.add.text(width/2, height - 180, '[ FIGHT AGAIN ]', { fontSize: '32px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    playBtn.on('pointerover', () => playBtn.setColor('#fff').setScale(1.1));
    playBtn.on('pointerout', () => playBtn.setColor('#00ff00').setScale(1));
    playBtn.on('pointerdown', () => this.scene.start('GameScene'));

    const menuBtn = this.add.text(width/2, height - 120, '[ MAIN MENU ]', { fontSize: '28px', color: '#888' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    menuBtn.on('pointerover', () => menuBtn.setColor('#fff').setScale(1.1));
    menuBtn.on('pointerout', () => menuBtn.setColor('#888').setScale(1));
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
  }
}
