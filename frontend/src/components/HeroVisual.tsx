import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { useLanguage } from '../lib/i18n';

const EXTRUSION_DEPTHS = [-7, -5, -3, -1, 1, 3, 5, 7] as const;

/** Idle spin speed in degrees per second (one turn every 12 s). */
const AUTO_SPIN = 30;
/** Pointer movement in pixels that still counts as a click rather than a drag. */
const CLICK_SLOP = 6;
const TRACK_CYCLE_MS = 2800;
const STAGE_CLASS = 'pointer-events-none absolute flex size-[290px] items-center justify-center sm:size-[340px]';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  );
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export function HeroVisual() {
  const { t } = useLanguage();
  const tracks = t.landing.tracks;
  const reducedMotion = usePrefersReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const shieldRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  // Animation state lives in a ref so pointer moves never re-render React.
  const motion = useRef({
    angle: 0,
    velocity: AUTO_SPIN,
    flipTarget: null as number | null,
    dragging: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastMoveTime: 0,
    moved: 0,
  });

  const [activeTrack, setActiveTrack] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Main animation loop; it only runs while the visual is on screen.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let frame = 0;
    let last = 0;
    let visible = true;

    const tick = (now: number) => {
      const m = motion.current;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const autoSpin = reducedMotion ? 0 : AUTO_SPIN;

      if (m.dragging) {
        // Angle is driven directly by pointer moves.
      } else if (m.flipTarget !== null) {
        const delta = m.flipTarget - m.angle;
        m.angle += delta * Math.min(1, dt * 7);
        if (Math.abs(delta) < 0.5) {
          m.angle = m.flipTarget;
          m.flipTarget = null;
          m.velocity = 0;
        }
      } else {
        // Throw inertia eases back towards the idle spin.
        m.velocity += (autoSpin - m.velocity) * Math.min(1, dt * 1.4);
        m.angle += m.velocity * dt;
      }

      const shown = m.angle;
      const facing = Math.cos((shown * Math.PI) / 180);
      if (shieldRef.current) {
        shieldRef.current.style.transform = `rotateX(${1.5 + 5.5 * facing}deg) rotateY(${shown}deg)`;
      }
      if (shadowRef.current) {
        const width = 0.45 + 0.55 * Math.abs(facing);
        shadowRef.current.style.transform = `scaleX(${width}) scaleY(${0.85 + 0.15 * Math.abs(facing)})`;
        shadowRef.current.style.opacity = String(0.2 + 0.16 * Math.abs(facing));
      }

      if (visible) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      const wasVisible = visible;
      visible = entry.isIntersecting;
      if (visible && !wasVisible) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(container);
    frame = requestAnimationFrame(tick);

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reducedMotion]);

  // Cycle the highlighted track in the floating pill and on the orbit ring.
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => setActiveTrack((i) => (i + 1) % tracks.length), TRACK_CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reducedMotion, tracks.length]);

  const flip = () => {
    const m = motion.current;
    m.flipTarget = (Math.round(m.angle / 180) + 1) * 180;
    setPulseKey((k) => k + 1);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    if (m.dragging && event.pointerId === m.pointerId) {
      const dx = event.clientX - m.lastX;
      const now = performance.now();
      const elapsed = Math.max((now - m.lastMoveTime) / 1000, 0.008);
      m.angle += dx * 0.6;
      m.velocity = Math.max(-900, Math.min(900, (dx * 0.6) / elapsed));
      m.moved += Math.abs(dx);
      m.lastX = event.clientX;
      m.lastMoveTime = now;
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const m = motion.current;
    m.dragging = true;
    m.pointerId = event.pointerId;
    m.startX = event.clientX;
    m.lastX = event.clientX;
    m.lastMoveTime = performance.now();
    m.moved = 0;
    m.flipTarget = null;
    m.velocity = 0;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    if (!m.dragging || event.pointerId !== m.pointerId) return;
    m.dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    // A throw that has gone stale (pointer held still) should not keep spinning.
    if (performance.now() - m.lastMoveTime > 120) m.velocity = 0;
    if (event.type === 'pointerup' && m.moved < CLICK_SLOP) flip();
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const m = motion.current;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      flip();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      m.flipTarget = null;
      m.velocity = event.key === 'ArrowLeft' ? -420 : 420;
    }
  };

  const track = tracks[activeTrack];

  return (
    <div
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={t.landing.heroVisualLabel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={handleKeyDown}
      className={`group relative mx-auto flex h-[340px] w-full max-w-lg touch-pan-y items-center justify-center rounded-[2.5rem] outline-none select-none focus-visible:ring-2 focus-visible:ring-emerald-600/60 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent sm:h-[400px] lg:h-[430px] ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
    >
      {/* Luminous radial aura behind the 3D stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(closest-side_at_50%_46%,rgba(16,185,129,0.28),rgba(13,148,136,0.12)_55%,transparent)] dark:bg-[radial-gradient(closest-side_at_50%_46%,rgba(16,185,129,0.24),rgba(20,184,166,0.09)_55%,transparent)]"
      />

      {/* Ambient 2D orbital guide circles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-[300px] rounded-full border border-emerald-700/10 sm:size-[360px] dark:border-emerald-400/15"
      />
      <div
        aria-hidden="true"
        className="animate-cb-spin-reverse pointer-events-none absolute size-[235px] rounded-full border border-dashed border-teal-700/20 sm:size-[285px] dark:border-teal-300/20"
      />

      {/* Floating decorative dots & 4-point sparkles */}
      <span
        aria-hidden="true"
        className="absolute top-12 left-8 size-2 rounded-full bg-emerald-600/75 dark:bg-emerald-400/80"
      />
      <span
        aria-hidden="true"
        className="absolute right-8 bottom-24 size-2.5 rounded-full bg-teal-500/65 dark:bg-teal-300/75"
      />
      <SparkleIcon className="animate-cb-twinkle absolute top-6 right-14 size-5 text-teal-600/50 dark:text-teal-300/60" />
      <SparkleIcon className="animate-cb-twinkle absolute bottom-14 left-5 size-4 text-emerald-700/45 [animation-delay:1.6s] dark:text-emerald-300/50" />

      {/* Ripple burst on flip; kept outside the 3D stage so it never intersects the shield */}
      {pulseKey > 0 && !reducedMotion && (
        <span
          key={pulseKey}
          aria-hidden="true"
          className="pointer-events-none absolute z-0 -mt-16 flex items-center justify-center"
        >
          <span className="animate-cb-pulse-ring size-[200px] rounded-full border-2 border-emerald-400/80 sm:size-[230px] dark:border-emerald-300/70" />
        </span>
      )}

      {/*
        Three stacked stages instead of one shared 3D world. Planes that intersect the spinning shield
        (orbit ring, pedestal, cube) made the browser mis-sort layers and blank out parts of the emblem,
        so only the shield itself lives in a preserve-3d context and the ring is split into a back half
        drawn behind it and a front half drawn over it.
      */}
      <div aria-hidden="true" className={`${STAGE_CLASS} z-0`} style={{ perspective: '1100px' }}>
        <OrbitRing half="back" tracks={tracks} activeTrack={activeTrack} />

        {/* Pedestal + shadow that follows the shield's turn */}
        <div className="pointer-events-none absolute bottom-6 flex flex-col items-center sm:bottom-8">
          <div ref={shadowRef} className="-mb-2 h-3.5 w-28 bg-[radial-gradient(closest-side,rgba(2,44,34,0.55),transparent)] dark:bg-[radial-gradient(closest-side,rgba(0,0,0,0.85),transparent)]" />
          <div className="relative h-9 w-44 rounded-full bg-gradient-to-b from-emerald-200 via-teal-400 to-emerald-900 shadow-[0_16px_32px_rgba(6,78,59,0.28)] sm:w-48 dark:from-emerald-400/40 dark:via-teal-700 dark:to-emerald-950 dark:shadow-[0_18px_36px_rgba(0,0,0,0.65)]">
            <div className="absolute inset-x-1 top-0.5 h-4 rounded-full bg-gradient-to-r from-white/75 via-emerald-50/90 to-teal-100/70 dark:from-emerald-300/35 dark:via-teal-200/25 dark:to-emerald-400/20" />
          </div>
        </div>
      </div>

      <div aria-hidden="true" className={`${STAGE_CLASS} z-10`} style={{ perspective: '1100px' }}>
        {/* Levitating shield; its spin is driven by the animation loop */}
        <div className="animate-cb-float-slow relative -mt-8 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
          <div ref={shieldRef} className="relative size-[196px] sm:size-[224px]" style={{ transformStyle: 'preserve-3d' }}>
            {EXTRUSION_DEPTHS.map((z) => (
              <div
                key={z}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ transform: `translateZ(${z}px)` }}
              >
                <ShieldSilhouette fill={z < 0 ? '#053b2c' : '#065f46'} stroke="#047857" />
              </div>
            ))}

            {/* Solid side wall: faces the viewer when the shield is edge-on, so it never vanishes */}
            <div
              className="pointer-events-none absolute top-[8%] bottom-[5%] left-1/2 -ml-[8px] w-[16px] rounded-full bg-gradient-to-b from-emerald-300 via-emerald-600 to-emerald-900 ring-1 ring-emerald-700/60"
              style={{ transform: 'rotateY(90deg)' }}
            />

            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ transform: 'translateZ(8.5px)', backfaceVisibility: 'hidden' }}
            >
              <ShieldFront />
            </div>

            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ transform: 'rotateY(180deg) translateZ(8.5px)', backfaceVisibility: 'hidden' }}
            >
              <ShieldBack />
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className={`${STAGE_CLASS} z-10`} style={{ perspective: '1100px' }}>
        <OrbitRing half="front" tracks={tracks} activeTrack={activeTrack} />

        {/* Left foreground track cube */}
        <div className="animate-cb-float-delayed pointer-events-none absolute bottom-12 left-4 hidden sm:block">
          <div className="relative h-14 w-11 rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-700 to-emerald-950 p-2 shadow-xl shadow-emerald-950/25 ring-1 ring-emerald-300/40">
            <div className="h-2.5 w-full rounded-md bg-emerald-200/80" />
            <div className="mt-2 h-1 w-5 rounded-full bg-teal-200/80" />
            <div className="mt-1 h-1 w-3.5 rounded-full bg-teal-200/60" />
          </div>
        </div>
      </div>

      {/* Floating top-right pill cycling through the seven tracks */}
      <div
        aria-hidden="true"
        className="animate-cb-float-delayed pointer-events-none absolute top-6 right-2 z-20 hidden min-w-[11.5rem] rounded-2xl border border-emerald-950/10 bg-white/90 px-3.5 py-2 shadow-lg shadow-emerald-950/10 backdrop-blur-md sm:flex sm:items-center sm:gap-2.5 dark:border-emerald-400/20 dark:bg-slate-900/90 dark:shadow-black/50"
      >
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 font-mono text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          {String(activeTrack + 1).padStart(2, '0')}
        </span>
        <div key={activeTrack} className="animate-cb-fade-up text-left">
          <p className="max-w-[9.5rem] truncate text-[11px] font-bold text-slate-900 dark:text-white">{track.title}</p>
          <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
            {t.landing.heroTrackPill} {activeTrack + 1}/{tracks.length} · {track.tag}
          </p>
        </div>
      </div>

      {/* Interaction hint, shown on hover and keyboard focus */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2 z-20 hidden -translate-y-1/2 rounded-full bg-slate-900/80 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block dark:bg-white/85 dark:text-slate-900"
      >
        {t.landing.heroVisualHint}
      </span>

      {/* Signature floating bottom-right glass pill */}
      <div className="animate-cb-float-slow pointer-events-none absolute right-2 bottom-4 z-20 flex items-center gap-2.5 rounded-full border border-emerald-950/10 bg-white/95 py-2 pr-4 pl-2.5 shadow-[0_14px_34px_rgba(6,78,59,0.16)] backdrop-blur-md sm:right-4 sm:bottom-6 dark:border-emerald-400/20 dark:bg-slate-900/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="size-4">
            <path d="M5 10.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{t.landing.heroFloatingPill}</span>
      </div>
    </div>
  );
}

type TrackItem = { slug: string };

/** One half of the tilted orbit ring; the back half sits behind the shield and the front half over it. */
function OrbitRing({ half, tracks, activeTrack }: { half: 'back' | 'front'; tracks: readonly TrackItem[]; activeTrack: number }) {
  return (
    <div
      className="pointer-events-none absolute -mt-8 size-[276px] sm:size-[324px]"
      style={{
        transform: 'rotateX(72deg) rotateY(-12deg)',
        clipPath: half === 'back' ? 'inset(-12% -12% 50% -12%)' : 'inset(50% -12% -12% -12%)',
      }}
    >
      <div className="animate-cb-orbit-spin size-full rounded-full border-[3px] border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.28)] dark:border-emerald-300/55">
        {tracks.map((item, index) => {
          const theta = (index / tracks.length) * Math.PI * 2 - Math.PI / 2;
          const active = index === activeTrack;
          return (
            <span
              key={item.slug}
              className={`absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br transition-all duration-500 ${
                active
                  ? 'scale-150 from-amber-200 to-amber-500 shadow-[0_0_18px_rgba(251,191,36,0.95)]'
                  : 'from-emerald-200 to-teal-500 shadow-[0_0_12px_rgba(16,185,129,0.85)]'
              }`}
              style={{ left: `${50 + 50 * Math.cos(theta)}%`, top: `${50 + 50 * Math.sin(theta)}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}

function ShieldSilhouette({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <svg viewBox="0 0 200 220" fill="none" className="size-full">
      <path
        d="M100 18L174 46V108C174 156 142 192 100 208C58 192 26 156 26 108V46L100 18Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
      />
    </svg>
  );
}

function ShieldFront() {
  return (
    <svg viewBox="0 0 200 220" fill="none" className="size-full drop-shadow-[0_12px_20px_rgba(6,78,59,0.28)]">
      <defs>
        <linearGradient id="cb-shield-rim-f" x1="25" y1="18" x2="175" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="40%" stopColor="#6ee7b7" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="cb-shield-core-f" x1="40" y1="30" x2="160" y2="195" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="60%" stopColor="#064e3b" />
          <stop offset="100%" stopColor="#022c22" />
        </linearGradient>
        <linearGradient id="cb-shield-sheen" x1="20" y1="20" x2="170" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="cb-shield-clip-f">
          <path d="M100 28L162 52V106C162 148 134 180 100 194C66 180 38 148 38 106V52L100 28Z" />
        </clipPath>
      </defs>

      {/* Outer Metallic Bevel */}
      <path
        d="M100 18L174 46V108C174 156 142 192 100 208C58 192 26 156 26 108V46L100 18Z"
        fill="url(#cb-shield-rim-f)"
        stroke="#065f46"
        strokeWidth="2.5"
      />
      {/* Inner Recessed Shield Face */}
      <path
        d="M100 28L162 52V106C162 148 134 180 100 194C66 180 38 148 38 106V52L100 28Z"
        fill="url(#cb-shield-core-f)"
      />
      {/* Specular Diagonal Glint */}
      <g clipPath="url(#cb-shield-clip-f)">
        <rect x="10" y="15" width="180" height="110" fill="url(#cb-shield-sheen)" className="animate-cb-sheen" />
      </g>

      {/* Graduation Cap Crown */}
      <path d="M100 48L134 62L100 76L66 62L100 48Z" fill="#14b8a6" stroke="#ccfbf1" strokeWidth="1.8" />
      <path d="M126 66V82" stroke="#fbbf24" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="126" cy="84" r="3.2" fill="#fbbf24" />

      {/* Code Brackets + Verified Checkmark */}
      <path
        d="M72 102L56 118L72 134"
        stroke="#5eead4"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M128 102L144 118L128 134"
        stroke="#5eead4"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M84 120L96 132L118 106"
        stroke="#a7f3d0"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Verified Tier Dots */}
      <circle cx="84" cy="158" r="3" fill="#34d399" />
      <circle cx="100" cy="158" r="3" fill="#5eead4" />
      <circle cx="116" cy="158" r="3" fill="#34d399" />
    </svg>
  );
}

function ShieldBack() {
  return (
    <svg viewBox="0 0 200 220" fill="none" className="size-full drop-shadow-[0_12px_20px_rgba(6,78,59,0.28)]">
      <defs>
        <linearGradient id="cb-shield-rim-b" x1="175" y1="18" x2="25" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="50%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
        <linearGradient id="cb-shield-core-b" x1="40" y1="30" x2="160" y2="195" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="60%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#022c22" />
        </linearGradient>
      </defs>

      <path
        d="M100 18L174 46V108C174 156 142 192 100 208C58 192 26 156 26 108V46L100 18Z"
        fill="url(#cb-shield-rim-b)"
        stroke="#047857"
        strokeWidth="2.5"
      />
      <path
        d="M100 28L162 52V106C162 148 134 180 100 194C66 180 38 148 38 106V52L100 28Z"
        fill="url(#cb-shield-core-b)"
      />

      {/* CampusBridge Bridge Arch Emblem on Reverse */}
      <circle cx="100" cy="108" r="36" stroke="#5eead4" strokeWidth="2.5" strokeOpacity="0.45" />
      <path
        d="M68 122C75 98 87 88 100 88C113 88 125 98 132 122"
        stroke="#ecfdf5"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path d="M64 122H136" stroke="#ecfdf5" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="100" cy="76" r="4" fill="#fbbf24" />
      <path d="M84 122V104M116 122V104" stroke="#a7f3d0" strokeWidth="3.5" strokeLinecap="round" />
      <text
        x="100"
        y="152"
        textAnchor="middle"
        fill="#a7f3d0"
        fontSize="11"
        fontWeight="700"
        letterSpacing="2"
      >
        VERIFIED
      </text>
    </svg>
  );
}

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className={className}>
      <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" strokeLinejoin="round" />
    </svg>
  );
}
