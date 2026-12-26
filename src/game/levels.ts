import { analyzeSolvability } from './engine';
import { ArrowTileData, DIRECTION_STYLES, DifficultyTier, Direction, LevelDefinition } from './types';

const ALL_DIRS: Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'];

/** Fast deterministic seeded PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface LevelBlueprint {
  id: number;
  rows: number;
  cols: number;
  targetTiles: number;
  tier: DifficultyTier;
  title: string;
  seed: number;
  /** 0 = balanced, 1 = strongly prefer creating blocker chains */
  interlockBias: number;
  shape?: 'full' | 'diamond' | 'corners' | 'frame' | 'cross' | 'hourglass';
}

function isCellAllowed(
  r: number,
  c: number,
  rows: number,
  cols: number,
  shape: LevelBlueprint['shape'] = 'full'
): boolean {
  if (shape === 'corners') {
    const isCorner = (r === 0 || r === rows - 1) && (c === 0 || c === cols - 1);
    return !isCorner;
  }
  if (shape === 'diamond') {
    const midR = (rows - 1) / 2;
    const midC = (cols - 1) / 2;
    const dist = Math.abs(r - midR) + Math.abs(c - midC);
    return dist <= Math.max(midR, midC) + 0.5;
  }
  if (shape === 'frame') {
    if (rows >= 5 && cols >= 5) {
      const centerR = Math.floor(rows / 2);
      const centerC = Math.floor(cols / 2);
      if (rows % 2 === 1 && cols % 2 === 1 && r === centerR && c === centerC) {
        return false;
      }
    }
    return true;
  }
  if (shape === 'cross') {
    const isCorner =
      (r === 0 || r === rows - 1) &&
      (c === 0 || c === cols - 1);
    return !isCorner;
  }
  if (shape === 'hourglass') {
    if (rows >= 6 && cols >= 6) {
      const midR = (rows - 1) / 2;
      if (Math.abs(r - midR) <= 0.6 && (c === 0 || c === cols - 1)) {
        return false;
      }
    }
    return true;
  }
  return true;
}

function isRayEmpty(
  r: number,
  c: number,
  dir: Direction,
  rows: number,
  cols: number,
  occupied: boolean[][]
): boolean {
  const { dx, dy } = DIRECTION_STYLES[dir];
  let nr = r + dy;
  let nc = c + dx;
  while (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
    if (occupied[nr][nc]) return false;
    nr += dy;
    nc += dx;
  }
  return true;
}

/**
 * Counts how many already-placed arrows have their exit ray passing through (r, c).
 * Placing a new arrow at (r, c) will block those arrows until this new arrow escapes,
 * producing satisfying multi-wave puzzle dependencies.
 */
