import test from 'node:test';
import assert from 'node:assert/strict';
import {guideShoppingMeta} from '../src/content/commercialMetadata.mjs';
test('fastest and gigabit guides have different intent-specific descriptions',()=>{
 const fast=guideShoppingMeta({mode:'fast'},[]),gig=guideShoppingMeta({mode:'gig'},[]);
 assert.notEqual(fast.description,gig.description);
 assert.match(fast.description,/fastest advertised/);
 assert.match(gig.description,/1 Gig/);
});