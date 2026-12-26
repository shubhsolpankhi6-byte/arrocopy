import { CSSProperties, memo, useState } from 'react';
import { ArrowTileData, DIRECTION_STYLES } from '../game/types';

export interface ArrowTileProps {
  tile: ArrowTileData;
  cellSize: number;
  gap: number;
  enterDelayMs: number;
  isExiting: boolean;
  exitOffset?: { x: number; y: number };
  isShaking: boolean;
  isBlockerFlash: boolean;
  isHinted: boolean;
  isReadyAssist: boolean;
  disabled: boolean;
  onTap: (tile: ArrowTileData) => void;
}

/** Bold rounded tactile arrow SVG for crystal-clear directional readability */
function BoldArrowGlyph({ size, rotationDeg }: { size: number; rotationDeg: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ transform: `rotate(${rotationDeg}deg)` }}
      aria-hidden="true"
    >
      <path
        d="M20 7.5L31.5 19.5C32.7 20.75 31.82 22.8 30.08 22.8H24.6V30.2C24.6 31.64 23.44 32.8 22 32.8H18C16.56 32.8 15.4 31.64 15.4 30.2V22.8H9.92C8.18 22.8 7.3 20.75 8.5 19.5L20 7.5Z"
        fill="currentColor"
        stroke="rgba(0,0,0,0.12)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowTileComponent({
  tile,
  cellSize,
  gap,
  enterDelayMs,
  isExiting,
  exitOffset,
  isShaking,
  isBlockerFlash,
  isHinted,
  isReadyAssist,
  disabled,
  onTap,
}: ArrowTileProps) {
  const [hasEntered, setHasEntered] = useState(false);
  const styleCfg = DIRECTION_STYLES[tile.direction];
  const step = cellSize + gap;
  const x = tile.col * step;
  const y = tile.row * step;
  const bevelPx = Math.max(3, Math.round(cellSize * 0.095));
  const radiusPx = Math.max(8, Math.round(cellSize * 0.24));
  const glyphSize = Math.max(18, Math.round(cellSize * 0.58));

  const wrapperStyle: CSSProperties = {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    width: `${cellSize}px`,
    height: `${cellSize}px`,
    zIndex: isExiting ? 30 : isHinted ? 20 : isShaking ? 15 : 10,
    transform: isExiting && exitOffset
      ? `translate3d(${exitOffset.x}px, ${exitOffset.y}px, 0) scale(0.92)`
      : 'translate3d(0, 0, 0)',
    opacity: isExiting ? 0 : 1,
    transition: isExiting
      ? 'transform 340ms cubic-bezier(0.32, 0.01, 0.78, 0.2), opacity 310ms ease-in'
      : 'transform 160ms ease',
    pointerEvents: isExiting ? 'none' : 'auto',
  };

  const animClass = isShaking
    ? tile.direction === 'LEFT' || tile.direction === 'RIGHT'
      ? 'animate-shake-x'
      : 'animate-shake-y'
    : isBlockerFlash
      ? 'animate-blocker-bump'
      : isHinted
        ? 'animate-hint-pulse'
        : hasEntered
          ? ''
          : 'animate-tile-enter';

  const ringStyle = isShaking
    ? `0 0 0 3px #EF4444, 0 ${bevelPx}px 0 0 ${styleCfg.bevel}, 0 8px 18px -4px rgba(239, 68, 68, 0.5)`
    : isBlockerFlash
      ? `0 0 0 3px #FFFFFF, 0 0 0 5px #F43F5E, 0 ${bevelPx}px 0 0 ${styleCfg.bevel}`
      : isHinted
        ? `0 0 0 3px #FFFFFF, 0 0 22px 4px ${styleCfg.glow}, 0 ${bevelPx}px 0 0 ${styleCfg.bevel}`
        : isReadyAssist
          ? `0 0 0 2px rgba(255,255,255,0.85), 0 ${bevelPx}px 0 0 ${styleCfg.bevel}, 0 7px 14px -4px ${styleCfg.glow}`
          : `0 ${bevelPx}px 0 0 ${styleCfg.bevel}, 0 6px 12px -4px rgba(15, 23, 42, 0.28)`;

  return (
    <div style={wrapperStyle}>
      <button
        type="button"
        onClick={() => onTap(tile)}
        onAnimationEnd={(e) => {
          if (e.animationName === 'tile-enter' && !hasEntered) {
            setHasEntered(true);
          }
        }}
        disabled={disabled || isExiting}
        aria-label={`Arrow pointing ${styleCfg.label}, row ${tile.row + 1}, column ${tile.col + 1}`}
        className={`group relative flex h-full w-full items-center justify-center overflow-hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80 active:translate-y-[3px] ${animClass}`}
        style={{
          borderRadius: `${radiusPx}px`,
          background: `linear-gradient(180deg, ${styleCfg.faceLight} 0%, ${styleCfg.face} 100%)`,
          color: styleCfg.text,
          boxShadow: ringStyle,
          animationDelay: isShaking || isBlockerFlash || isHinted ? '0ms' : `${enterDelayMs}ms`,
          transition: 'box-shadow 140ms ease, filter 120ms ease, transform 90ms ease',
        }}
      >
        {/* Top ceramic specular highlight */}
        <span
          className="pointer-events-none absolute inset-x-[14%] top-[7%] h-[22%] rounded-full opacity-35"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
        <BoldArrowGlyph size={glyphSize} rotationDeg={styleCfg.rotationDeg} />
        {/* Tiny readiness dot in Assist mode */}
        {isReadyAssist && !isHinted && (
          <span
            className="pointer-events-none absolute top-[10%] right-[10%] h-2 w-2 rounded-full bg-white/90 shadow-sm"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
}

export const ArrowTile = memo(ArrowTileComponent);
