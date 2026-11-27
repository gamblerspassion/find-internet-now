/** SIGNAL night-network render contract. This module is used by the actual G2.12
 * MapLibre GL map. It does not generate artwork, mock geometry, or retail eligibility.
 * Inputs: genuine FCC H3 PMTiles 'fiber_pct', 'cable_pct', and H3 id. The 2024
 * technology-aggregated tiles lack a fixed-wireless coverage field; the wireless layer comes
 * solely from existing G2.12 Layer6 wireless-network H3 membership records. The website uses violet for wireless,
 * green for fiber, and cyan for cable, exactly as its provider cards and charts.
 *
 * A single dominant technology is given a color within each FCC cell so overlap
 * does not become purple fog. This is a stylized display, NOT exclusivity: the
 * underlying shopping/research engine retains both fiber and cable percentages.
 */
// Same meaning and colors as Find Internet Now provider rows, tech chips and charts.
// FCC fixed-wireless H3 observations remain constrained by the existing source filter.
export const NIGHT_NETWORK_COLORS=Object.freeze({fiber:'#0CAD81',cable:'#0891B2',wireless:'#7C3AED'});
const n=k=>['to-number',['coalesce',['get',k],0]];
const fiber=n('fiber_pct'),cable=n('cable_pct');
export const nightTechColor=['case',
  ['all',['>=',fiber,93],['>=',fiber,['*',cable,.85]]],NIGHT_NETWORK_COLORS.fiber,
  ['>=',cable,22],NIGHT_NETWORK_COLORS.cable,
  ['>=',fiber,12],NIGHT_NETWORK_COLORS.fiber,'rgba(0,0,0,0)'];
export const nightTechStrength=['max',fiber,cable];
export const nightTechOpacity=['case',['>=',nightTechStrength,22],.62,['>=',nightTechStrength,12],.30,0];
// The homepage starts at zoom 3.6. Previously the overlay was fully transparent
// until 4.8, so shoppers saw a dark map with no coverage on arrival. Keep the
// exact FCC/H3 features and technology colors, but reveal them at national zoom.
export const nightRevealOpacity=null; // opacity remains source-strength and zoom dependent
export function nightCoveragePaint(){
 return {'fill-color':nightTechColor,
  'fill-opacity':['interpolate',['linear'],['zoom'],2,['*',nightTechOpacity,.55],3.6,['*',nightTechOpacity,.78],6,['*',nightTechOpacity,.82],8,nightTechOpacity,15,nightTechOpacity],
  'fill-antialias':false};
}
// Restrict wireless violet to actual matching H3 r8 cell memberships. Codes
// 70, 71 and 72 are FCC fixed-wireless reporting technologies in this dataset.
export function wirelessIdsForZip(source,zip){
 const out=new Set();
 if(source?.schema!=='signal-provider-h3-cells-v1'||source.prefix!==zip.slice(0,3))return [];
 for(const [key,ids] of Object.entries(source.markets?.[zip]??{})){
  const technology=key.split('|').at(-1);
  if(!['70','71','72'].includes(technology)||!Array.isArray(ids))continue;
  for(const id of ids)if(/^[a-f0-9]{15}$/.test(id))out.add(id);
 }
 return [...out];
}
export function verifiedWirelessFilter(ids){
 if(!ids?.length)return ['==',['get','h3'],'__no_wireless__'];
 return ['match',['get','h3'],ids,true,false];
}
export function technologyForCode(tech){
 return ['70','71','72'].includes(String(tech))?'wireless':['40','50'].includes(String(tech))?'cable':['60','61','62'].includes(String(tech))?'fiber':'other';
}
