export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init() {
    this.coins = 100;
    this.lives = 20;
    this.wave = 0;
    this.waveActive = false;
    this.selectedTower = null;
    this.towerCosts = { cross: 25, pillar: 40, fire: 60, lantern: 50, altar: 75 };
    this.pending = 0;
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
  }

  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x2d1b4e, 0x2d1b4e, 1).fillRect(0, 0, width, height);

    this.waypoints = [
      { x: -50, y: height/2 }, { x: 200, y: height/2 }, { x: 200, y: 150 },
      { x: 500, y: 150 }, { x: 500, y: height - 150 }, { x: 800, y: height - 150 },
      { x: 800, y: height/2 }, { x: width - 100, y: height/2 }
    ];

    const g = this.add.graphics();
    g.lineStyle(40, 0x3d3d3d, 1);
    g.beginPath();
    g.moveTo(this.waypoints[0].x, this.waypoints[0].y);
    this.waypoints.forEach(wp => g.lineTo(wp.x, wp.y));
    g.strokePath();

    this.base = this.add.image(width - 80, height/2, 'crypt').setScale(0.9);
    this.createUI();
    this.createPlacementZones();

    this.startWaveBtn = this.add.text(width/2, height - 40, '[ START WAVE ]', { fontSize: '28px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.startWaveBtn.on('pointerdown', () => this.startWave());

    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  createPlacementZones() {
    const positions = [
      {x:100,y:300},{x:100,y:450},{x:300,y:280},{x:300,y:50},{x:400,y:400},{x:400,y:550},
      {x:600,y:50},{x:600,y:280},{x:700,y:400},{x:700,y:550},{x:900,y:200},{x:900,y:500},{x:1000,y:350}
    ];
    positions.forEach(pos => {
      const zone = this.add.circle(pos.x, pos.y, 30, 0x7162af, 0.55).setStrokeStyle(2, 0xafa4ff).setInteractive({ useHandCursor: true });
      zone.setData('hasTower', false);
      zone.on('pointerdown', () => this.onZoneClick(zone));
      zone.on('pointerover', () => { if (!zone.getData('hasTower')) zone.setFillStyle(0x00ff00, 0.3); });
      zone.on('pointerout', () => zone.setFillStyle(0x444444, 0.3));
    });
  }

  createUI() {
    const { width } = this.cameras.main;
    this.coinsText = this.add.text(20, 20, `Coins: ${this.coins}`, { fontSize: '24px', color: '#ffcc00' });
    this.livesText = this.add.text(20, 55, `Lives: ${this.lives}`, { fontSize: '24px', color: '#ff6666' });
    this.waveText = this.add.text(width/2, 20, `Wave: ${this.wave}`, { fontSize: '28px', color: '#fff' }).setOrigin(0.5, 0);

    const towerTypes = [{key:'cross',cost:25},{key:'pillar',cost:40},{key:'fire',cost:60},{key:'lantern',cost:50},{key:'altar',cost:75}];
    this.towerButtons = [];
    towerTypes.forEach((t, i) => {
      const y = 100 + i * 55;
      const btn = this.add.image(width - 240, y, t.key).setDisplaySize(48,48).setInteractive({ useHandCursor: true });
      this.add.text(width - 200, y, `${t.key} ($${t.cost})`, { fontSize: '21px', color: '#fff' }).setOrigin(0, 0.5);
      btn.on('pointerdown', () => { this.selectedTower = t.key; this.towerButtons.forEach(b => b.clearTint()); btn.setTint(0x00ff00); });
      this.towerButtons.push(btn);
    });
  }

  onZoneClick(zone) {
    if (zone.getData('hasTower') || !this.selectedTower || this.coins < this.towerCosts[this.selectedTower]) return;
    this.coins -= this.towerCosts[this.selectedTower];
    this.coinsText.setText(`Coins: ${this.coins}`);
    zone.setData('hasTower', true).setVisible(false);
    const tower = this.add.image(zone.x, zone.y, this.selectedTower).setDisplaySize(62,62);
    tower.setData('type', this.selectedTower);
    tower.setData('lastFired', 0);
    const [range, damage, rate] = {
      cross: [150, 1, 800], pillar: [215, 2, 1250], fire: [135, 1, 300],
      lantern: [250, 1, 550], altar: [180, 3, 900]
    }[this.selectedTower];
    tower.setData('range', range);
    tower.setData('damage', damage);
    tower.setData('fireRate', rate);
    this.towers.push(tower);
  }

  startWave() {
    if (this.waveActive || this.lives<=0) return;
    this.waveActive = true;
    this.wave++;
    this.waveText.setText(`Wave: ${this.wave}`);
    this.startWaveBtn.setVisible(false);

    const count = 5 + this.wave * 2;
    this.pending = count;
    const types = this.wave < 3 ? ['zombie'] : this.wave < 5 ? ['zombie','skeleton'] : ['zombie','skeleton','ghost'];
    for (let i = 0; i < count; i++) this.time.delayedCall(i * 1000, () => this.spawnEnemy(Phaser.Math.RND.pick(types)));
  }

  spawnEnemy(type) {
    if (this.lives <= 0) return;
    this.pending--;
    const enemy = this.add.image(this.waypoints[0].x, this.waypoints[0].y, type).setDisplaySize(52,58);
    enemy.setData('type', type);
    enemy.setData('health', type === 'ghost' ? 3 : type === 'skeleton' ? 2 : 1);
    enemy.setData('maxHealth', enemy.getData('health'));
    enemy.setData('speed', type === 'ghost' ? 1.5 : 1);
    enemy.setData('waypoint', 1);
    enemy.setData('reward', type === 'ghost' ? 15 : 10);
    if (type === 'ghost') enemy.setAlpha(0.6);
    const hpBar = this.add.graphics();
    enemy.setData('hpBar', hpBar);
    this.enemies.push(enemy);
  }

  update(time, delta) {
    if (this.lives <= 0) return;
    const step = Math.min(50, delta) * 0.06;
    [...this.enemies].reverse().forEach(enemy => {
      if (this.lives <= 0) return;
      const idx = this.enemies.indexOf(enemy);
      const wp = enemy.getData('waypoint');
      if (wp >= this.waypoints.length) { this.enemyReachBase(enemy, idx); return; }
      const target = this.waypoints[wp];
      const speed = enemy.getData('speed') * 1.5 * step;
      const dx = target.x - enemy.x, dy = target.y - enemy.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist <= Math.max(5, speed)) enemy.setData('waypoint', wp + 1);
      else { enemy.x += (dx/dist) * speed; enemy.y += (dy/dist) * speed; }
      const hpBar = enemy.getData('hpBar');
      hpBar.clear().fillStyle(0x00ff00, 1).fillRect(enemy.x - 20, enemy.y - 40, 40 * (enemy.getData('health') / enemy.getData('maxHealth')), 5);
    });

    this.towers.forEach(tower => {
      if (time < tower.getData('lastFired') + tower.getData('fireRate')) return;
      const range = tower.getData('range');
      const target = this.enemies.find(e => Math.hypot(e.x - tower.x, e.y - tower.y) < range);
      if (target) { tower.setData('lastFired', time); this.shoot(tower, target); }
    });

    this.projectiles = this.projectiles.filter(proj => {
      const target = proj.getData('target');
      if (!target || !this.enemies.includes(target)) { proj.destroy(); return false; }
      const dx = target.x - proj.x, dy = target.y - proj.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist <= Math.max(10, 8 * step)) { this.hitEnemy(target, proj.getData('damage')); proj.destroy(); return false; }
      proj.x += (dx/dist) * 8 * step; proj.y += (dy/dist) * 8 * step;
      return true;
    });

    if (this.waveActive && !this.pending && this.enemies.length === 0) {
      this.waveActive = false;
      this.startWaveBtn.setVisible(true);
      this.coins += 20 + this.wave * 5;
      this.coinsText.setText(`Coins: ${this.coins}`);
    }
  }

  shoot(tower, target) {
    const proj = this.add.circle(tower.x, tower.y, 5, 0xffff00);
    proj.setData('target', target);
    proj.setData('damage', tower.getData('damage'));
    this.projectiles.push(proj);
  }

  hitEnemy(enemy, damage) {
    enemy.setData('health', enemy.getData('health') - damage);
    if (enemy.getData('health') <= 0) {
      this.coins += enemy.getData('reward');
      this.coinsText.setText(`Coins: ${this.coins}`);
      enemy.getData('hpBar').destroy();
      this.enemies.splice(this.enemies.indexOf(enemy), 1);
      enemy.destroy();
    }
  }

  enemyReachBase(enemy, idx) {
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    enemy.getData('hpBar').destroy();
    this.enemies.splice(idx, 1);
    enemy.destroy();
    if (this.lives === 0) this.gameOver();
  }

  gameOver() {
    const best = localStorage.getItem('defenseHighWave') || 0;
    if (this.wave > best) localStorage.setItem('defenseHighWave', this.wave);
    this.time.delayedCall(500, () => this.scene.start('GameOverScene', { wave: this.wave, newRecord: this.wave > best }));
  }
}
