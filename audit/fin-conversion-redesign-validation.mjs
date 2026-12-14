import { chromium } from 'playwright';
import {handler as suggestAddress} from '../netlify/functions/location-suggest.mjs';
import {handler as speedBackup} from '../netlify/functions/speed-measurement.mjs';
import {handler as resolveAddress} from '../netlify/functions/location-resolve.mjs';
import fs from 'node:fs/promises';
import {PRIMARY_NAV,GROUPED_PRIMARY_NAV} from '../frontend/src/content/primaryNavigation.mjs';
const base=process.env.FIN_AUDIT_BASE || 'http://127.0.0.1:4173';
const output='fin-browser-audit';
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const routes=['/','/find','/explore','/internet/oh','/internet/oh/bridgetown','/internet/oh/cincinnati','/internet/oh/forest-park','/internet/oh/cincinnati/areas/avondale','/zip/91210','/zip/45240','/zip/43230','/zip/40517','/providers','/providers/att','/providers/frontier','/providers/metronet','/providers/spectrum','/providers/xfinity','/providers/att/oh','/internet/oh/cincinnati/spectrum','/compare','/compare/att-vs-xfinity','/5g-home-internet','/cheap-internet','/fiber-internet','/internet-deals','/moving'];
const sizes=[[320,740],[390,844],[768,1024],[1440,900]];
const results=[];
const destinations=PRIMARY_NAV.flatMap(g=>g.links.map(n=>n.to));
const jobs=[...new Set([...routes,...destinations])].flatMap(route=>sizes.map(([width,height])=>({route,width,height})));
const name=(route,width)=>width+'-'+(route==='/'?'home':route.slice(1).replace(/[^a-z0-9-]/g,'-'));
async function context(width,height){
 const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600});
 await c.route('**/*',async r=>{const q=r.request();const u=new URL(q.url());if(!['GET','HEAD','OPTIONS'].includes(q.method())&&!(u.origin===base&&/location-resolve|\/api\/location/.test(u.pathname)))return r.abort();if(/posthog|google-analytics|doubleclick/.test(u.hostname))return r.abort();return r.continue();});
 return c;
}
async function measure(p){return p.evaluate(()=>{
 const vw=document.documentElement.clientWidth,vh=window.innerHeight;
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
 const describe=e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,testid:e.getAttribute('data-testid'),className:typeof e.className==='string'?e.className.slice(0,180):'',text:(e.innerText||e.getAttribute('aria-label')||e.getAttribute('placeholder')||'').trim().slice(0,100),x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth};};
 const elements=[...document.querySelectorAll('body *')].filter(visible);
 return {viewport:vw,documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,title:document.title,h1:[...document.querySelectorAll('h1')].map(describe),firstScreenControls:elements.filter(e=>e.matches('button,a,input,select,[role=button]')&&e.getBoundingClientRect().top<vh&&e.getBoundingClientRect().bottom>0).map(describe).slice(0,65),inputs:elements.filter(e=>e.matches('input,select,textarea')).map(describe).slice(0,50),cards:elements.filter(e=>e.matches('.fin-premium-card,.fin-area-brand-link,.fin-home-provider-card,.fin-directory-featured-card')).slice(0,25).map(describe),overflow:elements.filter(e=>{const r=e.getBoundingClientRect();return r.right>vw+3||r.left< -3;}).filter(e=>!e.closest('svg,canvas,[aria-hidden=true]')).slice(0,60).map(describe),dialog:document.querySelector('[role=dialog]')?describe(document.querySelector('[role=dialog]')):null,firstScreenText:elements.filter(e=>e.matches('h1,h2,h3,p')&&e.getBoundingClientRect().top<vh).map(describe).slice(0,35)};
 });}
