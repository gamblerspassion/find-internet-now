from pathlib import Path
import argparse
import zipfile,csv,json,io,collections,re
parser=argparse.ArgumentParser(description='Compile customer-safe commercial catalog from owner approved public ranking and historical retail price snapshots. Never bundle internal routing or commission data.')
parser.add_argument('--source',type=Path,required=True,help='Owner-owned NEW_NATIONAL_SITE_FOUNDATION_STEPS_1-5_2026-11-14.zip')
parser.add_argument('--frontend',type=Path,default=Path(__file__).resolve().parents[1])
args=parser.parse_args()
root=args.frontend.resolve()
src=args.source
arch='NEW_NATIONAL_SITE_FOUNDATION_STEPS_1-5_2026-11-14/data/'
with zipfile.ZipFile(src) as z:
  raw=json.loads(z.read(arch+'ROUTING_RANKED_PUBLIC.json'))
  history=list(csv.DictReader(io.StringIO(z.read(arch+'PRICE_EXAMPLES_RECHECK_REQUIRED.csv').decode('utf-8-sig'))))
brand_by_name={'T-Mobile Fiber':'metronet','Frontier':'frontier','Kinetic':'kinetic','AT&T Fiber':'att','Brightspeed':'brightspeed','Verizon Fios':'verizon','Spectrum':'spectrum','Optimum':'optimum','Xfinity':'xfinity','T-Mobile Home Internet':'tmobile','AT&T Internet Air':'att','Starlink':'starlink','Verizon 5G Home':'verizon','Viasat':'viasat'}
program_slug={'T-Mobile Fiber':'t-mobile-fiber','AT&T Fiber':'att-fiber','Verizon Fios':'verizon-fios','T-Mobile Home Internet':'t-mobile-home-internet','AT&T Internet Air':'att-internet-air','Verizon 5G Home':'verizon-5g-home'}
# Customer-facing fields may contain a mixture of public price conditions and
# internal sales-channel notes in the original research source. Never publish
# those internal notes in a browser-bundled catalog.
PRIVATE_TERMS = re.compile(
  r'\b(?:stance|d2d|sales channel|contract events|not general online fulfillment|\bperfectvision\b|upstream|commission|internal routing)\b', re.I
)
def public_price_terms(raw_conditions):
  terms = str(raw_conditions or '').strip()
  if not terms:
    return None
  if 'PerfectVision' in terms:
    return 'Archived October retail plan listing; check current address-specific terms.'
  # A period followed by an explicitly internal clause is treated like a semicolon.
  terms = re.sub(r'\.\s+(?=(?:Stance|T-Fiber D2D)\b)', '; ', terms, flags=re.I)
  safe = [part.strip(' .') for part in terms.split(';') if part.strip(' .') and not PRIVATE_TERMS.search(part)]
  return '; '.join(safe).strip() or None

programs=[]
for r in raw:
 name=r['provider']; rows=[x for x in history if x['provider']==name]
 # Historical records are intentionally not sellable offers and are display-only.
 # For conflicting names/tiers, the site-owner's archived approved PV snapshot wins.
 by_key={}
 def priority(x):
  return (x['validation']=='PV_APPROVED_OCT26_SITE_SNAPSHOT',x['checked_on'])
 for row in rows:
  key=(row['plan'].strip().lower(),row['download_mbps'])
  if key not in by_key or priority(row)>priority(by_key[key]):by_key[key]=row
 filtered=sorted(by_key.values(),key=lambda x:(float(x['download_mbps'] or 0),x['plan']))
 prices=[]
 for p in filtered:
  try:cost=float(p['monthly_usd'])
  except:continue
  prices.append({'name':p['plan'],'downloadMbps':int(float(p['download_mbps'])) if p['download_mbps'] else None,'monthlyUsd':cost,
    'checkedOn':p['checked_on'],'sourceType':'ARCHIVED_RETAIL_CATALOG' if p['validation']=='PV_APPROVED_OCT26_SITE_SNAPSHOT' else 'PUBLIC_PRICE_SNAPSHOT','sourceUrl':p['source_url'] or None,'terms':public_price_terms(p['price_conditions']),'marketScope':p['market_scope'],
    'status':'historical_price_example_not_orderable'})
 status=r['qualification_status'];href=r.get('order_route_url')
 # No general affiliate/provider URLs are invented. Starlink is the one real observed tracked handoff.
 if href and not re.fullmatch(r'https://(?:www\.)?starlink\.com/[A-Za-z0-9_/?&=%.-]+',href):raise ValueError('Unapproved handoff URL')
 rank=r['rank']
 programs.append({'id':program_slug.get(name,name.lower().replace(' ','-')),'brandId':brand_by_name[name],
   'name':name,'rank':rank,'featuredInSearch':rank is not None and status not in ['NO_VERIFIED_CURRENT_UPSTREAM'],
   'checkout':{'type':'tracked_provider_handoff' if href else 'address_check_request','href':href},
   'priceExamples':prices})
