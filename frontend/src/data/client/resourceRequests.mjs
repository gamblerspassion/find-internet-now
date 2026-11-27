/** Share pending route loads (including StrictMode and repeated navigation).
 * Failures are never retained; the caller owns its settled resource cache. */
const pending = new Map();
export function loadRouteOnce(key, load) {
  if (pending.has(key)) return pending.get(key);
  const task = Promise.resolve().then(load).finally(() => {
    if (pending.get(key) === task) pending.delete(key);
  });
  pending.set(key, task);
  return task;
}
export function cacheableRouteResult(value) {
  return value?.market?.status !== 'error';
}
