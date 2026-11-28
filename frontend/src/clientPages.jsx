import { useEffect, useState } from 'react';
import { pageGroupForPath } from './pageGroup.mjs';

const groups = {
  toolsStudies:{names:['ToolsAndStudies'],load:()=>import('./pages/Tools/ToolsAndStudies').then(m=>({ToolsAndStudies:m.default}))},
  providerExpansion: {names:['ProviderExpansionPage'], load:()=>import('./pages/Provider/ProviderExpansionPage').then(m=>({ProviderExpansionPage:m.default}))},
  home: {names:['Home'], load:()=>import('./pages/Home/Home').then(m=>({Home:m.default}))},
  zip: {names:['ZipPage'], load:()=>import('./pages/Zip/ZipPage').then(m=>({ZipPage:m.default}))},
  area: {names:['StatePage','CityPage'], load:()=>import('./pages/Area/AreaPages')},
  neighborhood: {names:['NamedLocalAreaPage'], load:()=>import('./pages/Area/NamedLocalAreaPage').then(m=>({NamedLocalAreaPage:m.default}))},
  providerCity: {names:['ProviderCityPage'], load:()=>import('./pages/ProviderCity/ProviderCityPage').then(m=>({ProviderCityPage:m.default}))},
  providerState: {names:['ProviderStatePage'], load:()=>import('./pages/ProviderState/ProviderStatePage').then(m=>({ProviderStatePage:m.default}))},
  provider: {names:['ProvidersPage','ProviderPage'], load:()=>import('./pages/Provider/ProviderPages')},
  compare: {names:['ComparePage'], load:()=>import('./pages/Compare/ComparePage').then(m=>({ComparePage:m.default}))},
  research: {names:['ResearchHome','ResearchArticle'], load:()=>import('./pages/Research/ResearchPages')},
  static: {names:['TechIndex','TechGuide','InfoPage','NotFound'], load:()=>import('./pages/Static/StaticPages')},
  explore: {names:['ExplorePage'], load:()=>import('./pages/Explore/ExplorePage').then(m=>({ExplorePage:m.default}))},
  intent: {names:['IntentPage'], load:()=>import('./pages/Intent/IntentPage').then(m=>({IntentPage:m.default}))},
};
const loaded = new Map(), pending = new Map();
function loadGroup(group) {
  if(loaded.has(group))return Promise.resolve(loaded.get(group));
  if(!pending.has(group))pending.set(group, groups[group].load().then(module=>{
    const pages=Object.fromEntries(groups[group].names.map(name=>[name,module[name]]));
    if(Object.values(pages).some(page=>!page))throw new Error('Missing page component');
    loaded.set(group,pages);return pages;
  }).finally(()=>pending.delete(group)));
  return pending.get(group);
}
function deferredPage(group,name) {
  return function DeferredPage(props){
    const [Page,setPage]=useState(()=>loaded.get(group)?.[name]);
    const [error,setError]=useState(false),[attempt,setAttempt]=useState(0);
    useEffect(()=>{
      if(Page)return;
      let active=true;setError(false);
      loadGroup(group).then(pages=>{if(active)setPage(()=>pages[name]);}).catch(()=>{if(active)setError(true);});
      return ()=>{active=false;};
    },[Page,attempt]);
    if(Page)return <Page {...props}/>;
    return <div className="fin-container py-12" role="status">{error?<><p>This page could not load. Please try again.</p><button type="button" className="fin-btn fin-btn-primary mt-3" onClick={()=>setAttempt(n=>n+1)}>Try again</button></>:<p>Loading…</p>}</div>;
  };
}
/** Load the actual initial component before hydration, not a suspense placeholder.
 * Subsequent routes load on demand; the shared App route table remains identical. */
export async function prepareClientPages(pathname){
  const group=pageGroupForPath(pathname);
  const first=await loadGroup(group);
  return Object.fromEntries(Object.entries(groups).flatMap(([id,definition])=>definition.names.map(name=>[name,id===group?first[name]:deferredPage(id,name)])));
}
