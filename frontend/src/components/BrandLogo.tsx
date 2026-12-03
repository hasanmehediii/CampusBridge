export function BrandLogo({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="cb-brand-grad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="55%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="10" fill="url(#cb-brand-grad)" />
      <path
        d="M8.5 23.5C10.5 16.5 14 13.5 18 13.5C22 13.5 25.5 16.5 27.5 23.5"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M7.5 23.5H28.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="18" cy="11.2" r="2.2" fill="#a7f3d0" />
      <path d="M13 23.5V18.5M23 23.5V18.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
