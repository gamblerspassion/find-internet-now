import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseCrawlerFiles} from '../scripts/publication-release.mjs';
const origin='https://findinternetnow.com';
test('staging mode never exposes a public sitemap and explicitly blocks crawlers',()=>{
 const files=releaseCrawlerFiles(null);
 assert.equal(Object.keys(files).length,1);
 assert.ok(files['robots.txt'].includes('Disallow: /'));
 assert.equal(files['sitemap.xml'],undefined);
});
test('public family sitemap is an exact deduplicated partition with an index and canonical URLs',()=>{
 const paths=['/','/zip/45240','/internet/oh/cincinnati','/providers/frontier'];
 const familyPaths={static:['/'],zip:['/zip/45240'],city:['/internet/oh/cincinnati'],provider:['/providers/frontier']};
 const result=releaseCrawlerFiles({origin,paths,familyPaths});
 assert.ok(result['robots.txt'].includes('Sitemap: '+origin+'/sitemap.xml'));
 assert.equal((result['sitemap.xml'].match(/<sitemap>/g)||[]).length,4);
 const seen=new Set();
 for(const name of ['sitemap-static.xml','sitemap-zip.xml','sitemap-city.xml','sitemap-provider.xml']){
  const urls=result[name].split('<loc>').slice(1).map(x=>x.split('</loc>')[0]);
  assert.equal(urls.length,1);
  assert.ok(urls[0].startsWith(origin+'/'));
  seen.add(urls[0].slice(origin.length));
  assert.ok(result['sitemap.xml'].includes(origin+'/'+name));
 }
 assert.deepEqual(seen,new Set(paths));
});
test('public sitemap family chunks are at most 25,000 URLs each',()=>{
 const paths=Array.from({length:50001},(_,i)=>'/zip/'+String(i).padStart(5,'0'));
 const result=releaseCrawlerFiles({origin,paths,familyPaths:{zip:paths}});
 const names=['sitemap-zip-001.xml','sitemap-zip-002.xml','sitemap-zip-003.xml'];
 const sizes=names.map(name=>(result[name].match(/<url>/g)||[]).length);
 assert.deepEqual(sizes,[25000,25000,1]);
 assert.equal((result['sitemap.xml'].match(/<sitemap>/g)||[]).length,3);
 for(const name of names)assert.ok(Buffer.byteLength(result[name])<50*1024*1024);
});
test('public sitemap rejects duplicate entries and incomplete family coverage',()=>{
 assert.throws(()=>releaseCrawlerFiles({origin,paths:['/','/'],familyPaths:{static:['/']}}));
 assert.throws(()=>releaseCrawlerFiles({origin,paths:['/','/zip/45240'],familyPaths:{static:['/']}}));
});
