import { suspendSoundEngine } from './soundVfx';

export const MAX_VOICE_SECONDS = 60;
export const MAX_VOICE_RAW_BYTES = 420_000;
export const MAX_VOICE_DATA_URL_LENGTH = 600_000;
const MAX_UPLOADABLE_AUDIO_FILE_BYTES = 15 * 1024 * 1024;
const STOP_TIMEOUT_MS = 1800;

export type VoiceRecorderErrorCode =
  | 'UNSUPPORTED'
  | 'PERMISSION_DENIED'
  | 'NOT_FOUND'
  | 'BUSY'
  | 'UNKNOWN';

export class VoiceRecorderError extends Error {
  readonly code: VoiceRecorderErrorCode;

  constructor(code: VoiceRecorderErrorCode, message: string) {
    super(message);
    this.name = 'VoiceRecorderError';
    this.code = code;
  }
}

export interface RecordedVoiceResult {
  dataUrl: string;
  duration: number;
  mimeType: string;
}

export interface VoiceCaptureSession {
  stop: () => Promise<RecordedVoiceResult | null>;
  cancel: () => void;
  isActive: () => boolean;
}

const PREFERRED_AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/ogg',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/aac',
];

const ALLOWED_BASE_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/aac',
  'audio/wav',
  'audio/x-m4a',
  'audio/3gpp',
]);

const AUDIO_MIME_ALIASES: Record<string, string> = {
  'audio/m4a': 'audio/mp4',
  'video/mp4': 'audio/mp4',
  'video/webm': 'audio/webm',
  'audio/x-matroska': 'audio/webm',
  'audio/opus': 'audio/ogg',
  'audio/mp3': 'audio/mpeg',
  'audio/wave': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/amr': 'audio/3gpp',
  'audio/3gpp2': 'audio/3gpp',
};

const AUDIO_MIME_TO_EXT: Record<string, string> = {
  'audio/webm': '.weba',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/aac': '.aac',
  'audio/wav': '.wav',
  'audio/3gpp': '.3gp',
};

export function getBaseAudioMime(rawMime: string): string {
  const base = rawMime.split(';')[0]?.trim().toLowerCase() || '';
  if (ALLOWED_BASE_AUDIO_MIMES.has(base)) return base;
  return AUDIO_MIME_ALIASES[base] || 'audio/webm';
}

export function getAudioExtensionForMime(rawMime: string): string {
  const base = getBaseAudioMime(rawMime);
  return AUDIO_MIME_TO_EXT[base] || '.weba';
}

export function blobToNormalizedAudioDataUrl(blob: Blob, fallbackMime: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Could not read audio recording'));
        return;
      }
      const headerMatch = /^data:([^;]+)(?:;[^,]*)?;base64$/i.exec(result.slice(0, commaIdx));
      const baseMime = getBaseAudioMime(headerMatch?.[1] || blob.type || fallbackMime);
      const base64Body = result.slice(commaIdx + 1);
      if (!base64Body) {
        reject(new Error('Audio recording is empty'));
        return;
      }
      resolve(`data:${baseMime};base64,${base64Body}`);
    };
    reader.onerror = () => reject(new Error('Could not read audio recording'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToAudioBlob(dataUrl: string): Blob | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const header = dataUrl.slice(0, commaIdx);
  const match = /^data:(audio\/[a-z0-9.+-]+)(?:;[^,]*)?;base64$/i.exec(header);
  if (!match) return null;
  const mime = getBaseAudioMime(match[1]);
  try {
    const binary = window.atob(dataUrl.slice(commaIdx + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  for (const candidate of PREFERRED_AUDIO_MIME_TYPES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate)) return candidate;
    } catch {
      // Try next supported codec
    }
  }
  return '';
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.onended = null;
      track.stop();
    } catch {
      // Ignore track stop errors
    }
  });
}

