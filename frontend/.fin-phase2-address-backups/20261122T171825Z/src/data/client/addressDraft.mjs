/** Short-lived in-memory form prefill after the shopper submits a full address.
 * Never put street details in URLs, analytics, localStorage or public data files.
 */
let draft=null;
const DRAFT_TTL_MS=15*60*1000;
export function parseAddressDraft(address, expectedZip) {
  if(typeof address!=='string'||typeof expectedZip!=='string'||!/^\d{5}$/.test(expectedZip))return null;
  // Only confidently parse US postal-style comma-separated addresses.
  const m=/^\s*(\d{1,8}\s+[^,]{2,160}),\s*([^,]{2,100}),\s*([A-Za-z]{2})(?:\s+(\d{5})(?:-\d{4})?)?\s*$/.exec(address);
  if(!m || (m[4] && m[4]!==expectedZip))return null;
  return {street:m[1].trim(),city:m[2].trim(),state:m[3].toUpperCase(),zip:expectedZip};
}
export function rememberAddressDraft(address, expectedZip, clock=Date.now()) {
  draft=null;
  const record=parseAddressDraft(address,expectedZip);
  if(!record)return false;
  draft={...record,expiresAt:clock+DRAFT_TTL_MS};
  return true;
}
export function getAddressDraft(zip, clock=Date.now()) {
  if(!draft)return null;
  if(clock>=draft.expiresAt){draft=null;return null;}
  if(zip!==draft.zip)return null;
  const {street,city,state}=draft;
  return {street,city,state};
}
export function forgetAddressDraft(){draft=null;}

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
    if(addressZip===zip && /^\d{1,8}\s+[^,]{2,160}$/.test(street) && city.length>=2 && /^[A-Z]{2}$/.test(state)) {
      draft={street,city,state,zip,expiresAt:clock+DRAFT_TTL_MS};
      return true;
    }
  }
  return rememberAddressDraft(rawAddress,zip,clock);
}
