/** Presentation helpers only; no provider lookup or eligibility logic. */
export function offerRailState({scrollTop=0,clientHeight=0,scrollHeight=0}={}) {
  return {more: scrollTop + clientHeight < scrollHeight - 2, back: scrollTop > 2};
}
export function nextOfferRailScroll(metrics) {
  const {scrollTop=0,clientHeight=0,scrollHeight=0}=metrics;
  return offerRailState(metrics).more ? Math.min(Math.max(0,scrollHeight-clientHeight),scrollTop+Math.max(80,clientHeight*0.8)) : 0;
}
/** Only carry a ZIP that the current city actually allows the visitor to select. */
export function cityCheckoutZip(kind, selectedZip, zips=[]) {
  return kind==='city' && /^\d{5}$/.test(String(selectedZip||'')) && zips.some(z=>z.zip===selectedZip) ? selectedZip : '';
}
