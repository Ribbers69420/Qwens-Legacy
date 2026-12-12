import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Compass,
  Copy,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArchNode,
  WorldArtworkPreset,
  WorldLens,
  buildGenieWorldPrompt,
} from '../lib/architectureEngine';
import {
  GenieMovementKey,
  GenieWorldHandle,
  mapKeyboardCodeToGenieKey,
  startGenieWorld,
} from '../lib/genieClient';

interface GenieWorldStageProps {
  node: ArchNode;
  path: ArchNode[];
  artwork: WorldArtworkPreset;
  compact?: boolean;
}

type SessionStatus = 'idle' | 'connecting' | 'live' | 'stopping' | 'ended';

const SESSION_DURATION_SECONDS = 120;

const LENS_OPTIONS: Array<{ id: WorldLens; label: string }> = [
  { id: 'walkthrough', label: 'Walkthrough' },
  { id: 'laboratory', label: 'Laboratory' },
  { id: 'observatory', label: 'Observatory' },
];

export function GenieWorldStage({
  node,
  path,
  artwork,
  compact = false,
}: GenieWorldStageProps) {
  const [lens, setLens] = useState<WorldLens>('walkthrough');
  const [seedFromPreview, setSeedFromPreview] = useState(true);
  const [promptText, setPromptText] = useState(() =>
    buildGenieWorldPrompt(node, path, artwork, 'walkthrough'),
  );
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_DURATION_SECONDS);
  const [isMuted, setIsMuted] = useState(false);
  const [steerInput, setSteerInput] = useState('');
  const [steerNotice, setSteerNotice] = useState<string | null>(null);
  const [activeKeys, setActiveKeys] = useState<Set<GenieMovementKey>>(new Set());
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handleRef = useRef<GenieWorldHandle | null>(null);
  const pressedKeysRef = useRef<Set<GenieMovementKey>>(new Set());
  const steerTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  // Reset default prompt when selected node or lens changes while idle/ended
  useEffect(() => {
    setImageFailed(false);
    if (status === 'idle' || status === 'ended') {
      setPromptText(buildGenieWorldPrompt(node, path, artwork, lens));
    }
  }, [node, path, artwork, lens, status]);

  const releaseAllKeys = useCallback(() => {
    const handle = handleRef.current;
    if (!handle) {
      pressedKeysRef.current.clear();
      setActiveKeys(new Set());
      return;
    }
    for (const key of pressedKeysRef.current) {
      void handle.sendKey('key_up', key);
    }
    pressedKeysRef.current.clear();
    setActiveKeys(new Set());
  }, []);

  const stopSession = useCallback(async () => {
    const handle = handleRef.current;
    if (!handle) {
      setStatus('idle');
      return;
    }
    setStatus('stopping');
    releaseAllKeys();
    handleRef.current = null;
    try {
      await handle.stop();
    } finally {
      setStatus('idle');
      setSecondsLeft(SESSION_DURATION_SECONDS);
    }
  }, [releaseAllKeys]);

  // Mandatory cleanup on unmount so Genie 4 billing always stops
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (handleRef.current) {
        void handleRef.current.stop();
        handleRef.current = null;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (steerTimerRef.current !== null) window.clearTimeout(steerTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (handleRef.current) {
        void handleRef.current.stop();
        handleRef.current = null;
      }
    };
  }, []);

  // 120-second session countdown timer
  useEffect(() => {
    if (status !== 'live') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void stopSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status, stopSession]);

  // Real-time WASD + Arrow key listener while live
  useEffect(() => {
    if (status !== 'live') return;

    const isEditableElement = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isEditableElement(e.target)) return;
      const mapped = mapKeyboardCodeToGenieKey(e.code);
      if (!mapped || !handleRef.current) return;
      e.preventDefault();
      if (!pressedKeysRef.current.has(mapped)) {
        pressedKeysRef.current.add(mapped);
        setActiveKeys(new Set(pressedKeysRef.current));
        void handleRef.current.sendKey('key_down', mapped);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapKeyboardCodeToGenieKey(e.code);
      if (!mapped || !handleRef.current) return;
      if (pressedKeysRef.current.has(mapped)) {
        pressedKeysRef.current.delete(mapped);
        setActiveKeys(new Set(pressedKeysRef.current));
        void handleRef.current.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => releaseAllKeys();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [status, releaseAllKeys]);

  const handleLaunchWorld = async () => {
    if (!videoRef.current || status === 'connecting' || status === 'live') return;
    const trimmedPrompt = promptText.trim();
    if (!trimmedPrompt) {
      setErrorMessage('Enter a world description prompt before launching.');
      return;
    }

    setErrorMessage(null);
    setSteerNotice(null);
    setStatus('connecting');
    setSecondsLeft(SESSION_DURATION_SECONDS);

    try {
      const handle = await startGenieWorld({
        videoEl: videoRef.current,
        worldPrompt: trimmedPrompt,
        referenceImageUrl: seedFromPreview && !imageFailed ? artwork.imagePath : null,
        onError: (msg) => {
          setErrorMessage(msg);
          setStatus('idle');
          handleRef.current = null;
        },
        onEnded: () => {
          releaseAllKeys();
          handleRef.current = null;
          setStatus('ended');
        },
      });
      handleRef.current = handle;
      setStatus('live');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to launch Genie 4 world session.',
      );
      setStatus('idle');
      handleRef.current = null;
    }
  };

  const handleSteerSubmit = async (textToSend?: string) => {
    const directive = (textToSend ?? steerInput).trim();
    if (!directive || !handleRef.current || status !== 'live') return;
    const sent = await handleRef.current.steerWorld(directive);
    if (!sent) {
      setSteerNotice('Wait 2 seconds between world steering impulses.');
      return;
    }
    if (!textToSend) setSteerInput('');
    setSteerNotice(`Steering sent: "${directive}"`);
    if (steerTimerRef.current !== null) window.clearTimeout(steerTimerRef.current);
    steerTimerRef.current = window.setTimeout(() => setSteerNotice(null), 2600);
  };

  const handlePadPress = (key: GenieMovementKey, down: boolean) => {
    if (!handleRef.current || status !== 'live') return;
    if (down) {
      if (!pressedKeysRef.current.has(key)) {
        pressedKeysRef.current.add(key);
        setActiveKeys(new Set(pressedKeysRef.current));
        void handleRef.current.sendKey('key_down', key);
      }
    } else if (pressedKeysRef.current.has(key)) {
      pressedKeysRef.current.delete(key);
      setActiveKeys(new Set(pressedKeysRef.current));
      void handleRef.current.sendKey('key_up', key);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const padBtnClass = (key: GenieMovementKey) =>
    `w-10 h-10 rounded-lg border text-xs font-mono font-semibold flex items-center justify-center transition-colors select-none focus-visible:outline-2 focus-visible:outline-sky-500 ${
      activeKeys.has(key)
        ? 'bg-sky-600 border-sky-500 text-white'
        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 active:bg-sky-50'
    }`;

  return (
    <section
      aria-label="Playable World Studio"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header strip */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Interactive Playable World
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Genie 4 WebRTC · 720p at 24 fps · 120s max session · {artwork.title}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {status === 'live' && (
            <>
              <span className="font-mono tabular-nums text-xs font-medium text-slate-700 px-2.5 py-1 bg-slate-100 rounded-md">
                {formatTimer(secondsLeft)} remaining
              </span>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute world audio' : 'Mute world audio'}
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void stopSession()}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop Session
              </button>
            </>
          )}
          {status === 'connecting' && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Connecting stream...
            </span>
          )}
          {status === 'stopping' && (
            <span className="text-xs font-medium text-slate-500">Ending session...</span>
          )}
        </div>
      </div>

      {/* 16:9 Viewport Chamber */}
      <div
        data-testid="genie-world-viewport"
        data-session-status={status}
        className={`relative w-full aspect-video min-h-[220px] bg-[#07090E] overflow-hidden ${
          compact ? 'max-h-[420px]' : 'max-h-[540px]'
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isMuted}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            status === 'live' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />

        {status !== 'live' && (
          <div className="absolute inset-0">
            {!imageFailed ? (
              <img
                src={artwork.imagePath}
                alt={`${artwork.title} architectural environment for ${node.name}`}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-sky-950 flex items-center justify-center">
                <div className="text-center space-y-2 px-6">
                  <Compass className="w-10 h-10 text-sky-400 mx-auto" />
                  <p className="font-display text-base font-semibold text-white">
                    {artwork.title}
                  </p>
                </div>
              </div>
            )}

            {/* Measured dark contrast scrim for legible overlay copy */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/50 to-slate-950/15 flex flex-col justify-end p-4 sm:p-6">
              <div className="max-w-2xl space-y-1.5 sm:space-y-2">
                <p className="font-mono text-[11px] sm:text-xs text-sky-200 truncate">
                  {path[1]?.name ?? 'Unified Architecture'} · {artwork.title}
                </p>
                <h3 className="font-display text-base sm:text-xl font-bold text-white leading-snug line-clamp-2">
                  Step inside {node.name}
                </h3>
                <p className="hidden sm:block text-sm text-slate-200 leading-relaxed line-clamp-2">
                  {node.description}
                </p>
                <div className="pt-1.5 sm:pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleLaunchWorld()}
                    disabled={status === 'connecting'}
                    className="px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-slate-950 bg-white hover:bg-sky-50 disabled:opacity-60 rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    {status === 'connecting' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Establishing WebRTC Stream...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        {status === 'ended' ? 'Start New Session' : 'Launch Live World'}
                      </>
                    )}
                  </button>
                  <span className="hidden sm:inline text-xs text-slate-200">
                    Move with W A S D · Look with Arrow keys
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Inline error notice if Genie 4 API/billing fails */}
      {errorMessage && (
        <div
          role="alert"
          className="mx-5 mt-4 p-4 rounded-lg border border-amber-200 bg-amber-50 flex items-start gap-3"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0 space-y-1">
            <p className="text-sm font-semibold text-amber-950">
              Live World Session Unavailable
            </p>
            <p className="text-xs text-amber-900 leading-relaxed">{errorMessage}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleLaunchWorld()}
              className="px-3 py-1.5 text-xs font-medium text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:text-amber-950 rounded-md"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Live Steering & Keyboard Controls (shown while live) */}
      {status === 'live' && (
        <div className="p-5 border-b border-slate-200 bg-slate-50/70 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Movement & Look pads */}
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-xs font-medium text-slate-500 mb-2">
                  Movement (W A S D)
                </div>
                <div className="grid grid-cols-3 gap-1 w-fit">
                  <span />
                  <button
                    type="button"
                    aria-label="Move forward"
                    onMouseDown={() => handlePadPress('key_w', true)}
                    onMouseUp={() => handlePadPress('key_w', false)}
                    onMouseLeave={() => handlePadPress('key_w', false)}
                    onTouchStart={() => handlePadPress('key_w', true)}
                    onTouchEnd={() => handlePadPress('key_w', false)}
                    className={padBtnClass('key_w')}
                  >
                    W
                  </button>
                  <span />
                  <button
                    type="button"
                    aria-label="Move left"
                    onMouseDown={() => handlePadPress('key_a', true)}
                    onMouseUp={() => handlePadPress('key_a', false)}
                    onMouseLeave={() => handlePadPress('key_a', false)}
                    onTouchStart={() => handlePadPress('key_a', true)}
                    onTouchEnd={() => handlePadPress('key_a', false)}
                    className={padBtnClass('key_a')}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    aria-label="Move backward"
                    onMouseDown={() => handlePadPress('key_s', true)}
                    onMouseUp={() => handlePadPress('key_s', false)}
                    onMouseLeave={() => handlePadPress('key_s', false)}
                    onTouchStart={() => handlePadPress('key_s', true)}
                    onTouchEnd={() => handlePadPress('key_s', false)}
                    className={padBtnClass('key_s')}
                  >
                    S
                  </button>
                  <button
                    type="button"
                    aria-label="Move right"
                    onMouseDown={() => handlePadPress('key_d', true)}
                    onMouseUp={() => handlePadPress('key_d', false)}
                    onMouseLeave={() => handlePadPress('key_d', false)}
                    onTouchStart={() => handlePadPress('key_d', true)}
                    onTouchEnd={() => handlePadPress('key_d', false)}
                    className={padBtnClass('key_d')}
                  >
                    D
                  </button>
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-500 mb-2">
                  Camera (Arrows)
                </div>
                <div className="grid grid-cols-3 gap-1 w-fit">
                  <span />
                  <button
                    type="button"
                    aria-label="Look up"
                    onMouseDown={() => handlePadPress('arrow_up', true)}
                    onMouseUp={() => handlePadPress('arrow_up', false)}
                    onMouseLeave={() => handlePadPress('arrow_up', false)}
                    onTouchStart={() => handlePadPress('arrow_up', true)}
                    onTouchEnd={() => handlePadPress('arrow_up', false)}
                    className={padBtnClass('arrow_up')}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <span />
                  <button
                    type="button"
                    aria-label="Look left"
                    onMouseDown={() => handlePadPress('arrow_left', true)}
                    onMouseUp={() => handlePadPress('arrow_left', false)}
                    onMouseLeave={() => handlePadPress('arrow_left', false)}
                    onTouchStart={() => handlePadPress('arrow_left', true)}
                    onTouchEnd={() => handlePadPress('arrow_left', false)}
                    className={padBtnClass('arrow_left')}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Look down"
                    onMouseDown={() => handlePadPress('arrow_down', true)}
                    onMouseUp={() => handlePadPress('arrow_down', false)}
                    onMouseLeave={() => handlePadPress('arrow_down', false)}
                    onTouchStart={() => handlePadPress('arrow_down', true)}
                    onTouchEnd={() => handlePadPress('arrow_down', false)}
                    className={padBtnClass('arrow_down')}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Look right"
                    onMouseDown={() => handlePadPress('arrow_right', true)}
                    onMouseUp={() => handlePadPress('arrow_right', false)}
                    onMouseLeave={() => handlePadPress('arrow_right', false)}
                    onTouchStart={() => handlePadPress('arrow_right', true)}
                    onTouchEnd={() => handlePadPress('arrow_right', false)}
                    className={padBtnClass('arrow_right')}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Mid-session text steering */}
            <div className="flex-1 max-w-xl space-y-2.5">
              <label
                htmlFor="world-steer-input"
                className="block text-xs font-medium text-slate-600"
              >
                Mid-Session World Steering
              </label>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSteerSubmit();
                }}
                className="flex items-center gap-2"
              >
                <input
                  id="world-steer-input"
                  type="text"
                  value={steerInput}
                  onChange={(e) => setSteerInput(e.target.value)}
                  placeholder="Describe an action or environmental shift..."
                  className="flex-1 h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <button
                  type="submit"
                  className="h-10 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  Steer World
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {artwork.quickSteers.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => void handleSteerSubmit(preset)}
                    className="text-left px-2.5 py-1 text-xs text-slate-700 bg-white border border-slate-200 hover:border-sky-300 hover:text-sky-900 rounded-md transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {steerNotice && (
                <p className="text-xs text-sky-700 font-medium">{steerNotice}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* World Setup Prompt & Lens Configuration */}
      <div className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="World camera perspective lens"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {LENS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={status === 'live'}
                onClick={() => setLens(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  lens === opt.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 disabled:opacity-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={seedFromPreview}
              disabled={status === 'live'}
              onChange={(e) => setSeedFromPreview(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            Seed frame 0 from architectural preview
          </label>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="genie-world-prompt"
              className="text-xs font-medium text-slate-700"
            >
              World Setup Prompt
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setPromptText(buildGenieWorldPrompt(node, path, artwork, lens))
                }
                disabled={status === 'live'}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy Prompt
                  </>
                )}
              </button>
            </div>
          </div>

          <textarea
            id="genie-world-prompt"
            rows={3}
            value={promptText}
            disabled={status === 'live'}
            onChange={(e) => setPromptText(e.target.value)}
            className="w-full p-3 text-xs leading-relaxed font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:opacity-60 resize-y"
          />
        </div>
      </div>
    </section>
  );
}
