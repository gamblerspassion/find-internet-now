import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {cohortSeoSignals} from './seo-quality-audit.mjs';
const dir=process.argv[2],out=process.argv[3],expected=54238,shards=12;
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const files=walk(dir).filter(p=>/shard-\d+\.json$/.test(p));
const reports=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8'))),rows=reports.flatMap(r=>r.results||[]),routes=rows.map(r=>r.route).sort(),unique=new Set(routes);
const digest=createHash('sha256').update(routes.join('\n')+'\n').digest('hex');
const complete=digest==='b7e0af1c99cd5b4a83514328dfe6a51ca30d38f8dbfb25a9d87ada19be57b1eb'&&reports.length===shards&&new Set(reports.map(r=>r.shard)).size===shards&&rows.length===expected&&unique.size===expected&&reports.every(r=>r.totalExpected===expected&&r.expectedHash===digest&&r.invalidRouteNotFound);
const passed=rows.filter(r=>r.ok),quality=cohortSeoSignals(passed),links=new Map();
for(const r of reports)for(const f of r.linkDestinations.failures){const old=links.get(f.path);if(old){old.count+=f.count;old.examples=[...new Set([...old.examples,...f.examples])].slice(0,5);}else links.set(f.path,f);}
const summary={expected,shardsExpected:shards,shardsCompleted:reports.length,uniqueRoutes:unique.size,complete,passed:passed.length,renderFailures:rows.filter(r=>!r.ok).length,globalQualityCounts:Object.fromEntries(Object.entries(quality).map(([k,v])=>[k,v.length])),uniqueBrokenDestinations:links.size,sourceHash:digest,approvedForPublication:false};
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'national-phase1-summary.json'),JSON.stringify(summary,null,2));
fs.writeFileSync(path.join(out,'national-phase1-defects.json'),JSON.stringify({renderFailures:rows.filter(r=>!r.ok),quality,brokenDestinations:[...links.values()]},null,2));
console.log('PHASE1_SUMMARY',JSON.stringify(summary));
console.log('FIRST_RENDER_FAILURES',JSON.stringify(rows.filter(r=>!r.ok).slice(0,15)));
console.log('FIRST_QUALITY_DEFECTS',JSON.stringify(Object.fromEntries(Object.entries(quality).map(([k,v])=>[k,v.slice(0,5)]))));
console.log('FIRST_BROKEN_DESTINATIONS',JSON.stringify([...links.values()].slice(0,15)));
if(!complete||summary.renderFailures||links.size||Object.values(quality).some(v=>v.length))process.exitCode=1;