function classifyMediaError(err: unknown): VoiceRecorderError {
  if (err instanceof VoiceRecorderError) return err;
  const name =
    err && typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name) : '';
  const msg = err instanceof Error ? err.message : '';
  const lower = msg.toLowerCase();

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return new VoiceRecorderError('NOT_FOUND', msg || 'No microphone found');
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return new VoiceRecorderError('BUSY', msg || 'Microphone is busy');
  }
  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    lower.includes('permission')
  ) {
    return new VoiceRecorderError('PERMISSION_DENIED', msg || 'Microphone permission denied');
  }
  if (name === 'SecurityError' || name === 'NotSupportedError') {
    return new VoiceRecorderError('UNSUPPORTED', msg || 'Microphone recording unavailable');
  }
  return new VoiceRecorderError('UNKNOWN', msg || 'Could not start recording');
}

function requestLegacyUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
  const nav = navigator as Navigator & {
    getUserMedia?: (
      c: MediaStreamConstraints,
      ok: (s: MediaStream) => void,
      fail: (e: unknown) => void
    ) => void;
    webkitGetUserMedia?: (
      c: MediaStreamConstraints,
      ok: (s: MediaStream) => void,
      fail: (e: unknown) => void
    ) => void;
  };
  const fn = nav.getUserMedia || nav.webkitGetUserMedia;
  if (typeof fn !== 'function') {
    return Promise.reject(
      new VoiceRecorderError('UNSUPPORTED', 'Browser does not support microphone capture')
    );
  }
  return new Promise((resolve, reject) => {
    fn.call(nav, constraints, resolve, reject);
  });
}

