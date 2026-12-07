import test from 'node:test';
import assert from 'node:assert/strict';
import {referralSourceLabel,currentShopSession} from '../src/analytics/shopEvents.mjs';
import {makeLead} from '../../netlify/functions/internet4all-sheet.mjs';

test('identify search engines and AI referrals from referring domain without retaining URL paths',()=>{
 assert.equal(referralSourceLabel({referrer:'https://www.google.com/search?q=internet'}),'Google (referring website)');
 assert.equal(referralSourceLabel({referrer:'https://chatgpt.com/c/private-conversation'}),'ChatGPT (referring website)');
 assert.equal(referralSourceLabel({referrer:'https://www.bing.com/search?q=x'}),'Bing (referring website)');
 assert.equal(referralSourceLabel({referrer:'https://reddit.com/r/example/comments/private'}),'Reddit (referring website)');
 assert.equal(referralSourceLabel({referrer:'https://otherwebsite.example/sensitive-path?x=123'}),'otherwebsite.example (referring website)');
 assert.doesNotMatch(referralSourceLabel({referrer:'https://chatgpt.com/c/private-conversation'}),/private-conversation/);
});

test('campaign source and direct traffic are labeled without inventing a referrer',()=>{
 assert.equal(referralSourceLabel({utmSource:'google',utmMedium:'cpc'}),'Google (campaign tag)');
 assert.equal(referralSourceLabel({utmSource:'chatgpt'}),'ChatGPT (campaign tag)');
 assert.equal(referralSourceLabel({}),'Direct / unknown (no referring website)');
 assert.equal(referralSourceLabel({gclid:true}),'Google Ads (click identifier)');
 assert.equal(referralSourceLabel({referrer:'https://findinternetnow.com/other-page'}),'Direct / unknown (no referring website)');
});

test('first-touch source persists for same-tab navigation',()=>{
 const values=new Map();
 const prior=globalThis.window;
 globalThis.window={
  location:{pathname:'/zip/45240',search:'',href:'https://findinternetnow.com/zip/45240'},
  document:{referrer:'https://chatgpt.com/c/sensitive'},
  crypto:{randomUUID:()=> '12345678-1234-1234-1234-123456789abc'},
  sessionStorage:{getItem:key=>values.get(key)||null,setItem:(key,v)=>values.set(key,v)},
 };
 try{
  const first=currentShopSession();
  assert.equal(first.referralSource,'ChatGPT (referring website)');
  globalThis.window.document.referrer='';
  globalThis.window.location.pathname='/internet/oh/cincinnati';
  assert.equal(currentShopSession().referralSource,'ChatGPT (referring website)');
 }finally{
  if(prior===undefined)delete globalThis.window;else globalThis.window=prior;
 }
});

test('FIN lead puts a single referral line in existing sheet message without extra columns',()=>{
 const lead=makeLead({
  name:'Synthetic Test',provider:'Frontier',providerId:'frontier',
  planName:'Test Plan',request_referral_source:'Google (referring website)',
  request_traffic_source:'organic'
 },{receipt:'FIN-12345678'});
 assert.match(lead.message,/Referred by: Google \(referring website\)/);
 assert.match(lead.message,/Traffic: organic/);
 assert.doesNotMatch(lead.message,/https:\/\/www.google.com\/search/);
 assert.equal(lead.request_referral_source,undefined);
});

// Regression: preserve the price actually displayed to the user.
test('customer-selected monthly price travels to the Sheet message alongside attribution',()=>{
 const lead=makeLead({name:'Synthetic QA',provider:'AT&T Internet Air',providerId:'att',
  planName:'AT&T Internet Air',plan_price_monthly:'$60/mo',
  request_referral_source:'ChatGPT (referring website)',request_traffic_source:'referral'
 },{receipt:'IA-1234567890ABCDEF1234567890ABCDEF'});
 assert.ok(lead.message.includes('Plan: AT&T Internet Air; Monthly price: $60/mo; Entry:'));
 assert.ok(lead.message.includes('Referred by: ChatGPT (referring website)'));
 const noPrice=makeLead({name:'Synthetic QA',provider:'Frontier',providerId:'frontier',
  planName:'Fiber',plan_price_monthly:'invalid-price'},{receipt:'FIN-12345678'});
 assert.ok(!noPrice.message.includes('Monthly price:'));
});
test('DOB caption keeps required asterisk together and installation input aligns',async()=>{
 const fs=await import('node:fs');
 const jsx=fs.readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.jsx',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.css',import.meta.url),'utf8');
 assert.ok(jsx.includes('className="fin-request-dob-field" data-testid="request-dob-field"'));
 assert.ok(jsx.includes('htmlFor="fin-request-dob" className="fin-request-date-caption"'));
 assert.ok(jsx.includes('id="fin-request-dob" type="text"'));
 const install=fs.readFileSync(new URL('../src/components/checkout/PreferredInstallDate.jsx',import.meta.url),'utf8');
 assert.ok(install.includes('className="fin-request-date-caption"'));
 assert.ok(install.includes('data-testid="request-install-date"'));
 assert.ok(jsx.includes('plan_price_monthly:customerPlanPrice(selected?.priceMonthly)'));
 assert.ok(css.includes('.fin-request-date-grid>.fin-request-dob-field'));
 assert.ok(css.includes('grid-template-rows:18px 44px'));
 assert.ok(css.includes('height:44px!important'));
 assert.ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
 assert.ok(css.includes('.fin-request-date-grid>.fin-install-picker .fin-install-trigger'));
});
