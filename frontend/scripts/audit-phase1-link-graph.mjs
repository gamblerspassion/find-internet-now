import fs from 'node:fs';
import path from 'node:path';
import {productionPublicationPlan} from './production-publication-plan.mjs';
import {PRIMARY_NAV} from '../src/content/primaryNavigation.mjs';
import {DISCOVERY_SOURCE_PATHS,discoveryLinks} from '../src/content/discoveryLinks.mjs';
import {isNamedLocalityLabel} from '../src/content/namedLocalityLabel.mjs';
import {directoryParentSlugs,canonicalLocalParent} from '../src/seo/localParentAliases.mjs';
import {VERIFIED_GEOGRAPHIC_ALTERNATES} from '../src/seo/verifiedGeographicAlternates.mjs';
import {LOCAL_TOPICS,exactTechnologyPrograms,localShoppingEvidence,localTopicEvidence,localGuideReady} from '../src/content/localShoppingSeo.mjs';
import {readLocalShoppingIndex} from '../src/content/localShoppingIndex.mjs';
import {canonicalCensusGuideRoute} from '../src/content/censusGuideAliases.mjs';
const root=path.resolve(import.meta.dirname,'..'),data=path.join(root,'public/data');
const read=p=>{const f=path.join(data,p);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};
const plan=productionPublicationPlan(root),allowed=new Set(plan.candidatePaths);
const family=new Map(Object.entries(plan.familyPaths).flatMap(([k,rows])=>rows.map(p=>[p,k])));
const states=[...new Set(plan.familyPaths.city.map(p=>p.split('/')[2].toUpperCase()))].sort();
const towns=JSON.parse(fs.readFileSync(path.join(root,'src/seo/independent-town-route-map.json'),'utf8'));
const replacements=JSON.parse(fs.readFileSync(path.join(root,'src/seo/reconciled-town-directory-links.json'),'utf8'));
const usedReplacements=new Set(),fullRecordsCache=new Map();
const fullRecord=(route)=>{const [,,st,city,,slug]=route.split('/'),state=st.toUpperCase(),k=state+'/'+city;if(!fullRecordsCache.has(k))fullRecordsCache.set(k,[read('named-local-areas/by-city/'+k+'.json'),read('phase3-neighborhoods/by-city/'+k+'.json')]);const [a,b]=fullRecordsCache.get(k);return a?.areas?.[slug]||b?.areas?.[slug]?.draft;};
for(const [from,to] of Object.entries(replacements)){if(allowed.has(from)||!allowed.has(to)||family.get(to)!=='city'||towns[from]||from.split('/')[2]!==to.split('/')[2])throw Error('Invalid canonical directory replacement: '+from);}
const committedSupplement=JSON.parse(fs.readFileSync(path.join(root,'src/content/stateCityDirectorySupplement.json'),'utf8'));
const cityFix={},stateRows=[],missingSources=[],neighborhoodTargets=new Set(),neighborhoodOutside=new Set(),providerParentMissing=[],outsideState=[],neighborhoodOutsideSources=new Map(),providerHierarchy=[],outsideIdentity=new Map();
const edges=new Map(),outside=new Map();
const edge=(from,to,kind)=>{if(from===to)return;if(!allowed.has(from)||!allowed.has(to)){if(!outside.has(kind))outside.set(kind,new Set());outside.get(kind).add(from+' -> '+to);return;}if(!edges.has(from))edges.set(from,new Map());edges.get(from).set(to,kind);};
for(const p of plan.candidatePaths)for(const g of PRIMARY_NAV)for(const l of g.links)edge(p,l.to,'global_navigation');
for(const p of DISCOVERY_SOURCE_PATHS)for(const l of discoveryLinks(p))edge(p,l.to,'contextual_discovery');
for(const st of states){
 const state='/internet/'+st.toLowerCase(),expected=plan.familyPaths.city.filter(p=>p.startsWith(state+'/')),d=read('national-city-first/state-city-directories/'+st+'.json');
 const rows=new Map([...(committedSupplement[st]||[]),...(d?.cities||[]),...(d?.phase2DraftCities||[]),...(d?.phase2AdditionalDraftCities||[])].map(r=>[r.url,r]));
 const missing=expected.filter(p=>!rows.has(p)),extra=[...rows.keys()].filter(p=>!allowed.has(p));
 const overview=read('overviews/cities_by_state/'+st+'.json')?.cities||{},census=read('phase2-census-guides/'+st+'.json')?.cities||{},additional=read('phase2-additional-guides/'+st+'.json')?.cities||{};
 for(const url of missing){
  const slug=url.split('/')[3],guide=additional[slug]||census[slug],o=guide?.newOverview?guide.overview:overview[slug];
  const name=o?.city||guide?.name;
  if(!name||!o){missingSources.push(url);continue;}
  const row={slug,name,url,residentialZipCount:Array.isArray(o.zips)?o.zips.length:0,connectionFocus:'COMPETITIVE_OR_GENERAL'};
  (cityFix[st]??=[]).push(row);
 }
 stateRows.push({state:st,canonical:expected.length,linked:expected.length-missing.length,missing:missing.length,extra:extra.length});
 outsideState.push(...extra);
 for(const url of rows.keys())edge(state,url,'state_directory');
 edge('/explore',state,'state_directory');
 const a=read('named-local-areas/state-city-index/'+st+'.json'),b=read('phase3-neighborhoods/state-city-index/'+st+'.json');
 const guideIdentity=new Map(),guideSource=new Map();
 for(const [slug,g] of [...Object.entries(census),...Object.entries(additional)]){const dest=canonicalCensusGuideRoute(state+'/'+slug);if(!allowed.has(dest))continue;if(g.geoid){const set=guideIdentity.get(String(g.geoid))||new Set();set.add(dest);guideIdentity.set(String(g.geoid),set);}if(g.sourceDraftUrl){const set=guideSource.get(g.sourceDraftUrl)||new Set();set.add(dest);guideSource.set(g.sourceDraftUrl,set);}}
 for(const city of expected){
  const slug=city.split('/')[3],all=x=>directoryParentSlugs(st,slug).flatMap(s=>x?.cities?.[s]||[]);
  const entries=[...new Map([...all(b),...all(a)].map(r=>[r.url,r])).values()].filter(r=>isNamedLocalityLabel(r.name));
  for(const row of entries){const originalDest=towns[row.url]||row.url;let dest=originalDest;if(!allowed.has(originalDest)){
   const choices=new Map();const add=(p,reason)=>{if(typeof p==='string'&&p!==city&&allowed.has(p)){const reasons=choices.get(p)||new Set();reasons.add(reason);choices.set(p,reasons);}};
   add(VERIFIED_GEOGRAPHIC_ALTERNATES[row.url],'verified_alternate');
   if(row.phase1SeparateCensusPlace){for(const p of guideSource.get(row.url)||[])add(p,'exact_source_draft_url');if(row.phase1CensusPlace2025Geoid)for(const p of guideIdentity.get(String(row.phase1CensusPlace2025Geoid))||[])add(p,'exact_census_geoid');add(canonicalCensusGuideRoute(row.phase1AlternateCityRoute),'explicit_alternate_city_route');}
   if(replacements[originalDest]){const proposed=replacements[originalDest];const id=fullRecord(originalDest)?.phase1Identity||{},geoids=[...new Set((id.census2025OutlineConfirmedPlaceIds||[]).map(String))];const exact=geoids.length===1?[...(guideIdentity.get(geoids[0])||[])].filter(p=>family.get(p)==='city'&&p!==city):[];const fullMatch=exact.length===1&&exact[0]===proposed;
   if(!row.phase1SeparateCensusPlace||(!fullMatch&&(choices.size!==1||!choices.has(proposed))))throw Error('Directory replacement no longer uniquely source-verified: '+originalDest);dest=proposed;usedReplacements.add(originalDest);}else{neighborhoodOutside.add(dest);const origins=neighborhoodOutsideSources.get(dest)||new Set();origins.add(city);neighborhoodOutsideSources.set(dest,origins);outsideIdentity.set(dest,{name:row.name,separateCensusPlace:!!row.phase1SeparateCensusPlace,sourceGeoid:row.phase1CensusPlace2025Geoid||null,candidates:[...choices].map(([route,reasons])=>({route,reasons:[...reasons]}))});}}if(allowed.has(dest))neighborhoodTargets.add(dest);edge(city,dest,'city_neighborhood_directory');}
 }
}
for(const p of plan.familyPaths.neighborhood){const parent=canonicalLocalParent(p.split('/').slice(0,4).join('/'));edge(p,parent,'neighborhood_parent');}
for(const p of plan.familyPaths.provider_city){const [,,st,slug,brand]=p.split('/'),city='/internet/'+st+'/'+slug,provider='/providers/'+brand,state='/providers/'+brand+'/'+st;edge(p,city,'provider_city_parent');if(!allowed.has(city))providerParentMissing.push({route:p,parent:city});providerHierarchy.push({route:p,city,cityCanonical:allowed.has(city),provider,providerCanonical:allowed.has(provider),providerState:state,providerStateCanonical:allowed.has(state)});}
for(const p of plan.familyPaths.provider_state){const [,,brand,st]=p.split('/');edge(p,'/providers/'+brand,'provider_state_parent');edge(p,'/internet/'+st,'provider_state_geography');}
if(usedReplacements.size!==Object.keys(replacements).length)throw Error('Unused neighborhood directory replacement');
console.log('VERIFIED_DIRECTORY_REPLACEMENTS_APPLIED '+usedReplacements.size);
const missingNeighborhood=plan.familyPaths.neighborhood.filter(p=>!neighborhoodTargets.has(p));
const areaFiles=new Map(),neighborhoodClassification={};
const areaDoc=(folder,st,city)=>{const key=folder+'/'+st+'/'+city;if(!areaFiles.has(key))areaFiles.set(key,read(folder+'/by-city/'+st+'/'+city+'.json'));return areaFiles.get(key);};
for(const p of missingNeighborhood){const [,,state,city,,slug]=p.split('/'),st=state.toUpperCase(),a=areaDoc('named-local-areas',st,city)?.areas?.[slug],b=areaDoc('phase3-neighborhoods',st,city)?.areas?.[slug],record=a||b?.draft;const name=record?.name||'',parent='/internet/'+state+'/'+city;const reason=!record?'missing_source':!isNamedLocalityLabel(name)?'suppressed_opaque_label':!allowed.has(parent)?'parent_not_canonical':towns[p]?'reclassified_town':'missing_named_directory_edge';(neighborhoodClassification[reason]??=[]).push({route:p,name,parent,source:Boolean(record)});}
if(missingNeighborhood.some(p=>!neighborhoodClassification.suppressed_opaque_label?.some(r=>r.route===p))||missingNeighborhood.length>255)throw Error('Unexpected missing canonical neighborhood links');
console.log('NEIGHBORHOOD_CLASSIFICATION '+JSON.stringify(Object.fromEntries(Object.entries(neighborhoodClassification).map(([k,v])=>[k,{count:v.length,sample:v.slice(0,8)}]))));
const outsideNeighborhoodRows=[...neighborhoodOutsideSources].map(([route,origins])=>({route,sources:[...origins].sort(),kind:/\/areas\//.test(route)?'noncanonical_neighborhood':/^\/internet\/[a-z]{2}\/[^/]+$/.test(route)?'noncanonical_city':'other_noncanonical'})).sort((a,b)=>a.route.localeCompare(b.route));
const reconciliation=outsideNeighborhoodRows.map(r=>{const [,,st,city,,slug]=r.route.split('/');const original=areaDoc('named-local-areas',st.toUpperCase(),city)?.areas?.[slug],draft=areaDoc('phase3-neighborhoods',st.toUpperCase(),city)?.areas?.[slug]?.draft;const record=original||draft;return {...r,...outsideIdentity.get(r.route),sourceExists:Boolean(record),routeMatches:Boolean(record&&record.url===r.route),lookupPreserved:Boolean(record&&record.parentCitySlug===city&&record.slug===slug&&record.state===st.toUpperCase())};});
console.log('REMAINING_NEIGHBORHOOD_SOURCE_STATUS '+JSON.stringify({existingSource:reconciliation.filter(r=>r.sourceExists).length,matchingRoute:reconciliation.filter(r=>r.routeMatches).length,validLookupIdentity:reconciliation.filter(r=>r.lookupPreserved).length,missingSource:reconciliation.filter(r=>!r.sourceExists).map(r=>r.route)}));
const guideData=new Map(),guideEvidence=[];
for(const route of plan.familyPaths.local_guide||[]){const [,,st,slug,topic]=route.split('/'),key=st+'/'+slug,state=st.toUpperCase();if(!guideData.has(key)){const overview=read('overviews/cities_by_state/'+state+'.json')?.cities?.[slug],local=overview&&readLocalShoppingIndex(read('local-shopping/'+state+'.json'),overview.zips,state);guideData.set(key,local?localShoppingEvidence(exactTechnologyPrograms(local.partnerCityEvidence,local.localShoppingZips,state),local.localNetworkRows,local.localShoppingZips,state):null);}const e=guideData.get(key),t=LOCAL_TOPICS[topic];if(!e||!t){guideEvidence.push({route,ready:false,reasons:['missing_source']});continue;}const x=localTopicEvidence(e,topic),brands=new Set(x.priced.map(p=>p.brandId)).size,reasons=[];if(brands<2)reasons.push('fewer_than_two_priced_brands');if(x.zipPrices.length<2)reasons.push('fewer_than_two_priced_zips');if(t.technology&&!x.networks.some(n=>n.zips>0))reasons.push('missing_relevant_network_evidence');if(t.deals&&x.deals.length<2)reasons.push('fewer_than_two_published_promotions');guideEvidence.push({route,ready:localGuideReady(e,topic),brands,pricedZips:x.zipPrices.length,pricedTiers:x.priced.length,networkTypes:x.networks.length,deals:x.deals.length,reasons});}
console.log('LOCAL_GUIDE_COMPACT_SOURCE_ONLY '+JSON.stringify({total:guideEvidence.length,ready:guideEvidence.filter(r=>r.ready).length,compactSourceUnavailable:guideEvidence.filter(r=>r.reasons.includes('missing_source')).length,note:'Missing compact shards are not evidence failures; use rendered loader fallback for authoritative results.'}));
if(reconciliation.some(r=>!r.sourceExists||!r.routeMatches||!r.lookupPreserved))throw Error('Noncanonical directory destination has no valid lookup source');
// Historical directory summaries omitted phase1Identity GEOIDs; reconcile from the full records.
const fullIdentityReview=reconciliation.map(r=>{
 const [,,st,city,,slug]=r.route.split('/'),state=st.toUpperCase();
 const original=areaDoc('named-local-areas',state,city)?.areas?.[slug],draft=areaDoc('phase3-neighborhoods',state,city)?.areas?.[slug]?.draft;
 const id=(original||draft)?.phase1Identity||{};
 const geoids=[...new Set((id.census2025OutlineConfirmedPlaceIds||[]).map(String))];
 const cityGuides={...read('phase2-census-guides/'+state+'.json')?.cities,...read('phase2-additional-guides/'+state+'.json')?.cities};
 const matches=Object.entries(cityGuides).filter(([slug,g])=>geoids.includes(String(g.geoid))).map(([slug,g])=>({route:canonicalCensusGuideRoute('/internet/'+st+'/'+slug),geoid:String(g.geoid),hasOverview:Boolean(g.overview||read('overviews/cities_by_state/'+state+'.json')?.cities?.[slug]),name:g.name}));
 const canonicalMatches=[...new Map(matches.filter(m=>allowed.has(m.route)&&family.get(m.route)==='city'&&m.hasOverview).map(m=>[m.route,m])).values()];
 const exact=geoids.length===1&&canonicalMatches.length===1&&r.separateCensusPlace?canonicalMatches[0].route:null;
 return {...r,geoids,sourceRecommendedRoute:id.recommendedRouteForLaterReview||null,canonicalMatches,exact,status:exact?'ALREADY_CANONICAL_SAME_GEOID':geoids.length!==1?'IDENTITY_NOT_UNIQUE':matches.length?'SOURCE_GUIDE_NOT_CANONICAL_OR_INCOMPLETE':'NO_MATCHING_GUIDE'};
});
console.log('FULL_GEOGRAPHIC_IDENTITY_REVIEW '+JSON.stringify({total:fullIdentityReview.length,byStatus:Object.fromEntries([...new Set(fullIdentityReview.map(r=>r.status))].map(k=>[k,fullIdentityReview.filter(r=>r.status===k).length])),exactLinks:Object.fromEntries(fullIdentityReview.filter(r=>r.exact).map(r=>[r.route,r.exact])),remaining:fullIdentityReview.filter(r=>!r.exact).map(r=>({route:r.route,name:r.name,geoids:r.geoids,status:r.status,recommended:r.sourceRecommendedRoute}))}));
const safeReplacements=Object.fromEntries(reconciliation.filter(r=>r.candidates?.length===1).map(r=>[r.route,r.candidates[0].route]));
console.log('NEIGHBORHOOD_RECONCILIATION_SUMMARY '+JSON.stringify({total:reconciliation.length,uniqueVerifiedReplacement:Object.keys(safeReplacements).length,ambiguous:reconciliation.filter(r=>r.candidates?.length>1).length,noVerifiedReplacement:reconciliation.filter(r=>!r.candidates?.length).length,separateCensusPlace:reconciliation.filter(r=>r.separateCensusPlace).length}));
console.log('NEIGHBORHOOD_VERIFIED_REPLACEMENTS '+JSON.stringify(safeReplacements));
const outsideNeighborhoodByKind=Object.fromEntries([...new Set(outsideNeighborhoodRows.map(r=>r.kind))].map(k=>[k,outsideNeighborhoodRows.filter(r=>r.kind===k).length]));
const summary={publicationTotal:allowed.size,stateDirectory:{states:states.length,canonical:plan.familyPaths.city.length,linked:stateRows.reduce((a,b)=>a+b.linked,0),missing:stateRows.reduce((a,b)=>a+b.missing,0),outsideCanonical:outsideState.length,missingSource:missingSources,statesAffected:stateRows.filter(r=>r.missing||r.extra)},neighborhoodDirectory:{canonical:plan.familyPaths.neighborhood.length,linked:plan.familyPaths.neighborhood.length-missingNeighborhood.length,missing:missingNeighborhood.length,outsideCanonical:neighborhoodOutside.size,outsideByKind:outsideNeighborhoodByKind},providerCityParentsMissing:providerParentMissing.length,providerHierarchy:{total:providerHierarchy.length,canonicalProviderParents:providerHierarchy.filter(r=>r.providerCanonical).length,canonicalProviderStateParents:providerHierarchy.filter(r=>r.providerStateCanonical).length},contextualSources:DISCOVERY_SOURCE_PATHS.length};
console.log('PHASE1_SOURCE_SUMMARY '+JSON.stringify(summary));
if(summary.stateDirectory.missing||summary.stateDirectory.outsideCanonical||summary.stateDirectory.missingSource.length)throw Error('Incomplete canonical state directory');
console.log('CITY_DIRECTORY_SUPPLEMENT '+JSON.stringify(cityFix));
console.log('MISSING_NEIGHBORHOOD_SAMPLE '+JSON.stringify(missingNeighborhood.slice(0,30)));
console.log('OUTSIDE_CANONICAL_STATE_DIRECTORY_SAMPLE '+JSON.stringify(outsideState.slice(0,30)));
console.log('OUTSIDE_CANONICAL_NEIGHBORHOOD_DIRECTORY_SAMPLE '+JSON.stringify(outsideNeighborhoodRows.slice(0,20)));
console.log('PROVIDER_HIERARCHY_SAMPLE '+JSON.stringify(providerHierarchy.filter(r=>!r.providerCanonical||!r.providerStateCanonical).slice(0,12)));
const out=process.env.FIN_GRAPH_REPORT_DIR;if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'source-summary.json'),JSON.stringify(summary,null,2));fs.writeFileSync(path.join(out,'city-directory-supplement.json'),JSON.stringify(cityFix,null,2));fs.writeFileSync(path.join(out,'missing-neighborhoods.json'),JSON.stringify(missingNeighborhood,null,2));fs.writeFileSync(path.join(out,'neighborhood-classification.json'),JSON.stringify(neighborhoodClassification,null,2));fs.writeFileSync(path.join(out,'outside-neighborhood-directory.json'),JSON.stringify(reconciliation,null,2));fs.writeFileSync(path.join(out,'full-geographic-identity-review.json'),JSON.stringify(fullIdentityReview,null,2));fs.writeFileSync(path.join(out,'local-guide-link-evidence.json'),JSON.stringify(guideEvidence,null,2));fs.writeFileSync(path.join(out,'provider-hierarchy.json'),JSON.stringify(providerHierarchy,null,2));fs.writeFileSync(path.join(out,'source-edges.ndjson'),[...edges].flatMap(([from,rows])=>[...rows].map(([to,kind])=>JSON.stringify({from,to,kind}))).join('\n')+'\n');}
