#!/usr/bin/env node
/** National, multi-family shopper readiness audit; no build, publication, or page-count optimization. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isZipIndexEligible } from '../src/seo/indexEligibility.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const data='public/data/';
const lookup=read(data+'lookup/locations.json').zips;
const brands=read(data+'providers/consumer-brands.json').brands;
const seo=read(data+'provider-cities/seo-eligibility.json');
const catalog=read('src/data/commercial/partnerCatalog.json');
const brandIds=new Set(Object.keys(brands));
const programs=catalog.programs||[];
const providerStates=read(data+'provider-states/manifest.json');
const paths={zip:new Set(),city:new Set(seo.cityPaths),provider_city:new Set(seo.providerCityPaths),provider_state:new Set(providerStates.paths),state:new Set(),provider:new Set()};
const issueCounts={};const samples={};
function issue(code,detail){issueCounts[code]=(issueCounts[code]||0)+1;if((samples[code]||[]).length<12)(samples[code]||=[]).push(detail)}
const zipIndex=new Set(lookup.map(x=>String(x.zip).padStart(5,'0')));
if(zipIndex.size!==lookup.length)issue('DUPLICATE_ZIP_REGISTRY',{size:zipIndex.size,rows:lookup.length});
let markets=0, direct=0, context=0, missingEditorial=0, speedZips=0;
for(const f of fs.readdirSync(path.join(root,data+'markets')).filter(x=>/^\d{3}\.json$/.test(x))){
 const market=read(data+'markets/'+f);const ed=read(data+'editorial/'+f);const shopping=read(data+'shopping-guidance/'+f);
 for(const [zip,m] of Object.entries(market.markets||{})){
  markets++;if(!zipIndex.has(zip))issue('MARKET_NOT_IN_ZIP_LOOKUP',zip);
  if((m.speed_summary||[]).length)speedZips++;
  if(m.network_data_status==='DIRECT')direct++;else context++;
  if(!ed.pages?.[zip]){missingEditorial++;issue('MISSING_EDITORIAL_DECISION',zip)}
  if(isZipIndexEligible({dataStatus:m.network_data_status,findings:m.findings},shopping.markets?.[zip],ed.pages?.[zip]))paths.zip.add('/zip/'+zip);
 }
}
const manifest=read(data+'provider-cities/manifest.json');
for(const s of Object.keys(manifest.by_state||{}))paths.state.add('/internet/'+s.toLowerCase());
for(const b of brandIds)paths.provider.add('/providers/'+b);
for(const p of paths.provider_state){const m=p.match(/^\/providers\/([a-z0-9-]+)\/([a-z]{2})$/);if(!m||!brandIds.has(m[1])||!paths.state.has('/internet/'+m[2]))issue('BAD_PROVIDER_STATE_OWNER',p)}
for(const p of paths.provider_city){const m=p.match(/^\/internet\/([a-z]{2})\/([^/]+)\/([^/]+)$/);if(!m){issue('BAD_PROVIDER_CITY_ROUTE',p);continue}if(!brandIds.has(m[3]))issue('UNKNOWN_PROVIDER_CITY_BRAND',p);if(!paths.city.has('/internet/'+m[1]+'/'+m[2]))issue('PROVIDER_CITY_WITHOUT_CITY_OWNER',p)}
for(const p of paths.city){const m=p.match(/^\/internet\/([a-z]{2})\/([^/]+)$/);if(!m)issue('BAD_CITY_ROUTE',p);else if(!paths.state.has('/internet/'+m[1]))issue('CITY_WITHOUT_STATE',p)}
for(const p of programs){if(!brandIds.has(p.brandId))issue('PARTNER_WITHOUT_CONSUMER_BRAND',{program:p.id,brandId:p.brandId});if((p.priceExamples||[]).some(x=>x.status!=='historical_price_example_not_orderable'))issue('UNVERIFIED_PRICE_STATUS',p.id)}
const verifiedCheckout=programs.filter(p=>p.checkout?.href&&p.checkout.type==='tracked_provider_handoff').map(p=>p.id);
const requestOnly=programs.filter(p=>!p.checkout?.href).map(p=>p.id);
const sourceAudit=read('reports/SEO_PUBLICATION_AUDIT.json');
const reported=sourceAudit.totals?.allSelectedPaths;
const ownerPath=`reports/content-engine/PAGE_INTENT_OWNERS_ALL_${reported}.csv`;
const ownerRows=fs.existsSync(path.join(root,ownerPath))?fs.readFileSync(path.join(root,ownerPath),'utf8').split(/\r?\n/).length-2:null;
const report={schema:'fin.national-shopping-readiness.v1',source:'Current integrated 56-jurisdiction V11 + original Drive research source',scope:'national page families, provider identity, commerce completeness, source consistency',counts:{lookupZips:lookup.length,marketZips:markets,directMarketZips:direct,contextMarketZips:context,sourceSpeedEnrichedZips:speedZips,zipSeoCandidates:paths.zip.size,providerStateSeoCandidates:paths.provider_state.size,consumerBrands:brandIds.size,providerPrograms:programs.length,providerProgramsWithTrackedHandoff:verifiedCheckout.length,providerProgramsWithoutCheckout:requestOnly.length,cityRoutes:paths.city.size,providerCityRoutes:paths.provider_city.size,stateRoutes:paths.state.size,providerProfiles:paths.provider.size,editorialMissing:missingEditorial,sourceSeoCandidates:reported,ownerCsvRows:ownerRows},verifiedCheckout,requestOnly,issues:issueCounts,issueSamples:samples,criticalProductGaps:['No current address-quoted retail price feed verified for the listed partner programs','No verified checkout for most partner programs; online request is not a completed carrier order','Source-only SEO candidate count is not a rendered/browser-validated page count','Review market and retail brand mapping before treating FCC operators as shop choices'],publication:'not approved',built:false};
const dest=path.join(root,'reports','NATIONAL_SHOPPING_READINESS_AUDIT.json');fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
if(lookup.length!==41730||markets!==41730||missingEditorial||speedZips!==32851||paths.zip.size!==sourceAudit.totals.selectedZips||paths.provider_state.size!==sourceAudit.totals.selectedProviderStates||ownerRows!==reported||issueCounts.UNKNOWN_PROVIDER_CITY_BRAND||issueCounts.BAD_CITY_ROUTE||issueCounts.BAD_PROVIDER_STATE_OWNER)process.exitCode=1;
