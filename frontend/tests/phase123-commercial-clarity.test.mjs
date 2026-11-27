import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { groupLocalNetworks, localNetworkRows, neighborhoodShoppingZips, reconcileAreaPrograms } from '../src/content/localProviderVisibility.mjs';
import { providerLogoSources } from '../src/data/providers/logoDev.mjs';
import { customerFacingText,locationKindLabel } from '../src/content/customerFacingText.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const candidate=(provider,technology)=>({provider,technology,address_qualified:false,status:'area_candidate'});
test('Forest Park ZIP evidence restores Spectrum without opening unauthorized regions',()=>{
 const f=[{zip:'45240',data:{state:'OH',candidates:[candidate('Spectrum','cable'),candidate('T-Mobile Home Internet','fixed_wireless')]}},{zip:'44101',data:{state:'OH',candidates:[candidate('Spectrum','cable')]}}];
 const result=reconcileAreaPrograms({},f,'OH');
 assert.deepEqual(result.spectrum.map(x=>x.zips),[['45240']]);assert.equal(result.spectrum[0].technology,'cable');
 assert.ok(result.tmobile);assert.equal(reconcileAreaPrograms({},[{zip:'45240',data:{state:'IN',candidates:[candidate('Spectrum','cable')]}}],'IN').spectrum,undefined);
});
test('No stale or unqualified commercial rows are restored',()=>{
 const stale={spectrum:[{programId:'spectrum',brandId:'spectrum',zips:['45240']}]};assert.deepEqual(reconcileAreaPrograms(stale,[{zip:'45240',data:{state:'OH',candidates:[]}}],'OH'),{});
});
test('Area networks preserve nonpartners, rank substantial options ahead of minor reports and respect selected ZIP',()=>{
 const brands={spectrum:{name:'Spectrum',operator_ids:['spectrum']},altafiber:{name:'altafiber',operator_ids:['altafiber']}};
 const network=(providerId,technology,reportedCoveragePct)=>({providerId,providerName:providerId,technology,reportedCoveragePct,maxDownMbps:1000});
 const rows=localNetworkRows([{zip:'45240',networks:[network('spectrum','cable',99.6),network('altafiber','fiber',97.1),network('tiny','fiber',0.01)]},{zip:'45218',networks:[network('other','fiber',99)]}],brands);
 const other=groupLocalNetworks(rows,['45240'],[{id:'spectrum',brandId:'spectrum',technology:'cable'}]);assert.deepEqual(other.map(x=>x.id),['altafiber','tiny']);assert.equal(groupLocalNetworks(rows,['45218'])[0].id,'other');
});
test('Neighborhood source identity controls shopping ZIPs',()=>{
 assert.deepEqual(neighborhoodShoppingZips({associatedZips:['45240'],phase1Identity:{parentMunicipalGeography:{classification:'NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY'},safeOriginalPointCamera:true}}),[]);
 assert.deepEqual(neighborhoodShoppingZips({associatedZips:['45240'],phase1Identity:{verifiedSourcePointZctas:['45218']}}),['45218']);
});
test('Major brands have bundled artwork even if profile contains only ID and name',()=>{
 for(const id of ['att','spectrum','xfinity','frontier','brightspeed','kinetic','optimum','altafiber','metronet','tmobile','starlink','verizon']){
 const [logo]=providerLogoSources({id,name:id},id,'');assert.ok(logo.startsWith('/provider-logos/'),id);assert.ok(fs.existsSync(new URL('../public'+logo,import.meta.url)),logo);
 }
 assert.equal(providerLogoSources({id:'att',name:'AT&T Internet Air'},'', '')[0],'/provider-logos/att-air-logo.webp');
});
test('Customer labels do not expose ZIP acronyms',()=>{assert.equal(customerFacingText('Mapped ZCTAs and ZTA'), 'Mapped ZIP areas and ZIP area');assert.equal(locationKindLabel('zip'),'ZIP code');});
test('Desktop comparison is visible and map is opt-in',()=>{assert.doesNotMatch(read('../src/components/providers/MobileCompareTray.jsx'),/xl:hidden/);assert.match(read('../src/pages/Explore/ExplorePage.jsx'),/coverage&&showMap&&<InteractiveCoverage/);});

test('Actual Forest Park ZIP source restores Spectrum and preserves altafiber data',()=>{
 const zip='45240';const row=JSON.parse(read('../public/data/commercial-candidates/452.json')).markets[zip];
 const overlay=JSON.parse(read('../public/data/commercial/all-speed/city/OH.json')).cities['forest-park'];
 const result=reconcileAreaPrograms(overlay,[{zip,data:row}],'OH');
 assert.deepEqual(result.spectrum[0].zips,[zip]);assert.ok(result.att);assert.ok(result.tmobile);assert.ok(result.starlink);
 const market=JSON.parse(read('../public/data/markets/452.json')).markets[zip];assert.ok(market.networks.some(n=>n.operator_key==='altafiber'&&n.reported_footprint_pct>97));
});
