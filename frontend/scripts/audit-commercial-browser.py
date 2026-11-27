"""Run against the real compiled staging app. Never submits a real order.
Usage: python scripts/audit-commercial-browser.py http://localhost:3000 /tmp/fin-browser-audit
Requires Python Playwright and a Chromium installation.
"""
import json, os, sys, pathlib, re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/'); out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if urlparse(base).hostname not in ('localhost','127.0.0.1','::1'):raise SystemExit('Use a local staging server; no live submissions.')
root=pathlib.Path(__file__).resolve().parents[1]
raw=(root/'src/content/commercialLandingPages.mjs').read_text();landings=json.loads(raw[raw.index('{'):raw.index('};')+1]);
paths=['/','/find','/explore','/providers','/providers/spectrum','/compare','/compare/att-vs-xfinity','/research','/zip/45240','/internet/oh/forest-park','/zip/10001','/zip/90210','/zip/60601']+['/'+s for s in landings]
manifest=json.loads((root/'public/data/seo/locked-city-first-manifest.json').read_text());paths+=manifest['familyPaths']['neighborhood'][:2]+manifest['familyPaths']['provider_city'][:1]+manifest['familyPaths']['provider_state'][:1]
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True)
 for width,height in [(1440,900),(768,1024),(390,844),(320,720)]:
  context=browser.new_context(viewport={'width':width,'height':height});context.route('**/api/order-request',lambda route:route.abort())
  for path in paths:
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));row={'path':path,'width':width,'errors':errors}
   try:
    response=page.goto(base+path,wait_until='domcontentloaded',timeout=45000);assert response and response.ok, 'HTTP failure'
    page.locator('main h1').first.wait_for(state='visible',timeout=45000)
    assert page.locator('h1').count()==1, 'Expected exactly one H1';row['title']=page.title();row['h1']=page.locator('main h1').first.inner_text();assert row['h1'].strip()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'), 'Horizontal page overflow'
    assert not re.search(r'\b(?:ZCTA|ZTA)s?\b',page.locator('main').inner_text(),re.I), 'Internal ZIP terminology visible'
    if path[1:] in landings:assert 'noindex' in page.locator('meta[name=robots]').get_attribute('content'), 'New page not held from indexing'
    if path=='/zip/45240':
     compare=page.get_by_test_id('local-provider-compare');compare.wait_for();selects=compare.locator('select');opts=selects.nth(0).locator('option').evaluate_all('(o)=>o.map(x=>x.value).filter(Boolean)');assert len(opts)>=2
     selects.nth(0).select_option(opts[0]);selects.nth(1).select_option(opts[1]);compare.get_by_role('button',name='Compare Providers',exact=True).click();page.get_by_test_id('mobile-provider-comparison').wait_for(state='visible')
     filters=page.get_by_role('group',name='Filter internet providers');
     if filters.count():
      buttons=filters.get_by_role('button');buttons.nth(1).click();assert buttons.nth(1).get_attribute('aria-pressed')=='true';buttons.first.click()
    page.screenshot(path=str(out/f'{width}-{path.strip("/").replace("/","-") or "home"}.png'),full_page=True,timeout=45000)
    assert not errors,errors;row['status']='pass'
   except Exception as e:row['status']='fail';row['failure']=str(e)
   finally:results.append(row);page.close()
  context.close()
 browser.close()
(out/'results.json').write_text(json.dumps(results,indent=2));print(json.dumps({'total':len(results),'passed':sum(x['status']=='pass' for x in results),'failed':[x for x in results if x['status']=='fail']},indent=2));sys.exit(any(x['status']=='fail' for x in results))
