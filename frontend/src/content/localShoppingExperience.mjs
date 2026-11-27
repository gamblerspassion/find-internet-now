/** Presentation rules, not service authorization. */
import {availableShoppingTypes,matchesShoppingType} from './localShoppingFilters.mjs';
export function shoppingFilterCounts(options=[]){return availableShoppingTypes(options).map(([id,label])=>({id,label,count:options.filter(o=>matchesShoppingType(o,id)).length}));}
export const isFeaturedOption=o=>Boolean(o?.partnerCandidate||o?.offer?.sellable===true||o?.checkoutHref);
export function comparisonDefaults(options=[]){const unique=[...new Set(options.filter(o=>o.providerId).map(o=>o.providerId))];return [unique[0]||'',unique[1]||''];}
export function reportedProviderDestination(p){const zip=p?.zips?.find(z=>/^\d{5}$/.test(z));return zip?`/zip/${zip}#compare`:'/providers';}
export function localOptionMetrics(options=[]){return {featured:options.filter(isFeaturedOption).length,other:options.filter(o=>!isFeaturedOption(o)).length,types:availableShoppingTypes(options).filter(([id])=>id!=='all').length};}
