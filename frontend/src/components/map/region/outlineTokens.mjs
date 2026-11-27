/** Shared SIGNAL satellite outline contract across official city, suburb, state and neighborhood areas.
 * ZIP-specific widget uses the same mint edge and dark satellite.
 */
export const AREA_OUTLINE_STYLE = Object.freeze({
  darkBackground: '#0b1634',
  mint: '#61e4c3',
  lightEdge: '#e8fff9',
  darkFill: '#087c67',
  fillOpacity: 0.16,
  glowWidth: 12,
  glowBlur: 6,
  glowOpacity: 0.70,
  edgeWidth: 3.2,
});
export const OFFICIAL_AREA_KINDS = Object.freeze(['state','place','neighborhood']);
