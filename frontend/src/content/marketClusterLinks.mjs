/** Reuse the audited city/guide cohort and existing demand priorities.
 * No new routes or claims about address-level availability.
 */
import {KEYWORD_MARKETS,keywordMarket} from './keywordMarketPriorities.mjs';
import {LOCAL_GUIDE_MARKETS,LOCAL_TOPICS,localGuidePath} from './localShoppingSeo.mjs';
const names={'nv/las-vegas':'Las Vegas','tx/houston':'Houston','tx/dallas':'Dallas','tx/san-antonio':'San Antonio','ca/los-angeles':'Los Angeles','co/denver':'Denver','fl/jacksonville':'Jacksonville','wa/seattle':'Seattle','tx/austin':'Austin','pa/philadelphia':'Philadelphia','nc/charlotte':'Charlotte','ca/san-diego':'San Diego','il/chicago':'Chicago','ca/san-francisco':'San Francisco','ga/atlanta':'Atlanta','oh/columbus':'Columbus','ny/new-york':'New York','id/boise':'Boise','or/portland':'Portland','az/phoenix':'Phoenix','ne/omaha':'Omaha','nm/albuquerque':'Albuquerque','fl/miami':'Miami','az/tucson':'Tucson','co/colorado-springs':'Colorado Springs'};
const rank=(route)=>KEYWORD_MARKETS[route]?.rank??10000;
const cityLabel=route=>(names[route]||route.split('/')[1].split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' '))+' , '+route.split('/')[0].toUpperCase();
const label=route=>cityLabel(route).replace(' ,',',');
export function priorityCityLinks(isAllowed,limit=12){
 return Object.keys(names).filter(r=>isAllowed('/internet/'+r)).sort((a,b)=>rank(a)-rank(b)).slice(0,limit).map(r=>({to:'/internet/'+r,label:label(r)}));
}
export function nationalLocalGuideLinks(topic,isAllowed){
 if(!LOCAL_TOPICS[topic])return [];
 return [...LOCAL_GUIDE_MARKETS].sort((a,b)=>rank(a)-rank(b)).flatMap(r=>{const [st,city]=r.split('/'),to=localGuidePath(st,city,topic);return to&&isAllowed(to)&&isAllowed('/internet/'+r)?[{to,label:label(r)}]:[];});
}
export function compareMarketPriority(state,a,b){
 const route=x=>x.slug||x.city_slug||x.url?.split('/')[3]||'';
 return (keywordMarket(state||a.state,route(a))?.rank??10000)-(keywordMarket(state||b.state,route(b))?.rank??10000);
}
export function localNationalResources(topic,networks=[],priced=[]){
 const resources={'cheap-internet':[['/cheap-internet','Compare budget internet plans'],['/internet-cost-calculator','Calculate your total internet cost']], 'internet-deals':[['/internet-deals','Explore national internet offers'],['/internet-cost-calculator','Compare total yearly cost']], 'fiber-internet':[['/fiber-internet','Compare fiber internet plans'],['/compare/fiber-vs-cable','Fiber vs. cable internet']], 'cable-internet':[['/cable-internet','Compare cable internet plans'],['/compare/fiber-vs-cable','Fiber vs. cable internet']], 'fastest-internet':[['/fastest-internet','Compare high-speed plans'],['/internet-speed-calculator','Find the speed you need']]};
 if(resources[topic])return resources[topic];
 const result=[['/cheap-internet','Compare budget internet plans']];
 const max=Math.max(0,...networks.map(n=>n.max||0),...priced.map(p=>p.speed||0));
 const brands=new Set(priced.map(p=>p.brandId).filter(Boolean));
 if(brands.size>=2||networks.some(n=>n.providers>=2))result.push(['/best-internet','Compare leading internet providers']);
 if(max>=1000)result.push(['/gigabit-internet','Compare gigabit internet plans'],['/fastest-internet','Compare high-speed internet plans']);
 if(priced.length)result.push(['/internet-deals','Explore internet deals and offer terms'],['/internet-cost-calculator','Calculate your total internet cost']);
 if(priced.some(p=>/\bunlimited data\b/i.test(p.terms||'')&&!/\b(?:not|no) unlimited data\b/i.test(p.terms||'')))result.push(['/unlimited-internet','Compare unlimited data options']);
 const types=new Set(networks.map(n=>n.type));
 if(types.has('fiber'))result.push(['/fiber-internet','Compare fiber internet plans']);
 if(types.has('cable'))result.push(['/cable-internet','Compare cable internet plans']);
 if(types.has('fixed_wireless'))result.push(['/5g-home-internet','Compare wireless home internet']);
 if(types.has('satellite'))result.push(['/satellite-internet','Compare satellite internet']);
 return result.slice(0,11);
}
