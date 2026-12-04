#!/usr/bin/env python3
"""Materialize full public site data for immutable, cheap R2 delivery.
No credentials, no uploads. Source files stay in the finished website project.
Every *.json and research dataset *.csv is gzip-compressed deterministically;
R2 object names retain original extensions, Worker sets HTTP Content-Encoding:gzip.
"""
from __future__ import annotations
import argparse, gzip, hashlib, json, pathlib, csv, zipfile, io, time, subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE=ROOT/'public/data'
INCLUDE={'local-shopping','markets','page-blueprints','overviews','lookup','providers','commercial-candidates','commercial','shopping-guidance','editorial','seo','provider-cities','provider-states','research','geo','offers','city-research','city-zip-deepdives','named-local-areas','neighborhood-research','national-city-first','phase2-census-guides','phase2-additional-guides','phase2-city-supplements','phase3-neighborhoods'}
FORBIDDEN={'internal_sales_rank','upstream','commission','commission_amount','password','secret_key','api_key','agent_id','private_note'}

def check_candidate(path,data):
    # Public commercial candidates must not contain seller-only rank, compensation
    # or internal routing metadata. These keys were removed in the V5.4 patch.
    if not path.startswith('commercial-candidates/'):
        return
    def walk(value):
        if isinstance(value,dict):
            for key,v in value.items():
                if key.lower() in FORBIDDEN or key.lower()=='rank':
                    raise ValueError(f'Private seller field in {path}: {key}')
                walk(v)
        elif isinstance(value,list):
            for v in value:walk(v)
    walk(data)

def run(output,release):
    if not release or not all(c.isalnum() or c in '._-' for c in release):raise ValueError('Invalid immutable release id')
    # Use the same deterministic source preparation as the actual national build.
    subprocess.run(['node','scripts/build-locked-source-review.mjs'],cwd=ROOT,check=True)
    subprocess.run(['node','scripts/build-locked-publication-plan.mjs'],cwd=ROOT,check=True)
    subprocess.run(['node','--experimental-strip-types','scripts/build-local-shopping-index.mjs'],cwd=ROOT,check=True)
    expected_identity=json.loads(subprocess.check_output(['node','scripts/verify-public-data-release.mjs'],cwd=ROOT,text=True))
    prefix=f'site/fin-data/releases/{release}/data'
    entries=[]
    source_records=[]
    output.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_STORED,allowZip64=True) as z:
        for file in sorted(BASE.rglob('*')):
            if not file.is_file() or file.parts[len(BASE.parts)] not in INCLUDE:continue
            if file.suffix not in ('.json','.csv'):continue
            relative=file.relative_to(BASE).as_posix()
            src=file.read_bytes()
            source_records.append((relative,hashlib.sha256(src).hexdigest()))
            if file.suffix=='.json':
                try:data=json.loads(src)
                except Exception as e:raise ValueError(f'Invalid JSON {relative}: {e}')
                check_candidate(relative,data)
            gz=gzip.compress(src,compresslevel=7,mtime=0)
            if gzip.decompress(gz)!=src:raise RuntimeError('Gzip roundtrip failed')
            zipped=relative+'.gz'
            z.writestr(zipped,gz,compress_type=zipfile.ZIP_STORED)
            entries.append({'object_key':prefix+'/'+relative,'package_path':zipped,'content_type':'application/json' if file.suffix=='.json' else 'text/csv','content_encoding':'gzip','bytes':len(gz),'sha256':hashlib.sha256(gz).hexdigest()})
        source_records.sort()
        digest=hashlib.sha256(''.join(p+'\0'+sha+'\n' for p,sha in source_records).encode()).hexdigest()
        lookup=json.loads((BASE/'lookup/locations.json').read_bytes())['zips']
        shards=sum(1 for p,_ in source_records if p.startswith('markets/') and len(p)==16 and p[8:11].isdigit() and p.endswith('.json'))
        if len(lookup)!=41730 or len({z['zip'] for z in lookup})!=41730 or shards!=918 or len(source_records)<=11000:raise ValueError('Incomplete national release')
        identity={'schema':'fin.public-data-identity.v1','source_sha256':digest,'source_object_count':len(source_records),'market_shards':shards,'zip_records':len(lookup)}
        if identity!=expected_identity:raise ValueError('Packaged data does not match validated national source')
        identity_gz=gzip.compress(json.dumps(identity,separators=(',',':')).encode(),compresslevel=7,mtime=0)
        z.writestr('release-identity.json.gz',identity_gz,compress_type=zipfile.ZIP_STORED)
        entries.append({'object_key':prefix+'/release-identity.json','package_path':'release-identity.json.gz','content_type':'application/json','content_encoding':'gzip','bytes':len(identity_gz),'sha256':hashlib.sha256(identity_gz).hexdigest()})
        manifest={'source_identity':identity,'schema':'fin.public-data-release.v1','release_id':release,'prefix':prefix,'object_count':len(entries),'compressed_bytes':sum(x['bytes'] for x in entries),'files':entries,'public_only':True,'upload_performed':False}
        z.writestr('PUBLIC_DATA_RELEASE_MANIFEST.json',json.dumps(manifest,separators=(',',':'),indent=2).encode(),compress_type=zipfile.ZIP_DEFLATED)
    audit={k:v for k,v in manifest.items() if k!='files'}
    audit['package']=str(output);audit['sha256']=hashlib.sha256(output.read_bytes()).hexdigest()
    output.with_suffix('.report.json').write_text(json.dumps(audit,indent=2)+'\n')
    print(json.dumps(audit,indent=2))

if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--output',type=pathlib.Path,required=True);a.add_argument('--release',required=True);args=a.parse_args();run(args.output,args.release)
