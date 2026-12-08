import {EDITORIAL_COMPARISON_PAIRS} from '../src/content/comparisonRoutes.mjs';
import {scopeSpectrumIndex} from '../src/content/territoryVisibility.mjs';
/** Production publishes the complete city-first page inventory, not the ZIP lookup universe.
 * Historical editorial classifications do not restrict the intended canonical pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
export function productionPublicationPlan(frontendRoot){
 const data=path.join(frontendRoot,'public','data');
 const base=JSON.parse(fs.readFileSync(path.join(data,'seo/locked-city-first-manifest.json'),'utf8'));
 const plan=expansionPublicationPlan(base);
 const brands=JSON.parse(fs.readFileSync(path.join(data,'providers/consumer-brands.json'),'utf8')).brands;
 const index=scopeSpectrumIndex(JSON.parse(fs.readFileSync(path.join(data,'providers/market-zip-index.json'),'utf8'))).providers;
 const zips=Object.fromEntries(Object.entries(brands).map(([id,b])=>[id,new Set(b.operator_ids.flatMap(op=>index[op]?.zips||[]))]));
 for(const [a,b] of EDITORIAL_COMPARISON_PAIRS){if(!zips[a]||!zips[b]||![...zips[a]].some(z=>zips[b].has(z)))throw Error('Comparison missing scoped overlap: '+a+'/'+b);}
 const pairKey=(a,b)=>[a,b].sort().join(':');
 const listed=new Set(EDITORIAL_COMPARISON_PAIRS.map(([a,b])=>pairKey(a,b)));
 const brandIds=Object.keys(brands).sort();
 if(listed.size!==EDITORIAL_COMPARISON_PAIRS.length)throw Error('Duplicate canonical comparison pair');
 for(let i=0;i<brandIds.length;i++)for(let j=i+1;j<brandIds.length;j++){
  const a=brandIds[i],b=brandIds[j],overlap=[...zips[a]].some(z=>zips[b].has(z));
  if(overlap&&!listed.has(pairKey(a,b)))throw Error('Missing source-backed comparison: '+a+'/'+b);
 }
 if(plan.familyPaths.comparison.length!==EDITORIAL_COMPARISON_PAIRS.length)throw Error('Comparison cohort mismatch');
 const stateManifest=JSON.parse(fs.readFileSync(path.join(data,'provider-states/manifest.json'),'utf8'));
 const publishedStates=new Set(plan.familyPaths.provider_state);if(stateManifest.paths.some(p=>!publishedStates.has(p)))throw Error('Source-eligible provider-state route missing');
 const wi=JSON.parse(fs.readFileSync(path.join(data,'provider-states/WI.json'),'utf8')).providers.xfinity;if(!wi?.index_candidate||wi.city_count<2||wi.multi_city_overlap_evidence?.length<2)throw Error('Restored Wisconsin source evidence missing');
 for(const route of plan.familyPaths.provider_state.filter(p=>!stateManifest.paths.includes(p))){
  const [,,brand,st]=route.split('/'),record=JSON.parse(fs.readFileSync(path.join(data,'provider-states',st.toUpperCase()+'.json'),'utf8')).providers[brand];
  const canonical=new Set(plan.familyPaths.city);
  if(!record||new Set(record.cities.filter(c=>canonical.has('/internet/'+st+'/'+c.city_slug)&&c.reported_zip_count>0).map(c=>c.city_slug)).size<2)throw Error('Restored state guide lacks distinct source-backed cities: '+route);
 }
 const lockedZip=new Set(base.familyPaths.zip),publicZip=plan.candidatePaths.filter(p=>p.startsWith('/zip/'));
 if(publicZip.length!==lockedZip.size||publicZip.some(p=>!lockedZip.has(p)))throw Error('City-first publication must preserve the exact standalone ZIP cohort');
 return plan;
}
