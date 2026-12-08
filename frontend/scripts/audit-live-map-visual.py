"""Read-only production visual smoke. No address submission or mutations."""
import json,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path('live-map-visual');out.mkdir(exist_ok=True)
origin='https://findinternetnow.com'
paths=['/internet/oh','/internet/tx/houston','/internet/oh/cincinnati/areas/avondale','/zip/45240','/internet/oh/beavercreek/spectrum','/providers/spectrum/oh']
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width,height in [(1440,900),(390,844)]:
  c=b.new_context(viewport={'width':width,'height':height},service_workers='block')
  c.route('**/*',lambda r:r.continue_() if r.request.method in ('GET','HEAD','OPTIONS') else r.abort())
  for path in paths:
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));row={'path':path,'width':width}
   try:
    r=page.goto(origin+path,wait_until='domcontentloaded',timeout=45000);assert r and r.ok
    page.locator('h1').first.wait_for(state='visible',timeout=30000)
    if width==390:
     control=page.get_by_text('View local map',exact=False).first
     if control.count() and control.is_visible():control.click(timeout=10000)
    page.wait_for_timeout(5000)
    row['h1']=page.locator('h1').first.inner_text()
    row['satelliteUnavailable']=page.get_by_text('Satellite imagery unavailable',exact=False).count()>0
    row['horizontalOverflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+2')
    row['errors']=errors
    page.screenshot(path=str(out/(str(width)+'-'+path.strip('/').replace('/','-')+'.png')))
    row['status']='pass' if not row['horizontalOverflow'] and not errors else 'fail'
   except Exception as e:row['status']='fail';row['failure']=str(e)
   finally:rows.append(row);page.close()
  c.close()
 b.close()
report={'scope':'Existing live production prior to promotion; external imagery allowed, read-only requests only','cases':rows,'passed':sum(r['status']=='pass' for r in rows),'total':len(rows),'satelliteUnavailable':sum(r.get('satelliteUnavailable',False) for r in rows)}
(out/'report.json').write_text(json.dumps(report,indent=2));print('LIVE_MAP_VISUAL '+json.dumps(report));raise SystemExit(any(r['status']=='fail' for r in rows))
