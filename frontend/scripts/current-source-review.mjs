import {providerCityPublicationEligibility} from '../src/seo/indexEligibility.js';
import {cityFirstSourceEvidence,namedFirstSourceEvidence} from '../src/seo/cityFirstEvidence.mjs';
export function evaluateCurrentSourceReview(manifest,read){
const old=new Set(read('seo/release-manifest.json').approvedPaths),review=new Set(),prior=new Set(manifest.sourceReviewEligiblePaths||[]);
const counts={}, reasons={};
for(const [family,paths] of Object.entries(manifest.familyPaths)){
 let count=0;for(const p of paths){let eligible=old.has(p);const [,section,st,slug,,area]=p.split('/');
  if(family==='city'){
   const state=st.toUpperCase(),c=read(`city-research/${state}.json`)?.cities?.[slug],guide=read(`phase2-census-guides/${state}.json`)?.cities?.[slug]||read(`phase2-additional-guides/${state}.json`)?.cities?.[slug],sup=read(`phase2-city-supplements/${state}.json`)?.cities?.[slug];
   const overview=guide?.newOverview?guide.overview:read(`overviews/cities_by_state/${state}.json`)?.cities?.[slug];
   eligible=eligible||cityFirstSourceEvidence(overview,c,guide,sup);
  }else if(family==='neighborhood'){
   const state=st.toUpperCase(),original=read(`named-local-areas/by-city/${state}/${slug}.json`)?.areas?.[area],extra=read(`phase3-neighborhoods/by-city/${state}/${slug}.json`)?.areas?.[area];
   const a=original||extra?.draft;eligible=namedFirstSourceEvidence(a?{...a,phase3Research:extra?.research}:null);
  }
  if(family==='provider_city'){const record=read(`provider-cities/${st.toUpperCase()}.json`)?.cities?.[slug]?.brands?.[p.split('/')[4]];const q=providerCityPublicationEligibility(record);if(!q.eligible){eligible=false;reasons[p]=q.reason;}}
  if(eligible){count++;review.add(p);}
 }counts[family]=count;
}
manifest.sourceReviewEligiblePaths=[...review].sort();manifest.sourceReviewCounts=counts;
const priorReasons=manifest.lookupOnlyReasons||{};
manifest.lookupOnlyPaths=manifest.candidatePaths.filter(p=>!review.has(p)).sort();
manifest.lookupOnlyReasons=Object.fromEntries(manifest.lookupOnlyPaths.map(p=>[p,reasons[p]||priorReasons[p]||'CURRENT_SOURCE_REVIEW_HOLD']));
return {manifest, newlyHeld:[...prior].filter(p=>!review.has(p)).sort(),newlyEligible:[...review].filter(p=>!prior.has(p)).sort()};
}
