import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../src/components/search/LocationSearch.jsx',import.meta.url),'utf8');
test('shared search dropdown stays mounted and contains no warning or assistance CTA',()=>{
 assert.match(source,/data-search-ui="atomic-suggestions-v5"/);
 assert.match(source,/const showPanel = Boolean\(open && q\.trim\(\) && \(panelStarted \|\| displayedSuggestions\.length\)\)/);
 assert.match(source,/displayedSuggestions\.map\(/);
 assert.match(source,/awaitingReplacement \? lastMatches : \(currentResult\?\.suggestions \|\| \[\]\)/);
 assert.match(source,/h-64 max-h-\[40vh\]/);
 assert.match(source,/disabled=\{!isSelectable\(s\)\}/);
 assert.doesNotMatch(source,/shadow-float animate-rise/);
 assert.doesNotMatch(source,/Help me find internet|Want help finding an internet plan|bg-flare-wash|typingHint|OnlineRequestDialog/);
 assert.match(source,/setSubmitted\(false\)/);
 assert.match(source,/open && submitted && !pending && !suggestions\.length/);
 for(const name of ['searchLocations','suggestStreetAddresses','getDraftCitySuggestions','namedAreaSearchSuggestions'])assert.match(source,new RegExp(name+'\\(q'));
});

import {retainedSearchSuggestions} from '../src/content/retainedSearchSuggestions.mjs';
test('compatible ZIP, city and address results remain during refresh; incompatible results disappear',()=>{
 const zip1={kind:'zip',zip:'45240',label:'45240'},zip2={kind:'zip',zip:'45241',label:'45241'};
 const city={kind:'city',label:'Cincinnati, OH'},city2={kind:'city',label:'Circleville, OH'};
 const addr={kind:'address',label:'1494 Main Street, Cincinnati, OH 45240'},addr2={kind:'address',label:'1494 Maple Avenue, Cincinnati, OH 45240'};
 const rows=[zip1,zip2,city,city2,addr,addr2];
 assert.deepEqual(retainedSearchSuggestions(rows,'4524'),[zip1,zip2]);
 assert.deepEqual(retainedSearchSuggestions(rows,'45240'),[zip1]);
 assert.deepEqual(retainedSearchSuggestions(rows,'45240-1'),[zip1]);
 assert.deepEqual(retainedSearchSuggestions(rows,'Cinc'),[city]);
 assert.deepEqual(retainedSearchSuggestions(rows,'1494 Ma'),[addr,addr2]);
 assert.deepEqual(retainedSearchSuggestions(rows,'1494 Main'),[addr]);
 assert.deepEqual(retainedSearchSuggestions(rows,'1494'),[]);
 assert.deepEqual(retainedSearchSuggestions(rows,'1494 Oak'),[]);
 assert.deepEqual(retainedSearchSuggestions(rows,''),[]);
});
test('typing keeps prior results, new request replaces them, clearing resets them',()=>{
 assert.match(source,/awaitingReplacement \? new Set\(retainedSearchSuggestions\(displayedSuggestions,q\)\)/);
 assert.match(source,/if\(!e\.target\.value\.trim\(\)\)\{setRes\(null\);setLastMatches\(\[\]\);setPanelStarted\(false\);\}/);
 assert.doesNotMatch(source,/setRes\(null\);\s*setLoading\(true\)/);
 assert.match(source,/if\(id === reqId\.current\)\{setRes\(result\);setActive\(-1\);if\(result\.suggestions\?\.length\)\{setLastMatches\(result\.suggestions\);setPanelStarted\(true\);\}\}/);
});

// Production acceptance: continuous suggestions verified on homepage and ZIP pages at mobile and desktop widths.
