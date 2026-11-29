import test from 'node:test';
import assert from 'node:assert/strict';
import {expandXfinityFootprint, paidProgramInScope} from '../src/data/commercial/allSpeedMarketPolicy.mjs';
import {getProgramById} from '../src/data/commercial/partnerCatalog.mjs';
import {readLocalShoppingIndex} from '../src/content/localShoppingIndex.mjs';
import {selectCityPartnerPrograms} from '../src/content/cityPartnerPrograms.mjs';
const direct = (technology='cable', reach=80, id='xfinity') => ({providerId:id,technology,reportedCoveragePct:reach});
const frontier={provider:'Frontier',rank:2,technology:'fiber',status:'area_candidate',address_qualified:false};
const starlink={provider:'Starlink',rank:12,technology:'satellite',status:'tracked_link_address_check',address_qualified:false};
test('all states permitted without modifying rank or existing provider order',()=>{
  const p=getProgramById('xfinity');
  assert.equal(p.rank,9);
  for(const state of ['OH','IN','CA','FL','PA','MA','TX','NY'])assert.equal(paidProgramInScope(p,state),true);
  const base=[frontier,starlink];const result=expandXfinityFootprint(base,[direct()]);
  assert.deepEqual(result.map(p=>p.provider),['Frontier','Xfinity','Starlink']);
  assert.equal(result[1].rank,9);assert.equal(result[1].address_qualified,false);assert.equal(result[1].order_href,null);
  assert.equal(result[0],frontier);assert.equal(result[2],starlink);assert.equal(base.length,2);
  assert.deepEqual(expandXfinityFootprint(result,[direct()]),result);
});
test('no promotion for missing, zero, wireless, or unrelated reporter evidence',()=>{
  for(const n of [[],[direct('cable',0)],[direct('fixed_wireless',80)],[direct('cable',90,'unrelated')],[direct('cable',null)]])assert.deepEqual(expandXfinityFootprint([],n),[]);
});
test('old territory review row becomes an unqualified request only with positive wired evidence',()=>{
  const held={provider:'Xfinity',rank:9,technology:'cable',status:'territory_review_required',address_qualified:false};
  assert.equal(expandXfinityFootprint([held],[])[0].status,'territory_review_required');
  const r=expandXfinityFootprint([held],[direct('fiber',90)])[0];
  assert.equal(r.status,'area_candidate');assert.equal(r.technology,'fiber');assert.equal(r.rank,9);assert.equal(r.address_qualified,false);
});
test('existing compact index supports national city/neighborhood results without a data re-upload',()=>{
 const doc={schema:'fin.local-shopping.v1',state:'CA',zips:{'90210':{n:[['xfinity','xfinity','Xfinity','cable',2000,90]],p:[]},'90211':{n:[],p:[]}}};
 const r=readLocalShoppingIndex(doc,['90210','90211'],'CA');
 const p=selectCityPartnerPrograms(r.partnerCityEvidence,['90210','90211'],'CA');
 assert.deepEqual(p.map(x=>[x.id,x.rank,x.zips]),[['xfinity',9,['90210']]]);
 assert.equal(readLocalShoppingIndex(doc,['90210'],'NY'),null);
});
