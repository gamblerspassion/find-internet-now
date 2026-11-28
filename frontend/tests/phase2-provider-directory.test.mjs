import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {PROVIDER_LOGO_DOMAINS, PROVIDER_LOGO_BLOCKED_IDS} from '../src/data/providers/logoBrandCorrections.mjs';
import {logoDevImage,providerLogoSources} from '../src/data/providers/logoDev.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const src=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const entries=read('public/data/providers/national-directory.json').providers;
const registry=read('public/data/providers/registry.json').providers;
const brands=read('public/data/providers/consumer-brands.json').brands;
const norm=n=>n.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'');

test('directory is exactly 350 alphabetical rows with no duplicate display brands',()=>{
 assert.equal(entries.length,350);
 assert.equal(new Set(entries.map(x=>norm(x.name))).size,entries.length);
 assert.equal(new Set(entries.map(x=>x.registryId)).size,entries.length);
 assert.deepEqual(entries.map(x=>x.name),[...entries.map(x=>x.name)].sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase(),'en',{numeric:false})).map(String));
});

test('directory sources point to existing FCC identities or explicitly documented retail brand logo',()=>{
 for(const x of entries){
   assert.ok(x.name && x.name.length>2 && x.name.length<=50,x.name);
   if(x.registryId==='curated-fidium-fiber') assert.equal(x.name,'Fidium Fiber');
   else assert.ok(registry[x.registryId],`missing source FCC identity: ${x.name} -> ${x.registryId}`);
 }
});

test('14 established profiles retained; new links use explicit editorial allowlist',()=>{
 const linked=entries.filter(x=>x.profileId);
 assert.equal(linked.length,14);
 assert.deepEqual(new Set(linked.map(x=>x.profileId)), new Set(Object.keys(brands)));
 const page=src('src/pages/Provider/ProviderPages.jsx').split('export function ProviderPage()')[0];
 assert.match(page,/provider\.profileId\|\|expandedPath/);
 assert.match(page,/to=\{provider\.profileId\?`\/providers\/\$\{provider\.profileId\}`:expandedPath\}/);
 assert.match(page,/expansionDirectoryPath\(provider.name\)/);
 assert.doesNotMatch(page,/to=\{`\/providers\/\$\{provider\.registryId\}`\}/);
});

test('all locally referenced logos exist, known domains are syntactically safe',()=>{
 for(const entry of entries){
  if(entry.logoUrl){
    assert.ok(/^\/provider-logos\/[a-z0-9.-]+\.(webp|png|svg)$/.test(entry.logoUrl),entry.logoUrl);
    assert.ok(fs.existsSync(path.join(root,'public',entry.logoUrl.slice(1))),`missing logo ${entry.logoUrl}`);
  }
  if(entry.domain)assert.match(entry.domain,/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/);
 }
 assert.ok(entries.filter(e=>e.logoUrl).length>=25);
});

test('directory logo engine reuses existing local images and known Logo.dev domains',()=>{
 const x=entries.find(e=>e.profileId==='xfinity');
 const photos=providerLogoSources({id:x.registryId,name:x.name,logoUrl:x.logoUrl},x.name,'pk_testPublicToken123456789');
 assert.equal(photos[0],'/provider-logos/xfinity-logo.webp');
 const quantum=entries.find(e=>e.name==='Quantum Fiber');
 assert.ok(logoDevImage({id:quantum.registryId,name:quantum.name,website:quantum.domain,token:'pk_testPublicToken123456789'}).includes('quantumfiber.com'));
 assert.ok(Object.keys(PROVIDER_LOGO_DOMAINS).length>=65);
 assert.ok(PROVIDER_LOGO_BLOCKED_IDS['0035509769']);
});

