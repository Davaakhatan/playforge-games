import Phaser from 'phaser';

// Game configuration constants
export const CONFIG = {
  // Grid settings
  GRID_RADIUS: 3,           // Hexagonal grid radius (creates 37 hexes for radius 3)
  HEX_SIZE: 50,             // Size of each hex in pixels

  // Tile evolution levels - 15 levels of progression!
  TILE_LEVELS: [
    { level: 1, terrain: 'stone', asset: 'tileStone_full', color: 0x8b8b8b, name: 'Stone' },
    { level: 2, terrain: 'dirt', asset: 'tileDirt_full', color: 0x8b5a2b, name: 'Dirt' },
    { level: 3, terrain: 'sand', asset: 'tileSand_full', color: 0xd4a574, name: 'Sand' },
    { level: 4, terrain: 'grass', asset: 'tileGrass_full', color: 0x7ec850, name: 'Grass' },
    { level: 5, terrain: 'autumn', asset: 'tileAutumn_full', color: 0xd4763a, name: 'Autumn' },
    { level: 6, terrain: 'snow', asset: 'tileSnow_full', color: 0xe8e8e8, name: 'Snow' },
    { level: 7, terrain: 'rock', asset: 'tileRock_full', color: 0x6b6b6b, name: 'Mountain' },
    { level: 8, terrain: 'magic', asset: 'tileMagic_full', color: 0xb87dd8, name: 'Magic' },
    { level: 9, terrain: 'water', asset: 'tileWater_full', color: 0x5bc0de, name: 'Ocean' },
    { level: 10, terrain: 'lava', asset: 'tileLava_full', color: 0xff6b35, name: 'Volcano' },
    // Evolved terrains with special effects
    { level: 11, terrain: 'crystal', asset: 'tileSnow_full', color: 0x00ffff, name: 'Crystal', evolved: true },
    { level: 12, terrain: 'enchanted', asset: 'tileGrass_full', color: 0x50ff50, name: 'Enchanted', evolved: true },
    { level: 13, terrain: 'void', asset: 'tileMagic_full', color: 0x9932cc, name: 'Void', evolved: true },
    { level: 14, terrain: 'inferno', asset: 'tileLava_full', color: 0xff4500, name: 'Inferno', evolved: true },
    { level: 15, terrain: 'celestial', asset: 'tileWater_full', color: 0xffd700, name: 'Celestial', evolved: true, rainbow: true },
  ],

  // Scoring
  SCORE_PER_MERGE: 10,      // Base score per merge
  COMBO_MULTIPLIER: 1.5,    // Score multiplier for chain merges

  // Timing
  SLIDE_DURATION: 150,      // ms for tile slide animation
  MERGE_DURATION: 200,      // ms for merge animation
  SPAWN_DELAY: 300,         // ms delay before spawning new tile

  // Spawn probabilities (higher levels spawn less frequently)
  SPAWN_WEIGHTS: [70, 25, 5], // Level 1: 70%, Level 2: 25%, Level 3: 5%

  // Special tile spawn rates (percentage chance per spawn)
  SPECIAL_TILE_RATES: {
    WILD: 3,        // 3% chance to spawn a wild tile
    MULTIPLIER: 5,  // 5% chance to spawn a multiplier tile
    BOMB: 2,        // 2% chance to spawn a bomb tile
    FREEZE: 1.5     // 1.5% chance to spawn a freeze tile (obstacle)
  },

  // Special tile types
  SPECIAL_TILES: {
    WILD: 'wild',           // Merges with any adjacent tile
    MULTIPLIER_2X: '2x',    // 2x score when merged
    MULTIPLIER_3X: '3x',    // 3x score when merged
    BOMB: 'bomb',           // Explodes neighbors on merge
    FREEZE: 'freeze'        // Immovable obstacle, destroyed by bombs
  },

  // Game modes
  MODES: {
    ENDLESS: 'endless',
    TIMED_60: 'timed_60',
    TIMED_90: 'timed_90',
    TIMED_120: 'timed_120',
    PUZZLE: 'puzzle',
    TWO_PLAYER: 'two_player'
  },

  // Colors
  COLORS: {
    BACKGROUND: 0x1a1a2e,
    UI_PRIMARY: 0x16213e,
    UI_SECONDARY: 0x0f3460,
    ACCENT: 0xe94560,
    TEXT: 0xffffff,
    TEXT_DARK: 0x333333
  },

  // Themes/Skins system
  THEMES: {
    default: {
      name: 'Classic',
      background: 0x1a1a2e,
      gridTint: 0xffffff,
      uiPrimary: 0x16213e,
      uiSecondary: 0x0f3460,
      accent: 0xe94560,
      tileTint: null, // No tint, use original colors
      unlocked: true
    },
    ocean: {
      name: 'Ocean',
      background: 0x0a1628,
      gridTint: 0x4a90a4,
      uiPrimary: 0x1a3a5c,
      uiSecondary: 0x2a5a8c,
      accent: 0x00bcd4,
      tileTint: 0x88ccee,
      unlocked: true
    },
    sunset: {
      name: 'Sunset',
      background: 0x2d1b3d,
      gridTint: 0xffaa77,
      uiPrimary: 0x4a2c5a,
      uiSecondary: 0x6a3c7a,
      accent: 0xff6b35,
      tileTint: 0xffcc99,
      unlocked: true
    },
    forest: {
      name: 'Forest',
      background: 0x1a2e1a,
      gridTint: 0x88bb88,
      uiPrimary: 0x2a4a2a,
      uiSecondary: 0x3a6a3a,
      accent: 0x4caf50,
      tileTint: 0xaaddaa,
      unlocked: true
    },
    neon: {
      name: 'Neon',
      background: 0x0a0a1a,
      gridTint: 0xff00ff,
      uiPrimary: 0x1a0a2a,
      uiSecondary: 0x2a1a4a,
      accent: 0x00ffff,
      tileTint: 0xffaaff,
      unlocked: false, // Unlocks at level 5
      unlockCondition: 'Reach level 5'
    },
    golden: {
      name: 'Golden',
      background: 0x2a2010,
      gridTint: 0xffd700,
      uiPrimary: 0x3a3020,
      uiSecondary: 0x5a4a30,
      accent: 0xffc107,
      tileTint: 0xffee88,
      unlocked: false, // Unlocks at level 8
      unlockCondition: 'Reach level 8'
    },
    void: {
      name: 'Void',
      background: 0x050510,
      gridTint: 0x9932cc,
      uiPrimary: 0x150520,
      uiSecondary: 0x250a40,
      accent: 0xba68c8,
      tileTint: 0xcc99ff,
      unlocked: false, // Unlocks at level 10
      unlockCondition: 'Reach level 10'
    }
  }
};

