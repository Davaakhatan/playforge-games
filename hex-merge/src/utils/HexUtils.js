/**
 * Hexagon coordinate utilities using axial coordinates (q, r)
 * Uses pointy-top hexagon orientation to match Kenney assets
 */

// Direction vectors for 6 hex directions (pointy-top)
// 0 = East, 1 = NE, 2 = NW, 3 = West, 4 = SW, 5 = SE
export const HEX_DIRECTIONS = [
  { q: 1, r: 0 },   // East (right)
  { q: 1, r: -1 },  // Northeast
  { q: 0, r: -1 },  // Northwest
  { q: -1, r: 0 },  // West (left)
  { q: -1, r: 1 },  // Southwest
  { q: 0, r: 1 },   // Southeast
];

// Direction names for input mapping
export const DIRECTION_NAMES = ['E', 'NE', 'NW', 'W', 'SW', 'SE'];

/**
 * Convert axial hex coordinates to pixel coordinates
 * @param {number} q - Axial q coordinate
 * @param {number} r - Axial r coordinate
 * @param {number} size - Hex size (distance from center to corner)
 * @param {number} centerX - Center X offset
 * @param {number} centerY - Center Y offset
 * @returns {{x: number, y: number}} Pixel coordinates
 */
export function axialToPixel(q, r, size, centerX = 0, centerY = 0) {
  const x = size * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r) + centerX;
  const y = size * (3 / 2 * r) + centerY;
  return { x, y };
}

/**
 * Convert pixel coordinates to axial hex coordinates
 * @param {number} x - Pixel X
 * @param {number} y - Pixel Y
 * @param {number} size - Hex size
 * @param {number} centerX - Center X offset
 * @param {number} centerY - Center Y offset
 * @returns {{q: number, r: number}} Axial coordinates (rounded to nearest hex)
 */
export function pixelToAxial(x, y, size, centerX = 0, centerY = 0) {
  const px = x - centerX;
  const py = y - centerY;

  const q = (Math.sqrt(3) / 3 * px - 1 / 3 * py) / size;
  const r = (2 / 3 * py) / size;

  return axialRound(q, r);
}

/**
 * Round fractional axial coordinates to nearest hex
 */
export function axialRound(q, r) {
  const s = -q - r;

  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);

  const qDiff = Math.abs(rq - q);
  const rDiff = Math.abs(rr - r);
  const sDiff = Math.abs(rs - s);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq, r: rr };
}

/**
 * Get neighbor hex in a specific direction
 * @param {number} q - Axial q coordinate
 * @param {number} r - Axial r coordinate
 * @param {number} direction - Direction index (0-5)
 * @returns {{q: number, r: number}} Neighbor coordinates
 */
export function getNeighbor(q, r, direction) {
  const dir = HEX_DIRECTIONS[direction];
  return { q: q + dir.q, r: r + dir.r };
}

/**
 * Get all 6 neighbors of a hex
 */
export function getAllNeighbors(q, r) {
  return HEX_DIRECTIONS.map(dir => ({ q: q + dir.q, r: r + dir.r }));
}

/**
 * Calculate distance between two hexes
 */
export function hexDistance(q1, r1, q2, r2) {
  return (Math.abs(q1 - q2) + Math.abs(q1 + r1 - q2 - r2) + Math.abs(r1 - r2)) / 2;
}

/**
 * Get all hexes within a given radius (creates hexagonal grid)
 * @param {number} radius - Grid radius
 * @returns {Array<{q: number, r: number}>} Array of hex coordinates
 */
export function getHexesInRadius(radius) {
  const hexes = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      hexes.push({ q, r });
    }
  }
  return hexes;
}

/**
 * Create a unique key for hex coordinates (for Map/Set usage)
 */
export function hexKey(q, r) {
  return `${q},${r}`;
}

/**
 * Parse hex key back to coordinates
 */
export function parseHexKey(key) {
  const [q, r] = key.split(',').map(Number);
  return { q, r };
}

/**
 * Get hexes in a line from start to direction (for sliding)
 * Returns array from outermost to innermost for the given direction
 */
export function getHexLine(hexes, direction) {
  const dir = HEX_DIRECTIONS[direction];
  const oppositeDir = HEX_DIRECTIONS[(direction + 3) % 6];

  // Sort hexes by their position along the direction axis
  // We want to process from the direction we're moving towards
  return [...hexes].sort((a, b) => {
    const aProj = a.q * dir.q + a.r * dir.r;
    const bProj = b.q * dir.q + b.r * dir.r;
    return bProj - aProj; // Descending (furthest in direction first)
  });
}

/**
 * Group hexes into lines perpendicular to direction
 * Returns array of arrays, each inner array is a line of hexes
 */
export function groupHexesByLine(hexes, direction) {
  const dir = HEX_DIRECTIONS[direction];
  const groups = new Map();

  for (const hex of hexes) {
    // Calculate perpendicular projection to group by line
    // For direction (dq, dr), perpendicular is (-dr, dq) in cube coords
    let lineKey;

    if (direction === 0 || direction === 3) {
      // East/West: group by r
      lineKey = hex.r;
    } else if (direction === 1 || direction === 4) {
      // NE/SW: group by q + r (s in cube)
      lineKey = hex.q + hex.r;
    } else {
      // NW/SE: group by q
      lineKey = hex.q;
    }

    if (!groups.has(lineKey)) {
      groups.set(lineKey, []);
    }
    groups.get(lineKey).push(hex);
  }

  // Sort each line by position along direction
  for (const [key, line] of groups) {
    line.sort((a, b) => {
      const aProj = a.q * dir.q + a.r * dir.r;
      const bProj = b.q * dir.q + b.r * dir.r;
      return bProj - aProj; // Furthest in direction first
    });
  }

  return Array.from(groups.values());
}

/**
 * Get direction index from angle (in radians)
 */
export function angleToDirection(angle) {
  // Normalize to 0-2π
  while (angle < 0) angle += Math.PI * 2;
  while (angle >= Math.PI * 2) angle -= Math.PI * 2;

  // Each direction covers 60 degrees (π/3 radians)
  // Direction 0 (East) is centered at 0 radians
  const index = Math.round(angle / (Math.PI / 3)) % 6;
  return index;
}

/**
 * Get angle (in radians) for a direction
 */
export function directionToAngle(direction) {
  return direction * (Math.PI / 3);
}
