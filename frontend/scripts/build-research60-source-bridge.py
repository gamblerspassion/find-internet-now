#!/usr/bin/env python3
"""Produce a reproducible *offline build input* from original R36/R35 SQLite.

It is not a public availability API. Strict evidence-vintage and geographic-grain
limits survive in the compact ledger. No entire source database is shipped.
"""
import argparse, collections, gzip, hashlib, json, pathlib, sqlite3
ROOT=pathlib.Path(__file__).resolve().parents[1]
DEST=ROOT/'research-contract/source-bridge'
SAFE_METRICS={
 (3,'fcc_fixed_wireless_reporter_groups'):'FCC_H3_NETWORK_SNAPSHOT',
 (9,'official_adjacent_zcta_count'):'ZCTA_GEOMETRY_2020',
 (19,'share_of_observed_h3_cells_reporting_fiber'):'R25_FCC_LAYER6_H3_CELL_TECH_MASK',
 (20,'share_observed_h3_cells_with_cable_not_fiber'):'R25_FCC_LAYER6_H3_CELL_TECH_MASK',
 (22,'share_of_observed_h3_cells_with_2plus_distinct_fiber_reporting_frns'):'R25_LAYER6_26292514_OBSERVATIONS',
 (24,'share_observed_h3_cells_with_exactly_one_fiber_or_cable'):'R25_FCC_LAYER6_H3_CELL_TECH_MASK',
}
def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for part in iter(lambda:f.read(8*1024*1024),b''):h.update(part)
 return h.hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--r36',required=True,type=pathlib.Path);p.add_argument('--r35',required=True,type=pathlib.Path);a=p.parse_args()
 DEST.mkdir(parents=True,exist_ok=True)
 r36=sqlite3.connect(f'file:{a.r36}?mode=ro',uri=True);r35=sqlite3.connect(f'file:{a.r35}?mode=ro',uri=True)
 bridge={}; stat=collections.Counter(); rejected=collections.Counter()
 for id,app,geo,z,metric,v,numer,denom,method,source,period,pub in r36.execute('''select id,application_id,geo_kind,geo_id,metric,value,numerator,denominator,method,source_id,source_period_status,publication from evidence where geo_kind='zcta' '''):
  if not (len(z)==5 and z.isdigit()):rejected['invalid_zip']+=1;continue
  expected=SAFE_METRICS.get((app,metric))
  if expected is None:rejected['not_promoted_research_method']+=1;continue
  if period!=expected or pub!='PUBLIC_AGGREGATE' or v is None:rejected['provenance_gate_rejection']+=1;continue
  if metric.startswith('share_') and not (0<=v<=100 and denom and denom>=0):rejected['invalid_fraction_or_denominator']+=1;continue
  row=bridge.setdefault(z,{'r36':{},'borders':[],'municipal_intersections':0,'county_intersections':0})
  row['r36'][metric]={'id':id,'app':f'A{app:02d}','value':round(v,3),'numerator':numer,'denominator':denom,'method':method,'source_id':source,'vintage':period,'scope':'archived H3 network observations' if app!=9 else 'Census 2020 ZCTA border geometry'}
  stat[metric]+=1
 for z,nb,km,relation in r35.execute('select zcta,neighbor_zcta,shared_border_km,relationship from zcta_neighbor'):
  if z in bridge and km and km>0:bridge[z]['borders'].append([nb,round(km,3),relation])
 for z,n in r35.execute('select zcta,count(*) from municipal_zcta group by zcta'):
  if z in bridge:bridge[z]['municipal_intersections']=n
 for z,n in r35.execute('select zcta,count(*) from county_zcta group by zcta'):
  if z in bridge:bridge[z]['county_intersections']=n
 for z,row in bridge.items():row['borders'].sort()
 out=DEST/'r36_r35_accepted_zip_context.json.gz'
 with gzip.open(out,'wt',encoding='utf8',compresslevel=6) as f:json.dump(bridge,f,separators=(',',':'))
 report={'schema':'fin.research60-source-bridge.v1','input_sha256':{'r36':sha(a.r36),'r35':sha(a.r35)},'source_zip_records':len(bridge),'source_accepted_metric_rows':dict(stat),'source_hold_reasons':dict(rejected),'r36_applications_considered':60,'allowed_metrics':list(stat),'vintage_handling':'H3 fractions are archival cell observations, never current retail availability; ZCTA intersections are geometry context, not municipal or postal household totals','output_sha256':sha(out),'output_size_bytes':out.stat().st_size}
 (DEST/'BRIDGE_PROVENANCE_QA.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps({k:v for k,v in report.items() if k not in ('input_sha256',)},indent=2))
if __name__=='__main__':main()
