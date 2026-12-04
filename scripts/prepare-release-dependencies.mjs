#!/usr/bin/env node
// Reproducible dependency preparation. Never deploy or authorize indexing.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
if(args.some(x=>!['--resolve-locks','--verify'].includes(x)))throw Error('Usage: node scripts/prepare-release-dependencies.mjs [--resolve-locks] [--verify]');
const resolve=args.includes('--resolve-locks'), verify=args.includes('--verify');
function run(cwd,argv,capture=false){
 const r=spawnSync('npm',argv,{cwd,encoding:'utf8',stdio:capture?'pipe':'inherit'});
 if(r.error||r.status!==0)throw Error('npm '+argv[0]+' failed in '+path.relative(root,cwd)+': '+(r.error?.message||r.stderr||r.status));
 return r.stdout?.trim();
}
if(process.versions.node!=='22.16.0'||run(root,['--version'],true)!=='10.9.2')throw Error('Use the repository-pinned Node 22.16.0 and npm 10.9.2.');
const dirs=[root,path.join(root,'frontend')];
for(const dir of dirs){
 const p=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'));
 if(p.packageManager!=='npm@10.9.2')throw Error('Unexpected package manager: '+dir);
 const lock=path.join(dir,'package-lock.json');
 if(!fs.existsSync(lock)&&resolve)run(dir,['install','--package-lock-only','--ignore-scripts','--legacy-peer-deps','--no-audit','--no-fund']);
 if(!fs.existsSync(lock))throw Error('Missing package-lock.json in '+dir+'; resolve in a network-enabled environment.');
 const l=JSON.parse(fs.readFileSync(lock,'utf8'));
 if(l.lockfileVersion!==3||!l.packages?.['']||l.packages[''].name!==p.name)throw Error('Invalid lockfile: '+lock);
 for(const field of ['dependencies','devDependencies','optionalDependencies']){
  const actual=l.packages[''][field]||{}, expected=p[field]||{};
  if(Object.keys(actual).length!==Object.keys(expected).length||Object.entries(expected).some(([k,v])=>actual[k]!==v))throw Error('Lockfile declaration mismatch: '+lock+' '+field);
 }
 if(verify)run(dir,['ci','--legacy-peer-deps','--no-audit','--no-fund']);
}
if(verify){
 run(root,['test']);run(path.join(root,'frontend'),['test']);run(path.join(root,'frontend'),['run','audit:national']);
}
console.log(verify?'Dependency installation, source regressions and national data audit passed.':'Dependency declarations and lockfiles verified. No deployment performed.');
