/** Only retain special formatting when the published tier is not a fixed
 * wired speed. Fiber and cable now use getPartnerPublishedSpeedMbps everywhere.
 * This is presentation only: no plan, price, or availability change.
 */
export function featuredSpeedOverride(programId){
 if(programId==='t-mobile-home-internet')return {label:'Up to 498 Mbps'};
 return null;
}
