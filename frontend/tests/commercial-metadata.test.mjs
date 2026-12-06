import test from 'node:test';
import assert from 'node:assert/strict';
import {metadataHook,shoppingMeta,zipShoppingMeta,areaShoppingMeta,stateShoppingMeta,providerShoppingMeta,guideShoppingMeta,nationalShoppingMeta,localGuideShoppingMeta,comparisonShoppingMeta} from '../src/content/commercialMetadata.mjs';
test('one lowest-price hook, no speed or specific plan',()=>{
 const m=shoppingMeta('Internet Providers in Forest Park, OH','Shop internet deals.',[{amount:60,speed:1000},{amount:30,speed:100},{amount:40,speed:500}]);
 assert.equal(m.title,'Internet Providers in Forest Park, OH | From $30/mo');
 assert.doesNotMatch(m.title,/Mbps|Gig|\$40|\$60/);
});
test('fastest speed is a single independent hook',()=>assert.equal(metadataHook([{amount:30,speed:100},{amount:80,speed:5000}],'speed'),'Up to 5 Gig'));
test('empty or invalid offers never invent a hook',()=>{
 assert.equal(metadataHook([{amount:0},{amount:-1},{amount:'24.99'},{amount:NaN}]),'');
 assert.equal(shoppingMeta('Internet Providers in Example','Shop internet deals.').title,'Internet Providers in Example | Plans & Availability');
});
test('city prices respect published program scope',()=>{
 const m=areaShoppingMeta('Forest Park, OH',[{id:'spectrum',technology:'cable'}],'OH');
 assert.equal(m.title,'Internet Providers in Forest Park, OH | From $30/mo');
 assert.doesNotMatch(areaShoppingMeta('Example, AK',[{id:'kinetic',technology:'fiber'}],'AK').title,/\$/);
});
test('ZIP excludes research, outside provider and unauthorized Spectrum territory',()=>{
 const spectrum={partnerProgram:{id:'spectrum',brandId:'spectrum',featuredInSearch:true},partnerCandidate:true,commercialTechnology:'cable'};
 assert.doesNotMatch(zipShoppingMeta({zip:'90210',state:'CA'},[spectrum,{name:'Outside',offer:{sellable:false}}]).title,/\$/);
 assert.equal(zipShoppingMeta({zip:'45240',state:'OH'},[spectrum]).title,'Internet Providers in 45240 | From $30/mo');
});
test('state ignores unreported brands and restricted Spectrum footprint',()=>{
 assert.doesNotMatch(stateShoppingMeta('California','CA',[{brandId:'spectrum',reportedZips:50,technologies:['cable']},{brandId:'frontier',reportedZips:0,technologies:['fiber']}]).title,/\$/);
});
test('national title uses existing eligible price pool only',()=>assert.match(nationalShoppingMeta().title,/^Internet Providers Near Me \| From \$\d+(\.\d+)?\/mo$/));
test('local speed guides use speed, not price',()=>assert.equal(localGuideShoppingMeta('fast-internet','Example, OH',[{amount:25,speed:5000}]).title,'Fastest Internet Providers in Example, OH | Up to 5 Gig'));
test('provider and comparison exclude historical and nonpartner offers',()=>{
 const old={programId:'spectrum',priceMonthly:1,checkedOn:'2026-11-23',sourceUrl:'https://example.com',sourceType:'PROVIDER_PUBLISHED_OFFER',isHistoricalExample:true};
 assert.doesNotMatch(providerShoppingMeta('Spectrum',[old]).title,/\$/);
 assert.equal(comparisonShoppingMeta('Spectrum','Other',[old],[]),null);
 assert.equal(guideShoppingMeta({mode:'bundle'},[]),null);
});

test('state metadata includes current eligible fiber plans without a catalog technology field',()=>{
 const brands=[{brandId:'frontier',reportedZips:12,technologies:['fiber']},{brandId:'kinetic',reportedZips:5,technologies:['fiber']}];
 assert.equal(stateShoppingMeta('Ohio','OH',brands).title,'Internet Providers in Ohio | From $24.99/mo');
 assert.equal(stateShoppingMeta('California','CA',brands).title,'Internet Providers in California | From $29.99/mo');
});