function countBlockedEarlierTiles(
  r: number,
  c: number,
  placed: ArrowTileData[]
): number {
  let count = 0;
  for (const tile of placed) {
    const { dx, dy } = DIRECTION_STYLES[tile.direction];
    if (dx === 0 && tile.col === c) {
      if ((dy === -1 && r < tile.row) || (dy === 1 && r > tile.row)) {
        count += 1;
      }
    } else if (dy === 0 && tile.row === r) {
      if ((dx === -1 && c < tile.col) || (dx === 1 && c > tile.col)) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Generates a guaranteed-solvable level by reverse placement:
 * Every newly placed arrow has an empty exit ray relative to all earlier arrows,
 * proving by induction that reverse placement order is always a valid solution.
 */
function generateFromBlueprint(bp: LevelBlueprint): LevelDefinition {
  let bestTiles: ArrowTileData[] = [];
  let bestScore = -1;
  let bestAnalysis = { solvable: true, waves: 1, initialOpenCount: 1 };

  const maxAttempts = 55;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const rng = createRng(bp.seed + attempt * 7919);
    const occupied: boolean[][] = Array.from({ length: bp.rows }, () =>
      Array<boolean>(bp.cols).fill(false)
    );
    const placed: ArrowTileData[] = [];
    const allowedCells: Array<[number, number]> = [];

    for (let r = 0; r < bp.rows; r++) {
      for (let c = 0; c < bp.cols; c++) {
        if (isCellAllowed(r, c, bp.rows, bp.cols, bp.shape)) {
          allowedCells.push([r, c]);
        }
      }
    }

    const goal = Math.min(bp.targetTiles, allowedCells.length);

    while (placed.length < goal) {
      const candidates: Array<{ r: number; c: number; dir: Direction; weight: number }> = [];

      for (const [r, c] of allowedCells) {
        if (occupied[r][c]) continue;
        const blocksCount = countBlockedEarlierTiles(r, c, placed);

        for (const dir of ALL_DIRS) {
          if (isRayEmpty(r, c, dir, bp.rows, bp.cols, occupied)) {
            // Higher weight when blocking earlier arrows (creates interlocking chains)
            const weight = 1 + blocksCount * (1.8 + bp.interlockBias * 5.2);
            // Tiny bias against pointing directly away from edge if we already have plenty of open tiles
            candidates.push({ r, c, dir, weight });
          }
        }
      }

      if (candidates.length === 0) {
        break;
      }

      // Weighted random pick
      let totalWeight = 0;
      for (const cand of candidates) {
        totalWeight += cand.weight;
      }
      let roll = rng() * totalWeight;
      let chosen = candidates[candidates.length - 1];
      for (const cand of candidates) {
        roll -= cand.weight;
        if (roll <= 0) {
          chosen = cand;
          break;
        }
      }

      occupied[chosen.r][chosen.c] = true;
      placed.push({
        id: `L${bp.id}-${chosen.r}-${chosen.c}`,
        row: chosen.r,
        col: chosen.c,
        direction: chosen.dir,
      });
    }

    const analysis = analyzeSolvability(placed, bp.rows, bp.cols);
    if (!analysis.solvable) continue;

    // Score favors reaching exact target tile count AND deeper cascade waves on higher levels
    const countDiff = Math.abs(goal - placed.length);
    const waveWeight = bp.interlockBias * 38;
    const score = (goal - countDiff * 6) * 20 + analysis.waves * waveWeight - analysis.initialOpenCount * (bp.interlockBias * 3);

    if (score > bestScore) {
      bestScore = score;
      bestTiles = placed;
      bestAnalysis = analysis;
    }

    // Early accept if exact target met with strong wave count
    if (placed.length === goal && analysis.waves >= Math.min(2 + Math.floor(bp.id / 5), 6)) {
      break;
    }
  }

  return {
    id: bp.id,
    rows: bp.rows,
    cols: bp.cols,
    tier: bp.tier,
    title: bp.title,
    tiles: bestTiles,
    waves: bestAnalysis.waves,
    initialOpenCount: bestAnalysis.initialOpenCount,
  };
}

/** Handcrafted Level 1 so the opening board teaches the rule visually on first tap */
function createLevelOne(): LevelDefinition {
  const tiles: ArrowTileData[] = [
    { id: 'L1-0-1', row: 0, col: 1, direction: 'UP' },
    { id: 'L1-1-0', row: 1, col: 0, direction: 'LEFT' },
    { id: 'L1-1-1', row: 1, col: 1, direction: 'RIGHT' },
    { id: 'L1-1-2', row: 1, col: 2, direction: 'UP' },
    { id: 'L1-2-1', row: 2, col: 1, direction: 'DOWN' },
  ];
  const analysis = analyzeSolvability(tiles, 3, 3);
  return {
    id: 1,
    rows: 3,
    cols: 3,
    tier: 'Warmup',
    title: 'First Steps',
    tiles,
    waves: analysis.waves,
    initialOpenCount: analysis.initialOpenCount,
  };
}

const BLUEPRINTS: LevelBlueprint[] = [
  // Warmup (1–4)
  { id: 2, rows: 3, cols: 3, targetTiles: 7, tier: 'Warmup', title: 'Clear Lane', seed: 102, interlockBias: 0.35 },
  { id: 3, rows: 4, cols: 4, targetTiles: 8, tier: 'Warmup', title: 'Crossroads', seed: 203, interlockBias: 0.4, shape: 'corners' },
  { id: 4, rows: 4, cols: 4, targetTiles: 10, tier: 'Warmup', title: 'Garden Gate', seed: 304, interlockBias: 0.5 },

  // Breeze (5–8)
  { id: 5, rows: 4, cols: 4, targetTiles: 12, tier: 'Breeze', title: 'Pinwheel', seed: 405, interlockBias: 0.65 },
  { id: 6, rows: 4, cols: 4, targetTiles: 14, tier: 'Breeze', title: 'Tight Turn', seed: 506, interlockBias: 0.78 },
  { id: 7, rows: 5, cols: 5, targetTiles: 13, tier: 'Breeze', title: 'Starlight', seed: 607, interlockBias: 0.6, shape: 'diamond' },
  { id: 8, rows: 5, cols: 5, targetTiles: 16, tier: 'Breeze', title: 'Courtyard', seed: 708, interlockBias: 0.72, shape: 'frame' },

  // Twist (9–14)
  { id: 9, rows: 5, cols: 5, targetTiles: 19, tier: 'Twist', title: 'Traffic Jam', seed: 809, interlockBias: 0.8 },
  { id: 10, rows: 5, cols: 5, targetTiles: 21, tier: 'Twist', title: 'Slipstream', seed: 910, interlockBias: 0.88, shape: 'corners' },
  { id: 11, rows: 5, cols: 5, targetTiles: 23, tier: 'Twist', title: 'Switchback', seed: 1011, interlockBias: 0.92 },
  { id: 12, rows: 6, cols: 6, targetTiles: 22, tier: 'Twist', title: 'Windmill', seed: 1112, interlockBias: 0.82, shape: 'cross' },
  { id: 13, rows: 6, cols: 6, targetTiles: 25, tier: 'Twist', title: 'Relay Rush', seed: 1213, interlockBias: 0.85 },
  { id: 14, rows: 6, cols: 6, targetTiles: 27, tier: 'Twist', title: 'Hourglass', seed: 1314, interlockBias: 0.9, shape: 'hourglass' },

  // Master (15–19)
  { id: 15, rows: 6, cols: 6, targetTiles: 30, tier: 'Master', title: 'Cascade', seed: 1415, interlockBias: 0.92 },
  { id: 16, rows: 6, cols: 6, targetTiles: 32, tier: 'Master', title: 'Locked In', seed: 1516, interlockBias: 0.96, shape: 'corners' },
  { id: 17, rows: 6, cols: 6, targetTiles: 34, tier: 'Master', title: 'Dominoes', seed: 1617, interlockBias: 1.0 },
  { id: 18, rows: 7, cols: 7, targetTiles: 33, tier: 'Master', title: 'Labyrinth', seed: 1718, interlockBias: 0.92, shape: 'frame' },
  { id: 19, rows: 7, cols: 7, targetTiles: 36, tier: 'Master', title: 'Skybridge', seed: 1819, interlockBias: 0.96 },

  // Grandmaster (20–24)
  { id: 20, rows: 7, cols: 7, targetTiles: 39, tier: 'Grandmaster', title: 'Citadel', seed: 1920, interlockBias: 1.0, shape: 'cross' },
  { id: 21, rows: 7, cols: 7, targetTiles: 42, tier: 'Grandmaster', title: 'Vortex', seed: 2021, interlockBias: 1.0 },
  { id: 22, rows: 7, cols: 7, targetTiles: 45, tier: 'Grandmaster', title: 'Avalanche', seed: 2122, interlockBias: 1.0 },
  { id: 23, rows: 8, cols: 8, targetTiles: 46, tier: 'Grandmaster', title: 'Prism Grid', seed: 2223, interlockBias: 1.0, shape: 'corners' },
  { id: 24, rows: 8, cols: 8, targetTiles: 52, tier: 'Grandmaster', title: 'Grand Escape', seed: 2324, interlockBias: 1.0 },
];

export const LEVELS: LevelDefinition[] = [
  createLevelOne(),
  ...BLUEPRINTS.map(generateFromBlueprint),
];

export const TOTAL_LEVELS = LEVELS.length;

export function getLevelById(id: number): LevelDefinition {
  return LEVELS.find((lvl) => lvl.id === id) ?? LEVELS[0];
}
