import { useLanguage } from '../lib/i18n';

const EXTRUSION_DEPTHS = [-7, -5, -3, -1, 1, 3, 5, 7] as const;

export function HeroVisual() {
  const { t } = useLanguage();

  return (
    <div className="relative mx-auto flex h-[340px] w-full max-w-lg items-center justify-center sm:h-[400px] lg:h-[430px]">
      {/* Luminous radial aura behind the 3D stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_46%,rgba(16,185,129,0.30),rgba(13,148,136,0.12)_48%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle_at_50%_46%,rgba(16,185,129,0.25),rgba(20,184,166,0.10)_50%,transparent_72%)]"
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
      <SparkleIcon className="absolute top-6 right-14 size-5 text-teal-600/50 dark:text-teal-300/60" />
      <SparkleIcon className="absolute bottom-14 left-5 size-4 text-emerald-700/45 dark:text-emerald-300/50" />

      {/* True 3D Perspective Stage */}
      <div
        aria-hidden="true"
        className="relative z-10 flex size-[290px] items-center justify-center sm:size-[340px]"
        style={{ perspective: '1100px' }}
      >
        {/* Shared preserve-3d 3D world so the tilted ellipse genuinely wraps around (behind & in front of) the shield */}
        <div
          className="relative flex size-full items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Tilted 3D Orbital Energy Ring: back half passes behind shield, front half crosses over shield */}
          <div
            className="animate-cb-orbit-3d pointer-events-none absolute -mt-8 size-[276px] rounded-full border-[3px] border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.28)] sm:size-[324px] dark:border-emerald-300/55"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Orbiting glowing nodes */}
            <span className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full bg-gradient-to-br from-emerald-200 to-teal-500 shadow-[0_0_16px_rgba(16,185,129,0.95)]" />
            <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-gradient-to-br from-teal-100 to-emerald-500 shadow-[0_0_14px_rgba(20,184,166,0.9)]" />
          </div>

          {/* Sculpted 3D Pedestal + Synchronized Dynamic Shadow */}
          <div
            className="pointer-events-none absolute bottom-6 flex flex-col items-center sm:bottom-8"
            style={{ transform: 'translateZ(-20px)' }}
          >
            {/* Dynamic cast shadow synced with Shield Y-axis turn */}
            <div className="animate-cb-shadow-y -mb-2 h-3.5 w-28 rounded-full bg-emerald-950/45 blur-[5px] dark:bg-black/75" />
            {/* 3D Isometric Pedestal Disc */}
            <div className="relative h-9 w-44 rounded-full bg-gradient-to-b from-emerald-200 via-teal-400 to-emerald-900 shadow-[0_16px_32px_rgba(6,78,59,0.28)] sm:w-48 dark:from-emerald-400/40 dark:via-teal-700 dark:to-emerald-950 dark:shadow-[0_18px_36px_rgba(0,0,0,0.65)]">
              <div className="absolute inset-x-1 top-0.5 h-4 rounded-full bg-gradient-to-r from-white/75 via-emerald-50/90 to-teal-100/70 dark:from-emerald-300/35 dark:via-teal-200/25 dark:to-emerald-400/20" />
            </div>
          </div>

          {/* Levitating + Y-Axis Rotating 3D Shield Assembly */}
          <div className="animate-cb-float-slow relative -mt-8 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
            <div
              className="animate-cb-shield-y relative size-[196px] sm:size-[224px]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Extruded 3D thickness layers so edge-on view looks solid and physical */}
              {EXTRUSION_DEPTHS.map((z) => (
                <div
                  key={z}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  style={{ transform: `translateZ(${z}px)` }}
                >
                  <ShieldSilhouette fill={z < 0 ? '#053b2c' : '#065f46'} stroke="#047857" />
                </div>
              ))}

              {/* FRONT FACE (translateZ +8.5px) */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ transform: 'translateZ(8.5px)', backfaceVisibility: 'hidden' }}
              >
                <ShieldFront />
              </div>

              {/* BACK FACE (rotateY 180deg, translateZ +8.5px) */}
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{ transform: 'rotateY(180deg) translateZ(8.5px)', backfaceVisibility: 'hidden' }}
              >
                <ShieldBack />
              </div>
            </div>
          </div>

          {/* Left Foreground 3D Track Cube */}
          <div
            className="animate-cb-float-delayed pointer-events-none absolute bottom-12 left-4 hidden sm:block"
            style={{ transform: 'translateZ(30px)' }}
          >
            <div className="relative h-14 w-11 rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-700 to-emerald-950 p-2 shadow-xl shadow-emerald-950/25 ring-1 ring-emerald-300/40">
              <div className="h-2.5 w-full rounded-md bg-emerald-200/80" />
              <div className="mt-2 h-1 w-5 rounded-full bg-teal-200/80" />
              <div className="mt-1 h-1 w-3.5 rounded-full bg-teal-200/60" />
            </div>
          </div>
        </div>
      </div>

      {/* Floating top-right glass metric pill */}
      <div className="animate-cb-float-delayed absolute top-6 right-2 z-20 hidden rounded-2xl border border-emerald-950/10 bg-white/90 px-3.5 py-2 shadow-lg shadow-emerald-950/10 backdrop-blur-md sm:flex sm:items-center sm:gap-2.5 dark:border-emerald-400/20 dark:bg-slate-900/90 dark:shadow-black/50">
        <span className="inline-flex size-7 items-center justify-center rounded-xl bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          L2
        </span>
        <div className="text-left">
          <p className="text-[11px] font-bold text-slate-900 dark:text-white">DSA &amp; SQL</p>
          <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">60%+ Match</p>
        </div>
      </div>

      {/* Signature floating bottom-right glass pill */}
      <div className="animate-cb-float-slow absolute right-2 bottom-4 z-20 flex items-center gap-2.5 rounded-full border border-emerald-950/10 bg-white/95 py-2 pr-4 pl-2.5 shadow-[0_14px_34px_rgba(6,78,59,0.16)] backdrop-blur-md sm:right-4 sm:bottom-6 dark:border-emerald-400/20 dark:bg-slate-900/95 dark:shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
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
