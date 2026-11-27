import json,re,statistics,argparse
from pathlib import Path
from collections import defaultdict
parser=argparse.ArgumentParser(description='Source backed city view fallback from official ZIP camera assets')
parser.add_argument('--public',type=Path,default=Path(__file__).resolve().parents[1]/'public')
args=parser.parse_args()
root=args.public.resolve()
a=root/'signal/assets/official-cameras'
over=root/'data/overviews/cities_by_state'
original=json.load(open(a/'cities.json'))['cities']
# ZIP camera centers come from supplied official Census ZCTA cameras, not invented city points.
zipcam={}
for p in (a/'by-prefix').glob('???.json'):
  j=json.load(open(p))
  for z,c in j.get('cameras',{}).items():
    xy=c.get('center');bounds=c.get('bounds')
    if xy and bounds and all(isinstance(n,(float,int)) for n in xy+bounds):zipcam[z]=c
out=a/'city-fallback-by-state';out.mkdir(exist_ok=True)
counts={'existing_city_records':len(original),'source_zip_cameras':len(zipcam),'fallback_city_records':0,'states_generated':0,'cities_without_official_camera':0}
for path in over.glob('??.json'):
  state=path.stem
  j=json.load(open(path));cities={}
  for city in j.get('cities',{}).values():
    name=city.get('city')
    if not name:continue
    key=name.strip().lower()+'|'+state
    if key in original:continue
    zips=[]
    for rec in city.get('zips',[]):
      z=rec.get('zip') if isinstance(rec,dict) else rec
      if z in zipcam:zips.append(zipcam[z])
    if not zips:
      counts['cities_without_official_camera']+=1
      continue
    xs=[v['center'][0] for v in zips];ys=[v['center'][1] for v in zips]
    coords=[min(v['bounds'][0] for v in zips),min(v['bounds'][1] for v in zips),max(v['bounds'][2] for v in zips),max(v['bounds'][3] for v in zips)]
    # A city page is a group of *postal-associated Census areas*, not a legal city polygon.
    cities[key]={
      'center':[round(statistics.median(xs),6),round(statistics.median(ys),6)],
      'bounds':[round(v,6) for v in coords],
      'basis':'postal_city_associated_official_zcta_centers',
      'supporting_zcta_cameras':len(zips),'zoom':9,
    }
  (out/f'{state}.json').write_text(json.dumps({'schema':'signal-city-camera-fallback-v1','state':state,'cities':cities},separators=(',',':')))
  counts['fallback_city_records']+=len(cities);counts['states_generated']+=1
print(json.dumps(counts,indent=2))
