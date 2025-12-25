import Phaser from 'phaser';
import { CONFIG } from '../config/gameConfig.js';
import {
  axialToPixel,
  getHexesInRadius,
  hexKey,
  parseHexKey,
  HEX_DIRECTIONS,
  groupHexesByLine
} from '../utils/HexUtils.js';
import Tile from './Tile.js';

/**
 * Manages the hexagonal grid and all tiles
 */
export default class HexGrid {
  constructor(scene, centerX, centerY, radius = CONFIG.GRID_RADIUS) {
    this.scene = scene;
    this.centerX = centerX;
    this.centerY = centerY;
    this.radius = radius;
    this.hexSize = CONFIG.HEX_SIZE;

    // Map of hex key to tile
    this.tiles = new Map();

    // All valid hex positions
    this.hexPositions = getHexesInRadius(radius);

    // Container for grid graphics
    this.gridContainer = scene.add.container(0, 0);

    // Draw grid background
    this.drawGrid();
  }

  /**
   * Draw the hex grid background
   */
  drawGrid() {
    for (const hex of this.hexPositions) {
      const pos = axialToPixel(hex.q, hex.r, this.hexSize, this.centerX, this.centerY);

      // Add empty cell indicator
      const outline = this.scene.add.image(pos.x, pos.y, 'hexOutline');
      outline.setAlpha(0.3);
      this.gridContainer.add(outline);
    }
  }

  /**
   * Get pixel position for a hex coordinate
   */
  getPixelPosition(q, r) {
    return axialToPixel(q, r, this.hexSize, this.centerX, this.centerY);
  }

  /**
   * Check if a hex position is valid
   */
  isValidHex(q, r) {
    return this.hexPositions.some(h => h.q === q && h.r === r);
  }

  /**
   * Check if a hex position is empty
   */
  isEmpty(q, r) {
    return !this.tiles.has(hexKey(q, r));
  }

  /**
   * Get tile at position
   */
  getTile(q, r) {
    return this.tiles.get(hexKey(q, r));
  }

  /**
   * Get all empty positions
   */
  getEmptyPositions() {
    return this.hexPositions.filter(hex => this.isEmpty(hex.q, hex.r));
  }

  /**
   * Add a tile at position
   */
  addTile(q, r, level = 1, animate = true, specialType = null) {
    if (!this.isValidHex(q, r)) return null;
    if (!this.isEmpty(q, r)) return null;

    const pos = this.getPixelPosition(q, r);
    const tile = new Tile(this.scene, pos.x, pos.y, level, specialType);
    tile.setHexPosition(q, r);

    this.tiles.set(hexKey(q, r), tile);

    if (animate) {
      tile.spawn();
    } else {
      tile.setScale(1);
    }

    return tile;
  }

  /**
   * Remove a tile at position
   */
  removeTile(q, r, animate = true) {
    const key = hexKey(q, r);
    const tile = this.tiles.get(key);

    if (!tile) return Promise.resolve();

    this.tiles.delete(key);

    if (animate) {
      return tile.destroyAnimated();
    } else {
      tile.destroy();
      return Promise.resolve();
    }
  }

  /**
   * Move a tile to new position
   */
  async moveTile(fromQ, fromR, toQ, toR) {
    const fromKey = hexKey(fromQ, fromR);
    const toKey = hexKey(toQ, toR);
    const tile = this.tiles.get(fromKey);

    if (!tile) return;

    // Update map
    this.tiles.delete(fromKey);
    this.tiles.set(toKey, tile);

    // Update tile's hex position
    tile.setHexPosition(toQ, toR);

    // Animate movement
    const pos = this.getPixelPosition(toQ, toR);
    await tile.moveTo(pos.x, pos.y);
  }

  /**
   * Spawn a random tile at a random empty position
   */
  spawnRandomTile() {
    const emptyPositions = this.getEmptyPositions();
    if (emptyPositions.length === 0) return null;

    // Pick random position
    const pos = Phaser.Math.RND.pick(emptyPositions);

    // Determine level based on spawn weights
    const weights = CONFIG.SPAWN_WEIGHTS;
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    let level = 1;

    for (let i = 0; i < weights.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        level = i + 1;
        break;
      }
    }

