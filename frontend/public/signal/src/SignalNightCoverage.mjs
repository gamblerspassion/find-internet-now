/** SIGNAL night-network render contract. This module is used by the actual G2.12
 * MapLibre GL map. It does not generate artwork, mock geometry, or retail eligibility.
 * Inputs: genuine FCC H3 PMTiles 'fiber_pct', 'cable_pct', and H3 id. The 2024
 * technology-aggregated tiles lack a fixed-wireless coverage field; green comes
 * solely from existing G2.12 Layer6 wireless-network H3 membership records.
 *
 * A single dominant technology is given a color within each FCC cell so overlap
 * does not become purple fog. This is a stylized display, NOT exclusivity: the
 * underlying shopping/research engine retains both fiber and cable percentages.
 */
export const NIGHT_NETWORK_COLORS=Object.freeze({fiber:'#f52dbd',cable:'#12abff',wireless:'#20f5a2'});
const n=k=>['to-number',['coalesce',['get',k],0]];
const fiber=n('fiber_pct'),cable=n('cable_pct');
export const nightTechColor=['case',
  ['all',['>=',fiber,93],['>=',fiber,['*',cable,.85]]],NIGHT_NETWORK_COLORS.fiber,
  ['>=',cable,22],NIGHT_NETWORK_COLORS.cable,
  ['>=',fiber,12],NIGHT_NETWORK_COLORS.fiber,'rgba(0,0,0,0)'];
export const nightTechStrength=['max',fiber,cable];
export const nightTechOpacity=['case',['>=',nightTechStrength,22],.62,['>=',nightTechStrength,12],.30,0];
export const nightRevealOpacity=null; // reveal is a top-level zoom expression (MapLibre zoom expression)
export function nightCoveragePaint(){
 return {'fill-color':nightTechColor,
  'fill-opacity':['interpolate',['linear'],['zoom'],3,0,4.8,0,6,['*',nightTechOpacity,.30],8,['*',nightTechOpacity,.85],10,nightTechOpacity,15,nightTechOpacity],
  'fill-antialias':false};
}
// Restrict wireless green to actual matching H3 r8 cell memberships. Codes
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
