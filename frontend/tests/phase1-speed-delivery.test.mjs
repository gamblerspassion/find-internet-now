import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createHash} from 'node:crypto';import {hashedAssetHeaders,routingRules} from '../scripts/static-hosting-lib.mjs';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
test('fingerprinted-only cache entries exclude HTML, data and unversioned images',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fin-cache-'));
 try{for(const p of ['static/js/main.12345678.js','static/fonts/fin-font.1234567890abcdef.woff2','static/fonts/fin-fonts.1234567890abcdef.css','static/img/unversioned.png','index.html','data/example.json']){fs.mkdirSync(path.dirname(path.join(dir,p)),{recursive:true});fs.writeFileSync(path.join(dir,p),'x');}
 const h=hashedAssetHeaders(dir).trim().split(/\n+/).filter(x=>x.trim());assert.equal(h.length,6);assert.equal(h.filter(x=>x.startsWith('/')).length,3);assert.ok(h.filter(x=>x.startsWith('  ')).every(x=>x==='  Cache-Control: public, max-age=31536000, immutable'));assert.doesNotMatch(h.join('\n'),/index\.html|data\/|unversioned/);
 assert.match(routingRules(),/\/api\/order-request \/\.netlify\/functions\/order-request 200!/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('exact original font families, content hashes and licenses are preserved locally',()=>{
 const manifest=JSON.parse(read('public/font-licenses/manifest.json'));
 const sha=b=>createHash('sha256').update(b).digest('hex');
 const css=read('public'+manifest.stylesheet),shell=read('public/index.html');
 assert.equal(sha(css),manifest.stylesheetSha256);
 assert.deepEqual([...new Set([...css.matchAll(/font-family:\s*'([^']+)'/g)].map(m=>m[1]))].sort(),['Bricolage Grotesque','Instrument Sans','JetBrains Mono']);
 assert.doesNotMatch(css,/https?:\/\/|@import/);assert.doesNotMatch(shell,/fonts\.googleapis\.com|fonts\.gstatic\.com|posthog|ap\.emergent\.sh/i);assert.ok(shell.includes(manifest.stylesheet));
 for(const item of manifest.fonts){const b=fs.readFileSync(new URL('public'+item.path,root));assert.equal(sha(b),item.sha256);assert.equal(b.subarray(0,4).toString(),'wOF2');assert.ok(css.includes(item.path));assert.ok(item.path.includes(item.sha256.slice(0,16)));}
 for(const fam of ['bricolagegrotesque','instrumentsans','jetbrainsmono'])assert.match(read('public/font-licenses/'+fam+'-OFL.txt'),/SIL OPEN FONT LICENSE/);
});
test('only below-hero homepage provider logos are deferred; hero preload remains intact',()=>{
 const home=read('src/pages/Home/Home.jsx'),hero=read('src/pages/Home/HomeHero.jsx');assert.equal((home.match(/size="hero" loading="lazy"/g)||[]).length,3);assert.match(hero,/fetchPriority="high"/);assert.match(hero,/loading="eager"/);assert.match(read('src/components/providers/ProviderMark.jsx'),/loading \|\| \(size === "hero" \? "eager" : "lazy"\)/);
});
