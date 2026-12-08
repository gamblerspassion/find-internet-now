"""Read-only live production smoke test; no orders or deployment."""
import json, re, urllib.request, urllib.error, xml.etree.ElementTree as ET, pathlib
from html.parser import HTMLParser
origin='https://findinternetnow.com'
out=pathlib.Path('live-probe');out.mkdir(exist_ok=True)
def get(path):
 try:
  with urllib.request.urlopen(urllib.request.Request(origin+path,headers={'User-Agent':'FIN-Release-Verification/1.0','Accept':'*/*'}),timeout=30) as r:
   return r.status,r.geturl(),dict(r.headers),r.read().decode('utf-8',errors='replace')
 except urllib.error.HTTPError as e:return e.code,e.geturl(),dict(e.headers),e.read().decode('utf-8',errors='replace')
class Head(HTMLParser):
 def __init__(self):super().__init__();self.canonical=None;self.robots=None;self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href')
  if tag=='meta' and a.get('name')=='robots':self.robots=a.get('content')
  if tag=='h1':self.h1+=1
report={'sitemaps':[],'routes':[],'errors':[]}
status,url,headers,robots=get('/robots.txt');report['robots']={'status':status,'body':robots[:3000]}
if status!=200 or 'Disallow: /\n' in robots:report['errors'].append('robots unavailable or global disallow')
sitemaps=re.findall(r'^Sitemap:\s*(\S+)',robots,re.M|re.I)
if set(sitemaps)!={origin+'/sitemap-1.xml',origin+'/sitemap-2.xml'}:report['errors'].append('Unexpected sitemap declarations')
all_urls=[]
for p in ['/sitemap-1.xml','/sitemap-2.xml']:
 status,url,h,body=get(p);row={'path':p,'status':status,'contentType':h.get('Content-Type',h.get('content-type',''))}
 try:
  locs=[x.text for x in ET.fromstring(body).findall('.//{*}loc')];row['count']=len(locs);all_urls.extend(locs)
  if status!=200 or not locs or len(locs)>50000:raise ValueError('Invalid sitemap')
 except Exception as e:report['errors'].append(p+': '+str(e))
 report['sitemaps'].append(row)
report['urlTotal']=len(all_urls);report['uniqueUrls']=len(set(all_urls))
if len(all_urls)!=55920 or len(set(all_urls))!=55920 or not all(u.startswith(origin+'/') for u in all_urls):report['errors'].append('Unexpected canonical sitemap cohort')
for p in ['/','/internet/oh','/internet/tx','/internet/tx/houston','/internet/wi/kohler','/internet/nc/lake-toxaway','/internet/ny/sandy-creek','/internet/fl/jacksonville/areas/se17','/providers/frontier','/cheap-internet','/research','/zip/45240']:
 status,url,h,body=get(p);head=Head();head.feed(body);listed=origin+p in all_urls
 row={'path':p,'status':status,'listed':listed,'canonical':head.canonical,'robots':head.robots,'h1':head.h1,'finalUrl':url,'cache':h.get('Cache-Control',h.get('cache-control',''))};report['routes'].append(row)
 if listed and (status!=200 or head.canonical!=origin+p or not head.robots or 'noindex' in head.robots.lower() or head.h1!=1):report['errors'].append('Canonical smoke failure '+p)
 if status>=500:report['errors'].append('Server error '+p)
print('LIVE_CRAWLER_PROBE '+json.dumps(report));(out/'report.json').write_text(json.dumps(report,indent=2));raise SystemExit(bool(report['errors']))
