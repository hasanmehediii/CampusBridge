export async function checkBackendHealth(signal?: AbortSignal): Promise<{ status: 'UP' }> {
  const response = await fetch('/actuator/health', { signal });
  if (!response.ok) {
    throw new Error('Backend health check failed');
  }

  const health: unknown = await response.json();
  if (typeof health !== 'object' || health === null || !('status' in health) || health.status !== 'UP') {
    throw new Error('Backend health check did not report UP');
  }

  return { status: 'UP' };
}
