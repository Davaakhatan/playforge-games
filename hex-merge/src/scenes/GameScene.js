import Phaser from 'phaser';
import { CONFIG, getTileConfig } from '../config/gameConfig.js';
import HexGrid from '../objects/HexGrid.js';
import { soundManager } from '../utils/SoundManager.js';
import { angleToDirection } from '../utils/HexUtils.js';
import themeManager from '../utils/ThemeManager.js';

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
    this.maxCombo = 0;
    this.lastMoveHadMerge = false;
    this.totalMerges = 0;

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

    // Power-ups (earned through gameplay)
    this.powerUps = {
      bomb: 1,      // Start with 1 bomb
      shuffle: 1,   // Start with 1 shuffle
      upgrade: 0    // Earned by reaching milestones
    };

    // Achievements tracking
    this.achievements = this.loadAchievements();
    this.newAchievements = [];
  }

  loadAchievements() {
    const saved = localStorage.getItem('hexMergeAchievements');
    return saved ? JSON.parse(saved) : {
      firstMerge: false,
      reach5: false,
      reach10: false,
      reach15: false,
      score1000: false,
      score5000: false,
      score10000: false,
      combo5: false,
      combo10: false,
      merges100: false
    };
  }

  saveAchievements() {
    localStorage.setItem('hexMergeAchievements', JSON.stringify(this.achievements));
  }

  create() {
    const { width, height } = this.cameras.main;

    // Apply current theme
    this.currentTheme = themeManager.getCurrentTheme();
    this.cameras.main.setBackgroundColor(this.currentTheme.background);

    // Check for theme unlocks based on saved progress
    const savedHighestLevel = parseInt(localStorage.getItem('hexMergeHighestLevel') || '0');
    const newUnlocks = themeManager.checkLevelUnlocks(savedHighestLevel);
    if (newUnlocks.length > 0) {
      this.pendingThemeUnlocks = newUnlocks;
    }

    // Create flash overlay for effects
    this.flashOverlay = this.add.rectangle(width / 2, height / 2, width, height, 0xffffff, 0);
    this.flashOverlay.setDepth(100);

    // Create grid(s)
    if (this.isTwoPlayer) {
      this.grid1 = new HexGrid(this, width / 2, height / 2);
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

    // Direction hints (only on desktop)
    if (!this.isMobile()) {
      this.createDirectionHints();
    }

    // Power-up buttons
    if(!this.isTwoPlayer)this.createPowerUpButtons();

    // Back button
    this.createBackButton();

    // Undo button
    if(!this.isTwoPlayer)this.createUndoButton();

    // Mute button
    this.createMuteButton();

    // Theme button
    this.createThemeButton();
    if(this.isTwoPlayer){this.scoreText.setVisible(false);this.highScoreText.setVisible(false)}

    // Mobile swipe hint
    if (!this.isTwoPlayer && this.isMobile()) {
      this.createMobileHint();
    }
  }

  createThemeButton() {
    const { width, height } = this.cameras.main;

    this.themeBtn = this.add.text(width - 60, height - 40, '🎨', {
      fontSize: '24px'
    }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

    this.themeBtn.on('pointerover', () => {
      this.tweens.add({ targets: this.themeBtn, scale: 1.2, duration: 100 });
      soundManager.playHover();
    });

    this.themeBtn.on('pointerout', () => {
      this.tweens.add({ targets: this.themeBtn, scale: 1, duration: 100 });
    });

    this.themeBtn.on('pointerdown', () => {
      soundManager.playClick();
      this.showThemeSelector();
    });
  }

  showThemeSelector() {
    const { width, height } = this.cameras.main;

    // Dim background
    this.themeDim = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
    this.themeDim.setDepth(200);
    this.themeDim.setInteractive();

    // Theme panel
    this.themePanel = this.add.container(width / 2, height / 2);
    this.themePanel.setDepth(201);

    // Panel background
    const panelBg = this.add.rectangle(0, 0, 320, 400, 0x222233, 0.95);
    panelBg.setStrokeStyle(2, this.currentTheme.accent);
    this.themePanel.add(panelBg);

    // Title
    const title = this.add.text(0, -170, 'Choose Theme', {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5);
    this.themePanel.add(title);

    // Theme options
    const themes = themeManager.getAllThemes();
    const startY = -120;
    const spacing = 55;

    themes.forEach((theme, index) => {
      const y = startY + index * spacing;
      const isUnlocked = theme.isUnlocked;
      const isSelected = theme.id === themeManager.getCurrentThemeId();

      // Theme option background
      const optionBg = this.add.rectangle(0, y, 280, 45, isSelected ? this.currentTheme.accent : 0x333344, isSelected ? 0.3 : 0.8);
      optionBg.setStrokeStyle(2, isSelected ? this.currentTheme.accent : (isUnlocked ? 0x555566 : 0x444455));
      this.themePanel.add(optionBg);

      // Color preview circle
      const previewColor = isUnlocked ? theme.background : 0x333333;
      const preview = this.add.circle(-110, y, 15, previewColor);
      preview.setStrokeStyle(2, theme.accent || 0x666666);
      this.themePanel.add(preview);

      // Theme name
      const nameColor = isUnlocked ? '#ffffff' : '#666666';
      const name = this.add.text(-80, y, theme.name, {
        fontSize: '18px',
        fontFamily: 'Arial, sans-serif',
        color: nameColor,
        fontStyle: isSelected ? 'bold' : 'normal'
      }).setOrigin(0, 0.5);
      this.themePanel.add(name);

      // Lock icon or checkmark
      if (!isUnlocked) {
        const lock = this.add.text(110, y, '🔒', { fontSize: '16px' }).setOrigin(0.5);
        this.themePanel.add(lock);

        // Unlock condition tooltip
        const condition = this.add.text(0, y + 18, theme.unlockCondition || '', {
          fontSize: '10px',
          fontFamily: 'Arial, sans-serif',
          color: '#888888'
        }).setOrigin(0.5);
        this.themePanel.add(condition);
      } else if (isSelected) {
        const check = this.add.text(110, y, '✓', {
          fontSize: '20px',
          color: '#44ff44'
        }).setOrigin(0.5);
        this.themePanel.add(check);
      }

      // Make clickable if unlocked
      if (isUnlocked) {
        optionBg.setInteractive({ useHandCursor: true });

        optionBg.on('pointerover', () => {
          if (!isSelected) {
            optionBg.setFillStyle(0x444455);
            soundManager.playHover();
          }
        });

        optionBg.on('pointerout', () => {
          if (!isSelected) {
            optionBg.setFillStyle(0x333344);
          }
        });

        optionBg.on('pointerdown', () => {
          if (!isSelected) {
            soundManager.playClick();
            themeManager.setTheme(theme.id);
            this.applyTheme(themeManager.getCurrentTheme());
            this.closeThemeSelector();
          }
        });
      }
    });

    // Close button
    const closeBtn = this.add.text(140, -180, '✕', {
      fontSize: '24px',
      color: '#888888'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.themePanel.add(closeBtn);

    closeBtn.on('pointerover', () => closeBtn.setColor('#ffffff'));
    closeBtn.on('pointerout', () => closeBtn.setColor('#888888'));
    closeBtn.on('pointerdown', () => {
      soundManager.playClick();
      this.closeThemeSelector();
    });

    // Click outside to close
    this.themeDim.on('pointerdown', () => {
      this.closeThemeSelector();
    });

    // Animate in
    this.themePanel.setScale(0.8);
    this.themePanel.setAlpha(0);
    this.tweens.add({
      targets: this.themePanel,
      scale: 1,
      alpha: 1,
      duration: 200,
      ease: 'Back.easeOut'
    });
  }

  closeThemeSelector() {
    if (this.themePanel) {
      this.tweens.add({
        targets: this.themePanel,
        scale: 0.8,
        alpha: 0,
        duration: 150,
        onComplete: () => {
          this.themePanel.destroy();
          this.themePanel = null;
        }
      });
    }
    if (this.themeDim) {
      this.tweens.add({
        targets: this.themeDim,
        alpha: 0,
        duration: 150,
        onComplete: () => {
          this.themeDim.destroy();
          this.themeDim = null;
        }
      });
    }
  }

  applyTheme(theme) {
    this.currentTheme = theme;
    this.cameras.main.setBackgroundColor(theme.background);

    // Apply grid tint if applicable
    const grid = this.isTwoPlayer ? this.grid1 : this.grid;
    if (grid && grid.gridContainer) {
      grid.gridContainer.each(child => {
        if (child.setTint && theme.gridTint) {
          child.setTint(theme.gridTint);
        }
      });
    }
  }

  isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
      || this.cameras.main.width < 600;
  }

  createMobileHint() {
    const { width, height } = this.cameras.main;
    const hint = this.add.text(width / 2, height - 30, '👆 Swipe to move tiles', {
      fontSize: '16px',
      fontFamily: 'Arial, sans-serif',
      color: '#666666'
    }).setOrigin(0.5);

    // Fade out after 3 seconds
    this.time.delayedCall(3000, () => {
      this.tweens.add({
        targets: hint,
        alpha: 0,
        duration: 500,
        onComplete: () => hint.destroy()
      });
    });
  }

  createPowerUpButtons() {
    const { width, height } = this.cameras.main;
    const buttonSize = this.isMobile() ? 60 : 50;
    const startY = this.isMobile() ? height - 100 : height - 120;
    const centerX = width / 2;

    // Power-up button container
    this.powerUpContainer = this.add.container(centerX, startY);

    // Bomb button
    this.bombBtn = this.createPowerUpButton(-70, 0, '💣', 'bomb', buttonSize, () => this.useBomb());

    // Shuffle button
    this.shuffleBtn = this.createPowerUpButton(0, 0, '🔀', 'shuffle', buttonSize, () => this.useShuffle());

    // Upgrade button
    this.upgradeBtn = this.createPowerUpButton(70, 0, '⬆️', 'upgrade', buttonSize, () => this.useUpgrade());

    this.updatePowerUpButtons();
  }

  createPowerUpButton(x, y, emoji, type, size, callback) {
    const bg = this.add.circle(x, y, size / 2, 0x333333, 0.8);
    bg.setStrokeStyle(2, 0x666666);
    bg.setInteractive({ useHandCursor: true });

    const icon = this.add.text(x, y - 5, emoji, {
      fontSize: `${size * 0.5}px`
    }).setOrigin(0.5);

    const count = this.add.text(x, y + 15, `${this.powerUps[type]}`, {
      fontSize: '14px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5);

    this.powerUpContainer.add([bg, icon, count]);

    bg.on('pointerover', () => {
      if (this.powerUps[type] > 0) {
        bg.setFillStyle(0x555555);
        this.tweens.add({ targets: [bg, icon], scale: 1.1, duration: 100 });
        soundManager.playHover();
      }
    });

    bg.on('pointerout', () => {
      bg.setFillStyle(0x333333);
      this.tweens.add({ targets: [bg, icon], scale: 1, duration: 100 });
    });

    bg.on('pointerdown', () => {
      if (this.powerUps[type] > 0 && !this.isProcessing && !this.gameOver) {
        soundManager.playClick();
        callback();
      }
    });

    return { bg, icon, count, type };
  }

  updatePowerUpButtons() {
    [this.bombBtn, this.shuffleBtn, this.upgradeBtn].forEach(btn => {
      const count = this.powerUps[btn.type];
      btn.count.setText(`${count}`);
      btn.bg.setAlpha(count > 0 ? 1 : 0.4);
      btn.icon.setAlpha(count > 0 ? 1 : 0.4);
    });
  }

  async useBomb() {
    if (this.powerUps.bomb <= 0 || this.isProcessing) return;

    this.powerUps.bomb--;
    this.updatePowerUpButtons();
    this.isProcessing = true;

    const grid = this.isTwoPlayer ? this.grid1 : this.grid;
    const tiles = grid.getAllTiles();

    if (tiles.length > 0) {
      // Find lowest level tile to remove
      tiles.sort((a, b) => a.level - b.level);
      const tileToRemove = tiles[0];

      // Explosion effect
      this.cameras.main.shake(200, 0.01);
      this.flashOverlay.setFillStyle(0xff4400, 0.4);
      this.tweens.add({ targets: this.flashOverlay, alpha: 0, duration: 300 });

      // Create explosion particles
      for (let i = 0; i < 15; i++) {
        const angle = (Math.PI * 2 / 15) * i;
        const particle = this.add.circle(
          tileToRemove.x, tileToRemove.y,
          5, 0xff4400
        );
        this.tweens.add({
          targets: particle,
          x: tileToRemove.x + Math.cos(angle) * 60,
          y: tileToRemove.y + Math.sin(angle) * 60,
          alpha: 0,
          scale: 0,
          duration: 400,
          onComplete: () => particle.destroy()
        });
      }

      await grid.removeTileObject(tileToRemove);
      soundManager.playMerge(3, 1);
    }

    this.isProcessing = false;
  }

  async useShuffle() {
    if (this.powerUps.shuffle <= 0 || this.isProcessing) return;

    this.powerUps.shuffle--;
    this.updatePowerUpButtons();
    this.isProcessing = true;

    const grid = this.isTwoPlayer ? this.grid1 : this.grid;

    // Shuffle effect
    this.cameras.main.shake(150, 0.005);

    await grid.shuffleTiles();
    soundManager.playSlide();

    this.isProcessing = false;
  }

  async useUpgrade() {
    if (this.powerUps.upgrade <= 0 || this.isProcessing) return;

    this.powerUps.upgrade--;
    this.updatePowerUpButtons();
    this.isProcessing = true;

    const grid = this.isTwoPlayer ? this.grid1 : this.grid;
    const tiles = grid.getAllTiles();

    if (tiles.length > 0) {
      // Upgrade random tile
      const tile = tiles[Math.floor(Math.random() * tiles.length)];
      await tile.levelUp();

      soundManager.playLevelUp(tile.level);
      this.score += tile.level * 50;
      this.updateUI(true);
    }

    this.isProcessing = false;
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
        // Negate dy because screen Y is inverted (increases downward)
        const angle = Math.atan2(-dy, dx);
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
      this.turnLabel=this.add.text(400,620,'P1 · Swipe to merge · 30 turns',{fontSize:'23px',color:'#ffe797'}).setOrigin(.5);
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

    if(this.gameOver || !this.sys.isActive())return;
    if(this.isTwoPlayer){
      if(result.moved){
        if(this.moveCount%2===0)this.player1Score+=result.score;
        else this.player2Score+=result.score;
        this.moveCount++;
        grid.spawnRandomTile();
        this.p1ScoreText.setText('P1: '+this.player1Score);
        this.p2ScoreText.setText('P2: '+this.player2Score);
        this.turnLabel.setText('P'+(1+this.moveCount%2)+' · Swipe to merge · '+(30-this.moveCount)+' turns');
        this.moveText.setText('Moves: '+this.moveCount);
        this.levelText.setText('Level: '+grid.getHighestLevel());
        if(result.merges)soundManager.playMerge(result.merges,1)
      }
      this.isProcessing=false;
      if(this.moveCount>=30||!grid.canMove()){
        this.gameOver=true;
        this.turnLabel.setText(this.player1Score===this.player2Score?'Draw!':this.player1Score>this.player2Score?'Player 1 wins!':'Player 2 wins!');
        this.add.text(400,666,'Rematch',{fontSize:'24px',color:'#ffffff'}).setOrigin(.5).setInteractive().on('pointerdown',()=>this.scene.restart({mode:this.gameMode}));
      }
      return;
    }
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
        this.totalMerges += result.merges;

        // Track max combo
        if (this.combo > this.maxCombo) {
          this.maxCombo = this.combo;
        }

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

        // Save highest level for theme unlocks
        const savedHighest = parseInt(localStorage.getItem('hexMergeHighestLevel') || '0');
        if (gridHighest > savedHighest) {
          localStorage.setItem('hexMergeHighestLevel', gridHighest.toString());
        }

        // Check for theme unlocks
        const newThemeUnlocks = themeManager.checkLevelUnlocks(gridHighest);
        if (newThemeUnlocks.length > 0) {
          this.time.delayedCall(1500, () => {
            this.showThemeUnlockNotification(newThemeUnlocks[0]);
          });
        }

        // Reward power-ups for reaching milestones
        if (gridHighest === 5) {
          this.awardPowerUp('bomb', 'Reached Level 5!');
        } else if (gridHighest === 8) {
          this.awardPowerUp('shuffle', 'Reached Level 8!');
        } else if (gridHighest === 10) {
          this.awardPowerUp('upgrade', 'Reached Level 10!');
        } else if (gridHighest >= 12 && gridHighest % 2 === 0) {
          // Award random power-up every 2 levels after 12
          const types = ['bomb', 'shuffle', 'upgrade'];
          this.awardPowerUp(types[Math.floor(Math.random() * 3)], `Reached Level ${gridHighest}!`);
        }
      }

      this.moveCount++;

      // Spawn new tile
      await new Promise(resolve => setTimeout(resolve, CONFIG.SPAWN_DELAY));
      grid.spawnRandomTile();
      soundManager.playSpawn();

      // Enable undo
      this.canUndo = true;
      this.undoBtn.setColor('#888888');

      // Update UI with animation
      this.updateUI(true);

      // Check achievements
      this.checkAchievements();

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

  showThemeUnlockNotification(themeId) {
    const theme = CONFIG.THEMES[themeId];
    if (!theme) return;

    const { width } = this.cameras.main;

    // Background panel
    const bg = this.add.rectangle(width / 2, 180, 300, 80, 0x222244, 0.95);
    bg.setStrokeStyle(3, theme.accent);
    bg.setScale(0);

    // Unlock text
    const unlockText = this.add.text(width / 2, 165, '🎨 NEW THEME UNLOCKED!', {
      fontSize: '16px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffdd44',
      fontStyle: 'bold'
    }).setOrigin(0.5).setAlpha(0);

    // Theme name
    const themeName = this.add.text(width / 2, 195, theme.name.toUpperCase(), {
      fontSize: '24px',
      fontFamily: 'Arial, sans-serif',
      color: `#${theme.accent.toString(16).padStart(6, '0')}`,
      fontStyle: 'bold'
    }).setOrigin(0.5).setAlpha(0);

    // Animate in
    this.tweens.add({
      targets: bg,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut'
    });

    this.tweens.add({
      targets: [unlockText, themeName],
      alpha: 1,
      duration: 300,
      delay: 150
    });

    // Animate out
    this.tweens.add({
      targets: [bg, unlockText, themeName],
      alpha: 0,
      y: '-=30',
      delay: 3000,
      duration: 500,
      onComplete: () => {
        bg.destroy();
        unlockText.destroy();
        themeName.destroy();
      }
    });

    soundManager.playLevelUp(8);
  }

  awardPowerUp(type, reason) {
    this.powerUps[type]++;
    this.updatePowerUpButtons();

    // Show notification
    const { width } = this.cameras.main;
    const icons = { bomb: '💣', shuffle: '🔀', upgrade: '⬆️' };

    const notification = this.add.text(width / 2, 120, `+1 ${icons[type]} ${reason}`, {
      fontSize: '20px',
      fontFamily: 'Arial, sans-serif',
      color: '#44ff44',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setScale(0);

    this.tweens.add({
      targets: notification,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut'
    });

    this.tweens.add({
      targets: notification,
      alpha: 0,
      y: 80,
      delay: 1500,
      duration: 500,
      onComplete: () => notification.destroy()
    });

    soundManager.playClick();
  }

  checkAchievements() {
    const newUnlocks = [];

    // First merge
    if (!this.achievements.firstMerge && this.totalMerges >= 1) {
      this.achievements.firstMerge = true;
      newUnlocks.push({ name: 'First Merge!', icon: '🎯' });
    }

    // Level achievements
    if (!this.achievements.reach5 && this.highestLevel >= 5) {
      this.achievements.reach5 = true;
      newUnlocks.push({ name: 'Grasslands', icon: '🌿' });
    }
    if (!this.achievements.reach10 && this.highestLevel >= 10) {
      this.achievements.reach10 = true;
      newUnlocks.push({ name: 'Volcano Master', icon: '🌋' });
    }
    if (!this.achievements.reach15 && this.highestLevel >= 15) {
      this.achievements.reach15 = true;
      newUnlocks.push({ name: 'Celestial Being', icon: '✨' });
    }

    // Score achievements
    if (!this.achievements.score1000 && this.score >= 1000) {
      this.achievements.score1000 = true;
      newUnlocks.push({ name: '1K Club', icon: '💰' });
    }
    if (!this.achievements.score5000 && this.score >= 5000) {
      this.achievements.score5000 = true;
      newUnlocks.push({ name: 'High Roller', icon: '💎' });
    }
    if (!this.achievements.score10000 && this.score >= 10000) {
      this.achievements.score10000 = true;
      newUnlocks.push({ name: 'Score Legend', icon: '👑' });
    }

    // Combo achievements
    if (!this.achievements.combo5 && this.maxCombo >= 5) {
      this.achievements.combo5 = true;
      newUnlocks.push({ name: 'Combo King', icon: '🔥' });
    }
    if (!this.achievements.combo10 && this.maxCombo >= 10) {
      this.achievements.combo10 = true;
      newUnlocks.push({ name: 'Unstoppable', icon: '⚡' });
    }

    // Merge count
    if (!this.achievements.merges100 && this.totalMerges >= 100) {
      this.achievements.merges100 = true;
      newUnlocks.push({ name: 'Merge Master', icon: '🏆' });
    }

    // Show new achievements
    newUnlocks.forEach((achievement, index) => {
      this.time.delayedCall(index * 800, () => {
        this.showAchievementUnlock(achievement);
      });
    });

    // Save if there were new unlocks
    if (newUnlocks.length > 0) {
      this.saveAchievements();
    }
  }

  showAchievementUnlock(achievement) {
    const { width, height } = this.cameras.main;

    // Background
    const bg = this.add.rectangle(width / 2, 160, 280, 50, 0x333333, 0.9);
    bg.setStrokeStyle(2, 0xffdd44);
    bg.setScale(0);

    // Text
    const text = this.add.text(width / 2, 160, `${achievement.icon} ${achievement.name}`, {
      fontSize: '18px',
      fontFamily: 'Arial, sans-serif',
      color: '#ffdd44',
      fontStyle: 'bold'
    }).setOrigin(0.5).setAlpha(0);

    // Animate in
    this.tweens.add({
      targets: bg,
      scale: 1,
      duration: 300,
      ease: 'Back.easeOut'
    });

    this.tweens.add({
      targets: text,
      alpha: 1,
      duration: 300,
      delay: 100
    });

    // Animate out
    this.tweens.add({
      targets: [bg, text],
      alpha: 0,
      y: 120,
      delay: 2000,
      duration: 500,
      onComplete: () => {
        bg.destroy();
        text.destroy();
      }
    });

    soundManager.playLevelUp(5);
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
        this.timeRemaining = Math.max(0, this.timeRemaining - 1);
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
    if (this.gameOver) return;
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
