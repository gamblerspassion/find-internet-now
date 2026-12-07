/** Lightweight public release contract: sitemap pages must be the site's existing
 * canonical route inventory, with no duplicates or unexpected paths. Editorial
 * shortlist and per-page render gates do not block owner-approved publication.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateRelease} from './publication-release.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
export function assertPublicationBuild(env=process.env){
 if(env.REACT_APP_SEO_INDEX_MODE!=='public')return null;
 const plan=expansionPublicationPlan(read('public/data/seo/locked-city-first-manifest.json'));
 const release=validateRelease(read('src/seo/publication-approval.json'),env.REACT_APP_SITE_URL,plan.candidatePaths);
 if(release.approvedTotal!==plan.candidateTotal||plan.candidatePaths.some(p=>!release.paths.includes(p)))
   throw Error('Public sitemap does not match the website route inventory');
 return {...release,familyPaths:plan.familyPaths,approvedZipRedirectPaths:[]};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))assertPublicationBuild();
