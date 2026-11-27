import { getConsumerBrands } from '../adapters/providerCityAdapter';
import { getProviderRegistry } from './providerRegistry';
import { getProviderMarketZipIndex } from '../adapters/providerMarketIndex';
import type { ProviderProfile } from '../../types/provider';

const LOGOS:Record<string,string>={tmobile:'/provider-logos/tmobile-5g-logo.webp'};
export type ConsumerProfile = ProviderProfile & { sourceOperatorIds: string[]; verifiedNetworkBrand: boolean };
let cache:Promise<Record<string,ConsumerProfile>>|null=null;
/** The consumer brand catalog is explicit and separate from FCC reporter identity. */
export async function getConsumerBrandProfiles():Promise<Record<string,ConsumerProfile>> {
  if(!cache){
    cache=Promise.all([getConsumerBrands(),getProviderRegistry(),getProviderMarketZipIndex()]).then(([brands,registry,index])=>{
      const out:Record<string,ConsumerProfile>={};
      for(const [id,b] of Object.entries(brands)) {
        const sourceOperatorIds=b.operator_ids.filter(op=>registry[op] && index.providers[op]);
        if(!sourceOperatorIds.length)continue;
        const base=registry[sourceOperatorIds[0]];
        const zips=new Set(sourceOperatorIds.flatMap(op=>index.providers[op].zips));
        out[id]={...base,id,name:b.name,shortName:b.name,logoUrl:LOGOS[id]||base.logoUrl,
          technologies:[...new Set(sourceOperatorIds.flatMap(op=>registry[op].technologies))],
          marketZips:[...zips].slice(0,30),marketZipCount:zips.size,sourceOperatorIds,verifiedNetworkBrand:true};
      }
      return out;
    });
    cache.catch(()=>{cache=null});
  }
  return cache;
}
export async function getConsumerBrandProfile(id:string):Promise<ConsumerProfile|null> {
  return (await getConsumerBrandProfiles())[id] ?? null;
}
export async function listConsumerBrandProfiles():Promise<ConsumerProfile[]> {
  return Object.values(await getConsumerBrandProfiles()).sort((a,b)=>a.name.localeCompare(b.name));
}
