import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const dir=process.argv[2]||'evidence';
const names=['home','home-intent','find','zip-45240','zip-43230','zip-40517','city','neighborhood','state','provider','provider-city','provider-state','compare','research','cheap','explore','directory'];
const extract=(html)=>{
 const marker=html.match(/<script id="fin-route-preload" type="application\/json">([\s\S]*?)<\/script>/);
 assert.ok(marker,'Missing hydration JSON');
 const start=html.indexOf('<div id="root">'),end=html.indexOf(marker[0]);
 assert.ok(start>=0&&end>start);
 return {root:html.slice(start,end),title:html.match(/<title>(.*?)<\/title>/)?.[1],canonical:html.match(/<link rel="canonical" href="([^"]*)"/)?.[1],noindex:/<meta name="robots" content="noindex,nofollow"/.test(html),preload:marker[1]};
};
const out=[];
for(const name of names){
 const a=extract(fs.readFileSync(dir+'/'+name+'-baseline.html','utf8')),b=extract(fs.readFileSync(dir+'/'+name+'-candidate.html','utf8'));
 assert.equal(b.root,a.root,name+' React content changed');assert.equal(b.title,a.title,name+' title changed');assert.equal(b.canonical,a.canonical,name+' canonical changed');assert.ok(a.noindex&&b.noindex,name+' indexing protection missing');
 const aData=JSON.parse(a.preload),bData=JSON.parse(b.preload);
 if(name!=='home'&&name!=='home-intent')assert.deepEqual(bData,aData,name+' nonhome data changed');
 else{assert.deepEqual(bData.home.providers.map(p=>p.id),aData.home.providers.slice(0,9).map(p=>p.id));assert.deepEqual(bData.home.articles.map(p=>p.slug),aData.home.articles.map(p=>p.slug));assert.ok(b.preload.length<a.preload.length);}
 out.push({name,visibleContentSha256:createHash('sha256').update(b.root).digest('hex'),baselineHydrationBytes:Buffer.byteLength(a.preload),candidateHydrationBytes:Buffer.byteLength(b.preload)});
}
fs.writeFileSync(dir+'/parity.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out.map(({name,baselineHydrationBytes,candidateHydrationBytes})=>({name,baselineHydrationBytes,candidateHydrationBytes})),null,2));
