import { validLocalZips,reconcileAreaPrograms } from './localProviderVisibility.mjs';
import { expandXfinityFootprint, expandViasatFootprint } from '../data/commercial/allSpeedMarketPolicy.mjs';
/** State-sharded DIRECT network projection. The owner-authorized Xfinity footprint may produce an area candidate, never address qualification. */
export function readLocalShoppingIndex(doc,zips,state) {
 if(doc?.schema!=='fin.local-shopping.v1'||doc.state!==state||!doc.zips)return null;
 const list=validLocalZips(zips);const localNetworkRows=[],feeds=[],missingZips=[];
 for(const zip of list){const row=doc.zips[zip];if(!row||!Array.isArray(row.n)||!Array.isArray(row.p)){missingZips.push(zip);continue;}
  for(const [id,brandId,name,technology,maxDownMbps,reach] of row.n)localNetworkRows.push({zip,id,brandId,name,technology,maxDownMbps,reach});
  const projected = row.n.map(([id,brandId,name,technology,maxDownMbps,reach])=>({id,technology,reach}));
  const candidates = row.p.map(([provider,technology,rank,status,order_href])=>({provider,technology,rank,status,order_href,address_qualified:false}));
  feeds.push({zip,data:{state,candidates:expandViasatFootprint(expandXfinityFootprint(candidates,projected),projected)}});
 }
 return {localNetworkRows,localShoppingZips:list,partnerCityEvidence:reconcileAreaPrograms({},feeds,state),...(missingZips.length?{missingZips}:{})};
}
