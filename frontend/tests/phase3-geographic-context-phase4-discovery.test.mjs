import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {normalizeLocation,rankLocationSuggestions,unambiguousLocation,matchDraftCities,verifiedZipAreaLinks} from '../src/content/locationDiscovery.mjs';
const root=path.resolve(import.meta.dirname,'..');
const j=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const text=p=>fs.readFileSync(path.join(root,p),'utf8');
const files=p=>fs.readdirSync(path.join(root,p),{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(`${p}/${f.name}`):[`${p}/${f.name}`]);
const D='public/data',areas=new Map();
for(const p of files(`${D}/phase3-neighborhoods/by-city`)){const d=j(p);for(const [slug,e] of Object.entries(d.areas)){const g=e.research.geographicContext;if(g)areas.set(`/internet/${d.state.toLowerCase()}/${d.citySlug}/areas/${slug}`,g);}}
test('every geographic intersection has an actual mapped geometry and bounded area share, never serviceability',()=>{
 assert.equal(areas.size,10409);assert.equal(j('src/seo/publication-approval.json').publicPublicationAuthorized,false);
 const geo='public/signal/assets/region-ids';const index=new Map(),assets=new Map();
 for(const [url,g] of areas){const [, ,st,city,,slug]=url.split('/');if(!index.has(st))index.set(st,j(`${geo}/official-areas/${st.toUpperCase()}.json`));const row=index.get(st).areas[city][slug];assert.equal(row.map_asset,g.geometryAsset);assert.equal(row.authority,g.sourceAuthority);assert.equal(g.measurement,'POLYGON_AREA_ONLY_NOT_HOUSEHOLDS_OR_SERVICEABILITY');assert.equal(g.commercialQualificationUnchanged,true);assert.ok(g.areaSqKm>0);assert.ok(g.zipIntersections.length);assert.ok(g.zipIntersections.reduce((n,x)=>n+x.sharePct,0)<=100.1);if(!assets.has(g.geometryAsset)){const doc=j(`${geo}/${g.geometryAsset}`);assets.set(g.geometryAsset,new Set((doc.features||[doc]).map(f=>f.properties.area_slug)));}assert.ok(assets.get(g.geometryAsset).has(slug));}
 assert.equal(j(`${D}/seo/city-first-map-navigation-release.json`).enabled,false);
});
test('all 41,730 ZIPs and all new city draft search routes are preserved',()=>{
 const lookup=j(`${D}/lookup/locations.json`);const zips=new Set(lookup.zips.map(x=>x.zip));assert.equal(zips.size,41730);const ds=files(`${D}/national-city-first/zip-route-decisions`).flatMap(p=>Object.keys(j(p).decisions));assert.equal(ds.length,41730);assert.deepEqual(new Set(ds),zips);const city=files(`${D}/lookup/phase2-city-search`).flatMap(p=>j(p).cities);assert.equal(city.length,1921);assert.equal(new Set(city.map(x=>x.url)).size,1921);const dirs=files(`${D}/national-city-first/state-city-directories`).flatMap(p=>{const d=j(p);return [...(d.phase2DraftCities||[]),...(d.phase2AdditionalDraftCities||[])];});const u=new Set(city.map(x=>x.url));assert.equal(dirs.length,1916);assert.ok(dirs.every(r=>u.has(r.url)));assert.equal(j('src/seo/publication-approval.json').publicPublicationAuthorized,false);assert.equal(j(`${D}/seo/city-first-map-navigation-release.json`).enabled,false);
});
test('all ZIP mapped links resolve to an actual positive intersection and do not redirect',()=>{
 let links=0,zips=0;for(const p of files(`${D}/lookup/verified-zip-area-links`)){const d=j(p);for(const z of Object.keys(d.zipAreas)){const rows=verifiedZipAreaLinks(d,z);assert.equal(rows.length,d.zipAreas[z].length);assert.equal(new Set(rows.map(a=>a.url)).size,rows.length);for(const a of rows){const g=areas.get(a.url);assert.ok(g);assert.ok(g.zipIntersections.some(x=>x.zip===z&&x.areaSqKm>0&&x.sharePct===a.sharePct));links++;}zips++;}}
 assert.equal(links,14997);assert.equal(zips,2067);
});
test('search distinguishes exact names, ZIPs, and ambiguous same-name towns',()=>{
 const ohio={kind:'city',label:'Springfield, OH',href:'/internet/oh/springfield',state:'OH'},mo={kind:'city',label:'Springfield, MO',href:'/internet/mo/springfield',state:'MO'},zip={kind:'zip',label:'45240',zip:'45240',href:'/zip/45240'},area={kind:'area',label:'Area, Cincinnati, OH',zip:'45240',href:'/internet/oh/cincinnati/areas/area?zip=45240'};
 assert.equal(normalizeLocation('St. Louis, MO'),'st louis mo');assert.equal(rankLocationSuggestions('Springfield, OH',[mo,ohio])[0],ohio);assert.equal(unambiguousLocation('Springfield',[ohio,mo]),null);assert.equal(unambiguousLocation('Springfield, MO',[ohio,mo]),mo);assert.equal(rankLocationSuggestions('45240',[area,zip])[0],zip);assert.equal(matchDraftCities('Ballville OH',[{name:'Ballville',state:'OH',url:'/internet/oh/ballville',provisional:true}])[0].researchPreview,true);
});
test('UI includes geographic context, draft search, explicit ZIP intent and no automatic migration',()=>{
 assert.match(text('src/pages/Area/NamedLocalAreaPage.jsx'),/<NeighborhoodGeographicContext area=\{a\}/);assert.match(text('src/components/research/NeighborhoodGeographicContext.jsx'),/not share of homes or serviceable addresses/);assert.match(text('src/pages/Zip/ZipPage.jsx'),/<ZipMappedAreaLinks zip=\{market.zip\}/);assert.match(text('src/data/routeLoaders.js'),/getVerifiedZipAreaLinks\(zip\)/);const search=text('src/components/search/LocationSearch.jsx');assert.match(search,/getDraftCitySuggestions\(q\)/);assert.match(search,/addressRequestId!==reqId.current/);assert.match(search,/unambiguousLocation\(q,list\)/);assert.match(search,/fromAddressEntry \|\| brand \? s.href/);
});
