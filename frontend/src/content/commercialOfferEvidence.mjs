/** Provider-published service terms reviewed 2026-11-27. These are conditional
 * public marketing offers, not Stance sales authorizations or address quotes.
 * Never merge them into the base price or checkout payload. */
const reviewedOn='2026-11-27';
const record=(programId,headline,conditions,sourceUrl)=>({programId,headline,conditions,sourceUrl,reviewedOn});
export const CONTRACT_EVIDENCE = [
 record('t-mobile-fiber','No annual contract','Confirm plan terms, equipment return and any outstanding charges.','https://www.t-mobile.com/home-internet/plans'),
 record('t-mobile-home-internet','No annual contract','Confirm your gateway return requirements and final bill.','https://www.t-mobile.com/home-internet/plans'),
 record('att-fiber','No annual contract','Confirm installation charges and any promotional conditions.','https://www.att.com/internet/'),
 record('att-internet-air','No annual contract','Confirm gateway return, signal eligibility and any outstanding charges.','https://www.att.com/internet/'),
 record('kinetic','No annual contract','Fiber availability and regional price tiers vary. Check equipment and final billing terms.','https://www.gokinetic.com/fiber-internet'),
 record('frontier','No annual service commitment','Individual promotions may have separate redemption requirements.','https://frontier.com/why-frontier/why-fiber-internet/reliable-fiber-internet'),
 record('brightspeed','No annual contract','Brightspeed advertises fiber without termination fees; check your service agreement.','https://www.brightspeed.com/brightspeed-fiber-internet/'),
 record('verizon-fios','Month-to-month service','Review equipment and promotion terms for your selected plan.','https://www.verizon.com/home/internet/'),
 record('optimum','No annual contract','Promotional rates can change; review cancellation and equipment terms.','https://www.optimum.com/deals/mobile'),
 record('spectrum','No contract on advertised packages','Check new-customer eligibility and the regular rate after any promotion.','https://www.spectrum.com/packages'),
 record('xfinity','No annual contract on advertised internet plans','Review the address-specific offer and any equipment requirements.','https://www.xfinity.com/learn/internet-service'),
];
export const BUNDLE_EVIDENCE = [
 record('att-fiber','20% off eligible fiber service','Eligible wireless plan required. New internet/wireless and existing-customer offers have different eligibility; confirm which applies.','https://www.att.com/internet/'),
 record('att-internet-air','20% off eligible Internet Air','Eligible AT&T wireless service required; discount may take up to three bills to apply.','https://www.att.com/internet/how-to-save-on-home-internet/'),
 record('optimum','$20 monthly internet credit','Current residential customers with 300 Mbps or higher internet and eligible Unlimited or Unlimited Max mobile; complete signup within 30 days. Cannot combine with some offers.','https://www.optimum.com/deals/'),
 record('t-mobile-fiber','Mobile + fiber bill credit','Qualifying credit, eligible postpaid voice line as fiber account phone number, and fiber plan of 500 Mbps or higher required. Published credit amounts vary by offer; confirm the amount at checkout.','https://www.t-mobile.com/home-internet/plans'),
 record('t-mobile-home-internet','Discount with eligible mobile service','Qualifying postpaid voice and new internet line required; compare the specific offer at your address.','https://www.t-mobile.com/cell-phone-plans/phone-home-internet-bundle'),
 record('spectrum','Internet + Wi-Fi + mobile','Spectrum One combines internet, Advanced WiFi and an Unlimited Mobile line; confirm address, new-customer and offer conditions.','https://www.spectrum.com/packages/spectrum-one'),
 record('kinetic','Save with AT&T Wireless','Kinetic advertises savings for qualifying fiber customers with a new or existing AT&T wireless plan. Check regional eligibility and full terms.','https://www.gokinetic.com/fiber-internet'),
 record('xfinity','Internet + mobile offers','Xfinity Internet required for Xfinity Mobile; check eligible plans and the mobile price after promotions.','https://www.xfinity.com/learn/deals'),
];

// Separate selective promotions: never substitute for national starting prices.
export const DEAL_EVIDENCE = [
 record('brightspeed','200 Mbps for $19.99/mo','Holiday promotion for new customers at select addresses. Includes $10 monthly credits for the first 12 billing cycles and eligible AutoPay/paperless discounts; taxes and fees extra.','https://internet.brightspeed.com/internet/'),
 record('optimum','500 Mbps for $25/mo','New residential customers at qualifying addresses; published 12-month cable and 36-month fiber offer versions differ. Includes eligible AutoPay and paperless billing; then increases toward standard rates. Taxes and fees extra.','https://www.optimum.com/deals/'),
 record('att-fiber','20% off eligible fiber service','Eligible AT&T wireless service required. Confirm your specific account and address eligibility; credits and promotions may change.','https://www.att.com/internet/'),
];
export const ADDITIONAL_FIBER_EVIDENCE = [
 record('brightspeed','Fiber tiers up to 8 Gig','8 Gig service is advertised only for select areas and requires compatible equipment and professional installation. Check local pricing.','https://internet.brightspeed.com/internet/'),
 record('kinetic','Fiber plans by location','Published pricing varies by state and service address. Compare your available fiber tiers before choosing.','https://www.gokinetic.com/fiber-internet'),
 record('att-fiber','Fiber tiers up to 5 Gig','Available in select areas. Maximum speed depends on equipment and connection; check pricing at your address.','https://www.att.com/internet/'),
];
