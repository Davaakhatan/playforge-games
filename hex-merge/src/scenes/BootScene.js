import Phaser from 'phaser';
import { CONFIG } from '../config/gameConfig.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Create loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    // Background
    this.cameras.main.setBackgroundColor(CONFIG.COLORS.BACKGROUND);

    // Loading text
    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      fontSize: '32px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Progress bar background
    const barBg = this.add.rectangle(width / 2, height / 2 + 20, 400, 30, 0x333333);

    // Progress bar fill
    const barFill = this.add.rectangle(width / 2 - 195, height / 2 + 20, 0, 22, CONFIG.COLORS.ACCENT);
    barFill.setOrigin(0, 0.5);

    // Percentage text
    const percentText = this.add.text(width / 2, height / 2 + 20, '0%', {
      fontSize: '16px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff'
    }).setOrigin(0.5);

    // Update progress bar
    this.load.on('progress', (value) => {
      barFill.width = 390 * value;
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    this.load.on('complete', () => {
      loadingText.setText('Complete!');
    });

    // Load all hexagon tile assets
    this.loadTileAssets();
  }

  loadTileAssets() {
    // Load full hexagon tiles (3D look)
    const fullTiles = [
      'tileAutumn_full', 'tileDirt_full', 'tileGrass_full',
      'tileLava_full', 'tileMagic_full', 'tileRock_full',
      'tileSand_full', 'tileSnow_full', 'tileStone_full',
      'tileWater_full'
    ];

    fullTiles.forEach(tile => {
      this.load.image(tile, `assets/Tiles/${tile}.png`);
    });

    // Load flat top tiles
    const topTiles = [
      'tileAutumn', 'tileDirt', 'tileGrass', 'tileLava',
      'tileMagic', 'tileRock', 'tileSand', 'tileSnow',
      'tileStone', 'tileWater'
    ];

    topTiles.forEach(tile => {
      this.load.image(tile, `assets/Tiles/${tile}.png`);
    });

    // Load decorations for higher level tiles
    const decorations = [
      'bushGrass', 'bushSand', 'bushSnow', 'bushAutumn', 'bushMagic',
      'flowerBlue', 'flowerGreen', 'flowerRed', 'flowerWhite', 'flowerYellow',
      'treeGreen_high', 'treeGreen_mid', 'treeGreen_low',
      'treeAutumn_high', 'treeAutumn_mid', 'treeAutumn_low',
      'rockStone', 'rockDirt', 'smallRockStone'
    ];

    decorations.forEach(dec => {
      this.load.image(dec, `assets/Tiles/${dec}.png`);
    });

    // Load alien characters (for potential future use)
    const aliens = ['alienBeige', 'alienBlue', 'alienGreen', 'alienPink', 'alienYellow'];
    aliens.forEach(alien => {
      this.load.image(alien, `assets/Tiles/${alien}.png`);
    });

    // Load wave effects
    this.load.image('waveLava', 'assets/Tiles/waveLava.png');
    this.load.image('waveWater', 'assets/Tiles/waveWater.png');
  }

  create() {
    // Generate procedural textures for UI elements
    this.createUITextures();

    // Transition to menu after brief delay
    this.time.delayedCall(500, () => {
      this.scene.start('MenuScene');
    });
  }

  createUITextures() {
    // Create a simple hex outline texture for empty cells
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    const size = CONFIG.HEX_SIZE;

    // Draw hexagon outline
    graphics.lineStyle(2, 0x444444, 0.5);
    graphics.beginPath();

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const x = size + Math.cos(angle) * (size - 2);
      const y = size + Math.sin(angle) * (size - 2);
      if (i === 0) {
        graphics.moveTo(x, y);
      } else {
        graphics.lineTo(x, y);
      }
    }
    graphics.closePath();
    graphics.strokePath();

    graphics.generateTexture('hexOutline', size * 2, size * 2);
    graphics.destroy();

    // Create highlight texture
    const highlight = this.make.graphics({ x: 0, y: 0, add: false });
    highlight.fillStyle(0xffffff, 0.3);
    highlight.beginPath();

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const x = size + Math.cos(angle) * (size - 4);
      const y = size + Math.sin(angle) * (size - 4);
      if (i === 0) {
        highlight.moveTo(x, y);
      } else {
        highlight.lineTo(x, y);
      }
    }
    highlight.closePath();
    highlight.fillPath();

    highlight.generateTexture('hexHighlight', size * 2, size * 2);
    highlight.destroy();
  }
}
