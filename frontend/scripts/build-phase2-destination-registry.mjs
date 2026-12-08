/** Read-only authoritative destination registry for the locked production inventory.
 * Registry describes intended publication, not Google indexing or observed HTTP status.
 * ZIP lookup data and historical migration candidates are never promoted by this audit.
 */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {productionPublicationPlan} from './production-publication-plan.mjs';
import {canonicalPath} from '../src/seo/publicationPolicy.mjs';
import {canonicalLocalParent} from '../src/seo/localParentAliases.mjs';
import {VERIFIED_GEOGRAPHIC_ALTERNATES} from '../src/seo/verifiedGeographicAlternates.mjs';
import {COMMERCIAL_LANDINGS} from '../src/content/commercialLandingPages.mjs';
import {LOCAL_TOPICS} from '../src/content/localShoppingSeo.mjs';
import {expansionPage} from '../src/content/providerExpansion.mjs';
const root=path.resolve(import.meta.dirname,'..'),data=path.join(root,'public/data');
const read=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const plan=productionPublicationPlan(root),allowed=new Set(plan.candidatePaths),family=new Map(),errors=[],review=[];
const entries=[],intentOwners=new Map(),keywordOwners=new Map();
const addKeyword=(term,route)=>{const key=String(term||'').toLowerCase().trim().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ');if(!key)return;const group=keywordOwners.get(key)||new Set();group.add(route);keywordOwners.set(key,group);};
for(const [f,paths] of Object.entries(plan.familyPaths))for(const p of paths){if(family.has(p))errors.push('Duplicate family: '+p);family.set(p,f);}
for(const p of plan.candidatePaths){
 const f=family.get(p),parts=p.split('/').filter(Boolean),[a,b,c,d,e]=parts;
 if(!f||canonicalPath(p)!==p)errors.push('Invalid canonical membership: '+p);
 let scope='national',intent=f||'unknown',key=p,parent=null,secondary=[],state=null,city=null,brand=null,topic=null;
 if(f==='city'){state=b;city=c;scope='city';intent='local_provider_shopping';key='city:'+b+':'+c;parent='/internet/'+b;}
 else if(f==='neighborhood'){state=b;city=c;scope='neighborhood';intent='neighborhood_network_and_shopping';key='area:'+b+':'+c+':'+e;parent=canonicalLocalParent('/internet/'+b+'/'+c);}
 else if(f==='provider_city'){state=b;city=c;brand=d;scope='city';intent='specific_provider_local_availability';key='provider-city:'+b+':'+c+':'+d;parent='/internet/'+b+'/'+c;secondary=['/providers/'+d,'/providers/'+d+'/'+b].filter(x=>allowed.has(x));}
 else if(f==='provider_state'){brand=b;state=c;scope='state';intent='specific_provider_state_coverage';key='provider-state:'+b+':'+c;parent='/providers/'+b;secondary=['/internet/'+c].filter(x=>allowed.has(x));}
 else if(f==='provider'||f==='provider_expansion'){brand=b;intent='provider_overview';key='provider:'+b;parent='/providers';}
 else if(f==='local_guide'){state=b;city=c;topic=d;scope='city';intent='local_'+d;key='city-topic:'+b+':'+c+':'+d;parent='/internet/'+b+'/'+c;if(!LOCAL_TOPICS[d])errors.push('Unknown local topic: '+p);secondary=['/'+d].filter(x=>allowed.has(x));}
 else if(f==='zip'){scope='zip';intent='distinct_postal_report';key='zip:'+b;parent=null;}
 else if(f==='commercial'){intent='national_shopping_topic';topic=a;key='national-topic:'+a;const item=COMMERCIAL_LANDINGS[a];if(!item)errors.push('Missing commercial metadata: '+p);for(const term of item?.intentTerms||[])addKeyword(term,p);}
 else if(f==='service'){const item=expansionPage(p);brand=item?.brand||null;intent='specific_service_product';key='service:'+b;parent=brand&&allowed.has('/providers/'+brand)?'/providers/'+brand:'/providers';}
 else if(f==='comparison'||f==='product_comparison'){intent='comparison';const pair=String(b||'').split('-vs-');key=pair.length===2?'comparison:'+pair.sort().join(':'):'comparison:'+b;parent='/compare';}
 else if(f==='original_study'||a==='research'&&b){intent='research';key='research:'+b;parent='/research';}
 else if(f==='tools'){intent='interactive_tool';key='tool:'+a;}
 else if(a==='internet'&&b&&!c){state=b;scope='state';intent='state_location_directory';key='state:'+b;parent='/explore';}
 else if(p==='/find'){intent='address_lookup';}
 else if(p==='/explore'){intent='national_location_directory';}
 if(parent&&!allowed.has(parent)){review.push({route:p,issue:'parent_not_in_canonical_inventory',parent});parent=null;}
 const owners=intentOwners.get(key)||[];owners.push(p);intentOwners.set(key,owners);
 entries.push({route:p,family:f,scope,intent,intentKey:key,parent,secondary,state,city,brand,topic,publication:'canonical',customerAccessible:true});
}
const byRoute=new Map(entries.map(x=>[x.route,x]));
const lookup=[],seenZips=new Set(),zipRoles={},decisionDir=path.join(data,'national-city-first/zip-route-decisions');
for(const name of fs.readdirSync(decisionDir).filter(n=>/^\d{3}\.json$/.test(n)).sort()){
 const doc=JSON.parse(fs.readFileSync(path.join(decisionDir,name),'utf8'));
 if(doc.schema!=='fin-national-zip-dispositions-v1'||doc.prefix!==name.slice(0,3)){errors.push('Bad ZIP decision shard: '+name);continue;}
 for(const [zip,r] of Object.entries(doc.decisions||{})){
  if(!/^\d{5}$/.test(zip)||!zip.startsWith(doc.prefix)||seenZips.has(zip)){errors.push('Invalid or duplicate ZIP: '+zip);continue;}
  seenZips.add(zip);const route='/zip/'+zip,isCanonical=allowed.has(route);
  const candidate=r.plannedCanonicalTarget||r.phase4ContentDisposition?.primaryCityOrZip||r.cityHub||null;
  const parent=[r.cityHub,candidate].find(x=>x&&family.get(x)==='city')||null;
  const preferred=candidate&&allowed.has(candidate)&&candidate!==route?candidate:null;
  const role=isCanonical?'standalone_canonical':'lookup_only';zipRoles[role]=(zipRoles[role]||0)+1;
  if(isCanonical&&byRoute.has(route))byRoute.get(route).parent=parent;
  lookup.push({zip,route,role,parent,relatedCanonical:preferred,sourceRole:r.seoRole||null,customerLookupPreserved:true,redirectAuthorized:false});
 }
}
const aliases=[],lockedGeographicOverlaps=[];
const addAlias=(source,target,basis)=>{
 if(source!==target&&allowed.has(source)&&allowed.has(target)&&basis==='verified_geographic_alternate'){
  const row={route:source,preferredRoute:target,issue:'locked_duplicate_geographic_identity',basis,publication:'both_retained',redirectAuthorized:false};
  lockedGeographicOverlaps.push(row);
  Object.assign(byRoute.get(source),{geographicIdentityRole:'historical_alternate',preferredResearchRoute:target});
  const preferred=byRoute.get(target);preferred.geographicIdentityRole='preferred_research_destination';(preferred.historicalAlternates??=[]).push(source);
  return;
 }
 if(source===target||allowed.has(source)||!allowed.has(target)){review.push({route:source,target,issue:'alias_not_safe_for_canonical_link',basis});return;}
 aliases.push({source,target,basis,redirectAuthorized:false});
};
for(const [s,t] of Object.entries(VERIFIED_GEOGRAPHIC_ALTERNATES))addAlias(s,t,'verified_geographic_alternate');
for(const file of ['independent-town-route-map.json','reconciled-town-directory-links.json'])for(const [s,t] of Object.entries(JSON.parse(fs.readFileSync(path.join(root,'src/seo',file),'utf8'))))addAlias(s,t,file);
const intentCollisions=[...intentOwners].filter(([,routes])=>routes.length>1).map(([intentKey,routes])=>({intentKey,routes}));
const sharedKeywords=[...keywordOwners].filter(([,routes])=>routes.size>1).map(([term,routes])=>({term,routes:[...routes].sort()}));
if(sharedKeywords.length)errors.push('National primary keyword ownership conflict');
if(lockedGeographicOverlaps.length!==Object.keys(VERIFIED_GEOGRAPHIC_ALTERNATES).length)errors.push('Verified geographic overlap cohort changed');
if(review.length)errors.push('Unexpected destination registry structural review');
if(allowed.size!==55973||entries.length!==allowed.size||family.size!==allowed.size)errors.push('Canonical inventory mismatch');
if(seenZips.size!==41730||zipRoles.standalone_canonical!==3645)errors.push('ZIP inventory mismatch');
if(entries.some(x=>x.family==='zip'&&!seenZips.has(x.route.slice(5))))errors.push('Canonical ZIP missing lookup identity');
const aliasMap=new Map();for(const x of aliases){if(aliasMap.has(x.source)&&aliasMap.get(x.source)!==x.target)errors.push('Conflicting verified alias '+x.source);aliasMap.set(x.source,x.target);}
const summary={schema:'fin.authoritative-destination-registry.v1',scope:'intended production publication and source-backed relationships, not live HTTP or Google indexing',canonicalTotal:entries.length,canonicalHash:createHash('sha256').update(plan.candidatePaths.join('\n')+'\n').digest('hex'),families:Object.fromEntries(Object.entries(plan.familyPaths).map(([f,v])=>[f,v.length])),zipLookupTotal:seenZips.size,zipRoles,verifiedAliasSources:aliasMap.size,exactIntentKeyCollisions:intentCollisions.length,sharedNationalKeywordTerms:sharedKeywords.length,lockedGeographicOverlaps:lockedGeographicOverlaps.length,structuralReview:review.length,errors};
const out=process.env.FIN_DESTINATION_REGISTRY_DIR||path.join(root,'reports/destination-registry');fs.mkdirSync(out,{recursive:true});
for(const [name,value] of Object.entries({summary,canonical:entries,zipLookup:lookup,aliases,intentCollisions,sharedKeywords,lockedGeographicOverlaps,structuralReview:review}))fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n');
console.log('PHASE2_DESTINATION_REGISTRY '+JSON.stringify(summary));
console.log('PHASE2_INTENT_REVIEW '+JSON.stringify({intentCollisions,sharedKeywords,lockedGeographicOverlaps,structuralReviewSample:review.slice(0,20)}));
if(errors.length)process.exitCode=1;
