export default class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }
  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);
    this.add.text(width/2, 100, 'GRAVEYARD', { fontSize: '64px', fontFamily: 'Arial Black', color: '#006600', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(width/2, 170, 'PUZZLES', { fontSize: '56px', fontFamily: 'Arial Black', color: '#00cc00', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);

    ['gravestone1', 'gravestone2', 'gravestone3'].forEach((g, i) => {
      const img = this.add.image(400 + i * 200, height/2, g).setScale(1);
      this.tweens.add({ targets: img, y: img.y - 10, duration: 800 + i * 100, yoyo: true, repeat: -1 });
    });

    const best = localStorage.getItem('puzzleBestLevel') || 0;
    this.add.text(width/2, height/2 + 120, `Levels Completed: ${best}`, { fontSize: '24px', color: '#00cc00' }).setOrigin(0.5);

    const level=Number(best)>0&&Number(best)<12?Number(best)+1:1;
    const btn = this.add.text(width/2, height/2 + 180, level===1?'[ START PUZZLE ]':'[ RESUME '+level+' / 12 ]', { fontSize: '36px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.scene.start('GameScene',{level}));
    this.add.text(width/2, height - 50, 'Click gravestones to swap | Match the pattern!', { fontSize: '18px', color: '#888' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene',{level}));
  }
}
