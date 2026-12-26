import { THEME_PALETTES, ThemeId } from '../game/types';

interface BackdropProps {
  theme: ThemeId;
}

export function Backdrop({ theme }: BackdropProps) {
  const palette = THEME_PALETTES[theme];

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden transition-[background] duration-500"
      style={{ background: palette.bgGradient }}
      aria-hidden="true"
    >
      {/* Subtle sun / moon glow */}
      <div
        className="absolute -top-24 -right-20 h-80 w-80 rounded-full opacity-55 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style={{
          background:
            theme === 'sky'
              ? 'radial-gradient(circle, #FFFBEB 0%, rgba(254,243,199,0) 70%)'
              : theme === 'sunset'
                ? 'radial-gradient(circle, #FFF7ED 0%, rgba(253,186,116,0) 70%)'
                : 'radial-gradient(circle, #3B82F6 0%, rgba(29,78,216,0) 70%)',
        }}
      />

      {/* Secondary soft ambient wash */}
      <div
        className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full opacity-45 blur-3xl sm:h-[26rem] sm:w-[26rem]"
        style={{
          background:
            theme === 'sky'
              ? 'radial-gradient(circle, #E0F2FE 0%, rgba(186,230,253,0) 70%)'
              : theme === 'sunset'
                ? 'radial-gradient(circle, #F43F5E 0%, rgba(244,63,94,0) 70%)'
                : 'radial-gradient(circle, #0D9488 0%, rgba(13,148,136,0) 70%)',
        }}
      />

      {/* Gentle geometric drifting clouds / shapes */}
      {theme !== 'midnight' ? (
        <>
          <div
            className="animate-float-drift absolute top-[12%] left-[4%] h-14 w-36 rounded-full opacity-50 sm:h-16 sm:w-44"
            style={{ background: 'rgba(255,255,255,0.75)' }}
          />
          <div
            className="animate-float-drift absolute top-[22%] right-[6%] h-12 w-32 rounded-full opacity-40 sm:h-14 sm:w-40"
            style={{ background: 'rgba(255,255,255,0.68)', animationDelay: '-4s' }}
          />
          <div
            className="animate-float-drift absolute bottom-[14%] left-[12%] h-16 w-48 rounded-full opacity-35 sm:h-20 sm:w-56"
            style={{ background: 'rgba(255,255,255,0.6)', animationDelay: '-7s' }}
          />
        </>
      ) : (
        /* Subtle starfield for Midnight theme */
        <svg className="absolute inset-0 h-full w-full opacity-35" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12%" cy="18%" r="1.8" fill="#E0F2FE" />
          <circle cx="28%" cy="10%" r="1.2" fill="#BAE6FD" />
          <circle cx="76%" cy="14%" r="2" fill="#F8FAFC" />
          <circle cx="88%" cy="26%" r="1.4" fill="#93C5FD" />
          <circle cx="16%" cy="74%" r="1.5" fill="#E0F2FE" />
          <circle cx="82%" cy="80%" r="1.8" fill="#BAE6FD" />
          <circle cx="44%" cy="88%" r="1.2" fill="#93C5FD" />
          <circle cx="62%" cy="8%" r="1.1" fill="#F8FAFC" />
          <circle cx="92%" cy="56%" r="1.4" fill="#E0F2FE" />
          <circle cx="7%" cy="46%" r="1.3" fill="#93C5FD" />
        </svg>
      )}
    </div>
  );
}