async function ready(p){await p.waitForLoadState('domcontentloaded');await p.locator('h1').first().waitFor({state:'visible',timeout:12000}).catch(()=>{});await p.evaluate(()=>document.fonts.ready).catch(()=>{});await p.waitForTimeout(900);}
async function shot(p,stem){await p.screenshot({path:output+'/'+stem+'.png',animations:'disabled',timeout:15000});}
let next=0;
async function worker(){while(next<jobs.length){const job=jobs[next++];const {route,width,height}=job;const stem=name(route,width);const c=await context(width,height);const p=await c.newPage();const errors=[];const bad=[];p.on('pageerror',e=>errors.push(e.message.slice(0,200)));p.on('response',r=>{if(r.status()>=400&&new URL(r.url()).origin===base)bad.push({status:r.status(),path:new URL(r.url()).pathname});});try{const resp=await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:25000});await ready(p);const top=await measure(p);await shot(p,stem+'-top');if(width===390||width===1440){await p.evaluate(()=>scrollBy(0,innerHeight*.78));await p.waitForTimeout(300);await shot(p,stem+'-next');}results.push({...job,status:resp?.status(),finalUrl:p.url(),...top,errors,bad});console.log(JSON.stringify({route,width,status:resp?.status(),docWidth:top.documentWidth,overflow:top.overflow.length,firstScreenControls:top.firstScreenControls.length,h1:top.h1[0]?.text}));}catch(e){results.push({...job,error:String(e).slice(0,400),errors,bad});}finally{await c.close();}}}
await Promise.all(Array.from({length:4},worker));
const flows=[];
async function flow(label,route,fn,width=390){const c=await context(width,844);const p=await c.newPage();const events=[];p.on('response',async r=>{const u=new URL(r.url());if(/location-resolve|\/api\/location|geocod|mapbox/i.test(u.pathname+' '+u.hostname)){let body;try{const j=await r.json();body={status:j.status,source:j.source,precision:j.precision,message:j.message,zip:j.zip};}catch{}events.push({host:u.hostname,path:u.pathname,status:r.status(),body});}});try{await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:25000});await ready(p);await fn(p,label);flows.push({label,width,route,events});}catch(e){flows.push({label,width,route,error:String(e).slice(0,500),events});await shot(p,label+'-error').catch(()=>{});}finally{await c.close();}}
async function capture(p,label){await shot(p,label);flows.push({label,metrics:await measure(p)});}
async function checkout(p,label,select){const d=p.getByTestId('online-request-dialog');if(!await d.isVisible()){const exact=p.getByTestId('provider-hero-request');if(await exact.count())await exact.click();else await p.getByRole('button',{name:/request service|get connected|request internet service/i}).first().click({timeout:8000});}await d.waitFor({state:'visible',timeout:8000});const list=p.getByTestId('request-provider');await capture(p,label+'-initial');const options=await list.locator('option').evaluateAll(es=>es.map(e=>({value:e.value,label:e.textContent})));flows.push({label:label+'-provider-options',options,selected:await list.inputValue()});if(select&&options.some(o=>o.value&&o.value!=='__guided__')){if(!await list.isVisible())await d.getByRole('button',{name:'Change provider',exact:true}).click();await list.selectOption(options.find(o=>o.value&&o.value!=='__guided__').value);await p.waitForTimeout(500);}const plan=p.getByTestId('request-plan');if(await plan.count()){const opts=await plan.locator('option').evaluateAll(es=>es.map(e=>({value:e.value,label:e.textContent})));flows.push({label:label+'-plan-options',options:opts});if(opts.some(o=>o.value)){const gig=opts.find(o=>/1 Gig|1000 Mbps/i.test(o.label));await plan.selectOption((gig||opts.find(o=>o.value)).value);const summary=p.getByTestId('request-selected-plan-summary');await summary.waitFor();if(await summary.locator('.fin-request-plan-terms').count())throw Error('Expanded terms remain in selected plan');const logo=await d.getByTestId('request-brand-header').count()?d.getByTestId('request-brand-header'):summary.locator('.fin-request-logo-tile');if(await logo.evaluate(e=>getComputedStyle(e).backgroundColor)!=='rgb(255, 255, 255)')throw Error('Logo tile lacks white background');}await capture(p,label+'-selected-plan');}await p.getByTestId('request-next').click();await capture(p,label+'-details');}
for(const width of [320,390,1440]){await flow('checkout-provider-'+width,'/providers/metronet',(p,l)=>checkout(p,l,true),width);await flow('checkout-local-'+width,'/internet/oh/bridgetown',(p,l)=>checkout(p,l,true),width);}
await flow('checkout-zip-390','/zip/45240',(p,l)=>checkout(p,l,true));
await flow('navigation-390','/internet/oh',async(p,l)=>{const toggle=p.getByRole('button',{name:/menu|navigation/i}).first();await toggle.click();await capture(p,l+'-open');const cat=p.locator('#mobile-nav .fin-mobile-menu-trigger').filter({hasText:/^Internet$/}).first();await cat.click();await capture(p,l+'-internet-expanded');});
// Generic location lookup remains on discovery pages; dedicated provider sales pages open checkout directly.
await flow('zip-lookup-390','/',async(p,l)=>{const input=p.locator('input[data-testid$="-input"]').first();await input.fill('45240');await p.waitForTimeout(1000);await capture(p,l+'-typed');await p.locator('button[data-testid$="-submit"]').first().click();await p.waitForTimeout(2500);await capture(p,l+'-submitted');});
await fs.writeFile(output+'/report.json',JSON.stringify({base,results,flows},null,2));
console.log('FLOW RESULTS '+JSON.stringify(flows.map(f=>({label:f.label,options:f.options,events:f.events,error:f.error,url:f.url,dialog:f.metrics?.dialog,documentWidth:f.metrics?.documentWidth}))));
// Assert the new explicit choice paths in the real interactive build.
const checks=[];
for(const width of [320,390,1440]){
 const c=await context(width,844);const p=await c.newPage();
 try{
  await p.goto(base+'/internet/oh/bridgetown',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  await p.getByRole('button',{name:/request service|get connected|request internet service/i}).first().click({timeout:10000});
  const d=p.getByTestId('online-request-dialog');await d.waitFor();
  const provider=p.getByTestId('request-provider'),next=p.getByTestId('request-next');
  const choices=await provider.locator('option').evaluateAll(es=>es.filter(e=>e.value&&e.value!=='__guided__').map(e=>e.value));
  if(choices.length<2)throw Error('Generic checkout must expose real provider preferences');
  if(await next.isEnabled())throw Error('An unselected generic request must require a choice');
  const disabledColor=await next.evaluate(e=>getComputedStyle(e).backgroundColor);
  await capture(p,'dark-checkout-inactive-'+width);
  if(await provider.locator('option[value="__guided__"]').count())throw Error('Removed recommendation option reappeared');
  await provider.selectOption(choices.includes('metronet')?'metronet':choices[0]);
  const genericPlan=p.getByTestId('request-plan');await genericPlan.waitFor();const availablePlan=await genericPlan.locator('option').evaluateAll(es=>es.find(e=>e.value)?.value);if(!availablePlan)throw Error('Selected provider has no available plan');await genericPlan.selectOption(availablePlan);
  if(!await next.isEnabled())throw Error('Explicit provider and plan must permit continuation');
  await p.waitForTimeout(250);
  if(await next.evaluate(e=>getComputedStyle(e).backgroundColor)===disabledColor)throw Error('Enabled Continue is not visually distinct');
  await capture(p,'guided-choice-'+width);
  await next.click();await p.getByTestId('request-step-person').waitFor();
  await capture(p,'guided-details-'+width);
  await p.getByTestId('request-first-name').fill('Taylor');
  await p.getByTestId('request-email').fill('test@example.com');
  await p.getByTestId('request-phone').fill('2025550100');
  await p.getByTestId('request-street').fill('1000 Test Street');
  await p.getByTestId('request-zip').fill('45240');
  await d.locator('input[autocomplete="address-level2"]').fill('Cincinnati');
  await d.getByTestId('request-state').selectOption('OH');
  await p.getByTestId('request-dob').fill('01/15/1985');
  if(await next.isEnabled())throw Error('Missing last name allowed');
  await p.getByTestId('request-last-name').fill('Example');
  if(await p.getByTestId('request-identity-trigger').isVisible()){await p.getByTestId('request-identity-trigger').click();await p.getByTestId('request-identity-entry').fill('000-00-0000');await p.getByTestId('request-identity-confirm').click();}
  if(!await next.isEnabled())throw Error('Valid first and last names did not enable review');
  await next.click();
  const review=p.getByTestId('request-step-confirm');await review.waitFor();
  if(!((await review.innerText()).includes('Taylor Example')))throw Error('Combined name missing from confirmation');
  await capture(p,'guided-review-'+width);
  await d.getByRole('button',{name:'Back',exact:true}).click();
  const back=p.getByRole('button',{name:'Back',exact:true});await back.click();
  if(!await provider.isVisible())await d.getByRole('button',{name:'Change provider',exact:true}).click();await provider.selectOption(choices[0]);await capture(p,'explicit-provider-'+width);
  const dims=await d.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,viewport:document.documentElement.clientWidth}));
  if(dims.scrollWidth>dims.width+3||dims.left< -2||dims.right>dims.viewport+2)throw Error('Checkout still overflows '+JSON.stringify(dims));
  checks.push({width,ok:true,choices:choices.length,dims});
 }catch(e){checks.push({width,ok:false,error:String(e)});await shot(p,'guided-failed-'+width).catch(()=>{});}
 finally{await c.close();}
}
// Approved compact layout: validate actual card geometry, benefit colors and touch targets.
for(const width of [320,390,1440]){
 const c=await context(width,900);const p=await c.newPage();
 try{
  await p.goto(base+'/zip/45240',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  await p.locator('.fin-premium-card.is-orderable:visible').first().waitFor();
  const cards=await p.locator('.fin-premium-card.is-orderable:visible').evaluateAll(es=>es.map(e=>{
   const box=x=>{const r=x?.getBoundingClientRect();return r?{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}:null};
   const speed=e.querySelector('.fin-results-provider-speed strong'),price=e.querySelector('.fin-results-provider-price strong'),button=e.querySelector('.fin-results-order-button'),logo=e.querySelector('.fin-premium-logo');
   return {id:e.dataset.testid,card:box(e),speed:box(speed),price:box(price),button:box(button),logo:box(logo),speedColor:speed?getComputedStyle(speed).color:null,priceSize:price?parseFloat(getComputedStyle(price).fontSize):null};
  }));
  if(!cards.length||cards.some(c=>c.speedColor!=='rgb(16, 40, 62)'))throw Error('Inconsistent speed or benefit color '+JSON.stringify(cards));
  if(width<640&&cards.some(c=>!c.button||!c.logo||c.button.x<c.logo.right-2||c.button.w>c.card.w*.48||c.button.h<44||c.button.right>c.card.right+1||c.logo.w<90))throw Error('Mobile compact card geometry failed '+JSON.stringify(cards));
  await shot(p,'approved-compact-cards-'+width);
  checks.push({label:'compact-card-layout',width,ok:true,cards});
 }catch(e){checks.push({label:'compact-card-layout',width,ok:false,error:String(e)});await shot(p,'compact-cards-failed-'+width).catch(()=>{});}
 finally{await c.close();}
}
// Every navigation destination is reachable and each real menu is within viewport.
for(const width of [320,390,1024,1440]){
 const c=await context(width,900);const p=await c.newPage();
 try{
  await p.goto(base+'/zip/45240',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  const mobile=width<1024,nav=p.locator(mobile?'#mobile-nav':'nav[aria-label="Primary"]');
  if(mobile){await p.getByTestId('mobile-menu-toggle').click();await shot(p,'navigation-menu-'+width);}
  const found=new Set();
  if(mobile)for(const href of await nav.locator('.fin-mobile-quick a').evaluateAll(es=>es.map(e=>e.getAttribute('href'))))found.add(href);
  for(const group of GROUPED_PRIMARY_NAV){
   const button=nav.getByRole('button',{name:group.label,exact:true});await button.click();
   const panel=p.locator(mobile?'#mobile-menu-'+group.label.toLowerCase():'#header-menu-'+group.label.toLowerCase());
   await panel.waitFor();
   for(const href of await panel.locator('a').evaluateAll(es=>es.map(e=>e.getAttribute('href'))))found.add(href);
   const dims=await panel.evaluate(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,viewport:document.documentElement.clientWidth,width:e.clientWidth,scrollWidth:e.scrollWidth}});
   if(dims.left< -2||dims.right>dims.viewport+2||dims.scrollWidth>dims.width+3)throw Error('Menu overflow '+group.label+' '+JSON.stringify(dims));
   await shot(p,'navigation-'+group.label.toLowerCase()+'-'+width);
   if(!mobile)await button.click();
  }
  const missing=destinations.filter(href=>!found.has(href));if(missing.length)throw Error('Missing navigation links '+missing.join(','));
  await p.keyboard.press('Escape');
  if(mobile&&await p.getByTestId('mobile-menu-toggle').getAttribute('aria-expanded')!=='false')throw Error('Escape did not close mobile menu');
  const local=p.getByTestId('shopping-location-row');
  await local.waitFor({state:'visible'});
  if(!((await p.locator('h1').first().innerText()).includes('45240')))throw Error('Current ZIP not shown in heading');
  const heading=local.locator('..');
  if(!await heading.locator('.fin-results-list-heading').isVisible())throw Error('Location control not in featured heading');
  const boxes=await heading.evaluate(e=>{const a=e.querySelector('h2').getBoundingClientRect(),b=e.querySelector('summary').getBoundingClientRect();return {aTop:a.top,aBottom:a.bottom,aRight:a.right,bTop:b.top,bBottom:b.bottom,bLeft:b.left};});
  if(boxes.aBottom<boxes.bTop||boxes.bBottom<boxes.aTop||boxes.aRight>boxes.bLeft+2)throw Error('Location action not inline '+JSON.stringify(boxes));
  if(await p.getByTestId('header-find-internet-btn').isVisible())throw Error('Duplicate global location control');
  const loc=local.locator('summary');
  if(!/Change location/i.test(await loc.innerText()))throw Error('Missing explicit location action');
  await loc.click();await p.getByTestId('zip-search-input').waitFor();
  await shot(p,'navigation-location-search-'+width);
  await p.keyboard.press('Escape');
  if(await p.getByTestId('zip-search-input').isVisible())throw Error('Escape did not close location search');
  const featured=p.getByTestId('panel-featured-cards');
  const all=await featured.locator('article').count(),visible=await featured.locator('article:visible').count();
  if(!all||all!==visible||await p.getByTestId('panel-show-more-providers').count())throw Error('Featured providers not all visible');
  if(width>=1024){
   const price=featured.locator('.fin-results-provider-price').first();
   if(await price.evaluate(e=>getComputedStyle(e).backgroundColor)!=='rgba(0, 0, 0, 0)')throw Error('Desktop price box is still shaded');
  }
  await shot(p,'local-shopping-location-'+width);
  checks.push({label:'grouped-navigation',width,ok:true,destinations:found.size});
 }catch(e){checks.push({label:'grouped-navigation',width,ok:false,error:String(e)});await shot(p,'navigation-failed-'+width).catch(()=>{});}
 finally{await c.close();}
}
// Exercise real Mapbox and Census handlers behind the isolated static preview.
const sample='1000 Main Street, Cincinnati, OH';
const live=await suggestAddress({httpMethod:'POST',body:JSON.stringify({query:sample})});
const liveSuggestions=JSON.parse(live.body).suggestions||[];
checks.push({label:'live-mapbox-provider',width:0,ok:live.statusCode===200&&liveSuggestions.length>0,status:live.statusCode,matchCount:liveSuggestions.length});
for(const width of [390,1440]){
 const c=await context(width,900);const p=await c.newPage();
 try{
  // Only the two search endpoints use real provider handlers. Order POST is
  // deliberately intercepted and never reaches a production destination.
  await p.route('**/.netlify/functions/location-suggest',async route=>{const result=await suggestAddress({httpMethod:'POST',body:route.request().postData()});await route.fulfill({status:result.statusCode,headers:result.headers,body:result.body});});
  await p.route('**/api/location-resolve',async route=>{const result=await resolveAddress({httpMethod:'POST',body:route.request().postData()});await route.fulfill({status:result.statusCode,headers:result.headers,body:result.body});});
  let submitted=null;
  await p.route('**/api/order-request',async route=>{submitted=route.request().postDataJSON();await route.fulfill({status:202,contentType:'application/json',body:JSON.stringify({status:'request_received',receipt:submitted.order_ref,sheet_acknowledged:false})});});
  await p.goto(base+'/',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  const input=p.locator('input[data-testid$="-input"]').first();
  await input.fill(sample);
  const option=p.locator('[data-testid*="-suggestion-mapbox-address-"]').first();
  await option.waitFor({state:'visible',timeout:15000});
  const text=await option.innerText();
  await shot(p,'live-address-suggestions-'+width);
  await option.click();
  await p.waitForURL(/\/zip\/\d{5}/,{timeout:20000});
  await ready(p);
  await shot(p,'address-results-'+width);
  const zip=new URL(p.url()).pathname.split('/').at(-1);
  if(!text.includes(zip))throw Error('Selected address routed to mismatched ZIP');
  const heading=await p.locator('h1').first().innerText();
  if(!/Main/i.test(heading))throw Error('Selected street missing from results heading');
  await p.locator('.fin-premium-card.is-orderable:visible button.fin-results-order-button').first().click();
  const dialog=p.getByTestId('online-request-dialog');await dialog.waitFor();
  const provider=p.getByTestId('request-provider');
  if(!await provider.inputValue()){const options=await provider.locator('option').evaluateAll(es=>es.filter(e=>e.value).map(e=>e.value));await provider.selectOption(options[0]);}
  const plan=p.getByTestId('request-plan');if(await plan.count()){const plans=await plan.locator('option').evaluateAll(es=>es.filter(e=>e.value).map(e=>e.value));if(plans.length)await plan.selectOption(plans[0]);}
  await p.getByTestId('request-next').click();
  await p.getByTestId('request-street').waitFor();
  const street=await p.getByTestId('request-street').inputValue();
  if(!/Main/i.test(street)||await p.getByTestId('request-zip').inputValue()!==zip)throw Error('Address not retained in checkout');
  const city=await dialog.locator('input[autocomplete="address-level2"]').inputValue(),state=await dialog.getByTestId('request-state').inputValue();
  if(!city||state!=='OH')throw Error('Address city/state not populated');
  await shot(p,'address-checkout-prefill-'+width);
  await p.getByTestId('request-first-name').fill('Audit');
  await p.getByTestId('request-last-name').fill('Only');
  await p.getByTestId('request-email').fill('audit@example.com');
  await p.getByTestId('request-phone').fill('2025550100');
  await p.getByTestId('request-dob').fill('01/15/1985');
  if(await p.getByTestId('request-identity-trigger').isVisible()){await p.getByTestId('request-identity-trigger').click();await p.getByTestId('request-identity-entry').fill('000-00-0000');await p.getByTestId('request-identity-confirm').click();}
  await p.getByTestId('request-next').click();
  await p.getByTestId('request-step-confirm').waitFor();
  if(await p.getByTestId('request-submit').isEnabled())throw Error('Consent gate missing');
  await p.getByTestId('request-consent').check();
  await shot(p,'address-checkout-confirm-'+width);
  await p.getByTestId('request-submit').click();
  await p.getByTestId('request-received').waitFor({timeout:8000});
  if(submitted?.name!=='Audit Only'||submitted.zip!==zip||submitted.street!==street||submitted.consent!==true)throw Error('Order payload mismatch');
  if(!/^IA-[A-F0-9]{32}$/.test(submitted?.order_ref||'')||!(await p.getByTestId('request-received').innerText()).includes(submitted.order_ref))throw Error('Matching receipt missing');
  await shot(p,'address-checkout-receipt-'+width);
  checks.push({label:'live-address-to-simulated-order',width,ok:true,zip});
 }catch(e){checks.push({label:'live-address-to-simulated-order',width,ok:false,error:String(e).slice(0,500)});await shot(p,'address-journey-failed-'+width).catch(()=>{});}
 finally{await c.close();}
}
// Every sampled local market must expose every featured partner without extra clicks.
for(const route of ['/zip/45240','/zip/43230','/zip/40517','/internet/oh/cincinnati','/internet/oh/forest-park']){
 for(const width of [390,1440]){
  const c=await context(width,900);const p=await c.newPage();
  try{
   await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
   const partners=p.locator('.fin-map-hero-shopping .fin-premium-card.is-orderable');
   const all=await partners.count(),visible=await p.locator('.fin-map-hero-shopping .fin-premium-card.is-orderable:visible').count();
   if(all!==visible)throw Error('Hidden partner offers: '+visible+'/'+all);
   if(await p.locator('[data-testid="panel-show-more-providers"],[data-testid="city-browse-more-offers"]').count())throw Error('Partner expansion control remains');
   const rail=p.locator('#city-offer-rail');if(await rail.count()&&await rail.evaluate(e=>e.scrollHeight>e.clientHeight+3&&getComputedStyle(e).overflowY!=='visible'))throw Error('City partner rail is clipped');
   await shot(p,'all-partners-'+name(route,width));
   checks.push({label:'all-partners-visible',route,width,ok:true,all,visible});
  }catch(e){checks.push({label:'all-partners-visible',route,width,ok:false,error:String(e)});}
  finally{await c.close();}
 }
}
// Provider-family conversion checks: real routes, visible price cards, exact plan handoff.
for(const [route,kind] of [['/providers/metronet','national'],['/providers/att','national'],['/providers/spectrum','national'],['/providers/att/oh','regional'],['/internet/oh/cincinnati/spectrum','regional']]){
 for(const width of [390,1440]){
  const c=await context(width,900);const p=await c.newPage();
  try{
   await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
   const national=kind==='national';
   const card=p.locator(national?'#plans .fin-profile-plan-card:visible':'.fin-map-hero-shopping .fin-regional-plan:visible').first();
   await card.waitFor({state:'visible'});
   const box=await card.boundingBox();
   if(box.y>(national&&width<640?540:900))throw Error('First plan below initial shopping screen: '+Math.round(box.y));
   if(national){
    if(await p.getByTestId('provider-search-input').count())throw Error('National provider page sends shoppers to search results');
    const cards=p.locator('#plans .fin-profile-plan-card');
    if(await cards.count()!==await p.locator('#plans .fin-profile-plan-card:visible').count())throw Error('Provider plan is hidden');
    if(!await p.getByTestId('provider-hero-request').isVisible())throw Error('Direct request action is missing');
   }
   await shot(p,'provider-buy-first-'+name(route,width));
   const urlBefore=p.url();
   const button=card.locator('button').last();
   const target=await button.getAttribute('data-testid');
   await button.click();
   const d=p.getByTestId('online-request-dialog');await d.waitFor();
   if(p.url()!==urlBefore)throw Error('Plan click navigated away from provider page');
   const plan=p.getByTestId('request-plan');
   await plan.waitFor({state:'visible'});
   const chosen=await plan.inputValue();
   if(!chosen||!target?.endsWith(chosen))throw Error('Selected plan not retained in checkout');
   await shot(p,'provider-plan-checkout-'+name(route,width));
   await p.getByTestId('request-next').click();
   await p.getByTestId('request-street').waitFor();
   if(p.url()!==urlBefore)throw Error('Customer details navigated away from provider');
   await shot(p,'provider-direct-order-details-'+name(route,width));
   checks.push({label:'provider-buy-first',route,width,ok:true,firstPlanY:Math.round(box.y),selectedPlan:chosen,directOrder:true});
  }catch(e){checks.push({label:'provider-buy-first',route,width,ok:false,error:String(e).slice(0,400)});await shot(p,'provider-buy-first-failed-'+name(route,width)).catch(()=>{});}
  finally{await c.close();}
 }
}
// Checkout visual hierarchy: choices are quiet, form fields remain recognizable, one dominant action.
for(const width of [320,390,1440]){
 const c=await context(width,900);const p=await c.newPage();
 try{
  await p.goto(base+'/providers/metronet',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  await p.locator('#plans .fin-profile-plan-card:visible button').first().click();
  const d=p.getByTestId('online-request-dialog');await d.waitFor();
  if(await d.locator('.fin-request-choice button').count())throw Error('Redundant choice controls remain');
  if(await d.locator('select[data-testid=request-provider] option[value=__guided__]').count())throw Error('Removed guided option reappeared');
  if(!await d.getByTestId('request-brand-header').isVisible()||await d.getAttribute('data-brand')!=='metronet')throw Error('Provider-branded checkout missing');
  if(await d.getByTestId('request-provider').isVisible())throw Error('Preselected provider must not require repeated choice');
  if(await d.locator('ol li').evaluateAll(es=>es.some(e=>getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)')))throw Error('Progress looks like buttons');
  const plan=p.getByTestId('request-plan');const id=await plan.inputValue();if(!id)throw Error('Selected plan missing');
  const brandLogo=d.locator('.fin-request-brand-logo img');
  await brandLogo.waitFor({state:'visible'});
  const logoGeometry=await brandLogo.evaluate(e=>({background:getComputedStyle(e).backgroundColor,fit:getComputedStyle(e).objectFit,w:e.clientWidth,h:e.clientHeight,loaded:e.complete&&e.naturalWidth>0,right:e.getBoundingClientRect().right,parentRight:e.parentElement.getBoundingClientRect().right}));
  if(logoGeometry.background!=='rgb(255, 255, 255)'||logoGeometry.fit!=='contain'||!logoGeometry.loaded||logoGeometry.w<100||logoGeometry.right>logoGeometry.parentRight+1)throw Error('Checkout wordmark contrast or fit failed '+JSON.stringify(logoGeometry));
  if(await d.locator('.fin-request-plan-summary:visible').count())throw Error('Duplicate plan price summary remains');
  if(await d.locator('.fin-request-plan-picker select:visible').count()!==1)throw Error('Expected one plan selector');
  await shot(p,'clean-checkout-plan-'+width);
  await p.getByTestId('request-next').click();await p.getByTestId('request-step-person').waitFor();
  const expected=['request-first-name','request-last-name','request-email','request-phone','request-street','request-zip'];
  for(const t of expected)if(!await p.getByTestId(t).isVisible())throw Error('Missing contact field '+t);
  for(const ac of ['address-line2','address-level2'])if(!await d.locator('input[autocomplete="'+ac+'"]').isVisible())throw Error('Missing address field '+ac);
  if(!await d.getByTestId('request-state').isVisible()||!await d.getByTestId('request-dob').isVisible()||!await d.getByTestId('request-install-date').isVisible())throw Error('Missing state dropdown, DOB, or installation calendar');
  await shot(p,'clean-checkout-details-'+width);
  checks.push({label:'clean-checkout',width,ok:true,selectedPlan:id});
 }catch(e){checks.push({label:'clean-checkout',width,ok:false,error:String(e)});await shot(p,'clean-checkout-failed-'+width).catch(()=>{});}
 finally{await c.close();}
}
// Compare the same actual rendered cards with the verified feed enabled and disabled.
const promoSeed=JSON.parse(await fs.readFile('frontend/src/data/commercial/activePromotions.json','utf8'));
for(const [route,selector] of [['/providers/metronet','#plans .fin-profile-plan-card'],['/zip/45240','.fin-premium-card.is-orderable'],['/zip/40517','.fin-premium-card.is-orderable'],['/internet/oh/cincinnati','.fin-city-hero-offer'],['/internet/oh/cincinnati/spectrum','.fin-regional-plan'],['/internet-deals','.fin-guide-plan']]){
 for(const width of [390,1440]){
  const dimensions=[];let matched=0;
  try{
   for(const active of [false,true]){
    const c=await context(width,900);const p=await c.newPage();
    try{
     const feed=active?{...promoSeed,offers:promoSeed.offers.map(o=>({...o,verifiedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+86400000).toISOString()}))}:{...promoSeed,offers:[]};
     await c.route('**/promotions/current.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(feed),headers:{'Access-Control-Allow-Origin':'*'}}));
     await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
     await p.locator(selector).first().waitFor({state:'visible',timeout:8000});await p.waitForTimeout(800);
     const cards=await p.locator(selector+':visible').evaluateAll(es=>es.map(e=>({height:e.getBoundingClientRect().height,top:e.getBoundingClientRect().top,labels:[...e.querySelectorAll('.fin-promo-inline summary')].map(x=>({text:x.textContent,clipped:x.scrollWidth>x.clientWidth+1}))})));
     if(active){matched=cards.reduce((n,x)=>n+x.labels.length,0);if(cards.some(x=>x.labels.some(y=>y.clipped)))throw Error('Promotion label clipped');}
     dimensions.push(cards);
     await shot(p,'promotion-'+(active?'active-':'off-')+name(route,width));
    }finally{await c.close();}
   }
   const [off,on]=dimensions;
   if(off.length!==on.length||off.some((x,j)=>on[j].height>x.height+2||on[j].top>x.top+3))throw Error('Promotion pushes cards down');
   if(route==='/providers/metronet'&&matched<2)throw Error('1 Gig and 2 Gig promotions missing');
   checks.push({label:'inline-promotion-layout',route,width,ok:true,matched});
  }catch(e){checks.push({label:'inline-promotion-layout',route,width,ok:false,error:String(e)});}
 }
}
// Browser evidence for real Cloudflare measurements and forced primary outage.
for(const fallback of [false,true]){
 const width=390,c=await context(width,844),p=await c.newPage();
 try{
  let backupCalls=0;
  await c.route('https://speed.cloudflare.com/**',r=>fallback?r.abort():r.continue());
  await c.route('**/api/speed-measurement?**',async r=>{
    backupCalls++;const q=r.request(),u=new URL(q.url()),body=q.postDataBuffer();
    const data=await speedBackup({queryStringParameters:Object.fromEntries(u.searchParams),httpMethod:q.method(),headers:q.headers(),body:body?.toString('base64'),isBase64Encoded:Boolean(body)});
    await r.fulfill({status:data.statusCode,headers:data.headers,body:data.isBase64Encoded?Buffer.from(data.body,'base64'):data.body});
  });
  await p.goto(base+'/internet-speed-test',{waitUntil:'domcontentloaded',timeout:25000});await ready(p);
  await shot(p,'speed-test-ready-'+(fallback?'backup':'edge'));
  await p.getByRole('button',{name:'Start speed test'}).click();
  if(!fallback){await p.waitForTimeout(2500);await shot(p,'speed-test-in-progress');}
  await p.locator('.fin-speed-insight').waitFor({state:'visible',timeout:80000});
  const insight=await p.locator('.fin-speed-insight').innerText();
  if(fallback?(!backupCalls||!insight.includes('FIN website endpoint')):(backupCalls||!insight.includes('Cloudflare edge')))throw Error('Unexpected measurement endpoint: '+insight);
  await shot(p,'speed-test-results-'+(fallback?'backup':'edge'));
  await p.getByTestId('speed-results-search-input').fill('45240');
  await p.getByRole('button',{name:'See My Options',exact:true}).click();
  await p.waitForURL(/\/zip\/45240(?:\?|$)/,{timeout:20000});
  checks.push({label:'speed-test-direct-results',fallback,ok:true,backupCalls});
 }catch(e){checks.push({label:'speed-test-direct-results',fallback,ok:false,error:String(e).slice(0,500)});await shot(p,'speed-test-failed-'+(fallback?'backup':'edge')).catch(()=>{});}
 finally{await c.close();}
}
await fs.writeFile(output+'/redesign-checks.json',JSON.stringify(checks,null,2));
await fs.writeFile(output+'/report.json',JSON.stringify({base,results,flows,checks},null,2));
console.log('REDESIGN CHECKS '+JSON.stringify(checks));
await browser.close();
const pageFailures=results.filter(r=>r.error||r.status!==200||!r.h1?.length||r.documentWidth>r.viewport+3);
console.log('PAGE FAILURES '+JSON.stringify(pageFailures.map(r=>({route:r.route,width:r.width,documentWidth:r.documentWidth,viewport:r.viewport,error:r.error,status:r.status}))));
if(checks.some(c=>!c.ok)||pageFailures.length||flows.some(f=>f.error&&f.label.startsWith('checkout-')))process.exitCode=1;
