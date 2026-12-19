import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const LOGICAL_W = 400;
const LOGICAL_H = 420;
const CYCLE_MS = 2400;

const ORANGE = '#FF8A3D';
const ORANGE_DARK = '#E2501F';
const WIFI_OFF = '#7D74B8';
const WIFI_ON = '#3EF0C4';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (deg: number) => (deg * Math.PI) / 180;

function oval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fillStyle: string | CanvasGradient
) {
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function radialGrad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fx: number,
  fy: number,
  rScale: number,
  colors: string[],
  stops?: number[]
) {
  const cx = x + w * fx;
  const cy = y + h * fy;
  const radius = Math.max(w, h) * 0.5 * rScale;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  colors.forEach((col, idx) => {
    const stop = stops ? stops[idx] : colors.length === 1 ? 0 : idx / (colors.length - 1);
    g.addColorStop(stop, col);
  });
  return g;
}

function rotAbout(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  angleRad: number,
  draw: () => void
) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angleRad);
  ctx.translate(-px, -py);
  draw();
  ctx.restore();
}

function drawShadow(ctx: CanvasRenderingContext2D, lift: number) {
  const alpha = lerp(0.5, 0.28, lift);
  oval(
    ctx,
    200,
    392,
    95 * lerp(1.05, 0.8, lift),
    14,
    `rgba(0, 0, 0, ${alpha.toFixed(3)})`
  );
}

function drawWifi(ctx: CanvasRenderingContext2D, t: number, online: boolean) {
  const cx = 200;
  const cy = 164;
  const radii = [139, 93, 47];
  const col = online ? WIFI_ON : WIFI_OFF;
  const startAngle = -Math.PI / 2 - rad(50);
  const endAngle = -Math.PI / 2 + rad(50);

  for (let i = 0; i < 3; i++) {
    let opacity = 1;
    if (!online) {
      const p = (t * 1.5 + i * 0.15) % 1;
      if (p > 0.4 && p < 0.7) opacity = 0.15;
    }

    if (online) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(cx, cy, radii[i], startAngle, endAngle);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = col;
    ctx.globalAlpha = opacity;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, radii[i], startAngle, endAngle);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!online) {
    ctx.save();
    ctx.strokeStyle = '#FF5D73';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(110, 34);
    ctx.lineTo(290, 174);
    ctx.stroke();
    ctx.restore();
  }
}

function drawStar(ctx: CanvasRenderingContext2D, ox: number, oy: number, k: number) {
  ctx.beginPath();
  ctx.moveTo(ox, oy - k);
  ctx.quadraticCurveTo(ox, oy, ox + k, oy);
  ctx.quadraticCurveTo(ox, oy, ox, oy + k);
  ctx.quadraticCurveTo(ox, oy, ox - k, oy);
  ctx.quadraticCurveTo(ox, oy, ox, oy - k);
  ctx.closePath();
  ctx.fill();
}

function drawSparkles(ctx: CanvasRenderingContext2D, t: number) {
  rotAbout(ctx, 200, 215, t * Math.PI * 2, () => {
    ctx.save();
    ctx.fillStyle = '#FFE27A';
    drawStar(ctx, 70, 160, 14);
    drawStar(ctx, 335, 140, 11);
    drawStar(ctx, 320, 310, 9);
    drawStar(ctx, 60, 320, 9);
    ctx.restore();
  });
}

function drawNote(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, alpha: number) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  oval(ctx, 0, 0, 9, 6.5, color);
  ctx.fillRect(6, -30, 3.5, 30);
  ctx.beginPath();
  ctx.moveTo(9.5, -30);
  ctx.quadraticCurveTo(24, -22, 15, -9);
  ctx.quadraticCurveTo(19, -20, 9.5, -20);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNotes(ctx: CanvasRenderingContext2D, t: number) {
  const notes = [
    { x: 56, y: 250, col: '#FF8AD8', phase: 0 },
    { x: 338, y: 230, col: '#3EF0C4', phase: 0.33 },
    { x: 306, y: 150, col: '#FFE27A', phase: 0.66 },
  ];
  for (const n of notes) {
    const p = (t + n.phase) % 1;
    const op = p < 0.2 ? p / 0.2 : (1 - p) / 0.8;
    drawNote(ctx, n.x, n.y + (20 - 90 * p), n.col, op);
  }
}

