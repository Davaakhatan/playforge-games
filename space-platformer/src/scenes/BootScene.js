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

    // Load astronaut sprites (player character) - files are spaceAstronauts_001.png format
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`astro${i}`, `assets/images/Astronauts/spaceAstronauts_${num}.png`);
    }

    // Load station parts (platforms) - files are spaceStation_001.png format
    for (let i = 1; i <= 15; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`station${i}`, `assets/images/Station/spaceStation_${num}.png`);
    }

    // Load building parts - files are spaceBuilding_001.png format (25 total)
    for (let i = 1; i <= 25; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`building${i}`, `assets/images/Building/spaceBuilding_${num}.png`);
    }

    // Load meteors (hazards) - files are spaceMeteors_001.png format
    for (let i = 1; i <= 4; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`meteor${i}`, `assets/images/Meteors/spaceMeteors_${num}.png`);
    }

    // Load effects - files are spaceEffects_001.png format
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`effect${i}`, `assets/images/Effects/spaceEffects_${num}.png`);
    }

    // Load parts (collectibles) - files are spaceParts_001.png format
    for (let i = 1; i <= 56; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`part${i}`, `assets/images/Parts/spaceParts_${num}.png`);
    }

    // Load rocket parts (decoration) - files are spaceRocketParts_001.png format
    for (let i = 1; i <= 20; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`rocketPart${i}`, `assets/images/Rocket parts/spaceRocketParts_${num}.png`);
    }

    // Stars
    this.load.image('star', 'assets/images/Effects/spaceEffects_004.png');

    // Ships for enemies - files are spaceShips_001.png format
    for (let i = 1; i <= 9; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`ship${i}`, `assets/images/Ships/spaceShips_${num}.png`);
    }

    // Missiles for boss bullets - files are spaceMissiles_001.png format
    for (let i = 1; i <= 9; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`missile${i}`, `assets/images/Missiles/spaceMissiles_${num}.png`);
    }
  }

  create() {
    this.scene.start('MenuScene');
  }
}
