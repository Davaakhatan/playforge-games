import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    if (typeof this.game.registry.get('studyMuted') !== 'boolean') {
      this.game.registry.set('studyMuted', false);
    }

    this.scene.start('MenuScene');
  }
}
