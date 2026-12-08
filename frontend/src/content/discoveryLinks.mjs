/** Curated page-to-page shopping journeys. Only known destinations; never manufacture local routes. */
import {researchShoppingLinks,researchShoppingSources} from './researchShoppingLinks.mjs';
import {COMMERCIAL_LANDINGS} from './commercialLandingPages.mjs';
import {TOOL_PAGES} from './consumerTools.mjs';
import {STUDIES} from './originalBroadbandStudies.mjs';
import {PROVIDER_EXPANSION_PATHS, expansionPage} from './providerExpansion.mjs';
const core={'/':'Home','/find':'Check internet at your address','/explore':'Browse internet by location','/providers':'All internet providers','/compare':'Compare internet providers','/research':'Broadband research','/technology':'Internet connection types','/moving':'Moving to a new home','/lower-bill':'Lower your internet bill','/disconnected':'Need internet now?','/methodology':'How we compare providers'};
const expansion=new Map(PROVIDER_EXPANSION_PATHS.map(p=>[p,expansionPage(p)]));
const labels={...core,...Object.fromEntries(Object.entries(COMMERCIAL_LANDINGS).map(([k,d])=>['/'+k,d.title])),...Object.fromEntries(Object.entries(TOOL_PAGES).map(([p,d])=>[p,d.title])),...Object.fromEntries(Object.entries(STUDIES).map(([p,d])=>[p,d.title])),...Object.fromEntries([...expansion].map(([p,d])=>[p,d.name]))};
const techGuide={fiber:'/fiber-internet',cable:'/cable-internet',fixed_wireless:'/5g-home-internet',satellite:'/satellite-internet'};
const cost='/internet-cost-calculator',speed='/internet-speed-calculator',plans='/internet-plan-comparison',test='/internet-speed-test';
const footprint='/research/broadband-footprint-thresholds',wireless='/research/wireless-alternatives-to-wired-broadband',gigabit='/research/gigabit-tier-reporting-depth';
const routes={
 '/':[plans,cost,speed,test],'/find':[plans,cost,speed,'/explore'],'/explore':[footprint,wireless,'/providers',plans],'/providers':[plans,cost,'/compare'],'/compare':[cost,plans,speed],'/research':[test,speed,plans,'/methodology'],'/technology':[footprint,wireless,gigabit,speed],
 '/cheap-internet':[cost,plans,'/prepaid-internet','/low-income-internet'],'/internet-deals':[cost,plans,'/cheap-internet'],'/best-internet':[plans,cost,'/compare',footprint],'/fiber-internet':['/compare/fiber-vs-cable','/compare/5g-vs-fiber',footprint,gigabit],'/cable-internet':['/compare/fiber-vs-cable','/compare/starlink-vs-cable',footprint,cost],'/5g-home-internet':['/compare/verizon-5g-vs-t-mobile-5g','/compare/5g-vs-fiber',wireless,plans],'/satellite-internet':['/services/starlink-residential','/compare/starlink-vs-fiber','/compare/starlink-vs-cable',cost],'/gigabit-internet':[gigabit,speed,plans],'/fastest-internet':[test,speed,gigabit],'/rural-internet':[wireless,'/satellite-internet','/compare/starlink-vs-fiber'],
 '/internet-for-streaming':[speed,test,plans,'/unlimited-internet'],'/internet-for-gaming':[speed,test,'/compare/fiber-vs-cable','/unlimited-internet'],'/internet-for-remote-work':[speed,test,'/fiber-internet','/unlimited-internet'],'/internet-for-apartments':['/prepaid-internet','/internet-installation',cost],'/internet-installation':['/moving','/internet-for-apartments','/disconnected',cost],'/internet-tv-bundles':[cost,'/internet-for-streaming',plans,'/unlimited-internet'],'/internet-mobile-bundles':[cost,plans,'/internet-deals'],'/no-contract-internet':['/prepaid-internet',cost,plans],'/prepaid-internet':['/services/xfinity-now-internet',cost,'/no-contract-internet'],'/unlimited-internet':['/internet-for-streaming',plans,cost],'/low-income-internet':['/cheap-internet',cost,'/prepaid-internet'],'/moving':['/internet-installation','/internet-for-apartments','/disconnected',cost],'/lower-bill':[cost,plans,'/internet-deals'],'/disconnected':['/internet-installation','/prepaid-internet','/find'],
 [cost]:['/cheap-internet','/internet-deals',plans],[speed]:['/fastest-internet',plans,test],[test]:[speed,'/fastest-internet',plans],[plans]:[cost,speed,'/compare'],[footprint]:['/compare/fiber-vs-cable','/fiber-internet','/cable-internet'],[wireless]:['/5g-home-internet','/compare/5g-vs-fiber','/rural-internet'],[gigabit]:['/gigabit-internet','/fiber-internet',speed]
};
export function discoveryLinks(path){
 const p=String(path||'').replace(/\/+$/,'')||'/',d=expansion.get(p);let targets=routes[p]||[];
 if(d?.kind==='brand')targets=['/providers',...new Set((d.technologyReported||[]).map(t=>techGuide[t]).filter(Boolean)),cost,plans];
 if(d?.kind==='service')targets=[techGuide[d.tech],...PROVIDER_EXPANSION_PATHS.filter(q=>{const c=expansion.get(q);return c?.kind==='comparison'&&[c.left.path,c.right.path].includes(p);}),cost,plans];
 if(d?.kind==='comparison')targets=[...new Set([techGuide[d.left.tech],techGuide[d.right.tech]]),cost,speed,plans];
 // Link regional providers from genuinely relevant national technology guides
 // and each expanded provider from peers with a shared reported technology.
 const guideTech=Object.keys(techGuide).find(t=>techGuide[t]===p);
 const related=guideTech?[...expansion].filter(([,x])=>x.kind==='brand'&&x.ready&&x.technologyReported?.includes(guideTech)).map(([q])=>q):d?.kind==='brand'?[...expansion].filter(([q,x])=>q!==p&&x.kind==='brand'&&x.ready&&x.technologyReported?.some(t=>d.technologyReported?.includes(t))).map(([q])=>q):[];
 if(p==='/fiber-internet'||p==='/gigabit-internet')related.push('/providers/gonetspeed'); // official residential fiber service; no price inferred
 const contextual=researchShoppingLinks(p);const combined=[...contextual.map(([to])=>to),...targets];const contextualLabels=new Map(contextual);
 return [...new Set([...combined,...related])].filter(q=>q&&q!==p&&(labels[q]||contextualLabels.has(q))&&(!expansion.has(q)||expansion.get(q).ready||q==='/providers/gonetspeed')).slice(0,related.length?combined.length+related.length:6).map(to=>({to,label:contextualLabels.get(to)||labels[to]}));
}
export const DISCOVERY_SOURCE_PATHS=Object.freeze([...new Set([...Object.keys(routes),...researchShoppingSources,...PROVIDER_EXPANSION_PATHS])]);