function drawLeg(ctx: CanvasRenderingContext2D, x: number, shoeCx: number) {
  const legGrad = ctx.createLinearGradient(x, 318, x + 26, 364);
  legGrad.addColorStop(0, '#FFC260');
  legGrad.addColorStop(1, ORANGE_DARK);
  ctx.save();
  roundRectPath(ctx, x, 318, 26, 46, 13);
  ctx.fillStyle = legGrad;
  ctx.fill();
  ctx.restore();

  const sx = shoeCx - 26;
  const sy = 372 - 14;
  oval(
    ctx,
    shoeCx,
    372,
    26,
    14,
    radialGrad(ctx, sx, sy, 52, 28, 0.35, 0.3, 1.35, ['#8CF3FF', '#1B6BD6'])
  );
  oval(ctx, shoeCx - 6, 367, 9, 4, 'rgba(255, 255, 255, 0.55)');
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  hx: number,
  hy: number
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = ORANGE_DARK;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.restore();

  oval(
    ctx,
    hx,
    hy,
    19,
    19,
    radialGrad(ctx, hx - 19, hy - 19, 38, 38, 0.35, 0.3, 1.45, ['#FF8AD8', '#8A2BE2'])
  );
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.59)';
  ctx.beginPath();
  ctx.arc(hx - 6, hy - 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D) {
  const bx = 200 - 96;
  const by = 235 - 104;
  oval(
    ctx,
    200,
    235,
    96,
    104,
    radialGrad(
      ctx,
      bx,
      by,
      192,
      208,
      0.35,
      0.28,
      1.35,
      ['#FFE9A8', '#FFA63D', ORANGE_DARK],
      [0, 0.45, 1]
    )
  );
  // Belly
  oval(ctx, 200, 262, 62, 50, 'rgba(255, 244, 207, 0.35)');
  // Glossy highlight
  ctx.save();
  ctx.translate(160, 170);
  ctx.rotate(rad(-28));
  oval(ctx, 0, 0, 34, 18, 'rgba(255, 255, 255, 0.5)');
  ctx.restore();
}

