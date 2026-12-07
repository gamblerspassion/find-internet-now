import test from 'node:test';
import assert from 'node:assert/strict';
import {requestPreferenceChoices, canChooseRequestPath, scopedRequestOffers, requestProgramScope, requestProviderName} from '../src/content/requestOfferScope.mjs';
import {PARTNER_PROGRAMS} from '../src/data/commercial/partnerCatalog.mjs';
test('generic requests require an actual provider selection',()=>{
 assert.equal(canChooseRequestPath('',false),false);
 assert.equal(canChooseRequestPath('',true),false);
 assert.equal(canChooseRequestPath('att',false),true);
 assert.equal(canChooseRequestPath('__guided__',true),false);
});
test('national preferences never create a local offer or duplicate a local choice',()=>{
 const choices=requestPreferenceChoices(PARTNER_PROGRAMS,[{providerId:'att'}]);
 assert.ok(choices.length>1);
 assert.equal(choices.some(p=>p.providerId==='att'),false);
 assert.equal(new Set(choices.map(p=>p.providerId)).size,choices.length);
 for(const c of choices) assert.deepEqual(Object.keys(c).sort(),['providerId','providerName']);
 assert.deepEqual(scopedRequestOffers({zip:'91210',state:'CA'}),[]);
});
test('switching to a preference never inherits previous program or technology',()=>{
 const scope=requestProgramScope({selectedId:'frontier',initialId:'att',activeOffer:null,initialOffer:{programId:'att-fiber',technology:'fiber'},sameMarket:true});
 assert.deepEqual(scope,{programId:null,technology:null});
 assert.equal(requestProviderName({selectedId:'frontier',activeOffer:{providerName:'Frontier'}}),'Frontier');
});
