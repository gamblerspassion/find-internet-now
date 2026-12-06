const {chromium}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const origin=process.env.FIN_SEARCH_TEST_ORIGIN||'http://127.0.0.1:4175';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const addresses=[
 {label:'1494 Main Street, Cincinnati, OH 45240',street:'1494 Main Street',city:'Cincinnati',state:'OH',zip:'45240'},
 {label:'1494 Maple Avenue, Cincinnati, OH 45240',street:'1494 Maple Avenue',city:'Cincinnati',state:'OH',zip:'45240'}
];
async function run(browser,width,path){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405}));
 await page.route('**/.netlify/functions/location-suggest-context',async r=>{
   const q=r.request().postDataJSON().query;
   const wait=q==='1494 Main'||q==='1494 Oak'||q==='1494 Mai'||q==='1494 M'?950:100;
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
 assert.equal(await root.getAttribute('data-search-ui'),'progressive-suggestions-v6');
 const panel=root.locator('[data-testid$="-panel"]'),options=panel.getByRole('option');
 const noClutter=async()=>{assert.equal(await root.getByText('Help me find internet',{exact:true}).count(),0);assert.equal(await root.locator('[data-testid$="-submit-feedback"]').count(),0);};
 await input.fill('4524');
 await options.filter({hasText:'45240'}).first().waitFor({timeout:20000});
 await panel.evaluate(el=>{window.__finOriginalPanel=el;window.__finPanelGaps=0;window.__finPanelHeight=el.getBoundingClientRect().height;window.__finPanelMonitor=setInterval(()=>{if(!el.isConnected||Math.abs(el.getBoundingClientRect().height-window.__finPanelHeight)>1||getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).opacity==='0')window.__finPanelGaps++;},10);});
 const samePanel=async()=>{assert.ok(await panel.isVisible(),'Dropdown closed');assert.ok(await panel.evaluate(el=>el===window.__finOriginalPanel),'Dropdown remounted');};
 await input.press('End');await input.press('0');
 await samePanel();
 assert.ok(await panel.isVisible(),'ZIP dropdown disappeared on next digit');
 assert.ok(await options.filter({hasText:'45240'}).count());
 await noClutter();
 await input.fill('Cinc');
 await options.filter({hasText:'Cincinnati'}).first().waitFor({timeout:20000});
 await input.press('End');await input.press('i');
 await samePanel();
 assert.ok(await panel.isVisible(),'City dropdown disappeared on next letter');
 assert.ok(await options.filter({hasText:'Cincinnati'}).count());
 await noClutter();
 await input.fill('1494 M');await sleep(100);await input.press('End');await input.press('a');
 await options.filter({hasText:'1494 Main Street'}).first().waitFor({timeout:20000});
 await options.filter({hasText:'1494 Maple Avenue'}).first().waitFor({timeout:20000});
 await input.press('End');await input.pressSequentially('in',{delay:180});
 await samePanel();
 for(let i=0;i<10;i++){assert.ok(await panel.isVisible(),'Street dropdown disappeared while lookup pending');assert.ok(await options.filter({hasText:'1494 Main Street'}).count());assert.equal(await options.filter({hasText:'1494 Maple Avenue'}).locator('button:enabled').count(),0,'Incompatible address selectable');await noClutter();await sleep(100);}
 await input.fill('1494 Oak');await samePanel();
 assert.ok(await options.count(),'Previous rows vanished while waiting for replacement');
 assert.equal(await options.locator('button:enabled').count(),0,'Incompatible pending rows must not be selectable');
 await panel.getByText('No matches',{exact:true}).waitFor({timeout:10000});
 await samePanel();assert.equal(await options.count(),0,'Unmatched rows must be removed after response');
 await noClutter();
 await input.fill('1494 Ma');
 await options.filter({hasText:'1494 Main Street'}).first().waitFor({timeout:20000});
 await samePanel();
 await input.fill('45240');await samePanel();
 await root.getByTestId(path.startsWith('/zip/')?'zip-search-suggestion-zip-45240':(await root.getAttribute('data-testid')).replace(/-root$/,'')+'-suggestion-zip-45240').waitFor({timeout:20000});
 assert.equal(await options.filter({hasText:'1494 Main Street'}).count(),0,'Stale street row after switching to ZIP');
 await samePanel();assert.equal(await page.evaluate(()=>{clearInterval(window.__finPanelMonitor);return window.__finPanelGaps}),0,'Panel disappeared between keystrokes');
 await input.fill('');assert.equal(await panel.count(),0);await noClutter();
 assert.deepEqual(errors,[]);
 console.log(path,width,'stable DOM, real keystrokes, delayed results, no matches, disabled stale rows and clear PASS');
 await page.close();
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});try{for(const [width,path] of [[390,'/'],[1440,'/'],[390,'/zip/45240'],[1440,'/zip/45240']])await run(browser,width,path);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
