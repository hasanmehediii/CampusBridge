/** Accent colours for track cards, matching the landing page's track grid. */
const TRACK_STYLES = [
  {
    iconBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300',
    badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/70',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-700',
  },
  {
    iconBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/90 dark:text-teal-300',
    badge: 'bg-teal-50 text-teal-800 ring-teal-200 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-800/70',
    hoverBorder: 'hover:border-teal-300 dark:hover:border-teal-700',
  },
  {
    iconBg: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/90 dark:text-cyan-300',
    badge: 'bg-cyan-50 text-cyan-800 ring-cyan-200 dark:bg-cyan-950/70 dark:text-cyan-300 dark:ring-cyan-800/70',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-700',
  },
  {
    iconBg: 'bg-sky-100 text-sky-800 dark:bg-sky-950/90 dark:text-sky-300',
    badge: 'bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:ring-sky-800/70',
    hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-700',
  },
  {
    iconBg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/90 dark:text-indigo-300',
    badge: 'bg-indigo-50 text-indigo-800 ring-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800/70',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-700',
  },
  {
    iconBg: 'bg-violet-100 text-violet-800 dark:bg-violet-950/90 dark:text-violet-300',
    badge: 'bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:ring-violet-800/70',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-700',
  },
  {
    iconBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/90 dark:text-amber-300',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/70',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-700',
  },
] as const;

export function trackStyle(index: number) {
  return TRACK_STYLES[((index % TRACK_STYLES.length) + TRACK_STYLES.length) % TRACK_STYLES.length];
}
