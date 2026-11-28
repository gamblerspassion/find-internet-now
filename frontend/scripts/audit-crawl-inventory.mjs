import fs from 'node:fs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
import {canonicalPath,makePublicationPolicy} from '../src/seo/publicationPolicy.mjs';
import {evaluateCurrentSourceReview} from './current-source-review.mjs';
import {releaseCrawlerFiles,shortlistHash} from './publication-release.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const manifest=read('../public/data/seo/locked-city-first-manifest.json');
const approval=read('../src/seo/publication-approval.json');
const all=manifest.candidatePaths,eligible=manifest.sourceReviewEligiblePaths,held=manifest.lookupOnlyPaths;
const paths=new Set(all), e=new Set(eligible), h=new Set(held), family=new Set(), errors=[];
for(const [key,rows] of Object.entries(manifest.familyPaths))for(const route of rows){if(family.has(route)||!paths.has(route))errors.push(`Invalid family membership: ${key} ${route}`);family.add(route);}
for(const p of all)if(!validPublicPagePath(p)||canonicalPath(p)!==p||!family.has(p)||e.has(p)===h.has(p))errors.push(`Invalid canonical/eligibility: ${p}`);
for(const p of [...eligible,...held])if(!paths.has(p))errors.push(`Unexpected classified path ${p}`);
if(paths.size!==all.length||e.size!==eligible.length||h.size!==held.length||paths.size!==e.size+h.size)errors.push('Inventory duplicates or incomplete classification');
if(shortlistHash(all)!==manifest.candidateSha256)errors.push('Locked inventory hash mismatch');
// Dry-run sitemap partition with all eligible routes, not a publication approval.
// Use the reserved .invalid host and do not write any production crawler files.
const origin='https://fin-audit.invalid';
const cache=new Map(),readData=p=>{if(!cache.has(p)){const file=new URL('../public/data/'+p,import.meta.url);cache.set(p,fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null);}return cache.get(p);};
const current=evaluateCurrentSourceReview(structuredClone(manifest),readData);
const expanded=expansionPublicationPlan(current.manifest,readData);
const effective=expanded.sourceReviewEligiblePaths,effectiveSet=new Set(effective);
const files=releaseCrawlerFiles({origin,paths:effective,familyPaths:expanded.familyPaths});
const seen=new Set(), counts={};
for(const [name,xml] of Object.entries(files)){if(!name.endsWith('.xml')||name==='sitemap.xml')continue;const urls=[...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);counts[name]=urls.length;if(urls.length>50000||Buffer.byteLength(xml)>50*1024*1024)errors.push(`Sitemap limit: ${name}`);for(const url of urls){const p=url.slice(origin.length);if(!url.startsWith(origin+'/')||!effectiveSet.has(p)||seen.has(p))errors.push(`Wrong or duplicate sitemap URL: ${url}`);seen.add(p);}}
if(seen.size!==effectiveSet.size)errors.push('Dry-run sitemap does not match exact eligible inventory');
const staging=makePublicationPolicy(approval,origin,'staging');if(all.some(p=>!staging(p).noindex)||approval.publicPublicationAuthorized||approval.approvedPaths.length)errors.push('Unexpected live publication');
console.log(JSON.stringify({scope:'Source inventory and dry-run sitemap only; not rendered HTML or Google indexing',lockedCandidatePaths:paths.size,lockedSourceReviewEligible:e.size,lockedLookupOnly:h.size,candidatePaths:expanded.candidateTotal,expansionCandidates:expanded.expansionPaths.length,expansionSourceQualified:expanded.expansionEligiblePaths.length,expansionHeld:expanded.expansionHeldPaths.length,newlyHeld:current.newlyHeld.length,newlyEligible:current.newlyEligible.length,additionalProviderCityHolds:current.newlyHeld.filter(p=>manifest.familyPaths.provider_city.includes(p)).length,effectiveSourceReviewEligible:effectiveSet.size,approvedPublicPaths:approval.approvedPaths.length,families:Object.fromEntries(Object.entries(expanded.familyPaths).map(([k,v])=>[k,v.length])),dryRunSitemapFiles:Object.keys(counts).length,dryRunSitemapUrls:seen.size,dryRunCounts:counts,newlyHeldPaths:current.newlyHeld,newlyEligiblePaths:current.newlyEligible,errors},null,2));if(errors.length)process.exitCode=1;
