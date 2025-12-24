export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data) {
    this.escaped = data.escaped || false;
    this.caughtBy = data.caughtBy || 'unknown';
    this.sanity = data.sanity || 0;
    this.notesCollected = data.notesCollected || 0;
    this.totalNotes = data.totalNotes || 5;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    if (this.escaped) {
      // Sunrise gradient for escape
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x4a3a5e, 0x6a4a3e, 1);
      bg.fillRect(0, 0, width, height);
    } else {
      // Dark red for death
      const bg = this.add.graphics();
      bg.fillGradientStyle(0x0a0000, 0x0a0000, 0x200000, 0x200000, 1);
      bg.fillRect(0, 0, width, height);
    }

    if (this.escaped) {
      // ESCAPED!
      const title = this.add.text(width / 2, 100, 'YOU ESCAPED!', {
        fontSize: '64px',
        fontFamily: 'Arial Black',
        color: '#ffcc44',
        stroke: '#000000',
        strokeThickness: 6
      }).setOrigin(0.5);

      this.tweens.add({
        targets: title,
        scale: { from: 1, to: 1.05 },
        duration: 1000,
        yoyo: true,
        repeat: -1
      });

      this.add.text(width / 2, 180, 'The dawn breaks... you survived the night.', {
        fontSize: '20px',
        fontFamily: 'Arial',
        color: '#aa8844',
        fontStyle: 'italic'
      }).setOrigin(0.5);

      // Stats
      this.add.text(width / 2, 280, `Sanity Remaining: ${this.sanity}%`, {
        fontSize: '28px',
        color: this.sanity > 50 ? '#44aa44' : (this.sanity > 25 ? '#aaaa44' : '#aa4444')
      }).setOrigin(0.5);

      this.add.text(width / 2, 330, `Notes Collected: ${this.notesCollected}/${this.totalNotes}`, {
        fontSize: '24px',
        color: this.notesCollected === this.totalNotes ? '#ffcc44' : '#888888'
      }).setOrigin(0.5);

      if (this.notesCollected === this.totalNotes) {
        this.add.text(width / 2, 380, 'You uncovered the full story!', {
          fontSize: '18px',
          color: '#ffaa00',
          fontStyle: 'italic'
        }).setOrigin(0.5);
      }

    } else {
      // DEATH
      let deathTitle = 'YOU DIED';
      let deathMessage = 'The graveyard claims another soul...';

      if (this.caughtBy === 'ghost') {
        deathTitle = 'TAKEN BY THE GHOST';
        deathMessage = 'It passed right through you... taking your soul with it.';
      } else if (this.caughtBy === 'vampire') {
        deathTitle = 'CAUGHT BY THE VAMPIRE';
        deathMessage = 'So fast... you never stood a chance.';
      } else if (this.caughtBy === 'zombie') {
        deathTitle = 'DEVOURED BY ZOMBIE';
        deathMessage = 'Slow but relentless... it finally caught you.';
      } else if (this.caughtBy === 'insanity') {
        deathTitle = 'LOST TO MADNESS';
        deathMessage = 'Your mind could not handle the horrors...';
      }

      const title = this.add.text(width / 2, 100, deathTitle, {
        fontSize: '52px',
        fontFamily: 'Arial Black',
        color: '#880000',
        stroke: '#000000',
        strokeThickness: 6
      }).setOrigin(0.5);

      // Flicker effect for death
      this.tweens.add({
        targets: title,
        alpha: { from: 1, to: 0.5 },
        duration: 100,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          this.tweens.add({
            targets: title,
            alpha: { from: 1, to: 0.8 },
            duration: 2000,
            yoyo: true,
            repeat: -1
          });
        }
      });

      this.add.text(width / 2, 180, deathMessage, {
        fontSize: '18px',
        fontFamily: 'Arial',
        color: '#664444',
        fontStyle: 'italic'
      }).setOrigin(0.5);

      // Stats
      this.add.text(width / 2, 280, `Notes Found: ${this.notesCollected}/${this.totalNotes}`, {
        fontSize: '22px',
        color: '#555555'
      }).setOrigin(0.5);

      // Enemy image
      if (this.caughtBy !== 'insanity' && this.caughtBy !== 'unknown') {
        const enemyImg = this.add.image(width / 2, 400, this.caughtBy)
          .setScale(1.5)
          .setAlpha(0.6);

        this.tweens.add({
          targets: enemyImg,
          alpha: { from: 0.4, to: 0.7 },
          scale: { from: 1.45, to: 1.55 },
          duration: 1500,
          yoyo: true,
          repeat: -1
        });
      }
    }

    // Buttons
    const tryAgainBtn = this.add.text(width / 2, height - 150, '[ TRY AGAIN ]', {
      fontSize: '32px',
      fontFamily: 'Arial',
      color: this.escaped ? '#44aa44' : '#884444'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    tryAgainBtn.on('pointerover', () => {
      tryAgainBtn.setColor('#ffffff');
      tryAgainBtn.setScale(1.1);
    });
    tryAgainBtn.on('pointerout', () => {
      tryAgainBtn.setColor(this.escaped ? '#44aa44' : '#884444');
      tryAgainBtn.setScale(1);
    });
    tryAgainBtn.on('pointerdown', () => this.scene.start('GameScene'));

    const menuBtn = this.add.text(width / 2, height - 100, '[ MAIN MENU ]', {
      fontSize: '24px',
      fontFamily: 'Arial',
      color: '#555555'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    menuBtn.on('pointerover', () => {
      menuBtn.setColor('#888888');
      menuBtn.setScale(1.05);
    });
    menuBtn.on('pointerout', () => {
      menuBtn.setColor('#555555');
      menuBtn.setScale(1);
    });
    menuBtn.on('pointerdown', () => this.scene.start('MenuScene'));

    // Keyboard shortcuts
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ENTER', () => this.scene.start('GameScene'));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('MenuScene'));

    // Decorative elements
    if (!this.escaped) {
      // Gravestones for death screen
      this.add.image(150, height - 80, 'gravestone-cross').setScale(0.8).setAlpha(0.3);
      this.add.image(width - 150, height - 80, 'gravestone-cross').setScale(0.8).setAlpha(0.3).setFlipX(true);
    }
  }
}
