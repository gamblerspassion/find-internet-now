/** SIGNAL G2.4 — typed, no-PII handoff to the EXISTING serious-buyer sign-up form.
 * A URL conveys intent; it NEVER certifies address availability or payment.
 */
const ZIP_RE=/^\d{5}$/;
const SLUG_RE=/^[a-z0-9][a-z0-9-]{0,63}$/;
const OFFER_RE=/^[a-zA-Z0-9][a-zA-Z0-9_:-]{0,79}$/;
const DEFAULT_DESTINATION='https://internet-4-all.com/check-availability';
const clean=v=>String(v??'').trim();
const noControl=v=>!/[\u0000-\u001f\u007f<>]/.test(v);

export function validateNativeOffer(offer){
 if(!offer||offer.route_type!=='native')return false;
 if(!SLUG_RE.test(clean(offer.provider_slug)))return false;
 const plan=clean(offer.plan_name||offer.name);
 if(!plan||plan.length>120||!noControl(plan))return false;
 if(!OFFER_RE.test(clean(offer.offer_id)))return false;
 return true;
}
export function buildNativeOrderHref(offer,zip,{destination=DEFAULT_DESTINATION}={}){
 if(!ZIP_RE.test(clean(zip)))throw Error('A valid five-digit ZIP is required');
 if(!validateNativeOffer(offer))throw Error('A published native offer requires a provider slug, plan, and offer ID');
 const url=new URL(destination);
 if(url.protocol!=='https:'||!['internet-4-all.com','www.internet-4-all.com','localhost'].includes(url.hostname))throw Error('Unapproved native order destination');
 if(!url.pathname.endsWith('/check-availability'))throw Error('Native destination must be the existing availability page');
 url.searchParams.set('zip',clean(zip));
 url.searchParams.set('signal_source','map');
 url.searchParams.set('signal_offer',clean(offer.offer_id));
 url.searchParams.set('signal_provider',clean(offer.provider_slug));
 url.searchParams.set('signal_plan',clean(offer.plan_name||offer.name));
 return url.toString();
}
export function readNativeOrderIntent(search){
 const params=search instanceof URLSearchParams?search:new URLSearchParams(clean(search).replace(/^\?/,''));
 if(params.get('signal_source')!=='map')return null;
 const zip=params.get('zip'),provider=params.get('signal_provider'),plan=params.get('signal_plan'),offer=params.get('signal_offer');
 if(!ZIP_RE.test(zip||'')||!SLUG_RE.test(provider||'')||!OFFER_RE.test(offer||'')||!plan||plan.length>120||!noControl(plan))return null;
 return {zip,provider,plan,offer};
}
/** Called inside the existing Astro check-availability page after its modal initialized.
 * Leverages the original `data-signup-provider` / `data-signup-plan` trigger.
 * No replacement of the modal, customer requirements, or Apps Script backend.
 */
export function openExistingSignupFromSignal(intent,doc=globalThis.document){
 if(!intent||!doc)return false;
 const modal=doc.getElementById('signup-modal'),zipField=doc.getElementById('su-zip');
 if(!modal||!zipField)return false;
 const trigger=doc.createElement('button');trigger.type='button';trigger.hidden=true;
 trigger.dataset.signupProvider=intent.provider;trigger.dataset.signupPlan=intent.plan;
 doc.body.appendChild(trigger);
 trigger.click();trigger.remove();
 if(!modal.classList?.contains('open'))return false;
 zipField.value=intent.zip;zipField.dispatchEvent(new Event('input',{bubbles:true}));
 return true;
}
/** The chosen commercial route is explicit. No spontaneous external redirection. */
export function resolveOrderHref(offer,zip,{destination=DEFAULT_DESTINATION,agreement}={}){
 if(!offer)return '#';
 if(offer.route_type==='native'){
  try{return buildNativeOrderHref(offer,zip,{destination})}catch{return '#'}
 }
 const raw=clean(offer.order_url);
 if(!raw)return '#';
 if(raw.startsWith('//'))return '#';
 let url;try{url=new URL(raw,DEFAULT_DESTINATION)}catch{return '#'}
 if(url.protocol!=='https:')return '#';
 const host=url.hostname.toLowerCase();
 const approved=(Array.isArray(agreement?.approved_order_hosts)?agreement.approved_order_hosts:[]).map(h=>clean(h).toLowerCase());
 if(!['internet-4-all.com','www.internet-4-all.com'].includes(host)&&!approved.includes(host))return '#';
 return url.toString();
}
