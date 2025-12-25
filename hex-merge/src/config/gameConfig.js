// Game configuration constants
export const CONFIG = {
  // Grid settings
  GRID_RADIUS: 3,           // Hexagonal grid radius (creates 37 hexes for radius 3)
  HEX_SIZE: 50,             // Size of each hex in pixels

  // Tile evolution levels
  TILE_LEVELS: [
    { level: 1, terrain: 'stone', asset: 'tileStone_full', color: 0x8b8b8b, name: 'Stone' },
    { level: 2, terrain: 'dirt', asset: 'tileDirt_full', color: 0x8b5a2b, name: 'Dirt' },
    { level: 3, terrain: 'sand', asset: 'tileSand_full', color: 0xd4a574, name: 'Sand' },
    { level: 4, terrain: 'grass', asset: 'tileGrass_full', color: 0x7ec850, name: 'Grass' },
    { level: 5, terrain: 'autumn', asset: 'tileAutumn_full', color: 0xd4763a, name: 'Autumn' },
    { level: 6, terrain: 'snow', asset: 'tileSnow_full', color: 0xe8e8e8, name: 'Snow' },
    { level: 7, terrain: 'magic', asset: 'tileMagic_full', color: 0xb87dd8, name: 'Magic' },
    { level: 8, terrain: 'water', asset: 'tileWater_full', color: 0x5bc0de, name: 'Water' },
    { level: 9, terrain: 'lava', asset: 'tileLava_full', color: 0xff6b35, name: 'Lava' },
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
  }
};

// Score for each level merge
export function getScoreForLevel(level) {
  return CONFIG.SCORE_PER_MERGE * Math.pow(2, level - 1);
}

// Get tile config by level
export function getTileConfig(level) {
  const index = Math.min(level - 1, CONFIG.TILE_LEVELS.length - 1);
  return CONFIG.TILE_LEVELS[index];
}
