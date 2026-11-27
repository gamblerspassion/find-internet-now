/** Local, verified artwork already shipped with the website.
 * Visual assets only: no changes to commercial priority, price, or territory.
 */
export const LOCAL_CITY_PROGRAM_LOGOS = Object.freeze({
  't-mobile-fiber': '/provider-logos/tmobile-fiber-logo.webp',
  't-mobile-home-internet': '/provider-logos/tmobile-5g-logo.webp',
  'att-fiber': '/provider-logos/att-fiber-logo.webp',
  'att-internet-air': '/provider-logos/att-air-logo.webp',
  'starlink': '/provider-logos/starlink-logo-landscape.webp',
  'frontier': '/provider-logos/frontier-logo.webp',
  'brightspeed': '/provider-logos/brightspeed-logo.webp',
  'spectrum': '/provider-logos/spectrum-logo.webp',
  'xfinity': '/provider-logos/xfinity-logo.webp',
  'verizon-5g-home': '/provider-logos/verizon-logo.webp',
  'verizon-fios': '/provider-logos/verizon-logo.webp',
  'kinetic': '/provider-logos/kinetic-logo.webp',
  'optimum': '/provider-logos/optimum-logo.webp',
});

export function cityProgramLogo(program = {}) {
  return LOCAL_CITY_PROGRAM_LOGOS[String(program.id || '')] || '';
}

export function cityPriceParts(price) {
  const num = Number(price);
  if (!Number.isFinite(num) || num <= 0) return null;
  const [whole, cents] = num.toFixed(2).split('.');
  return { whole, cents: cents === '00' ? '' : `.${cents}` };
}
