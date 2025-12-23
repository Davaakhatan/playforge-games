import Phaser from 'phaser';
import { soundManager } from '../utils/SoundManager.js';

export default class ShopScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ShopScene' });
  }

  init(data) {
    this.playerData = data.playerData || {
      score: 0,
      lives: 3,
      wave: 1,
      weapon: 'laser',
      weaponLevel: 1,
      speedLevel: 1,
      shieldLevel: 0,
      coins: 0,
      bombs: 0
    };
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a0a1a);

    // Animated stars
    this.stars = [];
    for (let i = 0; i < 50; i++) {
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star'
      );
      star.setAlpha(Phaser.Math.FloatBetween(0.3, 0.8));
      star.speed = Phaser.Math.FloatBetween(0.3, 1);
      this.stars.push(star);
    }

    // Title
    const title = this.add.text(width / 2, 50, 'UPGRADE SHOP', {
      fontSize: '48px',
      fontFamily: 'Arial Black',
      color: '#00ffaa',
      stroke: '#004422',
      strokeThickness: 6
    });
    title.setOrigin(0.5);

    // Wave completed text
    const waveText = this.add.text(width / 2, 95, `Wave ${this.playerData.wave - 1} Complete!`, {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#ffff00'
    });
    waveText.setOrigin(0.5);

    // Instructions
    const instructionText = this.add.text(width / 2, 125, 'Click on upgrades to buy them with coins!', {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#aaaaaa'
    });
    instructionText.setOrigin(0.5);

    // Coins display with icon
    this.coinsText = this.add.text(width / 2, 160, `COINS: ${this.playerData.coins}`, {
      fontSize: '32px',
      fontFamily: 'Arial Black',
      color: '#ffd700'
    });
    this.coinsText.setOrigin(0.5);

    // Current weapon display
    const weaponInfo = this.add.text(width / 2, 195, `Current Weapon: ${this.playerData.weapon.toUpperCase()} (Lv.${this.playerData.weaponLevel})`, {
      fontSize: '16px',
      fontFamily: 'Arial',
      color: '#00ffff'
    });
    weaponInfo.setOrigin(0.5);

    // Upgrade options
    this.createUpgradeOptions();

    // Continue button
    const continueBtn = this.add.text(width / 2, height - 80, '[ CONTINUE TO NEXT WAVE ]', {
      fontSize: '28px',
      fontFamily: 'Arial',
      color: '#00ff00'
    });
    continueBtn.setOrigin(0.5);
    continueBtn.setInteractive({ useHandCursor: true });

    continueBtn.on('pointerover', () => {
      continueBtn.setColor('#ffff00');
      continueBtn.setScale(1.1);
    });

    continueBtn.on('pointerout', () => {
      continueBtn.setColor('#00ff00');
      continueBtn.setScale(1);
    });

    continueBtn.on('pointerdown', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: this.playerData });
    });

    // Keyboard shortcut
    this.input.keyboard.once('keydown-ENTER', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: this.playerData });
    });

    this.input.keyboard.once('keydown-SPACE', () => {
      soundManager.playMenuSelect();
      this.scene.start('GameScene', { playerData: this.playerData });
    });
  }

  createUpgradeOptions() {
    const { width } = this.cameras.main;
    const startY = 240;
    const spacing = 80;

    const upgrades = [
      {
        name: 'Weapon: Spread Shot',
        key: 'weapon',
        value: 'spread',
        cost: 500,
        description: 'Fire 3 bullets in a spread pattern',
        condition: () => this.playerData.weapon !== 'spread' && this.playerData.weapon !== 'beam' && this.playerData.weapon !== 'missile'
      },
      {
        name: 'Weapon: Laser Beam',
        key: 'weapon',
        value: 'beam',
        cost: 800,
        description: 'Continuous laser beam with piercing',
        condition: () => this.playerData.weapon !== 'beam' && this.playerData.weapon !== 'missile'
      },
      {
        name: 'Weapon: Homing Missiles',
        key: 'weapon',
        value: 'missile',
        cost: 1200,
        description: 'Fire homing missiles that track enemies',
        condition: () => this.playerData.weapon !== 'missile' && this.playerData.weapon !== 'plasma'
      },
      {
        name: 'Weapon: Plasma Cannon',
        key: 'weapon',
        value: 'plasma',
        cost: 1500,
        description: 'Piercing plasma that goes through enemies',
        condition: () => this.playerData.weapon !== 'plasma'
      },
      {
        name: 'Weapon Power +1',
        key: 'weaponLevel',
        cost: 300,
        increment: 1,
        maxLevel: 5,
        description: 'Increase weapon damage',
        condition: () => this.playerData.weaponLevel < 5
      },
      {
        name: 'Speed +1',
        key: 'speedLevel',
        cost: 250,
        increment: 1,
        maxLevel: 5,
        description: 'Increase ship movement speed',
        condition: () => this.playerData.speedLevel < 5
      },
      {
        name: 'Shield Upgrade',
        key: 'shieldLevel',
        cost: 400,
        increment: 1,
        maxLevel: 3,
        description: 'Longer shield duration',
        condition: () => this.playerData.shieldLevel < 3
      },
      {
        name: 'Extra Life',
        key: 'lives',
        cost: 600,
        increment: 1,
        maxLevel: 5,
        description: 'Gain an extra life',
        condition: () => this.playerData.lives < 5
      },
      {
        name: 'Buy Bomb',
        key: 'bombs',
        cost: 350,
        increment: 1,
        maxLevel: 9,
        description: 'Screen-clearing bomb (Press B to use)',
        condition: () => this.playerData.bombs < 9
      },
      {
        name: 'Start Shield',
        key: 'startWithShield',
        value: true,
        cost: 200,
        description: 'Begin next wave with shield active',
        condition: () => !this.playerData.startWithShield
      },
      {
        name: 'Bomb Pack (x3)',
        key: 'bombs',
        cost: 900,
        increment: 3,
        maxLevel: 9,
        description: '3 bombs at discounted price',
        condition: () => this.playerData.bombs <= 6
      }
    ];

    upgrades.forEach((upgrade, index) => {
      if (!upgrade.condition()) return;

      const y = startY + (index * spacing);
      if (y > 580) return; // Don't go past the continue button

      const canAfford = this.playerData.coins >= upgrade.cost;

      // Background box
      const box = this.add.rectangle(width / 2, y, 500, 75, canAfford ? 0x1a2a3a : 0x1a1a2a, 0.8);
      box.setStrokeStyle(2, canAfford ? 0x00aaff : 0x444466);

      // Upgrade name
      const nameText = this.add.text(width / 2 - 220, y - 20, upgrade.name, {
        fontSize: '20px',
        fontFamily: 'Arial',
        color: canAfford ? '#ffffff' : '#666666'
      });

      // Description
      const descText = this.add.text(width / 2 - 220, y + 5, upgrade.description, {
        fontSize: '14px',
        fontFamily: 'Arial',
        color: '#888888'
      });

      // Cost
      const costText = this.add.text(width / 2 + 150, y, `${upgrade.cost}`, {
        fontSize: '22px',
        fontFamily: 'Arial',
        color: canAfford ? '#ffd700' : '#664400'
      });
      costText.setOrigin(0.5);

      // Current level indicator for leveled upgrades
      if (upgrade.maxLevel) {
        const currentLevel = this.playerData[upgrade.key];
        const levelText = this.add.text(width / 2 + 220, y, `Lv.${currentLevel}/${upgrade.maxLevel}`, {
          fontSize: '16px',
          fontFamily: 'Arial',
          color: '#aaaaaa'
        });
        levelText.setOrigin(0.5);
      }

      if (canAfford) {
        box.setInteractive({ useHandCursor: true });

        box.on('pointerover', () => {
          box.setFillStyle(0x2a3a4a);
        });

        box.on('pointerout', () => {
          box.setFillStyle(0x1a2a3a);
        });

        box.on('pointerdown', () => {
          this.purchaseUpgrade(upgrade);
        });
      }
    });
  }

  purchaseUpgrade(upgrade) {
    if (this.playerData.coins < upgrade.cost) return;

    this.playerData.coins -= upgrade.cost;
    soundManager.playPurchase();

    if (upgrade.value) {
      // Weapon swap
      this.playerData[upgrade.key] = upgrade.value;
    } else if (upgrade.increment) {
      // Level increment
      this.playerData[upgrade.key] += upgrade.increment;
    }

    // Refresh the scene
    this.scene.restart({ playerData: this.playerData });
  }

  update() {
    const { height, width } = this.cameras.main;
    this.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > height) {
        star.y = 0;
        star.x = Phaser.Math.Between(0, width);
      }
    });
  }
}
