import {useSyncExternalStore} from "react";
import {siteConfig} from "@/config/site";
import seed from "@/data/commercial/activePromotions.json";
import {selectPromotion,mergePromotionFeeds} from "@/content/promotionDisplay.mjs";
import "./PromotionTerms.css";

// One live shared feed and one timer for ALL cards, rather than N independent
// timers/fetches. The R2 Worker serves this mutable key without site rebuilds.
let snapshot=seed,pending=null,lastLoaded=0,timer=null;
const listeners=new Set();
function notify(){for(const listener of listeners)listener();}
async function refresh(){
 if(pending)return pending;
 if(Date.now()-lastLoaded<300000)return;
 const url=siteConfig.marketDataBaseUrl.replace(/\/$/,"")+"/promotions/current.json";
 pending=fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(4500)})
  .then(async r=>{if(!r.ok)throw Error("unavailable");return r.json();})
  .then(remote=>{snapshot=mergePromotionFeeds(seed,remote);})
  .catch(()=>{/* Keep last verified feed during a temporary network outage. */})
  .finally(()=>{pending=null;lastLoaded=Date.now();notify();});
 return pending;
}
function subscribe(fn){
 listeners.add(fn);
 if(listeners.size===1&&typeof window!=="undefined"){
  void refresh();
  timer=window.setInterval(()=>{lastLoaded=0;void refresh();},300000);
 }
 return ()=>{listeners.delete(fn);if(!listeners.size&&timer!==null){clearInterval(timer);timer=null;}};
}
const getSnapshot=()=>snapshot;
const getServerSnapshot=()=>seed;
export function usePromotion(args){
 const feed=useSyncExternalStore(subscribe,getSnapshot,getServerSnapshot);
 return selectPromotion(feed,args);
}
export function PromotionTerms({programId,speed,state,zip,planId,providerLevel=false,eligible=true,terms,sourceUrl,className="fin-offer-terms"}){
 const promo=usePromotion({programId,speed,state,zip,planId,providerLevel,eligible});
 return <details className={className+(promo?" fin-promo-inline":"")}><summary data-testid={promo?"inline-promotion":undefined} title={promo?.terms} aria-label={promo?promo.label+" — offer terms":"Offer terms"}>{promo?promo.label:"Offer terms"}</summary><span>{terms}{promo&&<><br/><strong>{promo.headline}:</strong> {promo.terms} <a href={promo.sourceUrl} target="_blank" rel="noopener noreferrer">Promotion terms</a></>}{sourceUrl&&<> <a href={sourceUrl}>Provider price source</a></>}</span></details>;
}
