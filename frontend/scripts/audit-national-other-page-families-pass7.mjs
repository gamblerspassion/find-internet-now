import fs from 'node:fs';
import path from 'node:path';
import {stateEditorialEvidence,stateEvidenceIntro,stateEvidenceMeta,providerStateEvidenceIntro,providerStateEvidenceMeta,providerEvidenceMeta,comparisonEvidenceMeta} from '../src/content/nationalPageFamilyContent.mjs';
import {providerStateCityLink} from '../src/content/providerStateCityLink.mjs';
import {scopeSpectrumIndex,scopeProviderStateRecord} from '../src/content/territoryVisibility.mjs';
import {buildApprovedComparisons} from '../src/content/comparisonSeo.mjs';
import {providerShoppingContent} from '../src/content/providerShoppingContent.mjs';
const base=path.resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(base,'public/data',p),'utf8'));
const out=path.resolve(base,'reports/pass7-other-families');fs.mkdirSync(out,{recursive:true});
const release=read('seo/release-manifest.json'), approved=p=>release.decisions[p]?.decision==='INDEX_APPROVED_SOURCE';
const rows=[], links=[], scopedLinks=[];
const states=fs.readdirSync(path.join(base,'public/data/overviews/states')).filter(f=>/^[A-Z]{2}\.json$/.test(f)).sort();
const stateNames={};
for(const file of states){
 const st=file.slice(0,2), row=read(`overviews/states/${file}`);stateNames[st]=row.stateName;
 const name=row.stateName;const n=row.zips.length;
 rows.push({family:'state',path:`/internet/${st.toLowerCase()}`,seo_approved:approved(`/internet/${st.toLowerCase()}`),
   before:`Compare internet providers in ${name} across ${n.toLocaleString('en-US')} ZIP areas. Explore available connection types and request plans for your address.`,
   after:stateEvidenceMeta(row),evidence:stateEditorialEvidence(row).map(x=>x.zip).join(' / ')});
 const providers=read(`provider-states/${file}`).providers;
 for(const [brand,record] of Object.entries(providers)){
  const route=`/providers/${brand}/${st.toLowerCase()}`;
  rows.push({family:'provider_state',path:route,seo_approved:approved(route),
    before:`See where ${record.brand_name} reports internet networks across ${record.city_count} ${name} city areas. Compare connection types and check your address for current plans.`,
    after:providerStateEvidenceMeta(record,name),evidence:(record.within_city_variations||[]).slice(0,1).map(x=>`${x.higher_zip} / ${x.lower_zip}`).join('')});
  for(const c of (scopeProviderStateRecord(record,brand,st)?.cities || [])) {
   const link=providerStateCityLink(record.state,c.city_slug,brand,c.shopper_link_kind);
   scopedLinks.push({parent:route,seo_approved_parent:approved(route),kind:link.kind});
  }
  for(const c of record.cities){
   const link=providerStateCityLink(st,c.city_slug,brand,c.shopper_link_kind);
   links.push({parent:route,seo_approved_parent:approved(route),city:c.city,city_slug:c.city_slug,
     old_href:`/internet/${st.toLowerCase()}/${c.city_slug}/${brand}`,new_href:link.href,kind:link.kind,
     source_city_zip_count:c.reported_zip_count});
  }
 }
}
const brands=read('providers/consumer-brands.json').brands;
const index=scopeSpectrumIndex(read('providers/market-zip-index.json'));
const insights=read('providers/market-insights.json').providers;
const locationIndex=read('lookup/locations.json').zips;
const stateFor=new Map(locationIndex.map(r=>[r.zip,r.state]));
for(const [brand,b] of Object.entries(brands)){
 const route=`/providers/${brand}`,ops=b.operator_ids.filter(id=>index.providers[id]);
 const zips=[...new Set(ops.flatMap(id=>index.providers[id].zips))],states=Object.fromEntries([...new Set(zips.map(z=>stateFor.get(z)).filter(Boolean))].map(s=>[s,true]));
 const techs={};for(const op of ops)for(const [t,count] of Object.entries(insights[op]?.technology_zip_counts || {}))techs[t]=Math.max(techs[t]||0,count);
 const content=providerShoppingContent(brand,b.name);
 rows.push({family:'provider',path:route,seo_approved:approved(route),
   before:`${b.name} internet plans and prices: ${content.angle}. Compare advertised speed tiers, local alternatives and request service for your address.`,
   after:providerEvidenceMeta({name:b.name},{zips,states},{technology_zip_counts:techs}),evidence:`${zips.length} ZIPs / ${Object.keys(states).length} regions`});
}
const approvedPairs=buildApprovedComparisons(brands,index);
for(const pair of approvedPairs){
 const route=`/compare/${pair.a}-vs-${pair.b}`;
 rows.push({family:'comparison',path:route,seo_approved:approved(route),
   before:`Compare ${pair.nameA} vs ${pair.nameB} internet plans, advertised starting prices, speeds, coverage overlap and options near you. Check plans for your address.`,
   after:comparisonEvidenceMeta({name:pair.nameA},{name:pair.nameB},pair.sharedCount),evidence:`${pair.sharedCount} shared ZIPs`});
}
const counts={};for(const family of ['state','provider_state','provider','comparison']){
 const items=rows.filter(r=>r.family===family),indexed=items.filter(r=>r.seo_approved);
 counts[family]={source_count:items.length,seo_approved:indexed.length,held:items.length-indexed.length,
   descriptions_over_160:items.filter(r=>r.after.length>160).length,
   distinct_approved_meta:new Set(indexed.map(x=>x.after)).size};
}
const linkCounts={};for(const row of links.filter(r=>r.seo_approved_parent))linkCounts[row.kind]=(linkCounts[row.kind]||0)+1;
const visibleLinkCounts={};for(const row of scopedLinks.filter(r=>r.seo_approved_parent))visibleLinkCounts[row.kind]=(visibleLinkCounts[row.kind]||0)+1;
const report={release:'FIN_V9_OTHER_PAGE_FAMILIES_PASS7_2026-11-22',source:'November 19 V9 with Passes 1-6 integrated',
  sourceSeoRelease:release.releaseId,seoPublicationAuthorized:release.publicPublicationAuthorized,
  counts,providerStateApprovedParentLinks:linkCounts,providerStateTerritoryScopedLinks:visibleLinkCounts,providerStateTotalCityRows:links.length,
  sourceFactsModified:false,zipDataModified:false,orderCodeModified:false,
  summary:'Navigation fixed without new runtime city-shard downloads; metadata uses recorded FCC/network and overlap evidence.'};
const csv=items=>{
 const keys=Object.keys(items[0]);const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"';
 return [keys.map(quote).join(','),...items.map(r=>keys.map(k=>quote(r[k])).join(','))].join('\n')+'\n';
};
fs.writeFileSync(path.join(out,'NATIONAL_OTHER_FAMILIES_AUDIT.json'),JSON.stringify(report,null,2)+'\n');
fs.writeFileSync(path.join(out,'PAGE_METADATA_BEFORE_AFTER.csv'),csv(rows));
fs.writeFileSync(path.join(out,'PROVIDER_STATE_CITY_LINKS.csv'),csv(links));
const samples=['/internet/oh','/internet/ny','/providers/att/oh','/providers/spectrum/oh','/providers/brightspeed/nc','/providers/frontier','/providers/xfinity','/compare/att-vs-xfinity','/compare/att-vs-frontier'];
fs.writeFileSync(path.join(out,'SOURCE_EXAMPLES.json'),JSON.stringify(rows.filter(r=>samples.includes(r.path)),null,2)+'\n');
console.log(JSON.stringify(report,null,2));