# Owner confirmed Viasat as a supported FIN partner on 2026-12-13.
# Owner priority: insert Viasat immediately above Optimum without changing existing ranks.
programs=[p for p in programs if p['id']!='viasat']
programs.insert(next(i for i,p in enumerate(programs) if p['id']=='optimum'),{'id':'viasat','brandId':'viasat','name':'Viasat','rank':7.5,'featuredInSearch':True,'checkout':{'type':'address_check_request','href':None},'priceExamples':[]})
# No hidden commission figures, upstream names, agent routing, internal conversion economics, or commercial contract text.
obj={'schema':'fin-partner-programs-v1','sourceDate':'2026-11-14','priceHistoryDate':'2026-10-24 to 2026-10-26',
     'priceDisclaimer':'Previously published plan prices are examples, not live offers; enter your address to check current plans and terms.',
     'programs':programs}
out=root/'src/data/commercial'
out.mkdir(parents=True,exist_ok=True)
(out/'partnerCatalog.json').write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
print('Programs:',len(programs),'history rows:',len(history),'selected:',sum(len(x['priceExamples']) for x in programs))
print([(p['name'],p['rank'],len(p['priceExamples'])) for p in programs])
# ESM helper is usable by CRA/esbuild and directly testable by Node; avoid fragile JSON import assertions.
helper = '''// Generated from the owner-supplied 2026-11-14 public program routing and Oct-2026 price snapshots.
// Customer-facing program names, display order and dated public price snapshots only.
export const PARTNER_CATALOG = __CATALOG__;
export const PARTNER_PROGRAMS = PARTNER_CATALOG.programs;
export const PARTNER_PRICE_NOTE = PARTNER_CATALOG.priceDisclaimer;

const normalize = value => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const getProgramByName = name => PARTNER_PROGRAMS.find(p => normalize(p.name) === normalize(name)) || null;
export const getProgramById = id => PARTNER_PROGRAMS.find(p => p.id === id) || null;
export function partnerBrandRank(brandId) {
  const rank = PARTNER_PROGRAMS.filter(p => p.featuredInSearch && p.brandId === brandId && p.rank != null).map(p => p.rank);
  return rank.length ? Math.min(...rank) : 1000;
}
export function getProgramForBrand(brandId, technologies = []) {
  const list = PARTNER_PROGRAMS.filter(p => p.brandId === brandId && p.featuredInSearch).sort((a,b)=>a.rank-b.rank);
  if (!list.length) return null;
  const tech = technologies.map(t => String(t || "").toLowerCase());
  if (brandId === "att") return list.find(p => tech.includes("fiber") ? p.id === "att-fiber" : p.id === "att-internet-air") || null;
  if (brandId === "verizon") return list.find(p => tech.includes("fiber") ? p.id === "verizon-fios" : p.id === "verizon-5g-home") || null;
  return list[0];
}
export function getProgramForCandidate(candidate, networks = [], brandId = null) {
  const program = getProgramByName(candidate?.provider);
  if (!program || !program.featuredInSearch) return null;
  // These are explicit program names from the owner's ZIP-candidate source,
  // never a fuzzy interpretation of an unrelated FCC reporting identity.
  const id = String(candidate.provider_id || "");
  const identities = new Set(networks.map(n => String(n.providerId)));
  const attFiosAlias = id === "verizon" && identities.has("0003469442");
  if (id !== brandId && !identities.has(id) && !attFiosAlias) return null;
  const tech = networks.map(n => n.technology);
  if (["t-mobile-fiber","att-fiber","verizon-fios"].includes(program.id) && !tech.includes("fiber")) return null;
  if (["t-mobile-home-internet","att-internet-air","verizon-5g-home"].includes(program.id) && !tech.includes("fixed_wireless")) return null;
  if (["spectrum","xfinity"].includes(program.id) && !tech.some(t => t === "fiber" || t === "cable")) return null;
  if (program.id === "viasat" && !tech.includes("satellite")) return null;
  return program;
}
export function getPublicCheckoutHref(program, candidate) {
  // Handoff is permitted only for the owner's known, tracked Starlink link.
  if (program?.id !== "starlink") return null;
  const url = candidate?.order_href;
  if (!url || url !== program?.checkout?.href) return null;
  try { const parsed = new URL(url); return parsed.protocol === "https:" && parsed.hostname === "starlink.com" ? url : null; } catch { return null; }
}
export function examplePriceSummary(program) {
  const prices = (program?.priceExamples || []).filter(p => Number.isFinite(p.monthlyUsd));
  if (!prices.length) return null;
  return { from: Math.min(...prices.map(p => p.monthlyUsd)), count: prices.length, checked: prices.map(p=>p.checkedOn).sort().at(-1) };
}
'''
(out/'partnerCatalog.mjs').write_text(helper.replace('__CATALOG__', json.dumps(obj,ensure_ascii=False,separators=(',',':')))+'\n')
