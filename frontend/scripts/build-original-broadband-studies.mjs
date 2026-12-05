import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=path.join(root,'public/data/markets');
const files=fs.readdirSync(dir).filter(x=>/^\d{3}\.json$/.test(x)).sort(),hash=createHash('sha256'),seen=new Set(),states={};
const lookup=JSON.parse(fs.readFileSync(path.join(root,'public/data/lookup/locations.json'),'utf8')).zips;
const expectedStates=new Map(lookup.map(r=>[r.zip,r.state]));
if(lookup.length!==41730||expectedStates.size!==41730||lookup.some(r=>!/^\d{5}$/.test(r.zip)||! /^[A-Z]{2}$/.test(r.state)))throw Error('Invalid national lookup');
const fields=['all','direct','context','fiber25','fiber50','cable25','cable50','wireless25','wireless50','wired25','wiredWireless25','wirelessOnly25','fiberCable25','fiberCable50','noTerrestrial25','gigEvidence','gigMajority','gigMinority'];
const fresh=()=>Object.fromEntries(fields.map(x=>[x,0]));
for(const f of files){const bytes=fs.readFileSync(path.join(dir,f));hash.update(f+'\0').update(bytes);const shard=JSON.parse(bytes);for(const [zip,r] of Object.entries(shard.markets)){
 if(seen.has(zip)||r.zip!==zip||!/^\d{5}$/.test(zip))throw Error('Invalid ZIP record '+zip);seen.add(zip);if(r.state!==expectedStates.get(zip))throw Error("ZIP jurisdiction mismatch "+zip);const s=states[r.state]??=fresh();s.all++;
 if(r.network_data_status==='CONTEXT_ONLY'){s.context++;continue;}if(!r.state||r.network_data_status!=='DIRECT'||r.source_periods?.length!==1||r.source_periods[0]!=='2025-12-31')throw Error('Unexpected direct source '+zip);s.direct++;
 const max={fiber:0,cable:0,fixed_wireless:0,dsl:0};for(const n of r.networks){if(!Object.hasOwn(max,n.technology))continue;const v=n.reported_footprint_pct;if(!Number.isFinite(v)||v<0||v>100||n.source_period!=='2025-12-31')throw Error('Invalid footprint '+zip);max[n.technology]=Math.max(max[n.technology],v);}
 const f25=max.fiber>=25,c25=max.cable>=25,w25=max.fixed_wireless>=25,wire=f25||c25||max.dsl>=25;
 for(const [k,v] of Object.entries({fiber25:f25,fiber50:max.fiber>=50,cable25:c25,cable50:max.cable>=50,wireless25:w25,wireless50:max.fixed_wireless>=50,wired25:wire,wiredWireless25:wire&&w25,wirelessOnly25:!wire&&w25,fiberCable25:f25&&c25,fiberCable50:max.fiber>=50&&max.cable>=50,noTerrestrial25:!wire&&!w25}))s[k]+=Number(v);
 // Use tier location counts, not extreme reported speed ceilings. This is the largest single provider/technology's share of its own reported locations, never total ZIP coverage.
 const tiers=(r.speed_summary||[]).filter(n=>['fiber','cable'].includes(n.technology)&&Number.isInteger(n.source_reported_locations)&&n.source_reported_locations>0&&Number.isInteger(n.speed_tier_reporting_locations?.['1000'])&&n.speed_tier_reporting_locations['1000']>=0&&n.speed_tier_reporting_locations['1000']<=n.source_reported_locations);
 const positive=tiers.filter(n=>n.speed_tier_reporting_locations['1000']>0);if(positive.length){s.gigEvidence++;if(positive.some(n=>n.speed_tier_reporting_locations['1000']/n.source_reported_locations>=.5))s.gigMajority++;else s.gigMinority++;}
}}
if(files.length!==918||seen.size!==41730||Object.keys(states).length!==55||Object.keys(states).some(st=>!new Set(expectedStates.values()).has(st)))throw Error('Incomplete national source');
const total=fresh();for(const s of Object.values(states))for(const k of fields)total[k]+=s[k];if(total.direct!==32931||total.context!==8799)throw Error('Direct denominator changed');
const out={schema:'fin.original-studies.v1',sourcePeriod:'2025-12-31',sourceRelease:'fin-national-data-v5-20261115',shards:files.length,sourceSha256:hash.digest('hex'),total,states:Object.fromEntries(Object.entries(states).sort())};
const output='// Generated from the 918 raw FCC-derived market shards. Do not edit.\nexport const STUDY_DATA='+JSON.stringify(out)+';\n';
const target=path.join(root,'src/content/originalStudyData.mjs');if(process.argv.includes('--check')){if(fs.readFileSync(target,'utf8')!==output)throw Error('Original study data differs from source');}else fs.writeFileSync(target,output);console.log(JSON.stringify({sourceSha256:out.sourceSha256,shards:out.shards,total},null,2));
