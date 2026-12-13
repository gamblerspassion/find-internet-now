const host="findinternetnow.com",key="d74d3ba0dd9420ee28cab8e66279d008",siteId="d98c3f3e-6285-4998-9c20-6caec5514005";

const fs=require('node:fs');
const path=require('node:path');
const {collect,diff,batches,hash}=require('./core.cjs');
const origin='https://'+host;
const ledger='.indexnow-submission-state.json';
const prod=()=>process.env.CONTEXT==='production'&&process.env.NETLIFY==='true'&&process.env.SITE_ID===siteId;
const get=(url)=>fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
const log=s=>console.log('[IndexNow] '+s);
let ready=false,prior={},current={},marker='';
async function onPostBuild({constants,utils}){
 if(!prod())return;
 ready=false;
 const root=path.resolve(constants.PUBLISH_DIR);
 try{
  const restored=await utils.cache.restore(ledger);
  if(restored&&fs.existsSync(ledger)){
   const s=JSON.parse(fs.readFileSync(ledger,'utf8'));
   if(s.host!==host||s.version!==1||!s.urls||typeof s.urls!=='object'||Array.isArray(s.urls))throw Error('Invalid submission ledger');
   prior=s.urls;
  }else{
   const r=await get(origin+'/'+key+'.txt');
   if(r.ok){
    const body=await r.text();
    if(body.trim()===key){fs.writeFileSync(path.join(root,key+'.txt'),key);throw Error('Public key exists but submission ledger is missing; restore accepted ledger before submitting')}
    if(!/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Unexpected key response');
   }else if(![404,410].includes(r.status))throw Error('Cannot check key: HTTP '+r.status);
   prior={};
  }
  const manualPath=path.resolve('indexnow-changes.json');
  const manual=fs.existsSync(manualPath)?JSON.parse(fs.readFileSync(manualPath,'utf8')):{};
  current=collect(root,origin,manual);
  const count=Object.keys(prior).length;
  if(count&&Object.keys(prior).filter(u=>!(u in current)).length/count>0.25)throw Error('Over 25% of previously submitted URLs removed; review before notifying');
  if(!process.env.DEPLOY_ID)throw Error('Missing deploy identity');
  marker=hash(JSON.stringify([process.env.DEPLOY_ID,current]));
  fs.writeFileSync(path.join(root,key+'.txt'),key);
  fs.writeFileSync(path.join(root,'indexnow-release.txt'),marker);
  ready=true;log('Prepared '+Object.keys(current).length+' canonical sitemap URLs');
 }catch(e){log('Preparation skipped: '+e.message);utils.status.show({title:'IndexNow not prepared',summary:e.message})}
}
async function onSuccess({utils}){
 if(!prod()||!ready)return;
 try{
  const [k,m]=await Promise.all([get(origin+'/'+key+'.txt'),get(origin+'/indexnow-release.txt?deploy='+marker)]);
  if(!k.ok||!m.ok||(await k.text()).trim()!==key||(await m.text()).trim()!==marker)throw Error('Production key or deployment marker not verified; no URLs submitted');
  const pending=diff(prior,current);
  const save=async()=>{fs.writeFileSync(ledger,JSON.stringify({version:1,host,urls:prior}));if(!await utils.cache.save(ledger))throw Error('Could not cache submission ledger')};
  await save();
  let accepted=0;
  for(const urls of batches(pending)){
   const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({host,key,keyLocation:origin+'/'+key+'.txt',urlList:urls}),signal:AbortSignal.timeout(30000)});
   if(![200,202].includes(r.status))throw Error('HTTP '+r.status+' after '+accepted+' URLs received; stopped');
   for(const u of urls){if(Object.hasOwn(current,u))prior[u]=current[u];else delete prior[u]}
   accepted+=urls.length;log('HTTP '+r.status+' for '+urls.length+' URLs (receipt only)');
   await save();
  }
  utils.status.show({title:'IndexNow',summary:accepted+' URLs notified; '+Object.keys(current).length+' current sitemap URLs'});
 }catch(e){log('Submission incomplete: '+e.message);utils.status.show({title:'IndexNow incomplete',summary:e.message})}
}
module.exports={onPostBuild,onSuccess};
