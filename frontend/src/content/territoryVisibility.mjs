/** Owner's commercial territory rule for Spectrum. FCC research records remain
 * intact in the source dataset; customer-facing shopping and SEO routes are scoped.
 * All other provider display order and geographic matching rules are unchanged.
 */
import { SPECTRUM_METRO_ZIPS, SPECTRUM_METRO_REPORTED_ZIPS, SPECTRUM_METRO_CITY_SLUGS } from './spectrumOhioMetroZips.mjs';

export const spectrumZipIsInSalesMarket = zip => SPECTRUM_METRO_ZIPS.has(String(zip || '').padStart(5,'0'));
export const spectrumReportedZipIsInSalesMarket = zip => SPECTRUM_METRO_REPORTED_ZIPS.has(String(zip || '').padStart(5,'0'));
export const spectrumCityIsInSalesMarket = (state,citySlug) => String(state||'').toUpperCase()==='OH' && SPECTRUM_METRO_CITY_SLUGS.has(String(citySlug||''));
export function isBrandInSalesMarket(brand,state,zip='',citySlug='') {
  if (String(brand||'').toLowerCase() !== 'spectrum') return true;
  if (String(state||'').toUpperCase()!=='OH') return false;
  return zip ? spectrumZipIsInSalesMarket(zip) : spectrumCityIsInSalesMarket(state,citySlug);
}
const mentionsSpectrum = x => /\bspectrum\b/i.test(typeof x === 'string' ? x : JSON.stringify(x ?? ''));
const matchesBrand = (r) => String(r?.brand_id || r?.brandId || r?.providerId || r?.operator_key || r?.provider_id || r?.name || r?.provider_name || r?.reporter || '').toLowerCase() === 'spectrum';

