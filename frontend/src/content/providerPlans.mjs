import { getPublishedPartnerGuide, PARTNER_PROGRAMS, INTERNET4ALL_RETAIL_PLANS } from "../data/commercial/shoppingPriceCatalog.mjs";

const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const dollars = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null;

// These are site brand IDs, not FCC operator IDs. Metronet's retail successor is
// T-Mobile Fiber; its old, separate Metronet pricing must not be mixed in.
const ORIGINAL_CATALOG_ALIASES = {
  att: ['att'], spectrum: ['spectrum'], xfinity: ['xfinity'],
  verizon: ['verizon'], frontier: ['frontier'], brightspeed: ['brightspeed'],
  optimum: ['optimum'], kinetic: ['kinetic'], metronet: ['tmobile'],
  tmobile: ['tmobile-5g'], starlink: ['starlink'], hughesnet: ['hughesnet'],
  viasat: ['viasat'], altafiber: ['altafiber'],
};

/** Collect sales-program plan prices first; use the existing Internet4All
 * retail catalog to supply missing brands and speed tiers. Prices are
 * advertised examples and selections go to our order-request form.
 * Never read private compensation schedules into public content.
 */
export function getProviderPlanExamples(brandId, state = "", technology = "") {
  if (technology === 'dsl') return PARTNER_PROGRAMS.filter(p=>p.brandId===brandId && p.featuredInSearch).flatMap(program=>{
    const guide=getPublishedPartnerGuide(program.id,state,'dsl');
    return (guide?.plans || []).map((p,index)=>({planId:`published-${program.id}-dsl-${index}`,programId:program.id,programName:program.name,
      name:`${program.name} · Home Internet`,shortName:'Unlimited Data',technology:'dsl',downloadMbps:null,priceMonthly:p.monthlyUsd,
      checkedOn:guide.verifiedOn,sourceUrl:guide.sourceUrl,terms:guide.terms,sourceType:'PROVIDER_PUBLISHED_OFFER',isDemo:false,isHistoricalExample:false}));
  });
  const programs = PARTNER_PROGRAMS.filter(p => p.brandId === brandId);
  const seenNames = new Set();
  const mainSpeeds = new Set();
  const mainNames = new Set();
  const plans = [];
  // Fresh provider-published plans take precedence over October Internet4All snapshots.
  for (const program of programs) {
    const published = getPublishedPartnerGuide(program.id, state);
    if (!published) continue;
    for (const [index, p] of published.plans.entries()) {
      const price = dollars(p.monthlyUsd);
      if (!price) continue;
      const tier = slug(p.name);
      mainNames.add(tier);
      if (p.downloadMbps) mainSpeeds.add(p.downloadMbps);
      plans.push({ planId:`published-${program.id}-${index}`, programId:program.id,
        programName:program.name, name:`${program.name} · ${p.name}`, shortName:p.name,
        technology:program.technology || p.technology || null, downloadMbps:p.downloadMbps, priceMonthly:price, checkedOn:published.verifiedOn,
        sourceUrl:p.sourceUrl || published.sourceUrl, terms:published.terms,
        marketSpecificPromotion:p.marketSpecificPromotion === true,
        marketScope:p.marketScope || '',
        sourceType:"PROVIDER_PUBLISHED_OFFER", isDemo:false, isHistoricalExample:false });
    }
  }
  for (const program of programs) {
    for (const [index,p] of (program.priceExamples || []).entries()) {
      const price = dollars(p.monthlyUsd);
      if (price === null || !p.name) continue;
      const fingerprint = `${program.id}|${slug(p.name)}|${p.downloadMbps}|${price.toFixed(2)}`;
      if (seenNames.has(fingerprint)) continue;
      seenNames.add(fingerprint);
      // Preserve distinct older plan tiers below, but never duplicate fresh published tiers.
      if (mainNames.has(slug(p.name))) continue;
      mainNames.add(slug(p.name));
      if (Number.isFinite(p.downloadMbps) && p.downloadMbps > 0) mainSpeeds.add(Number(p.downloadMbps));
      plans.push({
        planId:`snapshot-${program.id}-${index}`,
        programId:program.id, programName:program.name,
        name:`${program.name} · ${p.name}`, shortName:p.name,
        technology:program.technology || p.technology || null, downloadMbps:Number.isFinite(p.downloadMbps) ? p.downloadMbps : null,
        priceMonthly:price, checkedOn:p.checkedOn || null,
        terms:p.terms || '', marketScope:p.marketScope || '',
        sourceType:p.sourceType || 'PARTNER_PUBLIC_PRICE_SNAPSHOT',
        isDemo:false, isHistoricalExample:true,
      });
    }
  }

  const originalProviders = INTERNET4ALL_RETAIL_PLANS.providers || {};
  const archiveNames = new Set();
  for (const catalogId of ORIGINAL_CATALOG_ALIASES[brandId] || [brandId]) {
    const catalog = originalProviders[catalogId];
    if (!catalog) continue;
    for (const [index,p] of (catalog.plans || []).entries()) {
      const price = dollars(p.price_monthly);
      if (price === null || !p.name) continue;
      const speed = Number.isFinite(p.download_mbps) ? p.download_mbps : null;
      const fingerprint = `${slug(p.name)}|${price.toFixed(2)}`;
      if (archiveNames.has(fingerprint) || mainNames.has(slug(p.name))) continue;
      archiveNames.add(fingerprint);
      // A sales-program snapshot takes priority if it covers the same speed.
      // Keep distinct unpriced-speed plan names (e.g. T-Mobile 5G tiers).
      if (speed !== null && mainSpeeds.has(Number(speed))) continue;
      plans.push({
        planId:`internet4all-${catalogId}-${slug(p.plan_id || p.name || index)}`,
        programId:catalogId, programName:catalog.name || brandId,
        name:`${catalog.name || brandId} · ${p.name}`, shortName:p.name,
        technology:p.technology || null, downloadMbps:speed, priceMonthly:price, checkedOn:catalog.recorded || '2026-10',
        terms:p.promo_terms || '', marketScope:p.market_scope || '',
        sourceType:'INTERNET4ALL_ORIGINAL_RETAIL_CATALOG',
        isDemo:false, isHistoricalExample:true,
      });
    }
  }
  // Standard current plan examples first; address-dependent promo examples next;
  // archived/historical plans last. Never auto-preselect a select-market promo.
  plans.sort((a,b) => Number(a.isHistoricalExample)-Number(b.isHistoricalExample) ||
    Number(a.marketSpecificPromotion)-Number(b.marketSpecificPromotion) ||
    a.priceMonthly-b.priceMonthly || (a.downloadMbps||0)-(b.downloadMbps||0) || a.name.localeCompare(b.name));
  return plans;
}

