#!/usr/bin/env node
/** Read-only national audit: consumer choices on SEO-approved city hub pages.
 * Compare prior approved-only city UI with the new per-provider destination
 * selection. Never generate or approve a local provider SEO route here.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scopeCityBrands } from '../src/content/territoryVisibility.mjs';
import { isProviderCityIndexEligible } from '../src/seo/indexEligibility.js';
import { selectCityShoppingBrands } from '../src/content/cityShoppingBrands.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data');
const J=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const release=J('seo/release-manifest.json');
const providerBrandProfiles=J('providers/consumer-brands.json').brands;
const approvedProviderRoutes=new Set(release.familyPaths.provider_city);
const providerRouteParentSet=new Set(release.familyPaths.provider_city.map(p=>p.split('/').slice(0,4).join('/')));
const cache=new Map();
const rows=[], cityDistribution={}, addedByBrand={}, improvedByState={}, issues=[];
let cities=0, citiesWithChildren=0, childlessWithChoices=0, childlessWithoutChoices=0;
let citiesWithNewChoices=0, extraChoicesAdded=0, previouslyRecovered=0;
let totalPreviouslyVisible=0,totalNowVisible=0, maxProviders=0;
for(const route of release.familyPaths.city){
 const [,area,st,citySlug]=route.split('/');
 const ST=st.toUpperCase();
 if(!cache.has(ST))cache.set(ST,J(`provider-cities/${ST}.json`).cities);
 const city=cache.get(ST)?.[citySlug];
 // An approved city need not have any mapped consumer-brand children.
 // Healy (AK) and Buckhorn (KY), for example, still have useful city data.
 const scoped=scopeCityBrands(city?.brands||{},ST,citySlug);
 const approved=Object.values(scoped).filter(isProviderCityIndexEligible);
 const selected=selectCityShoppingBrands(scoped);
 const additional=selected.brands.filter(r=>!isProviderCityIndexEligible(r));
 const hadApprovedChild=providerRouteParentSet.has(route);
 if(approved.length!==Number(hadApprovedChild)&&!hadApprovedChild)issues.push(`${route}: unexpected approved local brands`);
 if(approved.some(r=>!approvedProviderRoutes.has(`${route}/${r.brand_id}`)))issues.push(`${route}: eligible child missing from release`);
 for(const r of selected.brands){
  if(!providerBrandProfiles[r.brand_id])issues.push(`${route}: unknown curated brand ${r.brand_id}`);
  if(!r.operator_ids?.length||!r.reported_zips?.length)issues.push(`${route}: provider lacks source evidence ${r.brand_id}`);
  const locallyApproved=isProviderCityIndexEligible(r);
  const dest=locallyApproved? `${route}/${r.brand_id}`:`/providers/${r.brand_id}`;
  if(locallyApproved&&!approvedProviderRoutes.has(dest))issues.push(`${route}: local link not published ${dest}`);
  if(!locallyApproved&&!dest.startsWith('/providers/'))issues.push(`${route}: nonapproved local link ${dest}`);
 }
 cities++;if(hadApprovedChild)citiesWithChildren++;
 if(!hadApprovedChild){if(selected.brands.length)childlessWithChoices++;else childlessWithoutChoices++;}
 const priorVisible=hadApprovedChild?approved.length:selected.brands.length;
 totalPreviouslyVisible+=priorVisible;totalNowVisible+=selected.brands.length;
 maxProviders=Math.max(maxProviders,selected.brands.length);
 if(hadApprovedChild&&additional.length){
  citiesWithNewChoices++;extraChoicesAdded+=additional.length;
  improvedByState[ST]=(improvedByState[ST]||0)+1;
  for(const r of additional)addedByBrand[r.brand_id]=(addedByBrand[r.brand_id]||0)+1;
 }
 if(!hadApprovedChild)previouslyRecovered+=selected.brands.length;
 cityDistribution[selected.brands.length]=(cityDistribution[selected.brands.length]||0)+1;
 rows.push({route,state:ST,city:citySlug,approved_local_brands:approved.map(x=>x.brand_name).join(' | '),
  extra_reported_brands:additional.map(x=>x.brand_name).join(' | '),previously_visible:priorVisible,now_visible:selected.brands.length,
  newly_displayed:hadApprovedChild?additional.length:0,
  links:selected.brands.map(r=>(isProviderCityIndexEligible(r)?`${route}/${r.brand_id}`:`/providers/${r.brand_id}`)).join(' | ') });
}
const stats={schema:'fin.city-shopping-pass5-audit.v1',source:'November 19 V9 + non-ZIP Passes 1–4',
 approved_city_hubs:release.familyPaths.city.length,approved_provider_city_articles:release.familyPaths.provider_city.length,
 audited_city_hubs:cities,with_provider_city_child:citiesWithChildren,
 improved_city_hubs:citiesWithNewChoices,newly_visible_provider_choices:extraChoicesAdded,
 total_links_before:totalPreviouslyVisible,total_links_after:totalNowVisible,
 childless_hubs_with_fallback:childlessWithChoices,childless_hubs_without_fallback:childlessWithoutChoices,
 existing_childless_provider_links:previouslyRecovered,max_providers_on_one_city_hub:maxProviders,
 provider_count_distribution:cityDistribution,added_by_brand:addedByBrand,improved_city_hubs_by_state:improvedByState,
 unchanged_seo_inventory:true,unmodified_fcc_data:true,source_issues:issues.length,issue_examples:issues.slice(0,20)};
const out=path.join(root,'reports/nonzip-source-v9');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'city-shopping-pass5-summary.json'),JSON.stringify(stats,null,2)+'\n');
const fields=['route','state','city','approved_local_brands','extra_reported_brands','previously_visible','now_visible','newly_displayed','links'];
const csv=s=>'"'+String(s??'').replaceAll('"','""')+'"';
fs.writeFileSync(path.join(out,'city-shopping-pass5-all-approved-cities.csv'),fields.join(',')+'\n'+rows.map(r=>fields.map(k=>csv(r[k])).join(',')).join('\n')+'\n');
console.log(JSON.stringify(stats,null,2));
if(issues.length||cities!==2481||citiesWithNewChoices!==1390||extraChoicesAdded!==2303||childlessWithChoices!==86||childlessWithoutChoices!==2)process.exitCode=1;
