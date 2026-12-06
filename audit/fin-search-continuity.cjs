const {chromium}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const origin=process.env.FIN_SEARCH_TEST_ORIGIN||'http://127.0.0.1:4175';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const addresses=[
 {label:'1494 Main Street, Cincinnati, OH 45240',street:'1494 Main Street',city:'Cincinnati',state:'OH',zip:'45240'},
 {label:'1494 Maple Avenue, Cincinnati, OH 45240',street:'1494 Maple Avenue',city:'Cincinnati',state:'OH',zip:'45240'}
];
async function run(browser,width,path){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405}));
 await page.route('**/.netlify/functions/location-suggest',async r=>{
   const q=r.request().postDataJSON().query;
   const wait=q==='1494 Main'?950:100;
   await sleep(wait);
   const suggestions=addresses.filter(a=>a.label.toLowerCase().startsWith(q.toLowerCase()));
   await r.fulfill({status:200,json:{suggestions}}).catch(()=>{});
 });
 await page.goto(origin+path,{waitUntil:'domcontentloaded'});
 if(origin.includes('127.0.0.1'))await page.waitForFunction(()=>window.__FIN_PILOT_HYDRATED__===true,{},{timeout:30000});
 if(path.startsWith('/zip/'))await page.getByTestId('zip-mobile-change-location').locator('summary').click();
 const input=path.startsWith('/zip/')?page.getByTestId('zip-search-input'):page.locator('[role=combobox]:visible').first();
 await input.waitFor({state:'visible',timeout:30000});
 const root=input.locator('xpath=ancestor::*[@data-search-ui][1]');
 assert.equal(await root.getAttribute('data-search-ui'),'suggestions-only-v3');
 const panel=root.locator('[data-testid$="-panel"]'),options=panel.getByRole('option');
 const noClutter=async()=>{assert.equal(await root.getByText('Help me find internet',{exact:true}).count(),0);assert.equal(await root.locator('[data-testid$="-submit-feedback"]').count(),0);};
 await input.fill('4524');
 await options.filter({hasText:'45240'}).first().waitFor({timeout:20000});
 await input.fill('45240');
 assert.ok(await panel.isVisible(),'ZIP dropdown disappeared on next digit');
 assert.ok(await options.filter({hasText:'45240'}).count());
 await noClutter();
 await input.fill('Cinc');
 await options.filter({hasText:'Cincinnati'}).first().waitFor({timeout:20000});
 await input.fill('Cinci');
 assert.ok(await panel.isVisible(),'City dropdown disappeared on next letter');
 assert.ok(await options.filter({hasText:'Cincinnati'}).count());
 await noClutter();
 await input.fill('1494 Ma');
 await options.filter({hasText:'1494 Main Street'}).first().waitFor({timeout:20000});
 await options.filter({hasText:'1494 Maple Avenue'}).first().waitFor({timeout:20000});
 await input.fill('1494 Main');
 for(let i=0;i<10;i++){assert.ok(await panel.isVisible(),'Street dropdown disappeared while lookup pending');assert.ok(await options.filter({hasText:'1494 Main Street'}).count());assert.equal(await options.filter({hasText:'1494 Maple Avenue'}).count(),0,'Incompatible address persisted');await noClutter();await sleep(100);}
 await input.fill('1494 Oak');await sleep(900);
 assert.equal(await panel.count(),0,'No-match dropdown must close');
 await noClutter();
 await input.fill('1494 Ma');
 await options.filter({hasText:'1494 Main Street'}).first().waitFor({timeout:20000});
 await input.fill('45240');
 await options.filter({hasText:'45240'}).first().waitFor({timeout:20000});
 assert.equal(await options.filter({hasText:'1494 Main Street'}).count(),0,'Stale street row after switching to ZIP');
 await input.fill('');assert.equal(await panel.count(),0);await noClutter();
 assert.deepEqual(errors,[]);
 console.log(path,width,'continuous ZIP, city, delayed street, no-match, input switch and clear PASS');
 await page.close();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});try{for(const [width,path] of [[390,'/'],[1440,'/'],[390,'/zip/45240'],[1440,'/zip/45240']])await run(browser,width,path);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
