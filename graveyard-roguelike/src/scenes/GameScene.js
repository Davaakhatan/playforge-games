export default class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  init(data = {}) {
    this.readyAt=0; this.depth = data.depth || 1; this.hp = data.hp ?? 100; this.maxHp = 100;
    this.attack = 10 + Math.floor(this.depth / 3) * 2; this.gold = data.gold ?? 0;
    this.roomCleared = false; this.enemies = []; this.isInvincible = false;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.add.graphics().fillStyle(0x1a1a2e, 1).fillRect(0, 0, width, height);
    this.generateRoom();
    this.player = this.physics.add.sprite(width/2, height/2, 'keeper').setDisplaySize(56,64).setCollideWorldBounds(true).setDepth(10);
    this.player.body.setSize(this.player.width * 0.8, this.player.height * 0.9);
    this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D', attack: 'SPACE' });
    this.createUI();
    this.spawnEnemies();
    this.physics.add.overlap(this.player, this.enemies, this.playerHit, null, this);
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }

  generateRoom() {
    const { width, height } = this.cameras.main;
    const g = this.add.graphics();
    g.fillStyle(0x2d2d2d, 1).fillRect(100, 100, width - 200, height - 200);
    g.lineStyle(20, 0x4a4a4a, 1).strokeRect(100, 100, width - 200, height - 200);
    for (let i = 0; i < 5; i++) {
      this.add.image(Phaser.Math.Between(150, width-150), Phaser.Math.Between(150, height-150), 'candle').setScale(0.4).setAlpha(0.5);
    }
  }

  spawnEnemies() {
    const { width, height } = this.cameras.main;
    const count = Math.min(18, 2 + this.depth);
    const types = this.depth < 3 ? ['zombie'] : this.depth < 5 ? ['zombie','skeleton'] : ['zombie','skeleton','ghost'];
    for (let i = 0; i < count; i++) {
      const type = Phaser.Math.RND.pick(types);
      const enemy = this.physics.add.sprite(Phaser.Math.Between(150, width-150), Phaser.Math.Between(150, height-150), type).setScale(1);
      enemy.setDisplaySize(48,56);
      enemy.body.setSize(enemy.width * 0.8, enemy.height * 0.9);
      enemy.setData('type', type);
      enemy.setData('hp', type === 'ghost' ? 20 : type === 'skeleton' ? 30 : 20);
      enemy.setData('damage', 10 + this.depth * 2);
      if (type === 'ghost') enemy.setAlpha(0.7);
      if (Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y) < 160) enemy.x = 160;
      this.enemies.push(enemy);
    }
    this.physics.add.collider(this.enemies, this.enemies);
  }

  createUI() {
    this.hpText = this.add.text(20, 20, `HP: ${this.hp}/${this.maxHp}`, { fontSize: '24px', color: '#ff6666' }).setDepth(100);
    this.depthText = this.add.text(20, 55, `Depth: ${this.depth}`, { fontSize: '24px', color: '#cc00cc' }).setDepth(100);
    this.goldText = this.add.text(this.cameras.main.width - 20, 20, `Gold: ${this.gold}`, { fontSize: '24px', color: '#ffcc00' }).setOrigin(1, 0).setDepth(100);
  }

  update() {
    if(this.hp<=0)return;
    const speed = 200;
    this.player.setVelocity(0);
    if (this.wasd.left.isDown) { this.player.setVelocityX(-speed); this.player.setFlipX(true); }
    else if (this.wasd.right.isDown) { this.player.setVelocityX(speed); this.player.setFlipX(false); }
    if (this.wasd.up.isDown) this.player.setVelocityY(-speed);
    else if (this.wasd.down.isDown) this.player.setVelocityY(speed);

    this.player.body.velocity.limit(speed);
    if (this.wasd.attack.isDown && this.time.now >= (this.readyAt||0)) {
      this.readyAt=this.time.now+280;
      this.attackEnemies();
    }

    this.enemies.forEach(e => {
      this.physics.moveToObject(e, this.player, Math.min(150,50 + this.depth * 5));
      e.setFlipX(e.x > this.player.x);
    });

    if (this.enemies.length === 0 && !this.roomCleared) {
      this.roomCleared = true;
      this.showNextRoomButton();
    }
  }

  attackEnemies() {
    const range = 105;
    const ring=this.add.circle(this.player.x,this.player.y,range,0x71f7d1,0.12).setStrokeStyle(3,0x71f7d1);
    this.tweens.add({targets:ring,alpha:0,duration:220,onComplete:()=>ring.destroy()});
    [...this.enemies].forEach(e => {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < range) {
        let hp = e.getData('hp') - this.attack;
        e.setData('hp', hp);
        e.setTint(0xffffff);
        this.time.delayedCall(100, () => e.clearTint());
        if (hp <= 0) {
          this.gold += 10;
          this.goldText.setText(`Gold: ${this.gold}`);
          this.tweens.add({ targets: e, alpha: 0, scale: 0.5, duration: 200, onComplete: () => e.destroy() });
          e.body.enable = false;
          this.enemies.splice(this.enemies.indexOf(e), 1);
        }
      }
    });
  }

  playerHit(player, enemy) {
    if (this.isInvincible || this.hp <= 0 || !enemy.body.enable) return;
    this.isInvincible = true;
    this.hp -= enemy.getData('damage');
    this.hpText.setText(`HP: ${this.hp}/${this.maxHp}`);
    this.cameras.main.shake(100, 0.01);
    player.setTint(0xff0000);
    this.time.delayedCall(500, () => { player.clearTint(); this.isInvincible = false; });
    if (this.hp <= 0) this.gameOver();
  }

  showNextRoomButton() {
    const { width, height } = this.cameras.main;
    const btn = this.add.text(width/2, height - 80, '[ NEXT ROOM ]', { fontSize: '32px', color: '#00ff00' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);
    btn.on('pointerover', () => btn.setColor('#fff').setScale(1.1));
    btn.on('pointerout', () => btn.setColor('#00ff00').setScale(1));
    btn.on('pointerdown', () => this.nextRoom());

    // Heal option
    if (this.gold >= 20) {
      const heal = this.add.text(width/2, height - 130, `[ HEAL 25HP - 20G ]`, { fontSize: '24px', color: '#ff6666' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(100);
      heal.on('pointerdown', () => {
        this.gold -= 20; this.hp = Math.min(this.maxHp, this.hp + 25);
        this.hpText.setText(`HP: ${this.hp}/${this.maxHp}`);
        this.goldText.setText(`Gold: ${this.gold}`);
        heal.destroy();
      });
    }
  }

  nextRoom() {
    this.depth++;
    const best = localStorage.getItem('roguelikeBest') || 0;
    if (this.depth > best) localStorage.setItem('roguelikeBest', this.depth);
    this.scene.restart({depth: this.depth, hp: this.hp, gold: this.gold});
  }

  gameOver() {
    const best = localStorage.getItem('roguelikeBest') || 0;
    if (this.depth > best) localStorage.setItem('roguelikeBest', this.depth);
    this.time.delayedCall(500, () => this.scene.start('GameOverScene', { depth: this.depth, gold: this.gold, newRecord: this.depth > best }));
  }
}
