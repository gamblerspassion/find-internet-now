/** Retain only real results compatible with the current text until the new lookup
 * completes. Never synthesize a result or carry ZIP rows into street typing. */
import {normalizeLocation} from './locationDiscovery.mjs';
export function retainedSearchSuggestions(rows,raw){
 const q=String(raw??'').trim(),n=normalizeLocation(q);
 if(!n)return [];
 const street=/^\d{1,8}\s+[^,]*[a-z]/i.test(q);
 const numeric=/^\d{1,5}$/.test(q);
 const zipPlus=q.match(/^(\d{5})-\d{0,4}$/);
 return (rows||[]).filter(s=>{
  if(numeric||zipPlus)return s.kind==='zip'&&String(s.zip||'').startsWith(zipPlus?zipPlus[1]:q);
  if(street)return s.kind==='address'&&normalizeLocation(s.label).startsWith(n);
  if(/^\d/.test(q))return false;
  return ['city','state','area'].includes(s.kind)&&[s.label,s.kind==='state'?s.state:''].some(v=>normalizeLocation(v).includes(n));
 });
}
