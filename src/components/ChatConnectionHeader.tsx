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
  const [disconnectKey, setDisconnectKey] = useState(0);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [bridgeWidth, setBridgeWidth] = useState(320);

  const prevPhaseRef = useRef<ChatPhase>(phase);
  const disconnectTimerRef = useRef<number | null>(null);
  const bridgeRef = useRef<HTMLDivElement | null>(null);
  const basePathRef = useRef<SVGPathElement | null>(null);
  const overlayPathRef = useRef<SVGPathElement | null>(null);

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
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyPath = (d: string) => {
      basePathRef.current?.setAttribute('d', d);
      overlayPathRef.current?.setAttribute('d', d);
    };

    if (prefersReduced || phase === 'ended' || isDisconnecting) {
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
  }, [bridgeWidth, isSearching, isDisconnecting, phase, matchKey]);

  const initialLinePath = buildWavePath(bridgeWidth, 0, 0, 2);
  const midX = bridgeWidth / 2;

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

        {/* Center Full-Width Straight Waving / Severed Connecting Line */}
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
            {isDisconnecting ? (
              <g key={`disconnect-${disconnectKey}`}>
                {/* Left severed half pulling back from center */}
                <path
                  d={`M 0 20 L ${(midX - 2).toFixed(1)} 20`}
                  pathLength={100}
                  stroke="#EF4444"
                  strokeWidth="1.8"
                  strokeDasharray="100 100"
                  strokeLinecap="round"
                  fill="none"
                  className="animate-chat-disconnect-retract"
                />
                {/* Right severed half pulling back from center */}
                <path
                  d={`M ${bridgeWidth} 20 L ${(midX + 2).toFixed(1)} 20`}
                  pathLength={100}
                  stroke="#EF4444"
                  strokeWidth="1.8"
                  strokeDasharray="100 100"
                  strokeLinecap="round"
                  fill="none"
                  className="animate-chat-disconnect-retract"
                />
                {/* Center break spark */}
                <g className="animate-chat-disconnect-spark">
                  <circle
                    cx={midX}
                    cy={20}
                    r={6.5}
                    stroke="#EF4444"
                    strokeOpacity="0.85"
                    strokeWidth="1.4"
                    fill="none"
                  />
                  <line
                    x1={midX - 3}
                    y1={17}
                    x2={midX + 3}
                    y2={23}
                    stroke="#EF4444"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <line
                    x1={midX + 3}
                    y1={17}
                    x2={midX - 3}
                    y2={23}
                    stroke="#EF4444"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            ) : isSearching ? (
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
              <>
                <path
                  d={`M 0 20 L ${Math.max(0, midX - 10).toFixed(1)} 20`}
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={`M ${Math.min(bridgeWidth, midX + 10).toFixed(1)} 20 L ${bridgeWidth} 20`}
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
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
            className={`relative w-full h-full rounded-full overflow-hidden ${
              isSearching
                ? 'bg-[#12161E] ring-1 ring-[#00E5FF]/45'
                : isDisconnecting && phase === 'queued'
                  ? 'bg-[#12161E] ring-1 ring-[#EF4444]/45 transition-colors duration-300'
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
