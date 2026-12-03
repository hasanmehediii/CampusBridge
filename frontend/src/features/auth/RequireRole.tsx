import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/feedback';
import { useMe } from './api';
import type { Role } from './types';

/**
 * Route guard. Only a convenience for the UI: the API enforces every role and ownership rule itself.
 * Signed-out users go to sign-in and come back afterwards.
 */
export function RequireRole({ roles }: { roles: Role[] }) {
  const me = useMe();
  const location = useLocation();

  if (me.isPending) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <LoadingState label="Checking your session…" />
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
        <h1 className="text-2xl font-semibold">No access</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">This page is not available for your account.</p>
        <Link to="/" className="mt-6 inline-block font-medium text-indigo-700 hover:underline dark:text-indigo-300">
          Go to the home page
        </Link>
      </div>
    );
  }
  return <Outlet />;
}
