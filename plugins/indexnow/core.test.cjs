const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {collect,diff,batches,hash}=require('./core.cjs');
test('initial, unchanged, changed and removed canonical URLs; structured data and foreign hosts',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'indexnow-'));const origin='https://example.com';
 const write=(f,s)=>fs.writeFileSync(path.join(root,f),s);
 const xml=rows=>'<urlset>'+rows.map(u=>'<url><loc>'+origin+u+'</loc></url>').join('')+'</urlset>';
 try{write('robots.txt','Sitemap: '+origin+'/sitemap.xml');write('sitemap.xml','<sitemapindex><sitemap><loc>'+origin+'/part.xml</loc></sitemap></sitemapindex>');write('part.xml',xml(['/','/a','/old']));write('index.html','<h1>Home</h1>');write('a.html','<h1>Price 50</h1>');write('old.html','<h1>Old</h1>');
 const a=collect(root,origin);assert.equal(Object.keys(a).length,3);assert.deepEqual(diff({},a).sort(),Object.keys(a).sort());assert.deepEqual(diff(a,collect(root,origin)),[]);
 write('a.html','<h1>Price 50</h1><script src="new.js"></script>');assert.deepEqual(diff(a,collect(root,origin)),[]);
 write('a.html','<h1>Price 40</h1>');write('new.html','<h1>New</h1>');write('part.xml',xml(['/','/a','/new']));const b=collect(root,origin);assert.deepEqual(new Set(diff(a,b)),new Set([origin+'/a',origin+'/old',origin+'/new']));
 write('a.html','<h1>Price 40</h1><script type="application/ld+json">{"price":40}</script>');assert.deepEqual(diff(b,collect(root,origin)),[origin+'/a']);
 write('part.xml','<urlset><url><loc>https://other.example/</loc></url></urlset>');assert.throws(()=>collect(root,origin));
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('dynamic fingerprint and batching',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'indexnow-'));try{const origin='https://example.com';fs.writeFileSync(path.join(root,'robots.txt'),'Sitemap: '+origin+'/sitemap.xml');fs.writeFileSync(path.join(root,'sitemap.xml'),'<urlset><url><loc>'+origin+'/a</loc></url></urlset>');assert.throws(()=>collect(root,origin));const a=collect(root,origin,{},hash('one'));assert.deepEqual(diff(a,collect(root,origin,{},hash('one'))),[]);assert.deepEqual(diff(a,collect(root,origin,{},hash('two'))),[origin+'/a']);assert.deepEqual(batches(Array.from({length:56213},(_,i)=>i)).map(x=>x.length),[10000,10000,10000,10000,10000,6213]);}finally{fs.rmSync(root,{recursive:true,force:true})}
});
