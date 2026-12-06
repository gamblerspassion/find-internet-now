import {useEffect,useState} from "react";
import {siteConfig} from "@/config/site";
import seed from "@/data/commercial/activePromotions.json";
import {selectPromotion} from "@/content/promotionDisplay.mjs";
import "./PromotionTerms.css";
let cached=null,pending=null,loadedAt=0;
function load(){
 if(cached&&Date.now()-loadedAt<300000)return Promise.resolve(cached);
 if(!pending)pending=fetch(siteConfig.marketDataBaseUrl.replace(/\/$/,"")+"/promotions/current.json",{cache:"default",signal:AbortSignal.timeout(4500)})
 .then(async r=>{if(!r.ok)throw Error("unavailable");const v=await r.json();if(v.schema!=="fin-active-promotions-v1"||!Array.isArray(v.offers))throw Error("invalid feed");return v;})
 .catch(()=>seed).then(v=>{cached=v;loadedAt=Date.now();return v;}).finally(()=>{pending=null;});
 return pending;
}
export function usePromotion(args){
 const [feed,setFeed]=useState(cached||seed);
 useEffect(()=>{let alive=true;const refresh=()=>load().then(v=>{if(alive)setFeed({...v});});refresh();const timer=setInterval(refresh,300000);return()=>{alive=false;clearInterval(timer);};},[]);
 return selectPromotion(feed,args);
}
export function PromotionTerms({programId,speed,state,providerLevel=false,eligible=true,terms,sourceUrl,className="fin-offer-terms"}){
 const promo=usePromotion({programId,speed,state,providerLevel,eligible});
 return <details className={className+(promo?" fin-promo-inline":"")}><summary data-testid={promo?"inline-promotion":undefined} title={promo?.terms} aria-label={promo?promo.label+" — offer terms":"Offer terms"}>{promo?promo.label:"Offer terms"}</summary><span>{terms}{promo&&<><br/><strong>{promo.headline}:</strong> {promo.terms} <a href={promo.sourceUrl} target="_blank" rel="noopener noreferrer">Promotion terms</a></>}{sourceUrl&&<> <a href={sourceUrl}>Provider price source</a></>}</span></details>;
}
