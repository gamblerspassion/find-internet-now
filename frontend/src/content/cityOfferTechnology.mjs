/** Shopping-only filter labels. The commercial-program order never changes. */
export const CITY_OFFER_FILTERS = Object.freeze([
  {id:'all',label:'All'}, {id:'wired',label:'Fiber & wired'},
  {id:'cable',label:'Cable'}, {id:'wireless',label:'5G home'},
  {id:'satellite',label:'Satellite'},
]);
export function cityOfferCategory(program) {
  const id = String(program?.id || '').toLowerCase();
  if (id === 'starlink' || id.includes('satellite')) return 'satellite';
  if (id.includes('home-internet') || id.includes('internet-air') || id.includes('5g-home')) return 'wireless';
  if (id === 'xfinity' || id === 'spectrum') return 'cable';
  return 'wired';
}
export function availableCityOfferFilters(programs = []) {
  const groups = new Set(programs.map(cityOfferCategory));
  // One provider never creates a redundant row of filter buttons.
  return groups.size < 2 ? [] : CITY_OFFER_FILTERS.filter(f => f.id === 'all' || groups.has(f.id));
}
export function filterCityOffers(programs = [], category = 'all') {
  return category === 'all' ? programs : programs.filter(p => cityOfferCategory(p) === category);
}
