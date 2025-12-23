import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    const { width, height } = this.cameras.main;

    // Loading bar
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontSize: '20px',
      fontFamily: 'Arial',
      color: '#ffffff'
    });
    loadingText.setOrigin(0.5);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff88, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Load astronaut sprites (player character)
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(2, '0');
      this.load.image(`astro${i}`, `assets/images/Astronauts/spaceAstronauts_0${num}.png`);
    }

    // Load station parts (platforms)
    for (let i = 1; i <= 15; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`station${i}`, `assets/images/Station/spaceStation_0${num}.png`);
    }

    // Load building parts
    for (let i = 1; i <= 27; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`building${i}`, `assets/images/Building/spaceBuilding_0${num}.png`);
    }

    // Load meteors (hazards)
    for (let i = 1; i <= 4; i++) {
      this.load.image(`meteor${i}`, `assets/images/spaceMeteors_00${i}.png`);
    }

    // Load effects
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`effect${i}`, `assets/images/Effects/spaceEffects_0${num}.png`);
    }

    // Load parts (collectibles)
    for (let i = 1; i <= 56; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`part${i}`, `assets/images/Parts/spaceParts_0${num}.png`);
    }

    // Load rocket parts (decoration)
    for (let i = 1; i <= 20; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`rocketPart${i}`, `assets/images/Rocket parts/spaceRocketParts_0${num}.png`);
    }

    // Stars
    this.load.image('star', 'assets/images/spaceEffects_004.png');

    // Audio
    this.load.audio('jump', 'assets/audio/laser.wav');
    this.load.audio('collect', 'assets/audio/powerup.wav');
    this.load.audio('hurt', 'assets/audio/hit.wav');
    this.load.audio('win', 'assets/audio/powerup.wav');
  }

  create() {
    this.scene.start('MenuScene');
  }
}
