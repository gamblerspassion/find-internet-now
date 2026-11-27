import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {logoDevImage,providerLogoSources,normalizeLogoBrand,safeDomain,logoDevEnabled} from '../src/data/providers/logoDev.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const token='pk_testPublicToken123456789';
test('logo.dev links use publishable CDN key, WebP, 404 fallback',()=>{
 const url=logoDevImage({name:'Great Plains Wireless',token});
 assert.ok(url.startsWith('https://img.logo.dev/name/Great%20Plains%20Wireless?'));
 assert.match(url, /token=pk_testPublicToken123456789/);
 assert.match(url, /fallback=404/);
 assert.match(url, /format=webp/);
 assert.equal(url.includes('sk_'), false);
});
test('known brand name resolves domain and does not require secret API',()=>{
 assert.match(logoDevImage({name:'Breezeline',token}),/img\.logo\.dev\/breezeline\.com\?/);
 assert.match(logoDevImage({id:'spectrum',name:'Spectrum',token}),/img\.logo\.dev\/spectrum\.com\?/);
 assert.equal(logoDevEnabled('sk_doNotUseOnWebsite'),false);
});
test('logos prioritize existing local assets above remote lookups',()=>{
 const urls=providerLogoSources({id:'xfinity',name:'Xfinity',logoUrl:'/provider-logos/xfinity-logo.webp'},'',token);
 assert.equal(urls.length,2);assert.equal(urls[0],'/provider-logos/xfinity-logo.webp');
 assert.match(urls[1],/xfinity\.com/);
});
test('missing publishable key leaves original assets or initials',()=>{
 assert.deepEqual(providerLogoSources({id:'123',name:'Valley Broadband',logoUrl:null},'', ''),[]);
 assert.deepEqual(providerLogoSources({id:'123',name:'Valley Broadband',logoUrl:'/existing.webp'},'', ''),['/existing.webp']);
});
test('invalid domains, unnamed names do not generate arbitrary logo links',()=>{
 assert.equal(safeDomain('https://example.com/help'),'example.com');
 assert.equal(safeDomain('not-a-domain'), '');
 assert.equal(logoDevImage({name:'Unknown',token}), '');
 assert.equal(normalizeLogoBrand('   MY    ISP  '),'my isp');
});
test('existing national registry untouched, 14 consumer brands and original local logos preserved',()=>{
 const registry=JSON.parse(fs.readFileSync(path.join(root,'public/data/providers/registry.json'))).providers;
 const brands=JSON.parse(fs.readFileSync(path.join(root,'public/data/providers/consumer-brands.json'))).brands;
 assert.ok(Object.keys(registry).length>=2700);assert.equal(Object.keys(brands).length,14);
 assert.ok(Object.values(registry).filter(x=>x.logo_url).length>=50);
});
test('free-tier attribution is visible in the existing footer',()=>{
 const footer=fs.readFileSync(path.join(root,'src/components/layout/SiteFooter.jsx'),'utf8');
 assert.match(footer, /https:\/\/logo\.dev/);assert.match(footer,/Logos provided by Logo\.dev/);
});
test('no Logo.dev secret key used in source or examples',()=>{
 const src=fs.readFileSync(path.join(root,'src/data/providers/logoDev.mjs'),'utf8');
 const env=fs.readFileSync(path.join(root,'.env.example'),'utf8');
 assert.equal(/sk_[A-Za-z0-9_-]{16,}/.test(src+env),false);
 assert.match(src,/REACT_APP_LOGO_DEV_PUBLISHABLE_KEY/);
});
