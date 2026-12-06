/** Carrier-published tier references, not address-qualified offers.
 * Spectrum: https://www.spectrum.com/internet/plans/internet-gig/2-gig
 * T-Mobile: https://www.t-mobile.com/home-internet/plans
 * Reviewed 2026-12-06. Does not change availability, selection or prices.
 */
const SPECTRUM_TWO_GIG_STATES=new Set('CA IL IN KY MN MO NV NY OH TX'.split(' '));
export function featuredSpeedOverride(programId,state=''){
 if(programId==='spectrum'&&SPECTRUM_TWO_GIG_STATES.has(String(state).toUpperCase()))return {label:'Up to 2 Gbps',note:'Select areas; confirm at address'};
 if(programId==='t-mobile-home-internet')return {label:'Up to 498 Mbps',note:'Typical range 170–498 Mbps'};
 return null;
}
