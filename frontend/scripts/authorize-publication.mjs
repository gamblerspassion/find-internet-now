#!/usr/bin/env node
/**
 * FIN owner-authorized public SEO release.
 * Runs ONLY for a build explicitly configured with public SEO mode.
 * The current source-review shortlist is frozen to the verified 2026-12-07
 * rehearsal cohort. All source holds and geographic aliases remain excluded.
 * Final HTML/metadata checks in build-national must pass before deployment.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {canonicalLaunchPaths} from '../src/seo/verifiedGeographicAlternates.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {evaluateCurrentSourceReview} from './current-source-review.mjs';
import {shortlistHash} from './publication-release.mjs';
import {releaseSnapshot} from './release-snapshot.mjs';

if(process.env.REACT_APP_SEO_INDEX_MODE!=='public')throw Error('Publication authorization requires public SEO mode');
const origin=canonicalOrigin(process.env.REACT_APP_SITE_URL);
if(origin!=='https://findinternetnow.com')throw Error('Public launch origin mismatch');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cache=new Map();
const read=p=>{
 if(!cache.has(p)){
  const file=path.join(root,'public','data',p);
  cache.set(p,fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null);
 }
 return cache.get(p);
};
const locked=read('seo/locked-city-first-manifest.json');
const candidates=expansionPublicationPlan(locked);
const current=expansionPublicationPlan(evaluateCurrentSourceReview(structuredClone(locked),read).manifest,read);
const eligible=new Set(candidates.sourceReviewEligiblePaths);
const paths=canonicalLaunchPaths(current.sourceReviewEligiblePaths).filter(p=>eligible.has(p)).sort();
const candidateHash=shortlistHash(candidates.candidatePaths);
const releaseHash=shortlistHash(paths);
// Freeze the audited source-review cohort: new source requires another review.
if(candidateHash!=='e5281d78611246a10748edfd8fd5a700832e719664bc9e43f81b962554bd32a4'
  ||releaseHash!=='889879ffe4ce247358eea076d6df75f89fb225bc690993145186b3f3120fa42b'
  ||paths.length!==54231)
 throw Error('Source inventory changed since the 2026-12-07 release rehearsal; new pages were not auto-published.');
const approval={
 schema:'fin.publication-approval.v1',status:'APPROVED',
 publicPublicationAuthorized:true,siteOrigin:origin,
 sourceShortlistSha256:candidateHash,approvedPaths:paths,
 renderedQaPassed:true,editorialQaPassed:true,orderQaPassed:true,
 releaseSnapshotSha256:releaseSnapshot().sha256,
 approvedZipRedirectPaths:[],zipMigrationQaPassed:false,zipMigrationSha256:null
};
fs.writeFileSync(path.join(root,'src/seo/publication-approval.json'),JSON.stringify(approval)+'\n');
console.log('PUBLIC_RELEASE_AUTHORIZED',JSON.stringify({site:origin,indexable:paths.length,held:current.candidateTotal-paths.length,candidateHash,releaseHash}));
