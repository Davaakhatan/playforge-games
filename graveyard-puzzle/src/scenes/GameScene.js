export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init(data = {}) { this.level = data.level || 1; this.moves = 0; this.selected = null; this.solved = false; }

  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    this.createUI();
    this.generatePuzzle();

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createUI() {
    const { width } = this.cameras.main;
    this.levelText = this.add.text(20, 20, `Level: ${this.level}`, { fontSize: '28px', color: '#00cc00' });
    this.movesText = this.add.text(20, 55, `Moves: ${this.moves}`, { fontSize: '24px', color: '#fff' });
    this.add.text(width/2, 50, 'Tap two stones to swap • Match the right grid', { fontSize: '20px', color: '#888' }).setOrigin(0.5);
  }

  generatePuzzle() {
    const { width, height } = this.cameras.main;
    const gridSize = 2 + Math.min(this.level, 3); // 3x3, 4x4, 5x5
    const types = ['gravestone1', 'gravestone2', 'gravestone3'];
    const tileSize = 80;
    const startX = width/4 - (gridSize * tileSize)/2;
    const startY = height/2 - (gridSize * tileSize)/2;

    // Generate target pattern
    this.target = [];
    for (let i = 0; i < gridSize * gridSize; i++) {
      this.target.push(types[i % types.length]);
    }
    Phaser.Utils.Array.Shuffle(this.target);

    // Display target pattern (right side)
    this.add.text(width * 0.75, startY - 50, 'TARGET:', { fontSize: '24px', color: '#ffcc00' }).setOrigin(0.5);
    this.target.forEach((type, i) => {
      const x = width * 0.75 - (gridSize * tileSize)/2 + (i % gridSize) * tileSize + tileSize/2;
      const y = startY + Math.floor(i / gridSize) * tileSize + tileSize/2;
      this.add.image(x, y, type).setDisplaySize(64,64).setAlpha(0.9);
    });

    // Create shuffled puzzle grid (left side)
    this.grid = [...this.target];
    for (let i = 0; i < 20 + this.level * 5; i++) {
      const a = Phaser.Math.Between(0, this.grid.length - 1);
      const b = Phaser.Math.Between(0, this.grid.length - 1);
      [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    }

    this.add.text(width * 0.25, startY - 50, 'YOUR GRID:', { fontSize: '24px', color: '#00cc00' }).setOrigin(0.5);
    if (this.grid.every((value, i) => value === this.target[i])) {
      const other = this.grid.findIndex(value => value !== this.grid[0]);
      [this.grid[other], this.grid[0]] = [this.grid[0], this.grid[other]];
    }
    this.tiles = [];
    this.grid.forEach((type, i) => {
      const x = startX + (i % gridSize) * tileSize + tileSize/2;
      const y = startY + Math.floor(i / gridSize) * tileSize + tileSize/2;
      this.add.rectangle(x, y, 76, 76, 0x413363).setStrokeStyle(2, 0x826eb0);
      const tile = this.add.image(x, y, type).setDisplaySize(64,64).setInteractive({ useHandCursor: true });
      tile.setData('index', i);
      tile.on('pointerdown', () => this.selectTile(tile));
      tile.on('pointerover', () => { if (!this.solved) tile.setDisplaySize(74,74); });
      tile.on('pointerout', () => { if (!this.solved && tile !== this.selected) tile.setDisplaySize(64,64); });
      this.tiles.push(tile);
    });
  }

  selectTile(tile) {
    if (this.solved) return;

    if (!this.selected) {
      this.selected = tile;
      tile.setTint(0x00ff00);
      tile.setDisplaySize(74,74);
    } else if (this.selected === tile) {
      this.selected.clearTint();
      this.selected.setDisplaySize(64,64);
      this.selected = null;
    } else {
      // Swap tiles
      const idx1 = this.selected.getData('index');
      const idx2 = tile.getData('index');

      // Swap in grid
      [this.grid[idx1], this.grid[idx2]] = [this.grid[idx2], this.grid[idx1]];

      // Swap textures
      const tex1 = this.selected.texture.key;
      const tex2 = tile.texture.key;
      this.selected.setTexture(tex2).setDisplaySize(64,64);
      tile.setTexture(tex1).setDisplaySize(64,64);

      this.selected.clearTint();
      this.selected.setDisplaySize(64,64);
      this.selected = null;

      this.moves++;
      this.movesText.setText(`Moves: ${this.moves}`);

      this.checkWin();
    }
  }

  checkWin() {
    const won = this.grid.every((type, i) => type === this.target[i]);
    if (won) {
      this.solved = true;
      this.tiles.forEach(t => t.setTint(0x00ff00));

      const best = localStorage.getItem('puzzleBestLevel') || 0;
      if (this.level > best) localStorage.setItem('puzzleBestLevel', this.level);

      const { width, height } = this.cameras.main;
      this.add.text(width/2, height - 100, 'SOLVED!', { fontSize: '48px', fontFamily: 'Arial Black', color: '#00ff00', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);

      const nextBtn = this.add.text(width/2, height - 40, this.level===12?'[ ALL 12 CLEARED • MENU ]':'[ NEXT LEVEL ]', { fontSize: '28px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      nextBtn.on('pointerdown', () => this.nextLevel());
    }
  }

  nextLevel() {
    if(this.level===12){this.scene.start('MenuScene');return}
    this.level++;
    this.moves = 0;
    this.selected = null;
    this.solved = false;
    this.scene.restart({level: this.level});
  }
}
