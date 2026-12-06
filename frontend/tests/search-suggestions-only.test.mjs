import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../src/components/search/LocationSearch.jsx',import.meta.url),'utf8');
test('shared search dropdown can contain only actual selectable suggestions',()=>{
 assert.match(source,/data-search-ui="suggestions-only-v2"/);
 assert.match(source,/const showPanel = Boolean\(open && q\.trim\(\) && suggestions\.length\)/);
 assert.match(source,/suggestions\.map\(/);
 assert.doesNotMatch(source,/Help me find internet|Want help finding an internet plan|bg-flare-wash|typingHint|OnlineRequestDialog/);
 assert.match(source,/setSubmitted\(false\)/);
 assert.match(source,/open && submitted && !pending && !suggestions\.length/);
 for(const name of ['searchLocations','suggestStreetAddresses','getDraftCitySuggestions','namedAreaSearchSuggestions'])assert.match(source,new RegExp(name+'\\(q'));
});
