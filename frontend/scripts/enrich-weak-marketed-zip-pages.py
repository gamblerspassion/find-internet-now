#!/usr/bin/env python3
"""Improve source-backed ZIP pages whose only marketable content was a
Spectrum comparison outside the owner's Cincinnati/Dayton sales area.
Do not change FCC network data; use independent reported wired coverage.
"""
import pathlib,json,re,collections
R=pathlib.Path(__file__).resolve().parents[1];D=R/'public/data';REPORT=R/'reports'
market_rule=(R/'src/content/spectrumOhioMetroZips.mjs').read_text()
allowed=set(json.loads(re.search(r'SPECTRUM_METRO_ZIPS = new Set\((\[.*?\])\)',market_rule).group(1)))
queue_file=REPORT/'full-page-uniqueness/PAGES_REQUIRING_UNIQUENESS_ENRICHMENT.csv'
import csv
queue=[row['zip'] for row in csv.DictReader(queue_file.open()) if row['family']=='zip' and row['zip']]
changed=[];held=[]
for z in queue:
 pre=z[:3];marketfile=D/'markets'/f'{pre}.json';shopfile=D/'shopping-guidance'/f'{pre}.json';bluefile=D/'page-blueprints'/f'{pre}.json'
 market=json.loads(marketfile.read_text());shop=json.loads(shopfile.read_text());blue=json.loads(bluefile.read_text());r=market['markets'][z]
 if z in allowed:continue
 nets=[n for n in r.get('networks',[]) if n.get('operator_key')!='spectrum' and n.get('technology') in ('fiber','cable','fixed_wireless','dsl') and isinstance(n.get('reported_footprint_pct'),(float,int))]
 if not nets:held.append(z);continue
 best=max(nets,key=lambda n:(n.get('reported_footprint_pct') or 0,n.get('reported_location_count') or 0))
 pct=round(float(best['reported_footprint_pct']),2);name=best.get('reporter') or best.get('operator_key');technology=best['technology'].replace('_',' ')
 if pct<=0:held.append(z);continue
 r['local_answer']=f'{name} reports {technology} network coverage in ZIP {z}, reaching about {pct:.1f}% of its reported service locations. Compare local plans and request options for your address.'
 card={'family':'independent_local_wired_coverage','heading':f'{name} reports {technology} coverage around {r.get("area_label")}',
    'body':f'FCC records show a {pct:.1f}% reported {technology} network footprint for {name} in ZIP {z} ({int(best.get("reported_location_count") or 0):,} reported locations). Search your address to explore internet options.',
    'source':f'FCC network report {best.get("source_period") or "2025-12-31"}', 'stat_label':'Reported ZIP-area coverage',
    'bars':[{'name':name,'technology':best['technology'],'value':pct}]}
 if not any(x.get('family')==card['family'] for x in shop['markets'][z].get('cards',[])):shop['markets'][z].setdefault('cards',[]).append(card)
 supplement={'question_group':'local_network','question':f'What internet network is reported around {r.get("area_label")}?',
    'category':'LOCAL_REPORTED_NETWORK','headline':card['heading'],'explanation':card['body'],
    'measurements':{'provider':name,'technology':best['technology'],'reported_footprint_pct':pct,'reported_locations':int(best.get('reported_location_count') or 0), 'source_location_universe':int(best.get('source_location_universe') or 0)},
    'evidence_refs':[f'FCC:{best.get("source_period") or "2025-12-31"}:ZCTA:{z}']}
 supports=blue['pages'][z].setdefault('supporting_research',[])
 if not any(x.get('category')==supplement['category'] for x in supports):supports.append(supplement)
 for path,data in [(marketfile,market),(shopfile,shop),(bluefile,blue)]:path.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n')
 changed.append({'zip':z,'provider':name,'technology':technology,'reported_footprint_pct':pct,'reported_locations':best.get('reported_location_count')})
report={'schema':'fin.nonmarket-zip-value-repair.v1','enriched':changed,'held':held,'preserved_fcc_source':True, 'note':'Independent local network findings retained for conversions. Only marketing the approved provider territory; no plans inferred.'}
(REPORT/'LOW_MARKETED_ZIP_CONTENT_REPAIR_2026-11-17.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
