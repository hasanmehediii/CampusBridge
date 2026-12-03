import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/feedback';
import { useLanguage } from '../../lib/i18n';
import { useMe } from './api';
import type { Role } from './types';

/**
 * Route guard. Only a convenience for the UI: the API enforces every role and ownership rule itself.
 * Signed-out users go to sign-in and come back afterwards.
 */
export function RequireRole({ roles }: { roles: Role[] }) {
  const me = useMe();
  const location = useLocation();
  const { t } = useLanguage();

  if (me.isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <LoadingState label={t.guards.checkingSession} />
      </div>
    );
  }
  if (me.isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ErrorState error={me.error} onRetry={() => void me.refetch()} />
      </div>
    );
  }
  if (!me.data) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (!roles.includes(me.data.role)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-white">{t.guards.noAccessTitle}</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{t.guards.noAccessBody}</p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            {t.common.backToHome}
          </Link>
        </div>
      </div>
    );
  }
  return <Outlet />;
}
