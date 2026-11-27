#!/usr/bin/env node
import { COMMERCIAL_PATHS } from "../src/content/commercialLandingPages.mjs";
/**
 * One source-evidence publication ledger for ALL route families. This file owns
 * sitemap candidates, national prerender route input, and audit reason codes.
 * Pages import the same pure eligibility functions for their robots directive.
 * Public publication is blocked without full raw-shard and rendered-page QA.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { isZipIndexEligible, cityEligibility, stateEligibility, providerCityPublicationEligibility,
  providerStateEligibility, isConsumerProviderIndexEligible } from '../src/seo/indexEligibility.js';
import { buildApprovedComparisons } from '../src/content/comparisonSeo.mjs';
import { scopeSpectrumIndex, spectrumCityIsInSalesMarket } from '../src/content/territoryVisibility.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public','data');
const json=file=>JSON.parse(fs.readFileSync(path.join(data,file),'utf8'));
const output=path.join(data,'seo','release-manifest.json');
const rawMarketCount=fs.readdirSync(path.join(data,'markets')).filter(x=>/^\d{3}\.json$/.test(x)).length;
if(rawMarketCount!==918)throw new Error(`Complete website source required: raw market shards ${rawMarketCount}/918`);
const shardNames=fs.readdirSync(path.join(data,'editorial')).filter(x=>/^\d{3}\.json$/.test(x)).sort();
if(shardNames.length!==918) throw new Error(`Incomplete ZIP editorial shards: ${shardNames.length}/918`);
if(fs.readdirSync(path.join(data,'shopping-guidance')).filter(x=>/^\d{3}\.json$/.test(x)).length!==918)
  throw new Error('Incomplete shopping-guide shards');
const lookup=json('lookup/locations.json');
const knownZips=new Set(lookup.zips.map(x=>String(x.zip).padStart(5,'0')));
const approved={}, decisions={}, reasons={};
for(const family of ['static','zip','city','provider_city','provider','provider_state','comparison'])approved[family]=[];
const add=(family,route,eligible,reason,evidence=[])=>{
  if(decisions[route])throw new Error(`Duplicate route ${route}`);
  decisions[route]={family,decision:eligible?'INDEX_APPROVED_SOURCE':'HELD',reason,
    ...(evidence.length?{evidenceZips:evidence}: {})};
  if(eligible)approved[family].push(route);
  else reasons[`${family}:${reason}`]=(reasons[`${family}:${reason}`]||0)+1;
};
const candidateBase=json('provider-cities/seo-eligibility.json');
if(candidateBase.schema!=='fin.search-discovery.v1')throw new Error('Unknown local discovery schema');
let seen=0, rawValidated=0;
for(const file of shardNames){
  const e=json(`editorial/${file}`).pages;
  const shopping=json(`shopping-guidance/${file}`).markets;
  const rawShard=json(`markets/${file}`);
  if(rawShard.schema!=='signal.market-shard.v1.2')throw new Error(`Unknown market shard schema ${file}`);
  const raw=rawShard.markets;
  for(const [zip,decision] of Object.entries(e)){
    if(!knownZips.has(zip)||!zip.startsWith(file.slice(0,3)))throw new Error(`Invalid editorial ZIP ${zip}`);
    seen++;
    const intelligence=shopping[zip];
    if(!intelligence) throw new Error(`Missing shopping record for ${zip}`);
    const selected=decision.selected||[];
    const rawRecord=raw[zip];
    if(!rawRecord)throw new Error(`Missing raw market ${zip} in ${file}`);
    rawValidated++;
    if((rawRecord.network_data_status||'NONE')!==intelligence.data_status)
      throw new Error(`Raw/shopping status mismatch ${zip}`);
    if(decision.decision==='QUALITY_CANDIDATE' && !rawRecord.findings?.length)
      throw new Error(`Positive ZIP decision with no raw finding ${zip}`);
    const eligible=isZipIndexEligible({dataStatus:rawRecord.network_data_status,findings:rawRecord.findings},intelligence,decision);
    const reason=eligible?'direct_finding_with_editorial_decision':
      intelligence.data_status!=='DIRECT'?'context_only':
      decision.decision==='EDITORIAL_REVIEW'?'editorial_review':
      !selected.length?'no_approved_evidence':
      intelligence.index_candidate===false?'shopping_quality_hold':'editorial_quality_hold';
    add('zip',`/zip/${zip}`,eligible,reason,eligible?[zip]:[]);
  }
}
if(seen!==41730||knownZips.size!==seen||rawValidated!==seen)throw new Error(`FULL source ZIP ledger mismatch ${seen}/${rawValidated}/${knownZips.size}`);

const cityByState=new Map();
const cityResearchByState=new Map();
for(const route of candidateBase.cityPaths){
  const match=/^\/internet\/([a-z]{2})\/([a-z0-9-]+)$/.exec(route);
  if(!match)throw new Error('Invalid source city path '+route);
  const st=match[1].toUpperCase();
  if(!cityByState.has(st))cityByState.set(st,json(`overviews/cities_by_state/${st}.json`).cities);
  if(!cityResearchByState.has(st)){
    const file=path.join(data,'city-research',`${st}.json`);
    cityResearchByState.set(st,fs.existsSync(file)?json(`city-research/${st}.json`).cities:{});
  }
  const overview=cityByState.get(st)[match[2]];
  // Keep sitemap and page-level robots aligned. Both must read the same
  // evidence-linked city research, including ONE-ZIP / ONE-program cities.
  // This does NOT approve PENDING_RENDER_QA records for indexing.
  const research=cityResearchByState.get(st)[match[2]] || null;
  const programs=(overview?.cityFirstEditorial?.programIds||[]).map(id=>({id}));
  const assessment=cityEligibility(overview,research,programs);
  add('city',route,assessment.eligible,assessment.reason,assessment.evidenceZips||[]);
}
for(const st of Object.keys(json('provider-cities/manifest.json').by_state).sort()){
  const record=json(`overviews/states/${st}.json`);
  const assessment=stateEligibility(record);
  add('static',`/internet/${st.toLowerCase()}`,assessment.eligible,assessment.reason,assessment.evidenceZips||[]);
}
const cityProviderShards=new Map();
for(const route of candidateBase.providerCityPaths){
  const match=/^\/internet\/([a-z]{2})\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(route);
  if(!match)throw new Error('Invalid provider-city path '+route);
  const st=match[1].toUpperCase();
  if(!cityProviderShards.has(st))cityProviderShards.set(st,json(`provider-cities/${st}.json`).cities);
  const record=cityProviderShards.get(st)?.[match[2]]?.brands?.[match[3]];
  const assessment=providerCityPublicationEligibility(record);
  // The territory restriction is applied to source records and routes alike.
  const territory=match[3]!=='spectrum'||spectrumCityIsInSalesMarket(match[1],match[2]);
  add('provider_city',route,assessment.eligible&&territory,territory?assessment.reason:'outside_spectrum_sales_territory',
    assessment.eligible?(record.reported_zips||[]).slice(0,2):[]);
}

const brands=json('providers/consumer-brands.json').brands;
const index=scopeSpectrumIndex(json('providers/market-zip-index.json'));
const profiles={};
for(const [id,brand] of Object.entries(brands)){
  const ops=(brand.operator_ids||[]).filter(op=>index.providers[op]);
  profiles[id]={verifiedNetworkBrand:true,sourceOperatorIds:ops,
    marketZipCount:new Set(ops.flatMap(op=>index.providers[op].zips||[])).size};
  const eligible=isConsumerProviderIndexEligible(profiles[id]);
  add('provider',`/providers/${id}`,eligible,eligible?'mapped_consumer_brand_with_direct_footprint':'insufficient_verified_brand_coverage');
}
const providerStateManifest=json('provider-states/manifest.json');
if(providerStateManifest.schema!=='fin.provider-state-manifest.v1')throw new Error('Unexpected provider-state schema');
const providerStateShards=new Map();
for(const route of providerStateManifest.paths){
  const match=/^\/providers\/([a-z0-9-]+)\/([a-z]{2})$/.exec(route);
  if(!match)throw new Error('Invalid provider-state path '+route);
  const st=match[2].toUpperCase();
  if(!providerStateShards.has(st))providerStateShards.set(st,json(`provider-states/${st}.json`).providers);
  const record=providerStateShards.get(st)[match[1]];
  const assessment=providerStateEligibility(record,profiles[match[1]]);
  const territory=match[1]!=='spectrum'||match[2]==='oh';
  add('provider_state',route,assessment.eligible&&territory,territory?assessment.reason:'outside_spectrum_sales_territory',assessment.evidenceZips||[]);
}
const pairs=buildApprovedComparisons(brands,index);
for(const pair of pairs){
  add('comparison',`/compare/${pair.a}-vs-${pair.b}`,true,pair.evidenceReason);
}
const staticPages=['/','/find','/providers','/compare','/research','/technology','/moving','/lower-bill','/disconnected','/about','/how-it-works','/methodology','/contact','/privacy','/terms'];
for(const p of staticPages)add('static',p,true,'essential_site_route');
for(const p of COMMERCIAL_PATHS)add('static',p,false,'commercial_landing_pending_render_qa');
for(const tech of ['fiber','cable','fixed-wireless','dsl','satellite'])add('static',`/technology/${tech}`,true,'technology_reference_guide');
for(const article of json('research/index.json').articles)add('static',`/research/${article.slug}`,true,'sourced_research_guide');
for(const arr of Object.values(approved))arr.sort();
const approvedPaths=Object.values(approved).flat();
const unique=new Set(approvedPaths);
if(unique.size!==approvedPaths.length)throw new Error('Duplicate approved routes');
const counts=Object.fromEntries(Object.entries(approved).map(([key,list])=>[key,list.length]));
const releaseId='FIN_SEO_EVIDENCE_GATES_2026-11-22_V9_PASS8';
const hash=createHash('sha256').update(JSON.stringify({approved,decisions})).digest('hex');
const manifest={schema:'fin.seo-release-manifest.v2',releaseId,sourceRelease:index.source_release,
  status:'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA',sourceZips:seen,rawMarketShardCount:rawMarketCount,
  rawZipRowsValidated:rawValidated,rawMarketIntegrityComplete:rawMarketCount===918&&rawValidated===seen,
  counts,approvedTotal:approvedPaths.length,allZipsSearchable:knownZips.size,
  familyPaths:approved,approvedPaths,decisions,heldReasons:reasons,sourceDecisionHash:hash,
  publicPublicationAuthorized:false,notes:[
    'A source-approved route is not a published page or a Google indexation guarantee.',
    'All ZIP lookup records remain searchable, including held routes.',
    'Full raw-market/release-render parity remains a separate required gate.'
  ]};
const auditOnly=process.argv.includes("--audit-only");
if(!auditOnly){fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(manifest)+'\n');}
fs.mkdirSync(path.join(root,'reports'),{recursive:true});
const summary={schema:'fin.seo-publication-audit.v2',releaseId,sourceRelease:manifest.sourceRelease,
  publicationStatus:manifest.status,sourceDecisionHash:hash,
  totals:{sourceZips:seen,selectedZips:counts.zip,selectedCities:counts.city,
    selectedProviderCities:counts.provider_city,selectedProviderProfiles:counts.provider,
    selectedProviderStates:counts.provider_state,selectedComparisons:counts.comparison,
    allSelectedPaths:approvedPaths.length},pathsByFamily:counts,rawMarketShardCount:rawMarketCount,
  rawMarketIntegrityComplete:manifest.rawMarketIntegrityComplete,heldReasons:reasons,
  warning:'Source QA is not full raw-shard validation, HTML QA, published pages, or indexing by Google.'};
if(!auditOnly)fs.writeFileSync(path.join(root,'reports','SEO_PUBLICATION_AUDIT.json'),JSON.stringify(summary,null,2)+'\n');
if(!auditOnly)fs.writeFileSync(path.join(root,'reports','APPROVED_COMPARISON_PAGES.json'),JSON.stringify({schema:'fin.editorial-comparisons.v2',status:'source_approved_pending_render_qa',pairs},null,2)+'\n');
// This command creates the source-evidence release ledger only. The prerender
// command alone writes public XML, after every approved HTML route is verified.
if(process.env.REACT_APP_SEO_INDEX_MODE==='public')
  console.log('[publication] Source manifest ready; no XML until full prerender parity passes.');
console.log(JSON.stringify({releaseId,counts,approvedTotal:approvedPaths.length,rawMarketShardCount:rawMarketCount,sourceDecisionHash:hash},null,2));
