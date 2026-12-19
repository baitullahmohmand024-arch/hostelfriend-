import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { dataUrlToAudioBlob } from '../utils/voiceRecorder';

interface VoiceMessagePlayerProps {
  id: string;
  src: string;
  duration?: number;
  mine?: boolean;
}

const VOICE_PLAY_EVENT = 'hf-voice-message-play';
const BAR_COUNT = 26;

export function formatVoiceDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function buildWaveformHeights(seed: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    hash = Math.imul(hash ^ (i * 31 + 17), 16777619);
    const normalized = ((hash >>> 0) % 100) / 100;
    const envelope = Math.sin(((i + 1) / (BAR_COUNT + 1)) * Math.PI);
    const height = Math.max(5, Math.round(6 + normalized * 14 * (0.45 + 0.55 * envelope)));
    bars.push(height);
  }
  return bars;
}

export const VoiceMessagePlayer = React.memo(function VoiceMessagePlayer({
  id,
  src,
  duration = 0,
  mine = false,
}: VoiceMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resolvedDuration, setResolvedDuration] = useState(duration > 0 ? duration : 0);
  const [playbackError, setPlaybackError] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string>('');

  const bars = useMemo(() => buildWaveformHeights(id), [id]);

  useEffect(() => {
    setPlaybackError(false);
    setPlaying(false);
    setCurrentTime(0);
    setResolvedDuration(0);

    const trimmed = (src || '').trim();
    if (!trimmed) {
      setResolvedSrc('');
      setPlaybackError(true);
      return;
    }

    if (trimmed.startsWith('data:audio/')) {
      const blob = dataUrlToAudioBlob(trimmed);
      if (!blob) {
        setResolvedSrc('');
        setPlaybackError(true);
        return;
      }
      try {
        const objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
        return () => {
          URL.revokeObjectURL(objectUrl);
        };
      } catch {
        setResolvedSrc('');
        setPlaybackError(true);
        return;
      }
    }

    const isSafeUrl =
      trimmed.startsWith('blob:') ||
      /^\/api\/media\/[a-zA-Z0-9._-]+$/.test(trimmed) ||
      trimmed.startsWith('https://');
    if (!isSafeUrl) {
      setResolvedSrc('');
      setPlaybackError(true);
      return;
    }
    setResolvedSrc(trimmed);
  }, [src]);

  useEffect(() => {
    if (duration > 0) {
      setResolvedDuration((prev) => (prev > 0 ? prev : duration));
    }
  }, [duration, src]);

  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail !== id && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    };
    window.addEventListener(VOICE_PLAY_EVENT, onOtherPlay);
    return () => {
      window.removeEventListener(VOICE_PLAY_EVENT, onOtherPlay);
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    };
  }, [id]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || !resolvedSrc || playbackError) return;
    if (playing) {
      audio.pause();
      return;
    }
    window.dispatchEvent(new CustomEvent(VOICE_PLAY_EVENT, { detail: id }));
    try {
      await audio.play();
    } catch (err) {
      const errName =
        err && typeof err === 'object' && 'name' in err
          ? String((err as { name?: unknown }).name)
          : '';
      if (errName === 'AbortError' || errName === 'NotAllowedError') {
        setPlaying(false);
        return;
      }
      setPlaybackError(true);
    }
  };

  const handleSeek = (event: React.MouseEvent<SVGSVGElement>) => {
    const audio = audioRef.current;
    const total = resolvedDuration || (audio && Number.isFinite(audio.duration) ? audio.duration : 0);
    if (!audio || total <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    audio.currentTime = ratio * total;
    setCurrentTime(audio.currentTime);
  };

  const effectiveDuration = resolvedDuration > 0 ? resolvedDuration : duration;
  const progress =
    effectiveDuration > 0 ? Math.min(1, Math.max(0, currentTime / effectiveDuration)) : 0;

  return (
    <div className="flex items-center gap-2.5 w-full min-w-[160px] sm:min-w-[220px] select-none">
      <audio
        ref={audioRef}
        src={resolvedSrc || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setResolvedDuration(d);
          }
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setResolvedDuration(d);
          }
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setPlaying(false);
          setPlaybackError(true);
        }}
      />

      <button
        type="button"
        onClick={() => void togglePlayback()}
        disabled={playbackError}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 disabled:opacity-45 ${
          mine
            ? 'bg-accent-fg/15 text-accent-fg hover:bg-accent-fg/25'
            : 'bg-accent/15 text-accent hover:bg-accent/25'
        }`}
      >
        {playing ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current translate-x-[1px]" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        {playbackError ? (
          <p className={`text-xs ${mine ? 'text-accent-fg/80' : 'text-ink-muted'}`}>
            Voice message unavailable
          </p>
        ) : (
          <svg
            viewBox={`0 0 ${BAR_COUNT * 5} 24`}
            onClick={handleSeek}
            role="slider"
            aria-label="Voice message progress"
            aria-valuemin={0}
            aria-valuemax={Math.round(effectiveDuration)}
            aria-valuenow={Math.round(currentTime)}
            className="w-full h-6 cursor-pointer overflow-visible"
            preserveAspectRatio="none"
          >
            {bars.map((height, index) => {
              const barRatio = (index + 1) / BAR_COUNT;
              const isFilled = barRatio <= progress;
              const y = (24 - height) / 2;
              return (
                <rect
                  key={index}
                  x={index * 5 + 1}
                  y={y}
                  width="3"
                  height={height}
                  rx="1.5"
                  className={
                    mine
                      ? isFilled
                        ? 'fill-accent-fg'
                        : 'fill-accent-fg/35'
                      : isFilled
                      ? 'fill-accent'
                      : 'fill-ink-subtle/45'
                  }
                />
              );
            })}
          </svg>
        )}

        <div
          className={`flex items-center justify-between text-[10px] font-mono tabular-nums leading-none ${
            mine ? 'text-accent-fg/80' : 'text-ink-muted'
          }`}
        >
          <span>{formatVoiceDuration(playing || currentTime > 0 ? currentTime : effectiveDuration)}</span>
          {effectiveDuration > 0 && (playing || currentTime > 0) && (
            <span>{formatVoiceDuration(effectiveDuration)}</span>
          )}
        </div>
      </div>
    </div>
  );
});
