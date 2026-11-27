#!/usr/bin/env python3
"""Inspect site-owned 2025 Census PLACE PMTiles for actual vector IDs, cross-check Phase-1.
No internet needed. Does not infer actual ZIP/place intersections or neighborhood boundaries.
"""
import csv, gzip, struct, json, collections, pathlib, time, hashlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
TILES = ROOT / 'public/signal/assets/tiles/place.pmtiles'
RELEASE = ROOT / 'release-evidence/phase1-national'

def read_varint(buf, pos):
    result=0;shift=0
    while True:
        b=buf[pos];pos+=1;result|=(b&127)<<shift
        if b<128:return result,pos
        shift+=7
        if shift>70:raise ValueError('invalid varint')

def directory(buf):
    count,pos=read_varint(buf,0)
    ids=[];prev=0
    for i in range(count):
        x,pos=read_varint(buf,pos);prev+=x;ids.append(prev)
    runs=[];lengths=[];offsets=[]
    for out in (runs,lengths):
        for i in range(count):
            x,pos=read_varint(buf,pos);out.append(x)
    for i in range(count):
        x,pos=read_varint(buf,pos)
        offsets.append((offsets[-1]+lengths[i-1]) if x==0 and i>0 else max(0,x-1))
    return zip(ids,runs,lengths,offsets)

def pbf_fields(buf):
    pos=0;length=len(buf)
    while pos<length:
        tag,pos=read_varint(buf,pos);field=tag>>3;wt=tag&7
        if wt==0:
            val,pos=read_varint(buf,pos)
        elif wt==2:
            n,pos=read_varint(buf,pos);val=buf[pos:pos+n];pos+=n
        elif wt==1:val=buf[pos:pos+8];pos+=8
        elif wt==5:val=buf[pos:pos+4];pos+=4
        else:raise ValueError(f'bad pbf wire {wt}')
        yield field,wt,val

def tile_geoids(tile):
    ids=set()
    for f,w,layer in pbf_fields(tile):
        if f!=3 or w!=2:continue
        features=[];keys=[];values=[];name=''
        for i,wi,v in pbf_fields(layer):
            if i==1 and wi==2:name=v.decode('utf8','replace')
            elif i==2 and wi==2:features.append(v)
            elif i==3 and wi==2:keys.append(v.decode('utf8','replace'))
            elif i==4 and wi==2:
                val=None
                for k,wk,vk in pbf_fields(v):
                    if k==1:val=vk.decode('utf8','replace') if wk==2 else str(vk)
                values.append(val)
        if name!='place' or 'geoid' not in keys:continue
        kidx=keys.index('geoid')
        for ft in features:
            for k,wk,v in pbf_fields(ft):
                if k!=2 or wk!=2:continue
                ix=0;data=[]
                while ix<len(v):
                    a,ix=read_varint(v,ix);data.append(a)
                for j in range(0,len(data)-1,2):
                    if data[j]==kidx and data[j+1]<len(values):
                        id_=values[data[j+1]]
                        if id_ and len(id_)==7 and id_.isdigit():ids.add(id_)
    return ids

def main():
    t0=time.monotonic();buf=TILES.read_bytes()
    h={key:struct.unpack_from('<Q',buf,ofs)[0] for key,ofs in [('root_offset',8),('root_length',16),('metadata_offset',24),('metadata_length',32),('leaf_offset',40),('leaf_length',48),('tile_offset',56),('tile_length',64),('tile_entries',80)]}
    assert buf[:8]==b'PMTiles\3'
    decomp=lambda x:gzip.decompress(x) if buf[97]==2 else x
    root=decomp(buf[h['root_offset']:h['root_offset']+h['root_length']])
    entries=list(directory(root));leaves=0;seen=set();tilecount=0;bad=0
    for tid,run,size,off in entries:
        if run==0:
            leaves+=1
            part=decomp(buf[h['leaf_offset']+off:h['leaf_offset']+off+size])
            subs=list(directory(part))
        else:subs=[(tid,run,size,off)]
        for _,run,tsize,toff in subs:
            if run==0:continue
            blob=buf[h['tile_offset']+toff:h['tile_offset']+toff+tsize]
            try:
                payload=gzip.decompress(blob) if buf[98]==2 else blob
                seen.update(tile_geoids(payload))
                tilecount+=1
            except Exception as e:
                bad+=1
    def rd(p):return list(csv.DictReader(open(p,encoding='utf8')))
    cities=rd(RELEASE/'CITY_CENSUS_IDENTITY_26702.csv')
    additional=rd(RELEASE/'ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv')
    citystatus=collections.Counter(); missing=[]
    for row in cities:
        g=row['census_2020_geoid'];has=g in seen if g else False
        if g:citystatus['with_source_2020_geoid']+=1
        if has:citystatus['geoid_found_in_2025_place_tiles']+=1
        elif g:
            missing.append({'url':row['canonical_url'],'state':row['state'],'name':row['locality_name'],'census_2020_geoid':g,'identity_status':row['census_identity_status'],'reason':'source_2020_place_id_not_present_in_2025_tile_archive'})
    source_candidates=[]
    for row in additional:
        if row.get('provisional_class')!='INDEPENDENT_CENSUS_PLACE_RESEARCH_CANDIDATE':continue
        g=row.get('official_census_place_geoids','').split('|')
        source_candidates.append({'name':row['name'],'state':row['state'],'census_2020_geoids':'|'.join(g),'2025_tile_matches':'|'.join(x for x in g if x in seen),'candidate_route':'/internet/'+row['state'].lower()+'/'+row['name'].lower().replace(' ','-')})
    RELEASE.mkdir(parents=True,exist_ok=True)
    (RELEASE/'PMTILES_2025_PLACE_IDS.json').write_text(json.dumps({'schema':'fin-2025-official-place-pmtiles-ids-v1','source':'site-bundled PMTiles exported from 2025 Census PLACE','geoids':sorted(seen)},separators=(',',':')))
    with (RELEASE/'CITY_2020_TO_2025_TILE_ID_MISMATCHES.csv').open('w') as f:
        w=csv.DictWriter(f,fieldnames=list(missing[0]) if missing else ['url','state','name','census_2020_geoid','identity_status','reason']);w.writeheader();w.writerows(missing)
    with (RELEASE/'ADDITIONAL_TOWN_2025_MAP_TILE_STATUS.csv').open('w') as f:
        w=csv.DictWriter(f,fieldnames=list(source_candidates[0]) if source_candidates else ['name','state','census_2020_geoids','2025_tile_matches','candidate_route']);w.writeheader();w.writerows(source_candidates)
    report={'schema':'fin-2025-tile-geoid-identity-audit-v1','source_asset':'public/signal/assets/tiles/place.pmtiles','sha256':hashlib.sha256(buf).hexdigest(),'distinct_2025_tile_place_geoids':len(seen),'tile_payloads_read':tilecount,'tile_payload_errors':bad,'directory_leaf_pages':leaves,'city_match_summary':dict(citystatus),'2020_city_geoid_missing_from_2025_tile_archive':len(missing),'historical_separate_census_towns':len(source_candidates),'historical_towns_with_any_2025_tile_match':sum(bool(x['2025_tile_matches']) for x in source_candidates),'run_seconds':round(time.monotonic()-t0,3),'limitations':'This proves a 2025 map feature is present by GEOID; it does not provide full polygon-to-ZCTA intersection, local identity/editorial approval, or address eligibility.'}
    (RELEASE/'PMTILES_2025_MAP_CENSUS_ID_QA.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
