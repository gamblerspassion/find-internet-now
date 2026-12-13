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
      checkedOn:guide.verifiedOn,sourceUrl:guide.sourceUrl,terms:guide.terms,cardHeadline:p.cardHeadline,sourceType:'PROVIDER_PUBLISHED_OFFER',isDemo:false,isHistoricalExample:false}));
  });
  const programs = PARTNER_PROGRAMS.filter(p => p.brandId === brandId);
  const seenNames = new Set();
  const mainSpeeds = new Set();
  const mainNames = new Set();
  const plans = [];
  // Fresh provider-published plans take precedence over October Internet4All snapshots.
  for (const program of programs) {
    const published = getPublishedPartnerGuide(program.id, state, '', {allowNationalExample: !state});
    if (!published) continue;
    for (const [index, p] of published.plans.entries()) {
      const price = dollars(p.monthlyUsd);
      if (!price) continue;
      const tier = slug(p.name);
      mainNames.add(tier);
      if (p.downloadMbps) mainSpeeds.add(p.downloadMbps);
      plans.push({ planId:`published-${program.id}-${index}`, programId:program.id,
        programName:program.name, name:`${program.name} · ${p.name}`, shortName:p.name,
        technology:program.technology || p.technology || null, downloadMbps:p.downloadMbps, priceMonthly:price, checkedOn:p.verifiedOn || published.verifiedOn,
        sourceUrl:p.sourceUrl || published.sourceUrl, terms:p.terms || published.terms,
        marketSpecificPromotion:p.marketSpecificPromotion === true,
        marketScope:p.marketScope || (published.states.length ? `Select eligible addresses in ${published.states.join(', ')}` : ''),
        availableStates:published.states.length ? [...published.states] : undefined, cardHeadline:p.cardHeadline, priceNote:p.priceNote,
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
  // National Kinetic profile also shows the separately verified copper product.
  if (brandId === 'kinetic' && !state && !technology) plans.push(...getProviderPlanExamples(brandId, '', 'dsl'));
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
 * rows alongside current prices; exclude dated examples from checkout. Retain original plan IDs and terms. */
export function planMatchesRequestState(plan,state='') {
  const st=String(state||'').trim().toUpperCase();
  return Boolean(plan) && (!st || !plan.availableStates?.length || plan.availableStates.includes(st));
}
export function checkoutRequestPlans(localPlans=[],retailPlans=[]){
  // Prefer verified provider-published records over local snapshot rows for the same tier.
  const priced=p=>Number.isFinite(p.priceMonthly)&&p.priceMonthly>0;
  const current=mergeRequestPlans(retailPlans.filter(p=>p.sourceType==='PROVIDER_PUBLISHED_OFFER'),[...localPlans,...retailPlans]).filter(p=>!p.isHistoricalExample&&!p.informationalOnly&&priced(p));
  const seen=new Set();
  return current.filter(p=>{
    const speed=Number(p.downloadMbps)||0;
    const technology=p.technology||'';
    const key=JSON.stringify([p.programId||'',technology,speed||slug(p.shortName||p.name),p.priceMonthly,Boolean(p.marketSpecificPromotion),p.marketSpecificPromotion?p.marketScope||'':'']);
    if(seen.has(key))return false;seen.add(key);return true;
  });
}

// Additional current public residential tiers, checkout only. These prices
// are not address-qualified, do not change starting-price headlines, and never
// authorize a new provider or technology. Keep existing catalog IDs intact.
const CHECKOUT_EXTRA_TIERS = {
  'att-fiber': {technologies:['fiber'], sourceUrl:'https://www.att.com/internet/fiber/', terms:'New-customer promotional rate for 12 months with eligible AutoPay and paperless billing; taxes and fees extra; limited availability.', tiers:[['Internet 5 Gig',5000,100]]},
  't-mobile-fiber': {technologies:['fiber'], sourceUrl:'https://www.t-mobile.com/home-internet/fiber/fiber-internet-deals', terms:'With eligible Fiber AutoPay; $65 without discount; taxes and fees extra; limited availability.', tiers:[['Fiber 500 Mbps',500,55]]},
  spectrum: {technologies:['cable','fiber'], sourceUrl:'https://www.spectrum.com/internet/plans/internet-gig/2-gig', terms:'First-year internet-only promotional price; select areas and eligible new customers only.', tiers:[['Internet 2 Gig',2000,80]]},
  optimum: {technologies:['fiber'], sourceUrl:'https://www.optimum.com/internet?bsp=X&off=NA', terms:'Internet-only introductory price for 12 months with eligible AutoPay and paperless billing; taxes and fees extra; availability varies by address.', tiers:[['Fiber 2 Gig',2000,65],['Fiber 8 Gig',8000,90]]},
  brightspeed: {technologies:['fiber'], sourceUrl:'https://www.brightspeed.com/internet/?gad=1', terms:'With AutoPay and paperless billing; limited availability; confirm promotional eligibility at service address.', tiers:[['Fiber 5 Gig',5000,89.99],['Fiber 8 Gig',8000,119.99]]},
};
export function appendVerifiedCheckoutTiers(plans, technology){
  if(!technology)return plans;
  const extras=[];
  for(const programId of new Set(plans.filter(p=>p.sourceType==='PROVIDER_PUBLISHED_OFFER'&&!p.isHistoricalExample).map(p=>p.programId))){
    const record=CHECKOUT_EXTRA_TIERS[programId];
    if(!record?.technologies.includes(technology))continue;
    const existing=plans.filter(p=>p.programId===programId);
    if(existing.some(p=>p.technology==='dsl'))continue;
    for(const [name,downloadMbps,priceMonthly] of record.tiers){
      if(existing.some(p=>p.downloadMbps===downloadMbps))continue;
      extras.push({planId:`checkout-current-${programId}-${downloadMbps}`,programId,programName:existing[0]?.programName,name,shortName:name,technology,downloadMbps,priceMonthly,sourceType:'PROVIDER_PUBLISHED_OFFER',sourceUrl:record.sourceUrl,checkedOn:'2026-12-05',terms:record.terms,marketSpecificPromotion:true,marketScope:'Select qualifying addresses only',isDemo:false,isHistoricalExample:false});
    }
  }
  return [...plans,...extras];
}
