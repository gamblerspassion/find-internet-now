import test from 'node:test';
import assert from 'node:assert/strict';
import * as shell from '../src/content/generatedShellCatalog.mjs';
import {COMMERCIAL_LANDINGS} from '../src/content/commercialLandingPages.mjs';
import {TOOL_PATHS} from '../src/content/consumerTools.mjs';
import {STUDY_PATHS} from '../src/content/originalBroadbandStudies.mjs';
import {PROVIDER_EXPANSION_PATHS} from '../src/content/providerExpansion.mjs';
import {INFO_PAGES} from '../src/content/editorial.js';
import {discoveryLinks,DISCOVERY_SOURCE_PATHS} from '../src/content/discoveryLinks.mjs';
import {nationalShoppingMeta} from '../src/content/commercialMetadata.mjs';
import {pageGroupForPath} from '../src/pageGroup.mjs';
test('generated route catalog exactly preserves source paths and ordering',()=>{
 assert.deepEqual(shell.COMMERCIAL_SLUGS,Object.keys(COMMERCIAL_LANDINGS));
 assert.deepEqual(shell.INFO_SLUGS,Object.keys(INFO_PAGES));
 assert.deepEqual(shell.TOOL_PATHS,TOOL_PATHS);
 assert.deepEqual(shell.STUDY_PATHS,STUDY_PATHS);
 assert.deepEqual(shell.PROVIDER_EXPANSION_PATHS,PROVIDER_EXPANSION_PATHS);
 for(const p of TOOL_PATHS.concat(STUDY_PATHS))assert.equal(pageGroupForPath(p),'toolsStudies');
 for(const p of PROVIDER_EXPANSION_PATHS)assert.equal(pageGroupForPath(p),'providerExpansion');
 for(const p of shell.COMMERCIAL_SLUGS)assert.equal(pageGroupForPath('/'+p),'intent');
 for(const p of shell.INFO_SLUGS)assert.equal(pageGroupForPath('/'+p),'static');
});
test('every related link and national shopping metadata are exactly unchanged',()=>{
 for(const p of [...DISCOVERY_SOURCE_PATHS,'/zip/45240','/internet/oh','/internet/oh/cincinnati','/providers/frontier','/missing-test','']){
  assert.deepEqual(shell.discoveryLinks(p),discoveryLinks(p),p);
  assert.deepEqual(shell.discoveryLinks(p+'/'),discoveryLinks(p+'/'),p+'/');
 }
 assert.deepEqual(shell.nationalShoppingMeta(),nationalShoppingMeta());
});
