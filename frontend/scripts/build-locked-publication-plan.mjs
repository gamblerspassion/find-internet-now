/** Compile the owner-locked national inventory into a separate source-review
 * publication register. This does not grant editorial or live migration approval. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {consolidatedZipResearch} from '../src/content/consolidatedZipResearch.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),D=path.join(R,'public/data'),E=path.join(R,'release-evidence/phase7-locked-publication');fs.mkdirSync(E,{recursive:true});
const read=p=>JSON.parse(fs.readFileSync(path.join(D,p),'utf8')),write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x)+'\n');
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const csv=(p,headers,rows)=>fs.writeFileSync(path.join(E,p),[headers,...rows].map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n');
const plan=read('seo/locked-city-first-manifest.json'),old=new Set(read('seo/release-manifest.json').approvedPaths),review=new Set(plan.sourceReviewEligiblePaths),all=new Set(plan.candidatePaths),cities=new Set(plan.familyPaths.city),areas=new Set(plan.familyPaths.neighborhood),retained=new Set(plan.familyPaths.zip);
assert.equal(all.size,55781);assert.equal(plan.lockedRecordCount,55824);assert.equal(retained.size,3645);assert.ok([...review].every(p=>all.has(p)));assert.ok([...all].every(validPublicPagePath));
const lookupOnly=new Set(plan.lookupOnlyPaths||[]);if(plan.lookupOnlyPaths){assert.equal(lookupOnly.size,all.size-review.size);assert.ok([...lookupOnly].every(p=>all.has(p)&&!review.has(p)&&plan.lookupOnlyReasons?.[p]));}
const stateResearch=new Map(),get=(m,k,file)=>{if(!m.has(k))m.set(k,read(file));return m.get(k)};
const reverse=new Map();for(const f of fs.readdirSync(path.join(D,'national-city-first/zip-content-transfers')).sort()){const x=read('national-city-first/zip-content-transfers/'+f);for(const [p,z] of Object.entries(x.routes))reverse.set(p,new Set(z));}
const known=new Set(read('lookup/locations.json').zips.map(z=>z.zip));const seen=new Set(),records=[],redirects={},counts={},originalCounts={};const count=(o,k)=>o[k]=(o[k]||0)+1;
for(const f of fs.readdirSync(path.join(D,'national-city-first/zip-route-decisions')).sort()){
 const doc=read('national-city-first/zip-route-decisions/'+f),market=read('markets/'+f).markets;
 for(const [zip,r] of Object.entries(doc.decisions)){
  const source='/zip/'+zip,d=r.phase4ContentDisposition,legacy=old.has(source),primary=d.primaryCityOrZip||'';assert.ok(known.has(zip)&&!seen.has(zip));seen.add(zip);assert.equal(d.lookupPreserved,true);assert.equal(d.redirectAuthorized,false);
  const choices=d.choices||[];for(const c of choices){assert.ok((c.kind==='city'?cities:areas).has(c.url));assert.ok(reverse.get(c.url)?.has(zip));}
  let decision='LOOKUP_ONLY',reason=d.mode,qualified=false;
  if(retained.has(source)){decision='SELF_CANONICAL';assert.equal(primary,source);assert.equal(r.seoRole,'INDEPENDENT_ZIP_DETAIL');}
  else if(r.seoRole==='CITY_CONTENT_AND_ZIP_LOOKUP'){
   assert.ok(cities.has(primary)&&reverse.get(primary)?.has(zip));const [, ,st,slug]=primary.split('/'),state=st.toUpperCase();
   const c=get(stateResearch,state,`city-research/${state}.json`).cities[slug];
   assert.equal(c.residential_zip_count,1);assert.equal(c.local_areas[0].zip,zip);
   const report=consolidatedZipResearch(market[zip],zip,c.city,c)?.zips?.[0];
   const hasResearch=Boolean(report&&(report.findings.length||report.networkExamples.length||report.speeds.length));
   qualified=legacy&&review.has(primary)&&hasResearch&&choices.length===1&&choices[0].canFocusZip===true;
   if(qualified){decision='CITY_301_CANDIDATE';reason='SINGLE_ZIP_CONTENT_TRANSFER_AND_SOURCE_MATCH';redirects[source]=primary;}
   else {decision='CITY_CONTENT_LOOKUP';reason=!legacy?'NOT_LEGACY_INDEXED_SOURCE':!hasResearch?'NO_ADDITIONAL_SOURCE_REPORT':!review.has(primary)?'DESTINATION_SOURCE_REVIEW_HOLD':'AMBIGUOUS_DESTINATION';}
  }else if(r.seoRole==='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP'){
   decision='NAMED_OR_CITY_RESEARCH_LOOKUP';reason=choices.some(c=>c.kind==='neighborhood')?'MULTIPLE_OR_PARTIAL_LOCAL_INTENTS_NO_WHOLE_ZIP_EQUIVALENCE':'CITY_RESEARCH_NOT_WHOLE_ZIP_EQUIVALENCE';
  }else if(r.seoRole==='CITY_SECTION_OR_ZIP_LOOKUP'&&choices.length){decision='CITY_CONTENT_LOOKUP';}
  count(counts,decision);if(legacy)count(originalCounts,decision);
  records.push([zip,source,legacy?'YES':'NO',r.seoRole,decision,primary,choices.map(c=>c.url).join('|'),reason,primary&&review.has(primary)?'YES':'NO','YES','NO']);
 }
}
assert.equal(seen.size,41730);assert.equal(Object.values(originalCounts).reduce((a,b)=>a+b,0),32488);assert.equal(counts.SELF_CANONICAL,3645);
const migration={schema:'fin.locked-zip-migration-candidates.v1',lockedInventorySha256:plan.candidateSha256,candidateRedirects:redirects,publicRedirectsAuthorized:false};
write(path.join(R,'src/seo/locked-zip-migration-candidates.json'),migration);
write(path.join(R,'src/seo/locked-local-zip-reports.json'),[...retained].sort().map(p=>p.slice(5)));
csv('ALL_41730_ZIP_CANONICAL_DECISIONS.csv',['zip','legacy_url','historically_source_eligible','locked_role','source_disposition','primary_research_destination','all_research_destinations','reason','target_source_review','lookup_preserved','redirect_enabled'],records);
csv('ALL_55781_PAGE_PUBLICATION_DECISIONS.csv',['route','family','planned_canonical','source_review_status','release_status'],Object.entries(plan.familyPaths).flatMap(([f,paths])=>paths.map(p=>[p,f,p,review.has(p)?'SOURCE_REVIEW_ELIGIBLE':lookupOnly.has(p)?'LOOKUP_ONLY_RETAINED':'SOURCE_REVIEW_HOLD','NOT_PUBLICLY_APPROVED'])));
const dir=path.join(E,'offline-source-review-sitemaps');fs.mkdirSync(dir,{recursive:true});const origin='https://findinternetnow.com',header='<?xml version="1.0" encoding="UTF-8"?>\n';
const sitemapNames=[];const familyCounts={};for(const [f,paths] of Object.entries(plan.familyPaths)){const rows=paths.filter(p=>review.has(p));familyCounts[f]=rows.length;const name=`sitemap-${f.replaceAll('_','-')}.xml`;sitemapNames.push(name);fs.writeFileSync(path.join(dir,name),header+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+rows.map(p=>`<url><loc>${origin}${p}</loc></url>`).join('\n')+'\n</urlset>\n');}
fs.writeFileSync(path.join(dir,'sitemap.xml'),header+'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemapNames.map(n=>`<sitemap><loc>${origin}/${n}</loc></sitemap>`).join('\n')+'\n</sitemapindex>\n');
const qa={lockedRecordCount:plan.lockedRecordCount,plannedCanonicalDestinations:all.size,sourceReviewEligible:review.size,sourceReviewHold:all.size-review.size,sourceReviewByFamily:familyCounts,lookupRecords:seen.size,originalSeoZipRecords:32488,zipDecisions:counts,originalSeoZipDecisions:originalCounts,sourceQualifiedCityRedirectCandidates:Object.keys(redirects).length,migrationSha256:sha(migration),publicApproved:0,activeRedirects:0};write(path.join(E,'QA.json'),qa);console.log(JSON.stringify(qa,null,2));
