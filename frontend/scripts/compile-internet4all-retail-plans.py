#!/usr/bin/env python3
"""Build customer-safe Internet4All retail plan data from the original catalog.

This is a deterministic offline source copy. It never reads private owner
compensation, credentials, customer records or a live carrier API.
"""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
source=root/'public/data/offers/internet4all-catalog.json'
target=root/'src/data/commercial/internet4allRetailPlans.mjs'
price_data=json.loads(source.read_text(encoding='utf-8'))
assert price_data['schema']=='fin-internet4all-reference-catalog-v1'
assert len(price_data.get('providers',{}))>0
target.parent.mkdir(parents=True,exist_ok=True)
target.write_text('/* Generated directly from frontend/public/data/offers/internet4all-catalog.json.\n * Original Internet4All public advertised-plan research, October 2026.\n * No compensation or internal commission data.\n */\nexport const INTERNET4ALL_RETAIL_PLANS = '+json.dumps(price_data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print('provider catalogs:',len(price_data['providers']),'plan records:',sum(len(p['plans']) for p in price_data['providers'].values()))
