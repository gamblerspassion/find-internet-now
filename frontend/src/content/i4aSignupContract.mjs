import {validIsoDate,requestToday,dobInputToIso} from './requestContactFields.mjs';
// Match the reviewed Internet 4 ALL provider-family rules.
export function requiresI4aIdentity(program,brand=''){
 const p=String(program||'').toLowerCase(),b=String(brand||'').toLowerCase();
 const slug=p==='t-mobile-fiber'?'metronet':p==='tmobile-5g'?'t-mobile-5g':p||(b==='tmobile'?'t-mobile-home-internet':b);
 return /^(?:verizon|fios|kinetic|windstream|spectrum|charter|att|at-t|t-?mobile-(?:5g|home-internet))(?:-|$)/.test(slug.replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
}
export function adultSignupDob(iso,today=requestToday()){
 if(!validIsoDate(iso)||iso<'1900-01-01')return false;
 const [y,m,d]=today.split('-');return iso<=String(Number(y)-18)+'-'+m+'-'+d;
}
export const validAdultDobInput=(value,today=requestToday())=>adultSignupDob(dobInputToIso(value),today);
export const validI4aReference=value=>typeof value==='string'&&/^IA-[A-F0-9]{32}$/.test(value);
export function newI4aSignupReference(random=globalThis.crypto){return 'IA-'+Array.from(random.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();}
