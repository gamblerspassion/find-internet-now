/** Reuse the same brand palette as national and local provider pages. */
import { providerVisualTheme } from './providerVisualTheme.mjs';

const COMPARISON_IDS = Object.freeze([
  'att','spectrum','xfinity','frontier','brightspeed','verizon',
  'tmobile','metronet','optimum','kinetic','altafiber','starlink','hughesnet','viasat'
]);
export const COMPARISON_BRAND_ACCENTS = Object.freeze(Object.fromEntries(
  COMPARISON_IDS.map(id => {
    const { accent, tint } = providerVisualTheme(id);
    return [id, Object.freeze({accent,soft:tint})];
  })
));
const FALLBACK = Object.freeze({accent:'#59DFC0',soft:'#DFF9F3'});
export function comparisonBrandTheme(providerId) {
  return COMPARISON_BRAND_ACCENTS[String(providerId || '').toLowerCase()] || FALLBACK;
}
