import test from 'node:test';import assert from 'node:assert/strict';import {routeRevisions} from '../scripts/indexnow-route-revisions.mjs';
test('state-specific edits affect matching regional routes, national routes, and mapped ZIPs; shared edits affect all',()=>{
 const paths=['/','/internet/oh','/internet/oh/cincinnati','/internet/ky/','/local-guides/oh/cincinnati/fiber','/providers/xfinity/oh','/zip/45240','/zip/41011'];
 const zipStates=new Map([['45240','OH'],['41011','KY']]),sourceRevision='a'.repeat(64);
 const records=[{path:'local-shopping/OH.json',sha256:'one'},{path:'local-shopping/KY.json',sha256:'two'},{path:'providers/registry.json',sha256:'three'}];
 const build=(records,sourceRevision='a'.repeat(64))=>routeRevisions({paths,records,sourceRevision,zipStates});
 const a=build(records);assert.deepEqual(a,build([...records].reverse()));
 const b=build(records.map(r=>r.path==='local-shopping/OH.json'?{...r,sha256:'changed'}:r));
 assert.deepEqual(paths.filter(p=>a[p]!==b[p]),paths.filter(p=>!['/internet/ky/','/zip/41011'].includes(p)));
 const c=build(records.map(r=>r.path==='providers/registry.json'?{...r,sha256:'changed'}:r));assert.equal(paths.filter(p=>a[p]!==c[p]).length,paths.length);
 const d=build(records,'b'.repeat(64));assert.equal(paths.filter(p=>a[p]!==d[p]).length,paths.length);
});
