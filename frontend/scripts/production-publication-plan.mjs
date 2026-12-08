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
 if(plan.familyPaths.comparison.length!==EDITORIAL_COMPARISON_PAIRS.length)throw Error('Comparison cohort mismatch');
 const lockedZip=new Set(base.familyPaths.zip),publicZip=plan.candidatePaths.filter(p=>p.startsWith('/zip/'));
 if(publicZip.length!==lockedZip.size||publicZip.some(p=>!lockedZip.has(p)))throw Error('City-first publication must preserve the exact standalone ZIP cohort');
 return plan;
}
