import { getProviderPlanExamples } from './providerPlans.mjs';
/**
 * Editorially selected, one-directional provider comparisons. These are consumer
 * brands, not arbitrary FCC operator IDs. All pairs must have real overlapping
 * ZIP evidence before entering the sitemap. Reversed URLs stay viewable but
 * canonicalize to the single selected route and are not indexed.
 */
import {EDITORIAL_COMPARISON_PAIRS} from './comparisonRoutes.mjs';
export {EDITORIAL_COMPARISON_PAIRS} from './comparisonRoutes.mjs';

export const comparisonPath = (a,b) => {
  const selected = EDITORIAL_COMPARISON_PAIRS.find(([x,y]) =>
    (x===a && y===b) || (x===b && y===a));
  return `/compare/${(selected || [a,b]).join('-vs-')}`;
};

/** Use actual reported overlap and clearly labeled plan examples when present. Historical price examples are not live/address-qualified offers. */
// Existing consumer matchups are useful when real scoped network overlap exists.
export function comparisonEligibility(a,b,sharedCount,plansA=getProviderPlanExamples(a),plansB=getProviderPlanExamples(b)) {
  if (!EDITORIAL_COMPARISON_PAIRS.some(([x,y])=>x===a&&y===b))
    return {eligible:false,reason:'pair_not_editorially_selected'};
  if (!Number.isFinite(sharedCount) || sharedCount<1)
    return {eligible:false,reason:'insufficient_reported_shared_zip_evidence'};
  const usable=plans=>plans.filter(p=>!p.marketSpecificPromotion && Number.isFinite(p.priceMonthly)&&p.priceMonthly>0 &&
      Number.isFinite(p.downloadMbps)&&p.downloadMbps>0 && p.checkedOn && p.sourceType);
  const left=usable(plansA||[]),right=usable(plansB||[]);
  if (!left.length || !right.length)
    return {eligible:true,reason:'reported_overlap_address_check_no_comparable_price_examples'};
  const cheapestA=[...left].sort((x,y)=>x.priceMonthly-y.priceMonthly)[0];
  const cheapestB=[...right].sort((x,y)=>x.priceMonthly-y.priceMonthly)[0];
  const speedsA=Math.max(...left.map(x=>x.downloadMbps));
  const speedsB=Math.max(...right.map(x=>x.downloadMbps));
  // Matching starting and maximum rates can still conceal a real, useful
  // like-for-like tier difference (for example, 1 Gig prices).
  // Compare provider-published or sourced prices at identical speed tiers.
  const lowestPriceAtSpeed=(plans,speed)=>Math.min(...plans.filter(p=>p.downloadMbps===speed).map(p=>p.priceMonthly));
  const sharedSpeeds=[...new Set(left.map(p=>p.downloadMbps))].filter(speed=>right.some(p=>p.downloadMbps===speed));
  const differentTier=sharedSpeeds.find(speed=>lowestPriceAtSpeed(left,speed)!==lowestPriceAtSpeed(right,speed));
  if (cheapestA.priceMonthly===cheapestB.priceMonthly && speedsA===speedsB && !differentTier)
    return {eligible:true,reason:'reported_overlap_similar_listed_tiers'};
  return {eligible:true,reason:'distinct_sourced_plan_price_or_speed',
    evidence:{priceA:cheapestA.priceMonthly,priceB:cheapestB.priceMonthly,
      speedA:speedsA,speedB:speedsB,asOfA:cheapestA.checkedOn,asOfB:cheapestB.checkedOn}};
}
export const isComparisonIndexEligible=(a,b,sharedCount,plansA,plansB)=>
  comparisonEligibility(a,b,sharedCount,plansA,plansB).eligible;

const zipSet = (record,index) => new Set((record?.sourceOperatorIds || record?.operator_ids || [])
  .flatMap(op=>index.providers?.[op]?.zips || []));

export function buildApprovedComparisons(brands,index) {
  const records = Array.isArray(brands) ? Object.fromEntries(brands.map(b=>[b.id,b])) : brands;
  const indexCache = new Map();
  const zipsFor = id => {
    if(!indexCache.has(id)) indexCache.set(id,zipSet(records[id],index));
    return indexCache.get(id);
  };
  return EDITORIAL_COMPARISON_PAIRS.flatMap(([a,b]) => {
    if(!records?.[a] || !records?.[b] || a===b) return [];
    const aa=zipsFor(a),bb=zipsFor(b);
    let sharedCount=0;
    const [small,large]=aa.size < bb.size ? [aa,bb] : [bb,aa];
    for(const zip of small) if(large.has(zip)) sharedCount++;
    const assessment=comparisonEligibility(a,b,sharedCount);
    return assessment.eligible ? [{a,b,nameA:records[a].name,nameB:records[b].name,sharedCount,
      evidenceReason:assessment.reason,evidence:assessment.evidence}] : [];
  });
}

/** Exactly two useful, distinct advertised price snapshots for a quick choice.
 * Source-snapshots remain examples, never made into qualified offers.
 */
export function comparisonPlanHighlights(plans=[]) {
  const eligible = plans.filter(p=>!p.marketSpecificPromotion&&!p.isHistoricalExample&&!p.isDemo);
  if(!eligible.length) return [];
  const cheapest=eligible.reduce((a,b)=> b.priceMonthly<a.priceMonthly?b:a);
  const fastest=eligible.reduce((a,b)=>
    (b.downloadMbps||0)>(a.downloadMbps||0) ? b : a);
  return cheapest.planId===fastest.planId ? [cheapest] : [cheapest,fastest];
}

export const labelSpeed = mbps => Number.isFinite(mbps)&&mbps>0
  ? (mbps>=1000 ? `${Number((mbps/1000).toFixed(2))} Gig` : `${mbps} Mbps`)
  : 'Speed varies';
