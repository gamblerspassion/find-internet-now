#!/usr/bin/env python3
"""Non-destructive build-input package. The master remains the full research/QA source.
Never removes public assets or rewrites source. Not a production build or a full QA archive.
"""
import argparse,hashlib,json,pathlib,subprocess,os
ROOT=pathlib.Path(__file__).resolve().parents[1]
PREFIX=('frontend/src/','frontend/public/','frontend/scripts/','frontend/plugins/','frontend/workers/','netlify/','backend/')
TOP={'package.json','package-lock.json','netlify.toml','README.md','frontend/package.json','frontend/package-lock.json','frontend/.nvmrc','frontend/.env.example','frontend/.eslintignore','frontend/.gitignore','frontend/craco.config.js','frontend/postcss.config.js','frontend/tailwind.config.js','frontend/tsconfig.json','frontend/components.json'}
def inventory():
 rows=[]; excluded=[]
 for f in sorted(ROOT.rglob('*')):
  if not f.is_file():continue
  p=f.relative_to(ROOT).as_posix()
  if 'node_modules' in f.parts or '__pycache__' in f.parts or p.startswith('frontend/build/') or p.startswith('frontend/.data-during-build-'):continue
  if p in TOP or p.startswith(PREFIX):rows.append({'path':p,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
  else:excluded.append({'path':p,'bytes':f.stat().st_size})
 return {'schema':'fin.active-build-inputs.v1','scope':'Build inputs only; complete public data/assets retained, historical QA and raw inputs remain in master. Not compiled or deployment-verified.','includedFiles':len(rows),'includedBytes':sum(x['bytes'] for x in rows),'excludedFiles':len(excluded),'excludedBytes':sum(x['bytes'] for x in excluded),'files':rows,'masterOnly':excluded}
def main():
 p=argparse.ArgumentParser();p.add_argument('--manifest',type=pathlib.Path,required=True);p.add_argument('--archive',type=pathlib.Path);a=p.parse_args();m=inventory();a.manifest.write_text(json.dumps(m,separators=(',',':'))+'\n')
 if a.archive:
  if a.archive.resolve().is_relative_to(ROOT):raise SystemExit('Archive must be outside the source tree')
  subprocess.run(['tar','--zstd','-cf',str(a.archive.resolve()),'-C',str(ROOT),'--null','-T','-'],input=b''.join(x['path'].encode()+b'\0' for x in m['files']),check=True,env={**os.environ,'ZSTD_CLEVEL':'9'})
  listed=subprocess.check_output(['tar','--zstd','-tf',str(a.archive.resolve())],text=True).splitlines();assert set(listed)=={x['path'] for x in m['files']} and len(listed)==len(m['files'])
 print(json.dumps({k:v for k,v in m.items() if k not in ('files','masterOnly')},indent=2))
if __name__=='__main__':main()
