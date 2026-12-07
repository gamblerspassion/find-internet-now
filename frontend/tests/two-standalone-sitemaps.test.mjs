import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {releaseCrawlerFiles} from '../scripts/publication-release.mjs';

test('full public route inventory ships exactly two standalone sitemaps, no index',()=>{
 const locked=JSON.parse(fs.readFileSync('public/data/seo/locked-city-first-manifest.json','utf8'));
 const paths=expansionPublicationPlan(locked).candidatePaths;
 const origin='https://findinternetnow.com';
 const files=releaseCrawlerFiles({origin,paths});
 assert.equal(paths.length,55917);
 assert.deepEqual(Object.keys(files).filter(k=>k.endsWith('.xml')),['sitemap-1.xml','sitemap-2.xml']);
 assert.equal(Object.hasOwn(files,'sitemap.xml'),false);
 const count=xml=>[...xml.matchAll(/<url>/g)].length;
 assert.equal(count(files['sitemap-1.xml']),28000);
 assert.equal(count(files['sitemap-2.xml']),27917);
 const listed=['sitemap-1.xml','sitemap-2.xml'].flatMap(name=>[...files[name].matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>new URL(x[1]).pathname));
 assert.deepEqual(listed,paths);
 assert.equal(new Set(listed).size,paths.length);
 assert.deepEqual(files['robots.txt'].match(/^Sitemap: .*$/gm),[
  'Sitemap: https://findinternetnow.com/sitemap-1.xml',
  'Sitemap: https://findinternetnow.com/sitemap-2.xml'
 ]);
 for(const name of ['sitemap-1.xml','sitemap-2.xml']){
  assert.match(files[name],/<urlset\s/);
  assert.ok(Buffer.byteLength(files[name],'utf8')<=50*1024*1024);
 }
});
