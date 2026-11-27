import {isNamedLocalityLabel} from '../../src/content/namedLocalityLabel.mjs';
import fs from 'node:fs';import path from 'node:path';
import {neighborhoodAnchor,comparableAreaRows,areaPairContrast,selectAreaPeer,visibleAreaPeer} from '../../src/content/namedAreaNetworkDecision.mjs';
const root=path.resolve(import.meta.dirname,'../..'),D=path.join(root,'public/data'),E=path.join(root,'release-evidence/phase5-final-content');fs.mkdirSync(E,{recursive:true});
const read=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):{};
const plan=read(path.join(D,'seo/locked-city-first-manifest.json'));const allowed=new Set(plan.familyPaths.neighborhood);
const rows=new Map();for(const file of fs.readdirSync(path.join(D,'markets'))){if(!file.endsWith('.json'))continue;for(const m of Object.values(read(path.join(D,'markets',file)).markets||{})){const rr=comparableAreaRows(m);if(rr.length)rows.set(m.zip,rr);}}
const audit=[],changed=[],counts={};const add=k=>counts[k]=(counts[k]||0)+1;
for(const state of fs.readdirSync(path.join(D,'phase3-neighborhoods/by-city'))){const dir=path.join(D,'phase3-neighborhoods/by-city',state);if(!fs.statSync(dir).isDirectory())continue;for(const file of fs.readdirSync(dir)){if(!file.endsWith('.json'))continue;
 const f=path.join(dir,file),doc=read(f),base=`/internet/${state.toLowerCase()}/${doc.citySlug}/areas/`,old=read(path.join(D,'named-local-areas/by-city',state,file)).areas||{},anchors=[];
 for(const [slug,v] of Object.entries(doc.areas||{})){const route=base+slug;if(!allowed.has(route))continue;const a=old[slug]||v.draft||{},anchor=neighborhoodAnchor(a,v.research);if(anchor&&isNamedLocalityLabel(a.name))anchors.push({...anchor,slug,route,name:a.name});}
 const byZip=new Map();for(const a of anchors){const prev=byZip.get(a.zip);if(!prev||a.basis==='LARGEST_MAPPED_INTERSECTION'&&prev.basis!=='LARGEST_MAPPED_INTERSECTION'||a.basis===prev.basis&&(a.sharePct||0)>(prev.sharePct||0))byZip.set(a.zip,a);}
 const pairs=new Map();const get=(a,b)=>{const k=[a,b].sort().join(':');if(!pairs.has(k))pairs.set(k,areaPairContrast(a,b,rows));return pairs.get(k);};const peerList=[...byZip.values()],anchorBySlug=new Map(anchors.map(a=>[a.slug,a]));let dirty=false;
 for(const [slug,v] of Object.entries(doc.areas||{})){const route=base+slug;if(!allowed.has(route))continue;const a=anchorBySlug.get(slug),previous=v.research.phase5PeerComparison;const keep=previous&&visibleAreaPeer(previous);const best=keep?null:selectAreaPeer(a,peerList,get);const result=keep?previous:best?{schema:'fin-named-area-peer-comparison-v1',...best}:null;
  if(previous&&!keep){v.research.phase5PriorPeerComparison=previous;delete v.research.phase5PeerComparison;dirty=true;add('INVALID_LABEL_COMPARISON_RETAINED_IN_SOURCE');}
  if(result&&!keep){add('NEW_VALID_PEER_COMPARISON');}
  if(result){if(!keep){v.research.phase5PeerComparison=result;dirty=true;}add('MEASURED_NAMED_AREA_COMPARISON');}else add(a?'NO_COMPARABLE_DISTINCT_ZIP_PEER':'NO_CORROBORATED_ANCHOR');
  audit.push([route,result?'MEASURED_NAMED_AREA_COMPARISON':a?'NO_COMPARABLE_DISTINCT_ZIP_PEER':'NO_CORROBORATED_ANCHOR',a?.zip,a?.basis,result?.peer.route,result?.peer.zip,result?.contrast.reporter,result?.contrast.gapPct]);
 }
 if(dirty){fs.writeFileSync(f,JSON.stringify(doc)+'\n');changed.push(path.relative(root,f));}
}}
if(audit.length!==allowed.size)throw Error(`Inventory mismatch ${audit.length}/${allowed.size}`);
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';fs.writeFileSync(path.join(E,'NAMED_AREA_COMPARISON_REGISTER.csv'),csv([['route','status','anchor_zip','anchor_basis','peer_route','peer_zip','operator','gap_pp'],...audit]));fs.writeFileSync(path.join(E,'changed-data-files.txt'),changed.join('\n')+'\n');const qa={plannedNeighborhoods:allowed.size,...counts,changedShards:changed.length,inventoryChanged:false};fs.writeFileSync(path.join(E,'QA.json'),JSON.stringify(qa,null,2)+'\n');console.log(qa);
