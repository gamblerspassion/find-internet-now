/** One in-flight address lookup per input. Start the first eligible prefix
 * immediately; queue the latest text instead of cancelling useful work on every key.
 * Cancel only when the user leaves address mode, selects, submits, clears or unmounts.
 */
export function createAddressSuggestionQueue({request,onResult,minInterval=250}){
 let latest='',running=false,timer=null,controller=null,epoch=0,lastStart=0;
 const schedule=()=>{
  if(running||timer!==null||!latest)return;
  const wait=Math.max(0,minInterval-(Date.now()-lastStart));
  if(wait){timer=setTimeout(()=>{timer=null;schedule()},wait);return}
  const query=latest,version=epoch;
  running=true;lastStart=Date.now();controller=new AbortController();const signal=controller.signal;
  Promise.resolve().then(()=>signal.aborted?[]:request(query,signal)).catch(()=>[]).then(rows=>{
   if(version===epoch)onResult(query,latest,rows||[]);
  }).finally(()=>{
   if(version!==epoch)return;
   running=false;controller=null;
   if(latest!==query)schedule();
  });
 };
 return {
  enqueue(query){if(query===latest)return;latest=query;schedule()},
  cancel(){epoch++;latest='';running=false;if(timer!==null)clearTimeout(timer);timer=null;controller?.abort();controller=null;lastStart=0;}
 };
}
export const eligibleAddressPrefix=q=>/^\d{1,8}\s+[^,]*[a-z]/i.test(String(q??'').trim());
