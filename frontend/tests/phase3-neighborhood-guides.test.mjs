import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {resolveOfficialLocalAreaFromSources} from '../src/components/map/region/resolveLocalAreaOutline.mjs';
const root=path.resolve(import.meta.dirname,'..');
const j=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const text=p=>fs.readFileSync(path.join(root,p),'utf8');
const walk=dir=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(`${dir}/${x.name}`):[`${dir}/${x.name}`]);
const base='public/data/phase3-neighborhoods';
const documents=walk(`${base}/by-city`).map(j);
const entries=documents.flatMap(d=>Object.entries(d.areas).map(([slug,a])=>({state:d.state,city:d.citySlug,slug,...a,url:`/internet/${d.state.toLowerCase()}/${d.citySlug}/areas/${slug}`})));
const newEntries=entries.filter(a=>a.draft), maps=new Map(), originals=new Map();
const plan=j('public/data/seo/locked-city-first-manifest.json');
const getIndex=state=>{if(!maps.has(state))maps.set(state,j(`public/signal/assets/region-ids/official-areas/${state}.json`));return maps.get(state);};

test('Phase 3 accounts for all planned neighborhood candidates; no original route is overwritten',()=>{
 const urls=new Set(entries.map(a=>a.url));assert.equal(plan.familyPaths.neighborhood.length,16223);assert.ok(plan.familyPaths.neighborhood.every(r=>urls.has(r)));assert.equal(newEntries.length,10233);assert.equal(entries.length-newEntries.length,6938);assert.equal(entries.length,17171);assert.equal(new Set(entries.map(x=>x.url)).size,entries.length);
 for(const d of documents){const p=`public/data/named-local-areas/by-city/${d.state}/${d.citySlug}.json`;if(fs.existsSync(path.join(root,p)))originals.set(`${d.state}/${d.citySlug}`,j(p).areas);}
 for(const a of entries){const orig=originals.get(`${a.state}/${a.city}`)?.[a.slug];if(a.draft){assert.ok(!orig);assert.equal(a.draft.url,a.url);assert.equal(a.draft.publicationStatus,'DRAFT_NOINDEX');assert.equal(a.draft.phase1Identity.readyToIndex,false);assert.equal(a.draft.phase1Identity.readyToRedirect,false);}else assert.ok(orig,a.url);assert.equal(a.research.addressLevelVerified,false);assert.equal(a.research.publicationApproved,false);}
 assert.equal(j('src/seo/publication-approval.json').publicPublicationAuthorized,false);assert.equal(j('public/data/seo/city-first-map-navigation-release.json').enabled,false);
});

test('all new city-defined neighborhoods resolve their exact original polygon; historical drafts cannot borrow outlines',()=>{
 const features=new Map();let mapped=0,historical=0;
 for(const a of newEntries){const d=a.draft,idx=getIndex(a.state);
 if(d.candidateType==='PHASE3_HISTORICAL_COMMUNITY_DRAFT'){historical++;assert.equal(resolveOfficialLocalAreaFromSources(d,idx),null);assert.equal(a.research.scope,'HISTORICAL_ZIP_CONTEXT_ONLY');continue;}
 mapped++;const asset=d.phase3Source.sourceAsset;if(!features.has(asset))features.set(asset,new Map(j(`public/signal/assets/region-ids/${asset}`).features.map(f=>[f.properties.area_slug,f])));
 const f=features.get(asset).get(a.slug);assert.ok(f,a.url);const result=resolveOfficialLocalAreaFromSources(d,idx,f);assert.equal(result?.kind,'neighborhood',a.url);assert.equal(result.authority,'CDND_CITY_DEFINED');assert.equal(d.phase3Source.serviceabilityVerified,false);assert.deepEqual(d.associatedZips,d.phase1Identity.verifiedNeighborhoodZctaOverlap);
 }
 assert.equal(mapped,9714);assert.equal(historical,519);
});

