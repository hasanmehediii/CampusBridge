import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useLogout, useMe } from '../features/auth/api';
import type { Role } from '../features/auth/types';

const NAV: Record<Role, { to: string; label: string; end?: boolean }[]> = {
  STUDENT: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/learn', label: 'Learn' },
    { to: '/practice', label: 'Practice' },
    { to: '/jobs', label: 'Jobs' },
    { to: '/applications', label: 'Applications' },
    { to: '/profile', label: 'Profile' },
  ],
  RECRUITER: [
    { to: '/recruiter/jobs', label: 'Jobs' },
    { to: '/recruiter', label: 'Organization', end: true },
    { to: '/learn', label: 'Learn' },
  ],
  ADMIN: [
    { to: '/admin/organizations', label: 'Organizations' },
    { to: '/learn', label: 'Learn' },
  ],
};

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 ${
    isActive
      ? 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200'
      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`;

/** App shell with a role-based menu. The menu is a convenience; the API enforces access. */
export function AppLayout() {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const user = me.data ?? null;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 dark:focus:bg-slate-900"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" className="font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-indigo-600">
            CampusBridge
          </Link>
          <nav aria-label="Main" className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1">
            {user &&
              NAV[user.role].map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                  {item.label}
                </NavLink>
              ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span className="hidden text-slate-600 sm:inline dark:text-slate-400">{user.displayName}</span>
                <button
                  type="button"
                  disabled={logout.isPending}
                  onClick={() => logout.mutate(undefined, { onSettled: () => void navigate('/', { replace: true }) })}
                  className="shrink-0 rounded-md px-3 py-2 font-medium whitespace-nowrap text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Sign out
                </button>
              </>
            ) : (
              !me.isPending && (
                <>
                  <NavLink to="/login" className={navLinkClass}>
                    Sign in
                  </NavLink>
                  <Link
                    to="/register"
                    className="rounded-md bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    Register
                  </Link>
                </>
              )
            )}
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">The page you opened does not exist.</p>
      <Link to="/" className="mt-6 inline-block font-medium text-indigo-700 hover:underline dark:text-indigo-300">
        Go to the home page
      </Link>
    </div>
  );
}
