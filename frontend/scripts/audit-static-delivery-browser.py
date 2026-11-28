"""Browser verification of the isolated local pilot; no production traffic or form submission."""
import argparse, json, pathlib, re, statistics, time
from playwright.sync_api import sync_playwright
ROUTES=['/','/internet/oh/cincinnati','/internet/oh/forest-park','/zip/45240','/zip/43230','/zip/40517','/internet/oh/cincinnati/areas/avondale','/internet/oh','/providers/frontier','/compare/att-vs-xfinity']
p=argparse.ArgumentParser();p.add_argument('--origin',default='http://127.0.0.1:4173');p.add_argument('--out',default='static-delivery-browser-report');p.add_argument('--chromium');p.add_argument('--repeats',type=int,default=3);a=p.parse_args()
out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True)
results=[]; failures=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True, executable_path=a.chromium,args=['--no-sandbox'])
 for width,height in [(390,844),(1440,900)]:
  for route in ROUTES:
   for mode in ['baseline','static']:
    for repeat in range(a.repeats):
     context=browser.new_context(viewport={'width':width,'height':height},extra_http_headers={'X-FIN-Pilot-Mode':mode},service_workers='block')
     # Isolate local site comparisons from variable third-party imagery, fonts and telemetry.
     # These results are lab-only, not a competitor benchmark or full live map verification.
     context.route('**/*',lambda r: r.continue_() if r.request.url.startswith(a.origin+'/') else r.abort())
     page=context.new_page(); errors=[];reqs=[]
     page.on('pageerror',lambda e:errors.append(str(e)))
     page.on('console',lambda m:errors.append(m.text) if m.type=='error' and re.search(r'hydrat|Minified React error #(?:418|423|425)',m.text,re.I) else None)
     page.on('request',lambda r:reqs.append(r.url))
     page.add_init_script('''window.__finAudit={lcp:null,cls:0,firstOffer:null,loadingSeen:false};
       new PerformanceObserver(l=>{for(const e of l.getEntries())window.__finAudit.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
       new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__finAudit.cls+=e.value}).observe({type:'layout-shift',buffered:true});
       function poll(){const a=window.__finAudit;const el=document.querySelector('[data-testid^="panel-provider-"]');if(el&&el.getBoundingClientRect().width>0&&a.firstOffer===null)a.firstOffer=performance.now();if(document.querySelector('[data-testid="page-loading"]'))a.loadingSeen=true;requestAnimationFrame(poll)}requestAnimationFrame(poll);''')
     cdp=context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,'downloadThroughput':200000,'uploadThroughput':93750});cdp.send('Emulation.setCPUThrottlingRate',{'rate':4 if width==390 else 1})
     try:
      response=page.goto(a.origin+route,wait_until='domcontentloaded',timeout=60000)
      assert response and response.status==200 and response.headers.get('x-fin-delivery')==('static' if mode=='static' else 'on-demand')
      page.locator('h1').first.wait_for(state='visible',timeout=30000)
      page.wait_for_function('window.__FIN_PILOT_HYDRATED__ === true',timeout=30000);page.wait_for_timeout(1500)
      metrics=page.evaluate('''()=>({...window.__finAudit,ttfb:performance.getEntriesByType('navigation')[0]?.responseStart,heading:document.querySelector('h1')?.textContent,bodyWidth:document.documentElement.scrollWidth,providerIds:Array.from(document.querySelectorAll('[data-testid^="panel-provider-"]')).map(e=>e.dataset.testid),map:Array.from(document.querySelectorAll('[data-testid="zip-map-region"], .fin-static-shopping-map')).map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))})''')
      assert not errors,errors
      assert not metrics['loadingSeen'],'page-level loading state appeared'
      assert metrics['bodyWidth']<=width+2,'horizontal overflow'
      if route.startswith('/zip/'):
       assert page.get_by_test_id('zip-shopping-results').is_visible(),'shopping results not visible'
       assert metrics['providerIds'],'missing provider results'
      data=[u for u in reqs if re.search(r'/data/(markets|offers|local-shopping|provider-cities|overviews)/',u)]
      assert not data,('unexpected initial shopping data requests',data)
      if repeat==0:page.screenshot(path=str(out/f'{width}-{mode}-{route.strip("/").replace("/","-") or "home"}.png'))
      results.append({'route':route,'mode':mode,'width':width,'repeat':repeat,'metrics':metrics,'requests':len(reqs),'shoppingDataRequests':data})
     except Exception as e:failures.append({'route':route,'mode':mode,'width':width,'repeat':repeat,'error':str(e)})
     finally:context.close()
  # Validate unhydrated source on each route and native ZIP submission on the home page.
 for route in ROUTES:
  context=browser.new_context(java_script_enabled=False);context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(a.origin+'/') else r.abort());page=context.new_page()
  try:
   response=page.goto(a.origin+route,wait_until='domcontentloaded');assert response.status==200;assert page.locator('h1').count()==1
   if route.startswith('/zip/'):assert page.get_by_test_id('zip-shopping-results').count()==1
  except Exception as e:failures.append({'route':route,'mode':'javascript-disabled','error':str(e)})
  finally:context.close()
 context=browser.new_context();context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(a.origin+'/') else r.abort());page=context.new_page()
 try:
  page.goto(a.origin+'/',wait_until='domcontentloaded');page.wait_for_function('window.__FIN_PILOT_HYDRATED__ === true');page.wait_for_timeout(1000)
  input_el=page.locator('input[role="combobox"]').first;input_el.fill('43230')
  with page.expect_navigation(wait_until='domcontentloaded',timeout=30000) as nav:input_el.press('Enter')
  response=nav.value;assert response.headers.get('x-fin-delivery')=='static';assert page.url.rstrip('/').endswith('/zip/43230')
 except Exception as e:failures.append({'route':'/ → /zip/43230','mode':'native-search','error':str(e)})
 finally:context.close();browser.close()
for width in [390,1440]:
 for route in ROUTES:
  b=next((x['metrics'] for x in results if x['route']==route and x['mode']=='baseline' and x['width']==width),None);s=next((x['metrics'] for x in results if x['route']==route and x['mode']=='static' and x['width']==width),None)
  if b and s and (b['heading']!=s['heading'] or b['providerIds']!=s['providerIds'] or b['map']!=s['map']):failures.append({'route':route,'width':width,'error':'heading/provider IDs/map dimensions changed'})
report={'scope':'local controlled browser; third-party assets blocked equally; no live map or competitor conclusions','runs':results,'failures':failures,'passed':not failures}
(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps({'runs':len(results),'failures':failures},indent=2));raise SystemExit(bool(failures))