test('every derived technology footprint is a real same-period FCC source row, not a neighborhood coverage claim',()=>{
 const buckets=new Map();for(const a of entries)for(const p of a.research.profiles){assert.ok(a.research.researchZips.includes(p.zip));const k=p.zip.slice(0,3);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push([a.state,p]);}
 let total=0;const techs=new Set(['fiber','cable','fixed_wireless','dsl','satellite']);
 for(const [prefix,ps] of buckets){const markets=j(`public/data/markets/${prefix}.json`).markets;for(const [state,p] of ps){const m=markets[p.zip];assert.ok(m);assert.equal(m.state,state);assert.equal(m.network_data_status,'DIRECT');assert.equal(p.ref,`FCC:${p.period}:ZCTA:${p.zip}`);const n=m.networks.filter(x=>x.source_period===p.period&&techs.has(x.technology)&&typeof x.reported_footprint_pct==='number'&&x.reported_footprint_pct>0&&x.reported_footprint_pct<=100&&x.reporter);assert.equal(p.reporterCount,new Set(n.map(x=>x.operator_key||x.reporter)).size);for(const t of p.technologyLeaders){const ns=n.filter(x=>x.technology===t.technology);assert.ok(ns.some(x=>x.reporter===t.reporter&&x.reported_footprint_pct===t.footprintPct));assert.equal(t.footprintPct,Math.max(...ns.map(x=>x.reported_footprint_pct)));assert.equal(t.reporterCount,new Set(ns.map(x=>x.operator_key||x.reporter)).size);}total++;}}
 assert.equal(total,28602);assert.equal(entries.filter(x=>x.research.profiles.length).length,17108);assert.equal(entries.filter(x=>!x.research.profiles.length).length,63);
});

test('all new routes are in name search and city directory; ZIP suggestions require mapped overlap',()=>{
 const routes=new Map(newEntries.map(a=>[a.url,a]));const dir=walk(`${base}/state-city-index`).flatMap(p=>Object.values(j(p).cities).flat());const names=walk(`${base}/search-initial`).flatMap(p=>j(p).areas);assert.equal(dir.length,routes.size);const nameRoutes=new Set(names.map(x=>x.url));const allRoutes=new Set(entries.map(a=>a.url));assert.equal(names.length,nameRoutes.size);assert.ok(names.every(x=>allRoutes.has(x.url)));assert.deepEqual(new Set(dir.map(x=>x.url)),new Set(routes.keys()));const searchQA=j("reports/FIN_NUMERIC_AREA_SEARCH_REPAIR_2026-11-25.json");const missing=[...routes.keys()].filter(r=>!nameRoutes.has(r)).sort();assert.deepEqual(missing,searchQA.held.map(r=>r.route).sort());assert.ok(searchQA.added.every(r=>nameRoutes.has(r.url)));
 const allByRoute=new Map(entries.map(a=>[a.url,a]));for(const p of walk(`${base}/zip-candidate-index`)){const d=j(p);assert.equal(d.automaticRedirectsAllowed,false);for(const [zip,rows] of Object.entries(d.zipCandidates))for(const r of rows){const a=allByRoute.get(r.url);assert.ok(a,r.url);assert.ok(a.research.geographicContext?.zipIntersections?.some(x=>x.zip===zip&&x.areaSqKm>0),`${r.url} ${zip}`);assert.equal(r.noAuto301,true);}}
});

test('site wiring and R2 delivery include the new evidence while preserving noindex and commercial qualification',()=>{
 assert.match(text('src/data/adapters/namedLocalAreaAdapter.mjs'),/original \|\| supplement\?\.draft/);assert.match(text('src/data/adapters/namedLocalAreaAdapter.mjs'),/phase3-neighborhoods\/zip-candidate-index/);assert.match(text('src/data/adapters/namedAreaSearchAdapter.mjs'),/phase3-neighborhoods\/search-initial/);assert.match(text('src/pages/Area/NamedLocalAreaPage.jsx'),/noindex=\{!namedFirstSourceEvidence\(originalArea\)\} jsonLd/);assert.match(text('src/pages/Area/NamedLocalAreaPage.jsx'),/selectCityPartnerPrograms\(res\.data\.partnerCityEvidence/);assert.match(text('src/pages/Area/NamedLocalAreaPage.jsx'),/<NeighborhoodNetworkResearch area=\{a\}/);assert.match(text('src/components/research/NeighborhoodNetworkResearch.jsx'),/Footprints overlap and must not be added together/);assert.match(text('scripts/prepare-public-r2-release.py'),/'phase3-neighborhoods'/);
});
