import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  rememberAddressDraft, rememberSelectedAddressDraft, getAddressDisplayDraft,
  getAddressDraft, forgetAddressDraft,
} from '../src/data/client/addressDraft.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=f=>fs.readFileSync(path.join(root,f),'utf8');

test('resolved full address is shown at the matching ZIP and prefills the request',()=>{
  forgetAddressDraft();
  assert.equal(rememberSelectedAddressDraft('123 Main St, Cincinnati, OH 45202',{kind:'address',zip:'45202'},1000),true);
  assert.equal(getAddressDisplayDraft('45202',1001),'123 Main St, Cincinnati, OH 45202');
  assert.deepEqual(getAddressDraft('45202',1001),{street:'123 Main St',city:'Cincinnati',state:'OH'});
  assert.equal(getAddressDisplayDraft('45240',1001),null);
  forgetAddressDraft();
});

test('common no-comma street addresses are recognized for results and order prefill',()=>{
  forgetAddressDraft();
  assert.equal(rememberSelectedAddressDraft('123 Main St Cincinnati OH 45202',{kind:'address',zip:'45202'},5000),true);
  assert.equal(getAddressDisplayDraft('45202',5001),'123 Main St Cincinnati OH 45202');
  assert.deepEqual(getAddressDraft('45202',5001),{street:'123 Main St',city:'Cincinnati',state:'OH'});
  forgetAddressDraft();
});

test('display address expires and successful request clears both saved values',()=>{
  forgetAddressDraft();
  assert.equal(rememberAddressDraft('123 Main St, Cincinnati, OH 45202','45202',5000),true);
  assert.equal(getAddressDisplayDraft('45202',5000+15*60*1000),null);
  forgetAddressDraft();
  assert.equal(getAddressDisplayDraft('45202',5001),null);
  assert.equal(getAddressDraft('45202',5001),null);
});

test('incorrect supplied ZIP is not presented at another destination ZIP',()=>{
  forgetAddressDraft();
  assert.equal(rememberSelectedAddressDraft('123 Main St, Cincinnati, OH 45202',{kind:'address',zip:'10001'},5000),false);
  assert.equal(getAddressDisplayDraft('10001',5001),null);
  assert.equal(getAddressDraft('10001',5001),null);
  forgetAddressDraft();
});

test('structured geocoder output is used without leaking details in route state',()=>{
  forgetAddressDraft();
  assert.equal(rememberSelectedAddressDraft('an address',{kind:'address',zip:'45202',structuredAddress:{street:'123 Main St',city:'Cincinnati',state:'OH',zip:'45202'}},5000),true);
  assert.equal(getAddressDisplayDraft('45202',5001),'123 Main St, Cincinnati, OH 45202');
  const search=source('src/components/search/LocationSearch.jsx');
  assert.match(search,/addressSearch:true, geographicLookupZip:s\.zip/);
  assert.match(search,/navigate\(destination, \{state:\(s\.kind === "address" \|\| fromAddressEntry\)/);
  assert.doesNotMatch(search,/navigate\([^\n]*rawAddress/);
  forgetAddressDraft();
});

test('customer-facing ZIP heading uses address only for a successful address search',()=>{
  const page=source('src/pages/Zip/ZipPage.jsx');
  const hero=source('src/pages/Zip/ZipHero.jsx');
  assert.match(page,/geographicLookupZip === zip/);
  assert.match(hero,/geographicLookup\?\.addressSearch \? getAddressDisplayDraft\(market\.zip\)/);
  assert.match(hero,/Internet Providers at \{searchedAddress\}/);
  assert.match(hero,/geographicLookup && !searchedAddress/);
  assert.match(hero,/Internet providers in \{market\.zip\}/);
  assert.match(hero,/market\.seo\.h1/);
  assert.match(page,/<Seo title=\{market\.seo\.title\}/); // ZIP SEO metadata stays location-specific and unchanged.
});

test('desktop ZIP shopping remains left and SIGNAL map remains right',()=>{
  const css=source('src/index.css');
  assert.match(css,/\.fin-results-shopping \{ order: unset; grid-column: 1; grid-row: 2;/);
  assert.match(css,/\.fin-results-map-column \{ order: unset; grid-column: 2; grid-row: 1 \/ span 2;/);
  const hero=source('src/pages/Zip/ZipHero.jsx');
  assert.match(hero,/data-testid="zip-map-column"/);
  assert.match(hero,/data-testid="zip-shopping-results"/);
});

test('Phase 2 provider directory remains sales-first and lists exactly 350 sourced names',()=>{
  const p=JSON.parse(source('public/data/providers/national-directory.json')).providers;
  assert.equal(p.length,350);
  const directory=source('src/pages/Provider/ProviderPages.jsx');
  assert.match(directory,/provider-directory-check-availability/);
  assert.match(directory,/provider-directory-featured/);
  assert.match(directory,/provider-directory-list/);
  assert.ok(directory.indexOf('provider-directory-featured')<directory.indexOf('provider-directory-all-providers'));
});


test('an address with an entered ZIP stays personalized when the geocoder is unavailable',()=>{
  const search=source('src/components/search/LocationSearch.jsx');
  assert.match(search,/result\.status === "address_needs_geocoder"/);
  assert.match(search,/const fromAddressEntry = Boolean\(resolvedAddress\.current && s\.zip\)/);
  assert.match(search,/\(s\.kind === "address" \|\| fromAddressEntry\)/);
});

test('explore map preserves an address lookup when moving to ZIP results',()=>{
  const explore=source('src/pages/Explore/ExplorePage.jsx');
  assert.match(explore,/addressSearch: s\.kind === "address" \|\| s\.addressSearch === true/);
  assert.match(explore,/state=\{focus\.addressSearch \? \{addressSearch:true, geographicLookupZip:focus\.zip\}/);
});


test('unstructured street search can appear in a matched results heading without speculative prefill',()=>{
  forgetAddressDraft();
  assert.equal(rememberSelectedAddressDraft('123 Main Bldg Cincinnati OH 45202',{kind:'address',zip:'45202'},5000),false);
  assert.equal(getAddressDisplayDraft('45202',5001),'123 Main Bldg Cincinnati OH 45202');
  assert.equal(getAddressDraft('45202',5001),null);
  forgetAddressDraft();
});
