import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityEvidenceCitation, cityEvidenceCitations, FCC_FIXED_DOWNLOAD } from '../src/content/cityEvidenceCitations.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const at=p=>path.join(root,p);
const load=p=>JSON.parse(fs.readFileSync(at(p),'utf8'));
const states=fs.readdirSync(at('public/data/city-research')).filter(x=>/^[A-Z]{2}\.json$/.test(x));

test('FCC, Census and archived ZIP evidence have explicit readable source destinations',()=>{
  const f=cityEvidenceCitation('FCC:2025-12-31:ZCTA:45224');
  assert.equal(f.url,FCC_FIXED_DOWNLOAD);
  assert.match(f.label,/45224/);
  assert.match(f.label,/Dec 31, 2025/);
  assert.match(cityEvidenceCitation('CENSUS_2020_BORDER:45224:45232').url,/census.gov/);
  for (const ref of ['V11:2025-12-31:06801:test','R28:66932:A24','S35:9:06801:neighbor_fiber_mean_diff']) {
    const item=cityEvidenceCitation(ref);
    assert.ok(item?.url.startsWith('/data/markets/'));
    assert.ok(fs.existsSync(at('public'+item.url)),item.url);
  }
  assert.equal(cityEvidenceCitations(['FCC:2025-12-31:ZCTA:45224','FCC:2025-12-31:ZCTA:45224']).length,1);
});

test('all selected city ZIP findings resolve to source links; generated customer copy has no internal verification language',()=>{
  let cities=0,findings=0;
  for (const state of states) {
    const file=load(`public/data/city-research/${state}`);
    for (const content of Object.values(file.cities)) {
      cities++;
      for (const item of [content.lead,...(content.supporting||[])].filter(Boolean)) {
        findings++;
        assert.ok(cityEvidenceCitations(item.refs,4).length,`Unresolved sources: ${state} ${content.city} ${item.id}`);
        assert.doesNotMatch(item.detail,/verify retail identities before calling them separate consumer offers/i);
      }
    }
  }
  assert.equal(cities,26702);
  assert.ok(findings>100000,`found ${findings} findings`);
});

test('all 26,702 planned cities retain map focus, while missing official outlines use camera-only mode',()=>{
  const rows=fs.readFileSync(at('research_inputs/city-first/FIN_LOCKED_SITE_V1_CANONICAL_PAGE_REGISTER_40480.csv'),'utf8').replace(/^\ufeff/,'').split(/\r?\n/).filter(x=>/CITY_(SINGLE|MULTI)_ZCTA/.test(x));
  const stateRecords=new Map(); const counts={place:0,'zip-context':0,'zcta-list':0,'camera-only':0};
  for(const line of rows) {
    const parts=line.split(',');const url=parts[0];const state=parts[2];const slug=url.slice(url.lastIndexOf('/')+1);
    if(!stateRecords.has(state)){
      const data={};for (const [name,dir] of [['place','cities'],['zip-context','zip-context'],['zcta-list','city-zcta-ids']]){
        const f=`public/signal/assets/region-ids/${dir}/${state}.json`;
        data[name]=fs.existsSync(at(f))?load(f).cities:{};
      }
      stateRecords.set(state,data);
    }
    const data=stateRecords.get(state);let kind=null;
    if(data.place?.[slug])kind='place';
    else if(data['zip-context']?.[slug])kind='zip-context';
    else if(data['zcta-list']?.[slug])kind='zcta-list';
    if (!kind) kind='camera-only';counts[kind]++;
    if(kind==='place')assert.match(data.place[slug],/^\d{7}$/);
    else if(kind==='zip-context'){
      const feature=data[kind][slug];assert.ok(['Polygon','MultiPolygon'].includes(feature?.geometry?.type));
      assert.equal(feature.properties?.not_municipal_boundary,true);
    } else if (kind==='zcta-list') {
      const zips=data[kind][slug];assert.ok(Array.isArray(zips) && zips.length>0);
      assert.ok(zips.every(z=>/^\d{5}$/.test(z)));
    }
  }
  assert.deepEqual(counts,{place:22174,'zip-context':49,'zcta-list':4476,'camera-only':3});
  // Unverified ZIP context shapes remain as data but MUST NOT be drawn as municipal outlines.
  assert.ok(fs.readFileSync(at('src/components/map/RegionalMap.jsx'),'utf8').includes('getRouteGeographicFrame'));
  for(const tile of ['place.pmtiles','zcta.pmtiles'])assert.ok(fs.statSync(at('public/signal/assets/tiles/'+tile)).size>1000000);
  const ui=fs.readFileSync(at('src/components/map/region/resolveRegionOutline.mjs'),'utf8');
  assert.doesNotMatch(ui,/legend\s*:|ZIP-area outline|Local area boundary|State boundary/);
  const regional=fs.readFileSync(at('src/components/map/RegionalMap.jsx'),'utf8');
  assert.match(regional,/fin-map-boundary-label/);
  assert.match(fs.readFileSync(at('src/components/map/region/routeGeographicFrame.mjs'),'utf8'),/not a municipal boundary/);
});

test('lower city page visibly links individual findings, comparisons, official datasets and original research',()=>{
  const ui=fs.readFileSync(at('src/components/research/CityResearchSections.jsx'),'utf8');
  for (const v of ['city-finding-source-links','city-comparison-source-links','city-visible-citable-research-sources','FCC_FIXED_DOWNLOAD','CENSUS_ZCTA_PLACE','city-research-source-refs'])assert.ok(ui.includes(v),v);
});
