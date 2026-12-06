const {chromium,firefox}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const origin=process.env.FIN_SEARCH_TEST_ORIGIN;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(browser,width,path){
 const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'no-preference'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Do not intercept or mock the real location-suggest endpoint.
 await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405}));
 await page.goto(origin+path,{waitUntil:'domcontentloaded'});
 if(path.startsWith('/zip/'))await page.getByTestId('zip-mobile-change-location').locator('summary').click();
 const input=path.startsWith('/zip/')?page.getByTestId('zip-search-input'):page.locator('[role=combobox]:visible').first();
 await input.waitFor({state:'visible',timeout:30000});
 const root=input.locator('xpath=ancestor::*[@data-search-ui][1]');
 assert.equal(await root.getAttribute('data-search-ui'),'progressive-suggestions-v6','Wrong preview revision');
 const panel=root.locator('[data-testid$="-panel"]'),options=panel.getByRole('option');
 await input.fill('4524');await options.filter({hasText:'45240'}).first().waitFor({timeout:20000});
 await panel.evaluate(el=>{
  const rect=el.getBoundingClientRect();window.__finPanel={node:el,height:rect.height,top:rect.top,left:rect.left,width:rect.width,frames:0,gaps:0};
  const check=()=>{const p=window.__finPanel;if(!p||p.stop)return;const r=el.getBoundingClientRect(),s=getComputedStyle(el);p.frames++;if(!el.isConnected||Math.abs(r.height-p.height)>1||Math.abs(r.top-p.top)>1||Math.abs(r.width-p.width)>1||s.visibility==='hidden'||Number(s.opacity)<0.99)p.gaps++;requestAnimationFrame(check);};requestAnimationFrame(check);
 });
 await input.press('End');await input.press('0');await options.filter({hasText:'45240'}).first().waitFor({timeout:20000});
 await input.fill('Cinc');await options.filter({hasText:'Cincinnati'}).first().waitFor({timeout:20000});
 await input.press('End');await input.pressSequentially('innati',{delay:180});await sleep(650);
 // 801 Plum Street is Cincinnati City Hall, not a private customer address.
 await input.fill('801 P');
 await options.filter({hasText:/801 /i}).first().waitFor({timeout:20000});
 console.log(browser.browserType().name(),path,width,'EARLY 801 P results:',await options.count());
 await input.press('End');await input.pressSequentially('lum Street Cincinnati OH',{delay:180});
 await options.filter({hasText:/801 Plum Street/i}).filter({hasText:/Cincinnati/i}).first().waitFor({timeout:25000});
 await sleep(1000);
 assert.equal(await root.getByText('Help me find internet',{exact:true}).count(),0);
 assert.equal(await root.locator('[data-testid$="-submit-feedback"]').count(),0);
 const report=await page.evaluate(()=>{const p=window.__finPanel;p.stop=true;return {frames:p.frames,gaps:p.gaps,height:p.height};});
 assert.ok(report.frames>50,'Insufficient visual samples');assert.equal(report.gaps,0,'Dropdown flashed, remounted or resized');
 console.log(browser.browserType().name(),path,width,JSON.stringify(report),'LIVE address ZIP city PASS');
 await input.fill('');assert.equal(await panel.count(),0);
 assert.deepEqual(errors,[]);await page.close();
}
(async()=>{for(const type of [chromium,firefox]){const browser=await type.launch(type===chromium?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{headless:true});try{await run(browser,390,'/');await run(browser,1440,'/zip/45240');}finally{await browser.close();}}})().catch(e=>{console.error(e);process.exitCode=1});
