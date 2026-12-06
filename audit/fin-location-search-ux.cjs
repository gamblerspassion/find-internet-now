const {chromium}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4175';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const zip='45240',label='1494 Test Street, Cincinnati, OH 45240';
const addr={label,street:'1494 Test Street',city:'Cincinnati',state:'OH',zip};
async function until(fn,message,timeout=20000){const start=Date.now();while(Date.now()-start<timeout){if(await fn())return;await sleep(80);}throw Error(message);}
async function run(browser,viewport,route){
 const page=await browser.newPage({viewport,reducedMotion:'reduce'});const errors=[];let suggestions=0,geocodes=0;
 page.on('pageerror',e=>errors.push(e.message));
 // Synthetic street only. No actual customer address, no paid autocomplete requests,
 // no real order or lead submissions. ZIP/city/state inventory is the real national data.
 await page.route('**/.netlify/functions/location-suggest-context',async r=>{
  suggestions++;const payload=r.request().postDataJSON();const q=payload.query;
  if(route.startsWith('/zip/')&&q.includes('Test Street'))assert.ok(Array.isArray(payload.proximity)&&payload.proximity.length===2&&Math.abs(payload.proximity[0]+84.5)<1&&Math.abs(payload.proximity[1]-39.3)<1,'ZIP context not sent');
  if(q.includes('Delayed'))await sleep(900);
  await r.fulfill({status:200,json:{suggestions:q.includes('Test Street')?[addr]:[]}}).catch(e=>{if(!q.includes('Delayed'))throw e});
 });
 await page.route('**/api/location-resolve',async r=>{
  geocodes++;const q=r.request().postDataJSON().address;
  await r.fulfill({status:200,json:q.includes('Test Street')?{status:'zip_matched',zip,state:'OH',center:[-84.54,39.28],source:'census_address_range'}:{status:'no_match'}});
 });
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405,body:'Audit only'}));
 // Register exact geocoder after broader API guard (Playwright handles newest first).
 await page.unroute('**/api/location-resolve');
 await page.route('**/api/location-resolve',async r=>{
  geocodes++;const q=r.request().postDataJSON().address;
  await r.fulfill({status:200,json:q.includes('Test Street')?{status:'zip_matched',zip,state:'OH',center:[-84.54,39.28],source:'census_address_range'}:{status:'no_match'}});
 });
 async function load(path=route){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__FIN_PILOT_HYDRATED__===true,{},{timeout:30000});
  if(path.startsWith('/zip/')){
   const change=page.getByTestId('zip-mobile-change-location').locator('summary');
   await change.waitFor({state:'visible',timeout:30000});
   await change.click();
  }
  const input=path.startsWith('/zip/')?page.getByTestId('zip-search-input'):page.locator('[role=combobox]:visible').first();
  await input.waitFor({state:'visible',timeout:30000});
  const root=input.locator('xpath=ancestor::*[contains(@data-testid,"-root")][1]');
  const prefix=(await root.getAttribute('data-testid')).replace(/-root$/,'');
  return {input,root,prefix,panel:root.getByTestId(prefix+'-panel'),help:root.getByTestId(prefix+'-help-request'),submit:root.getByTestId(prefix+'-submit'),loading:root.getByTestId(prefix+'-loading'),warning:root.locator('[data-testid^="'+prefix+'-status-"]'),options:root.getByRole('option')};
 }
 async function settled(c){await until(async()=>!(await c.loading.isVisible()),'Lookup did not settle');}
 async function silent(c){assert.equal(await c.warning.count(),0,'Warning during typing');assert.equal(await c.help.count(),0,'Help CTA during typing');}
 async function type(c,q){await c.input.fill(q);await sleep(550);await settled(c);await silent(c);}
 let c=await load();
 for(const q of ['1','14','149','1494','1494 T','1494 Test Street'])await type(c,q);
 assert.ok(await c.options.filter({hasText:label}).count(),'Street autocomplete did not display');
 const before=geocodes;
 await c.options.filter({hasText:label}).first().click();
 await page.waitForURL(u=>u.pathname==='/zip/'+zip,{timeout:30000});
 assert.ok(geocodes>before,'Selecting address did not resolve geographic ZIP');
 console.log(route,viewport.width,'progressive street typing and selection PASS');
 c=await load();
 await type(c,'3310');
 assert.ok(await c.options.count(),'Out-of-area ZIP prefix suggestions missing');
 await type(c,'33101');
 assert.ok(await c.options.filter({hasText:'33101'}).count(),'Out-of-area full ZIP missing');
 await type(c,'4524');
 assert.ok(await c.options.count(),'ZIP prefix suggestions missing');
 await type(c,zip);
 assert.ok(await c.options.filter({hasText:zip}).count(),'Full ZIP suggestion missing');
 await c.input.press('Enter');
 await page.waitForURL(u=>u.pathname==='/zip/'+zip,{timeout:30000});
 console.log(route,viewport.width,'ZIP typing and submission PASS');
 c=await load();
 await type(c,'Cinc');
 assert.ok(await c.options.filter({hasText:'Cincinnati'}).count(),'City prefix suggestions missing');
 await type(c,'Miami');
 assert.ok(await c.options.filter({hasText:'Miami'}).count(),'Out-of-area city suggestions missing');
 await c.input.fill('Cincinnati, OH');await c.input.press('Enter');
 await page.waitForURL(u=>u.pathname==='/internet/oh/cincinnati',{timeout:30000});
 console.log(route,viewport.width,'city autocomplete and immediate Enter PASS');
 c=await load();
 await type(c,'Ohio');
 assert.ok(await c.options.filter({hasText:'Ohio'}).count(),'State suggestions missing');
 await c.input.press('Enter');
 await page.waitForURL(u=>u.pathname==='/internet/oh',{timeout:30000,waitUntil:'domcontentloaded'});
 console.log(route,viewport.width,'state autocomplete and submission PASS');
 c=await load();
 await type(c,'1494');
 await c.submit.click();
 await until(()=>c.warning.isVisible(),'Partial-number guidance missing on submit');
 assert.match(await c.warning.innerText(),/5-digit ZIP|street address/);
 assert.equal(new URL(page.url()).pathname,route);
 await c.input.fill('1494 Test Street');await sleep(550);await settled(c);await silent(c);
 assert.ok(await c.options.filter({hasText:label}).count(),'Address suggestions missing after correction');
 console.log(route,viewport.width,'partial number submission and recovery PASS');
 await type(c,'9999 Unmatched Street');
 await c.submit.click();
 await until(()=>c.help.isVisible(),'Unmatched address help CTA missing after submit');
 assert.ok(await c.warning.isVisible(),'Unmatched address message missing');
 await c.help.click();
 await page.getByRole('dialog').waitFor({timeout:30000});
 await until(async()=>!(await page.getByText('Loading your order form…').isVisible()),'Help form did not load');
 console.log(route,viewport.width,'unmatched submitted address and help form PASS');
 c=await load();
 await type(c,'zzzzzzzzzznomatch');
 assert.equal(await c.panel.count(),0,'Empty suggestions panel should close');
 await c.submit.click();
 await until(()=>c.help.isVisible(),'Unmatched city help CTA missing');
 assert.ok(await c.warning.isVisible());
 await c.input.fill('Cinc');await sleep(550);await settled(c);await silent(c);
 await c.input.press('ArrowDown');assert.ok(await c.input.getAttribute('aria-activedescendant'),'Keyboard highlight missing');
 await c.input.press('Escape');assert.equal(await c.panel.count(),0,'Escape failed to close panel');
 await c.input.fill('');await settled(c);assert.equal(await c.panel.count(),0,'Clearing input left dropdown visible');
 console.log(route,viewport.width,'unmatched city, recovery, keyboard, clear PASS');
 c=await load();
 await c.input.fill('1494 Delayed Street');await sleep(450);await c.input.fill(zip);await sleep(1200);await settled(c);await silent(c);
 assert.ok(await c.options.filter({hasText:zip}).count(),'Stale autocomplete replaced ZIP results');
 assert.ok(suggestions>0,'No address autocomplete requests exercised');
 assert.deepEqual(errors,[]);
 console.log(route,viewport.width,'stale request protection PASS');
 await page.close();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});try{
 for(const [viewport,route] of [[{width:390,height:844},'/'],[{width:1440,height:900},'/'],[{width:1440,height:900},'/zip/45240']])await run(browser,viewport,route);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
