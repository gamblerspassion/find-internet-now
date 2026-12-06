/**
 * Interactive autocomplete has independent input, request and display lifecycles.
 * Coalesce rapid typing into the latest pending query. A useful in-flight response
 * may complete during typing; it is not aborted on each character. One request
 * at a time, with a minimum interval and cancellation on mode switch or selection.
 * No persistent address storage and no fabricated suggestions.
 */
import {normalizeLocation} from './locationDiscovery.mjs';
export const addressPrefix=value=>/^\d{1,8}\s+[^,]*[a-z]/i.test(String(value??'').trim());
export function compatibleSuggestions(rows,raw){
 const q=String(raw??'').trim(),n=normalizeLocation(q);
 if(!n)return [];
 const postal=q.match(/^(\d{1,5})(?:-\d{0,4})?$/);
 return (rows||[]).filter(s=>{
  if(postal)return s.kind==='zip'&&String(s.zip||'').startsWith(postal[1]);
  if(addressPrefix(q)){
   if(s.kind!=='address')return false;
   return normalizeLocation(s.label).startsWith(n);
  }
  if(/^\d/.test(q))return false;
  return ['city','state','area'].includes(s.kind)&&[s.label,s.kind==='state'?s.state:''].some(v=>normalizeLocation(v).includes(n));
 });
}
export function createSuggestionScheduler({request,onResult,onPending=()=>{},onError=()=>{},interval=()=>250}){
 let latest='',running=null,timer=null,epoch=0,lastStart=-Infinity;
 const cancel=()=>{
  epoch++;latest='';if(timer!==null)clearTimeout(timer);timer=null;
  running?.abort();running=null;lastStart=-Infinity;
 };
 const schedule=()=>{
  if(running||timer!==null||!latest)return;
  const wait=Math.max(0,interval(latest)-(Date.now()-lastStart));
  if(wait){timer=setTimeout(()=>{timer=null;schedule()},wait);return;}
  const query=latest,version=epoch,ctrl=new AbortController();
  running=ctrl;lastStart=Date.now();
  Promise.resolve().then(()=>ctrl.signal.aborted?null:request(query,ctrl.signal))
   .then(result=>{if(version===epoch&&result)onResult(result,query,latest);})
   .catch(error=>{if(version===epoch&&!ctrl.signal.aborted)onError(error,query,latest);})
   .finally(()=>{
    if(version!==epoch)return;
    running=null;
    if(latest&&latest!==query)schedule();
   });
 };
 return {
  enqueue(raw){
   const q=String(raw??'').trim();
   if(!q){cancel();return;}
   if(q===latest)return;
   if(latest&&addressPrefix(latest)!==addressPrefix(q))cancel();
   latest=q;onPending(q);schedule();
  },
  cancel
 };
}
