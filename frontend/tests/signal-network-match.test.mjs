import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {verifiedSignalMatches} from '../src/vendor/signal-engine/src/SignalNetworkMatch.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../public');
const j=async p=>JSON.parse(await readFile(resolve(root,p),'utf8'));
test('multi-technology Spectrum correctly yields cable and fiber map options',async()=>{
  const zip='10001',prefix='100';
  const source=(await j(`data/markets/${prefix}.json`)).markets[zip];
  const market=(await j(`signal/assets/markets/by-prefix/${prefix}.json`)).markets[zip];
  const cells=(await j(`signal/assets/provider-cells/by-prefix/${prefix}.json`)).markets[zip];
  const matches=verifiedSignalMatches('0025646373','Spectrum',source.networks,market.networks,cells);
  assert.ok(matches.length>=2,`expected both cable and fiber, got ${matches.length}`);
  assert.ok(matches.some(x=>x.technology==='fiber'));
  assert.ok(matches.some(x=>x.technology==='cable'));
  for(const x of matches){assert.ok(x.cellIds.length>0);assert.ok(cells[x.networkId]);}
});
test('a different reporter ID cannot be merged just because the brand label matches',async()=>{
  const data=[{operator_key:'1000000000',reporter:'Spectrum',frn:'1000000000',technology:'fiber',reported_footprint_pct:80}];
  const archived=[['Spectrum','2000000000','50','fiber',10,10,1,90]];
  const cells={'Spectrum|2000000000|50':['8928308280fffff']};
  assert.deepEqual(verifiedSignalMatches('1000000000','Spectrum',data,archived,cells),[]);
});
