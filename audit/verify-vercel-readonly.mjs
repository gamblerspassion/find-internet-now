import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),base=path.resolve('.vercel/output/functions/api/fin-readonly.func');
const adapter=require(path.join(base,'serve.js')),original=require(path.resolve('netlify/functions/fin-render.js')).handler;
function call(url,method='GET'){return new Promise((resolve,reject)=>{let status,headers;Promise.resolve(adapter({url,method,headers:{}},{writeHead(s,h){status=s;headers=h;},end(body){resolve({status,headers,body:body||''});}})).catch(reject);});}
for(const route of ['/','/find','/zip/45240','/internet/oh','/internet/oh/cincinnati','/providers/frontier','/compare/att-vs-xfinity','/research']){
 const a=await original({httpMethod:'GET',path:route,queryStringParameters:{path:route},headers:{}}),b=await call('/api/fin-readonly?__fin_path='+encodeURIComponent(route));
 assert.equal(a.statusCode,200,route);assert.equal(b.status,a.statusCode);assert.equal(b.body,a.body,route+' HTML parity');assert.equal(b.headers['X-Robots-Tag'],'noindex, nofollow');assert.equal(b.headers['Cache-Control'],'private, no-store');console.log(route,b.status,b.body.length);
}
assert.equal((await call('/api/fin-readonly?__fin_path=%2F','POST')).status,405);
assert.equal((await call('/api/fin-readonly?__fin_path=%2Fapi%2Forder-request')).status,503);
assert.equal((await call('/api/fin-readonly?__fin_path=%2F&__fin_path=%2Fzip%2F45240')).status,400);
assert.equal((await call('/api/fin-readonly?__fin_path=%2F','HEAD')).body,'');
const a=await original({httpMethod:'GET',path:'/',queryStringParameters:{path:'/',intent:'moving'},headers:{}}),b=await call('/api/fin-readonly?__fin_path=%2F&intent=moving');assert.equal(b.body,a.body);
console.log('Read-only Vercel adapter parity passed; no lead APIs were called.');
