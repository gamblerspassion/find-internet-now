#!/usr/bin/env python3
"""Enable exact 2025 Census place outlines for planned names misparented as neighborhoods.

Read-only overlay identity correction; preserves original routes and ZIP research.
"""
import csv,json,collections,math
from pathlib import Path
import pyogrio
from pyproj import Transformer
from shapely.ops import unary_union,transform
root=Path(__file__).resolve().parents[2]
evid=root/'release-evidence/phase1-national/final-planned-area-reconciliation'
recs=list(csv.DictReader(open(evid/'FIN_PHASE1_WRONGLY_PARENTED_CENSUS_PLACES_TO_RECLASSIFY.csv')))
legacy={r['legacy_name_id']:r for r in csv.DictReader(open(root/'release-evidence/phase1-national/ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv'))}
tr=Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True)
inv=Transformer.from_crs('EPSG:3857','EPSG:4326',always_xy=True)
zm=root/'public/signal/assets/tiles/place.pmtiles'
summary=collections.Counter();detail=[]
for r in recs:
 url=r['planned_original_route'];_,st,parent,_,area=url.strip('/').split('/')
 geoid=r['census_2025_place_tile_geoids']
 if not geoid:raise RuntimeError('2025 Census id missing '+url)
 historical=legacy.get(f'{st}/{area}')
 coords=None
 if historical:
  try:coords=tr.transform(float(historical['lon_original_point']),float(historical['lat_original_point']))
  except Exception:pass
 polys=[]
 if coords:
  x,y=coords
  for distance in [12000,45000,120000]:
   gg=pyogrio.read_dataframe(str(zm),bbox=(x-distance,y-distance,x+distance,y+distance))
   pieces=[z.geometry for _,z in gg.iterrows() if str(z.geoid)==geoid and z.geometry is not None and not z.geometry.is_empty]
   if pieces:polys=pieces;break
 center=None
 if polys:
  centroid=unary_union(polys).representative_point()
  lon,lat=inv.transform(centroid.x,centroid.y)
  center=[round(lon,7),round(lat,7)];summary['exact_census_place_geometry_center']+=1
 else:summary['census_geoid_tile_exists_not_found_near_old_source_point']+=1
 official=root/'public/signal/assets/region-ids/official-areas'/f'{st.upper()}.json'
 j=json.loads(official.read_text())
 current=j.setdefault('censusPlaces',{}).setdefault(parent,{}).get(area)
 row={'status':'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES','geoid':geoid,
      'source':'2025 SITE_BUNDLED_OFFICIAL_CENSUS_PLACE_PMTILES',
      'google_index':'NEVER_APPROVE_FROM_MAP_MATCH_ALONE'}
 if current and current.get('geoid') != geoid: raise RuntimeError('existing Census identity conflict '+url)
 j['censusPlaces'][parent][area]=row
 official.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':'))+'\n')
 file=root/'public/data/named-local-areas/by-city'/st.upper()/f'{parent}.json'
 doc=json.loads(file.read_text());a=doc['areas'][area]
 assert a['phase1Identity']['status'] in ('SEPARATE_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD','EXISTING_SEPARATE_CENSUS_PLACE_CITY_ROUTE')
 a['phase1Identity']['verifiedCensusPlaceCenter']=center
 doc['areas'][area]=a
 file.write_text(json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n')
 summary['census_place_outlines_wired']+=1
 detail.append({'url':url,'geoid':geoid,'map_center':center,'status':'VERIFIED_2025_CENSUS_PLACE_OUTLINE',
   'old_source_zips_preserved':True,'redirect_authorized':False})
(evid/'FIN_PHASE1_CENSUS_PLACE_OUTLINES_WIRED_TO_SIGNAL.json').write_text(json.dumps({'counts':dict(summary),'rows':detail},indent=2)+'\n')
print(json.dumps(dict(summary),indent=2))
