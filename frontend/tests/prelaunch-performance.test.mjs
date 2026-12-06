import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('normal SSR deployment uses existing fingerprint-only header policy without changing routing',()=>{
 const s=source('scripts/install-static-hosting.mjs');
 const branch=s.slice(s.indexOf("if(process.env.FIN_STATIC_DELIVERY!=='1')"),s.indexOf("if(process.env.CONTEXT==='production')"));
 assert.match(branch,/routingRules\(\)/);
 assert.match(branch,/hashedAssetHeaders\(build\)/);
 assert.match(branch,/atomicWrite\(path.join\(build,'_headers'\),headers\)/);
});
test('homepage only deprioritizes secondary logos and preserves hero image priority',()=>{
 const h=source('src/pages/Home/Home.jsx'),mark=source('src/components/providers/ProviderMark.jsx'),hero=source('src/pages/Home/HomeHero.jsx');
 assert.equal((h.match(/size="hero" loading="lazy"/g)||[]).length,3);
 assert.match(mark,/loading=\{loading \|\| \(size === "hero" \? "eager" : "lazy"\)\}/);
 assert.match(hero,/fetchPriority="high"/);
 assert.match(hero,/loading="eager"/);
});
