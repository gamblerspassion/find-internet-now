import test from 'node:test';import assert from 'node:assert/strict';
import {projectHomeCards} from '../src/data/client/homeCardProjection.mjs';
import {providerLogoSources} from '../src/data/providers/logoDev.mjs';
import {canMemoHome,createHomeDocumentMemo} from '../src/ssr/homeDocumentMemo.mjs';
import {documentResponseHeaders} from '../src/ssr/responsePolicy.mjs';
test('homepage projection preserves order, all nine card inputs and every article teaser',()=>{
 const providers=Array.from({length:24},(_,i)=>({id:'brand-'+i,name:'Brand '+i,technologies:['fiber','dsl'],logoUrl:'/p'+i+'.webp',logo_url:'/old'+i+'.webp',website:'https://example.com',domain:'example.com',brandColor:'#123456',marketZips:['00001'],summary:'full profile',sourceOperatorIds:['123']}));
 const articles=[{slug:'one',title:'One',category:'Research',dek:'Summary',body:['Full article'],citations:[1]},{slug:'two',title:'Two',category:'Data',dek:'Another',body:['Full article two']}];
 const compact=projectHomeCards(providers,articles);
 assert.deepEqual(compact.providers.map(p=>p.id),providers.slice(0,9).map(p=>p.id));
 assert.deepEqual(compact.articles,articles.map(({slug,title,category,dek})=>({slug,title,category,dek})));
 for(let i=0;i<9;i++){const a=providers[i],b=compact.providers[i];assert.equal(a.name,b.name);assert.deepEqual(a.technologies,b.technologies);assert.deepEqual(providerLogoSources(a,a.name),providerLogoSources(b,b.name));assert.equal(a.brandColor,b.brandColor);assert.ok(!('marketZips' in b));}
 assert.ok(JSON.stringify(compact).length<JSON.stringify({providers,articles}).length);
});
test('homepage memo rejects all queries, authentication, cookies and nonhome routes',()=>{
 const get={httpMethod:'GET',queryStringParameters:{path:'/'}};
 assert.equal(canMemoHome('/',get),true);
 assert.equal(canMemoHome('/',{httpMethod:'HEAD'}),true);
 for(const extra of [{queryStringParameters:{path:'/',zip:'45240'}},{queryStringParameters:{intent:'moving'}},{queryStringParameters:{utm_source:'test'}},{multiValueQueryStringParameters:{provider:['att','frontier']}},{headers:{Cookie:'a=b'}},{headers:{authorization:'Bearer x'}},{multiValueHeaders:{Cookie:['a=b']}},{httpMethod:'POST'}])assert.equal(canMemoHome('/',{...get,...extra}),false);
 for(const p of ['/find','/zip/45240','/internet/oh','/api/order-request'])assert.equal(canMemoHome(p,get),false);
});
test('memo is bounded, coalesces only identical homepage requests, expires and retries failures',async()=>{
 let time=0,calls=0;const memo=createHomeDocumentMemo({now:()=>time,ttlMs:10,maxBytes:8});
 const load=async()=>({statusCode:200,body:String(++calls),headers:{'Cache-Control':'private, no-store'}});
 const [a,b]=await Promise.all([memo.get(load),memo.get(load)]);assert.equal(a.body,b.body);assert.equal(calls,1);assert.equal((await memo.get(load)).memo,'hit');
 time=11;assert.equal((await memo.get(load)).body,'2');time=22;
 const failed=async()=>({statusCode:503,body:'failed'});assert.equal((await memo.get(failed)).statusCode,503);assert.equal((await memo.get(load)).body,'3');time=33;
 await assert.rejects(memo.get(async()=>{throw Error('failed')}));assert.equal((await memo.get(load)).body,'4');time=44;
 await memo.get(async()=>({statusCode:200,body:'123456789'}));assert.equal((await memo.get(load)).body,'5');
});
test('durable caching cannot bypass publication or query privacy rules',()=>{
 for(const status of [404,405,503])assert.ok(!documentResponseHeaders(status,{noindex:false})['Netlify-CDN-Cache-Control']);
 for(const opts of [{noindex:true},{noindex:false,query:{zip:'45240'}},{noindex:false,query:{intent:'moving'}},{noindex:false,query:{lookup:'1'}}]){const h=documentResponseHeaders(200,opts);assert.equal(h['Cache-Control'],'private, no-store');assert.ok(!h['Netlify-CDN-Cache-Control']);}
 const h=documentResponseHeaders(200,{noindex:false,query:{path:'/'}});
 assert.equal(h['Cache-Control'],'public, max-age=60, s-maxage=14400, stale-while-revalidate=86400');
 assert.equal(h['Netlify-CDN-Cache-Control'],'public, durable, max-age=14400, stale-while-revalidate=86400');
});