function drawHeadphones(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3B1A8F';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(200, 200, 82, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#8A5CFF';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(200, 200, 82, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const x of [100, 270]) {
    ctx.save();
    roundRectPath(ctx, x, 190, 30, 50, 14);
    ctx.fillStyle = radialGrad(ctx, x, 190, 30, 50, 0.35, 0.3, 1.4, ['#FF8AD8', '#8A2BE2']);
    ctx.fill();
    roundRectPath(ctx, x + 4, 196, 8, 22, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
    ctx.restore();
  }
}

function drawFace(ctx: CanvasRenderingContext2D, t: number, online: boolean) {
  const blink = t > 0.93 && t < 0.97 ? 0.1 : 1;
  ctx.save();
  ctx.translate(200, 222);
  ctx.scale(1, blink);
  ctx.translate(-200, -222);

  for (const x of [170, 230]) {
    oval(
      ctx,
      x,
      222,
      21,
      26,
      radialGrad(ctx, x - 21, 222 - 26, 42, 52, 0.35, 0.3, 1.4, ['#FFFFFF', '#D9DCFF'])
    );
  }
  ctx.fillStyle = '#2A1260';
  ctx.beginPath();
  ctx.arc(174, 226, 12, 0, Math.PI * 2);
  ctx.arc(226, 226, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(178, 220, 4.5, 0, Math.PI * 2);
  ctx.arc(230, 220, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cheeks
  oval(ctx, 140, 258, 13, 8, 'rgba(255, 93, 143, 0.6)');
  oval(ctx, 260, 258, 13, 8, 'rgba(255, 93, 143, 0.6)');

  // Mouth
  ctx.save();
  ctx.fillStyle = '#5A1530';
  ctx.strokeStyle = '#5A1530';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (online) {
    ctx.moveTo(168, 262);
    ctx.quadraticCurveTo(200, 306, 232, 262);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF7A9C';
    ctx.beginPath();
    ctx.moveTo(184, 280);
    ctx.quadraticCurveTo(200, 266, 216, 280);
    ctx.quadraticCurveTo(200, 290, 184, 280);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.moveTo(178, 266);
    ctx.quadraticCurveTo(200, 288, 222, 266);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  t: number,
  swing: number,
  lift: number,
  online: boolean
) {
  ctx.save();
  ctx.translate(0, 6 - 20 * lift);
  rotAbout(ctx, 200, 360, swing * 0.07, () => {
    ctx.translate(200, 360);
    ctx.scale(1.02 - 0.04 * lift, 0.97 + 0.06 * lift);
    ctx.translate(-200, -360);

    // Legs
    rotAbout(ctx, 172, 320, rad(lerp(-10, 14, lift)), () => {
      ctx.save();
      ctx.translate(0, -8 * lift);
      drawLeg(ctx, 160, 170);
      ctx.restore();
    });
    rotAbout(ctx, 228, 320, rad(lerp(-10, 14, 1 - lift)), () => {
      ctx.save();
      ctx.translate(0, -8 * (1 - lift));
      drawLeg(ctx, 214, 232);
      ctx.restore();
    });

    // Arms (behind the body)
    rotAbout(ctx, 132, 240, rad(lerp(30, -120, lift)), () => {
      drawArm(ctx, 132, 240, 70, 280, 64, 284);
    });
    rotAbout(ctx, 268, 240, rad(lerp(120, -30, lift)), () => {
      drawArm(ctx, 268, 240, 330, 280, 336, 284);
    });

    drawBody(ctx);
    drawHeadphones(ctx);
    drawFace(ctx, t, online);
  });
  ctx.restore();
}

function paintDancer(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, online: boolean) {
  ctx.clearRect(0, 0, width, height);
  const k = Math.min(width / LOGICAL_W, height / LOGICAL_H);
  ctx.save();
  ctx.translate((width - LOGICAL_W * k) / 2, (height - LOGICAL_H * k) / 2);
  ctx.scale(k, k);

  const swing = Math.sin(t * Math.PI * 2 * 4);
  const lift = (swing + 1) / 2;

  drawShadow(ctx, lift);
  drawWifi(ctx, t, online);
  if (online) drawSparkles(ctx, t);
  drawNotes(ctx, t);
  drawHero(ctx, t, swing, lift, online);

  ctx.restore();
}

interface OfflineDancerCanvasProps {
  online: boolean;
}

const OfflineDancerCanvas: React.FC<OfflineDancerCanvasProps> = ({ online }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onlineRef = useRef(online);
  onlineRef.current = online;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: rect.width || LOGICAL_W, h: rect.height || LOGICAL_H };
    };

    let size = resize();
    const onResize = () => {
      size = resize();
      if (prefersReduced) {
        paintDancer(ctx, size.w, size.h, 0.125, onlineRef.current);
      }
    };
    window.addEventListener('resize', onResize);

    if (prefersReduced) {
      paintDancer(ctx, size.w, size.h, 0.125, onlineRef.current);
      return () => window.removeEventListener('resize', onResize);
    }

    const tick = (now: number) => {
      const t = ((now - startTime) % CYCLE_MS) / CYCLE_MS;
      paintDancer(ctx, size.w, size.h, t, onlineRef.current);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [online]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={
        online
          ? 'A cartoon character celebrating because the connection is back'
          : 'A cartoon character dancing while the Wi-Fi signal flickers'
      }
      className="w-full max-w-[300px] sm:max-w-[340px] aspect-[400/420] block mx-auto"
    />
  );
};

/**
 * Full-screen 3D-style dancing cartoon companion ported directly from offline_dancer.dart.
 * Celebrates with green glowing Wi-Fi, sparkles, and a big smile when internet returns.
 */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [dismissed, setDismissed] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [checking, setChecking] = useState(false);
  const wasOfflineRef = useRef(!isOnline);
  const celebrateTimerRef = useRef<number | null>(null);

  const clearCelebrateTimer = useCallback(() => {
    if (celebrateTimerRef.current !== null) {
      window.clearTimeout(celebrateTimerRef.current);
      celebrateTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearCelebrateTimer();
  }, [clearCelebrateTimer]);

  const startCelebration = useCallback(() => {
    clearCelebrateTimer();
    setDismissed(false);
    setCelebrating(true);
    celebrateTimerRef.current = window.setTimeout(() => {
      setCelebrating(false);
    }, 1800);
  }, [clearCelebrateTimer]);

  useEffect(() => {
    if (!isOnline) {
      clearCelebrateTimer();
      setCelebrating(false);
      wasOfflineRef.current = true;
      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      if (!dismissed) {
        startCelebration();
      } else {
        setDismissed(false);
      }
    }
  }, [isOnline, dismissed, clearCelebrateTimer, startCelebration]);

  const handleRetry = async () => {
    if (checking) return;
    setChecking(true);

    const checkReachable = async (): Promise<boolean> => {
      if (!navigator.onLine) return false;
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`/manifest.webmanifest?ping=${Date.now()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        window.clearTimeout(timer);
        return res.ok;
      } catch {
        return false;
      }
    };

    const [reachable] = await Promise.all([
      checkReachable(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 700)),
    ]);

    setChecking(false);
    if (reachable) {
      wasOfflineRef.current = false;
      startCelebration();
    }
  };

  if (isOnline && !celebrating) return null;

  // Compact bottom chip if user chooses "Continue offline"
  if (!celebrating && dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        role="status"
        className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2 rounded-full bg-[#1C114B]/95 border border-[#FFCF4A]/55 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.5)] active:scale-95 transition-transform"
      >
        <WifiOff className="w-3.5 h-3.5 text-[#FFCF4A] shrink-0" />
        <span>You&apos;re offline · Tap to reconnect</span>
      </button>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[110] flex flex-col items-center justify-center px-6 text-center select-none overflow-hidden bg-[radial-gradient(circle_at_50%_25%,#2B1A6B_0%,#12093A_78%)]"
    >
      <div className="w-full max-w-[420px] flex flex-col items-center">
        <OfflineDancerCanvas online={celebrating} />

        <h2 className="mt-1 font-display text-[32px] font-extrabold leading-[1.1] tracking-tight text-white">
          {celebrating ? 'You’re back online!' : 'You’re offline'}
        </h2>

        <p className="mt-2 text-base leading-[1.35] text-[#CFC6FF]">
          {celebrating
            ? 'Connection restored. Everything is syncing.'
            : 'No connection right now. Turn on Wi-Fi or mobile data to keep going.'}
        </p>

        {!celebrating && (
          <div className="mt-5 flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleRetry()}
              className="min-h-[48px] px-9 py-3 rounded-full bg-[#FFCF4A] text-[#3A2200] text-[18px] font-extrabold shadow-[0_10px_28px_rgba(255,207,74,0.28)] active:scale-95 transition-transform disabled:opacity-75"
            >
              {checking ? 'Connecting…' : 'Try again'}
            </button>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="min-h-[40px] px-4 py-1.5 text-sm font-semibold text-[#CFC6FF] hover:text-white transition-colors"
            >
              Continue offline
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
