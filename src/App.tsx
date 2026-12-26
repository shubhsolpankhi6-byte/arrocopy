import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdMob, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';
import { Lightbulb, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Backdrop } from './components/Backdrop';
import { BurstParticle, FloatingPop, GameBoard, spawnTileParticles } from './components/GameBoard';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { LevelSelect } from './components/LevelSelect';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { soundEngine, triggerHaptic } from './game/audio';
import {
  buildOccupancyMap,
  calculateCompletionBonus,
  calculateStars,
  calculateTileScore,
  findBlocker,
  pickHintTile,
} from './game/engine';
import { getLevelById, TOTAL_LEVELS } from './game/levels';
import { clearProgress, loadProgress, saveProgress } from './game/storage';
import {
  ArrowTileData,
  DIRECTION_STYLES,
  GameSettings,
  PlayerProgress,
  ScreenState,
  THEME_PALETTES,
} from './game/types';

interface CompletionSummary {
  levelId: number;
  levelTitle: string;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  stars: number;
  mistakes: number;
  maxCombo: number;
}

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    soundEngine.setEnabled(loaded.settings.soundEnabled);
    return loaded;
  });

  const [screen, setScreen] = useState<ScreenState>('MENU');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const initializeAds = async () => {
      try {
        await AdMob.initialize();

        if (screen === 'MENU') {
          await AdMob.showBanner({
            adId: 'ca-app-pub-3940256099942544/6300978111',
            adSize: BannerAdSize.ADAPTIVE_BANNER,
            position: BannerAdPosition.BOTTOM_CENTER,
            margin: 0,
          });
        } else {
          await AdMob.hideBanner();
        }
      } catch (error) {
        console.error('AdMob error:', error);
      }
    };

    initializeAds();

    return () => {
      AdMob.hideBanner();
    };
  }, [screen]);

  // Active gameplay state
  const [activeLevelId, setActiveLevelId] = useState<number>(progress.currentLevel);
  const [boardVersion, setBoardVersion] = useState(0);
  const [tiles, setTiles] = useState<ArrowTileData[]>([]);
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set());
  const [shakingId, setShakingId] = useState<string | null>(null);
  const [blockerId, setBlockerId] = useState<string | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [floatingPops, setFloatingPops] = useState<FloatingPop[]>([]);
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [completion, setCompletion] = useState<CompletionSummary | null>(null);

  const level = useMemo(() => getLevelById(activeLevelId), [activeLevelId]);
  const palette = THEME_PALETTES[progress.settings.theme];

  // Track refs so rapid multi-taps always read fresh state and clean up timers safely
  const timersRef = useRef<number[]>([]);
  const fxIdRef = useRef(1);
  const tilesRef = useRef<ArrowTileData[]>([]);
  const exitingRef = useRef<Set<string>>(new Set());
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const mistakesRef = useRef(0);
  const levelCompleteQueuedRef = useRef(false);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Persist progress whenever it updates
  useEffect(() => {
    soundEngine.setEnabled(progress.settings.soundEnabled);
    saveProgress(progress);
  }, [progress]);

  const startLevel = useCallback(
    (levelId: number) => {
      clearAllTimers();
      const target = getLevelById(levelId);
      const freshTiles = target.tiles.map((t) => ({ ...t }));

      tilesRef.current = freshTiles;
      exitingRef.current = new Set();
      scoreRef.current = 0;
      comboRef.current = 0;
      maxComboRef.current = 0;
      mistakesRef.current = 0;
      levelCompleteQueuedRef.current = false;

      setActiveLevelId(target.id);
      setTiles(freshTiles);
      setExitingIds(new Set());
      setShakingId(null);
      setBlockerId(null);
      setHintId(null);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setMistakes(0);
      setFloatingPops([]);
      setParticles([]);
      setCompletion(null);
      setBoardVersion((v) => v + 1);
      setScreen('PLAYING');

      setProgress((prev) => ({
        ...prev,
        currentLevel: target.id,
      }));
    },
    [clearAllTimers]
  );

  const handleTileTap = useCallback(
    (tile: ArrowTileData) => {
      if (screen !== 'PLAYING' || levelCompleteQueuedRef.current) return;
      if (exitingRef.current.has(tile.id)) return;

      // Active (non-exiting) tiles determine path clearance for snappy chaining
      const activeTiles = tilesRef.current.filter((t) => !exitingRef.current.has(t.id));
      const occupancy = buildOccupancyMap(activeTiles);
      const blocker = findBlocker(tile, level.rows, level.cols, occupancy);

      if (blocker) {
        // Blocked! Show shake on tapped arrow + bump recoil on the blocking arrow
        soundEngine.playBlocked();
        triggerHaptic([28, 28, 28], progress.settings.hapticsEnabled);

        comboRef.current = 0;
        mistakesRef.current += 1;
        setCombo(0);
        setMistakes(mistakesRef.current);

        setShakingId(null);
        setBlockerId(null);
        window.requestAnimationFrame(() => {
          setShakingId(tile.id);
          setBlockerId(blocker.id);
        });

        schedule(() => {
          setShakingId((cur) => (cur === tile.id ? null : cur));
          setBlockerId((cur) => (cur === blocker.id ? null : cur));
        }, 360);
        return;
      }

      // Path is clear — launch arrow out of the board!
      const nextCombo = comboRef.current + 1;
      comboRef.current = nextCombo;
      if (nextCombo > maxComboRef.current) {
        maxComboRef.current = nextCombo;
      }
      const gained = calculateTileScore(nextCombo, level.id);
      const nextScore = scoreRef.current + gained;
      scoreRef.current = nextScore;

      const nextExiting = new Set(exitingRef.current);
      nextExiting.add(tile.id);
      exitingRef.current = nextExiting;

      setCombo(nextCombo);
      setMaxCombo(maxComboRef.current);
      setScore(nextScore);
      setHintId((cur) => (cur === tile.id ? null : cur));
      setExitingIds(new Set(nextExiting));

      soundEngine.playEscape(nextCombo);
      triggerHaptic(14, progress.settings.hapticsEnabled);

      // Spawn particle burst & floating score pop
      const baseFxId = fxIdRef.current;
      fxIdRef.current += 12;
      const newParticles = spawnTileParticles(tile, baseFxId);
      const popId = baseFxId + 10;
      const newPop: FloatingPop = {
        id: popId,
        row: tile.row,
        col: tile.col,
        text: nextCombo >= 3 ? `+${gained} ×${nextCombo}` : `+${gained}`,
        color: DIRECTION_STYLES[tile.direction].face,
      };

      setParticles((prev) => [...prev, ...newParticles]);
      setFloatingPops((prev) => [...prev, newPop]);

      schedule(() => {
        const removeIds = new Set(newParticles.map((p) => p.id));
        setParticles((prev) => prev.filter((p) => !removeIds.has(p.id)));
      }, 520);

      schedule(() => {
        setFloatingPops((prev) => prev.filter((p) => p.id !== popId));
      }, 780);

      // Remove arrow after exit animation completes
      schedule(() => {
        const updated = tilesRef.current.filter((t) => t.id !== tile.id);
        tilesRef.current = updated;
        setTiles(updated);
        const cleanedExiting = new Set(exitingRef.current);
        cleanedExiting.delete(tile.id);
        exitingRef.current = cleanedExiting;
        setExitingIds(new Set(cleanedExiting));
      }, 360);

      // Check if all arrows have been launched
      const remainingCount = tilesRef.current.filter((t) => !nextExiting.has(t.id)).length;
      if (remainingCount === 0) {
        levelCompleteQueuedRef.current = true;
        const finalMistakes = mistakesRef.current;
        const finalMaxCombo = maxComboRef.current;
        const bonus = calculateCompletionBonus(finalMistakes, level.id, level.tiles.length);
        const finalScore = nextScore + bonus;
        const stars = calculateStars(finalMistakes);

        schedule(() => {
          soundEngine.playVictory();
          triggerHaptic([30, 40, 60], progress.settings.hapticsEnabled);

          setProgress((prev) => {
            const prevRec = prev.records[level.id];
            const isNewBest = !prevRec || finalScore > prevRec.bestScore;
            const updatedRecord = {
              completed: true,
              stars: Math.max(prevRec?.stars ?? 0, stars),
              bestScore: Math.max(prevRec?.bestScore ?? 0, finalScore),
              bestMistakes: prevRec ? Math.min(prevRec.bestMistakes, finalMistakes) : finalMistakes,
            };
            const nextRecords = {
              ...prev.records,
              [level.id]: updatedRecord,
            };
            const totalBestScore = Object.values(nextRecords).reduce((sum, r) => sum + r.bestScore, 0);
            const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(prev.unlockedLevel, level.id + 1));
            const nextCurrent = level.id < TOTAL_LEVELS ? level.id + 1 : level.id;

            setCompletion({
              levelId: level.id,
              levelTitle: level.title,
              score: finalScore,
              bestScore: updatedRecord.bestScore,
              isNewBest,
              stars,
              mistakes: finalMistakes,
              maxCombo: finalMaxCombo,
            });

            return {
              ...prev,
              unlockedLevel: nextUnlocked,
              currentLevel: nextCurrent,
              totalBestScore,
              records: nextRecords,
            };
          });

          setScreen('COMPLETE');
        }, 420);
      }
    },
    [level, progress.settings.hapticsEnabled, schedule, screen]
  );

  const handleHint = useCallback(() => {
    if (screen !== 'PLAYING' || levelCompleteQueuedRef.current) return;
    const active = tilesRef.current.filter((t) => !exitingRef.current.has(t.id));
    const best = pickHintTile(active, level.rows, level.cols);
    if (best) {
      soundEngine.playHint();
      setHintId(best.id);
    }
  }, [level.cols, level.rows, screen]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    if (patch.soundEnabled === undefined) {
      soundEngine.playClick();
    } else if (patch.soundEnabled) {
      soundEngine.setEnabled(true);
      soundEngine.playClick();
    }
    setProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextSound = !prev.settings.soundEnabled;

      soundEngine.setEnabled(nextSound);

      if (nextSound) {
        soundEngine.playClick();
      }

      return {
        ...prev,
        settings: {
          ...prev.settings,
          soundEnabled: nextSound,
        },
      };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    clearAllTimers();
    const fresh = clearProgress();
    soundEngine.setEnabled(fresh.settings.soundEnabled);
    setProgress(fresh);
    setActiveLevelId(1);
    setSettingsOpen(false);
    setScreen('MENU');
  }, [clearAllTimers]);

  // Handy keyboard shortcuts for desktop play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === 'Escape') setSettingsOpen(false);
        return;
      }
      if (screen === 'PLAYING') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          soundEngine.playClick();
          setScreen('PAUSED');
        } else if (e.key === 'r' || e.key === 'R') {
          soundEngine.playClick();
          startLevel(level.id);
        } else if (e.key === 'h' || e.key === 'H') {
          handleHint();
        }
      } else if (screen === 'PAUSED' && e.key === 'Escape') {
        soundEngine.playClick();
        setScreen('PLAYING');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHint, level.id, screen, settingsOpen, startLevel]);

  const remainingArrows = tiles.filter((t) => !exitingIds.has(t.id)).length;
  const totalArrows = level.tiles.length;
  const clearedArrows = totalArrows - remainingArrows;
  const progressPct = totalArrows > 0 ? Math.round((clearedArrows / totalArrows) * 100) : 0;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden">
      <Backdrop theme={progress.settings.theme} />

      {screen === 'MENU' && (
        <MainMenu
          progress={progress}
          onPlay={() => {
            soundEngine.playClick();
            startLevel(progress.currentLevel);
          }}
          onOpenLevels={() => {
            soundEngine.playClick();
            setScreen('LEVEL_SELECT');
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          onToggleSound={handleToggleSound}
        />
      )}

      {screen === 'LEVEL_SELECT' && (
        <LevelSelect
          progress={progress}
          onSelectLevel={(id) => {
            soundEngine.playClick();
            startLevel(id);
          }}
          onBack={() => {
            soundEngine.playClick();
            setScreen('MENU');
          }}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'COMPLETE') && (
        <main className="mx-auto flex h-dvh w-full max-w-2xl flex-col justify-between px-4 py-3 sm:px-6 sm:py-5">
          {/* Compact Top Gameplay HUD */}
          <header className="flex shrink-0 items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScreen('PAUSED');
              }}
              aria-label="Pause game"
              className="btn-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
              style={{
                background: palette.cardBg,
                color: palette.textPrimary,
                boxShadow: palette.isDark
                  ? '0 4px 0 0 rgba(15,23,42,0.85)'
                  : '0 4px 0 0 rgba(148,163,184,0.42)',
              }}
            >
              <Pause className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 flex-1 flex-col items-center px-2">
              <div className="flex items-baseline gap-2">
                <span
                  className="font-display text-lg font-bold leading-tight whitespace-nowrap sm:text-xl"
                  style={{ color: palette.textPrimary }}
                >
                  Level {level.id}
                </span>
                <span
                  className="truncate text-xs font-semibold sm:text-sm"
                  style={{ color: palette.textSecondary }}
                >
                  {level.title}
                </span>
              </div>
              {/* Smooth progress bar */}
              <div
                className="mt-1.5 h-2 w-full max-w-[200px] overflow-hidden rounded-full"
                style={{
                  background: palette.isDark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.72)',
                }}
                aria-label={`${clearedArrows} of ${totalArrows} arrows cleared`}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-250 ease-out"
                  style={{
                    width: `${progressPct}%`,
                    background: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
                  }}
                />
              </div>
            </div>

            <div className="flex min-w-[72px] shrink-0 flex-col items-end">
              <span
                className="font-display text-xl font-bold leading-none tabular-nums sm:text-2xl"
                style={{ color: palette.textPrimary }}
              >
                {score.toLocaleString()}
              </span>
              <span
                className="mt-1 text-[11px] font-bold leading-none tabular-nums"
                style={{
                  color: combo >= 2 ? '#10B981' : palette.textSecondary,
                }}
              >
                {combo >= 2 ? `×${combo} combo` : `${remainingArrows} left`}
              </span>
            </div>
          </header>

          {/* Subtle instructional line on Level 1 opening */}
          <div className="my-1.5 shrink-0 text-center">
            <p
              className="text-xs font-semibold sm:text-sm"
              style={{ color: palette.textSecondary }}
            >
              {level.id === 1 && clearedArrows === 0
                ? 'Tap an arrow with an open path to the edge'
                : mistakes === 0
                  ? `${level.tier} · No blocked taps yet`
                  : `${level.tier} · ${mistakes} blocked`}
            </p>
          </div>

          {/* Centered Responsive Puzzle Board */}
          <div className="flex min-h-0 flex-1 items-center justify-center py-2">
            <GameBoard
              key={`${level.id}-${boardVersion}`}
              level={level}
              tiles={tiles}
              exitingIds={exitingIds}
              shakingId={shakingId}
              blockerId={blockerId}
              hintId={hintId}
              highlightReady={progress.settings.highlightReady}
              theme={progress.settings.theme}
              floatingPops={floatingPops}
              particles={particles}
              disabled={screen !== 'PLAYING'}
              onTileTap={handleTileTap}
            />
          </div>

          {/* Thumb-Zone Bottom Controls */}
          <footer className="flex shrink-0 items-center justify-center gap-3 pt-2 pb-1">
            <button
              type="button"
              onClick={handleHint}
              disabled={screen !== 'PLAYING' || remainingArrows === 0}
              className="btn-3d font-display flex h-12 min-w-[104px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-white disabled:opacity-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80"
              style={{
                background: 'linear-gradient(180deg, #FBBF24 0%, #F59E0B 100%)',
                boxShadow: '0 4px 0 0 #B45309',
              }}
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              <span className="whitespace-nowrap">Hint</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={progress.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="btn-3d flex h-12 w-12 items-center justify-center rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
              style={{
                background: palette.cardBg,
                color: palette.textPrimary,
                boxShadow: palette.isDark
                  ? '0 4px 0 0 rgba(15,23,42,0.85)'
                  : '0 4px 0 0 rgba(148,163,184,0.42)',
              }}
            >
              {progress.settings.soundEnabled ? (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5 opacity-60" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                startLevel(level.id);
              }}
              className="btn-3d font-display flex h-12 min-w-[112px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
              style={{
                background: palette.cardBg,
                color: palette.textPrimary,
                boxShadow: palette.isDark
                  ? '0 4px 0 0 rgba(15,23,42,0.85)'
                  : '0 4px 0 0 rgba(148,163,184,0.42)',
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="whitespace-nowrap">Restart</span>
            </button>
          </footer>
        </main>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={progress.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundEngine.playClick();
            setSettingsOpen(false);
          }}
        />
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          levelId={level.id}
          theme={progress.settings.theme}
          soundEnabled={progress.settings.soundEnabled}
          onResume={() => {
            soundEngine.playClick();
            setScreen('PLAYING');
          }}
          onRestart={() => {
            soundEngine.playClick();
            startLevel(level.id);
          }}
          onLevels={() => {
            soundEngine.playClick();
            setScreen('LEVEL_SELECT');
          }}
          onMenu={() => {
            soundEngine.playClick();
            setScreen('MENU');
          }}
          onToggleSound={handleToggleSound}
        />
      )}

      {screen === 'COMPLETE' && completion && (
        <LevelCompleteModal
          levelId={completion.levelId}
          levelTitle={completion.levelTitle}
          score={completion.score}
          bestScore={completion.bestScore}
          isNewBest={completion.isNewBest}
          stars={completion.stars}
          mistakes={completion.mistakes}
          maxCombo={completion.maxCombo}
          theme={progress.settings.theme}
          onNextLevel={() => {
            soundEngine.playClick();
            startLevel(Math.min(TOTAL_LEVELS, completion.levelId + 1));
          }}
          onReplay={() => {
            soundEngine.playClick();
            startLevel(completion.levelId);
          }}
          onLevels={() => {
            soundEngine.playClick();
            setScreen('LEVEL_SELECT');
          }}
        />
      )}
    </div>
  );
}