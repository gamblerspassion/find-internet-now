/** Presentation-only terminology. Never use for IDs, source records or URLs. */
export function customerFacingText(value) {
  return String(value ?? '')
    .replace(/\b(?:ZCTA|ZTA)s?\b/gi, match => /s$/i.test(match) ? 'ZIP areas' : 'ZIP area')
    .replace(/ZIP area[- ]based lookup only/gi, 'Search by ZIP')
    .replace(/\bNearest ZIP research market\b/gi, 'Nearby ZIP area')
    .replace(/\bZIP market(s?)\b/gi, 'ZIP area$1')
    .replace(/\bZIP-based lookup only\b/gi, 'Search by ZIP');
}
export const locationKindLabel = kind => ({zip:'ZIP code',city:'City',state:'State',address:'Address',area:'Neighborhood'}[kind] || 'Location');
