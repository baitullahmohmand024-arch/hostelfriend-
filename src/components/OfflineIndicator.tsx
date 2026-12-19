import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

/**
 * Playful offline companion with a zero-dependency dancing cartoon character.
 * Works 100% offline with smooth GPU-composited SVG keyframes.
 */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [wiggle, setWiggle] = useState(false);

  // Automatically restore full offline screen if connectivity drops again later
  useEffect(() => {
    if (isOnline) {
      setDismissed(false);
      setChecking(false);
      setWiggle(false);
    }
  }, [isOnline]);

  if (isOnline) return null;

  const handleRetry = () => {
    if (checking) return;
    setChecking(true);
    window.setTimeout(() => {
      if (navigator.onLine) {
        window.location.reload();
        return;
      }
      setChecking(false);
      setWiggle(true);
      window.setTimeout(() => setWiggle(false), 520);
    }, 350);
  };

  // Collapsed calm chip when the user chooses to keep reading cached items
  if (dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        role="status"
        className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2 rounded-full bg-[#071332]/95 border border-[#F4BE4F]/45 px-4 py-2 text-xs font-semibold text-[#E8EDF5] shadow-[0_10px_28px_rgba(0,0,0,0.45)] active:scale-95 transition-transform"
      >
        <WifiOff className="w-3.5 h-3.5 text-[#F4BE4F] shrink-0" />
        <span>You&apos;re offline · Tap to reconnect</span>
      </button>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#071332]/95 backdrop-blur-md px-6 text-center select-none overflow-hidden"
    >
      {/* Subtle spotlight stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hf-offline-stage"
      />

      <div className={`relative z-10 flex flex-col items-center max-w-sm ${wiggle ? 'hf-shake' : ''}`}>
        {/* Dancing Cartoon Hostel Buddy */}
        <div className="relative w-56 h-56 sm:w-64 sm:h-64 mb-3 flex items-center justify-center">
          {/* Floating Music Notes */}
          <span
            aria-hidden="true"
            className="absolute top-6 left-4 text-2xl font-bold text-[#F4BE4F] hf-note-1"
          >
            ♪
          </span>
          <span
            aria-hidden="true"
            className="absolute top-2 right-6 text-xl font-bold text-[#2F8CFF] hf-note-2"
          >
            ♫
          </span>
          <span
            aria-hidden="true"
            className="absolute top-16 right-2 text-lg font-bold text-[#F8D277] hf-note-3"
          >
            ♪
          </span>

          <svg
            viewBox="0 0 220 220"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            {/* Ground Dance Shadow */}
            <ellipse
              cx="110"
              cy="192"
              rx="48"
              ry="9"
              fill="#020816"
              opacity="0.65"
              className="hf-shadow-bounce"
            />

            {/* Little Bouncing Play Ball on the Right */}
            <g className="hf-ball-bounce">
              <circle cx="176" cy="176" r="13" fill="#F4BE4F" stroke="#071332" strokeWidth="2.5" />
              <path
                d="M164 176 Q176 168 188 176 M176 163 Q182 176 176 189"
                fill="none"
                stroke="#071332"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>

            {/* Whole Dancing Character */}
            <g className="hf-cartoon-dance">
              {/* Left Leg + Gold Sneaker */}
              <g className="hf-leg-left">
                <rect x="86" y="148" width="16" height="28" rx="8" fill="#17346D" stroke="#E8EDF5" strokeOpacity="0.2" strokeWidth="1.5" />
                <ellipse cx="90" cy="179" rx="14" ry="8" fill="#F4BE4F" />
                <rect x="78" y="179" width="24" height="5" rx="2.5" fill="#E8EDF5" />
              </g>

              {/* Right Leg + Gold Sneaker */}
              <g className="hf-leg-right">
                <rect x="118" y="148" width="16" height="28" rx="8" fill="#17346D" stroke="#E8EDF5" strokeOpacity="0.2" strokeWidth="1.5" />
                <ellipse cx="130" cy="179" rx="14" ry="8" fill="#F4BE4F" />
                <rect x="118" y="179" width="24" height="5" rx="2.5" fill="#E8EDF5" />
              </g>

              {/* Left Waving Arm */}
              <g className="hf-arm-left">
                <path
                  d="M78 116 Q50 100 42 78"
                  fill="none"
                  stroke="#2F8CFF"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <circle cx="41" cy="74" r="9.5" fill="#FFD3A3" />
              </g>

              {/* Right Waving Arm */}
              <g className="hf-arm-right">
                <path
                  d="M142 116 Q170 102 178 80"
                  fill="none"
                  stroke="#2F8CFF"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <circle cx="179" cy="76" r="9.5" fill="#FFD3A3" />
              </g>

              {/* Cozy Blue Hoodie Body */}
              <rect
                x="72"
                y="102"
                width="76"
                height="58"
                rx="26"
                fill="#2F8CFF"
                stroke="#9BD0FF"
                strokeOpacity="0.45"
                strokeWidth="2"
              />
              {/* Gold "H" Badge on Hoodie */}
              <rect x="97" y="120" width="26" height="22" rx="6" fill="#071332" opacity="0.9" />
              <path
                d="M104 125 V137 M116 125 V137 M104 131 H116"
                stroke="#F4BE4F"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Happy Bobbing Head + Headphones */}
              <g className="hf-head-bob">
                {/* Headphone Band */}
                <path
                  d="M68 78 C68 38, 152 38, 152 78"
                  fill="none"
                  stroke="#F4BE4F"
                  strokeWidth="8"
                  strokeLinecap="round"
                />

                {/* Face */}
                <circle cx="110" cy="76" r="36" fill="#FFD3A3" />

                {/* Playful Dark Hair / Fringe */}
                <path
                  d="M75 68 C78 41, 142 41, 145 68 C135 58, 121 56, 110 61 C98 55, 84 58, 75 68 Z"
                  fill="#0D1E42"
                />

                {/* Gold Cap Visor Hint */}
                <path
                  d="M76 58 Q110 38 144 58"
                  fill="none"
                  stroke="#1B3A7A"
                  strokeWidth="12"
                  strokeLinecap="round"
                />

                {/* Left & Right Headphone Ear Cups */}
                <rect x="61" y="66" width="14" height="24" rx="7" fill="#F4BE4F" stroke="#071332" strokeWidth="2.5" />
                <rect x="145" y="66" width="14" height="24" rx="7" fill="#F4BE4F" stroke="#071332" strokeWidth="2.5" />

                {/* Happy Blinking Eyes */}
                <g className="hf-eyes-blink">
                  <circle cx="96" cy="76" r="4.5" fill="#071332" />
                  <circle cx="124" cy="76" r="4.5" fill="#071332" />
                  <circle cx="97.5" cy="74.5" r="1.5" fill="#FFFFFF" />
                  <circle cx="125.5" cy="74.5" r="1.5" fill="#FFFFFF" />
                </g>

                {/* Rosy Cheeks */}
                <ellipse cx="86" cy="86" rx="6" ry="3.5" fill="#FF8C8C" opacity="0.45" />
                <ellipse cx="134" cy="86" rx="6" ry="3.5" fill="#FF8C8C" opacity="0.45" />

                {/* Big Friendly Grin */}
                <path
                  d="M96 89 Q110 103 124 89"
                  fill="none"
                  stroke="#071332"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            </g>
          </svg>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#E8EDF5]">
          You&apos;re <span className="text-[#F4BE4F]">offline</span>
        </h2>
        <p className="mt-2 text-sm text-[#B7C9E6] leading-relaxed">
          Connect to the internet to catch up with your hostel friends. Your buddy will keep dancing right here!
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleRetry}
            disabled={checking}
            className="w-full sm:w-auto min-h-[46px] px-7 rounded-2xl bg-gradient-to-r from-[#F8D277] via-[#F4BE4F] to-[#E5A42A] text-[#071332] font-bold text-sm inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(244,190,79,0.32)] active:scale-95 transition-transform disabled:opacity-70"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Try again'}</span>
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-2xl border border-[#E8EDF5]/20 text-xs font-semibold text-[#C8D7EE] hover:bg-white/10 active:scale-95 transition-colors"
          >
            Keep browsing
          </button>
        </div>
      </div>
    </div>
  );
};
