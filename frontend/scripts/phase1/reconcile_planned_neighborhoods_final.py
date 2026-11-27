#!/usr/bin/env python3
"""Source-backed Phase 1 identity + map ZIP reconciliation for Find Internet Now.

Preserves *every* planned page/name. Distinguishes official place vs named local
area; labels derived ZIP associations as tile-based, not postal serviceability.
No SEO redirects, indexing, or provider ranking changes.
"""
import csv, json, re, collections, hashlib, sys, time
from pathlib import Path
import pyogrio
from pyproj import Transformer
from shapely.geometry import shape, Point
from shapely.ops import transform, unary_union
from shapely.strtree import STRtree

FRONT = Path(__file__).resolve().parents[2]
EVID = FRONT/'release-evidence/phase1-national'
MAPROOT = FRONT/'public/signal/assets/region-ids/official-city-neighborhoods'
ZIPTILE = FRONT/'public/signal/assets/tiles/zcta.pmtiles'
OUT = EVID/'final-planned-area-reconciliation'
PUB = FRONT/'public/data/national-city-first/verified-neighborhood-zip-context'
OUT.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)

TRANSFORMER = Transformer.from_crs('EPSG:4326','EPSG:3857',always_xy=True)
TO3857=TRANSFORMER.transform


def records(path):
    with path.open(newline='', encoding='utf-8-sig') as fp: return list(csv.DictReader(fp))

def write_csv(path, data, cols):
    with path.open('w', newline='', encoding='utf-8') as fp:
        wr=csv.DictWriter(fp,fieldnames=cols,extrasaction='ignore');wr.writeheader();wr.writerows(data)

def slug(s):
    s=(s or '').lower().strip().replace('&','and').replace("'",'')
    return re.sub(r'-+','-',re.sub(r'[^a-z0-9]+','-',s)).strip('-')

def split(s): return [x for x in (s or '').split('|') if x]

original_drafts=records(EVID/'NEIGHBORHOOD_CANDIDATES_6287_QA.csv')
legacy=records(EVID/'ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv')
city_list=records(EVID/'CITY_CENSUS_IDENTITY_26702.csv')
zip_decisions=records(EVID/'ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv')
res_zips={r['zip'] for r in zip_decisions}
ids2025=set(json.loads((EVID/'PMTILES_2025_PLACE_IDS.json').read_text())['geoids'])
existing_cities={x['canonical_url'] for x in city_list}
legacy_by_id={x['legacy_name_id']:x for x in legacy}
# 2020 Census state & place identities are evidence of separate places; their identity
# does not mean every such place is an incorporated municipality or active sales turf.

