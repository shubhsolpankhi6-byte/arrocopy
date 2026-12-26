import { ArrowTileData, DIRECTION_STYLES, Direction } from './types';

export function buildOccupancyMap(tiles: ArrowTileData[]): Map<string, ArrowTileData> {
  const map = new Map<string, ArrowTileData>();
  for (const tile of tiles) {
    map.set(`${tile.row},${tile.col}`, tile);
  }
  return map;
}

/**
 * Returns the closest blocking arrow along the ray from `tile` to the board edge,
 * or null if the path is completely unobstructed.
 */
export function findBlocker(
  tile: ArrowTileData,
  rows: number,
  cols: number,
  occupancy: Map<string, ArrowTileData>
): ArrowTileData | null {
  const { dx, dy } = DIRECTION_STYLES[tile.direction];
  let r = tile.row + dy;
  let c = tile.col + dx;

  while (r >= 0 && r < rows && c >= 0 && c < cols) {
    const found = occupancy.get(`${r},${c}`);
    if (found) {
      return found;
    }
    r += dy;
    c += dx;
  }

  return null;
}

export function isPathClear(
  tile: ArrowTileData,
  rows: number,
  cols: number,
  occupancy: Map<string, ArrowTileData>
): boolean {
  return findBlocker(tile, rows, cols, occupancy) === null;
}

export function getClearTiles(
  tiles: ArrowTileData[],
  rows: number,
  cols: number
): ArrowTileData[] {
  const occupancy = buildOccupancyMap(tiles);
  return tiles.filter((t) => isPathClear(t, rows, cols, occupancy));
}

/**
 * Because removing an unobstructed arrow only opens rays and never blocks others,
 * greedy wave clearing is both sound and complete for solvability verification.
 */
export function analyzeSolvability(
  tiles: ArrowTileData[],
  rows: number,
  cols: number
): { solvable: boolean; waves: number; initialOpenCount: number } {
  let remaining = [...tiles];
  let waves = 0;
  let initialOpenCount = 0;

  while (remaining.length > 0) {
    const clear = getClearTiles(remaining, rows, cols);
    if (clear.length === 0) {
      return { solvable: false, waves, initialOpenCount };
    }
    if (waves === 0) {
      initialOpenCount = clear.length;
    }
    const clearIds = new Set(clear.map((t) => t.id));
    remaining = remaining.filter((t) => !clearIds.has(t.id));
    waves += 1;
  }

  return { solvable: true, waves, initialOpenCount };
}

export function calculateTileScore(combo: number, levelId: number): number {
  const base = 100;
  const comboBonus = Math.min(combo - 1, 8) * 25;
  const tierBonus = Math.floor((levelId - 1) / 4) * 10;
  return base + comboBonus + tierBonus;
}

export function calculateCompletionBonus(mistakes: number, levelId: number, totalTiles: number): number {
  const perfectBonus = mistakes === 0 ? 250 + totalTiles * 15 : Math.max(0, 150 - mistakes * 40);
  const levelBonus = levelId * 25;
  return perfectBonus + levelBonus;
}

export function calculateStars(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes <= 2) return 2;
  return 1;
}

export function pickHintTile(
  tiles: ArrowTileData[],
  rows: number,
  cols: number
): ArrowTileData | null {
  const occupancy = buildOccupancyMap(tiles);
  const clear = tiles.filter((t) => isPathClear(t, rows, cols, occupancy));
  if (clear.length === 0) return null;

  // Prefer the clear arrow that unblocks the most other arrows immediately
  let best = clear[0];
  let bestScore = -1;

  for (const candidate of clear) {
    const remaining = tiles.filter((t) => t.id !== candidate.id);
    const afterOccupancy = buildOccupancyMap(remaining);
    let unlocked = 0;
    for (const other of remaining) {
      const wasBlocked = findBlocker(other, rows, cols, occupancy)?.id === candidate.id;
      if (wasBlocked && isPathClear(other, rows, cols, afterOccupancy)) {
        unlocked += 1;
      }
    }
    if (unlocked > bestScore) {
      bestScore = unlocked;
      best = candidate;
    }
  }

  return best;
}

export function getExitTranslation(
  direction: Direction,
  row: number,
  col: number,
  rows: number,
  cols: number,
  cellStepPx: number
): { x: number; y: number } {
  const paddingCells = 2.4;
  switch (direction) {
    case 'UP':
      return { x: 0, y: -(row + paddingCells) * cellStepPx };
    case 'DOWN':
      return { x: 0, y: (rows - row + paddingCells) * cellStepPx };
    case 'LEFT':
      return { x: -(col + paddingCells) * cellStepPx, y: 0 };
    case 'RIGHT':
      return { x: (cols - col + paddingCells) * cellStepPx, y: 0 };
  }
}