export function scopeZipMarketingResult(result,zip) {
  if (spectrumZipIsInSalesMarket(zip) || !result) return result;
  const market=result.market;
  const data=market?.data;
  const nonSpectrum=(xs=[])=>Array.isArray(xs)?xs.filter(x=>!matchesBrand(x)&&!mentionsSpectrum(x)):xs;
  const updated=data ? {
    ...data,
    networks:nonSpectrum(data.networks),
    findings:nonSpectrum(data.findings),
    source:data.source ? {...data.source,
      networks:nonSpectrum(data.source.networks),
      findings:nonSpectrum(data.source.findings),
      local_answer:mentionsSpectrum(data.source.local_answer) ? '' : data.source.local_answer,
      hero:data.source.hero ? {...data.source.hero,
        featured_provider:mentionsSpectrum(data.source.hero.featured_provider)?null:data.source.hero.featured_provider,
        alternative_providers:nonSpectrum(data.source.hero.alternative_providers)} : data.source.hero,
    } : data.source,
    research:data.research ? {...data.research,
      faqs:nonSpectrum(data.research.faqs),
      buyingGuidance:nonSpectrum(data.research.buyingGuidance),
      summary:mentionsSpectrum(data.research.summary)?'Compare internet options near you and request plans for your address.':data.research.summary,
    }:data.research,
  } : data;
  const shop=result.shoppingIntelligence ? {...result.shoppingIntelligence,cards:nonSpectrum(result.shoppingIntelligence.cards)} : result.shoppingIntelligence;
  const blueprint=result.blueprint ? {...result.blueprint,
    lead_research:mentionsSpectrum(result.blueprint.lead_research)?null:result.blueprint.lead_research,
    supporting_research:nonSpectrum(result.blueprint.supporting_research),
    comparison_provider_ids:(result.blueprint.comparison_provider_ids||[]).filter(x=>x!=='spectrum'),
  }:result.blueprint;
  const e=result.editorialDecision ? {...result.editorialDecision,
    comparison_provider_ids:(result.editorialDecision.comparison_provider_ids||[]).filter(x=>x!=='spectrum'),
    selected:nonSpectrum(result.editorialDecision.selected),
  }:result.editorialDecision;
  const offers=result.offers ? {...result.offers,
    offers:(result.offers.offers||[]).filter(x=>!matchesBrand(x)&&!mentionsSpectrum(x.providerName)),
    featuredProviderId:result.offers.featuredProviderId==='spectrum'?null:result.offers.featuredProviderId
  }:result.offers;
  return {...result,market:market?{...market,data:updated}:market,
    offers,shoppingIntelligence:shop,blueprint,editorialDecision:e,
    commercialCandidates:result.commercialCandidates?{...result.commercialCandidates,candidates:nonSpectrum(result.commercialCandidates.candidates)}:result.commercialCandidates,
    registry:Object.fromEntries(Object.entries(result.registry||{}).filter(([key,row])=>key!=='spectrum'&&!matchesBrand(row)))};
}
export function scopeCityBrands(brands,state,citySlug) {
  if (spectrumCityIsInSalesMarket(state,citySlug) || (String(state).toUpperCase()==='OH' && (brands?.spectrum?.reported_zips||[]).some(spectrumReportedZipIsInSalesMarket))) return brands || {};
  return Object.fromEntries(Object.entries(brands||{}).filter(([id])=>id!=='spectrum'));
}
export function scopePartnerCityEvidence(programs,state,citySlug) {
  return spectrumCityIsInSalesMarket(state,citySlug) ? programs : Object.fromEntries(Object.entries(programs||{}).filter(([id])=>id!=='spectrum'));
}
export function scopeAreaOverview(overview,kind) {
  if (!overview) return overview;
  const allowed=kind==='city' && (spectrumCityIsInSalesMarket(overview.state,overview.citySlug) || (String(overview.state).toUpperCase()==='OH' && (overview.zips||[]).some(z=>spectrumReportedZipIsInSalesMarket(z.zip))));
  if (allowed)return overview;
  return {...overview,
    networkRollup:(overview.networkRollup||[]).filter(n=>!matchesBrand(n)),
    cityNetworkComparison:mentionsSpectrum(overview.cityNetworkComparison)?null:overview.cityNetworkComparison,
    // ZIP-level local comparison cards can also identify a marketed brand.
    // Keep the original FCC source records; scope the shopping presentation.
    cityZipNetworkSnapshot:(overview.cityZipNetworkSnapshot||[]).filter(x=>!mentionsSpectrum(x.provider)),
    marketIntelligence:overview.marketIntelligence ? {...overview.marketIntelligence,
      exampleLocalFindings:(overview.marketIntelligence.exampleLocalFindings||[]).filter(x=>!mentionsSpectrum(x))
    }:overview.marketIntelligence,
  };
}
export function scopeProviderCityRecord(record) {
  if (!record) return record;
  if (record.brand_id==='spectrum') {
    if(!spectrumCityIsInSalesMarket(record.state,record.city_slug))return null;
    const reported=(record.reported_zips||[]).filter(spectrumReportedZipIsInSalesMarket);
    if(!reported.length)return null;
    return {...record,reported_zips:reported,reported_zip_count:reported.length,
      local_zip_difference:record.local_zip_difference && spectrumReportedZipIsInSalesMarket(record.local_zip_difference.higher_zip) && spectrumReportedZipIsInSalesMarket(record.local_zip_difference.lower_zip)?record.local_zip_difference:null};
  }
  return isBrandInSalesMarket('spectrum',record.state,'',record.city_slug) ? record : {...record,
    alternatives:(record.alternatives||[]).filter(a=>a.brand_id!=='spectrum'),
    local_competitor_contrast:record.local_competitor_contrast?.alternative_brand_id==='spectrum'?null:record.local_competitor_contrast};
}
export function scopeProviderStateRecord(record,brand,state) {
  if (!record || brand!=='spectrum')return record;
  if (String(state||'').toUpperCase()!=='OH')return null;
  const cities=(record.cities||[]).filter(c=>spectrumCityIsInSalesMarket('OH',c.city_slug));
  const differences=(record.within_city_variations||[]).filter(c=>spectrumCityIsInSalesMarket('OH',c.city_slug)&&spectrumReportedZipIsInSalesMarket(c.higher_zip)&&spectrumReportedZipIsInSalesMarket(c.lower_zip));
  return {...record,cities,city_count:cities.length,reported_zip_count:SPECTRUM_METRO_REPORTED_ZIPS.size,within_city_variations:differences};
}
export function scopeSpectrumProviderZips(brand,zips) {
  return brand==='spectrum' ? (zips||[]).filter(spectrumReportedZipIsInSalesMarket) : (zips||[]);
}
export function scopeSpectrumProfile(profile) {
  if (!profile || profile.id!=='spectrum')return profile;
  const zips=scopeSpectrumProviderZips('spectrum',profile.marketZips||[]);
  return {...profile,marketZips:zips,marketZipCount:SPECTRUM_METRO_REPORTED_ZIPS.size};
}
export function scopeSpectrumDirectory(cities,brand) {
  return brand!=='spectrum'?(cities||[]):(cities||[]).filter(c=>spectrumCityIsInSalesMarket(c.state,c.city_slug));
}
export function scopeSpectrumIndex(index) {
  if (!index?.providers?.spectrum)return index;
  return {...index,providers:{...index.providers,spectrum:{...index.providers.spectrum,zips:scopeSpectrumProviderZips('spectrum',index.providers.spectrum.zips)}}};
}