/** Add original Internet4All retail plans when a local offer source lacks tiers.
 * ZIP-specific plan selections remain first; no arbitrary provider is injected.
 */
export function mergeRequestPlans(localPlans = [], retailPlans = []) {
  const result = [];
  const seenIds = new Set();
  for (const plan of [...localPlans, ...retailPlans]) {
    if (!plan || plan.isDemo || !plan.planId || !plan.name) continue;
    const tierName = String(plan.shortName || plan.name).split(' · ').pop();
    const speed = Number(plan.downloadMbps) || 0;
    const family = plan.programId || "";
    const tierKey = `${slug(tierName)}|${speed}`;
    if (seenIds.has(plan.planId) || result.some(previous => {
      const previousName = String(previous.shortName || previous.name).split(" · ").pop();
      return `${slug(previousName)}|${Number(previous.downloadMbps)||0}` === tierKey &&
        (!family || !previous.programId || family===previous.programId);
    })) continue;
    seenIds.add(plan.planId);
    result.push(plan);
  }
  return result;
}

/** Plan selection is always a request on this site; no carrier checkout is implied. */
export function providerPageRequestOffer(brandId, brandName, plans = getProviderPlanExamples(brandId)) {
  const programIds = [...new Set(plans.map(p => p.programId).filter(Boolean))];
  return plans.length ? {
    providerId:brandId, providerName:brandName, programId:programIds.length === 1 ? programIds[0] : null, plans,
    technology:plans.length && plans.every(p=>p.technology==='dsl') ? 'dsl' : null,
    sellable:false, source:'internet4all_retail_plan_selection', orderHref:null,
  } : null;
}

/** Preserve the regional shopping scope, even when a ZIP feed returns another service family.
 * A scoped offer is always an inquiry, never a live checkout. */
export function regionalRequestOffer(brandId,brandName,plans=[],{programIds=[],technologies=[],zips=[]}={}) {
  const ids=[...new Set(programIds.filter(Boolean))];
  const base=providerPageRequestOffer(brandId,brandName,plans)||{providerId:brandId,providerName:brandName,plans:[],sellable:false,orderHref:null};
  return {...base,programId:ids.length===1?ids[0]:base.programId||null,technology:technologies.length===1?technologies[0]:base.technology||null,requestScope:{zips:[...new Set(zips.filter(z=>/^\d{5}$/.test(z)))],programIds:ids,technologies:[...new Set(technologies.filter(Boolean))]}};
}

export function providerPriceHeadline(plans) {
  if (!plans?.length) return null;
  const prices = plans.filter(p=>!p.marketSpecificPromotion).map(p=>p.priceMonthly).filter(p=>Number.isFinite(p) && p>0);
  return prices.length ? { from:Math.min(...prices), to:Math.max(...prices), planCount:prices.length } : null;
}

/** Checkout is a request, not a live carrier quote. Prefer current priced tiers
 * within the already-authorized service scope. Never offer duplicate archive
 * rows alongside current prices; keep dated references only when no current
 * priced choices are available. Retain original plan IDs and terms. */
export function checkoutRequestPlans(localPlans=[],retailPlans=[]){
  const merged=mergeRequestPlans(localPlans,retailPlans);
  const priced=p=>Number.isFinite(p.priceMonthly)&&p.priceMonthly>0;
  const current=merged.filter(p=>!p.isHistoricalExample&&!p.informationalOnly&&priced(p));
  const candidates=current.length?current:merged.filter(p=>p.isHistoricalExample&&priced(p)&&!p.informationalOnly);
  const seen=new Set();
  return candidates.filter(p=>{
    const speed=Number(p.downloadMbps)||0;
    const technology=p.technology||'';
    const key=JSON.stringify([p.programId||'',technology,speed||slug(p.shortName||p.name),p.priceMonthly,Boolean(p.marketSpecificPromotion),p.marketSpecificPromotion?p.marketScope||'':'']);
    if(seen.has(key))return false;seen.add(key);return true;
  });
}
