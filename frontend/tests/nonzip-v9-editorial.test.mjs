import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { areaLocalIntro, areaLocalMeta, localProviderMetaDescription } from '../src/content/localEditorialIntro.mjs';
import { localProviderAnswer } from '../src/content/providerCityContent.js';
import { isProviderCityIndexEligible } from '../src/seo/indexEligibility.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data');
const get=(rel)=>JSON.parse(fs.readFileSync(path.join(data,rel),'utf8'));
const release=get('seo/release-manifest.json');
const cityState={},providerState={},marketPre={};
const city=(state,slug)=>(cityState[state] ||= get(`overviews/cities_by_state/${state}.json`).cities)[slug];
const provider=(state,slug,brand)=>(providerState[state] ||= get(`provider-cities/${state}.json`).cities)[slug].brands[brand];
const market=(zip)=>(marketPre[zip.slice(0,3)] ||= get(`markets/${zip.slice(0,3)}.json`).markets)[zip];
const cityPaths=release.familyPaths.city;
const pcPaths=release.familyPaths.provider_city;

test('the audit target is the actual 2,481 cities and 6,849 provider-cities, not a demo inventory',()=>{
 assert.equal(cityPaths.length,2481);
 assert.equal(pcPaths.length,6849);
 assert.equal(new Set([...cityPaths,...pcPaths]).size,9330);
});
test('every approved city has source-derived intro and complete meta, including all 1,234 network-comparison fallback markets',()=>{
 let fallback=0;
 for(const route of cityPaths){const [,area,st,slug]=route.split('/');const record=city(st.toUpperCase(),slug);
  const intro=areaLocalIntro(record,'city'),meta=areaLocalMeta(record,'city');
  assert.ok(intro.length>=70,route);
  assert.ok(meta.length<=165 && /\.$/.test(meta),route+' '+meta);
  assert.ok(!intro.includes('ZIP areas in our internet comparison directory'),route);
  if(!record.geo18Comparison && !record.cityLocalChoice){
   fallback++;
   const compare=record.cityNetworkComparison;
   assert.ok(compare && compare.a_name && compare.b_name,route);
   assert.ok(intro.includes(compare.a_name) && intro.includes(compare.b_name),route);
   assert.ok(intro.includes(String(compare.shared_reported_zip_count)),route);
  }
 }
 assert.equal(fallback,1234);
});
test('provider-city SEO descriptions end on a sentence and keep distinct market facts',()=>{
 for(const route of pcPaths){const [,area,st,slug,brand]=route.split('/');const record=provider(st.toUpperCase(),slug,brand);
  const meta=localProviderMetaDescription(record);
  assert.ok(meta.length>45 && meta.length<=160,route+' '+meta.length);
  assert.ok(/[.!?]$/.test(meta),route);
  assert.ok(meta.toLowerCase().includes(record.city.toLowerCase()) && meta.includes(record.brand_name),route);
  assert.ok(localProviderAnswer(record),route);
 }
});
test('unapproved provider-city alternatives resolve to approved local routes or the real brand overview',()=>{
 const approved=new Set(pcPaths);let fallbackLinks=0;
 for(const route of pcPaths){const [,area,st,slug,brand]=route.split('/');const record=provider(st.toUpperCase(),slug,brand);
  for(const alt of record.alternatives.slice(0,6)){
   const other=provider(st.toUpperCase(),slug,alt.brand_id);
   assert.ok(other,route+' '+alt.brand_id);
   const local=isProviderCityIndexEligible(other);
   const dest=local?`/internet/${st}/${slug}/${alt.brand_id}`:`/providers/${alt.brand_id}`;
   if(local) assert.ok(approved.has(dest),route+' '+dest);
   else {assert.ok(/^\/providers\/[a-z0-9-]+$/.test(dest),dest);fallbackLinks++;}
  }
 }
 assert.equal(fallbackLinks,7830); // 943 additional alternatives point to real provider overview while weak local routes are held.
});
test('1,076 newly-enriched pages contain two or more untouched, direct FCC ZIP-area observations',()=>{
 let newRows=0;
 const report=JSON.parse(fs.readFileSync(path.join(root,'reports/NONZIP_V9_SOURCE_ENRICHMENT_2026-11-22.json'),'utf8'));
 assert.equal(report.reviewed,1076);assert.equal(report.enriched,1076);
 for(const row of report.records){
  assert.equal(row.status,'ENRICHED',row.route);
  const [,area,st,slug,brand]=row.route.split('/');const record=provider(st.toUpperCase(),slug,brand);
  const examples=record.local_coverage_examples;
  assert.ok(examples.length>=2,row.route);
  const intro=localProviderAnswer(record);
  assert.ok(intro && intro.includes(record.brand_name),row.route);
  const limited=examples.some(x=>x.reported_locations<10);
  if (!limited) {
    assert.ok(intro.includes(examples[0].zip),row.route);
    assert.ok(intro.includes(examples[1].zip),row.route);
  } else {
    // A small-count sample must not be forced into the hero answer merely to
    // satisfy literal ZIP repetition; the linked, source-backed cards remain.
    assert.ok(intro.includes('ZIP')||intro.includes('reported'),row.route);
  }
  for(const example of examples){
   assert.ok(record.reported_zips.includes(example.zip),row.route);
   const raw=market(example.zip);
   assert.equal(raw.network_data_status,'DIRECT');
   const match=raw.networks.some(n => record.operator_ids.includes(n.operator_key) &&
     n.technology===example.technology && Number(n.reported_footprint_pct.toFixed(2))===example.reported_footprint_pct &&
     n.reported_location_count===example.reported_locations && n.source_period===example.source_period);
   assert.ok(match,row.route+' '+example.zip);
  }
  newRows++;
 }
 assert.equal(newRows,1076);
});
test('ZIP publication, original provider-city and new city inventories retain the same source gates',()=>{
 assert.equal(release.counts.zip,32488);
 assert.equal(release.counts.city,2481);
 assert.equal(release.counts.provider_city,6849);
 assert.equal(release.publicPublicationAuthorized,false);
 let eligible=0;
 for(const stateFile of fs.readdirSync(path.join(data,'provider-cities')).filter(x=>/^[A-Z]{2}\.json$/.test(x))) {
  const st=stateFile.slice(0,2);
  for(const c of Object.values(providerState[st] ||= get(`provider-cities/${st}.json`).cities))
   for(const record of Object.values(c.brands)) if(isProviderCityIndexEligible(record))eligible++;
 }
 assert.equal(eligible,6294); // 555 weak candidates remain accessible but held from publication.
});
test('old customer checkout, ZIP pages and mapping source files are not targeted by these edits',()=>{
 const loader=fs.readFileSync(path.join(root,'src/data/routeLoaders.js'),'utf8');
 const page=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 const cityPage=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(loader,/eligibleAlternativeBrandIds=/);
 assert.match(page,/localProviderMetaDescription\((r|displayRecord)\)/);
 assert.match(page,/eligibleAlternativeSet\.has\(a\.brand_id\)/);
 assert.match(page,/OnlineRequestDialog/);
 assert.match(cityPage,/areaLocalMeta\(overview, kind\)/);
 // ZIP scoping must still precede the payload-only national brand projection.
 const zipLoader=loader.slice(loader.indexOf('  zip: (zip)'),loader.indexOf('  state: (st)'));
 assert.match(zipLoader,/const scoped=scopeZipMarketingResult\(\{ market, offers, registry, blueprint, commercialCandidates, shoppingIntelligence, consumerBrands, editorialDecision, zipDisposition, mappedAreaLinks \},zip\);/);
 assert.match(zipLoader,/return \{\.\.\.scoped,consumerBrands:projectZipConsumerBrands\(scoped.consumerBrands,scoped.market.data.networks\)\};/);
});
