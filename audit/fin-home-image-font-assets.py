"""Generate isolated delivery candidates; never edit the original build or repository assets."""
import os, json, re, hashlib, sys
from pathlib import Path
from PIL import Image
import numpy as np
from skimage.metrics import structural_similarity, peak_signal_noise_ratio
from fontTools.ttLib import TTFont
from fontTools import subset
from bs4 import BeautifulSoup
build=Path('frontend/build')
out=Path(os.environ['EVIDENCE'])
assets=out/'variants'
assets.mkdir(exist_ok=True)
report={'images':{},'fonts':{},'cdn':{}}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def score(a,b):
    size=(min(412,a.width),round(a.height*min(412,a.width)/a.width))
    x=np.asarray(a.convert('RGB').resize(size,Image.Resampling.LANCZOS))
    y=np.asarray(b.convert('RGB').resize(size,Image.Resampling.LANCZOS))
    return float(structural_similarity(x,y,channel_axis=2,data_range=255)),float(peak_signal_noise_ratio(x,y,data_range=255))
for p in sorted((build/'images').glob('national-network-hero-mobile*.webp')):
    a=Image.open(p).convert('RGB')
    original=p.stat().st_size
    data={'sourceBytes':original,'sha256':digest(p),'dimensions':a.size}
    for codec,qs in [('webp',[95,90,85,80,75,70,65]),('avif',[90,85,80,75,70,65,60,55,50])]:
        viable=[]; trials=[]
        for q in qs:
            tmp=assets/('tmp-'+p.stem+'.'+codec)
            a.save(tmp,format=codec.upper(),quality=q,**({'method':6} if codec=='webp' else {'speed':4}))
            b=Image.open(tmp).convert('RGB')
            ssim,psnr=score(a,b)
            # Compare at displayed CSS size and retain pixel dimensions, same composition.
            row={'quality':q,'bytes':tmp.stat().st_size,'ssim':ssim,'psnr':psnr}
            trials.append(row)
            if ssim>=0.980 and psnr>=34 and row['bytes']<=original*0.9:
                viable.append((row,tmp.read_bytes()))
            tmp.unlink()
        best=min(viable,key=lambda x:x[0]['bytes']) if viable else None
        if best:
            dest=assets/codec/p.name
            dest.parent.mkdir(exist_ok=True)
            dest.write_bytes(best[1])
            data[codec]={'selected':best[0],'trials':trials}
        else: data[codec]={'selected':None,'trials':trials}
    report['images'][p.name]=data
# Keep the full original fonts for all non-home routes, and for every character
# not covered by the subset. No change to font-family, weight, axes or features.
html=(out/'home-baseline.html').read_text()
soup=BeautifulSoup(html,'html.parser')
chars=set(ord(c) for c in soup.get_text(' ',strip=True))
chars.update(range(0x20,0x100))
chars.update([0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x2190,0x2191,0x2192,0x2193,0x2212,0x20ac])
css_path=build/'static/fonts/fin-fonts.60906c0c7bba6091.css'
css=css_path.read_text()
targets=['fin-font.a79fdb52d4a5c765.woff2','fin-font.2ee17598a98d8a59.woff2','fin-font.83c005d49d8a6a50.woff2']
def ranges(nums):
    vals=sorted(nums)
    if not vals:return ''
    groups=[]
    start=end=vals[0]
    for n in vals[1:]:
        if n==end+1:end=n
        else:groups.append((start,end));start=end=n
    groups.append((start,end))
    return ', '.join('U+%04X'%a if a==b else 'U+%04X-%04X'%(a,b) for a,b in groups)
def parse_range(s):
    result=set()
    for bit in s.split(','):
        t=bit.strip().upper().removeprefix('U+')
        if '-' in t:a,b=t.split('-');result.update(range(int(a,16),int(b,16)+1))
        else:result.add(int(t,16))
    return result
for name in targets:
    source=build/'static/fonts'/name
    font=TTFont(source)
    cmap=set(font.getBestCmap())
    chosen=cmap&chars
    opts=subset.Options()
    opts.layout_features=['*']
    opts.name_IDs=['*']
    opts.name_languages=['*']
    opts.name_legacy=True
    sub=subset.Subsetter(options=opts)
    sub.populate(unicodes=chosen)
    sub.subset(font)
    dest=assets/('home-'+name)
    font.flavor='woff2'
    font.save(dest)
    actual=set(TTFont(dest).getBestCmap())
    assert chosen<=actual
    original=source.stat().st_size
    new=dest.stat().st_size
    selected=new<=original*0.9
    report['fonts'][name]={'originalBytes':original,'subsetBytes':new,'selected':selected,'sourceCharacters':len(cmap),'subsetCharacters':len(actual),'sha256':digest(source)}
    if not selected:dest.unlink();continue
    def change(m):
        block=m.group(0)
        if '/static/fonts/'+name not in block:return block
        match=re.search(r'unicode-range:\s*([^;]+);',block)
        if not match:return block
        old=parse_range(match.group(1)); used=old&actual; remaining=old-used
        if not used:return block
        part=block.replace('/static/fonts/'+name,'/static/fonts/home-'+name).replace(match.group(0),'unicode-range: '+ranges(used)+';')
        return part+('\n'+block.replace(match.group(0),'unicode-range: '+ranges(remaining)+';') if remaining else '')
    css=re.sub(r'@font-face\s*\{[^}]+\}',change,css)
(assets/'home-fonts.css').write_text(css)
(out/'asset-quality.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
