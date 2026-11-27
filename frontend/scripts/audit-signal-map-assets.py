#!/usr/bin/env python3
"""Verify the actual shipped SIGNAL satellite map files and all network ID shards.

A source listing is not proof a map can render. This checks the PMTiles v3
headers, each vector source-layer identifier, state/city/ZIP camera catalogs,
and archived H3-provider IDs against their corresponding SIGNAL market data.
"""
import json,glob,gzip,re,struct,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
ASSETS=ROOT/'public/signal/assets'
EXPECTED={'state':'state','county':'county','place':'place','zcta':'zcta',
          'h3_coverage_r4':'h3_r4','h3_coverage_r6':'h3_r6'}

def key(n):return '|'.join([str(n[0]).replace('%','%25').replace('|','%7C'),str(n[1]),str(n[2])])

def main():
 errors=[];tile_info=[]
 for name,layer in EXPECTED.items():
  path=ASSETS/'tiles'/f'{name}.pmtiles'
  if not path.exists(): errors.append(f'missing tile: {name}');continue
  with path.open('rb') as f:
   h=f.read(127)
   if h[:8]!=b'PMTiles\x03':errors.append(f'bad header: {name}');continue
   meta_offset,meta_size=struct.unpack_from('<QQ',h,24)
   if meta_offset+meta_size>path.stat().st_size:errors.append(f'metadata out of bounds: {name}');continue
   f.seek(meta_offset);bytes_=f.read(meta_size)
  try:
   try: bytes_=gzip.decompress(bytes_)
   except (OSError,EOFError):pass
   meta=json.loads(bytes_)
   layers=[v['id'] for v in meta.get('vector_layers',[])]
   if layer not in layers:errors.append(f'source-layer mismatch: {name}: {layers}')
   tile_info.append({'file':path.name,'bytes':path.stat().st_size,'source_layers':layers})
  except Exception as e:errors.append(f'metadata decode: {name}: {e}')
 cam_count=0
 for p in (ASSETS/'camera/by-prefix').glob('*.json'):
  d=json.loads(p.read_text());cam_count+=len(d.get('centers',{}))
 if cam_count<40000:errors.append(f'ZIP cameras missing: {cam_count}')
 city_count=len(json.loads((ASSETS/'official-cameras/cities.json').read_text())['cities'])
 fallback_count=0
 for p in (ASSETS/'official-cameras/city-fallback-by-state').glob('*.json'):
  d=json.loads(p.read_text());fallback_count+=len(d['cities'])
 if fallback_count<1000:errors.append(f'city fallback cameras missing: {fallback_count}')
 network_shard_count=0;cell_market_count=0;cell_network_count=0;cell_id_count=0;bad_ids=0;bad_networks=0;missing_market=0
 market_base=ASSETS/'markets/by-prefix'
 for file in sorted((ASSETS/'provider-cells/by-prefix').glob('*.json')):
  prefix=file.stem
  d=json.loads(file.read_text());network_shard_count+=1
  if d.get('schema')!='signal-provider-h3-cells-v1':errors.append(f'invalid H3 prefix schema: {prefix}');continue
  market_file=market_base/f'{prefix}.json'
  md=json.loads(market_file.read_text()) if market_file.exists() else {'markets':{}}
  for z,networks in d.get('markets',{}).items():
   cell_market_count+=1
   data=md.get('markets',{}).get(z)
   if not data:missing_market+=1;continue
   valid={key(n) for n in data.get('networks',[]) if len(n)>=3}
   for reporter,cells in networks.items():
    cell_network_count+=1
    if reporter not in valid:bad_networks+=1
    if not isinstance(cells,list):bad_ids+=1;continue
    cell_id_count+=len(cells)
    if any(not isinstance(c,str) or not re.fullmatch(r'[0-9a-f]{15}',c) for c in cells):bad_ids+=1
 if missing_market:errors.append(f'cells with missing archive market: {missing_market}')
 # Older coverage archive includes source cell rows for reporter/tech groups that
 # its own summarized market table omits. These rows are not activated by our
 # exact-network matcher; count them separately, do not call them a failed tile.
 warnings=[]
 if bad_networks:warnings.append(f'{bad_networks} archived cell-to-network rows are not associated with a summarized archived market network and cannot be highlighted by the current selector.')
 if bad_ids:errors.append(f'invalid H3 cell ID records: {bad_ids}')
 report={'status':'PASS_WITH_SOURCE_LIMITATIONS' if not errors and warnings else ('PASS' if not errors else 'FAIL'),'vector_tiles':tile_info,
  'zip_camera_records':cam_count,'original_city_camera_names':city_count,
  'new_city_camera_fallbacks':fallback_count,'provider_cell_shards':network_shard_count,
  'provider_cell_markets':cell_market_count,'provider_cell_networks':cell_network_count,
  'provider_cell_ids':cell_id_count,'source_cells_without_corresponding_archived_market_network':bad_networks,'invalid_cell_records':bad_ids,
  'missing_market_records':missing_market,'warnings':warnings,'errors':errors,
  'unavailable_original_asset':'h3_coverage_r8.pmtiles; selected provider H3 boundaries use inline H3 rendering when r8 tile unavailable',
  'not_a_browser_test':'These are full national source checks, not evidence that Esri tiles, WebGL, CORS or H3 JavaScript loaded in a browser.'}
 (ROOT/'reports/SIGNAL_NATIONAL_MAP_ASSET_QA.json').write_text(json.dumps(report,indent=2))
 print(json.dumps({k:v for k,v in report.items() if k!='vector_tiles'},indent=2))
 if errors: raise SystemExit(1)
if __name__=='__main__':main()
