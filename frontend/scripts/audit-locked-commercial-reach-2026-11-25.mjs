import fs from 'node:fs';
import path from 'node:path';
import { getProgramByName, getProgramById } from '../src/data/commercial/partnerCatalog.mjs';
import { mergeZipCommercialCandidates, mergeCityCommercialEvidence, commercialTechnology } from '../src/data/commercial/allSpeedMarketPolicy.mjs';
import { selectCityPartnerPrograms } from '../src/content/cityPartnerPrograms.mjs';
import { spectrumZipIsInSalesMarket,spectrumCityIsInSalesMarket,scopePartnerCityEvidence } from '../src/content/territoryVisibility.mjs';
const D=path.resolve(import.meta.dirname,'../public/data');
const output=process.argv[2]||path.resolve(import.meta.dirname,'../release-evidence/reconstruction-2026-11-25');fs.mkdirSync(output,{recursive:true});
const read=p=>fs.existsSync(path.join(D,p))?JSON.parse(fs.readFileSync(path.join(D,p),'utf8')):null;
const files=p=>fs.existsSync(path.join(D,p))?fs.readdirSync(path.join(D,p)).filter(n=>n.endsWith('.json')):[];
const plan=read('seo/locked-city-first-manifest.json');
const locked=plan.familyPaths.city;
const lookup=read('lookup/locations.json');const zipLookup=new Map(lookup.zips.map(x=>[x.zip,x]));
const zipData=new Map();
for(const f of new Set([...files('commercial-candidates'),...files('commercial/all-speed/zip')])) {
 const base=read('commercial-candidates/'+f)?.markets||{}, delta=read('commercial/all-speed/zip/'+f)?.markets||{};
 for(const z of new Set([...Object.keys(base),...Object.keys(delta)])){
  const st=base[z]?.state||delta[z]?.state||zipLookup.get(z)?.state||'';
  const rows=mergeZipCommercialCandidates(base[z]?.candidates||[],delta[z],st).filter(x=>x.provider!=='Spectrum'||spectrumZipIsInSalesMarket(z));
  zipData.set(z,{state:st,rows});
 }
}
const perState=new Map();const dataFor=st=>{if(!perState.has(st))perState.set(st,{base:read(`overviews/cities_by_state/${st}.json`)?.cities||{},guide:read(`phase2-census-guides/${st}.json`)?.cities||{},added:read(`phase2-additional-guides/${st}.json`)?.cities||{},old:read(`commercial/partner-city-by-state/${st}.json`)||{},delta:read(`commercial/all-speed/city/${st}.json`)?.cities||{}});return perState.get(st)};
const wired=t=>['fiber','cable','dsl'].includes(t);
const rows=[], provider=new Map(),review=new Set(),zipUnion=new Set(),wiredZipUnion=new Set(), reconciled=new Map();
for(const url of locked){
 const [,,state,slug]=url.split('/'), st=state.toUpperCase(),d=dataFor(st),g=d.guide[slug]||d.added[slug];
 const isDraft=g?.newOverview===true,overview=isDraft?g.overview:d.base[slug]||g?.overview;
 const zips=[...new Set((overview?.zips||[]).map(z=>String(typeof z==='string'?z:z.zip)).filter(z=>/^\d{5}$/.test(z)&&zipLookup.has(z)))].sort();
 const candidates=new Map(), byBrand={};
 for(const z of zips){zipUnion.add(z);for(const c of zipData.get(z)?.rows||[]){if(zipData.get(z).state!==st)continue;
  if(c.provider==='Spectrum'&&!spectrumCityIsInSalesMarket(st,slug))continue;
  const p=getProgramByName(c.provider);if(!p)continue;
  if(c.status==='territory_review_required') review.add(`${url}|${p.id}`);
  const tech=commercialTechnology(c.technology);
  if(!tech) continue;
  const group=byBrand[p.brandId] ||= [];
  let item=group.find(r=>r.programId===p.id&&r.technology===tech&&r.rank===c.rank&&r.status===c.status);
  if(!item){item={programId:p.id,brandId:p.brandId,technology:tech,rank:c.rank,status:c.status,zips:[],candidateBasis:'ASSOCIATED_ZIP_COMMERCIAL_CANDIDATE_ONLY'};group.push(item)}
  item.zips.push(z);
  if(c.status==='territory_review_required') continue;
  const t=commercialTechnology(c.technology);const v=candidates.get(p.id)||{tech:new Set(),zips:new Set()};v.tech.add(t);v.zips.add(z);candidates.set(p.id,v);if(wired(t))wiredZipUnion.add(z);
 }}
 const old=d.old.cities?.[slug]||d.old.candidateOnlyCities?.[slug]||{};
 if(!reconciled.has(st))reconciled.set(st,{});
 if(!isDraft)reconciled.get(st)[slug]=byBrand;
 const sourcePrograms=isDraft?[]:selectCityPartnerPrograms(scopePartnerCityEvidence(byBrand,st,slug),zips,st);
 const anyWired=[...candidates.values()].some(v=>[...v.tech].some(wired));
 const nonSat=[...candidates.values()].some(v=>[...v.tech].some(t=>t!=='satellite'&&t));
 const dsl=[...candidates.values()].some(v=>v.tech.has('dsl'));
 const status=!overview?'MISSING_OVERVIEW':!zips.length?'NO_ASSOCIATED_ZIPS':isDraft?'DRAFT_ADDRESS_REQUEST_ONLY':'CURRENT_CITY_OVERVIEW';
 for(const [id,v] of candidates){const p=provider.get(id)||{cities:0,wiredCities:0,dslCities:0,zips:new Set(),draftCities:0};p.cities++;if([...v.tech].some(wired))p.wiredCities++;if(v.tech.has('dsl'))p.dslCities++;if(isDraft)p.draftCities++;for(const z of v.zips)p.zips.add(z);provider.set(id,p);}
 rows.push({url,state:st,city:overview?.city||g?.name||slug,source_status:status,zip_count:zips.length,zips:zips.join('|'),candidate_programs:[...candidates.keys()].sort().join('|'),wired_candidate:Number(anyWired),non_satellite_candidate:Number(nonSat),dsl_candidate:Number(dsl),featured_programs:sourcePrograms.map(p=>p.id).join('|'),featured_wired:Number(sourcePrograms.some(p=>wired(p.technology))),feature_gate:isDraft?'REQUEST_ONLY':'EXISTING_SCOPE',coverage_basis:'Associated ZIP candidates; not address qualification'});
}
const csv=(p,rs)=>{const keys=Object.keys(rs[0]),esc=v=>'"'+String(v??'').replaceAll('"','""')+'"';fs.writeFileSync(path.join(output,p),keys.join(',')+'\n'+rs.map(r=>keys.map(k=>esc(r[k])).join(',')).join('\n')+'\n')};
csv('FIN_LOCKED_28698_CITY_COMMERCIAL_REACH.csv',rows);
const prs=[...provider].map(([id,p])=>({program:id,provider:getProgramById(id)?.name,candidate_cities:p.cities,wired_cities:p.wiredCities,dsl_cities:p.dslCities,draft_address_request_only_cities:p.draftCities,unique_associated_zips:p.zips.size})).sort((a,b)=>b.candidate_cities-a.candidate_cities);csv('FIN_LOCKED_PROVIDER_COMMERCIAL_REACH.csv',prs);
const qa={locked_city_count:locked.length,processed:rows.length,unique_routes:new Set(rows.map(r=>r.url)).size,unique_associated_zips:zipUnion.size,candidate_wired_zip_count:wiredZipUnion.size,city_candidates:rows.filter(r=>r.candidate_programs).length,wired_candidate_cities:rows.filter(r=>r.wired_candidate).length,non_satellite_candidate_cities:rows.filter(r=>r.non_satellite_candidate).length,dsl_candidate_cities:rows.filter(r=>r.dsl_candidate).length,featured_candidate_cities:rows.filter(r=>r.featured_programs).length,featured_wired_cities:rows.filter(r=>r.featured_wired).length,draft_request_only_count:rows.filter(r=>r.feature_gate==='REQUEST_ONLY').length,draft_wired_candidate_count:rows.filter(r=>r.feature_gate==='REQUEST_ONLY'&&r.wired_candidate).length,no_zip_count:rows.filter(r=>!r.zip_count).length,missing_overview:rows.filter(r=>r.source_status==='MISSING_OVERVIEW').map(r=>r.url),territory_review_city_program_pairs:review.size,source_publication_status:plan.status,public_authorized:plan.publicPublicationAuthorized,qualification:'candidate screening across associated ZIPs only; current sales channel and household reach not verified; draft pages remain request-only',provider:prs};
if(process.argv.includes('--write-city-overlay'))for(const [st,cities] of reconciled){fs.writeFileSync(path.join(D,`commercial/all-speed/city/${st}.json`),JSON.stringify({schema:'fin-all-speed-city-overlay-v1',state:st,completeCityReplacement:true,cities})+'\n')}
fs.writeFileSync(path.join(output,'FIN_LOCKED_CITY_COMMERCIAL_REACH_QA.json'),JSON.stringify(qa,null,2)+'\n');console.log(JSON.stringify(qa,null,2));
