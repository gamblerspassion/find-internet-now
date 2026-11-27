/** Only bundled by local audit, never part of the customer application. */
export * from '../src/ssr/entry-server.jsx';
import {buildProviderOptions} from '../src/data/adapters/shoppingAdapter';
import {getProviderPlanExamples} from '../src/content/providerPlans.mjs';
import {providerPriceSummary} from '../src/components/providers/providerPriceSummary.mjs';
import {getInformationalPrice} from '../src/data/commercial/informationalPricing.mjs';
import {visibleCommercialCandidates} from '../src/content/zipShoppingChoices.mjs';
import {getProgramByName,getPublicCheckoutHref} from '../src/data/commercial/partnerCatalog.mjs';
import {selectCityPartnerPrograms} from '../src/content/cityPartnerPrograms.mjs';
import {providerStateCityLink} from '../src/content/providerStateCityLink.mjs';
import {loaderForPath} from '../src/data/routeLoaders.js';
import {US_STATES} from '../src/config/states';
import {comparisonPath} from '../src/content/comparisonSeo.mjs';
import {TECH_GUIDES} from '../src/content/editorial';
import independentTownRoutes from '../src/seo/independent-town-route-map.json';
export function expectedContent(route,page){
 const key=loaderForPath(route)?.key||'',d=page.preload[key]||{},ids=[],links=[],textById={};
 if(key==='home'){
  for(const p of (d.providers||[]).slice(0,9)){ids.push(`home-provider-${p.id}`);links.push(`/providers/${p.id}`);}
  for(const a of d.articles||[])links.push(`/research/${a.slug}`);
  for(const st of Object.keys(US_STATES))links.push(`/internet/${st.toLowerCase()}`);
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
  for(const o of opts){const id=`panel-provider-${o.providerId}`,orderable=!!(o.partnerCandidate||o.offer?.sellable===true||o.checkoutHref);ids.push(id,`${id}-price-status`,`${id}-down`);textById[id]=[o.partnerProgram?.name||(o.name==="Metronet / T-Mobile Fiber"?"T-Mobile Fiber":o.name)];if(orderable){const p=providerPriceSummary(o,m.state);if(p&&!p.historical){ids.push(`${id}-visible-price`);textById[`${id}-visible-price`]=["$"+Number(p.amount).toLocaleString("en-US",{maximumFractionDigits:2}),"/mo"];}}else {const p=getInformationalPrice(o,m.state);if(p){ids.push(`${id}-informational-price`);textById[`${id}-informational-price`]=["$"+Number(p.amount).toLocaleString("en-US",{maximumFractionDigits:2}),"/mo"];}}}
  const covered=opts.filter(o=>o.partnerCandidate).map(o=>o.partnerCandidateName);
  for(const c of visibleCommercialCandidates(d.commercialCandidates,covered)){const program=getProgramByName(c.provider);if(c.provider==='Starlink'&&!getPublicCheckoutHref(program,c))continue;ids.push(c.provider==='Starlink'?'commercial-starlink-featured':`commercial-candidate-${program?.id||c.provider_id}`);}
 }else if(key.startsWith('city:')||key.startsWith('state:')){
  const city=key.startsWith('city:'),o=d.overview;
  if(o){const techs=city?['fiber','cable','dsl','fixed_wireless','satellite']:['fiber','cable','dsl','fixed_wireless'];for(const r of o.networkRollup||[])if(r.technologies.some(t=>techs.includes(t)))ids.push(`area-network-${r.providerId}`);}
  if(city&&o){for(const p of selectCityPartnerPrograms(d.partnerCityEvidence||{},o.zips,o.state))ids.push(`city-program-${p.id}`);for(const a of d.namedAreas||[])links.push(independentTownRoutes[a.url]||a.url);}
  else if(d.stateCityDirectory){for(const a of [...(d.stateCityDirectory.cities||[]),...(d.stateCityDirectory.phase2DraftCities||[]),...(d.stateCityDirectory.phase2AdditionalDraftCities||[])])links.push(a.url);}
 }else if(key.startsWith('provider:')&&d.profile){
  ids.push('provider-hero');for(const p of getProviderPlanExamples(d.profile.id))ids.push(`provider-plan-${p.planId}`);
  for(const c of d.localCities||[])if(c.seo_eligible===true)links.push(`/internet/${c.state.toLowerCase()}/${c.city_slug}/${d.profile.id}`);
 }else if(key.startsWith('providerCity:')&&d.record){
  for(const z of d.record.reported_zips||[])links.push(`/zip/${z}?provider=${encodeURIComponent(d.record.brand_id)}`);
  ids.push(`local-offers-${d.record.brand_id}`);
 }else if(key.startsWith('providerState:')&&d.record){
  const provider=route.split('/')[2];for(const c of d.record.cities||[])links.push(providerStateCityLink(d.record.state,c.city_slug,provider,c.shopper_link_kind).href);
  ids.push(`local-offers-${d.record.brand_id}`);
 }else if(key.startsWith('namedArea:')&&d.area){
  ids.push('named-area-hero');for(const p of d.area.phase3Research?.profiles||[])ids.push(`neighborhood-network-profile-${p.zip}`);
 }else if(key.startsWith('compare:')&&d.pa&&d.pb){ids.push('compare-matchup-hero',`compare-plans-${d.pa.id}`,`compare-plans-${d.pb.id}`);}
 return {ids: [...new Set(ids)],links:[...new Set(links)],textById};
}
