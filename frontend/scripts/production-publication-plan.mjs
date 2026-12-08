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
 const lockedZip=new Set(base.familyPaths.zip),publicZip=plan.candidatePaths.filter(p=>p.startsWith('/zip/'));
 if(publicZip.length!==lockedZip.size||publicZip.some(p=>!lockedZip.has(p)))throw Error('City-first publication must preserve the exact standalone ZIP cohort');
 return plan;
}
