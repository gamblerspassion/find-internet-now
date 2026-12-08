"""Local browser release check; screenshots are evidence, not a live performance benchmark."""
import json, pathlib, sys, re
from playwright.sync_api import sync_playwright
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
root=pathlib.Path(__file__).resolve().parents[1]
approval=json.loads((root/'src/seo/publication-approval.json').read_text())
allowed=set(approval['approvedPaths'])
base='http://127.0.0.1:4173'
routes=['/','/explore','/internet/oh','/internet/tx','/internet/tx/houston','/internet/nv/las-vegas','/internet/oh/forest-park','/zip/45240','/internet/oh/cincinnati/areas/avondale','/providers/frontier','/compare/att-vs-xfinity','/compare/verizon-vs-tmobile','/compare/hughesnet-vs-starlink','/compare','/cheap-internet','/fiber-internet','/cable-internet','/fastest-internet','/internet-deals','/local-guides/tx/houston/fiber-internet','/local-guides/nv/las-vegas/cable-internet','/research/fiber-vs-cable-zip-footprint-comparison','/research/gigabit-tier-reporting-depth','/internet-speed-calculator','/internet-cost-calculator','/internet-plan-comparison']
provider_city=next(p for p in sorted(allowed) if re.fullmatch(r'/internet/oh/[^/]+/spectrum',p) and '/providers/spectrum/oh' in allowed)
routes.extend(['/local-guides/ny/new-york/cheap-internet','/local-guides/tx/conroe/cable-internet','/providers/metronet/az','/compare/att-vs-verizon','/compare/spectrum-vs-tmobile','/compare/frontier-vs-verizon',provider_city,'/providers/spectrum/oh','/providers/xfinity/wi'])
# The ZIP is a valid lookup even if not in the standalone canonical cohort.
assert all(p in allowed for p in routes if not p.startswith('/zip/')), [p for p in routes if p not in allowed and not p.startswith('/zip/')]
selectors={'/explore':'[data-testid="priority-city-links"]','/internet/oh':'#state-city-directory','/internet/tx':'#state-city-directory','/cheap-internet':'[data-testid="national-local-shopping-guides"]','/fiber-internet':'[data-testid="national-local-shopping-guides"]','/cable-internet':'[data-testid="national-local-shopping-guides"]','/fastest-internet':'[data-testid="national-local-shopping-guides"]','/internet-deals':'[data-testid="national-local-shopping-guides"]','/local-guides/tx/houston/fiber-internet':'[data-testid="local-shopping-dashboard"]','/local-guides/nv/las-vegas/cable-internet':'[data-testid="local-shopping-dashboard"]','/research/fiber-vs-cable-zip-footprint-comparison':'[data-testid="research-contextual-shopping-links"]','/research/gigabit-tier-reporting-depth':'[data-testid="tool-contextual-shopping-links"]','/internet-speed-calculator':'[data-testid="tool-contextual-shopping-links"]','/internet-cost-calculator':'[data-testid="tool-contextual-shopping-links"]','/internet-plan-comparison':'[data-testid="tool-contextual-shopping-links"]','/compare/att-vs-xfinity':'[data-testid="comparison-decision-links"]','/compare/verizon-vs-tmobile':'[data-testid="comparison-decision-links"]','/compare/hughesnet-vs-starlink':'[data-testid="comparison-decision-links"]','/compare':'[data-testid="compare-approved-pairs"]','/internet/tx/houston':'[data-testid="market-peer-links"]','/internet/oh/cincinnati/areas/avondale':'[data-testid="market-peer-links"]','/providers/xfinity/wi':'[data-testid="provider-state-multi-city-overlap"]',provider_city:'[data-testid="provider-city-state-guide"]'}
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 for width,height in [(390,844),(1440,900),(320,720)]:
  selected=routes if width!=320 else ['/','/internet/tx/houston','/cheap-internet','/local-guides/nv/las-vegas/cable-internet','/internet-cost-calculator']
  context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
  # Keep requests local and read-only: no live order, external analytics or address lookup.
  context.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') and r.request.method in ('GET','HEAD','OPTIONS') else r.abort())
  for path in selected:
   page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:errors.append(m.text) if m.type=='error' and re.search(r'hydrat|Minified React error #(?:418|423|425)',m.text,re.I) else None)
   row={'path':path,'width':width,'errors':errors}
   name=f'{width}-{path.strip("/").replace("/","-") or "home"}'
   try:
    response=page.goto(base+path,wait_until='domcontentloaded',timeout=45000)
    assert response and response.ok, 'HTTP failure'
    page.locator('h1').first.wait_for(state='visible',timeout=30000)
    page.wait_for_timeout(900)
    assert page.locator('h1').count()==1,'Expected one H1'
    row['title']=page.title();row['h1']=page.locator('h1').first.inner_text()
    assert row['title'] and row['h1'].strip(),'Missing title or H1'
    assert page.locator('link[rel=canonical]').get_attribute('href')=='https://findinternetnow.com'+path,'Canonical mismatch'
    assert 'noindex' in (page.locator('meta[name=robots]').get_attribute('content') or ''),'Local staging not held from indexing'
    row['widthActual']=page.evaluate('document.documentElement.scrollWidth')
    assert row['widthActual']<=width+2,'Horizontal page overflow'
    page.screenshot(path=str(out/(name+'-viewport.png')),timeout=30000)
    if path in selectors:
     node=page.locator(selectors[path]).first;node.wait_for(state='visible',timeout=15000)
     if path in ('/cheap-internet','/fiber-internet','/cable-internet','/fastest-internet','/internet-deals'):
      assert node.locator('a[href^="/local-guides/"]').count()==sum(1 for q in allowed if q.startswith('/local-guides/') and q.endswith(path)),'National topic missing local guide destinations'
     if path=='/compare':assert node.locator('a[href^="/compare/"]').count()==91,'Comparison directory incomplete'
     if path=='/explore':assert node.locator('a[href^="/internet/"]').count()==12,'Missing priority city shortcuts'
     if path in ('/internet/oh','/internet/tx'):
      state=path.rsplit('/',1)[-1];expected=sum(1 for q in allowed if re.fullmatch('/internet/'+state+'/[^/]+',q));actual=set(node.locator('a[href^="/internet/"]').evaluate_all('(a)=>a.map(x=>x.getAttribute("href"))'));assert len(actual & allowed)==expected,(expected,len(actual & allowed))
     if path.startswith('/local-guides/'):
      colors=page.locator('[data-testid="breadcrumbs"] ol').first.evaluate('(e)=>({color:getComputedStyle(e).color})');assert colors['color'] in ('rgb(226, 232, 240)','rgb(241, 245, 249)'),colors
     node.scroll_into_view_if_needed(timeout=15000)
     page.screenshot(path=str(out/(name+'-context.png')),timeout=30000)
    if path.startswith('/compare/') and path not in ('/compare/fiber-vs-cable',):
     guidance=page.locator('[data-testid="compare-product-specific-guidance"]');assert guidance.count()==1,'Product-specific guidance missing'
     assert guidance.locator('h4').count()==2,'Missing provider-specific checks'
     assert page.locator('h2').filter(has_text='Compare other providers').count()==1,'Related comparison links missing'
     assert page.locator('h2').filter(has_text='at the same download speed').count()==1,'Equivalent-speed section missing'
    assert not errors,errors
    row['status']='pass'
   except Exception as e:
    row['status']='fail';row['failure']=str(e)
    try:page.screenshot(path=str(out/(name+'-failure.png')),timeout=5000)
    except Exception:pass
   finally:results.append(row);page.close()
  context.close()
 browser.close()
report={'scope':'Compiled local React application with staging crawler policy; external imagery and telemetry blocked; no live submissions. Viewport screenshots, not live Lighthouse metrics.', 'total':len(results),'passed':sum(x['status']=='pass' for x in results),'failed':[x for x in results if x['status']=='fail'],'results':results}
(out/'results.json').write_text(json.dumps(report,indent=2))
print('FINAL_BROWSER_ACCEPTANCE '+json.dumps({k:v for k,v in report.items() if k!='results'}))
raise SystemExit(bool(report['failed']))