    // Check for special tile spawn
    let specialType = null;
    const specialRoll = Math.random() * 100;

    if (specialRoll < CONFIG.SPECIAL_TILE_RATES.WILD) {
      // Spawn wild tile
      specialType = CONFIG.SPECIAL_TILES.WILD;
    } else if (specialRoll < CONFIG.SPECIAL_TILE_RATES.WILD + CONFIG.SPECIAL_TILE_RATES.MULTIPLIER) {
      // Spawn multiplier tile (60% chance for 2x, 40% for 3x)
      specialType = Math.random() < 0.6 ? CONFIG.SPECIAL_TILES.MULTIPLIER_2X : CONFIG.SPECIAL_TILES.MULTIPLIER_3X;
    }

    return this.addTile(pos.q, pos.r, level, true, specialType);
  }

  /**
   * Slide all tiles in a direction
   * Returns { moved: boolean, merges: number, score: number }
   */
  async slide(direction) {
    const dir = HEX_DIRECTIONS[direction];
    const lines = groupHexesByLine(this.hexPositions, direction);

    let moved = false;
    let merges = 0;
    let score = 0;
    const movePromises = [];

    // Process each line
    for (const line of lines) {
      const result = await this.processLine(line, direction);
      if (result.moved) moved = true;
      merges += result.merges;
      score += result.score;
    }

    return { moved, merges, score };
  }

  /**
   * Process a single line of hexes for sliding
   */
  async processLine(line, direction) {
    let moved = false;
    let merges = 0;
    let score = 0;

    // Get tiles in this line (in order from direction target to source)
    const tilesInLine = [];
    for (const hex of line) {
      const tile = this.getTile(hex.q, hex.r);
      if (tile) {
        tilesInLine.push({ hex, tile });
      }
    }

    if (tilesInLine.length === 0) return { moved, merges, score };

    // Process tiles: slide and merge
    const processedPositions = [];
    const movePromises = [];

    for (let i = 0; i < tilesInLine.length; i++) {
      const { hex, tile } = tilesInLine[i];

      // Find target position (first empty position in line or merge position)
      let targetHex = line[processedPositions.length];

      // Check if we can merge with previous tile
      if (processedPositions.length > 0) {
        const prevIdx = processedPositions.length - 1;
        const prevPos = processedPositions[prevIdx];
        const prevTile = this.getTile(prevPos.q, prevPos.r);

        // Can merge if:
        // 1. Same level and neither just merged, OR
        // 2. One of them is a wild tile
        const isWild = tile.specialType === 'wild' || (prevTile && prevTile.specialType === 'wild');
        const canMerge = prevTile && !prevTile.justMerged && (prevTile.level === tile.level || isWild);

        if (canMerge) {
          // Merge with previous tile
          targetHex = prevPos;

          // Calculate score multiplier from special tiles
          let scoreMultiplier = 1;
          if (tile.specialType === '2x' || prevTile.specialType === '2x') scoreMultiplier *= 2;
          if (tile.specialType === '3x' || prevTile.specialType === '3x') scoreMultiplier *= 3;
          // Both have multipliers? Stack them!
          if ((tile.specialType === '2x' || tile.specialType === '3x') &&
              (prevTile.specialType === '2x' || prevTile.specialType === '3x')) {
            // Already stacked above
          }

          // Remove from old position
          this.tiles.delete(hexKey(hex.q, hex.r));

          // Animate move to merge position
          const targetPos = this.getPixelPosition(targetHex.q, targetHex.r);
          await tile.moveTo(targetPos.x, targetPos.y);

          // For wild merges, take the higher level
          if (isWild) {
            const higherLevel = Math.max(tile.level, prevTile.level);
            prevTile._level = higherLevel;
            prevTile.updateGraphics();
          }

          // Level up the target tile
          await prevTile.levelUp();
          prevTile.justMerged = true;

          // Clear special type after merge (special effect is consumed)
          prevTile.specialType = null;

          // Destroy the moving tile
          tile.destroy();

          merges++;
          score += Math.floor(CONFIG.SCORE_PER_MERGE * Math.pow(2, prevTile.level - 1) * scoreMultiplier);
          moved = true;

          continue;
        }
      }

      // Move to target position if different
      if (targetHex.q !== hex.q || targetHex.r !== hex.r) {
        // Update map
        this.tiles.delete(hexKey(hex.q, hex.r));
        this.tiles.set(hexKey(targetHex.q, targetHex.r), tile);
        tile.setHexPosition(targetHex.q, targetHex.r);

        // Animate
        const targetPos = this.getPixelPosition(targetHex.q, targetHex.r);
        movePromises.push(tile.moveTo(targetPos.x, targetPos.y));

        moved = true;
      }

      processedPositions.push(targetHex);
    }

    await Promise.all(movePromises);

    // Clear merge flags
    for (const hex of line) {
      const tile = this.getTile(hex.q, hex.r);
      if (tile) tile.justMerged = false;
    }

    return { moved, merges, score };
  }

  /**
   * Check if any moves are possible
   */
  canMove() {
    // Check if there are empty spaces
    if (this.getEmptyPositions().length > 0) return true;

    // Check if any adjacent tiles can merge
    for (const [key, tile] of this.tiles) {
      const { q, r } = parseHexKey(key);

      for (const dir of HEX_DIRECTIONS) {
        const neighborQ = q + dir.q;
        const neighborR = r + dir.r;
        const neighborTile = this.getTile(neighborQ, neighborR);

        if (neighborTile && neighborTile.level === tile.level) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Get highest level tile
   */
  getHighestLevel() {
    let highest = 0;
    for (const tile of this.tiles.values()) {
      if (tile.level > highest) highest = tile.level;
    }
    return highest;
  }

  /**
   * Get tile count
   */
  getTileCount() {
    return this.tiles.size;
  }

  /**
   * Clear all tiles
   */
  clear() {
    for (const tile of this.tiles.values()) {
      tile.destroy();
    }
    this.tiles.clear();
  }

  /**
   * Serialize grid state (for undo/save)
   */
  serialize() {
    const state = [];
    for (const [key, tile] of this.tiles) {
      const { q, r } = parseHexKey(key);
      state.push({ q, r, level: tile.level, specialType: tile.specialType });
    }
    return state;
  }

  /**
   * Restore grid from serialized state
   */
  restore(state) {
    this.clear();
    for (const { q, r, level, specialType } of state) {
      this.addTile(q, r, level, false, specialType || null);
    }
  }

  /**
   * Get all tiles as array
   */
  getAllTiles() {
    return Array.from(this.tiles.values());
  }

  /**
   * Remove a specific tile object
   */
  async removeTileObject(tile) {
    if (!tile) return;

    const key = hexKey(tile.hexQ, tile.hexR);
    this.tiles.delete(key);
    await tile.destroyAnimated();
  }

  /**
   * Shuffle all tiles to random positions
   */
  async shuffleTiles() {
    const allTiles = this.getAllTiles();
    if (allTiles.length === 0) return;

    // Get all occupied positions
    const positions = allTiles.map(t => ({ q: t.hexQ, r: t.hexR }));

    // Shuffle positions
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }

    // Clear tiles map
    this.tiles.clear();

    // Move tiles to new positions with animation
    const movePromises = [];
    allTiles.forEach((tile, index) => {
      const newPos = positions[index];
      tile.setHexPosition(newPos.q, newPos.r);
      this.tiles.set(hexKey(newPos.q, newPos.r), tile);

      const pixelPos = this.getPixelPosition(newPos.q, newPos.r);
      movePromises.push(tile.moveTo(pixelPos.x, pixelPos.y, 200));
    });

    await Promise.all(movePromises);
  }
}
