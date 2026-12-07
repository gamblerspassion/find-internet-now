#!/usr/bin/env python3
"""Publish ONLY the mutable FIN promotions JSON to the existing Cloudflare R2 Worker.
Uses the same private R2 S3 credentials as publish-r2-release.py, not a Netlify build.
Dry run by default; --execute is required to replace the live promotional feed.
"""
import argparse,json,os,sys
from datetime import datetime,timezone
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('feed',nargs='?',default='src/data/commercial/activePromotions.json');p.add_argument('--execute',action='store_true');args=p.parse_args()
data=json.loads(Path(args.feed).read_text(encoding='utf-8'))
if data.get('schema')!='fin-active-promotions-v1' or not isinstance(data.get('offers'),list):raise SystemExit('Invalid promotions feed')
seen=set()
for o in data['offers']:
 if not o.get('id') or o['id'] in seen or not o.get('programId'):raise SystemExit('Duplicate/invalid offer')
 seen.add(o['id'])
 if o.get('status')=='inactive':continue
 if o.get('approval') not in ('owner_confirmed','direct_checkout'):raise SystemExit('Offer not approved: '+o['id'])
 if o.get('expiresAt') and datetime.fromisoformat(o['expiresAt'].replace('Z','+00:00'))<=datetime.now(timezone.utc):print('WARN already expired:',o['id'])
 if not str(o.get('sourceUrl','')).startswith('https://'):raise SystemExit('Missing HTTPS source: '+o['id'])
body=(json.dumps(data,separators=(',',':'),ensure_ascii=False)+'\n').encode()
print(f"Validated {len(seen)} promotions, {len(body)} bytes. Object: site/fin-data/promotions/current.json")
if not args.execute:
 print('Dry run: no upload. Use --execute after review.');sys.exit(0)
needed=['R2_ENDPOINT_URL','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_BUCKET_NAME']
missing=[k for k in needed if not os.getenv(k)]
if missing:raise SystemExit('Missing R2 configuration: '+', '.join(missing))
import boto3
s3=boto3.client('s3',endpoint_url=os.environ['R2_ENDPOINT_URL'],aws_access_key_id=os.environ['R2_ACCESS_KEY_ID'],aws_secret_access_key=os.environ['R2_SECRET_ACCESS_KEY'],region_name='auto')
s3.put_object(Bucket=os.environ['R2_BUCKET_NAME'],Key='site/fin-data/promotions/current.json',Body=body,ContentType='application/json',CacheControl='public, max-age=60, s-maxage=300')
print('Published promotional feed to the existing R2 Worker (no site rebuild).')
