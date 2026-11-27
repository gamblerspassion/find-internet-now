#!/usr/bin/env python3
"""Place/ZCTA spatial intersection for 110 independently confirmed 2025 Census places."""
import csv,json,math,re,collections
from pathlib import Path
import pyogrio
from pyproj import Transformer
from shapely.ops import transform,unary_union
from shapely.strtree import STRtree
ROOT=Path(__file__).resolve().parents[2]
REP=ROOT/'release-evidence/phase1-national/5602-post-colab-municipal-integration'
FILE=REP/'FIN_257_SEPARATE_CENSUS_PLACE_110_CORRECTED_TO_INDEPENDENT_TOWN.csv'
CENSUS='/mnt/data/cb_2025_us_place_500k.zip'
TO3857=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True).transform
with FILE.open() as f:rows=list(csv.DictReader(f))
assert len(rows)==110
c=pyogrio.read_dataframe(CENSUS);geoms={str(r.GEOID):r.geometry for _,r in c.iterrows()}
with (ROOT/'release-evidence/phase1-national/ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv').open() as f:RES={r['zip'] for r in csv.DictReader(f)}
byfile=collections.defaultdict(list)
for r in rows:byfile[(r['state'],r['old_parent_city_url'].split('/')[-1])].append(r)
output=[];counts=collections.Counter()
for (st,ct),items in byfile.items():
 path=ROOT/'public/data/named-local-areas/by-city'/st/(ct+'.json')
 doc=json.loads(path.read_text())
 shapes=[transform(TO3857,geoms[r['official_2025_census_geoid']])for r in items]
 box=unary_union(shapes).bounds
 df=pyogrio.read_dataframe(str(ROOT/'public/signal/assets/tiles/zcta.pmtiles'),bbox=box)
 zips=[];polys=[]
 for _,r in df.iterrows():
  z=str(r.geoid or '').zfill(5)
  if re.fullmatch(r'\d{5}',z) and r.geometry is not None and not r.geometry.is_empty:zips.append(z);polys.append(r.geometry)
 tree=STRtree(polys) if polys else None
 for r,p in zip(items,shapes):
  slug=r['planned_url'].split('/')[-1];a=doc['areas'][slug];assert a['url']==r['planned_url']
  overlap=collections.defaultdict(list)
  if tree:
   for num in tree.query(p):
    i=int(num);inter=polys[i].intersection(p)
    if inter.area>0:overlap[zips[i]].append(inter)
  ratios={z:min(1,unary_union(geoms).area/p.area)for z,geoms in overlap.items() if p.area>0}
  meaningful=sorted(((z,rat)for z,rat in ratios.items()if rat>=0.01),key=lambda y:-y[1]);rez=[z for z,rat in meaningful if z in RES]
  identity=a['phase1Identity'];identity['verifiedCensusPlaceZctaOverlap']=rez;identity['verifiedCensusPlacePrimaryZcta']=rez[0]if rez else''
  identity['legacyZipAssociationsOutsideMappedCensusPlace']=sorted(set(a['associatedZips'])-set(rez))
  identity['censusPlaceZctaOverlapScope']='2025_CENSUS_PLACE_2020_ZCTA_CARTOGRAPHIC_POLYGON_INTERSECTION_NOT_ADDRESS_SERVICEABILITY'
  counts['no_residential_zcta']+=int(len(rez)==0);counts['nonzero_residential_zcta']+=int(len(rez)>0)
  output.append({'original_route':r['planned_url'],'corrected_standalone_place_candidate':r['candidate_standalone_route'],'2025_census_geoid':r['official_2025_census_geoid'],'name':a['name'],'mapped_residential_zctas':'|'.join(rez),'old_related_zip_list_preserved':'|'.join(a['associatedZips']),'old_zips_not_inside_the_mapped_place':'|'.join(identity['legacyZipAssociationsOutsideMappedCensusPlace']),'polygon_scope':'2025_CENSUS_PLACE_2020_ZCTA_NOT_SERVICEABILITY'})
 path.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
with (REP/'FIN_110_CONFIRMED_CENSUS_TOWNS_2025_PLACE_2020_ZCTA_OVERLAPS.csv').open('w',newline='',encoding='utf8') as f:
 w=csv.DictWriter(f,fieldnames=list(output[0]));w.writeheader();w.writerows(output)
print(json.dumps({'all_verified_separate_places':len(output),'zcta_results':dict(counts),'original_zip_research_preserved':True},indent=2))
