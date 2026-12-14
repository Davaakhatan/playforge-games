export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init() {
    this.money = 500; this.reputation = 50; this.day = 1;
    this.selectedItem = null; this.placements = []; this.visitors = [];
    this.earned = 0; this.income = 0; this.costs = 0;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Ground
    this.add.graphics().fillStyle(0x2d3d2d, 1).fillRect(0, 0, width, height);
    this.add.graphics().fillStyle(0x1a2a1a, 1).fillRect(0, height - 80, width, 80);

    // Grid overlay
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x3a4a3a, 0.3);
    for (let x = 0; x < width; x += 64) grid.lineBetween(x, 0, x, height - 80);
    for (let y = 0; y < height - 80; y += 64) grid.lineBetween(0, y, width, y);

    this.createUI();
    this.createShop();

    // Click to place
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < 128 || pointer.y > height - 120 || pointer.x > width - 200) return;
      this.placeItem(pointer.x, pointer.y);
    });

    // Day timer
    this.time.addEvent({ delay: 10000, callback: () => this.nextDay(), loop: true });

    // Spawn visitors
    this.time.addEvent({ delay: 3000, callback: () => this.spawnVisitor(), loop: true });

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createUI() {
    const { width } = this.cameras.main;
    this.moneyText = this.add.text(20, 20, `Money: $${this.money}`, { fontSize: '24px', color: '#cccc00' });
    this.repText = this.add.text(20, 55, `Reputation: ${this.reputation}`, { fontSize: '20px', color: '#88ff88' });
    this.dayText = this.add.text(width/2, 20, `Day ${this.day}`, { fontSize: '28px', color: '#fff' }).setOrigin(0.5, 0);
    this.incomeText = this.add.text(width - 220, 20, `Income: $${this.income}/day`, { fontSize: '18px', color: '#88ff88' });
    this.costsText = this.add.text(width - 220, 45, `Costs: $${this.costs}/day`, { fontSize: '18px', color: '#ff8888' });
  }

  createShop() {
    const { width, height } = this.cameras.main;
    const shopY = height - 60;

    this.add.graphics().fillStyle(0x222222, 0.9).fillRect(0, height - 100, width, 100);
    this.add.text(20, height - 90, 'SHOP:', { fontSize: '18px', color: '#888' });

    const items = [
      { key: 'gravestone1', name: 'Basic Grave', cost: 50, income: 5 },
      { key: 'gravestone2', name: 'Round Grave', cost: 80, income: 8 },
      { key: 'gravestone3', name: 'Fancy Grave', cost: 150, income: 15 },
      { key: 'crypt', name: 'Crypt', cost: 300, income: 30 },
      { key: 'bench', name: 'Bench', cost: 40, income: 2, rep: 5 },
      { key: 'lantern', name: 'Lantern', cost: 60, income: 3, rep: 8 },
      { key: 'tree', name: 'Tree', cost: 30, income: 1, rep: 10 },
      { key: 'pumpkin', name: 'Pumpkin', cost: 25, income: 2, rep: 3 },
    ];

    this.shopButtons = [];
    items.forEach((item, i) => {
      const x = 100 + i * 140;
      const btn = this.add.image(x, shopY, item.key).setDisplaySize(46,46).setInteractive({ useHandCursor: true });
      const label = this.add.text(x, shopY + 34, `$${item.cost}`, { fontSize: '18px', color: '#ccc' }).setOrigin(0.5);

      btn.setData('item', item);
      btn.on('pointerdown', () => this.selectItem(btn, item));
      btn.on('pointerover', () => btn.setDisplaySize(54,54).setTint(0x00ff00));
      btn.on('pointerout', () => { if (this.selectedItem !== item) btn.setDisplaySize(46,46).clearTint(); });
      this.shopButtons.push(btn);
    });

    this.selectedText = this.add.text(width - 100, shopY, 'Select item', { fontSize: '16px', color: '#888' }).setOrigin(0.5);
  }

  selectItem(btn, item) {
    this.selectedItem = item;
    this.selectedText.setText(`${item.name}`);
    this.shopButtons.forEach(b => b.setDisplaySize(46,46).clearTint());
    btn.setDisplaySize(54,54).setTint(0x00ff00);
  }

  placeItem(x, y) {
    if (!this.selectedItem) return;
    if(this.money<this.selectedItem.cost){this.selectedText.setText('Need $'+this.selectedItem.cost);return}
    this.selectedText.setText(this.selectedItem.name);

    // Snap to grid
    const gridX = Math.floor(x / 64) * 64 + 32;
    const gridY = Math.floor(y / 64) * 64 + 32;

    // Check if spot taken
    if (this.placements.some(p => p.x === gridX && p.y === gridY)) return;

    this.money -= this.selectedItem.cost;
    this.moneyText.setText(`Money: $${this.money}`);

    const placed = this.add.image(gridX, gridY, this.selectedItem.key).setDisplaySize(54,54);
    placed.setData('income', this.selectedItem.income);
    placed.setData('rep', this.selectedItem.rep || 0);
    this.placements.push({ x: gridX, y: gridY, item: placed });

    // Update income/rep
    this.income += this.selectedItem.income;
    this.reputation += this.selectedItem.rep || 0;
    this.incomeText.setText(`Income: $${this.income}/day`);
    this.repText.setText(`Reputation: ${this.reputation}`);
  }

  spawnVisitor() {
    if (this.placements.length === 0) return;
    const { height } = this.cameras.main;

    const visitor = this.add.circle(0, Phaser.Math.Between(100, height - 150), 8, 0x8888ff);
    visitor.setData('target', Phaser.Math.RND.pick(this.placements));
    visitor.setData('spending', Math.floor(this.reputation / 10) + Phaser.Math.Between(5, 20));
    this.visitors.push(visitor);
  }

  update(time, delta) {
    const { width } = this.cameras.main;

    // Move visitors
    this.visitors = this.visitors.filter(v => {
      const target = v.getData('target');
      if (!target) { v.destroy(); return false; }

      const dx = target.x - v.x;
      const dy = target.y - v.y;
      const dist = Math.sqrt(dx*dx + dy*dy);

      if (dist < 10) {
        // Arrived - spend money and leave
        const spending = v.getData('spending');
        this.money += spending; this.earned+=spending;
        this.moneyText.setText(`Money: $${this.money}`);

        // Leave
        this.tweens.add({ targets: v, x: width + 50, duration: 2000, onComplete: () => v.destroy() });
        return false;
      }

      v.x += (dx / dist) * 90 * delta / 1000;
      v.y += (dy / dist) * 90 * delta / 1000;
      return true;
    });
  }

  nextDay() {
    this.day++;
    this.dayText.setText(`Day ${this.day}`);

    // Collect income, pay costs
    this.money += this.income;
    this.earned += this.income;
    this.costs = Math.floor(this.placements.length * 2);
    this.money -= this.costs;

    this.moneyText.setText(`Money: $${this.money}`);
    this.costsText.setText(`Costs: $${this.costs}/day`);

    // Check game over
    if (this.money < 0) {
      const best = localStorage.getItem('tycoonBestMoney') || 0;
      const total = this.earned;
      if (total > best) localStorage.setItem('tycoonBestMoney', total);
      this.scene.start('GameOverScene', { day: this.day, money: total });
    }
  }
}