async function acquireMicrophoneStream(): Promise<MediaStream> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    throw new VoiceRecorderError('UNSUPPORTED', 'Browser does not support microphone capture');
  }

  await suspendSoundEngine();

  const hasModern =
    Boolean(navigator.mediaDevices) && typeof navigator.mediaDevices.getUserMedia === 'function';

  const getStream = (constraints: MediaStreamConstraints) =>
    hasModern
      ? navigator.mediaDevices.getUserMedia(constraints)
      : requestLegacyUserMedia(constraints);

  try {
    return await getStream({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch (err) {
    const classified = classifyMediaError(err);
    if (
      classified.code === 'PERMISSION_DENIED' ||
      classified.code === 'NOT_FOUND' ||
      classified.code === 'UNSUPPORTED'
    ) {
      throw classified;
    }
    try {
      return await getStream({ audio: true });
    } catch (fallbackErr) {
      throw classifyMediaError(fallbackErr);
    }
  }
}

function mergeFloat32Chunks(chunks: Float32Array[], totalLength: number): Float32Array {
  const out = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function downsampleLinear(
  samples: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (targetRate >= sourceRate) return samples;
  const ratio = sourceRate / targetRate;
  const nextLength = Math.max(1, Math.round(samples.length / ratio));
  const result = new Float32Array(nextLength);
  for (let i = 0; i < nextLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    if (end <= start) {
      result[i] = samples[Math.min(start, samples.length - 1)] || 0;
    } else {
      let sum = 0;
      for (let j = start; j < end; j += 1) {
        sum += samples[j];
      }
      result[i] = sum / (end - start);
    }
  }
  return result;
}

function encodeMonoWav(samples: Float32Array, sampleRate: number): Blob {
  const byteRate = sampleRate * 2;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function encodeCompactWavBlob(
  chunks: Float32Array[],
  totalSamples: number,
  sourceRate: number,
  maxBytes: number
): Blob {
  const merged = mergeFloat32Chunks(chunks, totalSamples);
  const durationSec = Math.max(0.01, totalSamples / sourceRate);
  const candidateRates = [16000, 12000, 10000, 8000];
  let chosenRate = 8000;
  for (const rate of candidateRates) {
    const estimatedBytes = 44 + Math.ceil(durationSec * rate) * 2;
    if (estimatedBytes <= maxBytes) {
      chosenRate = Math.min(sourceRate, rate);
      break;
    }
  }
  const downsampled = downsampleLinear(merged, sourceRate, chosenRate);
  return encodeMonoWav(downsampled, chosenRate);
}

interface StartVoiceCaptureOptions {
  onLimitReached?: (result: RecordedVoiceResult | null) => void;
  onError?: (err: VoiceRecorderError) => void;
  shouldAbortAfterAcquire?: () => boolean;
}

interface InternalWavEngine {
  stop: () => Blob | null;
  dispose: () => void;
}

function startWavEngine(
  stream: MediaStream,
  onMaxBytes: () => void
): InternalWavEngine {
  const Ctx = getAudioContextCtor();
  if (!Ctx) {
    throw new VoiceRecorderError('UNSUPPORTED', 'Audio recording is unavailable in this browser');
  }
  const ctx = new Ctx();
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  const source = ctx.createMediaStreamSource(stream);
  const processor = ctx.createScriptProcessor(4096, 1, 1);
  const muteGain = ctx.createGain();
  muteGain.gain.value = 0;

  const sampleRate = ctx.sampleRate || 44100;
  const maxDurationAt8k = (MAX_VOICE_RAW_BYTES - 44) / (8000 * 2); // ~26s
  const maxInputSamples = Math.floor(Math.min(MAX_VOICE_SECONDS, maxDurationAt8k) * sampleRate);

  const pcmChunks: Float32Array[] = [];
  let totalSamples = 0;
  let limitTriggered = false;
  let disposed = false;

  processor.onaudioprocess = (event: AudioProcessingEvent) => {
    if (disposed || limitTriggered) return;
    const input = event.inputBuffer.getChannelData(0);
    if (!input || input.length === 0) return;
    const copy = new Float32Array(input.length);
    copy.set(input);
    pcmChunks.push(copy);
    totalSamples += copy.length;
    if (totalSamples >= maxInputSamples) {
      limitTriggered = true;
      onMaxBytes();
    }
  };

  source.connect(processor);
  processor.connect(muteGain);
  muteGain.connect(ctx.destination);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    processor.onaudioprocess = null;
    try {
      source.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    try {
      processor.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    try {
      muteGain.disconnect();
    } catch {
      // Ignore disconnect errors
    }
    if (ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
  };

  return {
    stop: () => {
      dispose();
      if (totalSamples === 0) return null;
      return encodeCompactWavBlob(pcmChunks, totalSamples, sampleRate, MAX_VOICE_RAW_BYTES);
    },
    dispose,
  };
}

export async function startVoiceCapture(
  options: StartVoiceCaptureOptions = {}
): Promise<VoiceCaptureSession | null> {
  const stream = await acquireMicrophoneStream();

  if (options.shouldAbortAfterAcquire?.()) {
    stopMediaStream(stream);
    return null;
  }

  const startedAt = Date.now();
  let active = true;
  let cancelled = false;
  let stopPromise: Promise<RecordedVoiceResult | null> | null = null;
  let recorder: MediaRecorder | null = null;
  let wavEngine: InternalWavEngine | null = null;
  let mediaChunks: Blob[] = [];
  let mediaBytes = 0;
  let preferredMime = '';
  let fellBackToWav = false;

  const cleanup = () => {
    active = false;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors during cleanup
        }
      }
      recorder = null;
    }
    if (wavEngine) {
      wavEngine.dispose();
      wavEngine = null;
    }
    stopMediaStream(stream);
  };

  const finalizeBlob = async (
    blob: Blob | null,
    fallbackMime: string
  ): Promise<RecordedVoiceResult | null> => {
    const elapsedSec = Math.max(0, (Date.now() - startedAt) / 1000);
    if (cancelled || !blob || blob.size === 0 || elapsedSec < 0.35) {
      return null;
    }
    const dataUrl = await blobToNormalizedAudioDataUrl(blob, fallbackMime);
    if (dataUrl.length < 48 || dataUrl.length > MAX_VOICE_DATA_URL_LENGTH) {
      throw new VoiceRecorderError(
        'UNKNOWN',
        'Voice message is too long. Try recording a shorter clip.'
      );
    }
    const duration = Math.min(MAX_VOICE_SECONDS, Math.max(0.4, Math.round(elapsedSec * 10) / 10));
    return {
      dataUrl,
      duration,
      mimeType: getBaseAudioMime(blob.type || fallbackMime),
    };
  };

  const triggerAutoStop = () => {
    if (!active || stopPromise) return;
    void stop()
      .then((result) => {
        if (!cancelled) options.onLimitReached?.(result);
      })
      .catch((err) => {
        if (!cancelled) options.onError?.(classifyMediaError(err));
      });
  };

  const audioTrack = stream.getAudioTracks()[0];
  if (audioTrack) {
    audioTrack.onended = () => {
      if (active && !cancelled && !stopPromise) {
        triggerAutoStop();
      }
    };
  }

  const activateWavFallback = () => {
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // Ignore
      }
      recorder = null;
    }
    mediaChunks = [];
    mediaBytes = 0;
    fellBackToWav = true;
    wavEngine = startWavEngine(stream, triggerAutoStop);
  };

  const canUseMediaRecorder = typeof MediaRecorder !== 'undefined';

  try {
    if (canUseMediaRecorder) {
      preferredMime = pickSupportedAudioMime();
      const isStreamableOggOrWebm =
        preferredMime.startsWith('audio/webm') || preferredMime.startsWith('audio/ogg');

      const tryConstruct = (): MediaRecorder => {
        // Only apply audioBitsPerSecond on Opus/WebM/Ogg; AAC/MP4 hardware encoders can reject low bitrates
        if (preferredMime && isStreamableOggOrWebm) {
          try {
            return new MediaRecorder(stream, {
              mimeType: preferredMime,
              audioBitsPerSecond: 32000,
            });
          } catch {
            // Fall through to mimeType without bitrate
          }
        }
        if (preferredMime) {
          try {
            return new MediaRecorder(stream, { mimeType: preferredMime });
          } catch {
            // Fall through to browser default
          }
        }
        return new MediaRecorder(stream);
      };

      try {
        recorder = tryConstruct();
        recorder.ondataavailable = (event: BlobEvent) => {
          if (!event.data || event.data.size === 0 || cancelled) return;
          mediaChunks.push(event.data);
          mediaBytes += event.data.size;
          if (mediaBytes >= MAX_VOICE_RAW_BYTES && active) {
            triggerAutoStop();
          }
        };
        recorder.onerror = () => {
          if (cancelled || !active) return;
          // If MediaRecorder fails before capturing audio, seamlessly switch to WAV capture
          if (!fellBackToWav && mediaBytes === 0) {
            try {
              activateWavFallback();
              return;
            } catch (wavErr) {
              cleanup();
              options.onError?.(classifyMediaError(wavErr));
              return;
            }
          }
          cleanup();
          options.onError?.(
            new VoiceRecorderError('UNKNOWN', 'Could not record voice message. Please try again.')
          );
        };

        // Timeslice only on WebM/Ogg so MP4/Safari produces a single valid seekable container
        if (isStreamableOggOrWebm) {
          try {
            recorder.start(1000);
          } catch {
            recorder.start();
          }
        } else {
          recorder.start();
        }
      } catch {
        activateWavFallback();
      }
    } else {
      activateWavFallback();
    }
  } catch (err) {
    cleanup();
    throw classifyMediaError(err);
  }

  const stop = (): Promise<RecordedVoiceResult | null> => {
    if (stopPromise) return stopPromise;
    if (!active || cancelled) {
      cleanup();
      return Promise.resolve(null);
    }
    active = false;

    if (wavEngine) {
      const engine = wavEngine;
      wavEngine = null;
      stopPromise = (async () => {
        try {
          const blob = engine.stop();
          stopMediaStream(stream);
          return await finalizeBlob(blob, 'audio/wav');
        } finally {
          cleanup();
        }
      })();
      return stopPromise;
    }

    const currentRecorder = recorder;
    if (!currentRecorder || currentRecorder.state === 'inactive') {
      const detectedMime =
        mediaChunks.find((c) => Boolean(c.type))?.type || preferredMime || 'audio/webm';
      const blob = mediaChunks.length > 0 ? new Blob(mediaChunks, { type: detectedMime }) : null;
      cleanup();
      stopPromise = finalizeBlob(blob, detectedMime);
      return stopPromise;
    }

    stopPromise = new Promise<RecordedVoiceResult | null>((resolve, reject) => {
      let settled = false;
      const finish = async () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        const chunksCopy = mediaChunks.slice();
        const detectedMime =
          chunksCopy.find((c) => Boolean(c.type))?.type ||
          currentRecorder.mimeType ||
          preferredMime ||
          'audio/webm';
        cleanup();
        try {
          const blob = chunksCopy.length > 0 ? new Blob(chunksCopy, { type: detectedMime }) : null;
          resolve(await finalizeBlob(blob, detectedMime));
        } catch (err) {
          reject(classifyMediaError(err));
        }
      };

      const timeoutId = window.setTimeout(() => {
        void finish();
      }, STOP_TIMEOUT_MS);

      currentRecorder.onstop = () => {
        void finish();
      };
      currentRecorder.onerror = () => {
        void finish();
      };

      try {
        currentRecorder.stop();
      } catch {
        void finish();
      }
    });

    return stopPromise;
  };

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    cleanup();
  };

  return {
    stop,
    cancel,
    isActive: () => active && !cancelled,
  };
}

function readAudioFileDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    const done = (val: number) => {
      window.clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.ondurationchange = null;
      audio.onerror = null;
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(val) && val > 0 ? Math.min(MAX_VOICE_SECONDS, val) : 0);
    };
    const timer = window.setTimeout(() => done(0), 2500);
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) done(audio.duration);
    };
    audio.ondurationchange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) done(audio.duration);
    };
    audio.onerror = () => done(0);
    audio.src = objectUrl;
  });
}

export async function prepareAudioFileForVoice(file: File): Promise<RecordedVoiceResult> {
  if (!file || file.size === 0) {
    throw new Error('Selected audio file is empty.');
  }
  if (file.size > MAX_UPLOADABLE_AUDIO_FILE_BYTES) {
    throw new Error('Audio file is too large. Choose a shorter voice clip.');
  }

  const baseMime = getBaseAudioMime(file.type || '');
  const measuredDuration = await readAudioFileDuration(file);

  if (file.size <= MAX_VOICE_RAW_BYTES) {
    const dataUrl = await blobToNormalizedAudioDataUrl(file, baseMime);
    if (dataUrl.length <= MAX_VOICE_DATA_URL_LENGTH) {
      return {
        dataUrl,
        duration: measuredDuration > 0 ? Math.round(measuredDuration * 10) / 10 : 1,
        mimeType: baseMime,
      };
    }
  }

  // Re-encode oversized clips into a compact mono WAV if the browser can decode them
  const Ctx = getAudioContextCtor();
  if (!Ctx) {
    throw new Error('Voice clip is too large. Record a shorter clip.');
  }
  const ctx = new Ctx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const maxFrames = Math.min(decoded.length, Math.floor(decoded.sampleRate * MAX_VOICE_SECONDS));
    const mono = new Float32Array(maxFrames);
    const channels = Math.max(1, decoded.numberOfChannels);
    for (let ch = 0; ch < channels; ch += 1) {
      const data = decoded.getChannelData(ch);
      for (let i = 0; i < maxFrames; i += 1) {
        mono[i] += data[i] / channels;
      }
    }
    const wavBlob = encodeCompactWavBlob([mono], maxFrames, decoded.sampleRate, MAX_VOICE_RAW_BYTES);
    if (wavBlob.size > MAX_VOICE_RAW_BYTES) {
      throw new Error('Voice clip is too long. Please keep it under 25 seconds.');
    }
    const dataUrl = await blobToNormalizedAudioDataUrl(wavBlob, 'audio/wav');
    if (dataUrl.length > MAX_VOICE_DATA_URL_LENGTH) {
      throw new Error('Voice clip is too long. Please keep it under 25 seconds.');
    }
    const duration = Math.min(
      MAX_VOICE_SECONDS,
      Math.max(0.5, Math.round((maxFrames / decoded.sampleRate) * 10) / 10)
    );
    return { dataUrl, duration, mimeType: 'audio/wav' };
  } finally {
    if (ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
  }
}
