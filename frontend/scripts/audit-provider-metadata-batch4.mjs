/** Evaluate real regional metadata helpers against all locked provider-city/state source records. Not SSR. */
import fs from 'node:fs';
import {providerCityDisplayName} from '../src/content/providerCityContent.js';
import {localProviderMetaDescription} from '../src/content/localEditorialIntro.mjs';
import {providerStateEvidenceMeta} from '../src/content/nationalPageFamilyContent.mjs';
import {stateName} from '../src/config/states.ts';
const read=p=>JSON.parse(fs.readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'));
const manifest=read('seo/locked-city-first-manifest.json');const cache=new Map(),get=p=>{if(!cache.has(p))cache.set(p,read(p));return cache.get(p);};
const rows=[],missing=[];
for(const route of manifest.familyPaths.provider_city){const [,_,state,city,brand]=route.split('/');const r=get(`provider-cities/${state.toUpperCase()}.json`).cities?.[city]?.brands?.[brand];if(!r){missing.push(route);continue;}const display=providerCityDisplayName(r.city);rows.push({route,title:`${r.brand_name} Internet in ${display}, ${r.state} — Coverage & Availability`,description:localProviderMetaDescription({...r,city:display})});}
for(const route of manifest.familyPaths.provider_state){const [,_,brand,state]=route.split('/');const r=get(`provider-states/${state.toUpperCase()}.json`).providers?.[brand];if(!r){missing.push(route);continue;}const area=stateName(r.state);rows.push({route,title:`${r.brand_name} Internet in ${area} — Cities & Availability`,description:providerStateEvidenceMeta(r,area)});}
const duplicates=k=>{const m=new Map();for(const r of rows){const v=r[k].toLowerCase().replace(/\s+/g,' ').trim();if(!m.has(v))m.set(v,[]);m.get(v).push(r.route);}return [...m.values()].filter(a=>a.length>1);};
const report={scope:'source metadata only',records:rows.length,missing,empty:rows.filter(r=>!r.title.trim()||!r.description.trim()).map(r=>r.route),duplicateTitles:duplicates('title'),duplicateDescriptions:duplicates('description')};console.log(JSON.stringify(report,null,2));if(Object.values(report).some(v=>Array.isArray(v)&&v.length))process.exitCode=1;
