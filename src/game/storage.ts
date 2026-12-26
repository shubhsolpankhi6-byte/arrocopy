import { TOTAL_LEVELS } from './levels';
import { LevelRecord, PlayerProgress, ThemeId } from './types';

const STORAGE_KEY = 'arrow_escape_progress_v1';

export function createDefaultProgress(): PlayerProgress {
  return {
    unlockedLevel: 1,
    currentLevel: 1,
    totalBestScore: 0,
    records: {},
    settings: {
      soundEnabled: true,
      hapticsEnabled: true,
      highlightReady: false,
      theme: 'sky',
    },
  };
}

function isValidTheme(value: unknown): value is ThemeId {
  return value === 'sky' || value === 'sunset' || value === 'midnight';
}

export function loadProgress(): PlayerProgress {
  const fallback = createDefaultProgress();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const unlockedLevel =
      typeof parsed.unlockedLevel === 'number' && Number.isFinite(parsed.unlockedLevel)
        ? Math.min(Math.max(1, Math.floor(parsed.unlockedLevel)), TOTAL_LEVELS)
        : 1;

    const currentLevel =
      typeof parsed.currentLevel === 'number' && Number.isFinite(parsed.currentLevel)
        ? Math.min(Math.max(1, Math.floor(parsed.currentLevel)), unlockedLevel)
        : 1;

    const records: Record<number, LevelRecord> = {};
    if (parsed.records && typeof parsed.records === 'object') {
      for (const [key, val] of Object.entries(parsed.records)) {
        const levelId = Number(key);
        if (!Number.isInteger(levelId) || levelId < 1 || levelId > TOTAL_LEVELS) continue;
        if (val && typeof val === 'object') {
          const rec = val as Partial<LevelRecord>;
          records[levelId] = {
            completed: Boolean(rec.completed),
            stars: typeof rec.stars === 'number' ? Math.min(3, Math.max(1, Math.floor(rec.stars))) : 1,
            bestScore: typeof rec.bestScore === 'number' && rec.bestScore >= 0 ? Math.floor(rec.bestScore) : 0,
            bestMistakes: typeof rec.bestMistakes === 'number' && rec.bestMistakes >= 0 ? Math.floor(rec.bestMistakes) : 0,
          };
        }
      }
    }

    const totalBestScore = Object.values(records).reduce((sum, r) => sum + r.bestScore, 0);

    return {
      unlockedLevel,
      currentLevel,
      totalBestScore,
      records,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? true,
        highlightReady: parsed.settings?.highlightReady ?? false,
        theme: isValidTheme(parsed.settings?.theme) ? parsed.settings.theme : 'sky',
      },
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage quota full or disabled — continue gracefully in memory
  }
}

export function clearProgress(): PlayerProgress {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function getTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.records).reduce((sum, r) => sum + (r.completed ? r.stars : 0), 0);
}
