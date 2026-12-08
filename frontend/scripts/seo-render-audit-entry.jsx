import {TOOL_PATHS} from "../src/content/consumerTools.mjs";
import {STUDY_PATHS} from "../src/content/originalBroadbandStudies.mjs";
import {expansionPage} from "../src/content/providerExpansion.mjs";
/** Only bundled by local audit, never part of the customer application. */
export * from '../src/ssr/entry-server.jsx';
import {buildProviderOptions} from '../src/data/adapters/shoppingAdapter';
import {getProviderPlanExamples} from '../src/content/providerPlans.mjs';
import {providerPriceSummary} from '../src/components/providers/providerPriceSummary.mjs';
import {scopedPublishedPlans,publishedPlanSummary} from '../src/content/providerCommercePresentation.mjs';
import {COMMERCIAL_LANDINGS} from '../src/content/commercialLandingPages.mjs';
import {commercialPlans,evidenceForMode} from '../src/content/commercialPlanSelection.mjs';
import {selectCityPartnerPrograms} from '../src/content/cityPartnerPrograms.mjs';
import {providerStateCityLink} from '../src/content/providerStateCityLink.mjs';
import {loaderForPath} from '../src/data/routeLoaders.js';
import {US_STATES} from '../src/config/states';
import {comparisonPath} from '../src/content/comparisonSeo.mjs';
import {TECH_GUIDES} from '../src/content/editorial';
import independentTownRoutes from '../src/seo/independent-town-route-map.json';
import reconciledTownRoutes from '../src/seo/reconciled-town-directory-links.json';
import {LOCAL_TOPICS,exactTechnologyPrograms,localShoppingEvidence,localTopicEvidence,localGuideReady,localGuidePresentation} from '../src/content/localShoppingSeo.mjs';
/** Preserve opaque source records without pretending they are named communities. */
export function auditOpaqueAreaIdentity(route,page){
 const key=loaderForPath(route)?.key||'',a=page.preload[key]?.area;
 if(!a||a.url!==route||!/^\{?[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\}?$/i.test(String(a.name||'').trim()))return null;
 return {route,parent:a.parentCityUrl,source:a.source,identityStatus:a.phase1Identity?.status||null,reason:'opaque_source_identifier'};
}
export function auditLocalGuideEvidence(route,page){
 const parent=route.replace('/local-guides/','/internet/').split('/').slice(0,4).join('/');
 const key=loaderForPath(parent)?.key||'',d=page.preload[key]||{};
 const [,,st,slug,topic]=route.split('/'),state=st.toUpperCase(),t=LOCAL_TOPICS[topic];
 if(!d.overview||!t)return {route,ready:false,reasons:['missing_rendered_overview']};
 const e=localShoppingEvidence(exactTechnologyPrograms(d.partnerCityEvidence||{},d.localShoppingZips||[],state),d.localNetworkRows||[],d.localShoppingZips||[],state),x=localTopicEvidence(e,topic);
 const brands=new Set(x.priced.map(p=>p.brandId)).size,reasons=[];
 if(brands<2)reasons.push('fewer_than_two_priced_brands');
 if(x.zipPrices.length<2)reasons.push('fewer_than_two_priced_zips');
 if(t.technology&&!x.networks.some(n=>n.zips>0))reasons.push('missing_relevant_network_evidence');
 if(t.deals&&x.deals.length<2)reasons.push('fewer_than_two_published_promotions');
 if(d.censusGuide?.newOverview)reasons.push('reconstructed_overview');
 return {route,parent:'/internet/'+st+'/'+slug,ready:localGuideReady(e,topic)&&!d.censusGuide?.newOverview,usable:Boolean(localGuidePresentation(e,topic))&&!d.censusGuide?.newOverview,brands,pricedZips:x.zipPrices.length,pricedTiers:x.priced.length,networkTypes:x.networks.map(n=>n.type),deals:x.deals.length,reasons};
}
export function expectedContent(route,page){
 const key=loaderForPath(route)?.key||'',d=page.preload[key]||{},ids=[],links=[],textById={};
 if([...TOOL_PATHS,...STUDY_PATHS].includes(route))return {ids:['tools-and-studies-page'],links:['/find','/research'],textById:{}};
 if(expansionPage(route))return {ids:['provider-expansion-page'],links:['/find','/providers','/compare'],textById:{'provider-expansion-page':[expansionPage(route).name]}};
 if(route.startsWith('/local-guides/'))return {ids:['local-shopping-dashboard'],links:[route.replace('/local-guides/','/internet/').split('/').slice(0,4).join('/')],textById:{}};
 const landing=COMMERCIAL_LANDINGS[route.slice(1)];
 if(landing){const plans=commercialPlans(landing.mode),evidence=evidenceForMode(landing.mode);ids.push(`commercial-guide-${route.slice(1)}`,...plans.map(p=>`guide-plan-${p.programId}`),...evidence.filter(e=>landing.mode!=='contract'||!plans.some(p=>p.programId===e.programId)).map(e=>`guide-evidence-${e.programId}`));for(const p of plans)textById[`guide-plan-${p.programId}`]=[p.programName,`$${p.priceMonthly}`];}
 if(key==='home'){
  for(const p of (d.providers||[]).slice(0,9)){ids.push(`home-provider-${p.id}`);links.push(`/providers/${p.id}`);}
  for(const a of d.articles||[])links.push(`/research/${a.slug}`);
  for(const st of Object.keys(US_STATES).filter(st=>st!=='AS'))links.push(`/internet/${st.toLowerCase()}`);
  links.push('/providers','/research','/technology');
 }else if(key==='providers'){
  ids.push('national-provider-directory','provider-directory-list');
  for(const p of d.providers||[])if(p.profileId)links.push(`/providers/${p.profileId}`);
 }else if(key==='research'){
  for(const a of d.articles||[])links.push(`/research/${a.slug}`);
 }else if(key==='compare::'){
  ids.push('compare-approved-pairs');for(const p of d.suggestedPairs||[])links.push(comparisonPath(p.a,p.b));
 }else if(key==='static:/technology'){
  for(const guide of Object.values(TECH_GUIDES))links.push(`/technology/${guide.slug}`);
 }else if(key.startsWith('zip:')&&d.market?.data){
  const m=d.market.data,opts=buildProviderOptions(m,d.offers,d.registry,d.consumerBrands,d.commercialCandidates);
  for(const o of opts){const id=`panel-provider-${o.providerId}`,orderable=!!(o.partnerCandidate||o.offer?.sellable===true||o.checkoutHref);ids.push(id,`${id}-price-status`,`${id}-down`);textById[id]=[o.partnerProgram?.name||(o.name==="Metronet / T-Mobile Fiber"?"T-Mobile Fiber":o.name)];const p=providerPriceSummary(o,m.state,!orderable);const currentPrice=p&&!p.historical&&(orderable||p.informationalOnly)?p:null;if(currentPrice){ids.push(`${id}-visible-price`);textById[`${id}-visible-price`]=["$"+Number(currentPrice.amount).toLocaleString("en-US",{maximumFractionDigits:2}),"/mo"];textById[`${id}-price-status`]=[currentPrice.informationalOnly?"Research example":"Starting at"];}else{textById[`${id}-price-status`]=[orderable?"Request pricing":"Explore coverage"];}}
  if(opts.length>=2)ids.push("local-provider-compare");
 }else if(key.startsWith('city:')||key.startsWith('state:')){
  const city=key.startsWith('city:'),o=d.overview;
  if(o){const techs=city?['fiber','cable','dsl','fixed_wireless','satellite']:['fiber','cable','dsl','fixed_wireless'];for(const r of o.networkRollup||[])if(r.technologies.some(t=>techs.includes(t)))ids.push(`area-network-${r.providerId}`);}
  if(city&&o){for(const p of selectCityPartnerPrograms(d.partnerCityEvidence||{},o.zips,o.state))ids.push(`city-program-${p.id}`);for(const a of d.namedAreas||[])links.push(independentTownRoutes[a.url]||reconciledTownRoutes[a.url]||a.url);}
  else if(d.stateCityDirectory){for(const a of [...(d.stateCityDirectory.cities||[]),...(d.stateCityDirectory.phase2DraftCities||[]),...(d.stateCityDirectory.phase2AdditionalDraftCities||[])])links.push(a.url);}
 }else if(key.startsWith('provider:')&&d.profile){
  ids.push('provider-hero');for(const p of getProviderPlanExamples(d.profile.id).filter(p=>!p.isHistoricalExample&&!p.isDemo))ids.push(`provider-plan-${p.planId}`);
  for(const c of d.localCities||[])if(c.seo_eligible===true)links.push(`/internet/${c.state.toLowerCase()}/${c.city_slug}/${d.profile.id}`);
 }else if(key.startsWith('providerCity:')&&d.record){
  for(const z of d.record.reported_zips||[])links.push(`/zip/${z}?provider=${encodeURIComponent(d.record.brand_id)}`);
  const r=d.record,programs=selectCityPartnerPrograms({[r.brand_id]:d.partnerCityPrograms||[]},r.reported_zips,r.state);
  const examples=programs.length?programs.flatMap(p=>getProviderPlanExamples(r.brand_id,r.state,p.technology).filter(x=>x.programId===p.id)):getProviderPlanExamples(r.brand_id,r.state);
  const plans=scopedPublishedPlans(examples,{brandId:r.brand_id,technologies:r.technologies}).filter(p=>!programs.length||programs.some(program=>program.id===p.programId&&scopedPublishedPlans([p],{brandId:r.brand_id,technologies:[program.technology].filter(Boolean)}).length));
  ids.push('regional-provider-metrics','section-city-provider-plans',...plans.map(p=>`local-choose-card-${p.planId}`));
  const price=publishedPlanSummary(plans).from;if(price!==null)textById['provider-city-starting-price']=[`$${price}`];
 }else if(key.startsWith('providerState:')&&d.record){
  const provider=route.split('/')[2];for(const c of d.record.cities||[])links.push(providerStateCityLink(d.record.state,c.city_slug,provider,c.shopper_link_kind).href);
  const r=d.record,plans=scopedPublishedPlans(getProviderPlanExamples(r.brand_id,r.state),{brandId:r.brand_id,technologies:r.technologies});
  ids.push('regional-provider-metrics','section-state-plan-options',...plans.map(p=>`local-choose-card-${p.planId}`));
  const price=publishedPlanSummary(plans).from;if(price!==null)textById['provider-state-starting-price']=[`$${price}`];
 }else if(key.startsWith('namedArea:')&&d.area){
  ids.push('named-area-hero');for(const p of d.area.phase3Research?.profiles||[])ids.push(`neighborhood-network-profile-${p.zip}`);
 }else if(key.startsWith('compare:')&&d.pa&&d.pb){ids.push('compare-matchup-hero',`compare-plans-${d.pa.id}`,`compare-plans-${d.pb.id}`);}
 return {ids: [...new Set(ids)],links:[...new Set(links)],textById};
}

/** Check the actual route loader and source data without building another HTML document. */
export async function auditRouteDestination(path){
 const l=loaderForPath(path);if(!l)return false;const d=await l.load(),k=l.key;
 if(k.startsWith('zip:'))return ['success','partial'].includes(d.market?.status);
 if(k.startsWith('city:')||k.startsWith('state:'))return Boolean(d.overview);
 if(k.startsWith('namedArea:'))return Boolean(d.area);
 if(k.startsWith('providerCity:')||k.startsWith('providerState:'))return Boolean(d.record&&d.profile);
 if(k.startsWith('provider:'))return Boolean(d.profile);
 if(k.startsWith('article:'))return Boolean(d.article);
 if(k.startsWith('compare:')&&k!=='compare::')return Boolean(d.pa&&d.pb&&d.pa.id!==d.pb.id);
 return true;
}
