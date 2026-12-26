export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type ScreenState = 'MENU' | 'PLAYING' | 'LEVEL_SELECT' | 'PAUSED' | 'COMPLETE';

export type ThemeId = 'sky' | 'sunset' | 'midnight';

export type DifficultyTier = 'Warmup' | 'Breeze' | 'Twist' | 'Master' | 'Grandmaster';

export interface ArrowTileData {
  id: string;
  row: number;
  col: number;
  direction: Direction;
}

export interface LevelDefinition {
  id: number;
  rows: number;
  cols: number;
  tier: DifficultyTier;
  title: string;
  /** Playable mask holes excluded from the board (purely empty space) */
  tiles: ArrowTileData[];
  /** Number of cascade waves when clearing all available arrows per wave */
  waves: number;
  /** Number of immediately free arrows at level start */
  initialOpenCount: number;
}

export interface LevelRecord {
  completed: boolean;
  stars: number; // 1..3
  bestScore: number;
  bestMistakes: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  highlightReady: boolean;
  theme: ThemeId;
}

export interface PlayerProgress {
  unlockedLevel: number; // 1-based max unlocked level id
  currentLevel: number; // last played or next level
  totalBestScore: number;
  records: Record<number, LevelRecord>;
  settings: GameSettings;
}

export interface DirectionStyle {
  label: string;
  symbol: string;
  face: string;
  faceLight: string;
  bevel: string;
  glow: string;
  text: string;
  particle: string;
  dx: number;
  dy: number;
  rotationDeg: number;
}

export const DIRECTION_STYLES: Record<Direction, DirectionStyle> = {
  UP: {
    label: 'Up',
    symbol: '↑',
    face: '#10B981',
    faceLight: '#34D399',
    bevel: '#047857',
    glow: 'rgba(16, 185, 129, 0.45)',
    text: '#FFFFFF',
    particle: '#6EE7B7',
    dx: 0,
    dy: -1,
    rotationDeg: 0,
  },
  RIGHT: {
    label: 'Right',
    symbol: '→',
    face: '#3B82F6',
    faceLight: '#60A5FA',
    bevel: '#1D4ED8',
    glow: 'rgba(59, 130, 246, 0.45)',
    text: '#FFFFFF',
    particle: '#93C5FD',
    dx: 1,
    dy: 0,
    rotationDeg: 90,
  },
  DOWN: {
    label: 'Down',
    symbol: '↓',
    face: '#F43F5E',
    faceLight: '#FB7185',
    bevel: '#BE123C',
    glow: 'rgba(244, 63, 94, 0.45)',
    text: '#FFFFFF',
    particle: '#FDA4AF',
    dx: 0,
    dy: 1,
    rotationDeg: 180,
  },
  LEFT: {
    label: 'Left',
    symbol: '←',
    face: '#F59E0B',
    faceLight: '#FBBF24',
    bevel: '#B45309',
    glow: 'rgba(245, 158, 11, 0.45)',
    text: '#FFFFFF',
    particle: '#FDE68A',
    dx: -1,
    dy: 0,
    rotationDeg: 270,
  },
};

export interface ThemePalette {
  id: ThemeId;
  name: string;
  bgGradient: string;
  boardBg: string;
  boardBorder: string;
  boardShadow: string;
  cellBg: string;
  cellShadow: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  accentDark: string;
  isDark: boolean;
  swatchTop: string;
  swatchBottom: string;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  sky: {
    id: 'sky',
    name: 'Sky',
    bgGradient: 'linear-gradient(165deg, #E0F2FE 0%, #BAE6FD 48%, #93C5FD 100%)',
    boardBg: 'rgba(255, 255, 255, 0.88)',
    boardBorder: 'rgba(255, 255, 255, 0.95)',
    boardShadow: '0 22px 45px -16px rgba(15, 65, 125, 0.28), 0 8px 0 0 rgba(148, 197, 238, 0.9)',
    cellBg: '#EFF6FF',
    cellShadow: 'inset 0 2px 4px rgba(15, 65, 125, 0.08)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    cardBorder: 'rgba(255, 255, 255, 0.9)',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    accent: '#2563EB',
    accentDark: '#1D4ED8',
    isDark: false,
    swatchTop: '#E0F2FE',
    swatchBottom: '#60A5FA',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    bgGradient: 'linear-gradient(165deg, #FEF3C7 0%, #FDE68A 35%, #FDBA74 72%, #FB923C 100%)',
    boardBg: 'rgba(255, 251, 245, 0.9)',
    boardBorder: 'rgba(255, 255, 255, 0.92)',
    boardShadow: '0 22px 45px -16px rgba(154, 52, 18, 0.28), 0 8px 0 0 rgba(251, 186, 116, 0.85)',
    cellBg: '#FFF7ED',
    cellShadow: 'inset 0 2px 4px rgba(154, 52, 18, 0.08)',
    cardBg: 'rgba(255, 252, 247, 0.95)',
    cardBorder: 'rgba(255, 255, 255, 0.88)',
    textPrimary: '#431407',
    textSecondary: '#7C2D12',
    accent: '#EA580C',
    accentDark: '#C2410C',
    isDark: false,
    swatchTop: '#FEF3C7',
    swatchBottom: '#FB923C',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    bgGradient: 'linear-gradient(165deg, #0F172A 0%, #1E293B 55%, #172554 100%)',
    boardBg: 'rgba(30, 41, 59, 0.88)',
    boardBorder: 'rgba(71, 85, 105, 0.55)',
    boardShadow: '0 24px 50px -16px rgba(0, 0, 0, 0.65), 0 8px 0 0 rgba(15, 23, 42, 0.95)',
    cellBg: 'rgba(15, 23, 42, 0.62)',
    cellShadow: 'inset 0 2px 5px rgba(0, 0, 0, 0.4)',
    cardBg: 'rgba(30, 41, 59, 0.95)',
    cardBorder: 'rgba(71, 85, 105, 0.5)',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    accent: '#3B82F6',
    accentDark: '#1D4ED8',
    isDark: true,
    swatchTop: '#0F172A',
    swatchBottom: '#1D4ED8',
  },
};
