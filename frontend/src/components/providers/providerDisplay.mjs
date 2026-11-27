/** Responsive card-count policy, independent of the underlying provider inventory. */
export const MOBILE_PROVIDER_PREVIEW_COUNT = 3;
export const MORE_PROVIDER_BATCH = 6;
export function initialProviderPreviewCount(wide, initialLimit = 6) {
  const desktopCount = Number.isInteger(initialLimit) && initialLimit > 0 ? initialLimit : 6;
  return wide ? desktopCount : Math.min(MOBILE_PROVIDER_PREVIEW_COUNT, desktopCount);
}
export function nextProviderExtraCount(current, total, base) {
  return Math.min(Math.max(0, total - base), Math.max(0, current) + MORE_PROVIDER_BATCH);
}
