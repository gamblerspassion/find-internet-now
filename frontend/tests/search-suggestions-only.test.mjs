import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../src/components/search/LocationSearch.jsx',import.meta.url),'utf8');
test('shared search dropdown can contain only actual selectable suggestions',()=>{
 assert.match(source,/data-search-ui="adaptive-session-v7"/);
 assert.match(source,/const showPanel = Boolean\(open && q\.trim\(\) && \(hasShown \|\| displayedRows\.length\)\)/);
 assert.match(source,/displayedRows\.map\(/);
 assert.doesNotMatch(source,/Help me find internet|Want help finding an internet plan|bg-flare-wash|typingHint|OnlineRequestDialog/);
 assert.match(source,/setSubmitted\(false\)/);
 assert.match(source,/open && submitted && !pending && !suggestions\.length/);
 for(const name of ['searchLocations','suggestStreetAddresses','getDraftCitySuggestions','namedAreaSearchSuggestions'])assert.match(source,new RegExp(name+'\\(q'));
});

import {createSuggestionScheduler,compatibleSuggestions,addressPrefix} from '../src/content/progressiveAutocomplete.mjs';
test('typed prefixes start early; no fabricated addresses or unrelated ZIP matches',()=>{
 for(const q of ['1 M','801 P','1494 Ma'])assert.ok(addressPrefix(q),q);
 for(const q of ['1494','45240','Cincinnati',''])assert.equal(addressPrefix(q),false,q);
 const rows=[{kind:'zip',zip:'45240',label:'45240'},{kind:'zip',zip:'45241',label:'45241'},{kind:'address',label:'801 Plum Street, Cincinnati, OH 45202'},{kind:'city',label:'Cincinnati, OH'}];
 assert.deepEqual(compatibleSuggestions(rows,'45240'),[rows[0]]);
 assert.deepEqual(compatibleSuggestions(rows,'801 Pl'),[rows[2]]);
 assert.deepEqual(compatibleSuggestions(rows,'Cinc'),[rows[3]]);
 assert.deepEqual(compatibleSuggestions(rows,'1494'),[]);
});
test('continuous typing publishes useful completed intermediate results and coalesces pending queries',async()=>{
 const started=[],releases=[],received=[];
 const scheduler=createSuggestionScheduler({interval:()=>0,request:(query,signal)=>new Promise(resolve=>{started.push({query,signal});releases.push(resolve)}),onResult:(result,query,latest)=>received.push({result,query,latest})});
 try{
  scheduler.enqueue('801 P');await Promise.resolve();
  scheduler.enqueue('801 Pl');scheduler.enqueue('801 Plu');
  assert.equal(started.length,1);assert.equal(started[0].signal.aborted,false);
  releases[0]({suggestions:['801 Plum Street']});await new Promise(r=>setTimeout(r,10));
  assert.equal(received[0].latest,'801 Plu');assert.equal(started[1].query,'801 Plu');
  scheduler.cancel();assert.equal(started[1].signal.aborted,true);
  releases[1]({suggestions:['late']});await new Promise(r=>setTimeout(r,10));
  assert.equal(received.length,1);
 }finally{scheduler.cancel();}
});
test('stable dropdown has no opening animation or typing spinner; selection guards remain intact',()=>{
 assert.match(source,/disabled=\{!isSelectable\(s\)\}/);
 assert.doesNotMatch(source,/shadow-float animate-rise/);
 assert.doesNotMatch(source,/\(loading \|\| resolving\) && <Loader2/);
 assert.match(source,/if\(compatible\.length\)\{/);
 assert.match(source,/if\(query===latest\)\{/);
});
