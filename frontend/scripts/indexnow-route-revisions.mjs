import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const states=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI'.split(' '));
// Only explicitly state-scoped data families are partitioned. Unknown files,
// provider-wide data, code, and generated national relationships stay shared.
function stateOf(file){
 const m=file.match(/^(?:local-shopping|overviews\/cities_by_state|overviews\/states|provider-cities\/seo-cities|provider-states|phase2-census-guides|phase2-additional-guides|phase2-city-supplements)\/([A-Z]{2})\.json$/);
 return m&&states.has(m[1])?m[1]:null;
}
function routeState(route,zipStates){
 const m=route.match(/^\/(?:internet|local-guides)\/([a-z]{2})(?:\/|$)/)||route.match(/^\/providers\/[^/]+\/([a-z]{2})$/);
 if(m&&states.has(m[1].toUpperCase()))return m[1].toUpperCase();
 const z=route.match(/^\/zip\/(\d{5})$/);return z?zipStates.get(z[1])||null:null;
}
export function routeRevisions({paths,records,sourceRevision,zipStates}){
 if(!paths?.length||!records?.length||!/^[a-f0-9]{64}$/.test(sourceRevision))throw Error('Missing FIN revision inputs');
 const shared=[],scoped=new Map(),all=[];
 for(const r of [...records].sort((a,b)=>a.path.localeCompare(b.path))){
  const row=r.path+'\0'+r.sha256;all.push(row);
  const st=stateOf(r.path);if(!st){shared.push(row);continue;}
  if(!scoped.has(st))scoped.set(st,[]);scoped.get(st).push(row);
 }
 const common=hash(JSON.stringify([sourceRevision,shared]));
 const national=hash(JSON.stringify([sourceRevision,all]));
 const regional=new Map([...states].map(st=>[st,hash(JSON.stringify([common,st,scoped.get(st)||[]]))]));
 return Object.fromEntries(paths.map(p=>[p,regional.get(routeState(p,zipStates))||national]));
}
