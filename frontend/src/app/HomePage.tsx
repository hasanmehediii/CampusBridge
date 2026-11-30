import { useQuery } from '@tanstack/react-query';
import { checkBackendHealth } from '../api/health';

export function HomePage() {
  const backendHealth = useQuery({
    queryKey: ['platform', 'health'],
    queryFn: ({ signal }) => checkBackendHealth(signal),
    retry: false,
  });

  const healthMessage = backendHealth.isPending
    ? 'Checking backend connection…'
    : backendHealth.isSuccess
      ? 'Backend connected'
      : 'Backend unavailable';

  return (
    <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">CampusBridge</h1>
      <p className="mt-4 max-w-xl text-lg text-slate-700 dark:text-slate-300">
        Practical learning, skill assessments, and job discovery for CSE students.
      </p>
      <p role="status" className="mt-8 border-t border-slate-300 pt-4 text-sm dark:border-slate-700">
        {healthMessage}
      </p>
    </main>
  );
}