mapping = {} # (state,parent_city_slug,area_slug) -> polygon context
mapped_city_stats=[]
totals=collections.Counter()
no_geometry=[]
start=time.monotonic()
city_maps=sorted(MAPROOT.glob('*/*.geojson'))
for f in city_maps:
    obj=json.loads(f.read_text()); feats=obj['features']
    if not feats: continue
    state=f.parent.name.lower()
    city=f.stem
    gs=[]; metas=[]
    for ft in feats:
        props=ft.get('properties') or {}
        if ft.get('geometry') is None: continue
        geom=shape(ft['geometry'])
        if geom.is_empty: continue
        if not geom.is_valid: geom=geom.buffer(0)
        if geom.is_empty: continue
        gs.append(transform(TO3857,geom));metas.append(props)
    if not gs:continue
    bounds=unary_union(gs).bounds
    # The source site's ZCTA PMTiles is already bundled; it is display geometry,
    # not serviceability or street-address deliverability evidence.
    zdf=pyogrio.read_dataframe(str(ZIPTILE),bbox=bounds)
    zgeoms=[];zipcodes=[]
    for _,zr in zdf.iterrows():
        zg=zr.geometry; zcode=str(zr.geoid or '').zfill(5)
        if not zg or zg.is_empty or not re.fullmatch(r'\d{5}',zcode): continue
        zgeoms.append(zg);zipcodes.append(zcode)
    tree=STRtree(zgeoms) if zgeoms else None
    official_city_route=f'/internet/{state}/{city}'
    with_zip=0; residential_with_zip=0
    for poly,pr in zip(gs,metas):
        key=(state,city,pr['area_slug'])
        zs={}
        if tree and poly.area > 0:
            perzip=collections.defaultdict(list)
            for idx in tree.query(poly):
                idx=int(idx); zgeom=zgeoms[idx]
                if not zgeom.intersects(poly): continue
                intersection=zgeom.intersection(poly)
                if intersection.area>0: perzip[zipcodes[idx]].append(intersection)
            for z,parts in perzip.items():
                cover=min(1.0, unary_union(parts).area / poly.area)
                if cover >= 0.00001:zs[z]=cover
        # A >= 1% area overlap is meaningful at the resolution of the site's
        # display ZIP tiles. Borderline touches (<1%) are documented separately.
        strong=sorted(((z,v) for z,v in zs.items() if v >= 0.01),key=lambda p:-p[1])
        borderline=sorted(((z,v) for z,v in zs.items() if 0 < v < 0.01),key=lambda p:-p[1])
        if strong:with_zip+=1
        if any(z in res_zips for z,_ in strong):residential_with_zip+=1
        mainzip=strong[0][0] if strong else ''
        mapping[key]={
            'state':state.upper(),'parent_city':city,'parent_city_url':official_city_route,
            'area_slug':pr['area_slug'],'name':pr.get('name',''),'boundary_asset':f'{state.upper()}/{city}.geojson',
            'source':'HARVARD_CITY_DEFINED','source_url':pr.get('source_url','https://doi.org/10.7910/DVN/02NP1O'),
            'source_city':pr.get('source_city',''),'strong_zips':[z for z,v in strong],
            'residential_zips':[z for z,v in strong if z in res_zips],
            'borderline_zips':[z for z,v in borderline],
            'zip_area_ratios':{z:round(v,5) for z,v in strong},'primary_zcta':mainzip,
            'area_sq_km':round(poly.area/1e6,4),'source_zip_geometry':'SITE_BUNDLED_ZCTA_PMTILES_EPSG3857',
            'zip_coverage_type':'POLYGON_ZCTA_OVERLAP_NOT_EXACT_ADDRESS_SERVICEABILITY',
        }
    mapped_city_stats.append({'state':state.upper(),'city':city,'features':len(gs),
        'with_meaningful_zcta':with_zip,'with_residential_zcta':residential_with_zip,
        'local_zcta_tile_fragments':len(zgeoms),'elapsed_seconds':round(time.monotonic()-start,2)})
    totals['mapped_features']+=len(gs)
    totals['mapped_with_meaningful_zcta']+=with_zip
    totals['mapped_with_residential_zcta']+=residential_with_zip
    if len(mapped_city_stats)%20==0:print('processed cities',len(mapped_city_stats),'features',totals['mapped_features'],flush=True)

# Reconcile every pre-existing planned neighborhood draft, not newly discovered candidates.
original_plan=[]
independent=[]
identity_counts=collections.Counter()
legacy_plan_associated=0
for dr in original_drafts:
    url=dr['source_draft_url']; parts=url.strip('/').split('/')
    if len(parts)!=5 or parts[0]!='internet' or parts[3]!='areas':
        raise ValueError('Unexpected draft URL '+url)
    _,st,parent,_,area=parts
    historic=legacy_by_id.get(f'{st}/{area}',{})
    mapped=mapping.get((st,parent,area))
    if historic:legacy_plan_associated+=1
    original_zip=split(dr['associated_zips'])
    official_place_ids=split(historic.get('official_census_place_geoids'))
    confirmed_place_ids=sorted(set(official_place_ids)&ids2025)
    official_city_url=historic.get('site_city_url_same_name','')
    name=dr['place_name']
    if official_city_url and official_city_url != f'/internet/{st}/{parent}' and confirmed_place_ids:
        identity='EXISTING_SEPARATE_CENSUS_PLACE_CITY_ROUTE'
        recommended=official_city_url
        action='PRESERVE_NAME_AS_SEPARATE_PLACE_AND_CITY_CONTENT;PRESERVE_OLD_DRAFT_AS_DISCOVERY_ALIAS_PENDING_QA'
    elif confirmed_place_ids and len(confirmed_place_ids)==1 and (historic.get('provisional_class')=='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE'):
        identity='SEPARATE_CENSUS_PLACE_NOT_PARENT_CITY_NEIGHBORHOOD'
        recommended=f'/internet/{st}/{area}'
        action='PROMOTE_TO_SEPARATE_PLACE_REVIEW;PRESERVE_OLD_DRAFT_AS_DISCOVERY_ALIAS_PENDING_QA'
    elif official_place_ids and not confirmed_place_ids:
        identity='HISTORICAL_CENSUS_PLACE_2025_OUTLINE_UNCONFIRMED'
        recommended=url
        action='RETAIN_NAME_AND_HISTORICAL_PLACE_ID;HOLD_SEPARATE_ROUTE_UNTIL_NEW_PLACE_ID_RECONCILED'
    elif mapped:
        identity='MATCHED_HARVARD_CITY_DEFINED_NEIGHBORHOOD'
        recommended=url
        action='KEEP_PLANNED_NEIGHBORHOOD_AND_APPLY_OFFICIAL_AREA_OUTLINE'
    else:
        identity='PLANNED_NAMED_AREA_SOURCE_ONLY'
        recommended=url
        action='KEEP_PLANNED_NEIGHBORHOOD_CITY_RESEARCH;NEVER_INVENT_POLYGON'
    identity_counts[identity]+=1
    old_zips=set(original_zip)
    official_zips=set(mapped['residential_zips']) if mapped else set()
    if mapped and official_zips:
        zcontext='VERIFIED_BOUNDARY_OVERLAP_RECONCILED'
    elif mapped:
        zcontext='VERIFIED_NEIGHBORHOOD_BOUNDARY_NO_SITE_RESIDENTIAL_ZCTA_OVERLAP'
    else:
        zcontext='HISTORICAL_ZIP_ASSOCIATIONS_NOT_GEOMETRICALLY_VERIFIED'
    row={**dr,
        'planned_original_route':url,'identity_final_status':identity,
        'recommended_city_or_area_route':recommended,'census_place_geoids':'|'.join(official_place_ids),
        'census_2025_place_tile_geoids':'|'.join(confirmed_place_ids),
        'parent_assessment':historic.get('provisional_class','NO_HISTORICAL_MATCH'),
        'harvard_boundary_asset':mapped['boundary_asset'] if mapped else '',
        'verified_harvard_feature_slug':mapped['area_slug'] if mapped else '',
        'harvard_geometry_match':'YES' if mapped else 'NO',
        'verified_residential_zips':'|'.join(mapped['residential_zips']) if mapped else '',
        'historic_only_zip_associations':'|'.join(sorted(old_zips-official_zips)) if mapped else dr['associated_zips'],
        'map_only_zip_associations':'|'.join(sorted(official_zips-old_zips)) if mapped else '',
        'zip_relationship_status':zcontext,
        'preserve_original_name':'YES','preserve_original_zip_research':'YES',
        'site_indexing_allowed_now':'NO_PHASE3_QUALITY_GATE',
        'action':action,
        'why':'Existing ZIP-derived research cannot prove that an address in the neighborhood has service.',
    }
    original_plan.append(row)
    if identity.startswith(('SEPARATE_','EXISTING_SEPARATE_')):independent.append(row)

