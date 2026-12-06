/** Build Output API v3; never creates a Vercel deployment. */
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
assert.equal(process.env.FIN_VERCEL_READONLY_BENCHMARK,'1','Explicit read-only benchmark flag required');
assert.notEqual(process.env.VERCEL_ENV,'production','Production deploy forbidden');
assert.equal(process.env.REACT_APP_SEO_INDEX_MODE,'staging','Indexing must remain disabled');
const build=path.join(root,'frontend/build'),out=path.join(root,'.vercel/output'),staticDir=path.join(out,'static'),func=path.join(out,'functions/api/fin-readonly.func');
assert.match(fs.readFileSync(path.join(build,'robots.txt'),'utf8'),/Disallow: \/(?:\n|$)/);
assert.ok(!fs.existsSync(path.join(build,'data')));
assert.ok(!fs.readdirSync(build).some(f=>/^sitemap.*\.xml$/.test(f)));
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(staticDir,{recursive:true});fs.mkdirSync(func,{recursive:true});
for(const f of fs.readdirSync(build)){
 if(['index.html','_headers','_redirects'].includes(f))continue;
 fs.cpSync(path.join(build,f),path.join(staticDir,f),{recursive:true});
}
fs.copyFileSync(path.join(root,'netlify/functions/fin-render.js'),path.join(func,'fin-render.js'));
fs.copyFileSync(path.join(root,'audit/vercel-readonly-adapter.cjs'),path.join(func,'serve.js'));
fs.writeFileSync(path.join(func,'package.json'),JSON.stringify({type:'commonjs'}));
fs.writeFileSync(path.join(func,'.vc-config.json'),JSON.stringify({runtime:'nodejs22.x',handler:'serve.js',launcherType:'Nodejs',shouldAddHelpers:false,maxDuration:30},null,2));
const routes=[{src:'^/.*$',headers:{'X-Robots-Tag':'noindex, nofollow'},continue:true}];
const entries=fs.readFileSync(path.join(build,'_headers'),'utf8').split('\n').filter(x=>x.trim());
assert.equal(entries.length%2,0);
const escape=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
for(let i=0;i<entries.length;i+=2){
 const p=entries[i];assert.match(p,/^\/static\/.*\.[a-f0-9]{8,}(?:\.chunk)?\.(?:js|css|woff2?|png|webp|jpg|svg)$/);assert.equal(entries[i+1],'  Cache-Control: public, max-age=31536000, immutable');
 assert.ok(fs.existsSync(path.join(staticDir,p.slice(1))));
 routes.push({src:'^'+escape(p)+'$',headers:{'Cache-Control':'public, max-age=31536000, immutable'},continue:true});
}
routes.push({handle:'filesystem'},{src:'^/(.*)$',dest:'/api/fin-readonly?__fin_path=/$1'});
fs.writeFileSync(path.join(out,'config.json'),JSON.stringify({version:3,routes},null,2));
assert.ok(!fs.existsSync(path.join(staticDir,'index.html')));
console.log(JSON.stringify({readOnly:true,staticCacheRules:entries.length/2,functionBytes:fs.statSync(path.join(func,'fin-render.js')).size,output:'.vercel/output'}));
