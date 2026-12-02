export function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function CircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className={className}>
      <circle cx="10" cy="10" r="7.25" />
    </svg>
  );
}

export function ArrowIcon({ direction, className }: { direction: 'left' | 'right'; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={className}>
      {direction === 'right' ? (
        <path
          fillRule="evenodd"
          d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.71a.75.75 0 1 1 1.024-1.08l5.25 4.92a.75.75 0 0 1 0 1.08l-5.25 4.92a.75.75 0 1 1-1.024-1.08l3.96-3.71H3.75A.75.75 0 0 1 3 10Z"
          clipRule="evenodd"
        />
      ) : (
        <path
          fillRule="evenodd"
          d="M17 10a.75.75 0 0 1-.75.75H5.612l3.96 3.71a.75.75 0 1 1-1.024 1.08l-5.25-4.92a.75.75 0 0 1 0-1.08l5.25-4.92a.75.75 0 1 1 1.024 1.08l-3.96 3.71H16.25A.75.75 0 0 1 17 10Z"
          clipRule="evenodd"
        />
      )}
    </svg>
  );
}
