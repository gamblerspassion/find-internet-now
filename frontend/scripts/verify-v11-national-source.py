#!/usr/bin/env python3
"""Verify all original 56 V11 state speed sidecars and 41,730 market records.

Reproducible local source audit. No address-qualification or retail price claims.
"""
from pathlib import Path
import collections, gzip, hashlib, json, sys
root=Path(__file__).resolve().parents[1]
source=root/'data/source-archives/v11'; markets=root/'public/data/markets'
assert source.is_dir(),source
st=sorted(p for p in source.iterdir() if p.is_dir() and len(p.name)==2 and p.name.isupper())
assert len(st)==56,(len(st),st)
checksum={}; summary=collections.Counter(); invalid=[];allzips=set();reportstates={}
for state in st:
 report=json.loads((source/'reports'/f'{state.name}.json').read_text())
 files=sorted(state.glob('???.json.gz'))
 if len(files)!=report['compressed_objects'] or sum(f.stat().st_size for f in files)!=report['compressed_bytes']:
  invalid.append(f'{state.name}: report object count/bytes differ');continue
 reportstates[state.name]={'files':len(files),'bytes':sum(f.stat().st_size for f in files),'mapped_zctas':report['mapped_zctas'],'source_rows':report['provider_technology_zip_records']}
 for f in files:
  data=json.load(gzip.open(f,'rt'))
  if data.get('version')!=1 or data.get('state')!=state.name:invalid.append(f'{f}: invalid source header')
  if any(len(z)!=5 or not z.startswith(f.stem[:3]) for z in data.get('markets',{})):invalid.append(f'{f}: malformed ZIP or prefix')
  checksum[f'{state.name}/{f.name}']=hashlib.sha256(f.read_bytes()).hexdigest()
  summary['files']+=1;summary['rows']+=sum(len(v) for v in data.get('markets',{}).values())
 summary['states']+=1
for file in sorted(markets.glob('???.json')):
 data=json.loads(file.read_text()); summary['shards']+=1
 for z,m in data.get('markets',{}).items():
  if z in allzips:invalid.append('duplicate market '+z)
  allzips.add(z);summary['markets']+=1
  if m.get('network_data_status')=='DIRECT':summary['direct']+=1
  if m.get('speed_summary'):
   summary['with_speed']+=1
   if m.get('network_data_status')!='DIRECT': invalid.append('speed on context-only '+z)
   if m.get('qa',{}).get('v11_speed_included')!=True: invalid.append('missing v11 QA flag '+z)
  if m.get('qa',{}).get('v11_speed_included'):
   if m.get('qa',{}).get('v11_speed_rows')!=len(m.get('speed_summary') or []): invalid.append('v11 QA row count '+z)
assert summary['markets']==41730,summary['markets']
assert summary['direct']==32931,summary['direct']
assert summary['files']==997,summary['files']
assert summary['with_speed']==32851,summary['with_speed']
assert not invalid,invalid[:20]
out={'checks_passed':True,'source_states':len(st),'source_prefix_files':summary['files'],'source_raw_rows':summary['rows'],'market_zip_count':summary['markets'],'direct_zip_count':summary['direct'],'speed_zip_count':summary['with_speed'],'states':reportstates,'source_sha256_by_object':checksum,'issues':[],'source_type':'FCC 2025-12 ZCTA approximated/provider-reported speed evidence; never address-qualified'}
report=root/'reports/V11_ALL_56_SOURCE_INTEGRITY.json';report.parent.mkdir(exist_ok=True,parents=True)
report.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if k not in ('states','source_sha256_by_object')},indent=2))
