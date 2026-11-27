import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('city research favors useful local findings over repetitive qualification boilerplate',()=>{
  let cities=0, findings=0;
  for (const name of fs.readdirSync(path.join(root,'public/data/city-research')).filter(n=>/^[A-Z]{2}\.json$/.test(n))) {
    const data=JSON.parse(read(`public/data/city-research/${name}`));
    for (const city of Object.values(data.cities)) {
      cities++;
      if (city.comparison_summary) assert.doesNotMatch(city.comparison_summary,/not a citywide coverage|not a combined citywide|do not establish a strong/i);
      for (const f of [city.lead,...(city.supporting||[])].filter(Boolean)) {
        findings++;
        assert.ok(f.zip && Array.isArray(f.refs) && f.refs.length>0);
        assert.doesNotMatch(f.detail,/does not establish|not address qualification|not a guarantee|not unique households|not retail plan quotes|not confirmation of a purchasable|check the exact address for plans|not a price, shared-address choice|not speed-test results/i);
      }
    }
  }
  assert.equal(cities,26702);
  assert.ok(findings>100000);
});

test('city and map presentation keeps neutral factual source labels instead of warning paragraphs',()=>{
 const city=read('src/components/research/CityResearchSections.jsx');
 const outline=read('src/components/map/region/resolveRegionOutline.mjs');
 const area=read('src/pages/Area/AreaPages.jsx');
 for (const snippet of ['FCC_FIXED_DOWNLOAD','CENSUS_ZCTA_PLACE','city-finding-source-links','city-comparison-source-links'])assert.ok(city.includes(snippet));
 assert.doesNotMatch(city,/not citywide|not a percentage of homes covered|not city limits|not speed[s]? measured in customers/i);
 assert.doesNotMatch(outline,/legend:|ZIP-area outline|Local area boundary|State boundary/);
 assert.doesNotMatch(outline,/legend:.*not city limits/);
 assert.doesNotMatch(area,/Coverage reports are not address-level service checks|this does not confirm an offer at a particular address|They are not coverage percentages or plan availability/i);
});
