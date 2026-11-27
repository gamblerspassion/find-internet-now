"""Run against the real compiled staging app. Never submits a real order.
Usage: python scripts/audit-commercial-browser.py http://localhost:3000 /tmp/fin-browser-audit
Requires Python Playwright and a Chromium installation.
"""
import json, os, sys, pathlib, re, shutil, urllib.request
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/'); out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if urlparse(base).hostname not in ('localhost','127.0.0.1','::1'):raise SystemExit('Use a local staging server; no live submissions.')
root=pathlib.Path(__file__).resolve().parents[1]
raw=(root/'src/content/commercialLandingPages.mjs').read_text();landings=json.loads(raw[raw.index('{'):raw.index('};')+1]);
paths=['/','/find','/explore','/providers','/providers/spectrum','/compare','/compare/att-vs-xfinity','/research','/zip/45240','/internet/oh/forest-park','/zip/10001','/zip/90210','/zip/60601']+['/'+s for s in landings]
manifest=json.loads((root/'public/data/seo/locked-city-first-manifest.json').read_text());paths+=manifest['familyPaths']['neighborhood'][:2]+manifest['familyPaths']['provider_city'][:1]+manifest['familyPaths']['provider_state'][:1]
# Confirm the browser is loading the compiled staging app, not an HTML mock.
if not (root/'build/index.html').is_file():raise SystemExit('BLOCKED: real compiled frontend/build/index.html is missing')
with urllib.request.urlopen(base+'/',timeout=10) as response:
 html=response.read().decode('utf-8')
 if not re.search(r'<script[^>]+src=["\'][^"\']*/static/js/[^"\']+\.js',html):raise SystemExit('BLOCKED: local URL does not expose a compiled React bundle')
articles=json.loads((root/'public/data/research/index.json').read_text())['articles']
paths+=['/internet/oh','/technology','/technology/fiber','/about','/methodology']+['/research/'+a['slug'] for a in articles]
paths=list(dict.fromkeys(paths))
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True)
 for width,height in [(1440,900),(768,1024),(390,844),(320,720)]:
  context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
  # No mutation can reach any remote or local backend during this audit.
  def safe_route(route):
   req=route.request
   if req.method not in ('GET','HEAD','OPTIONS') or re.search(r'/(?:api|\.netlify/functions)/(?:order-request|internet-inquiry)(?:[/?]|$)',req.url):route.abort()
   else:route.continue_()
  context.route('**/*',safe_route)
  context.add_init_script("""window.__finAudit={lcp:null,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__finAudit.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__finAudit.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}""")
  for path in paths:
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));row={'path':path,'width':width,'errors':errors}
   try:
    response=page.goto(base+path,wait_until='domcontentloaded',timeout=45000);assert response and response.ok, 'HTTP failure'
    page.locator('main h1').first.wait_for(state='visible',timeout=45000)
    assert page.locator('h1').count()==1, 'Expected exactly one H1';row['title']=page.title();row['h1']=page.locator('main h1').first.inner_text();assert row['h1'].strip()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'), 'Horizontal page overflow'
    row['labMetrics']=page.evaluate('({lcp:window.__finAudit?.lcp??null,cls:window.__finAudit?.cls??null,domContentLoaded:performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd??null})')
    assert 'noindex' in (page.locator('meta[name=robots]').get_attribute('content') or ''), 'Staging route not held from indexing'
    assert not re.search(r'\b(?:ZCTA|ZTA)s?\b',page.locator('main').inner_text(),re.I), 'Internal ZIP terminology visible'
    if path[1:] in landings:assert 'noindex' in page.locator('meta[name=robots]').get_attribute('content'), 'New page not held from indexing'
    if path=='/zip/45240':
     compare=page.get_by_test_id('local-provider-compare');compare.wait_for();selects=compare.locator('select');opts=selects.nth(0).locator('option').evaluate_all('(o)=>o.map(x=>x.value).filter(Boolean)');assert len(opts)>=2
     assert selects.nth(0).input_value()!=selects.nth(1).input_value();compare.get_by_role('button',name='Compare Providers',exact=True).click();page.get_by_test_id('mobile-provider-comparison').wait_for(state='visible')
     filters=page.get_by_role('group',name='Filter internet providers');
     if filters.count():
      buttons=filters.get_by_role('button');buttons.nth(1).click();assert buttons.nth(1).get_attribute('aria-pressed')=='true';buttons.first.click()
    if path=='/research':
     explorer=page.get_by_test_id('national-research-explorer');explorer.get_by_label('Network metric').select_option('gig');explorer.get_by_label('State or territory').select_option('OH');assert explorer.locator('article').count()==2
    if path=='/zip/45240':
     action=page.locator('[data-orderable=true] button[data-testid$="-order"]').first
     if action.count():
      action.click();dialog=page.get_by_test_id('online-request-dialog');dialog.wait_for();assert dialog.get_by_test_id('request-provider').is_visible();assert dialog.get_by_test_id('request-next').is_enabled();dialog.get_by_test_id('request-next').click();dialog.get_by_test_id('request-step-person').wait_for();assert not dialog.get_by_test_id('request-next').is_enabled()
      # Synthetic values only. A page-level route intercepts POST before it reaches any server.
      for field,value in [('request-name','Synthetic Test'),('request-email','audit@example.invalid'),('request-phone','5135550100'),('request-street','123 Example Road'),('request-zip','45240')]:dialog.get_by_test_id(field).fill(value)
      dialog.get_by_label('City',exact=True).fill('Cincinnati');dialog.get_by_label('State',exact=True).fill('OH');dialog.get_by_test_id('request-next').click();dialog.get_by_test_id('request-step-confirm').wait_for();submit=dialog.get_by_test_id('request-submit');assert not submit.is_enabled();dialog.get_by_test_id('request-consent').check();assert submit.is_enabled()
      attempts=[]
      def mock_order(route):
       payload=route.request.post_data_json;attempts.append(payload);assert not any(re.search(r'(?:ssn|social.?security|pin|password)',key,re.I) for key in payload);assert payload.get('consent') is True and payload.get('email')=='audit@example.invalid';assert 'request_program_id' in payload
       if len(attempts)==1:route.fulfill(status=503,json={'status':'error','message':'Synthetic temporary failure'})
       else:route.fulfill(status=202,json={'status':'request_received','receipt':'FIN-AUDIT000','sheet_acknowledged':True})
      page.route(base+'/api/order-request',mock_order);submit.click();dialog.get_by_test_id('request-error').wait_for();submit.click();dialog.get_by_test_id('request-received').wait_for();assert len(attempts)==2;page.unroute(base+'/api/order-request',mock_order);page.keyboard.press('Escape');dialog.wait_for(state='hidden');row['checkout']='synthetic selection, validation, error recovery and confirmation passed; no live submission'
     else:row['checkout']='not exercised: no eligible internal request button';raise AssertionError(row['checkout'])
    page.screenshot(path=str(out/f'{width}-{path.strip("/").replace("/","-") or "home"}.png'),full_page=True,timeout=45000)
    assert not errors,errors;row['status']='pass'
   except Exception as e:row['status']='fail';row['failure']=str(e)
   finally:results.append(row);page.close()
  context.close()
 browser.close()
(out/'results.json').write_text(json.dumps(results,indent=2));print(json.dumps({'total':len(results),'passed':sum(x['status']=='pass' for x in results),'failed':[x for x in results if x['status']=='fail']},indent=2));sys.exit(any(x['status']=='fail' for x in results))
