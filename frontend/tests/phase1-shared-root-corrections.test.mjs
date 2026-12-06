import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publishedCityEvidenceUrl,cityEvidenceCitation} from '../src/content/cityEvidenceCitations.mjs';
import {consolidatedZipResearch} from '../src/content/consolidatedZipResearch.mjs';
const src=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('published research links route to configured R2 host without altering archived source identity',()=>{
 const c=cityEvidenceCitation('V11:2025-12-31:45240:test');
 assert.equal(c.url,'/data/markets/452.json');
 assert.equal(publishedCityEvidenceUrl(c,'https://data.example.invalid/data'),'https://data.example.invalid/data/markets/452.json');
 assert.equal(publishedCityEvidenceUrl(c,'/data'),c.url);
 const f=cityEvidenceCitation('FCC:2025-12-31:ZCTA:45240');
 assert.equal(publishedCityEvidenceUrl(f,'https://data.example.invalid/data'),f.url);
});
test('ZIP research transfer accepts explicit null existing research without crashing',()=>{
 const raw={zip:'45240',geo_basis:'2020_CENSUS_ZCTA',findings:[],networks:[]};
 assert.doesNotThrow(()=>consolidatedZipResearch(raw,'45240','Forest Park',null));
});
test('compact regional cards retain a visible audited plan-section identifier',()=>{
 assert.match(src('src/components/providers/RegionalProviderShopping.jsx'),/compact\?\{id,'data-testid':/);
});
