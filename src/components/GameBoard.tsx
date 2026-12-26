import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { getClearTiles, getExitTranslation } from '../game/engine';
import { ArrowTileData, DIRECTION_STYLES, LevelDefinition, THEME_PALETTES, ThemeId } from '../game/types';
import { ArrowTile } from './ArrowTile';

export interface FloatingPop {
  id: number;
  row: number;
  col: number;
  text: string;
  color: string;
}

export interface BurstParticle {
  id: number;
  row: number;
  col: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
}

interface GameBoardProps {
  level: LevelDefinition;
  tiles: ArrowTileData[];
  exitingIds: Set<string>;
  shakingId: string | null;
  blockerId: string | null;
  hintId: string | null;
  highlightReady: boolean;
  theme: ThemeId;
  floatingPops: FloatingPop[];
  particles: BurstParticle[];
  disabled: boolean;
  onTileTap: (tile: ArrowTileData) => void;
}

export function GameBoard({
  level,
  tiles,
  exitingIds,
  shakingId,
  blockerId,
  hintId,
  highlightReady,
  theme,
  floatingPops,
  particles,
  disabled,
  onTileTap,
}: GameBoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 360, h: 360 });
  const palette = THEME_PALETTES[theme];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize({ w: rect.width, h: rect.height });
      }
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const boardPadding = level.cols >= 7 ? 12 : 16;
  const gap = level.cols >= 7 ? 6 : level.cols >= 5 ? 8 : 10;

  const { cellSize, gridWidth, gridHeight } = useMemo(() => {
    const maxAvailW = Math.max(220, boxSize.w - boardPadding * 2 - 12);
    const maxAvailH = Math.max(220, boxSize.h - boardPadding * 2 - 12);
    const maxCap = level.cols <= 4 ? 78 : level.cols <= 6 ? 68 : 58;

    const cellByW = Math.floor((maxAvailW - gap * (level.cols - 1)) / level.cols);
    const cellByH = Math.floor((maxAvailH - gap * (level.rows - 1)) / level.rows);
    const computed = Math.max(28, Math.min(cellByW, cellByH, maxCap));

    return {
      cellSize: computed,
      gridWidth: computed * level.cols + gap * (level.cols - 1),
      gridHeight: computed * level.rows + gap * (level.rows - 1),
    };
  }, [boxSize.w, boxSize.h, boardPadding, gap, level.cols, level.rows]);

  const cellStep = cellSize + gap;

  const readyIdSet = useMemo(() => {
    if (!highlightReady) return new Set<string>();
    const active = tiles.filter((t) => !exitingIds.has(t.id));
    return new Set(getClearTiles(active, level.rows, level.cols).map((t) => t.id));
  }, [highlightReady, tiles, exitingIds, level.rows, level.cols]);

  // Subtle recessed background grid wells
  const wells = useMemo(() => {
    const result: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        result.push({ r, c });
      }
    }
    return result;
  }, [level.rows, level.cols]);

  const wellRadius = Math.max(8, Math.round(cellSize * 0.24));

  return (
    <div
      ref={containerRef}
      className="relative flex h-full min-h-[260px] w-full flex-1 items-center justify-center overflow-visible"
    >
      <div
        className="relative transition-[background,box-shadow] duration-300"
        style={{
          padding: `${boardPadding}px`,
          borderRadius: `${Math.max(22, Math.round(wellRadius * 1.9))}px`,
          background: palette.boardBg,
          border: `2px solid ${palette.boardBorder}`,
          boxShadow: palette.boardShadow,
          backdropFilter: 'blur(12px)',
        }}
      >
        <div
          className="relative overflow-visible"
          style={{ width: `${gridWidth}px`, height: `${gridHeight}px` }}
        >
          {/* Recessed wells */}
          {wells.map(({ r, c }) => (
            <div
              key={`well-${r}-${c}`}
              className="pointer-events-none absolute"
              style={{
                left: `${c * cellStep}px`,
                top: `${r * cellStep}px`,
                width: `${cellSize}px`,
                height: `${cellSize}px`,
                borderRadius: `${wellRadius}px`,
                background: palette.cellBg,
                boxShadow: palette.cellShadow,
              }}
            />
          ))}

          {/* Active & exiting arrow tiles */}
          {tiles.map((tile, idx) => {
            const isExiting = exitingIds.has(tile.id);
            const exitOffset = isExiting
              ? getExitTranslation(tile.direction, tile.row, tile.col, level.rows, level.cols, cellStep)
              : undefined;
            const enterDelayMs = Math.min(idx * 16, 260);

            return (
              <ArrowTile
                key={tile.id}
                tile={tile}
                cellSize={cellSize}
                gap={gap}
                enterDelayMs={enterDelayMs}
                isExiting={isExiting}
                exitOffset={exitOffset}
                isShaking={shakingId === tile.id}
                isBlockerFlash={blockerId === tile.id}
                isHinted={hintId === tile.id}
                isReadyAssist={readyIdSet.has(tile.id)}
                disabled={disabled}
                onTap={onTileTap}
              />
            );
          })}

          {/* Particle bursts */}
          {particles.map((p) => {
            const pStyle: CSSProperties = {
              position: 'absolute',
              left: `${p.col * cellStep + cellSize / 2}px`,
              top: `${p.row * cellStep + cellSize / 2}px`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              borderRadius: '9999px',
              background: p.color,
              pointerEvents: 'none',
              zIndex: 40,
              ['--dx' as string]: `${p.dx}px`,
              ['--dy' as string]: `${p.dy}px`,
            };
            return <span key={p.id} style={pStyle} className="animate-particle-burst" aria-hidden="true" />;
          })}

          {/* Floating score pops */}
          {floatingPops.map((pop) => (
            <div
              key={pop.id}
              className="animate-score-pop font-display pointer-events-none absolute z-50 text-lg font-bold whitespace-nowrap drop-shadow-sm sm:text-xl"
              style={{
                left: `${pop.col * cellStep + cellSize / 2}px`,
                top: `${pop.row * cellStep + cellSize / 2}px`,
                color: pop.color,
                textShadow: '0 2px 6px rgba(0,0,0,0.22)',
              }}
              aria-hidden="true"
            >
              {pop.text}
            </div>
          ))}
        </div>

        {/* Subtle direction legend dots on edge when board is empty isn't needed — keep board clean */}
      </div>
    </div>
  );
}

export function spawnTileParticles(tile: ArrowTileData, startId: number): BurstParticle[] {
  const color = DIRECTION_STYLES[tile.direction].particle;
  const main = DIRECTION_STYLES[tile.direction].face;
  const particles: BurstParticle[] = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (i % 2 === 0 ? 0.15 : -0.15);
    const dist = 26 + (i % 3) * 14;
    particles.push({
      id: startId + i,
      row: tile.row,
      col: tile.col,
      dx: Math.round(Math.cos(angle) * dist),
      dy: Math.round(Math.sin(angle) * dist),
      size: i % 2 === 0 ? 9 : 6,
      color: i % 2 === 0 ? color : main,
    });
  }
  return particles;
}
