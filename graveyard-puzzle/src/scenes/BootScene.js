export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }
  preload() {
    const { width, height } = this.cameras.main;
    const bar = this.add.graphics();
    this.add.graphics().fillStyle(0x222222, 0.8).fillRect(width/2-160, height/2-25, 320, 50);
    this.load.on('progress', v => bar.clear().fillStyle(0x006600, 1).fillRect(width/2-150, height/2-15, 300*v, 30));
    this.load.image('gravestone1', 'assets/images/gravestone-cross.png');
    this.load.image('gravestone2', 'assets/images/gravestone-round.png');
    this.load.image('gravestone3', 'assets/images/gravestone-wide.png');
    this.load.image('candle', 'assets/images/candle.png');
    this.load.image('coffin', 'assets/images/coffin.png');
    this.load.image('gate', 'assets/images/iron-fence-border-gate.png');
    this.load.image('floor', 'assets/images/road.png');
  }
  create() { this.scene.start('MenuScene'); }
}
