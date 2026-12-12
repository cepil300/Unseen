import { useEffect, useId, useRef, useState } from 'react';
import type { ChatPhase } from '../hooks/useChatSocket.ts';
import { CircularFlag } from '../lib/countryFlags.tsx';

interface ChatConnectionHeaderProps {
  phase: ChatPhase;
  myCountry: string;
  partnerCountry: string;
}

function buildWavePath(
  width: number,
  phaseRad: number,
  amplitude: number,
  cycles: number,
): string {
  const centerY = 20;
  const steps = 32;
  const pts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = t * width;
    const envelope = Math.sin(t * Math.PI);
    const wave =
      amplitude > 0
        ? envelope * amplitude * Math.sin(t * Math.PI * 2 * cycles - phaseRad)
        : 0;
    pts.push({ x, y: centerY + wave });
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const xc = (pts[i].x + pts[i + 1].x) / 2;
    const yc = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${xc.toFixed(1)} ${yc.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function ChatConnectionHeader({
  phase,
  myCountry,
  partnerCountry,
}: ChatConnectionHeaderProps) {
  const gradId = useId();
  const [matchKey, setMatchKey] = useState(0);
  const [disconnectKey, setDisconnectKey] = useState(0);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [bridgeWidth, setBridgeWidth] = useState(320);

  const prevPhaseRef = useRef<ChatPhase>(phase);
  const disconnectTimerRef = useRef<number | null>(null);
  const bridgeRef = useRef<HTMLDivElement | null>(null);
  const waveLineRef = useRef<SVGPathElement | null>(null);
  const waveGlowRef = useRef<SVGPathElement | null>(null);
  const gradRef = useRef<SVGLinearGradientElement | null>(null);

  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    if (phase === 'matched' && prev !== 'matched') {
      if (disconnectTimerRef.current) {
        window.clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
      }
      setIsDisconnecting(false);
      setMatchKey((k) => k + 1);
      return;
    }

    if (prev === 'matched' && (phase === 'queued' || phase === 'ended')) {
      if (disconnectTimerRef.current) {
        window.clearTimeout(disconnectTimerRef.current);
      }
      setIsDisconnecting(true);
      setDisconnectKey((k) => k + 1);
      disconnectTimerRef.current = window.setTimeout(() => {
        disconnectTimerRef.current = null;
        setIsDisconnecting(false);
      }, 850);
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      if (disconnectTimerRef.current) {
        window.clearTimeout(disconnectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const el = bridgeRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(80, Math.round(el.clientWidth));
      setBridgeWidth(next);
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const isSearching = phase === 'queued' && !isDisconnecting;
  const isMatched = phase === 'matched';
  const showPartnerFlag = (isMatched || phase === 'ended') && Boolean(partnerCountry);

  useEffect(() => {
    if (!isSearching) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyPath = (d: string) => {
      waveLineRef.current?.setAttribute('d', d);
      waveGlowRef.current?.setAttribute('d', d);
    };

    if (prefersReduced) {
      applyPath(buildWavePath(bridgeWidth, 0, 0, 2));
      gradRef.current?.setAttribute('gradientTransform', 'translate(0, 0)');
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsedSec = (now - startTime) / 1000;
      const d = buildWavePath(bridgeWidth, elapsedSec * 3.1, 4.6, 2.3);
      applyPath(d);

      const drift = Math.sin(elapsedSec * 1.15) * (bridgeWidth * 0.48);
      gradRef.current?.setAttribute('gradientTransform', `translate(${drift.toFixed(1)}, 0)`);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [bridgeWidth, isSearching]);

  const initialWavePath = buildWavePath(bridgeWidth, 0, 0, 2);

  return (
    <div
      className="shrink-0 w-full px-3.5 sm:px-5 pt-1.5 pb-2"
      aria-label="Country connection header"
    >
      <div className="w-full flex items-center gap-2 sm:gap-3">
        {/* Left Avatar: User Country Flag (Static) */}
        <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0 overflow-hidden bg-[#14171D] ring-1 ring-black/10 dark:ring-white/15">
          <CircularFlag country={myCountry} />
        </div>

        {/* Center Bridge: Thin Waving Aurora Line (Searching) / Thin Settled Aurora Line (Matched) / Break (Skip) */}
        <div
          ref={bridgeRef}
          className="relative flex-1 min-w-0 h-10 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          {isDisconnecting ? (
            <svg
              key={`disconnect-${disconnectKey}`}
              viewBox="0 0 240 40"
              preserveAspectRatio="none"
              fill="none"
              className="w-full h-10 overflow-visible"
            >
              <path
                d="M 0 20 L 118 20"
                pathLength={100}
                stroke="#EF4444"
                strokeWidth="1.8"
                strokeDasharray="100 100"
                strokeLinecap="round"
                fill="none"
                vectorEffect="non-scaling-stroke"
                className="animate-chat-disconnect-retract"
              />
              <path
                d="M 240 20 L 122 20"
                pathLength={100}
                stroke="#EF4444"
                strokeWidth="1.8"
                strokeDasharray="100 100"
                strokeLinecap="round"
                fill="none"
                vectorEffect="non-scaling-stroke"
                className="animate-chat-disconnect-retract"
              />
              <g className="animate-chat-disconnect-spark">
                <circle
                  cx={120}
                  cy={20}
                  r={6.5}
                  stroke="#EF4444"
                  strokeOpacity="0.85"
                  strokeWidth="1.4"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={117}
                  y1={17}
                  x2={123}
                  y2={23}
                  stroke="#EF4444"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={123}
                  y1={17}
                  x2={117}
                  y2={23}
                  stroke="#EF4444"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            </svg>
          ) : isSearching ? (
            <svg
              viewBox={`0 0 ${bridgeWidth} 40`}
              fill="none"
              className="w-full h-10 overflow-visible"
            >
              <defs>
                <linearGradient
                  ref={gradRef}
                  id={gradId}
                  gradientUnits="userSpaceOnUse"
                  x1={-bridgeWidth * 0.75}
                  y1={0}
                  x2={bridgeWidth * 1.75}
                  y2={0}
                >
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="18%" stopColor="#8B5CF6" />
                  <stop offset="36%" stopColor="#EC4899" />
                  <stop offset="52%" stopColor="#F59E0B" />
                  <stop offset="68%" stopColor="#EC4899" />
                  <stop offset="84%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#3B82F6" />
                </linearGradient>
              </defs>
              {/* Soft subtle aurora glow under the thin wave */}
              <path
                ref={waveGlowRef}
                d={initialWavePath}
                stroke={`url(#${gradId})`}
                strokeOpacity="0.34"
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
                className="blur-[2.5px]"
              />
              {/* Thin ocean-waving aurora shimmer line matching matched line thickness */}
              <path
                ref={waveLineRef}
                d={initialWavePath}
                stroke={`url(#${gradId})`}
                strokeOpacity="0.88"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          ) : isMatched ? (
            <div
              key={`bridge-${matchKey}`}
              className="relative w-full h-[2px] rounded-full aurora-match-line overflow-hidden"
            >
              <div className="absolute inset-y-[-1px] w-1/2 rounded-full aurora-match-sweep" />
            </div>
          ) : (
            <div className="w-full flex items-center gap-5">
              <div className="flex-1 h-[1.5px] rounded-full bg-black/15 dark:bg-white/15" />
              <div className="flex-1 h-[1.5px] rounded-full bg-black/15 dark:bg-white/15" />
            </div>
          )}
        </div>

        {/* Right Avatar: Partner Country Flag / Searching Dark Circle */}
        <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 shrink-0">
          {isSearching && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-full border border-[#8B5CF6]/55 animate-chat-radar-ring"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-full border border-[#EC4899]/35 animate-chat-radar-ring-delay"
              />
            </>
          )}

          <div
            className={`relative w-full h-full rounded-full overflow-hidden ${
              isSearching
                ? 'bg-[#10131A] ring-1 ring-white/15'
                : isDisconnecting && phase === 'queued'
                  ? 'bg-[#10131A] ring-1 ring-[#EF4444]/45 transition-colors duration-300'
                  : 'bg-[#14171D] ring-1 ring-black/10 dark:ring-white/15'
            }`}
          >
            {showPartnerFlag && <CircularFlag country={partnerCountry} />}
          </div>
        </div>
      </div>
    </div>
  );
}
