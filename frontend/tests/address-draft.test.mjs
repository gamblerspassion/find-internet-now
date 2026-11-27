import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseAddressDraft, rememberAddressDraft, getAddressDraft, forgetAddressDraft } from '../src/data/client/addressDraft.mjs';
test('full comma-separated addresses prefill only a matching ZIP and stay out of URLs',()=>{
 assert.deepEqual(parseAddressDraft('4600 Silver Hill Rd, Washington, DC 20233','20233'),{street:'4600 Silver Hill Rd',city:'Washington',state:'DC',zip:'20233'});
 assert.equal(parseAddressDraft('4600 Silver Hill Rd, Washington, DC 20233','45240'),null);
 assert.equal(parseAddressDraft('4600 Silver Hill Rd Washington DC 20233','20233'),null);
 assert.equal(rememberAddressDraft('4600 Silver Hill Rd, Washington, DC 20233','20233',10000),true);
 assert.deepEqual(getAddressDraft('20233',10001),{street:'4600 Silver Hill Rd',city:'Washington',state:'DC'});
 assert.equal(getAddressDraft('45240',10001),null);
 assert.equal(getAddressDraft('20233',10000+15*60*1000),null);
 forgetAddressDraft();
});
test('the request dialog uses an in-memory prefill and destroys it once delivery is confirmed',()=>{
 const file=fs.readFileSync(path.resolve(import.meta.dirname,'../src/components/checkout/OnlineRequestDialog.jsx'),'utf8');
 assert.match(file,/getAddressDraft\(zip\)/);
 assert.match(file,/forgetAddressDraft\(\)/);
 const loc=fs.readFileSync(path.resolve(import.meta.dirname,'../src/components/search/LocationSearch.jsx'),'utf8');
 assert.match(loc,/rememberAddressDraft\(q, result\.suggestions\[0\]\.zip\)/);
 assert.doesNotMatch(loc,/address=.*encodeURIComponent\(q\)/);
});
