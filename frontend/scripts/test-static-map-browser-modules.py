from pathlib import Path
import sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image
import io,json,os
root=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def translate_path(self,p):
  if p.startswith('/zip-map/'):p='/public'+p
  return super().translate_path(p)
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);Thread(target=server.serve_forever,daemon=True).start();origin='https://fin-test.example'
img=Image.new('RGB',(256,256),(97,112,110));b=io.BytesIO();img.save(b,format='PNG');png=b.getvalue()
def v(n):
 b=bytearray()
 while n>=128:b.append((n&127)|128);n>>=7
 b.append(n);return bytes(b)
def fld(i,b):return v(i*8+2)+v(len(b))+b
def num(i,n):return v(i*8)+v(n)
def pack(*ns):return b''.join(v(n) for n in ns)
def layer(name,features,keys,vals):return fld(3,fld(1,name.encode())+b''.join(fld(2,f) for f in features)+b''.join(fld(3,k.encode()) for k in keys)+b''.join(fld(4,fld(1,x.encode())) for x in vals)+num(5,4096)+num(15,2))
# Synthetic transportation and place-name features for code-path tests; never claim real map pixels.
road=fld(2,pack(0,0))+num(3,2)+fld(4,pack(9,1000,1000,10,4000,4000))
place=fld(2,pack(0,0,1,1))+num(3,1)+fld(4,pack(9,4000,2000))
mvt=layer('transportation',[road],['class'],['primary'])+layer('place',[place],['class','name'],['city','Fixture place'])
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def fixture(r):
  u=r.request.url;hdr={'Access-Control-Allow-Origin':'*'}
  if 'fin-test.example' in u:
   rel=u.split('fin-test.example/',1)[1];f=root/('public/'+rel if rel.startswith('zip-map/') else rel)
   if f.is_file():r.fulfill(status=200,headers=hdr,content_type='application/javascript' if f.suffix=='.mjs' else 'application/octet-stream',body=f.read_bytes())
   else:r.fulfill(status=404,headers=hdr,body='missing')
  elif 'styles/liberty' in u:r.fulfill(status=200,content_type='application/json',headers=hdr,body=json.dumps({'sources':{'v':{'type':'vector','tiles':['https://tiles.openfreemap.org/test/{z}/{x}/{y}.pbf'],'maxzoom':14}}}))
  elif 'openfreemap.org' in u:r.fulfill(status=200,content_type='application/x-protobuf',headers=hdr,body=mvt)
  elif 'arcgisonline.com' in u:r.fulfill(status=200,content_type='image/png',headers=hdr,body=png)
  else:r.abort()
 page.route('https://**/*',fixture);page.set_content('<base href="https://fin-test.example/"><main id=main></main>')
 result=page.evaluate('''async()=>{const base='https://fin-test.example/src/components/map/static/';const {loadOutline}=await import(base+'outlineCatalog.mjs');const {outlineFrame}=await import(base+'outlineFrame.mjs');const {createVisualRenderer}=await import(base+'visualRenderer.mjs');const out=[];for(const key of ['zip:70130','zip:97208','zip:99501','city:ME:portland','state:ME','area:CO:denver/auraria','city:NM:santa-fe']){const {record,geometry}=await loadOutline(key);for(const [width,height] of [[660,620],[390,240]]){const f=outlineFrame(record,geometry,{width,height,zip:key.startsWith('zip:')?key.slice(4):null});const renderer=createVisualRenderer(width,height);const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');const v=await renderer.vectors(f);const labels=renderer.paint(ctx,f,v.tiles);const imgOk=await Promise.all(f.tiles.map(t=>new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(true);i.onerror=()=>resolve(false);i.src=t.url})));const pixel=ctx.getImageData(0,0,width,height).data;let painted=false;for(let i=3;i<pixel.length;i+=4){if(pixel[i]>0){painted=true;break}}if(!painted||!v.complete||!imgOk.every(Boolean)||!f.path)throw Error('render failure '+key);out.push({key,width,height,raster:f.tiles.length,vector:v.tiles.length,labels:labels.shown.length});}}return out;}''')
 assert len(result)==14 and not errors;print('Fixture browser render cases',len(result));print('Browser errors',errors)
 # Fresh context is essential: Phase 6 intentionally caches successful vectors.
 failure=browser.new_page();failure_errors=[];failure.on('pageerror',lambda e:failure_errors.append(str(e)))
 mode={'name':'style-outage','tile_requests':0}
 def outage(r):
  u=r.request.url
  if 'fin-test.example' in u: return fixture(r)
  if mode['name']=='style-outage': return r.abort()
  if 'styles/liberty' in u: return fixture(r)
  if 'openfreemap.org' in u:
   mode['tile_requests']+=1
   if mode['name']=='tiles-outage' or (mode['name']=='partial' and mode['tile_requests']==1): return r.abort()
  return fixture(r)
 failure.route('https://**/*',outage);failure.set_content('<base href="https://fin-test.example/">')
 failure.evaluate('''async()=>{const base='https://fin-test.example/src/components/map/static/';const {loadOutline}=await import(base+'outlineCatalog.mjs');const {outlineFrame}=await import(base+'outlineFrame.mjs');const visual=await import(base+'visualRenderer.mjs');const {record,geometry}=await loadOutline('zip:97208');const f=outlineFrame(record,geometry,{zip:'97208',width:390,height:240});const c=document.createElement('canvas');c.width=390;c.height=240;const ctx=c.getContext('2d');const r=visual.createVisualRenderer(390,240);window.runOutage=async(clear)=>{if(clear)visual.clearVisualResourceCaches();r.paint(ctx,f);const outline=c.toDataURL();try{const v=await r.vectors(f);r.paint(ctx,f,v.tiles);return {outlineStillDrawn:!!f.path,painted:ctx.getImageData(195,120,1,1).data.length===4,vectorFailureCaught:false,complete:v.complete,requested:v.requested,received:v.tiles.length,unchanged:!v.tiles.length&&outline===c.toDataURL()}}catch{return {outlineStillDrawn:!!f.path,vectorFailureCaught:true,unchanged:outline===c.toDataURL()}}}}''')
 result2=failure.evaluate('runOutage(true)');assert result2['outlineStillDrawn'] and result2['vectorFailureCaught'] and result2['unchanged'],result2
 mode['name']='tiles-outage';all_failed=failure.evaluate('runOutage(false)');assert all_failed['requested']>0 and all_failed['received']==0 and not all_failed['complete'] and all_failed['unchanged'],all_failed
 mode['name']='partial';mode['tile_requests']=0;partial=failure.evaluate('runOutage(false)');assert 0<partial['received']<partial['requested'] and not partial['complete'],partial
 mode['name']='healthy';recovered=failure.evaluate('runOutage(false)');assert recovered['complete'] and recovered['received']==recovered['requested'] and recovered['outlineStillDrawn'],recovered
 assert not failure_errors,failure_errors
 print('External failure and recovery fixtures:',result2,all_failed,partial,recovered);failure.close()
 live=browser.new_page();live.set_content('<main>Live request check</main>');live_result=live.evaluate('''async()=>{const urls=['https://tiles.openfreemap.org/styles/liberty','https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/9/204/131'];return Promise.all(urls.map(async u=>{try{const r=await fetch(u,{signal:AbortSignal.timeout(6000)});return {url:u,status:r.status}}catch(e){return {url:u,error:String(e)}}}))}''');print('Live requests',live_result);browser.close()
 report={'fixtureRenderCases':result,'fixtureFailure':result2,'allTilesFailed':all_failed,'partialTiles':partial,'recovered':recovered,'javascriptErrors':errors,'liveRequests':live_result,'scope':'Actual catalog, framing and Canvas modules; no full React app; external tiles synthetic for fixture checks.'}
 (root/'release-evidence/phase4-static-shopping-map/browser-module-checks.json').write_text(json.dumps(report,indent=2))
server.shutdown()