# Full original name table, including names that never became a standalone draft.
# Preserve these records and link to verified geometry when there is an exact
# match within the original parent city; never silently replace by same ZIP alone.
legacy_enriched=[]; match_counts=collections.Counter()
for r in legacy:
    st=r['state'].lower();area=r['legacy_name_id'].split('/',1)[1]
    parent_url=r['source_parent_candidate']
    m=None
    if parent_url:
        cp=parent_url.strip('/').split('/')
        if len(cp)==3 and cp[0]=='internet' and cp[1]==st:
            m=mapping.get((st,cp[2],area))
    if m:
        match='EXACT_CITY_AND_NAME_MATCH_WITH_HARVARD_POLYGON'
    elif r['provisional_class'] in ('INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE','NAME_ALREADY_HAS_MAIN_CITY_URL_AND_OVERLAPPING_ZIP','OFFICIAL_CENSUS_PLACE_WITH_NAME_COLLISION_ON_EXISTING_CITY'):
        match='CENSUS_PLACE_CLASS_NOT_A_NEIGHBORHOOD_AUTOMATICALLY'
    else: match='LEGACY_LOCATION_PRESERVED_NO_EXACT_POLYGON_LINK'
    match_counts[match]+=1
    legacy_enriched.append({**r,'phase1_harvard_identity_result':match,
        'verified_harvard_city':m['parent_city'] if m else '',
        'verified_harvard_map_asset':m['boundary_asset'] if m else '',
        'verified_harvard_area_slug':m['area_slug'] if m else '',
        'verified_harvard_residential_zips':'|'.join(m['residential_zips']) if m else '',
        'phase1_preserve_original_location':'YES',
        'phase1_preserve_original_research':'YES'})

# Compact, build-readable, state-sharded files -- research/ZIP only, no provider offers.
by_state=collections.defaultdict(dict)
for (st,city,area),r in mapping.items():
    k=f'{city}/{area}'
    by_state[st.upper()][k]={'city':city,'area':area,'name':r['name'],
        'primary_zcta':r['primary_zcta'],'zctas':r['strong_zips'],
        'residential_zctas':r['residential_zips'],'borderline_zctas':r['borderline_zips'],
        'zcta_area_ratios':r['zip_area_ratios'],'boundary_asset':r['boundary_asset'],
        'source':'HARVARD_CITY_DEFINED_AND_SITE_ZCTA_DISPLAY_TILES',
        'semantic':'ZCTA_POLYGON_INTERSECTION_NOT_ADDRESS_SERVICEABILITY'}
