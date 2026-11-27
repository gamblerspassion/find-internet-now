import fs from 'node:fs';import path from 'node:path';
import {mappedAreaShoppingRows} from '../../src/content/mappedAreaShoppingResearch.mjs';
import {isNamedLocalityLabel} from '../../src/content/namedLocalityLabel.mjs';
import {visibleAreaPeer} from '../../src/content/namedAreaNetworkDecision.mjs';
const D='public/data',E='release-evidence/phase5-final-content';const cache=new Map();
const read=p=>{if(!cache.has(p))cache.set(p,fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{});return cache.get(p);};
const plan=read(`${D}/seo/locked-city-first-manifest.json`),allowed=new Set(plan.familyPaths.neighborhood),eligible=new Set(plan.sourceReviewEligiblePaths),groups=new Map(),rows=[],invalid=[],counts={mappedPages:0,mappedMultiZipPages:0,mappedPagesWithNetwork:0,mappedNetworkRows:0,visiblePeerPages:0,withoutPeerWithMappedNetwork:0,sourceNetworkMismatches:0,invalidLabels:0,invalidInSourceReview:0};
for(const url of allowed){const [,,s,c,,a]=url.split('/'),key=`${s.toUpperCase()}/${c}.json`,entry=read(`${D}/phase3-neighborhoods/by-city/${key}`).areas[a],original=read(`${D}/named-local-areas/by-city/${key}`).areas?.[a]||entry.draft,r=entry.research;
 const named=isNamedLocalityLabel(original.name),peer=!!visibleAreaPeer(r.phase5PeerComparison),mapped=mappedAreaShoppingRows(r),network=mapped.filter(z=>Object.keys(z.technologies).length);
 if(!named){invalid.push([url,original.name,original.parentCityUrl,eligible.has(url)?'ERROR':'PRESERVED_LOOKUP_NOT_NAMED_SEO']);counts.invalidLabels++;if(eligible.has(url))counts.invalidInSourceReview++;}
 if(peer)counts.visiblePeerPages++;if(mapped.length)counts.mappedPages++;if(mapped.length>1)counts.mappedMultiZipPages++;if(network.length)counts.mappedPagesWithNetwork++;if(!peer&&network.length)counts.withoutPeerWithMappedNetwork++;
 for(const z of network){const m=read(`${D}/markets/${z.zip.slice(0,3)}.json`).markets?.[z.zip];for(const [tech,n] of Object.entries(z.technologies)){counts.mappedNetworkRows++;if(!m?.networks?.some(x=>x.technology===tech&&x.reporter===n.reporter&&x.source_period===z.period&&Math.abs(x.reported_footprint_pct-n.footprintPct)<0.0051)){counts.sourceNetworkMismatches++;}}}
 const context=JSON.stringify((r.profiles||[]).map(p=>p.zip).sort());const k=`${s}/${c}:${context}`;const g=groups.get(k)||[];g.push(url);groups.set(k,g);
 rows.push([url,original.name,named?'NAMED_LOCALITY':'GIS_ID_ONLY',eligible.has(url)?'SOURCE_REVIEW':'HOLD',r.scope,mapped.length,network.length,peer?'YES':'NO',context]);
}
counts.sharedZipContextGroups=[...groups.values()].filter(x=>x.length>1).length;counts.pagesSharingZipContext=[...groups.values()].filter(x=>x.length>1).reduce((n,g)=>n+g.length,0);counts.total=allowed.size;counts.inventory=plan.candidateTotal;
const csv=rr=>rr.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
fs.writeFileSync(`${E}/NEIGHBORHOOD_CONTENT_RECONCILIATION.csv`,csv([['route','name','name_status','source_review','scope','mapped_zips','mapped_zips_with_network','named_peer_comparison','shared_zip_context'],...rows]));fs.writeFileSync(`${E}/UNNAMED_GIS_RECORDS.csv`,csv([['route','raw_label','parent_city','decision'],...invalid]));fs.writeFileSync(`${E}/MAPPED_AREA_RESEARCH_QA.json`,JSON.stringify(counts,null,2)+'\n');console.log(counts);if(counts.invalidInSourceReview||counts.sourceNetworkMismatches)process.exitCode=1;
