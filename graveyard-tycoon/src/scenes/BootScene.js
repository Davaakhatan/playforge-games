export default class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }
  preload() {
    const { width, height } = this.cameras.main;
    const bar = this.add.graphics();
    this.add.graphics().fillStyle(0x222222, 0.8).fillRect(width/2-160, height/2-25, 320, 50);
    this.load.on('progress', v => bar.clear().fillStyle(0x666600, 1).fillRect(width/2-150, height/2-15, 300*v, 30));
    this.load.image('gravestone1', 'assets/images/gravestone-cross.png');
    this.load.image('gravestone2', 'assets/images/gravestone-round.png');
    this.load.image('gravestone3', 'assets/images/gravestone-decorative.png');
    this.load.image('crypt', 'assets/images/crypt.png');
    this.load.image('bench', 'assets/images/bench.png');
    this.load.image('lantern', 'assets/images/lightpost-single.png');
    this.load.image('tree', 'assets/images/pine.png');
    this.load.image('fence', 'assets/images/iron-fence.png');
    this.load.image('path', 'assets/images/road.png');
    this.load.image('pumpkin', 'assets/images/pumpkin-carved.png');
  }
  create() { this.scene.start('MenuScene'); }
}
