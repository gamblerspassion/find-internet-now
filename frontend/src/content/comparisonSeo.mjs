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

// Product-specific buying questions, not unverified availability or pricing claims.
const brandChecks=Object.freeze({
 att:'Separate AT&T Fiber, Internet Air and legacy copper. Check the quoted connection type and upload tier before comparing prices.',
 verizon:'Separate Fios from Verizon 5G Home. Verify the advertised speed range, mobile bundle qualification and gateway or fiber installation.',
 tmobile:'Check T-Mobile Home Internet signal, gateway placement, peak-hour capacity, mobile discount requirements and the applicable service tier.',
 metronet:'Check T-Mobile Fiber availability under the local network identity, symmetric speeds, installation terms and any offer-specific fees.',
 spectrum:'Compare the Cincinnati–Dayton territory plan, upload tier, router charges and the regular price after introductory terms.',
 xfinity:'Distinguish cable or fiber and prepaid NOW service. Verify the quoted upload tier, data policy, gateway fees and promotional expiration.',
 frontier:'Confirm whether the quoted connection is Frontier Fiber or legacy copper. Compare upload speeds and equipment terms for the actual tier.',
 brightspeed:'Confirm whether the residence is served by Brightspeed fiber or copper; compare installation and the quoted upload tier.',
 kinetic:'Confirm Kinetic fiber versus legacy DSL and check upload speed, introductory terms and installation at the service address.',
 optimum:'Distinguish Optimum fiber from cable, then compare upload speeds, equipment charges and the regular monthly rate.',
 altafiber:'Confirm the serviceable fiber address and quoted tier, installation charges, router terms and recurring cost.',
 starlink:'Check sky obstructions, the residential service tier, upfront dish and mounting costs, and expected latency.',
 hughesnet:'Check satellite equipment, installation, priority data allowances, latency and any early termination terms in the selected plan.',
 viasat:'Check satellite service tier, equipment and installation, data-management terms, latency and the full monthly price.'
});
export function comparisonBuyingChecks(a,b){
 const ids=[a?.id,b?.id],key=[...ids].sort().join(':');
 const pairNotes={
  'tmobile:verizon':'For a 5G-to-5G decision, compare actual indoor signal, evening performance and the total bill with and without mobile discounts. Fios is a separate wired alternative.',
  'att:xfinity':'If AT&T Fiber and Xfinity cable are both available, compare upload speeds and like-for-like prices. AT&T Internet Air or legacy copper requires a different comparison.',
  'att:verizon':'First identify the actual AT&T and Verizon products. A Fiber-versus-Fios decision is not the same as comparing Internet Air and Verizon 5G Home.',
  'hughesnet:starlink':'Compare installation visibility, hardware cost, data policies and real-world latency needs, rather than assuming that all satellite products behave alike.',
  'metronet:tmobile':'Compare T-Mobile Fiber with T-Mobile 5G Home as separate technologies; do not transfer fiber prices or serviceability to the wireless product.',
  'frontier:verizon':'Compare Frontier Fiber and Fios at the same speed where both are offered; if only Verizon 5G Home is available, account for wireless capacity instead.',
  'spectrum:tmobile':'Compare the actual cable upload tier with the wireless gateway speed range, mobile discounts and evening congestion in the Cincinnati–Dayton market.'
 };
 const types=p=>new Set((p?.technologies||[]).map(t=>String(t).toLowerCase().replaceAll(' ','_').replaceAll('-','_')));
 const x=types(a),y=types(b);
 const contrast=pairNotes[key]||((x.has('satellite')&&!y.has('satellite'))||(y.has('satellite')&&!x.has('satellite'))?'If a suitable wired or fixed-wireless alternative exists, compare satellite latency, equipment and installation against that exact local offer.':(x.has('fiber')&&y.has('fiber'))?'If both addresses qualify for fiber, compare the same advertised tier, upload performance, installation and full recurring bill. Do not treat legacy network coverage as proof of fiber.':(x.has('fixed_wireless')||y.has('fixed_wireless'))?'For a wireless option, check the address-qualified speed range and gateway placement against the wired or other wireless alternative.':'Compare the actual local connection type and like-for-like speed tiers, including upload and recurring charges.');
 return {contrast,checks:[[a?.name,brandChecks[ids[0]]],[b?.name,brandChecks[ids[1]]]].filter(([name,body])=>name&&body)};
}

/** Keep retail product and connection labels separate from aggregate FCC reporting. */
export function comparisonPlanServiceLabel(p){
 if(!p)return '';
 const products={'verizon-fios':'Verizon Fios','verizon-5g-home':'Verizon 5G Home','att-fiber':'AT&T Fiber','att-internet-air':'AT&T Internet Air','t-mobile-home-internet':'T-Mobile 5G Home Internet','t-mobile-fiber':'T-Mobile Fiber'};
 const tech={fiber:'Fiber',fixed_wireless:'Fixed wireless',cable:'Cable',dsl:'DSL',satellite:'Satellite','cable-or-fiber':'Cable or fiber'};
 return products[p.programId]||[p.programName,tech[p.technology]].filter(Boolean).join(' · ')||'Check service type';
}
export function comparisonFastestPlan(plans=[]){return [...plans].filter(p=>Number.isFinite(p.downloadMbps)&&p.downloadMbps>0).sort((a,b)=>b.downloadMbps-a.downloadMbps||a.priceMonthly-b.priceMonthly)[0]||null;}
