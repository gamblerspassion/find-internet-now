/** Source graph contract, not a rendered crawl. The locked inventory is immutable. */
import fs from 'node:fs';
import {discoveryLinks,DISCOVERY_SOURCE_PATHS} from '../src/content/discoveryLinks.mjs';
import {PRIMARY_NAV} from '../src/content/primaryNavigation.mjs';
import {canonicalLocalParent} from '../src/seo/localParentAliases.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'));
const base=read('seo/locked-city-first-manifest.json'),plan=expansionPublicationPlan(base),paths=new Set(plan.candidatePaths),errors=[];
// /explore and the two state overviews are intentionally available for navigation,
// but not added to the source-reviewed publication inventory.
const navigableOnly=new Set(['/explore']);
for(const file of fs.readdirSync(new URL('../public/data/overviews/states/',import.meta.url)).filter(x=>/^[A-Z]{2}\.json$/.test(x))){const p='/internet/'+file.slice(0,2).toLowerCase();if(!paths.has(p))navigableOnly.add(p);}
const exists=p=>paths.has(p)||navigableOnly.has(p);
const links=[];for(const p of DISCOVERY_SOURCE_PATHS){if(!exists(p))errors.push('Unknown discovery source '+p);for(const l of discoveryLinks(p)){if(!exists(l.to)||!validPublicPagePath(l.to)||p===l.to||!l.label.trim())errors.push('Invalid related link '+p+' -> '+l.to);links.push({from:p,to:l.to,label:l.label});}}
const nav=PRIMARY_NAV.flatMap(g=>g.links);for(const l of nav)if(!exists(l.to)||!validPublicPagePath(l.to))errors.push('Invalid primary navigation '+l.to);
const parentCounts={},navigationOnlyParents={};
for(const family of ['city','neighborhood','provider_city','provider_state','local_guide'])for(const p of plan.familyPaths[family]){
 const parent=family==='neighborhood'?canonicalLocalParent(p.split('/areas/')[0]):family==='local_guide'?p.replace('/local-guides/','/internet/').split('/').slice(0,4).join('/'):p.split('/').slice(0,-1).join('/');
 parentCounts[family]=(parentCounts[family]||0)+1;if(!exists(parent))errors.push('Missing parent '+p+' -> '+parent);else if(navigableOnly.has(parent))navigationOnlyParents[parent]=(navigationOnlyParents[parent]||0)+1;
}
const targetSet=new Set([...links.map(x=>x.to),...nav.map(x=>x.to)]),held=new Set(plan.expansionHeldPaths);
for(const p of targetSet)if(held.has(p))errors.push('New discovery link to held expansion '+p);
const report={scope:'Source navigation and canonical parent relationships; not browser HTML, link placement or indexing',lockedRoutes:base.candidateTotal,candidateRoutes:plan.candidateTotal,contextualSourcePages:DISCOVERY_SOURCE_PATHS.length,contextualEdges:links.length,uniqueContextualDestinations:new Set(links.map(x=>x.to)).size,primaryNavDestinations:new Set(nav.map(x=>x.to)).size,parentCounts,navigationOnlyParents,navigableOnly:[...navigableOnly].sort(),errors,links};
if(process.argv.includes('--summary'))delete report.links;
console.log(JSON.stringify(report,null,2));if(errors.length)process.exitCode=1;
