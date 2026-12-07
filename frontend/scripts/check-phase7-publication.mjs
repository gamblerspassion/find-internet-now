import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateRelease} from './publication-release.mjs';
import {evaluateCurrentSourceReview} from './current-source-review.mjs';
import {releaseSnapshot} from './release-snapshot.mjs';
import {isVerifiedGeographicAlternate} from '../src/seo/verifiedGeographicAlternates.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const load=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
export function assertPublicationBuild(env=process.env){
 if(env.REACT_APP_SEO_INDEX_MODE!=='public')return;
 const locked=load('public/data/seo/locked-city-first-manifest.json');
 const plan=expansionPublicationPlan(locked);
 if(plan.schema!=='fin.locked-city-first-manifest.v1'||plan.lockedRecordCount!==55824||plan.candidateTotal!==plan.candidatePaths.length)throw new Error('Public SEO blocked: invalid locked city-first inventory.');
 const shortlist=plan.candidatePaths;
 const approval=load('src/seo/publication-approval.json');
 const release=validateRelease(approval,env.REACT_APP_SITE_URL,shortlist);
 if(release.paths.some(isVerifiedGeographicAlternate))throw new Error('Public SEO blocked: geographic alternate cannot be separately indexed.');
 if(approval.releaseSnapshotSha256!==releaseSnapshot().sha256)throw new Error('Public SEO blocked: approval is not bound to this exact source/data snapshot.');
 if(!fs.existsSync(path.join(root,'package-lock.json'))||!fs.existsSync(path.join(root,'../package-lock.json')))throw new Error('Public SEO blocked: reproducible dependency lockfiles missing.');
 const source=new Set(plan.sourceReviewEligiblePaths||[]);
 const lookupOnly=new Set(plan.lookupOnlyPaths||[]);
 if(release.paths.some(p=>lookupOnly.has(p)))throw new Error('Public SEO blocked: a lookup-only destination cannot be independently indexed.');
 const historical=new Set(load('public/data/seo/release-manifest.json').approvedPaths);
 const geographic=new Set([...plan.familyPaths.city,...plan.familyPaths.neighborhood,...plan.expansionEligiblePaths]);
 if(release.paths.some(p=>!source.has(p)||(!geographic.has(p)&&!historical.has(p))))throw new Error('Public SEO blocked: shortlist no longer matches source eligibility.');
 const cache=new Map(),read=p=>{if(!cache.has(p)){const f=path.join(root,'public/data',p);cache.set(p,fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null);}return cache.get(p);};
 const current=new Set(expansionPublicationPlan(evaluateCurrentSourceReview(structuredClone(locked),read).manifest,read).sourceReviewEligiblePaths);
 if(release.paths.some(p=>!current.has(p)))throw new Error('Public SEO blocked: current source evidence hold on approved route.');
 const migration=load('src/seo/locked-zip-migration-candidates.json');
 const redirects=approval.approvedZipRedirectPaths??[];
 if(!Array.isArray(redirects)||new Set(redirects).size!==redirects.length)throw new Error('Public SEO blocked: invalid ZIP migration approval.');
 if(redirects.length){
  const hash=createHash('sha256').update(JSON.stringify(migration)).digest('hex');
  const approved=new Set(release.paths);
  if(approval.zipMigrationQaPassed!==true||approval.zipMigrationSha256!==hash||migration.lockedInventorySha256!==locked.candidateSha256||approval.lockedInventorySha256!==locked.candidateSha256||redirects.some(p=>!/^\/zip\/\d{5}$/.test(p)||!migration.candidateRedirects[p]||!approved.has(migration.candidateRedirects[p])||approved.has(p)))throw new Error('Public SEO blocked: ZIP redirect is not covered by verified migration approval.');
 }
 return {...release,familyPaths:plan.familyPaths,approvedZipRedirectPaths:redirects};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))assertPublicationBuild();
