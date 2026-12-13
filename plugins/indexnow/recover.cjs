const host="findinternetnow.com",key="d74d3ba0dd9420ee28cab8e66279d008",siteId="d98c3f3e-6285-4998-9c20-6caec5514005";
// External recovery only: run after the production deploy's build log has ended.
// Uses the same submission plan and accepted ledger; never invokes a deployment.
async function main(){
 const token=process.env.NETLIFY_AUTH_TOKEN;if(!token)throw Error('Set NETLIFY_AUTH_TOKEN locally, never in source control.');
 if(!process.argv.includes('--build-finished'))throw Error('Confirm the Netlify build log has ended; pass --build-finished.');
 const response=await fetch('https://api.netlify.com/api/v1/sites/'+siteId,{headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Netlify site lookup HTTP '+response.status);
 const site=await response.json(),id=site.published_deploy?.id;
 if(site.id!==siteId||!id||!/^[a-f0-9]{24}$/i.test(id)||site.published_deploy.state!=='ready')throw Error('No confirmed published production deployment');
 const origin='https://'+host;
 const r=await fetch(origin+'/indexnow-release.txt?deploy='+id,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Published release marker unavailable');
 const marker=await r.json();
 if(marker.version!==1||marker.host!==host||marker.deployId!==id)throw Error('Marker does not match current production deployment; no notification sent');
 const {getDeployStore}=await import('@netlify/blobs');
 const store=getDeployStore({name:'indexnow-receipts',deployID:id,siteID:siteId,token,region:'us-east-2',consistency:'strong'});
 const plan=await store.get('submission-plan-v1',{type:'json'});
 const old=await store.get('accepted-urls-v1',{type:'json'});
 if(!plan||!old)throw Error('Missing release plan or ledger; no notification sent');
 if(old.status==='complete'){console.log('Already completed; no notifications needed');return;}
 if(old.status==='submitting')throw Error('Uncertain previous receipt: reconcile before retry');
 Object.assign(process.env,{INDEXNOW_RECOVERY:'true',CONTEXT:'production',NETLIFY:'true',SITE_ID:siteId,DEPLOY_ID:id});
 await require('./index.js').onSuccess({utils:{status:{show:s=>console.log(s.summary)}}});
 const after=await store.get('accepted-urls-v1',{type:'json',consistency:'strong'});
 if(after?.status!=='complete')throw Error('Submission not complete; inspect status above. No deployment was triggered.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
