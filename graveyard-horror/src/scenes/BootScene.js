export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const { width, height } = this.cameras.main;

    // Loading bar
    const progressBox = this.add.graphics();
    const progressBar = this.add.graphics();
    progressBox.fillStyle(0x111111, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    this.add.text(width / 2, height / 2 - 60, 'Entering the darkness...', {
      fontSize: '18px',
      color: '#440000'
    }).setOrigin(0.5);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x880000, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    // Characters
    this.load.image('keeper', 'assets/images/character-keeper.png');
    this.load.image('ghost', 'assets/images/character-ghost.png');
    this.load.image('zombie', 'assets/images/character-zombie.png');
    this.load.image('vampire', 'assets/images/character-vampire.png');
    this.load.image('skeleton', 'assets/images/character-skeleton.png');

    // Environment
    this.load.image('stone-wall', 'assets/images/stone-wall.png');
    this.load.image('stone-wall-damaged', 'assets/images/stone-wall-damaged.png');
    this.load.image('brick-wall', 'assets/images/brick-wall.png');
    this.load.image('iron-fence', 'assets/images/iron-fence.png');
    this.load.image('iron-fence-gate', 'assets/images/iron-fence-border-gate.png');

    // Hiding spots
    this.load.image('coffin', 'assets/images/coffin.png');
    this.load.image('coffin-old', 'assets/images/coffin-old.png');
    this.load.image('crypt', 'assets/images/crypt.png');
    this.load.image('crypt-small', 'assets/images/crypt-small.png');
    this.load.image('hay-bale', 'assets/images/hay-bale.png');

    // Gravestones
    this.load.image('gravestone-cross', 'assets/images/gravestone-cross.png');
    this.load.image('gravestone-round', 'assets/images/gravestone-round.png');
    this.load.image('gravestone-broken', 'assets/images/gravestone-broken.png');
    this.load.image('gravestone-decorative', 'assets/images/gravestone-decorative.png');

    // Items
    this.load.image('lantern', 'assets/images/lantern-candle.png');
    this.load.image('candle', 'assets/images/candle.png');
    this.load.image('key', 'assets/images/cross.png');
    this.load.image('note', 'assets/images/detail-plate.png');
    this.load.image('altar', 'assets/images/altar-stone.png');

    // Props
    this.load.image('pine', 'assets/images/pine.png');
    this.load.image('pine-crooked', 'assets/images/pine-crooked.png');
    this.load.image('rocks', 'assets/images/rocks.png');
    this.load.image('debris', 'assets/images/debris.png');
    this.load.image('pillar', 'assets/images/pillar-large.png');
    this.load.image('column', 'assets/images/column-large.png');
  }

  create() {
    this.scene.start('MenuScene');
  }
}
