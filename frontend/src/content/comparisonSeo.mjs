import { getProviderPlanExamples } from './providerPlans.mjs';
/**
 * Editorially selected, one-directional provider comparisons. These are consumer
 * brands, not arbitrary FCC operator IDs. All pairs must have real overlapping
 * ZIP evidence before entering the sitemap. Reversed URLs stay viewable but
 * canonicalize to the single selected route and are not indexed.
 */
export const EDITORIAL_COMPARISON_PAIRS = Object.freeze([
  ['att','xfinity'],
  ['att','spectrum'],
  ['spectrum','frontier'],
  ['spectrum','xfinity'],
  ['att','frontier'],
  ['frontier','brightspeed'],
  ['spectrum','brightspeed'],
  ['xfinity','frontier'],
  ['xfinity','brightspeed'],
  ['att','brightspeed'],
  ['att','optimum'],
  ['frontier','optimum'],
  ['spectrum','optimum'],
  ['xfinity','optimum'],
  ['verizon','tmobile'],
  ['verizon','xfinity'],
  ['spectrum','verizon'],
  ['kinetic','spectrum'],
  ['brightspeed','kinetic'],
  ['optimum','kinetic'],
  ['att','kinetic'],
  ['metronet','spectrum'],
  ['metronet','frontier'],
  ['metronet','brightspeed'],
  ['metronet','att'],
  ['kinetic','frontier'],
  ['starlink','tmobile'],
]);

export const comparisonPath = (a,b) => {
  const selected = EDITORIAL_COMPARISON_PAIRS.find(([x,y]) =>
    (x===a && y===b) || (x===b && y===a));
  return `/compare/${(selected || [a,b]).join('-vs-')}`;
};

/** Only a pair with a demonstrable, source-labelled difference in its
 * listed plan examples earns an organic landing page. Overlap alone never
 * qualifies. Historical price examples are not live/address-qualified offers. */
// Three formerly unqualified comparisons gained price evidence after the
// November partner pricing refresh. Keep the 18-page editorially approved
// comparison release stable until these new pages receive their own review.
// This guard applies only to SEO selection, not to provider price shopping.
const PENDING_NEW_COMPARISON_REVIEW = new Set([
  'verizon|tmobile', 'verizon|xfinity', 'spectrum|verizon',
]);
export function comparisonEligibility(a,b,sharedCount,plansA=getProviderPlanExamples(a),plansB=getProviderPlanExamples(b)) {
  if (!EDITORIAL_COMPARISON_PAIRS.some(([x,y])=>x===a&&y===b))
    return {eligible:false,reason:'pair_not_editorially_selected'};
  if (PENDING_NEW_COMPARISON_REVIEW.has(`${a}|${b}`))
    return {eligible:false,reason:'pending_pair_editorial_review'};
  if (!Number.isFinite(sharedCount) || sharedCount<40)
    return {eligible:false,reason:'insufficient_reported_shared_zip_evidence'};
  const usable=plans=>plans.filter(p=>!p.marketSpecificPromotion && Number.isFinite(p.priceMonthly)&&p.priceMonthly>0 &&
      Number.isFinite(p.downloadMbps)&&p.downloadMbps>0 && p.checkedOn && p.sourceType);
  const left=usable(plansA||[]),right=usable(plansB||[]);
  if (!left.length || !right.length)
    return {eligible:false,reason:'missing_comparable_sourced_plan_examples'};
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
    return {eligible:false,reason:'no_material_pair_specific_difference'};
  return {eligible:true,reason:'distinct_sourced_plan_price_or_speed',
    evidence:{priceA:cheapestA.priceMonthly,priceB:cheapestB.priceMonthly,
      speedA:speedsA,speedB:speedsB,asOfA:cheapestA.checkedOn,asOfB:cheapestB.checkedOn}};
}
export const isComparisonIndexEligible=(a,b,sharedCount,plansA,plansB)=>
  comparisonEligibility(a,b,sharedCount,plansA,plansB).eligible;

const zipSet = (record,index) => new Set((record?.sourceOperatorIds || record?.operator_ids || [])
  .flatMap(op=>index.providers?.[op]?.zips || []));

const EXISTING_PUBLISHED_PAIR_KEYS = new Set(['att|xfinity','att|spectrum','att|frontier','frontier|brightspeed','xfinity|frontier','xfinity|brightspeed','att|brightspeed','att|optimum','frontier|optimum','xfinity|optimum','brightspeed|kinetic','optimum|kinetic','att|kinetic','metronet|frontier','metronet|brightspeed','metronet|att','kinetic|frontier','starlink|tmobile']);
export function buildApprovedComparisons(brands,index) {
  const records = Array.isArray(brands) ? Object.fromEntries(brands.map(b=>[b.id,b])) : brands;
  const indexCache = new Map();
  const zipsFor = id => {
    if(!indexCache.has(id)) indexCache.set(id,zipSet(records[id],index));
    return indexCache.get(id);
  };
  return EDITORIAL_COMPARISON_PAIRS.flatMap(([a,b]) => {
    if(!EXISTING_PUBLISHED_PAIR_KEYS.has(`${a}|${b}`) || !records?.[a] || !records?.[b] || a===b) return [];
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
