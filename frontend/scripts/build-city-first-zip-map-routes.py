#!/usr/bin/env python3
"""Prestage 24,057 vetted canonical-destination proposals by three-digit ZIP prefix.
Routing is *OFF* until migration QA, server redirects, and revised city publication
are all approved. The map cannot start sending ZIP clicks to unready pages.
"""
import csv,json,pathlib,re,collections
root=pathlib.Path(__file__).resolve().parents[1]
source=root/'research_inputs/city-first/FIN_LOCKED_SITE_V1_ZIP_MIGRATION_REGISTER_41730.csv'
out=root/'public/data/seo/city-first-zip-destinations';out.mkdir(parents=True,exist_ok=True)
rows=collections.defaultdict(dict);stats=collections.Counter()
with source.open(encoding='utf-8-sig',newline='') as fh:
 for r in csv.DictReader(fh):
  stats['all_legacy_zips']+=1
  if r['v1_action']!='MERGE_INTO_CITY_AND_REDIRECT_AFTER_QA':continue
  z=r['zip'];url=r['proposed_target_url']
  if not re.fullmatch(r'\d{5}',z) or not re.fullmatch(r'/internet/[a-z]{2}/[a-z0-9-]+',url):raise ValueError((z,url))
  if z in rows[z[:3]]:raise ValueError('duplicate ZIP destination '+z)
  rows[z[:3]][z]=url;stats['pending_city_redirects']+=1
for prefix,dest in sorted(rows.items()):
 (out/f'{prefix}.json').write_text(json.dumps({'schema':'fin-city-first-zip-destinations-v1','prefix':prefix,'destinations':dest},separators=(',',':'))+'\n')
(root/'public/data/seo/city-first-map-navigation-release.json').write_text(json.dumps({
 'schema':'fin-city-first-map-navigation-release-v1','enabled':False,
 'note':'Enable only after city canonical pages, server redirects, and end-to-end QA pass',
 'pendingZipRouteCount':stats['pending_city_redirects']},indent=2)+'\n')
print(json.dumps({'stats':dict(stats),'prefix_shards':len(rows),'enabled':False},indent=2))
