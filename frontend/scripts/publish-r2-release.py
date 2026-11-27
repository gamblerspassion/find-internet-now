#!/usr/bin/env python3
"""Dry-run first, immutable optional upload of the whole public JSON/CSV data release.
Credentials are never read from public site code or written to output. Uses R2 S3 API.
Usage: python scripts/publish-r2-release.py /path/to/archive.zip
       R2_... variables python scripts/publish-r2-release.py archive.zip --execute
"""
import argparse,zipfile,json,hashlib,os,sys
ap=argparse.ArgumentParser();ap.add_argument('archive');ap.add_argument('--execute',action='store_true');a=ap.parse_args()
with zipfile.ZipFile(a.archive) as z:
  m=json.loads(z.read('PUBLIC_DATA_RELEASE_MANIFEST.json'))
  files=m['files']
  if len(files)!=m['object_count']:raise RuntimeError('Manifest count mismatch')
  for item in files:
    blob=z.read(item['package_path'])
    if len(blob)!=item['bytes'] or hashlib.sha256(blob).hexdigest()!=item['sha256']:raise RuntimeError('Manifest checksum error: '+item['package_path'])
  print(f"Verified {len(files):,} immutable gzip public data objects; {m['compressed_bytes']:,} bytes; prefix {m['prefix']}")
  if not a.execute:
    print('Dry run only: uploaded 0. Supply --execute in an authorized environment with R2 credentials.');sys.exit(0)
  needed=['R2_ENDPOINT_URL','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_BUCKET_NAME']
  missing=[k for k in needed if not os.getenv(k)]
  if missing:raise RuntimeError('Missing private R2 environment configuration: '+', '.join(missing))
  import boto3,botocore
  s3=boto3.client('s3',endpoint_url=os.environ['R2_ENDPOINT_URL'],aws_access_key_id=os.environ['R2_ACCESS_KEY_ID'],aws_secret_access_key=os.environ['R2_SECRET_ACCESS_KEY'],region_name='auto')
  bucket=os.environ['R2_BUCKET_NAME'];uploaded=0;preserved=0
  for item in files:
    key=item['object_key'];body=z.read(item['package_path'])
    try:
      old=s3.head_object(Bucket=bucket,Key=key)
      if old.get('Metadata',{}).get('fin-sha256') != item['sha256']:
        raise RuntimeError(f'Immutable key already exists with different bytes: {key}')
      preserved+=1;continue
    except botocore.exceptions.ClientError as e:
      if e.response['Error'].get('Code') not in ('404','NoSuchKey','NotFound'):raise
    s3.put_object(Bucket=bucket,Key=key,Body=body,ContentType=item['content_type'],ContentEncoding='gzip',CacheControl='public, max-age=31536000, immutable',Metadata={'fin-sha256':item['sha256']});uploaded+=1
  marker=f"{m['prefix'].rsplit('/data',1)[0]}/RELEASE_MANIFEST.json"
  s3.put_object(Bucket=bucket,Key=marker,Body=json.dumps({'release_id':m['release_id'],'objects':len(files),'uploaded':uploaded,'preserved':preserved}).encode(),ContentType='application/json',CacheControl='no-store')
  print(f"Uploaded {uploaded:,}; identical already present {preserved:,}; marker last: {marker}")
