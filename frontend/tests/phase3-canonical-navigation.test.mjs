import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCanonicalNavigation} from '../src/seo/canonicalNavigation.mjs';
test('state-provider links require exact published membership',()=>{
 const n=makeCanonicalNavigation(['/providers/spectrum/oh','/internet/oh/cincinnati']);
 assert.equal(n.providerState('spectrum','OH'),'/providers/spectrum/oh');
 assert.equal(n.providerState('spectrum','CA'),null);
 assert.equal(n.providerState('unknown','OH'),null);
});
test('ZIP breadcrumbs preserve verified same-state canonical destinations only',()=>{
 const n=makeCanonicalNavigation(['/internet/oh/cincinnati','/internet/ca/san-buenaventura-ventura']);
 assert.equal(n.zipCity('/internet/oh/cincinnati','OH'),'/internet/oh/cincinnati');
 assert.equal(n.zipCity('/internet/ca/ventura','CA'),'/internet/ca/san-buenaventura-ventura');
 assert.equal(n.zipCity('/internet/oh/cincinnati','KY'),null);
 assert.equal(n.zipCity('/internet/oh/missing','OH'),null);
 assert.equal(n.zipCity('/internet/oh/cincinnati/areas/example','OH'),null);
 assert.equal(n.zipCity('/internet/oh/cincinnati?zip=45240','OH'),null);
 assert.equal(makeCanonicalNavigation([]).zipCity('/internet/oh/cincinnati','OH'),null);
});