// Score for each level merge - exponential scaling for endless fun!
export function getScoreForLevel(level) {
  return CONFIG.SCORE_PER_MERGE * Math.pow(2, level - 1);
}

// Get tile config by level - supports INFINITE levels!
export function getTileConfig(level) {
  const maxDefinedLevel = CONFIG.TILE_LEVELS.length;

  if (level <= maxDefinedLevel) {
    return CONFIG.TILE_LEVELS[level - 1];
  }

  // For levels beyond 15, cycle through evolved terrains with increasing intensity
  const evolvedStart = 11; // First evolved level
  const evolvedCount = maxDefinedLevel - evolvedStart + 1; // 5 evolved terrains
  const cycleIndex = (level - maxDefinedLevel - 1) % evolvedCount;
  const cycleNumber = Math.floor((level - maxDefinedLevel - 1) / evolvedCount) + 1;

  const baseConfig = CONFIG.TILE_LEVELS[evolvedStart - 1 + cycleIndex];

  // Generate increasingly epic names and colors
  const prefixes = ['Mega', 'Ultra', 'Hyper', 'Supreme', 'Legendary', 'Mythic', 'Divine', 'Eternal', 'Infinite', 'Cosmic'];
  const prefix = prefixes[Math.min(cycleNumber - 1, prefixes.length - 1)];

  // Shift color hue based on cycle for variety
  const hueShift = (cycleNumber * 30) % 360;
  const baseColor = Phaser.Display.Color.IntegerToColor(baseConfig.color);
  const hsv = Phaser.Display.Color.RGBToHSV(baseColor.red, baseColor.green, baseColor.blue);
  const newHue = (hsv.h * 360 + hueShift) % 360;
  const newColor = Phaser.Display.Color.HSVToRGB(newHue / 360, Math.min(hsv.s + 0.2, 1), Math.min(hsv.v + 0.1, 1));

  return {
    level: level,
    terrain: baseConfig.terrain,
    asset: baseConfig.asset,
    color: Phaser.Display.Color.GetColor(newColor.r, newColor.g, newColor.b),
    name: `${prefix} ${baseConfig.name}`,
    evolved: true,
    rainbow: level % 10 === 0, // Every 10th level gets rainbow
    intensity: cycleNumber // Higher = more intense effects
  };
}