test('directory retains its responsive two-column list and adds evidence-backed filters',()=>{
 const page=src('src/pages/Provider/ProviderPages.jsx').split('export function ProviderPage()')[0];
 assert.match(page,/sm:grid-cols-2/);
 assert.match(page,/grid-cols-1/);
 assert.match(page,/provider-directory-letters/);
 assert.match(page,/provider-directory-entry/);
 assert.match(page,/<ProviderMark profile=\{profile\}/);
 assert.match(page,/provider\.name/);
 assert.match(page,/type="search"/);
 for(const facet of ['directoryTech','directoryState','priceMode'])assert.match(page,new RegExp(`<select value=\\{${facet}\\}`));
 assert.match(page,/DIRECTORY_FACETS/);
 assert.match(page,/filter\(matchFacets\)/);
 assert.match(page,/not serviceability or authorized sales at an address/);
 assert.doesNotMatch(page,/<table|showAll|providers-table/);
});

test('directory uses small independent public JSON; other provider flows remain unchanged',()=>{
 const route=src('src/data/routeLoaders.js');
 const dir=src('workers/fin-site-data/index.js');
 assert.match(route,/providers\/national-directory\.json/);
 assert.match(route,/provider: \(id\)/);
 assert.match(dir,/national-directory/);
 assert.ok(fs.statSync(path.join(root,'public/data/providers/national-directory.json')).size<50000);
});

test('national page inventory unchanged and directory URL already approved',()=>{
 const manifest=read('public/data/seo/release-manifest.json');
 assert.ok(manifest.approvedPaths.includes('/providers'));
 assert.equal(manifest.familyPaths?.provider?.length,14);
 assert.ok(!manifest.approvedPaths.some(x=>x.includes('curated-fidium-fiber')));
});

test('featured section includes only configured shopping-program consumer brands', async () => {
 const {featuredDirectoryProviders}=await import('../src/content/providerDirectoryMerchandising.mjs');
 const {PARTNER_PROGRAMS}=await import('../src/data/commercial/partnerCatalog.mjs');
 const featured=featuredDirectoryProviders(entries);
 const supported=new Set(PARTNER_PROGRAMS.filter(p=>p.checkout).map(p=>p.brandId));
 const expected=entries.filter(p=>p.profileId && supported.has(p.profileId));
 assert.equal(featured.length,expected.length);
 assert.equal(featured.length,11);
 assert.deepEqual(new Set(featured.map(p=>p.profileId)),new Set(expected.map(p=>p.profileId)));
 for (const row of featured) assert.ok(row.profileId && brands[row.profileId]);
 for (const nonPartner of ['altafiber','hughesnet','viasat']) {
   assert.ok(!featured.some(p=>p.profileId===nonPartner), `${nonPartner} incorrectly promoted as supported shopping option`);
 }
});

test('directory keeps one complete A–Z index even when featured providers are promoted',()=>{
 const page=src('src/pages/Provider/ProviderPages.jsx').split('export function ProviderPage()')[0];
 assert.match(page,/provider-directory-featured/);
 assert.match(page,/provider-directory-all-providers/);
 assert.match(page,/provider-directory-list/);
 assert.match(page,/directoryGroups\.map/);
 assert.match(page,/featured\.map/);
 assert.match(page,/provider-directory-methodology/);
});

test('the sales CTA is a real address search, not a directory filter',()=>{
 const page=src('src/pages/Provider/ProviderPages.jsx').split('export function ProviderPage()')[0];
 assert.match(page,/<LocationSearch/);
 assert.match(page,/testPrefix="provider-directory-availability"/);
 assert.match(page,/buttonLabel="See My Options"/);
 assert.doesNotMatch(page,/filterProvider|setSearch|filterByTechnology|type="checkbox"/);
});

test('directory does not send shoppers to external provider websites',()=>{
 const page=src('src/pages/Provider/ProviderPages.jsx').split('export function ProviderPage()')[0];
 assert.doesNotMatch(page,/<a[^>]+href=\{provider\.(domain|website|url)\}/);
 assert.doesNotMatch(page,/target="_blank"/);
 assert.match(page,/to=\{provider\.profileId\?`\/providers\/\$\{provider\.profileId\}`:expandedPath\}/);
 assert.match(page,/expansionDirectoryPath\(provider.name\)/);
});
