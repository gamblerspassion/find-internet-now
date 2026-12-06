import test from 'node:test';import assert from 'node:assert/strict';import {projectStateRegistry} from '../src/data/client/stateRegistryProjection.mjs';
test('state hydration retains every displayed and disclosed network profile unchanged',()=>{
 const registry={a:{id:'a',name:'A',website:'https://a.example'},b:{id:'b',name:'B'},c:{id:'c',name:'C'}};
 const overview={networkRollup:[{providerId:'b'},{providerId:'a'},{providerId:'missing'},{providerId:'a'}]};
 const result=projectStateRegistry(overview,registry);
 assert.deepEqual(result,{a:registry.a,b:registry.b});assert.equal(result.a,registry.a);
 assert.deepEqual(Object.keys(registry),['a','b','c']);assert.deepEqual(projectStateRegistry(null,registry),{});
});
