const {chromium,firefox}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const origin=process.env.FIN_SEARCH_TEST_ORIGIN||'http://127.0.0.1:4175';
const live=!!process.env.FIN_SEARCH_TEST_ORIGIN;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fixtures=[
 {label:'801 Plum Street, Cincinnati, OH 45202',street:'801 Plum Street',city:'Cincinnati',state:'OH',zip:'45202'},
 {label:'801 Pine Avenue, Cincinnati, OH 45202',street:'801 Pine Avenue',city:'Cincinnati',state:'OH',zip:'45202'}
];
async function run(browser,width,path){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'no-preference'});
 const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(r.url().endsWith('/.netlify/functions/location-suggest'))requests.push(r.postDataJSON()?.query);});
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405}));
 if(!live)await page.route('**/.netlify/functions/location-suggest',async r=>{
   const q=r.request().postDataJSON().query;
   // First request completes while the customer is still typing. The following
   // request deliberately takes longer, so the early result must be visible.
   await sleep(q==='801 P'?450:q==='801 Pl'?1300:120);
   const suggestions=fixtures.filter(a=>a.label.toLowerCase().startsWith(q.toLowerCase()));
   await r.fulfill({status:200,json:{suggestions}}).catch(()=>{});
 });
 await page.goto(origin+path,{waitUntil:'domcontentloaded'});
 if(!live)await page.waitForFunction(()=>window.__FIN_PILOT_HYDRATED__===true,{},{timeout:30000});
 if(path.startsWith('/zip/'))await page.getByTestId('zip-mobile-change-location').locator('summary').click();
 const input=path.startsWith('/zip/')?page.getByTestId('zip-search-input'):page.locator('[role=combobox]:visible').first();
 await input.waitFor({state:'visible',timeout:30000});
 const root=input.locator('xpath=ancestor::*[@data-search-ui][1]');
 assert.equal(await root.getAttribute('data-search-ui'),'adaptive-session-v7','Wrong revision');
 const panel=root.locator('[data-testid$="-panel"]'),options=panel.getByRole('option');
 const busy=panel.getByRole('listbox');
 const settled=()=>busy.getAttribute('aria-busy').then(v=>v==='false');
 const waitSettled=async()=>{for(let i=0;i<100;i++){if(await settled())return;await sleep(100);}throw Error('Lookup did not settle');};
 const activeOption=(regex)=>options.filter({hasText:regex}).locator('button:enabled').first();
 await input.fill('4524');await activeOption(/45240/).waitFor({timeout:20000});
 await panel.evaluate(el=>{
   const r=el.getBoundingClientRect();window.__finMonitor={el,height:r.height,top:r.top,width:r.width,frames:0,gaps:0,stop:false};
   const frame=()=>{const p=window.__finMonitor;if(p.stop)return;const b=el.getBoundingClientRect(),s=getComputedStyle(el);p.frames++;
    if(!el.isConnected||Math.abs(b.height-p.height)>1||Math.abs(b.top-p.top)>1||Math.abs(b.width-p.width)>1||s.visibility==='hidden'||Number(s.opacity)<.99)p.gaps++;
    requestAnimationFrame(frame);};requestAnimationFrame(frame);
 });
 await input.press('End');await input.press('0');await activeOption(/45240/).waitFor({timeout:20000});await waitSettled();
 await input.fill('Cinc');await activeOption(/Cincinnati/).waitFor({timeout:20000});
 await input.press('End');await input.pressSequentially('innati',{delay:160});await waitSettled();
 await input.fill('801 P');
 await sleep(120);
 await input.press('End');await input.press('l');
 if(!live){
   const start=Date.now();await activeOption(/801 Plum Street/).waitFor({timeout:1200});
   assert.ok(Date.now()-start<1200,'Intermediate response was blocked by latest query');
   assert.equal(await input.inputValue(),'801 Pl');
   assert.ok(requests.includes('801 P'),'First-letter request never started');
 }else{
   // Require actual matching street-address suggestions before the street or city
   // is complete. Use public civic address prefixes, not customer addresses.
   await input.press('u');
   await activeOption(/801 Plu/i).waitFor({timeout:20000});
   console.log(browser.browserType().name(),path,width,'REAL early address prefix',await input.inputValue(),'suggestions:',await options.count());
 }
 await waitSettled();
 await input.press('End');
 await input.pressSequentially(live?'m Street Cincinnati OH':'um Street',{delay:150});
 await activeOption(/801 Plum Street/i).waitFor({timeout:20000});await waitSettled();
 assert.equal(await options.filter({hasText:/801 Pine Avenue/}).locator('button:enabled').count(),0);
 await input.fill('99999999 Zzzzzzz');await waitSettled();
 assert.ok(await panel.isVisible(),'Panel disappeared on empty result');
 assert.equal(await options.locator('button:enabled').count(),0,'Unmatched query still selectable');
 await input.fill('45240');
 await root.locator('[data-testid$="-suggestion-zip-45240"]').waitFor({timeout:20000});await waitSettled();
 assert.equal(await options.filter({hasText:/801 Plum Street/}).count(),0);
 assert.equal(await root.getByText('Help me find internet',{exact:true}).count(),0);
 assert.equal(await root.locator('[data-testid$="-submit-feedback"]').count(),0);
 const report=await page.evaluate(()=>{const p=window.__finMonitor;p.stop=true;return {frames:p.frames,gaps:p.gaps,height:p.height};});
 assert.ok(report.frames>50);assert.equal(report.gaps,0,'Dropdown moved, resized, disappeared or remounted');
 await input.fill('');assert.equal(await panel.count(),0);
 assert.deepEqual(errors,[]);
 console.log(browser.browserType().name(),path,width,JSON.stringify(report),'ADAPTIVE AUTOCOMPLETE PASS');
 await page.close();
}
(async()=>{for(const type of live?[chromium,firefox]:[chromium]){const browser=await type.launch(type===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{headless:true});try{for(const [width,path] of live?[[390,'/'],[1440,'/zip/45240']]:[[390,'/'],[1440,'/'],[390,'/zip/45240'],[1440,'/zip/45240']])await run(browser,width,path);}finally{await browser.close();}}})().catch(e=>{console.error(e);process.exitCode=1});
