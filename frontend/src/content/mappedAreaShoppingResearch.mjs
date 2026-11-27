import {localReportVisible} from './localResearchVisibility.mjs';
const validZip=z=>/^\d{5}$/.test(z||'');
const fraction=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
export const MAPPED_AREA_TECHS=['fiber','cable','fixed_wireless'];
/** Present measured area intersection beside separately measured ZIP network
 * reports. Never multiply geography by coverage or sum operator footprints. */
export function mappedAreaShoppingRows(research,scopedZip=''){
 const g=research?.geographicContext;
 if(g?.schema!=='fin-area-geographic-context-v1')return [];
 const profiles=new Map((research.profiles||[]).filter(p=>validZip(p.zip)&&p.ref===`FCC:${p.period}:ZCTA:${p.zip}`&&/^\d{4}-\d{2}-\d{2}$/.test(p.period)).map(p=>[p.zip,p]));
 const rows=[];const seen=new Set();
 for(const z of g.zipIntersections||[]){
  if(!validZip(z.zip)||seen.has(z.zip)||!fraction(z.sharePct)||z.sharePct===0)continue;
  seen.add(z.zip);const p=profiles.get(z.zip);const technologies={};
  for(const n of p?.technologyLeaders||[]){
   if(!MAPPED_AREA_TECHS.includes(n.technology)||!n.reporter||!fraction(n.footprintPct)||!localReportVisible(n,z.zip))continue;
   if(!technologies[n.technology]||n.footprintPct>technologies[n.technology].footprintPct)technologies[n.technology]={reporter:n.reporter,footprintPct:n.footprintPct};
  }
  rows.push({zip:z.zip,sharePct:z.sharePct,areaSqKm:z.areaSqKm,technologies,period:p?.period||'',ref:p?.ref||'',selected:scopedZip===z.zip});
 }
 return rows.sort((a,b)=>Number(b.selected)-Number(a.selected)||b.sharePct-a.sharePct||a.zip.localeCompare(b.zip));
}
