import { useEffect, useRef, useState } from 'react';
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
  const steps = 28;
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
  const [matchKey, setMatchKey] = useState(0);
  const [bridgeWidth, setBridgeWidth] = useState(320);
  const prevPhaseRef = useRef<ChatPhase>(phase);
  const bridgeRef = useRef<HTMLDivElement | null>(null);
  const basePathRef = useRef<SVGPathElement | null>(null);
  const overlayPathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    if (phase === 'matched' && prevPhaseRef.current !== 'matched') {
      setMatchKey((k) => k + 1);
    }
    prevPhaseRef.current = phase;
  }, [phase]);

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

  const isSearching = phase === 'queued';
  const isMatched = phase === 'matched';
  const showPartnerFlag = (isMatched || phase === 'ended') && Boolean(partnerCountry);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyPath = (d: string) => {
      basePathRef.current?.setAttribute('d', d);
      overlayPathRef.current?.setAttribute('d', d);
    };

    if (prefersReduced || phase === 'ended') {
      applyPath(buildWavePath(bridgeWidth, 0, 0, 2));
      return;
    }

    const amplitude = isSearching ? 4.8 : 2.3;
    const cycles = isSearching ? 2.4 : 2.0;
    const speed = isSearching ? 3.2 : 1.9;

    let rafId = 0;
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsedSec = (now - startTime) / 1000;
      const d = buildWavePath(bridgeWidth, elapsedSec * speed, amplitude, cycles);
      applyPath(d);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [bridgeWidth, isSearching, phase, matchKey]);

  const initialLinePath = buildWavePath(bridgeWidth, 0, 0, 2);

  return (
    <div
      className="shrink-0 w-full px-3.5 sm:px-5 pt-1.5 pb-2"
      aria-label="Country connection header"
    >
      <div className="w-full flex items-center">
        {/* Left Avatar: User Country Flag (Static) */}
        <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0 overflow-hidden bg-[#14171D] ring-1 ring-black/10 dark:ring-white/15">
          <CircularFlag country={myCountry} />
        </div>

        {/* Center Full-Width Straight Waving Connecting Line */}
        <div
          ref={bridgeRef}
          className="relative flex-1 min-w-0 h-10 overflow-visible pointer-events-none"
          aria-hidden="true"
        >
          <svg
            viewBox={`0 0 ${bridgeWidth} 40`}
            fill="none"
            className="w-full h-10 overflow-visible"
          >
            {isSearching ? (
              <>
                <path
                  ref={basePathRef}
                  d={initialLinePath}
                  stroke="#00E5FF"
                  strokeOpacity="0.34"
                  strokeWidth="1.5"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  ref={overlayPathRef}
                  d={initialLinePath}
                  pathLength={100}
                  stroke="#00E5FF"
                  strokeWidth="2.4"
                  strokeDasharray="0.7 11.8"
                  strokeLinecap="round"
                  fill="none"
                  className="animate-chat-bridge-flow [filter:drop-shadow(0_0_4px_rgba(0,229,255,0.75))]"
                />
              </>
            ) : isMatched ? (
              <g key={`bridge-${matchKey}`}>
                <path
                  ref={basePathRef}
                  d={initialLinePath}
                  stroke="#00E5FF"
                  strokeOpacity="0.48"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  ref={overlayPathRef}
                  d={initialLinePath}
                  pathLength={100}
                  stroke="#00E5FF"
                  strokeWidth="2.6"
                  strokeDasharray="22 130"
                  strokeLinecap="round"
                  fill="none"
                  className="animate-chat-bridge-sweep [filter:drop-shadow(0_0_7px_rgba(0,229,255,0.95))]"
                />
              </g>
            ) : (
              <path
                ref={basePathRef}
                d={initialLinePath}
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="1.5"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </svg>
        </div>

        {/* Right Avatar: Partner Country Flag / Searching Radar Circle */}
        <div className="relative z-10 w-9 h-9 sm:w-10 sm:h-10 shrink-0">
          {isSearching && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-full border border-[#00E5FF]/70 animate-chat-radar-ring"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-full border border-[#00E5FF]/40 animate-chat-radar-ring"
                style={{ animationDelay: '1.05s' }}
              />
            </>
          )}

          <div
            key={isMatched ? `frame-${matchKey}` : 'frame-idle'}
            className={`relative w-full h-full rounded-full overflow-hidden ${
              isMatched
                ? 'bg-[#14171D] animate-chat-frame-flash'
                : isSearching
                  ? 'bg-[#12161E] ring-1 ring-[#00E5FF]/45'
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
