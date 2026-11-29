import fs from 'node:fs';
import path from 'node:path';
import {documentPath,sha256,resumeEntry,summarize} from './national-static-lib.mjs';

const api=['speed-measurement','internet-inquiry','location-resolve','order-request'];
const forced=['/','/moving','/lower-bill','/disconnected','/providers','/compare','/research','/technology','/zip/:zip','/internet/:state/:city/:brand','/internet/:state/:city','/internet/:state','/providers/:provider','/compare/:pair','/research/:article'];
/** Preserve all prior API and SSR rules unless the entire static release passed. */
export function routingRules(staticFirst=false){
 const rules=api.map(x=>`/api/${x} /.netlify/functions/${x} 200!`);
 if(staticFirst)rules.push('/ /.netlify/functions/fin-render?path=/ 200');
 else for(const p of forced)rules.push(`${p} /.netlify/functions/fin-render?path=${p} 200!`);
 rules.push('/* /.netlify/functions/fin-render?path=/:splat 200');
 return rules.join('\n')+'\n';
}
/** Verify the complete, current generation ledger without repairing or mutating it. */
export function verifyGeneration(dir,records,mode){
 if(fs.existsSync(path.join(dir,'generation.lock')))throw Error('Generation is still locked');
 const read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
 const marker=read('COMPLETE.json'), inventory=read('inventory.json'), report=read('report.json');
 const digest=sha256(JSON.stringify(records));
 const bytes=fs.readFileSync(path.join(dir,'journal.jsonl'));
 if(marker.identity!==path.basename(dir)||report.identity!==marker.identity||inventory.mode!==mode||report.mode!==mode||marker.routeDigest!==digest||inventory.routeDigest!==digest||report.routeDigest!==digest||marker.journalSha256!==sha256(bytes)||inventory.uniqueRoutes!==records.length||!report.complete||!bytes.toString('utf8').endsWith('\n'))throw Error('Generation identity, mode or ledger mismatch');
 const entries=new Map();for(const line of bytes.toString('utf8').trimEnd().split('\n')){const e=JSON.parse(line);entries.set(e.route,e);}
 const documents=path.join(dir,'documents');
 if(entries.size!==records.length)throw Error('Unexpected journal route count');
 for(const r of records){const e=entries.get(r.route);if(!resumeEntry(r,e,documents)||e.family!==r.family)throw Error('Invalid or incomplete document: '+r.route);if(r.kind==='document'){const f=documentPath(documents,r.route);if(!fs.lstatSync(f).isFile()||!fs.realpathSync(f).startsWith(fs.realpathSync(documents)+path.sep))throw Error('Unsafe generated file: '+r.route);}else if(fs.existsSync(documentPath(documents,r.route)))throw Error('Static file shadows redirect: '+r.route);}
 const summary=summarize(records,entries);if(!summary.complete||marker.documents!==summary.totals.documents||marker.redirects!==summary.totals.redirects||JSON.stringify(report.totals)!==JSON.stringify(summary.totals))throw Error('Completion totals mismatch');
 if(!records.some(r=>r.route==='/'&&r.kind==='document'))throw Error('Home document missing');
 return {documents,summary};
}
/** Cache only content-addressed CRA assets for a year in the browser. All other
 * static resources retain Netlify's deployment-invalidated cache defaults. */
export function hashedAssetHeaders(build){
 const result=[];const root=path.join(build,'static');if(!fs.existsSync(root))return '';
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()&&/\.[a-f0-9]{8,}(?:\.chunk)?\.(?:js|css|woff2?|png|webp|jpg|svg)$/i.test(e.name)){const route='/'+path.relative(build,f).split(path.sep).join('/');if(!/^\/[a-zA-Z0-9_./-]+$/.test(route))throw Error('Unsafe asset path');result.push(route);}}}
 walk(root);return result.sort().map(p=>`${p}\n  Cache-Control: public, max-age=31536000, immutable\n`).join('\n');
}
/** Netlify documents a 54,000-files-per-directory cap and warns about files
 * above 10 MB. Reject an unsuitable artifact before replacing the SSR build. */
export function deploymentFootprint(root,{maxFilesPerDirectory=54000,maxFileBytes=10000000}={}){
 let files=0,bytes=0,largest=0;
 function walk(dir){let direct=0;for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()){const n=fs.statSync(f).size;if(n>maxFileBytes)throw Error('Oversized deploy file: '+f);direct++;files++;bytes+=n;largest=Math.max(largest,n);}else throw Error('Unsupported deploy entry: '+f);}if(direct>maxFilesPerDirectory)throw Error('Too many files in deploy directory: '+dir);}
 walk(root);return {files,bytes,largest};
}
