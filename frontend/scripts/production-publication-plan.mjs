/** Build the complete production route list from existing national source records.
 * Historical editorial classifications are retained for research, not used as
 * an indexability gate. Never invent routes from a ZIP pattern or publish
 * context-only lookup records as independent direct-evidence markets.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {canonicalPath} from '../src/seo/publicationPolicy.mjs';
const digest=paths=>createHash('sha256').update(paths.join('\n')+'\n').digest('hex');
export function productionPublicationPlan(frontendRoot){
 const data=path.join(frontendRoot,'public','data');
 const read=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
 const base=expansionPublicationPlan(read('seo/locked-city-first-manifest.json'));
 const known=new Set(read('lookup/locations.json').zips.map(r=>String(r.zip)));
 const shardNames=fs.readdirSync(path.join(data,'markets')).filter(x=>/^\d{3}\.json$/.test(x)).sort();
 if(known.size!==41730||shardNames.length!==918)throw Error('Incomplete national ZIP source');
 const seen=new Set(),direct=new Set(),counts={},canonicalAlternates=[];
 for(const file of shardNames){
  const shard=read('markets/'+file);
  if(shard.prefix!==file.slice(0,3)||!shard.markets)throw Error('Invalid market shard '+file);
  for(const [zip,record] of Object.entries(shard.markets)){
   if(!/^\d{5}$/.test(zip)||!zip.startsWith(shard.prefix)||!known.has(zip)||seen.has(zip))throw Error('Invalid or duplicate market ZIP '+zip);
   seen.add(zip);
   const status=record.network_data_status||'NONE';counts[status]=(counts[status]||0)+1;
   if(status!=='DIRECT'||!Array.isArray(record.networks)||!record.networks.length)continue;
   const route='/zip/'+zip;
   if(record.seo?.canonical_path&&record.seo.canonical_path!==route){canonicalAlternates.push({route,canonical:record.seo.canonical_path});continue;}
   if(canonicalPath(route)!==route)throw Error('Invalid ZIP route '+route);
   direct.add(route);
  }
 }
 if(seen.size!==known.size)throw Error('Market ZIP inventory mismatch');
 const retained=new Set(base.candidatePaths);
 const added=[...direct].filter(p=>!retained.has(p)).sort();
 const paths=[...base.candidatePaths,...added].sort();
 if(new Set(paths).size!==paths.length)throw Error('Duplicate public routes');
 return {...base,candidatePaths:paths,candidateTotal:paths.length,candidateSha256:digest(paths),
  familyPaths:{...base.familyPaths,zip:[...base.familyPaths.zip,...added].sort()},
  sourceZipInventory:{total:seen.size,statusCounts:counts,directSelfCanonical:direct.size,additionalDirect:added.length,canonicalAlternates}};
}
