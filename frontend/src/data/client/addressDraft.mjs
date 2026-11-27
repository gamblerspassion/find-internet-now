/** Short-lived in-memory form prefill after the shopper submits a full address.
 * Never put street details in URLs, analytics, localStorage or public data files.
 */
let draft=null;
let displayDraft=null;
const DRAFT_TTL_MS=15*60*1000;

/** Only the visitor's current successful address search may supply this heading.
 * Keep it in JavaScript memory, never URLs, history state, storage, or analytics.
 */
function rememberDisplayAddress(address, zip, clock=Date.now()) {
  displayDraft=null;
  const value=typeof address==='string' ? address.trim().replace(/\s+/g,' ') : '';
  if(!/^\d{1,8}\s+\S.{2,200}$/.test(value) || !/^\d{5}$/.test(zip))return false;
  const enteredZip=value.match(/\b(\d{5})(?:-\d{4})?\b/)?.[1];
  if(enteredZip && enteredZip!==zip)return false;
  displayDraft={address:value,zip,expiresAt:clock+DRAFT_TTL_MS};
  return true;
}
export function getAddressDisplayDraft(zip, clock=Date.now()) {
  if(!displayDraft)return null;
  if(clock>=displayDraft.expiresAt){displayDraft=null;return null;}
  return zip===displayDraft.zip ? displayDraft.address : null;
}
export function parseAddressDraft(address, expectedZip) {
  if(typeof address!=='string'||typeof expectedZip!=='string'||!/^[0-9]{5}$/.test(expectedZip))return null;
  // Only confidently parse US postal-style comma-separated addresses.
  const m=/^\s*(\d{1,8}\s+[^,]{2,160}),\s*([^,]{2,100}),\s*([A-Za-z]{2})(?:\s+(\d{5})(?:-\d{4})?)?\s*$/.exec(address);
  if(!m || (m[4] && m[4]!==expectedZip))return null;
  return {street:m[1].trim(),city:m[2].trim(),state:m[3].toUpperCase(),zip:expectedZip};
}
// A successfully selected address may be prefilled even without commas when
// street and city can be separated using a recognizable street-type suffix.
function parseResolvedAddressWithoutCommas(address, expectedZip) {
  if(typeof address!=='string'||!/^[0-9]{5}$/.test(expectedZip))return null;
  const m=/^\s*(\d{1,8}\s+.{2,150}?\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Ct|Court|Way|Pkwy|Parkway|Pl|Place|Ter|Terrace|Cir|Circle))\s+([A-Za-z][A-Za-z .'-]{1,95}?)\s+([A-Za-z]{2})(?:\s+(\d{5})(?:-\d{4})?)?\s*$/i.exec(address);
  if(!m || (m[4] && m[4]!==expectedZip))return null;
  return {street:m[1].trim(),city:m[2].trim(),state:m[3].toUpperCase(),zip:expectedZip};
}
export function rememberAddressDraft(address, expectedZip, clock=Date.now()) {
  draft=null;
  displayDraft=null;
  const record=parseAddressDraft(address,expectedZip);
  if(!record)return false;
  draft={...record,expiresAt:clock+DRAFT_TTL_MS};
  rememberDisplayAddress(address,expectedZip,clock);
  return true;
}
export function getAddressDraft(zip, clock=Date.now()) {
  if(!draft)return null;
  if(clock>=draft.expiresAt){draft=null;return null;}
  if(zip!==draft.zip)return null;
  const {street,city,state}=draft;
  return {street,city,state};
}
export function forgetAddressDraft(){draft=null;displayDraft=null;}

/** Keep a selected address match only for the chosen ZIP; nothing goes in the URL. */
export function rememberSelectedAddressDraft(rawAddress, suggestion, clock=Date.now()) {
  const zip=String(suggestion?.zip||"");
  if(!/^\d{5}$/.test(zip))return false;
  const structured=suggestion.structuredAddress || suggestion.addressComponents || null;
  if (structured && typeof structured === "object") {
    const street=String(structured.street||structured.addressLine1||"").trim();
    const city=String(structured.city||"").trim();
    const state=String(structured.state||"").trim().toUpperCase();
    const addressZip=String(structured.zip||zip);
    if(addressZip!==zip){forgetAddressDraft();return false;}
    if(/^\d{1,8}\s+[^,]{2,160}$/.test(street) && city.length>=2 && /^[A-Z]{2}$/.test(state)) {
      draft={street,city,state,zip,expiresAt:clock+DRAFT_TTL_MS};
      rememberDisplayAddress(`${street}, ${city}, ${state} ${zip}`,zip,clock);
      return true;
    }
  }
  const parsed=rememberAddressDraft(rawAddress,zip,clock);
  if(parsed)return true;
  const resolved=parseResolvedAddressWithoutCommas(rawAddress,zip);
  if(resolved){
    draft={...resolved,expiresAt:clock+DRAFT_TTL_MS};
    rememberDisplayAddress(rawAddress,zip,clock);
    return true;
  }
  // Display a matched freeform address even when parts cannot be safely split.
  rememberDisplayAddress(rawAddress,zip,clock);
  return false;
}
