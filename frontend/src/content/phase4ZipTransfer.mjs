import {consolidatedZipResearch} from './consolidatedZipResearch.mjs';
const city=/^\/internet\/[a-z]{2}\/[a-z0-9-]+$/;
const area=/^\/internet\/[a-z]{2}\/[a-z0-9-]+\/areas\/[a-z0-9-]+$/;
const validZip=z=>/^\d{5}$/.test(z||'');
export function phase4DestinationLinks(disposition,zip){
 if(!validZip(zip)||disposition?.phase4ContentDisposition?.lookupPreserved!==true)return [];
 const choices=disposition.phase4ContentDisposition.choices||[];
 return [...new Map(choices.filter(c=>c?.name&&(c.kind==='city'?city: c.kind==='neighborhood'?area:/^$/).test(c.url)).map(c=>[c.url,{...c,href:c.canFocusZip?`${c.url}?zip=${zip}`:c.url}])).values()];
}
export function phase4RouteZips(doc,state,route){
 if(doc?.schema!=='fin-locked-zip-content-transfers-v1'||doc.state!==state||!(city.test(route)||area.test(route))||route.split('/')[2]!==state.toLowerCase())return [];
 return [...new Set((doc.routes?.[route]||[]).filter(validZip))];
}
/** Existing deep dives remain intact; append missing ZIPs from original source. */
export async function extendZipResearch({existing,name,zips,getRaw,existingFindings}){
 const records=[...(existing?.zips||[])];const known=new Set(records.map(r=>r.zip));
 const added=await Promise.all([...new Set(zips||[])].filter(z=>validZip(z)&&!known.has(z)).map(async zip=>consolidatedZipResearch(await getRaw(zip),zip,name,existingFindings)?.zips?.[0]||null));
 for(const r of added)if(r&&(r.findings.length||r.networkExamples.length||r.speeds.length))records.push(r);
 return records.length?{...(existing||{}),city:name,zipCount:records.length,zips:records}:existing||null;
}