for st,rows in by_state.items():
    (PUB/f'{st}.json').write_text(json.dumps({'schema':'fin-phase1-named-area-zcta-context-v1',
        'state':st,'zip_source':'site_zcta.pmtiles','relation_is_serviceability':False,
        'areas':rows},separators=(',',':')),encoding='utf8')

write_csv(OUT/'FIN_PHASE1_ALL_6287_PLANNED_NEIGHBORHOODS_RECONCILED.csv',original_plan,list(original_plan[0]))
write_csv(OUT/'FIN_PHASE1_WRONGLY_PARENTED_CENSUS_PLACES_TO_RECLASSIFY.csv',independent,list(original_plan[0]))
write_csv(OUT/'FIN_PHASE1_ALL_19251_HISTORICAL_NAMES_PRESERVED_WITH_MAP_MATCH.csv',legacy_enriched,list(legacy_enriched[0]))
write_csv(OUT/'FIN_PHASE1_121_MAPPED_CITIES_ZCTA_SPATIAL_QA.csv',mapped_city_stats,list(mapped_city_stats[0]))
rows=[{
    'state':r['state'],'parent_city':r['parent_city'],'area_slug':r['area_slug'],'name':r['name'],
    'map_asset':r['boundary_asset'],'primary_zip':r['primary_zcta'],
    'verified_residential_zips':'|'.join(r['residential_zips']),
    'full_zcta_polygons_overlap':'|'.join(r['strong_zips']),
    'borderline_zips':'|'.join(r['borderline_zips']),
    'area_sq_km':r['area_sq_km'],
    'is_standalone_seo_page_authorized':'NO',
    'relation_is_household_serviceability':'NO',
} for r in mapping.values()]
write_csv(OUT/'FIN_PHASE1_ALL_HARVARD_NEIGHBORHOODS_ZCTA_SPATIAL_OVERLAPS.csv',rows,list(rows[0]))

# An independent place may be known to 2020 Census but not authorized to enter
# Google/sales flow until its city content and provider eligibility are audited.
qa={
 'phase':'PHASE1_PLANNED_NAMED_AREA_RECONCILIATION',
 'original_planned_neighborhood_rows':len(original_drafts),
 'original_historical_name_rows':len(legacy),
 'original_zip_seo_rows':len(zip_decisions),
 'original_planned_rows_preserved':len(original_plan),
 'historical_name_rows_preserved':len(legacy_enriched),
 'mapped_city_files':len(city_maps),'mapped_cities_with_data':len(mapped_city_stats),
 'mapped_neighborhoods':len(mapping),'map_polygon_count':totals['mapped_features'],
 'mapped_with_meaningful_zcta_polygon_intersection':totals['mapped_with_meaningful_zcta'],
 'mapped_with_site_residential_zcta_polygon_intersection':totals['mapped_with_residential_zcta'],
 'original_plan_geography_identity_counts':dict(identity_counts),
 'legacy_match_counts':dict(match_counts),
 'historical_records_with_exact_parent_and_name':legacy_plan_associated,
 'working_state_shards':len(by_state),
 'metadata_guarantees':{
     'no_planned_neighborhoods_deleted':True,
     'no_historical_places_deleted':True,
     'no_zip_seo_records_deleted':True,
     'no_provider_serviceability_claims_from_zip_overlap':True,
     'no_unverified_boundary_substitution':True,
     'no_automatic_301_redirects':True,
     'no_publication_or_indexing_approval':True,
 },
 'remaining_review':{
     'historical_names_without_exact_parent_named_geometry':match_counts['LEGACY_LOCATION_PRESERVED_NO_EXACT_POLYGON_LINK'],
     'planned_names_without_exact_polygon':identity_counts['PLANNED_NAMED_AREA_SOURCE_ONLY'],
     'possible_city_place_reclassifications':len(independent),
     'source_map_zips_not_address_serviceability':True,
 },
 'source_files':['Harvard Dataverse city-defined shapefiles imported to site GeoJSON',
   'site ZCTA PMTiles display vector tiles',
   'original 6287 planned neighborhoods',
   'original 19251 historical name records',
   'original 32488 SEO ZIP migration decisions'],
}
(OUT/'FIN_PHASE1_NAMED_AREA_SPATIAL_RECONCILIATION_QA.json').write_text(json.dumps(qa,indent=2)+'\n',encoding='utf-8')
print(json.dumps(qa,indent=2))
