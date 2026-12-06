#!/usr/bin/env python3
"""Snapshot the original Google Fonts stylesheet and exact WOFF2 files.
Run only on the isolated phase-one branch, never during a production build.
No font conversion, new families, weight changes, or glyph subsetting.
"""
from pathlib import Path
import hashlib, json, re, urllib.request, urllib.parse
root=Path(__file__).resolve().parents[1]
html=root/'public/index.html'
source=html.read_text()
m=re.search(r'<link href="(https://fonts\.googleapis\.com/css2\?[^"]+)" rel="stylesheet" />',source)
if not m: raise SystemExit('Original Google Fonts stylesheet missing')
url=m.group(1).replace('&amp;','&')
ua='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36'
def fetch(url, host):
    if urllib.parse.urlparse(url).hostname!=host: raise ValueError('Unexpected host')
    req=urllib.request.Request(url,headers={'User-Agent':ua})
    with urllib.request.urlopen(req,timeout=45) as r:
        if urllib.parse.urlparse(r.geturl()).hostname!=host: raise ValueError('Unexpected redirect')
        return r.read()
def digest(b): return hashlib.sha256(b).hexdigest()
css=fetch(url,'fonts.googleapis.com').decode()
families={'Bricolage Grotesque','Instrument Sans','JetBrains Mono'}
if set(re.findall(r"font-family:\s*'([^']+)'",css))!=families: raise ValueError('Unexpected font families')
for expected in ['bricolagegrotesque/v9/','instrumentsans/v4/','jetbrainsmono/v24/']:
    if expected not in css: raise ValueError('Font version changed: '+expected)
font_urls=sorted(set(re.findall(r'url\((https://fonts\.gstatic\.com/[^)]+\.woff2)\)',css)))
if not font_urls or len(font_urls)>100 or set(re.findall(r'url\(([^)]+)\)',css))!=set(font_urls): raise ValueError('Unexpected CSS font sources')
dest=root/'public/static/fonts'
dest.mkdir(parents=True,exist_ok=True)
records=[]
for font in font_urls:
    b=fetch(font,'fonts.gstatic.com')
    if not b.startswith(b'wOF2') or len(b)>2_000_000: raise ValueError('Unexpected WOFF2 payload')
    sha=digest(b);name='fin-font.'+sha[:16]+'.woff2'
    (dest/name).write_bytes(b)
    css=css.replace(font,'/static/fonts/'+name)
    records.append({'source':font,'path':'/static/fonts/'+name,'bytes':len(b),'sha256':sha})
if re.search(r'https?://|@import',css): raise ValueError('External CSS dependency remains')
cssbytes=css.encode()
cssname='fin-fonts.'+digest(cssbytes)[:16]+'.css'
(dest/cssname).write_bytes(cssbytes)
rev=json.loads(fetch('https://api.github.com/repos/google/fonts/commits/main','api.github.com'))['sha']
if not re.fullmatch('[a-f0-9]{40}',rev): raise ValueError('Invalid license revision')
licenses=root/'public/font-licenses';licenses.mkdir(exist_ok=True)
for fam in ['bricolagegrotesque','instrumentsans','jetbrainsmono']:
    license=fetch('https://raw.githubusercontent.com/google/fonts/'+rev+'/ofl/'+fam+'/OFL.txt','raw.githubusercontent.com')
    if b'SIL OPEN FONT LICENSE' not in license: raise ValueError('Unexpected font license')
    (licenses/(fam+'-OFL.txt')).write_bytes(license)
manifest={'sourceStylesheet':url,'sourceUserAgent':ua,'sourceLicenseCommit':rev,'stylesheet':'/static/fonts/'+cssname,'stylesheetSha256':digest(cssbytes),'fonts':records}
(root/'public/font-licenses/manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
updated=source.replace(m.group(0),'<link href="%PUBLIC_URL%/static/fonts/'+cssname+'" rel="stylesheet" />')
updated=updated.replace('        <link rel="preconnect" href="https://fonts.googleapis.com" />\n','').replace('        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n','')
if updated==source or 'fonts.googleapis.com' in updated or 'fonts.gstatic.com' in updated: raise ValueError('HTML source replacement failed')
html.write_text(updated)
print(json.dumps({'files':len(records),'bytes':sum(r['bytes'] for r in records),'css':cssname,'licenseCommit':rev}))
