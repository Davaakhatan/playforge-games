import Phaser from 'phaser';
import { CONFIG, getTileConfig } from '../config/gameConfig.js';
import HexGrid from '../objects/HexGrid.js';
import { soundManager } from '../utils/SoundManager.js';
import { angleToDirection } from '../utils/HexUtils.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  init(data) {
    this.gameMode = data.mode || CONFIG.MODES.ENDLESS;
    this.score = 0;
    this.highestLevel = 1;
    this.moveCount = 0;
    this.isProcessing = false;
    this.gameOver = false;
    this.combo = 0;
    this.lastMoveHadMerge = false;

    // Timed mode
    this.timeRemaining = 0;
    if (this.gameMode === CONFIG.MODES.TIMED_60) this.timeRemaining = 60;
    if (this.gameMode === CONFIG.MODES.TIMED_90) this.timeRemaining = 90;
    if (this.gameMode === CONFIG.MODES.TIMED_120) this.timeRemaining = 120;

    // Undo state
    this.previousState = null;
    this.canUndo = false;

    // Two player mode
    this.isTwoPlayer = this.gameMode === CONFIG.MODES.TWO_PLAYER;
    this.player1Score = 0;
    this.player2Score = 0;
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.cameras.main.setBackgroundColor(CONFIG.COLORS.BACKGROUND);

    // Create flash overlay for effects
    this.flashOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0);
    this.flashOverlay.setDepth(100);

    // Create grid(s)
    if (this.isTwoPlayer) {
      this.grid1 = new HexGrid(this, width / 4, height / 2);
      this.grid2 = new HexGrid(this, (width * 3) / 4, height / 2);
      this.activeGrid = this.grid1;
    } else {
      this.grid = new HexGrid(this, width / 2, height / 2);
    }

    // Create UI
    this.createUI();

    // Setup input
    this.setupInput();

    // Spawn initial tiles
    this.spawnInitialTiles();

    // Start timer if timed mode
    if (this.timeRemaining > 0) {
      this.startTimer();
    }

    // Initialize sound on first interaction
    this.input.once('pointerdown', () => {
      soundManager.init();
      soundManager.resume();
    });

    // Also init on key press
    this.input.keyboard.once('keydown', () => {
      soundManager.init();
      soundManager.resume();
      soundManager.startMusic();
    });

    // Start music on first click too
    this.input.once('pointerdown', () => {
      soundManager.startMusic();
    });
  }

  createUI() {
    const { width, height } = this.cameras.main;

    // Score display with shadow for pop
    this.scoreText = this.add.text(20, 20, 'Score: 0', {
      fontSize: '32px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold',
      shadow: { offsetX: 2, offsetY: 2, color: '#000000', blur: 4, fill: true }
    });

    // High score
    const highScore = localStorage.getItem('hexMergeHighScore') || 0;
    this.highScoreText = this.add.text(20, 60, `Best: ${highScore}`, {
      fontSize: '18px',
      fontFamily: 'Arial, sans-serif',
      color: '#888888'
    });

    // Combo display (hidden initially)
    this.comboText = this.add.text(width / 2, 80, '', {
      fontSize: '28px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffdd44',
      fontStyle: 'bold',
      shadow: { offsetX: 2, offsetY: 2, color: '#000000', blur: 4, fill: true }
    }).setOrigin(0.5).setAlpha(0);

    // Highest level indicator
    this.levelText = this.add.text(width - 20, 20, 'Level: 1', {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff'
    }).setOrigin(1, 0);

    // Timer (if timed mode)
    if (this.timeRemaining > 0) {
      this.timerText = this.add.text(width / 2, 30, this.formatTime(this.timeRemaining), {
        fontSize: '36px',
        fontFamily: 'Arial, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold'
      }).setOrigin(0.5);
    }

    // Move counter
    this.moveText = this.add.text(width - 20, 55, 'Moves: 0', {
      fontSize: '18px',
      fontFamily: 'Arial, sans-serif',
      color: '#888888'
    }).setOrigin(1, 0);

    // Two player UI
    if (this.isTwoPlayer) {
      this.p1ScoreText = this.add.text(width / 4, 50, 'P1: 0', {
        fontSize: '24px',
        fontFamily: 'Arial, sans-serif',
        color: '#88ff88'
      }).setOrigin(0.5);

      this.p2ScoreText = this.add.text((width * 3) / 4, 50, 'P2: 0', {
        fontSize: '24px',
        fontFamily: 'Arial, sans-serif',
        color: '#88aaff'
      }).setOrigin(0.5);
    }

    // Direction hints
    this.createDirectionHints();

    // Back button
    this.createBackButton();

    // Undo button
    this.createUndoButton();

    // Mute button
    this.createMuteButton();
  }

  createDirectionHints() {
    const { width, height } = this.cameras.main;
    const centerX = this.isTwoPlayer ? width / 4 : width / 2;

    const hints = [
      { dir: 'E', angle: 0, key: 'D/→' },
      { dir: 'NE', angle: -60, key: 'W' },
      { dir: 'NW', angle: -120, key: 'Q' },
      { dir: 'W', angle: 180, key: 'A/←' },
      { dir: 'SW', angle: 120, key: 'Z' },
      { dir: 'SE', angle: 60, key: 'X' }
    ];

    const radius = 260;
    hints.forEach(hint => {
      const rad = (hint.angle * Math.PI) / 180;
      const x = centerX + Math.cos(rad) * radius;
      const y = height / 2 + Math.sin(rad) * radius;

      this.add.text(x, y, hint.key, {
        fontSize: '16px',
        fontFamily: 'Arial, sans-serif',
        color: '#555555'
      }).setOrigin(0.5);
    });
  }

  createBackButton() {
    const backBtn = this.add.text(20, this.cameras.main.height - 40, '← Menu', {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#666666'
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => {
      backBtn.setColor('#ffffff');
      soundManager.playHover();
    });
    backBtn.on('pointerout', () => backBtn.setColor('#666666'));
    backBtn.on('pointerdown', () => {
      soundManager.playClick();
      this.scene.start('MenuScene');
    });
  }

  createUndoButton() {
    const { width, height } = this.cameras.main;

    this.undoBtn = this.add.text(width - 100, height - 40, 'Undo ↩', {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#444444'
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

    this.undoBtn.on('pointerover', () => {
      if (this.canUndo) {
        this.undoBtn.setColor('#ffffff');
        soundManager.playHover();
      }
    });
    this.undoBtn.on('pointerout', () => {
      this.undoBtn.setColor(this.canUndo ? '#888888' : '#444444');
    });
    this.undoBtn.on('pointerdown', () => {
      if (this.canUndo) {
        this.undo();
      }
    });
  }

  createMuteButton() {
    const { width, height } = this.cameras.main;

    this.muteBtn = this.add.text(width - 20, height - 40, '🔊', {
      fontSize: '24px'
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

    this.muteBtn.on('pointerdown', () => {
      const muted = soundManager.toggleMute();
      this.muteBtn.setText(muted ? '🔇' : '🔊');
    });
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();

    this.input.keyboard.on('keydown', (event) => {
      if (this.isProcessing || this.gameOver) return;

      let direction = -1;

      switch (event.code) {
        case 'ArrowRight':
        case 'KeyD':
          direction = 0;
          break;
        case 'ArrowUp':
          direction = event.shiftKey ? 2 : 1;
          break;
        case 'ArrowLeft':
        case 'KeyA':
          direction = 3;
          break;
        case 'ArrowDown':
          direction = event.shiftKey ? 5 : 4;
          break;
        case 'KeyE':
          direction = 0;
          break;
        case 'KeyW':
          direction = 1;
          break;
        case 'KeyQ':
          direction = 2;
          break;
        case 'KeyZ':
          direction = 4;
          break;
        case 'KeyX':
          direction = 5;
          break;
      }

      if (direction >= 0) {
        this.handleMove(direction);
      }
    });

    this.setupSwipeInput();
  }

  setupSwipeInput() {
    let startX, startY;
    const minSwipeDistance = 50;

    this.input.on('pointerdown', (pointer) => {
      startX = pointer.x;
      startY = pointer.y;
    });

    this.input.on('pointerup', (pointer) => {
      if (this.isProcessing || this.gameOver) return;

      const dx = pointer.x - startX;
      const dy = pointer.y - startY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance >= minSwipeDistance) {
        const angle = Math.atan2(dy, dx);
        const direction = angleToDirection(angle);
        this.handleMove(direction);
      }
    });
  }

  spawnInitialTiles() {
    const grid = this.isTwoPlayer ? this.grid1 : this.grid;
    grid.spawnRandomTile();
    grid.spawnRandomTile();

    if (this.isTwoPlayer) {
      this.grid2.spawnRandomTile();
      this.grid2.spawnRandomTile();
    }
  }

  async handleMove(direction) {
    if (this.isProcessing || this.gameOver) return;

    this.isProcessing = true;
    soundManager.init();

    const grid = this.isTwoPlayer ? this.grid1 : this.grid;

    // Save state for undo
    this.previousState = {
      gridState: grid.serialize(),
      score: this.score,
      highestLevel: this.highestLevel,
      moveCount: this.moveCount,
      combo: this.combo
    };

    const prevHighestLevel = this.highestLevel;

    // Perform slide
    const result = await grid.slide(direction);

    if (result.moved) {
      soundManager.playSlide();

      // Update combo
      if (result.merges > 0) {
        if (this.lastMoveHadMerge) {
          this.combo++;
        } else {
          this.combo = 1;
        }
        this.lastMoveHadMerge = true;

        // Calculate score with combo multiplier
        const comboMultiplier = 1 + (this.combo - 1) * 0.5;
        const scoreGain = Math.floor(result.score * comboMultiplier);
        this.score += scoreGain;

        // Play merge sound with level info
        soundManager.playMerge(result.merges, this.combo);

        // Visual effects!
        this.screenShake(Math.min(result.merges * 2, 8));
        this.screenFlash(result.merges);
        this.showScorePopup(scoreGain, this.combo);
        this.updateComboDisplay();

        // Increase music intensity with combo
        soundManager.setMusicIntensity(Math.min(this.combo * 0.15, 1));

      } else {
        this.lastMoveHadMerge = false;
        this.combo = 0;
        this.hideComboDisplay();
        this.score += result.score;

        // Decrease music intensity when combo breaks
        soundManager.setMusicIntensity(0);
      }

      // Check for new highest level
      const gridHighest = grid.getHighestLevel();
      if (gridHighest > this.highestLevel) {
        this.highestLevel = gridHighest;
        this.celebrateLevelUp(gridHighest);
      }

      this.moveCount++;

      // Spawn new tile
      await new Promise(resolve => setTimeout(resolve, CONFIG.SPAWN_DELAY));
      const newTile = grid.spawnRandomTile();
      soundManager.playSpawn();

      // Enable undo
      this.canUndo = true;
      this.undoBtn.setColor('#888888');

      // Update UI with animation
      this.updateUI(true);

      // Check for near game over (warning)
      const emptyCount = grid.getEmptyPositions().length;
      if (emptyCount <= 3 && emptyCount > 0) {
        soundManager.playWarning();
        this.showWarning();
      }

      // Check game over
      if (!grid.canMove()) {
        this.endGame();
      }
    }

    this.isProcessing = false;
  }

  // === VISUAL EFFECTS ===

  screenShake(intensity = 5) {
    this.cameras.main.shake(150, intensity / 1000);
  }

  screenFlash(mergeCount) {
    const colors = [0xffffff, 0xffff88, 0xff8844, 0xff4444, 0xff00ff];
    const color = colors[Math.min(mergeCount - 1, colors.length - 1)];
    const alpha = Math.min(0.15 + mergeCount * 0.05, 0.4);

    this.flashOverlay.setFillStyle(color, alpha);
    this.tweens.add({
      targets: this.flashOverlay,
      alpha: 0,
      duration: 200,
      ease: 'Power2'
    });
  }

  showScorePopup(score, combo) {
    const { width, height } = this.cameras.main;
    const x = width / 2 + Phaser.Math.Between(-50, 50);
    const y = height / 2 - 50;

    const text = combo > 1 ? `+${score} x${combo}!` : `+${score}`;
    const color = combo > 3 ? '#ff44ff' : combo > 1 ? '#ffdd44' : '#44ff44';
    const size = Math.min(24 + combo * 4, 48);

    const popup = this.add.text(x, y, text, {
      fontSize: `${size}px`,
      fontFamily: 'Arial, sans-serif',
      color: color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Animate up and fade
    this.tweens.add({
      targets: popup,
      y: y - 80,
      alpha: 0,
      scale: 1.5,
      duration: 800,
      ease: 'Power2',
      onComplete: () => popup.destroy()
    });
  }

  updateComboDisplay() {
    if (this.combo >= 2) {
      const comboTexts = ['', '', 'COMBO!', 'GREAT!', 'AMAZING!', 'INCREDIBLE!', 'UNSTOPPABLE!'];
      const text = this.combo >= comboTexts.length ? 'GODLIKE!' : comboTexts[this.combo];

      this.comboText.setText(`${text} x${this.combo}`);
      this.comboText.setAlpha(1);
      this.comboText.setScale(0.5);

      this.tweens.add({
        targets: this.comboText,
        scale: 1,
        duration: 200,
        ease: 'Back.easeOut'
      });
    }
  }

  hideComboDisplay() {
    this.tweens.add({
      targets: this.comboText,
      alpha: 0,
      duration: 300
    });
  }

  celebrateLevelUp(level) {
    const { width, height } = this.cameras.main;
    const config = getTileConfig(level);

    // Play level up sound
    soundManager.playLevelUp(level);

    // Big screen flash
    this.flashOverlay.setFillStyle(config.color, 0.4);
    this.tweens.add({
      targets: this.flashOverlay,
      alpha: 0,
      duration: 500,
      ease: 'Power2'
    });

    // Show level up text
    const levelText = this.add.text(width / 2, height / 2 - 100, `NEW LEVEL!`, {
      fontSize: '48px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5).setScale(0);

    const tileText = this.add.text(width / 2, height / 2 - 40, config.name.toUpperCase(), {
      fontSize: '36px',
      fontFamily: 'Arial, sans-serif',
      color: `#${config.color.toString(16).padStart(6, '0')}`,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setScale(0);

    // Animate in
    this.tweens.add({
      targets: [levelText, tileText],
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut'
    });

    // Animate out
    this.tweens.add({
      targets: [levelText, tileText],
      alpha: 0,
      y: '-=50',
      delay: 1500,
      duration: 500,
      onComplete: () => {
        levelText.destroy();
        tileText.destroy();
      }
    });

    // Create celebration particles
    this.createCelebrationParticles(config.color);
  }

  createCelebrationParticles(color) {
    const { width, height } = this.cameras.main;

    for (let i = 0; i < 20; i++) {
      const x = Phaser.Math.Between(100, width - 100);
      const y = height + 20;

      const particle = this.add.circle(x, y, Phaser.Math.Between(4, 10), color);

      this.tweens.add({
        targets: particle,
        y: Phaser.Math.Between(-50, height / 2),
        x: x + Phaser.Math.Between(-100, 100),
        alpha: 0,
        scale: 0,
        duration: Phaser.Math.Between(800, 1500),
        delay: i * 50,
        ease: 'Power2',
        onComplete: () => particle.destroy()
      });
    }
  }

  showWarning() {
    const { width, height } = this.cameras.main;

    const warning = this.add.text(width / 2, height - 80, '⚠ BOARD ALMOST FULL!', {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#ff6666',
      fontStyle: 'bold'
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: warning,
      alpha: 1,
      duration: 200,
      yoyo: true,
      repeat: 2,
      onComplete: () => warning.destroy()
    });
  }

  undo() {
    if (!this.canUndo || !this.previousState) return;

    soundManager.playClick();

    const grid = this.isTwoPlayer ? this.grid1 : this.grid;
    grid.restore(this.previousState.gridState);
    this.score = this.previousState.score;
    this.highestLevel = this.previousState.highestLevel;
    this.moveCount = this.previousState.moveCount;
    this.combo = this.previousState.combo || 0;

    this.canUndo = false;
    this.undoBtn.setColor('#444444');
    this.previousState = null;

    this.updateUI(false);
    this.hideComboDisplay();
  }

  updateUI(animate = false) {
    const newScoreText = `Score: ${this.score}`;

    if (animate && this.scoreText.text !== newScoreText) {
      // Pop animation on score change
      this.tweens.add({
        targets: this.scoreText,
        scale: 1.2,
        duration: 100,
        yoyo: true,
        ease: 'Power2'
      });
    }

    this.scoreText.setText(newScoreText);
    this.levelText.setText(`Level: ${this.highestLevel}`);
    this.moveText.setText(`Moves: ${this.moveCount}`);

    if (this.isTwoPlayer) {
      this.p1ScoreText.setText(`P1: ${this.player1Score}`);
      this.p2ScoreText.setText(`P2: ${this.player2Score}`);
    }
  }

  startTimer() {
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: () => {
        this.timeRemaining--;
        this.timerText.setText(this.formatTime(this.timeRemaining));

        if (this.timeRemaining <= 10) {
          this.timerText.setColor('#ff6666');
          // Pulse effect
          this.tweens.add({
            targets: this.timerText,
            scale: 1.1,
            duration: 100,
            yoyo: true
          });
        }

        if (this.timeRemaining <= 0) {
          this.endGame();
        }
      },
      loop: true
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  endGame() {
    this.gameOver = true;
    if (this.timerEvent) this.timerEvent.remove();

    // Stop background music
    soundManager.stopMusic();

    const currentHighScore = parseInt(localStorage.getItem('hexMergeHighScore') || '0');
    const isNewHighScore = this.score > currentHighScore;

    if (isNewHighScore) {
      localStorage.setItem('hexMergeHighScore', this.score.toString());
      soundManager.playHighScore();
      this.celebrateHighScore();
    } else {
      soundManager.playGameOver();
    }

    this.time.delayedCall(isNewHighScore ? 2000 : 1000, () => {
      this.scene.start('GameOverScene', {
        score: this.score,
        highestLevel: this.highestLevel,
        moveCount: this.moveCount,
        isNewHighScore,
        gameMode: this.gameMode,
        maxCombo: this.combo
      });
    });
  }

  celebrateHighScore() {
    const { width, height } = this.cameras.main;

    // Rainbow flash
    const colors = [0xff0000, 0xff8800, 0xffff00, 0x00ff00, 0x0088ff, 0x8800ff];
    colors.forEach((color, i) => {
      this.time.delayedCall(i * 100, () => {
        this.flashOverlay.setFillStyle(color, 0.3);
        this.tweens.add({
          targets: this.flashOverlay,
          alpha: 0,
          duration: 150
        });
      });
    });

    // Big text
    const text = this.add.text(width / 2, height / 2, 'NEW HIGH SCORE!', {
      fontSize: '48px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffdd44',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5).setScale(0);

    this.tweens.add({
      targets: text,
      scale: 1.2,
      duration: 500,
      ease: 'Elastic.easeOut'
    });

    // Particles everywhere
    this.createCelebrationParticles(0xffdd44);
    this.time.delayedCall(200, () => this.createCelebrationParticles(0xff44ff));
    this.time.delayedCall(400, () => this.createCelebrationParticles(0x44ffff));
  }

  update() {
    // Game loop updates if needed
  }
}
