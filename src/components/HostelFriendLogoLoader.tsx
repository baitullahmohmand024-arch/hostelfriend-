import React from 'react';

interface HostelFriendLogoLoaderProps {
  compact?: boolean;
}

/**
 * Lightweight "Lights On" animated 3D H-building logo for instant startup.
 * Pure SVG + GPU CSS keyframes — zero external image waits.
 */
export const HostelFriendLogoLoader: React.FC<HostelFriendLogoLoaderProps> = ({
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-label="Opening Hostel Friend"
      className={
        compact
          ? 'flex flex-col items-center justify-center gap-3 py-10'
          : 'fixed inset-0 z-[120] min-h-screen w-full flex flex-col items-center justify-center gap-5 bg-[#071332] px-6 select-none overflow-hidden'
      }
    >
      {/* Ambient soft navy/gold depth glow */}
      {!compact && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hf-splash-ambient"
        />
      )}

      {/* 3D H-Building SVG */}
      <div className={`relative ${compact ? 'w-20 h-20' : 'w-28 h-28'} hf-logo-pop`}>
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="hfLeftTower" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B3A7A" />
              <stop offset="100%" stopColor="#0C1F4A" />
            </linearGradient>
            <linearGradient id="hfRightTower" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#204691" />
              <stop offset="100%" stopColor="#0D224E" />
            </linearGradient>
            <linearGradient id="hfBridgeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1C3F86" />
              <stop offset="50%" stopColor="#2F8CFF" />
              <stop offset="100%" stopColor="#1C3F86" />
            </linearGradient>
            <linearGradient id="hfRoofGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F8D277" />
              <stop offset="100%" stopColor="#D99B29" />
            </linearGradient>
          </defs>

          {/* Soft ground reflection */}
          <ellipse cx="60" cy="106" rx="40" ry="6" fill="#030918" opacity="0.7" />

          {/* Left Building Tower */}
          <polygon points="18,22 44,16 44,100 18,100" fill="url(#hfLeftTower)" stroke="#E8EDF5" strokeOpacity="0.24" strokeWidth="1.2" />
          <polygon points="44,16 50,20 50,98 44,100" fill="#091839" />
          <polygon points="16,22 44,15 51,20 44,24" fill="url(#hfRoofGold)" />

          {/* Right Building Tower */}
          <polygon points="76,16 102,22 102,100 76,100" fill="url(#hfRightTower)" stroke="#E8EDF5" strokeOpacity="0.24" strokeWidth="1.2" />
          <polygon points="70,20 76,16 76,100 70,98" fill="#091839" />
          <polygon points="76,15 104,22 76,24 69,20" fill="url(#hfRoofGold)" />

          {/* Connecting Bridge (forms the H) */}
          <rect x="44" y="50" width="32" height="19" rx="3" fill="url(#hfBridgeGrad)" stroke="#E8EDF5" strokeOpacity="0.28" strokeWidth="1" />

          {/* Traveling Blue Spark across the Bridge */}
          <rect x="46" y="56" width="12" height="6" rx="3" fill="#9BD0FF" className="hf-bridge-pulse" />

          {/* Left Tower Windows (bottom to top light-up) */}
          <rect x="24" y="82" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-1" />
          <rect x="34" y="80" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-1" />
          <rect x="24" y="64" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-2" />
          <rect x="34" y="62" width="7" height="9" rx="1.5" fill="#2F8CFF" className="hf-win hf-win-2" />
          <rect x="24" y="46" width="7" height="9" rx="1.5" fill="#2F8CFF" className="hf-win hf-win-3" />
          <rect x="34" y="44" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-3" />
          <rect x="24" y="29" width="7" height="8" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-4" />
          <rect x="34" y="27" width="7" height="8" rx="1.5" fill="#F8D277" className="hf-win hf-win-4" />

          {/* Right Tower Windows (bottom to top light-up) */}
          <rect x="80" y="80" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-1" />
          <rect x="90" y="82" width="7" height="9" rx="1.5" fill="#2F8CFF" className="hf-win hf-win-1" />
          <rect x="80" y="62" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-2" />
          <rect x="90" y="64" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-2" />
          <rect x="80" y="44" width="7" height="9" rx="1.5" fill="#F8D277" className="hf-win hf-win-3" />
          <rect x="90" y="46" width="7" height="9" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-3" />
          <rect x="80" y="27" width="7" height="8" rx="1.5" fill="#2F8CFF" className="hf-win hf-win-4" />
          <rect x="90" y="29" width="7" height="8" rx="1.5" fill="#F4BE4F" className="hf-win hf-win-4" />
        </svg>
      </div>

      {/* Crisp Brand Wordmark */}
      <div className="relative text-center hf-wordmark-rise">
        <p
          className={
            compact
              ? 'font-display font-bold text-lg tracking-tight text-[#E8EDF5]'
              : 'font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#E8EDF5]'
          }
        >
          Hostel <span className="text-[#F4BE4F]">Friend</span>
        </p>
        <p className="mt-1.5 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#93B8E8]">
          Stay • Connect • Belong
        </p>
      </div>
    </div>
  );
};
