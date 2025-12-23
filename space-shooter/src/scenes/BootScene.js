import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Show loading progress
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(240, 270, 320, 50);

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      font: '20px Arial',
      fill: '#ffffff'
    });
    loadingText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value) => {
      progressBar.clear();
      progressBar.fillStyle(0x00ff00, 1);
      progressBar.fillRect(250, 280, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Load all ships from Ships folder
    for (let i = 1; i <= 9; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`ship${i}`, `assets/images/Ships/spaceShips_${num}.png`);
    }

    // Load rockets from Rockets folder
    for (let i = 1; i <= 4; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`rocket${i}`, `assets/images/Rockets/spaceRockets_${num}.png`);
    }

    // Load missiles from Missiles folder
    for (let i = 1; i <= 40; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`missile${i}`, `assets/images/Missiles/spaceMissiles_${num}.png`);
    }

    // Load meteors from Meteors folder
    for (let i = 1; i <= 4; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`meteor${i}`, `assets/images/Meteors/spaceMeteors_${num}.png`);
    }

    // Load effects from Effects folder
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`effect${i}`, `assets/images/Effects/spaceEffects_${num}.png`);
    }

    // Load parts from Parts folder
    for (let i = 1; i <= 98; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`part${i}`, `assets/images/Parts/spaceParts_${num}.png`);
    }

    // Load astronauts from Astronauts folder
    for (let i = 1; i <= 18; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`astro${i}`, `assets/images/Astronauts/spaceAstronauts_${num}.png`);
    }

    // Load station parts from Station folder
    for (let i = 1; i <= 31; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`station${i}`, `assets/images/Station/spaceStation_${num}.png`);
    }

    // Load rocket parts from Rocket parts folder
    for (let i = 1; i <= 31; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`rocketPart${i}`, `assets/images/Rocket parts/spaceRocketParts_${num}.png`);
    }

    // Load buildings from Building folder
    for (let i = 1; i <= 25; i++) {
      const num = i.toString().padStart(3, '0');
      this.load.image(`building${i}`, `assets/images/Building/spaceBuilding_${num}.png`);
    }
  }

  create() {
    // Generate additional textures
    this.generateAdditionalTextures();
    this.scene.start('MenuScene');
  }

  generateAdditionalTextures() {
    // Shield effect (circular glow around player)
    const shieldGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    shieldGraphics.lineStyle(3, 0x00ffff, 0.8);
    shieldGraphics.strokeCircle(40, 40, 38);
    shieldGraphics.generateTexture('shield', 80, 80);

    // Star for background
    const starGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    starGraphics.fillStyle(0xffffff, 1);
    starGraphics.fillCircle(1, 1, 1);
    starGraphics.generateTexture('star', 2, 2);

    // Big star
    const bigStarGraphics = this.make.graphics({ x: 0, y: 0, add: false });
    bigStarGraphics.fillStyle(0xffffcc, 1);
    bigStarGraphics.fillCircle(2, 2, 2);
    bigStarGraphics.generateTexture('bigStar', 4, 4);
  }
}
