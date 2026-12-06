const {chromium}=require('/tmp/fin-browser/node_modules/playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PNG}=require('/tmp/fin-browser/node_modules/pngjs');
const origin='http://127.0.0.1:4175';
const version=process.argv[2];
const evidence=process.env.EVIDENCE;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function ready(page){
 await page.waitForFunction(()=>window.__FIN_PILOT_HYDRATED__===true);
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>!document.querySelector('[role="status"] button.fin-link'));
}
async function snapshot(page,name){
 // Load the same lazy images before full-page capture. No source image is altered.
 await page.evaluate(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=Math.max(300,innerHeight-100)){scrollTo(0,y);await new Promise(r=>setTimeout(r,50));}scrollTo(0,0);});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForFunction(()=>[...document.images].filter(i=>i.getBoundingClientRect().width>0).every(i=>i.complete),{},{timeout:30000});
 await pause(300);
 const shot=evidence+'/'+name+'-'+version+'.png';
 await page.screenshot({path:shot,fullPage:true,animations:'disabled'});
 const record=await page.evaluate(()=>({text:document.querySelector('main').innerText,title:document.title,robots:document.querySelector('meta[name=robots]')?.content,links:[...document.querySelectorAll('main a')].map(a=>a.getAttribute('href')),hero:[...document.querySelectorAll('[data-testid=home-static-map-image]')].map(i=>[i.getAttribute('src'),i.getAttribute('srcset'),i.getAttribute('sizes'),i.currentSrc]),geometry:[...document.querySelectorAll('[data-testid]')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [e.dataset.testid,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.fontWeight,s.display]})}));
 fs.writeFileSync(evidence+'/'+name+'-'+version+'.json',JSON.stringify(record,null,2));
 if(version==='candidate'){
  assert.deepEqual(record,JSON.parse(fs.readFileSync(evidence+'/'+name+'-baseline.json','utf8')),'Content, metadata or visible geometry changed: '+name);
  const a=PNG.sync.read(fs.readFileSync(evidence+'/'+name+'-baseline.png')),b=PNG.sync.read(fs.readFileSync(shot));
  assert.equal(a.width,b.width);assert.equal(a.height,b.height);
  let different=0;
  for(let i=0;i<a.data.length;i+=4)if([0,1,2].some(k=>Math.abs(a.data[i+k]-b.data[i+k])>24))different++;
  const share=different/(a.width*a.height);
  console.log(name,'pixel difference fraction',share);
  assert.ok(share<0.005,'Visual difference exceeds 0.5%: '+name);
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--no-sandbox']});
 try{
  for(const [name,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1440,height:900}]]){
   const page=await browser.newPage({viewport,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   // Never send real order or lead requests.
   await page.route('**/api/**',r=>r.request().method()==='GET'?r.continue():r.fulfill({status:405,body:'Audit only'}));
   await page.goto(origin+'/',{waitUntil:'networkidle'});await ready(page);
   assert.equal(await page.locator('link[data-fin-full-css]').count(),version==='candidate'?1:0);
   await snapshot(page,'home-'+name);
   if(name==='mobile'){
    await page.getByTestId('mobile-menu-toggle').click();await page.getByTestId('mobile-nav').waitFor({state:'visible'});
    await page.getByTestId('mobile-menu-toggle').click();
   }
   const search=page.getByTestId('home-search-input');await search.fill('45240');
   await page.locator('[data-testid^="home-search-suggestion-"]').first().waitFor({timeout:30000});
   await page.locator('[data-testid^="home-search-suggestion-"]').first().click();
   await page.waitForURL(u=>u.pathname!=='/',{timeout:30000});
   await page.locator('main h1').first().waitFor({timeout:30000});
   if(version==='candidate')await page.waitForFunction(()=>!document.querySelector('link[data-fin-full-css]'));
   await page.goto(origin+'/',{waitUntil:'networkidle'});await ready(page);
   await page.getByTestId('home-all-providers').click();
   await page.getByTestId('national-provider-directory').waitFor({timeout:30000});
   assert.equal(await page.locator('link[data-fin-full-css]').count(),0);
   await page.getByTestId('header-logo-link').click();await page.getByTestId('home-hero').waitFor();
   await page.goto(origin+'/providers/frontier',{waitUntil:'networkidle'});await ready(page);
   await page.getByTestId('provider-hero-request').click();
   await page.getByTestId('online-request-form').waitFor({timeout:30000});
   assert.ok(await page.getByTestId('request-next').isVisible());
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
