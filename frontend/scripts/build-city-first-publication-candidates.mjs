#!/usr/bin/env node
/** Stage QA-ready editorial candidates for the locked V1 city roster.
 * Generates one manifest with grounded release decisions for all city URLs.
 * --apply places PENDING_RENDER_QA in the actual overview shards (never auto-index).
 * It does not create a sitemap or enable redirects.
 */
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname, '..');
const publicData=path.join(root,'public/data');
const out=path.join(root,'release-evidence/city-first-editorial');
fs.mkdirSync(out,{recursive:true});
const apply=process.argv.includes('--apply');
const counters={total:0,withSourceResearch:0,withoutSourceResearch:0,eligibleForRenderReview:0,missingCommercialCandidate:0,invalidResearchEvidence:0,alreadyApproved:0,stagedInOverviews:0,newlyWritten:0,candidateOnlyProgramRoutes:0,states:0,oneZipPending:0,multiZipPending:0};
const queue=[];const examples=[];
for(const file of fs.readdirSync(path.join(publicData,'city-research')).filter(x=>/^[A-Z]{2}\.json$/.test(x)).sort()){
 const state=file.slice(0,2);counters.states++;
 const doc=JSON.parse(fs.readFileSync(path.join(publicData,'city-research',file),'utf8'));
 const overviewPath=path.join(publicData,'overviews/cities_by_state',file);
 const overview=JSON.parse(fs.readFileSync(overviewPath,'utf8'));
 const partnersPath=path.join(publicData,'commercial/partner-city-by-state',file);
 const partnerDoc=fs.existsSync(partnersPath)?JSON.parse(fs.readFileSync(partnersPath,'utf8')):{};
 const partners=partnerDoc.cities||{};
 const candidateOnly=partnerDoc.candidateOnlyCities||{};
 let changed=false;
 for(const [slug,content] of Object.entries(doc.cities)){
  counters.total++;
  const c=overview.cities[slug]; if(!c)throw new Error(`Missing original city source ${state}/${slug}`);
  const pathName=`/internet/${state.toLowerCase()}/${slug}`;
  const zipSet=new Set((c.zips||[]).map(x=>x.zip));
  const sourceZips=[...new Set([content.lead,...(content.supporting||[])].filter(f=>f&&f.refs?.length&&zipSet.has(f.zip)&&f.detail&&f.category).map(x=>x.zip))].sort();
  const originalSourceValid=content.research_status==='SOURCE_BACKED'&&content.lead?.refs?.length>0&&zipSet.has(content.lead.zip);
  const progs=[...new Set(Object.values(partners[slug]||{}).flat().filter(p=>p.programId&&p.zips?.some(z=>zipSet.has(z))).map(p=>p.programId))].sort();
  const fallbackProgs=[...new Set(Object.values(candidateOnly[slug]||{}).flat()
    .filter(p=>p.programId&&p.candidateBasis==='ZIP_PROVIDER_CANDIDATE_ONLY'&&p.zips?.some(z=>zipSet.has(z)))
    .map(p=>p.programId))].sort();
  if(fallbackProgs.length)counters.candidateOnlyProgramRoutes++;
  if(!originalSourceValid)counters.withoutSourceResearch++;else counters.withSourceResearch++;
  const reasons=[];
  if(!originalSourceValid)reasons.push('NO_SOURCE_BACKED_LOCAL_FINDING');
  if(originalSourceValid&&!sourceZips.length){reasons.push('SOURCE_ZIP_NOT_IN_CITY');counters.invalidResearchEvidence++;}
  if(!progs.length){reasons.push(fallbackProgs.length?'ZIP_CANDIDATE_ONLY_NOT_DIRECT_NETWORK':'NO_SCOPED_COMMERCIAL_PROGRAM');counters.missingCommercialCandidate++;}
  if(c.cityFirstEditorial?.decision==='QUALITY_CANDIDATE'){counters.alreadyApproved++;continue;}
  if(reasons.length){queue.push({path:pathName,state,city:content.city,reason:reasons.join('|'),zips:content.local_areas.map(x=>x.zip).join('|'),programs:progs.join('|'),candidateOnlyPrograms:fallbackProgs.join('|')});continue;}
  counters.eligibleForRenderReview++;
  if(content.local_area_count===1)counters.oneZipPending++;else counters.multiZipPending++;
  const staged={decision:'PENDING_RENDER_QA',sourceZips,programIds:progs,
    researchFindingCount:1+(content.supporting||[]).length,
    sourceRefs:[...new Set([content.lead,...(content.supporting||[])].flatMap(x=>x.refs||[]))].slice(0,12),
    reviewSource:'fin-city-research-v1',reviewNote:'Requires rendered-page and quality review before publishing. No automatic approval.'};
  if(apply){
   const prior=JSON.stringify(c.cityFirstEditorial||null);if(prior!==JSON.stringify(staged)){c.cityFirstEditorial=staged;changed=true;counters.newlyWritten++;}
   counters.stagedInOverviews++;
  }
  if(examples.length<30)examples.push({path:pathName,sourceZips:sourceZips.slice(0,3),programs:progs.slice(0,4)});
 }
 if(apply&&changed)fs.writeFileSync(overviewPath,JSON.stringify(overview)+'\n');
}
if(counters.total!==26702)throw new Error('Unexpected V1 city count '+counters.total);
if(counters.total!==counters.eligibleForRenderReview+queue.length+counters.alreadyApproved)throw new Error('Candidate accounting mismatch');
const manifest={schema:'fin-city-editorial-staging-v1',date:'2026-11-23',apply,counters,
 publicationStatus:'UNPUBLISHED; PENDING_RENDER_QA does not satisfy cityEligibility.',
 source:'public/data/city-research and public/data/commercial/partner-city-by-state',
 directNetworkApprovalNote:'Candidate-only shopping options appear in a separate data field and never satisfy a source-backed editorial approval.',sample:examples};
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(out,'research-and-program-review-queue.csv'),['canonical_url,state,city,reason,residential_zips,direct_program_ids,candidate_only_program_ids',...queue.map(r=>[r.path,r.state,r.city,r.reason,r.zips,r.programs,r.candidateOnlyPrograms||''].map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\n')+'\n');
console.log(JSON.stringify(counters,null,2));
