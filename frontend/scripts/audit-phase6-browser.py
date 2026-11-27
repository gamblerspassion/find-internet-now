import json, pathlib, subprocess, base64, sys, zipfile
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
if len(sys.argv)!=2: raise SystemExit('Usage: python scripts/audit-phase6-browser.py /path/to/phase4.zip')
with zipfile.ZipFile(sys.argv[1]) as archive: original=archive.read('frontend/src/components/map/static/visualRenderer.mjs').decode()
# Render exactly the responsive source sets and shared HTML wrapper without requiring React build.
js='''import {homeHeroMobile as m,homeHeroDesktop as d} from './src/content/homeHeroImages.mjs';import {renderHtmlDocument} from './src/ssr/htmlDocument.mjs';const body=`<picture><source media="${m.media}" srcset="${m.srcSet}" sizes="${m.sizes}"><img data-testid="home-static-map-image" src="${d.src}" srcset="${d.srcSet}" sizes="${d.sizes}" width="1672" height="941" fetchpriority="high" style="width:100%;height:auto"></picture>`;console.log(renderHtmlDocument('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>',{html:body,head:{title:'Fixture',description:'Fixture',noindex:true},preload:{}}));'''
html=subprocess.check_output(['node','--input-type=module','-e',js],cwd=root)
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h,dpr in [(390,844,1),(390,844,2),(768,1024,1),(1440,900,1),(1440,900,2)]:
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr);page=c.new_page();req=[]
  def asset(route):
   name=route.request.url.split('/')[-1];req.append(name);route.fulfill(status=200,body=(root/'public/images'/name).read_bytes(),content_type='image/webp')
  page.route('https://example.com/images/**',asset)
  page.set_content(html.decode().replace('<head>','<head><base href="https://example.com/">'))
  page.locator('img').evaluate('(i)=>i.decode()');img=page.locator('img').evaluate('(i)=>({src:i.currentSrc,width:i.naturalWidth})');assert len(set(req))==1,(w,dpr,req);assert img['src'].split('/')[-1] in req;results.append({'width':w,'height':h,'dpr':dpr,'selected':img['src'].split('/')[-1],'imageRequests':len(req)});c.close()
 page=b.new_page();page.set_content('<canvas id="a" width="660" height="620"></canvas><canvas id="b" width="660" height="620"></canvas>')
 def dataurl(s):return 'data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
 oldurl=dataurl(original);cacheurl=dataurl((root/'src/components/map/static/visualResourceCache.mjs').read_text());nexturl=dataurl((root/'src/components/map/static/visualRenderer.mjs').read_text().replace('./visualResourceCache.mjs',cacheurl));
 parity=page.evaluate('''async({oldurl,nexturl})=>{const old=await import(oldurl);const next=await import(nexturl);const frame={width:660,height:620,zoom:13,center:[-90,30],path:'M100,150L500,120L510,440L200,480Z',pin:[330,310],label:'Test area',name:'Test area',kind:'Local area',hasPin:true};const t={x:0,y:0,n:1,left:0,top:0,s:660};const layers=[{name:'transportation',extent:660,features:[{type:2,props:{class:'motorway'},lines:[[[50,200],[600,220]]]},{type:2,props:{class:'minor'},lines:[[[80,450],[600,480]]]},{type:2,props:{class:'path'},lines:[[[100,100],[600,540]]]}]},{name:'place',extent:660,features:[{type:1,props:{name:'Neighbor',class:'city'},lines:[[[200,80]]]},{type:1,props:{name:'Test area',class:'city'},lines:[[[300,300]]]}]},{name:'transportation_name',extent:660,features:[{type:2,props:{name:'Test Road'},lines:[[[50,200],[600,220]]]}]}];const tiles=[{t,layers}];const a=document.querySelector('#a'),b=document.querySelector('#b');old.createVisualRenderer(660,620).paint(a.getContext('2d'),frame,tiles);const render=next.createVisualRenderer(660,620);render.paint(b.getContext('2d'),frame);render.paint(b.getContext('2d'),frame,tiles);return a.toDataURL()===b.toDataURL();}''',{'oldurl':oldurl,'nexturl':nexturl});assert parity; b.close()
print(json.dumps({'scope':'Chromium actual local image requests and Canvas 2D fixture pixel comparison; not full React page or live imagery','responsiveCases':results,'pixelIdenticalFixture':parity},indent=2))
