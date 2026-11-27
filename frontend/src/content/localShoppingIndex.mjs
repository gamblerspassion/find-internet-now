import { validLocalZips,reconcileAreaPrograms } from './localProviderVisibility.mjs';
/** State-sharded, presentation-only index. Never infer eligibility from network rows. */
export function readLocalShoppingIndex(doc,zips,state) {
 if(doc?.schema!=='fin.local-shopping.v1'||doc.state!==state||!doc.zips)return null;
 const list=validLocalZips(zips);const localNetworkRows=[],feeds=[];
 for(const zip of list){const row=doc.zips[zip];if(!row)continue;if(!Array.isArray(row.n)||!Array.isArray(row.p))return null;
  for(const [id,brandId,name,technology,maxDownMbps,reach] of row.n)localNetworkRows.push({zip,id,brandId,name,technology,maxDownMbps,reach});
  feeds.push({zip,data:{state,candidates:row.p.map(([provider,technology,rank,status,order_href])=>({provider,technology,rank,status,order_href,address_qualified:false}))}});
 }
 return {localNetworkRows,localShoppingZips:list,partnerCityEvidence:reconcileAreaPrograms({},feeds,state)};
}
