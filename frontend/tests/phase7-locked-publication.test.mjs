import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {makeZipMigrationPolicy,protectZipLookup} from '../src/seo/zipMigrationPolicy.mjs';
import {canonicalLocalParent,directoryParentSlugs} from '../src/seo/localParentAliases.mjs';
import {releaseCrawlerFiles} from '../scripts/publication-release.mjs';
const j=p=>JSON.parse(fs.readFileSync(p,'utf8')),s=p=>fs.readFileSync(p,'utf8'),plan=j('public/data/seo/locked-city-first-manifest.json'),migration=j('src/seo/locked-zip-migration-candidates.json'),approval=j('src/seo/publication-approval.json'),dir='release-evidence/phase7-locked-publication/',qa=j(dir+'QA.json'),origin='https://findinternetnow.com';
test('all locked destinations and historical ZIPs have reconciled publication decisions without authorizing publication',()=>{
 assert.equal(qa.plannedCanonicalDestinations,55781);assert.equal(qa.lockedRecordCount,55824);assert.equal(qa.sourceReviewEligible,plan.sourceReviewEligiblePaths.length);assert.equal(qa.sourceReviewHold,55781-qa.sourceReviewEligible);assert.equal(qa.lookupRecords,41730);assert.equal(qa.originalSeoZipRecords,32488);assert.deepEqual(qa.originalSeoZipDecisions,{LOOKUP_ONLY:154,CITY_CONTENT_LOOKUP:2387,SELF_CANONICAL:3645,CITY_301_CANDIDATE:23384,NAMED_OR_CITY_RESEARCH_LOOKUP:2918});assert.equal(qa.activeRedirects,0);assert.equal(qa.publicApproved,0);assert.equal(s(dir+'ALL_41730_ZIP_CANONICAL_DECISIONS.csv').trim().split('\n').length,41731);assert.equal(s(dir+'ALL_55781_PAGE_PUBLICATION_DECISIONS.csv').trim().split('\n').length,55782);
 const eligible=new Set(plan.sourceReviewEligiblePaths),old=new Set(j('public/data/seo/release-manifest.json').approvedPaths),retained=new Set(plan.familyPaths.zip),cities=new Set(plan.familyPaths.city);assert.equal(Object.keys(migration.candidateRedirects).length,23384);assert.equal(new Set(Object.values(migration.candidateRedirects)).size,23384);for(const [a,b] of Object.entries(migration.candidateRedirects)){assert.ok(old.has(a)&&!retained.has(a)&&cities.has(b)&&eligible.has(b));}
 assert.equal(qa.migrationSha256,createHash('sha256').update(JSON.stringify(migration)).digest('hex'));
 assert.deepEqual(j('src/seo/locked-local-zip-reports.json'),[...retained].sort().map(p=>p.slice(5)));assert.match(s('src/components/research/CityResearchSections.jsx'),/independent:retainedZipSet\.has\(area.zip\)/);
});
test('future explicit single-ZIP redirect preserves ZIP selection, never touches shopping query or ambiguous/retained report',()=>{
 const [source,target]=Object.entries(migration.candidateRedirects)[0],other=Object.keys(migration.candidateRedirects)[1];const a={...approval,status:'APPROVED',publicPublicationAuthorized:true,siteOrigin:origin,sourceShortlistSha256:plan.candidateSha256,renderedQaPassed:true,editorialQaPassed:true,orderQaPassed:true,zipMigrationQaPassed:true,zipMigrationSha256:qa.migrationSha256,approvedPaths:[target],approvedZipRedirectPaths:[source,other]};
 const policy=makeZipMigrationPolicy(a,migration,origin,'public',qa.migrationSha256);assert.equal(policy(source,{path:source}),`${target}?zip=${source.slice(5)}`);assert.equal(policy(source+'/'),`${target}?zip=${source.slice(5)}`);
 for(const q of [{lookup:'1'},{provider:'att'},{intent:'moving'},{address:'x'},{utm_source:'search'},{path:source,lookup:'1'}])assert.equal(policy(source,q),null);
 for(const p of [other,plan.familyPaths.zip[0],'/zip/00000',target,'//evil.example'])assert.equal(policy(p),null);
 for(const [ap,mode] of [[approval,'public'],[a,'staging'],[{...a,zipMigrationQaPassed:false},'public'],[{...a,sourceShortlistSha256:'0'.repeat(64)},'public'],[{...a,zipMigrationSha256:'0'.repeat(64)},'public']])assert.equal(makeZipMigrationPolicy(ap,migration,origin,mode,qa.migrationSha256)(source),null);
 assert.equal(makeZipMigrationPolicy(a,migration,origin,'public','0'.repeat(64))(source),null);assert.equal(protectZipLookup(source,new Set([source])),source+'?lookup=1');assert.equal(protectZipLookup(source+'?provider=att',new Set([source])),source+'?provider=att');assert.equal(protectZipLookup(other,new Set([source])),other);
 assert.match(s('scripts/ssr-function-entry.mjs'),/const redirect=zipMigration\(path,event.queryStringParameters\)/);assert.match(s('src/components/search/LocationSearch.jsx'),/destination=protectZipLookup\(destination,approvedZipRedirects\)/);
});
test('eight offline family sitemaps equal the source-reviewed set; approved release emits exactly its approved subset',()=>{
 const base=dir+'offline-source-review-sitemaps/';const paths=fs.readdirSync(base).filter(p=>p!=='sitemap.xml').flatMap(p=>[...s(base+p).matchAll(/<loc>https:\/\/findinternetnow\.com([^<]*)<\/loc>/g)].map(m=>m[1]));assert.deepEqual(paths.sort(),[...plan.sourceReviewEligiblePaths].sort());
 const subset=Object.values(plan.familyPaths).flatMap(v=>v.filter(p=>plan.sourceReviewEligiblePaths.includes(p)).slice(0,2));
 const files=releaseCrawlerFiles({origin,paths:subset,familyPaths:plan.familyPaths});
 assert.deepEqual(Object.keys(files).filter(k=>k.endsWith('.xml')),['sitemap-1.xml','sitemap-2.xml']);
 assert.equal(files['sitemap.xml'],undefined);
 const actual=Object.entries(files).filter(([k])=>/^sitemap-[12]\.xml$/.test(k)).flatMap(([,v])=>[...v.matchAll(/<loc>https:\/\/findinternetnow\.com([^<]*)<\/loc>/g)].map(m=>m[1]));
 assert.deepEqual(actual.sort(),subset.sort());
 assert.throws(()=>releaseCrawlerFiles({origin,paths:['/wrong?query']}),/Invalid, duplicate or missing canonical/);
 assert.equal(Object.keys(releaseCrawlerFiles(null)).length,1);
 assert.ok(!fs.existsSync('public/sitemap.xml'));
});

test('named-area parent graph uses the existing planned residential city for the four Ventura children',()=>{const cities=new Set(plan.familyPaths.city);const children=plan.familyPaths.neighborhood;const repaired=children.filter(p=>canonicalLocalParent(p.split('/areas/')[0])!==p.split('/areas/')[0]);assert.equal(repaired.length,4);assert.ok(children.every(p=>cities.has(canonicalLocalParent(p.split('/areas/')[0]))));assert.deepEqual(directoryParentSlugs('CA','san-buenaventura-ventura'),['san-buenaventura-ventura','ventura']);const d=j('public/data/phase3-neighborhoods/state-city-index/CA.json');assert.ok(repaired.every(p=>d.cities.ventura.some(a=>a.url===p)));assert.match(s('src/pages/Area/NamedLocalAreaPage.jsx'),/canonicalLocalParent\(confirmedLocationCityUrl\|\|a.parentCityUrl\)/);assert.match(s('src/data/adapters/namedLocalAreaAdapter.mjs'),/directoryParentSlugs\(st,citySlug\)/);});
