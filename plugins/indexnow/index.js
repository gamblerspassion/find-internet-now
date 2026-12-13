const host="findinternetnow.com",key="d74d3ba0dd9420ee28cab8e66279d008",siteId="d98c3f3e-6285-4998-9c20-6caec5514005";

const fs=require('node:fs');
const path=require('node:path');
const {collect,diff,batches,hash}=require('./core.cjs');
const origin='https://'+host;
const prod=()=>process.env.CONTEXT==='production'&&process.env.NETLIFY==='true'&&process.env.SITE_ID===siteId;
const markerFile='indexnow-release.txt', stateKey='accepted-urls-v1';
const get=url=>fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
const markerURL=()=>origin+'/'+markerFile;
const keyURL=()=>origin+'/'+key+'.txt';
const log=s=>console.log('[IndexNow] '+s);
const planKey='submission-plan-v1';
const isId=s=>typeof s==='string'&&/^[a-f0-9]{24}$/i.test(s);
function validateMarker(m){if(!m||m.host!==host||m.version!==1||!isId(m.deployId))throw Error('Invalid deployment marker');return m}
function validateState(s){if(!s||s.version!==1||s.host!==host||!s.urls||Array.isArray(s.urls)||typeof s.urls!=='object')throw Error('Missing or invalid accepted-URL ledger');for(const [url,digest] of Object.entries(s.urls)){const u=new URL(url);if(u.origin!==origin||u.search||u.hash||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))throw Error('Invalid ledger entry')}return s}
async function store(id){const {getDeployStore}=await import('@netlify/blobs');return getDeployStore({name:'indexnow-receipts',deployID:id,region:'us-east-2',consistency:'strong',...(process.env.INDEXNOW_RECOVERY==='true'?{siteID:siteId,token:process.env.NETLIFY_AUTH_TOKEN}:{})})}
async function readPrevious(){
 const r=await get(markerURL());
 if(r.ok){const body=await r.text();try{return validateMarker(JSON.parse(body))}catch(e){if(!/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Unrecognized existing IndexNow marker: '+e.message)}}
 else if(![404,410].includes(r.status))throw Error('Prior marker HTTP '+r.status);
 const k=await get(keyURL());
 if(k.ok){if((await k.text()).trim()===key)throw Error('Public key exists without deployment ledger; recover state before submitting')}
 else if(![404,410].includes(k.status))throw Error('Prior key HTTP '+k.status);
 return null;
}
async function readLedger(id){return validateState(await (await store(id)).get(stateKey,{type:'json',consistency:'strong'}))}
async function saveLedger(id,urls,status,previousId,pendingBatch=[]){await (await store(id)).setJSON(stateKey,{version:1,host,urls,status,previousId:previousId??null,pendingBatch})}
async function verifyLive(m){const [k,r]=await Promise.all([get(keyURL()),get(markerURL()+'?deploy='+m.deployId)]);if(!k.ok||!r.ok||(await k.text()).trim()!==key)throw Error('Public key or marker is unavailable');const live=validateMarker(JSON.parse(await r.text()));if(live.deployId!==m.deployId)throw Error('A different deployment is now live')}
async function onPostBuild({constants,utils}){
 if(!prod())return;
 const root=path.resolve(constants.PUBLISH_DIR);
 let previous=null;
 try{
  if(!isId(process.env.DEPLOY_ID))throw Error('Missing Netlify deployment identity');
  previous=await readPrevious();
  let prior={};
  if(previous){const state=await readLedger(previous.deployId);if(state.status==='submitting')throw Error('Prior submission still in progress or interrupted; reconcile its receipt before another run');prior=state.urls}
  const manualPath=path.resolve('indexnow-changes.json');
  const manual=fs.existsSync(manualPath)?JSON.parse(fs.readFileSync(manualPath,'utf8')):{};
  // FIN publishes on-demand HTML. Use the stable material-data and renderer fingerprint,
  // generated during its build, rather than the deploy timestamp.
  let dynamicRevision='';
  if(host==='findinternetnow.com'){
   dynamicRevision=JSON.parse(fs.readFileSync(path.resolve('frontend/.indexnow-content-revision'),'utf8'));
   if(!dynamicRevision||typeof dynamicRevision!=='object'||Array.isArray(dynamicRevision))throw Error('Missing FIN route-level content revisions');
  }
  const current=collect(root,origin,manual,dynamicRevision);
  const count=Object.keys(prior).length;
  if(count&&Object.keys(prior).filter(u=>!(u in current)).length/count>0.25)throw Error('Over 25% of previously submitted URLs removed; review before notifying');
  const m={version:1,host,deployId:process.env.DEPLOY_ID};
  // A deploy-specific store persists independently of Netlify's disposable build cache.
  // Initialize the accepted ledger before the public marker can point at this deployment.
  await saveLedger(m.deployId,prior,'prepared',previous?.deployId);
  await (await store(m.deployId)).setJSON(planKey,{version:1,host,m,current,previous});
  fs.writeFileSync(path.join(root,key+'.txt'),key);
  fs.writeFileSync(path.join(root,markerFile),JSON.stringify(m));
  log('Prepared '+Object.keys(current).length+' canonical sitemap URLs');
 }catch(e){
  // Preserve a known previous marker during a skipped notification; later deploys can
  // still recover the last accepted URL set. Do not allow unknown state to cause a
  // blind repeat initial submission.
  if(previous){fs.writeFileSync(path.join(root,key+'.txt'),key);fs.writeFileSync(path.join(root,markerFile),JSON.stringify(previous));}
  else{
   log('Cannot safely establish initial/previous submission state: '+e.message);
   return utils.build.failBuild('IndexNow state preservation check failed: '+e.message);
  }
  log('Preparation skipped: '+e.message);utils.status.show({title:'IndexNow not prepared',summary:e.message});
 }
}
async function onSuccess({utils}){
 if(!prod())return;
 let accepted=0,posting=false;
 try{
  const id=process.env.DEPLOY_ID;
  if(!isId(id))throw Error('Missing deployment ID');
  const plan=await (await store(id)).get(planKey,{type:'json',consistency:'strong'});
  if(!plan){log('No submission plan for this deploy');return}
  const m=validateMarker(plan.m);
  if(plan.version!==1||plan.host!==host||m.deployId!==id)throw Error('Invalid submission plan');
  const current=validateState({version:1,host,urls:plan.current}).urls;
  const previous=plan.previous?validateMarker(plan.previous):null;
  await verifyLive(m);
  const saved=await readLedger(id);
  if(saved.status==='complete'){log('Deployment already processed');return}
  if(saved.status==='submitting')throw Error('Previous batch receipt is uncertain; reconcile ledger before retry');
  let prior={...saved.urls};
  if(saved.status==='prepared'&&previous){
   const old=await readLedger(previous.deployId);
   if(old.status==='submitting')throw Error('Previous submission still active; no new notifications sent');
   prior={...old.urls};
  }
  const pending=diff(prior,current);
  const oldCount=Object.keys(prior).length;
  const changedExisting=pending.filter(u=>Object.hasOwn(prior,u)&&Object.hasOwn(current,u)).length;
  // A shared renderer/data edit may legitimately affect the entire site, but do not
  // silently issue another full submission because a global dependency changed.
  // Approval binds to the exact current inventory hash, not a permanent switch.
  if(oldCount&&changedExisting>10000&&changedExisting/oldCount>0.25){
   const approval=hash(JSON.stringify(current));
   if(process.env.INDEXNOW_APPROVED_BROAD_REVISION!==approval)throw Error('Broad revision requires review: '+changedExisting+' existing URLs; approval digest '+approval);
  }
  await saveLedger(m.deployId,prior,'ready',previous?.deployId);
  for(const urls of batches(pending)){
   await verifyLive(m);
   await saveLedger(m.deployId,prior,'submitting',previous?.deployId,urls);
   posting=true;
   const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,urlList:urls}),signal:AbortSignal.timeout(30000)});
   if(![200,202].includes(r.status)){
    posting=false;await saveLedger(m.deployId,prior,'retryable',previous?.deployId);
    throw Error('HTTP '+r.status+' after '+accepted+' URLs received; stopped. '+(await r.text()).slice(0,1000))
   }
   for(const u of urls){if(Object.hasOwn(current,u))prior[u]=current[u];else delete prior[u]}
   await saveLedger(m.deployId,prior,'ready',previous?.deployId);
   posting=false;accepted+=urls.length;log('HTTP '+r.status+' for '+urls.length+' URLs (receipt only)');
  }
  await saveLedger(m.deployId,prior,'complete',previous?.deployId);
  utils.status.show({title:'IndexNow',summary:accepted+' URLs notified; '+Object.keys(current).length+' current sitemap URLs'});
 }catch(e){
  // If a request timed out or its receipt could not be persisted, its acceptance
  // is unknown. Keep submitting status for manual reconciliation rather than
  // automatically repeating the same batch.
  log('Submission incomplete: '+e.message+(posting?' (receipt uncertain; reconcile before retry)':''));
  utils.status.show({title:'IndexNow incomplete',summary:e.message});
 }
}
module.exports={onPostBuild,onSuccess};
