import {keywordMarket} from './keywordMarketPriorities.mjs';
/** Geographic discovery only; never used in provider or order selection. */
export function compareGeographicPages(a,b){
 const rank=x=>Number.isInteger(x.coveragePageRank)&&x.coveragePageRank>0?x.coveragePageRank:Number.MAX_SAFE_INTEGER;
 return rank(a)-rank(b)||String(a.name||'').localeCompare(String(b.name||''))||String(a.url||'').localeCompare(String(b.url||''));
}
/** Prefer the most relevant measured geography for research, not the largest
 * provider footprint. Does not change the selected ZIP or authorized offers. */
export function orderLocalResearchProfiles(profiles=[],research={}){
 const shares=new Map((research.geographicContext?.zipIntersections||[]).filter(x=>Number.isFinite(x.sharePct)&&x.sharePct>0).map(x=>[x.zip,x.sharePct]));
 const point=research.localPointContext?.researchProfileAvailable?research.localPointContext.zip:'';
 return [...profiles].sort((a,b)=>(shares.get(b.zip)||0)-(shares.get(a.zip)||0)||Number(b.zip===point)-Number(a.zip===point));
}
export function localResearchFocus(profiles=[],research={}){
 const top=orderLocalResearchProfiles(profiles,research)[0];
 if(!top)return null;
 const row=research.geographicContext?.zipIntersections?.find(x=>x.zip===top.zip&&Number.isFinite(x.sharePct)&&x.sharePct>0);
 if(row)return {zip:top.zip,kind:'mapped',sharePct:row.sharePct};
 if(research.localPointContext?.researchProfileAvailable&&research.localPointContext.zip===top.zip)return {zip:top.zip,kind:'point'};
 return null;
}

/** Rank the featured city shortcuts by the same geographic directory order.
 * The source-approved membership is preserved; never rank provider offers. */
export function orderFeaturedStateCities(cities=[],approvedSlugs=[],directory=null,state=''){
 const approved=new Set(approvedSlugs);
 const ranks=new Map([...(directory?.cities||[]),...(directory?.phase2DraftCities||[]),...(directory?.phase2AdditionalDraftCities||[])].map(x=>[x.slug,x.coveragePageRank]));
 return cities.filter(c=>approved.has(c.slug)).map(c=>({...c,coveragePageRank:ranks.get(c.slug)})).sort((a,b)=>(keywordMarket(state,a.slug)?.rank??10000)-(keywordMarket(state,b.slug)?.rank??10000)||compareGeographicPages(a,b));
}
