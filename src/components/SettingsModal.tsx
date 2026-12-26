import { useState } from 'react';
import { Lightbulb, RotateCcw, Smartphone, Volume2, X } from 'lucide-react';
import { GameSettings, THEME_PALETTES, ThemeId } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const THEMES: ThemeId[] = ['sky', 'sunset', 'midnight'];

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
  textPrimary: string;
  textSecondary: string;
  isDark: boolean;
}

function ToggleRow({
  icon,
  label,
  description,
  checked,
  onToggle,
  textPrimary,
  textSecondary,
  isDark,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
      style={{
        background: isDark ? 'rgba(15,23,42,0.45)' : 'rgba(241,245,249,0.85)',
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: isDark ? 'rgba(59,130,246,0.18)' : '#FFFFFF',
            color: checked ? '#10B981' : textSecondary,
          }}
        >
          {icon}
        </div>
        <div>
          <div className="text-sm font-bold" style={{ color: textPrimary }}>
            {label}
          </div>
          <div className="text-xs font-medium" style={{ color: textSecondary }}>
            {description}
          </div>
        </div>
      </div>

      {/* Chunky tactile switch */}
      <span
        className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200"
        style={{
          background: checked ? '#10B981' : isDark ? '#475569' : '#CBD5E1',
        }}
        aria-hidden="true"
      >
        <span
          className={`h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const palette = THEME_PALETTES[settings.theme];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(15, 23, 42, 0.52)', backdropFilter: 'blur(6px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-sm rounded-3xl p-5 sm:p-6"
        style={{
          background: palette.cardBg,
          border: `2px solid ${palette.cardBorder}`,
          boxShadow: '0 24px 50px -12px rgba(15, 23, 42, 0.45)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2
            id="settings-title"
            className="font-display text-2xl font-bold"
            style={{ color: palette.textPrimary }}
          >
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="btn-3d flex h-11 w-11 items-center justify-center rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
            style={{
              background: palette.isDark ? 'rgba(51,65,85,0.8)' : '#F1F5F9',
              color: palette.textPrimary,
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <ToggleRow
            icon={<Volume2 className="h-5 w-5" aria-hidden="true" />}
            label="Sound Effects"
            description="Pops, knocks, and win chimes"
            checked={settings.soundEnabled}
            onToggle={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            textPrimary={palette.textPrimary}
            textSecondary={palette.textSecondary}
            isDark={palette.isDark}
          />

          <ToggleRow
            icon={<Smartphone className="h-5 w-5" aria-hidden="true" />}
            label="Vibration"
            description="Subtle haptics on supported devices"
            checked={settings.hapticsEnabled}
            onToggle={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
            textPrimary={palette.textPrimary}
            textSecondary={palette.textSecondary}
            isDark={palette.isDark}
          />

          <ToggleRow
            icon={<Lightbulb className="h-5 w-5" aria-hidden="true" />}
            label="Highlight Clear Arrows"
            description="Marks arrows ready to escape"
            checked={settings.highlightReady}
            onToggle={() => onUpdateSettings({ highlightReady: !settings.highlightReady })}
            textPrimary={palette.textPrimary}
            textSecondary={palette.textSecondary}
            isDark={palette.isDark}
          />
        </div>

        {/* Theme picker */}
        <div className="mt-5">
          <div
            className="mb-2.5 text-xs font-bold"
            style={{ color: palette.textSecondary }}
          >
            Theme
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {THEMES.map((id) => {
              const t = THEME_PALETTES[id];
              const active = settings.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: id })}
                  className="btn-3d flex flex-col items-center gap-1.5 rounded-2xl p-2.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400"
                  style={{
                    background: palette.isDark ? 'rgba(15,23,42,0.5)' : '#F1F5F9',
                    border: active ? `2.5px solid ${palette.accent}` : '2.5px solid transparent',
                  }}
                >
                  <span
                    className="h-8 w-full rounded-xl shadow-inner"
                    style={{
                      background: `linear-gradient(135deg, ${t.swatchTop} 0%, ${t.swatchBottom} 100%)`,
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className="text-xs font-bold"
                    style={{ color: palette.textPrimary }}
                  >
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reset progress (inline confirmation, zero window.confirm) */}
        <div className="mt-6 border-t pt-4" style={{ borderColor: palette.isDark ? 'rgba(71,85,105,0.45)' : 'rgba(148,163,184,0.3)' }}>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-3d flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold text-rose-500 transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-400"
              style={{
                background: palette.isDark ? 'rgba(244,63,94,0.12)' : '#FFF1F2',
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-center text-xs font-semibold" style={{ color: palette.textSecondary }}>
                Clear all saved stars, scores, and unlocked levels?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-3d h-11 rounded-xl text-sm font-bold"
                  style={{
                    background: palette.isDark ? '#334155' : '#E2E8F0',
                    color: palette.textPrimary,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="btn-3d h-11 rounded-xl bg-rose-500 text-sm font-bold text-white"
                  style={{ boxShadow: '0 4px 0 0 #BE123C' }}
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
