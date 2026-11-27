import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {cityEligibility} from '../src/seo/indexEligibility.js';
const root=path.resolve(import.meta.dirname,'..');
const J=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const stDir=path.join(root,'public/data/city-research');

test('national city editorial staging is source-linked, idempotent and does not auto-index',()=>{
 const m=J('release-evidence/city-first-editorial/manifest.json');
 assert.equal(m.counters.total,26702);
 assert.equal(m.counters.eligibleForRenderReview,26364);
 assert.equal(m.counters.oneZipPending,23724);
 assert.equal(m.counters.multiZipPending,2640);
 assert.equal(m.counters.withoutSourceResearch,337);
 assert.match(m.publicationStatus,/UNPUBLISHED/);
 let pending=0;
 for(const f of fs.readdirSync(stDir).filter(x=>/^[A-Z]{2}\.json$/.test(x))){
  const research=J('public/data/city-research/'+f).cities;
  const cities=J('public/data/overviews/cities_by_state/'+f).cities;
  const partners=J('public/data/commercial/partner-city-by-state/'+f).cities;
  for(const [slug,r] of Object.entries(research)){
   const c=cities[slug],decision=c.cityFirstEditorial;
   if(!decision)continue;
   assert.equal(decision.decision,'PENDING_RENDER_QA');
   assert.equal(decision.reviewSource,'fin-city-research-v1');
   assert.equal(cityEligibility(c,r).eligible, cityEligibility({...c,cityFirstEditorial:null},r).eligible);
   assert.equal(r.research_status,'SOURCE_BACKED');
   assert.ok(r.lead.refs.length>0);
   const zips=new Set(c.zips.map(z=>z.zip));
   assert.ok(decision.sourceZips.length>=1 && decision.sourceZips.every(z=>zips.has(z)));
   const available=new Set(Object.values(partners[slug]||{}).flat().map(p=>p.programId));
   assert.ok(decision.programIds.length>=1 && decision.programIds.every(id=>available.has(id)));
   pending++;
  }
 }
 assert.equal(pending,26364);
 // A city lead must originate from its own source ZIP; repeating the same ZIP
 // lead across multiple city URLs would create thin duplicate local pages.
 const leadKeys=new Set();
 for(const f of fs.readdirSync(stDir).filter(x=>/^[A-Z]{2}\.json$/.test(x))){
   const research=J('public/data/city-research/'+f).cities;
   for(const [slug,c] of Object.entries(research)){
     if(!c.lead)continue;
     const sourceKey=`${f.slice(0,2)}:${c.lead.zip}:${c.lead.id}`;
     assert.ok(!leadKeys.has(sourceKey),`Duplicate lead source ${sourceKey} in ${slug}`);
     leadKeys.add(sourceKey);
   }
 }
 assert.equal(leadKeys.size,26365);
});

test('one-ZIP and one-program market can pass after an explicit editorial approval, not before',()=>{
 const forest=J('public/data/overviews/cities_by_state/OH.json').cities['forest-park'];
 const research=J('public/data/city-research/OH.json').cities['forest-park'];
 const programs=[{id:'spectrum'}];
 assert.equal(forest.cityFirstEditorial?.decision,'PENDING_RENDER_QA');
 assert.equal(cityEligibility(forest,research,programs).eligible,false);
 const reviewed={...forest,cityFirstEditorial:{...forest.cityFirstEditorial,decision:'QUALITY_CANDIDATE'}};
 assert.equal(cityEligibility(reviewed,research,programs).eligible,true);
 assert.equal(cityEligibility({...reviewed,marketIntelligence:{exampleLocalFindings:[]}},
   {...research,lead:null},programs).eligible,false);
 assert.equal(cityEligibility({...reviewed,cityFirstEditorial:{...reviewed.cityFirstEditorial,sourceZips:['99999']}},research,programs).eligible,false);
 assert.equal(cityEligibility(reviewed,research,[{id:'nonexistent'}]).eligible,false);
});

test('city content uses ZIP-area report counts, and satellite-led cities are not discarded',()=>{
 const page=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(page,/value:r\.marketCount, unit:/);
 assert.doesNotMatch(page,/Math\.round\(\(r\.marketCount \/ total\) \* 100\)/);
 assert.match(page,/"satellite"\] :/);
 assert.match(page,/kind !== 'city' \|\| rows\.length > 0/);
 const content=fs.readFileSync(path.join(root,'src/components/research/CityResearchSections.jsx'),'utf8');
 assert.match(content,/What is distinctive about the internet networks/);
 assert.match(content,/city-research-source-refs/);
});
