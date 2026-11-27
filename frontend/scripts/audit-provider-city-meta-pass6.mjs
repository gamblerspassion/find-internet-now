#!/usr/bin/env node
/** Audit source-grounded SEO snippets against the previously approved V9 Pass 5 function. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localProviderMetaDescription as current } from '../src/content/localEditorialIntro.mjs';
import { localProviderMetaDescription as previous } from './qa-baselines/localEditorialIntro.pass5.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base=path.join(root,'public/data');
const release=JSON.parse(fs.readFileSync(path.join(base,'seo/release-manifest.json'),'utf8'));
const cityRoutes=release.familyPaths.city, providerRoutes=release.familyPaths.provider_city;
const states=new Map(); const rows=[], invalid=[];const summary={source:'Recovered Nov 19 V9 after Passes 1–5',
  approved_city_pages:cityRoutes.length, approved_provider_city_pages:providerRoutes.length,
  changed:0, unchanged:0, duplicate_descriptions:0, invalid:0,
  with_zip_in_new:0, with_measurement_in_new:0, with_competitor_in_new:0,
  fewer_than_110_chars_before:0, fewer_than_110_chars_after:0, min_length:1e9, max_length:0,
  city_or_zip_or_order_data_modified:false};
const used=new Map();
const cityDisplay=n=> typeof n === 'string' && /^[A-Z][A-Z\s.'-]*$/.test(n) && /[A-Z]{3}/.test(n)
 ? n.toLowerCase().replace(/(^|[\s'-])([a-z])/g,(_,a,b)=>a+b.toUpperCase()) : n;
for (const route of providerRoutes) {
  const [, ,st,slug,brand] = route.split('/'), ST=st.toUpperCase();
  if (!states.has(ST)) states.set(ST,JSON.parse(fs.readFileSync(path.join(base,'provider-cities',`${ST}.json`),'utf8')).cities);
  const r=states.get(ST)?.[slug]?.brands?.[brand];
  if (!r) {invalid.push(`${route}: missing record`);continue;}
  const old=previous(r), next=current(r);
  const len=next.length;summary.min_length=Math.min(summary.min_length,len);summary.max_length=Math.max(summary.max_length,len);
  if (old.length<110) summary.fewer_than_110_chars_before++;
  if (len<110) summary.fewer_than_110_chars_after++;
  if (old===next) summary.unchanged++;else summary.changed++;
  if (/\bZIPs?\b|\b\d{5}\b/.test(next)) summary.with_zip_in_new++;
  if (/\d+(?:\.\d+)?%/.test(next)) summary.with_measurement_in_new++;
  if (r.local_competitor_contrast?.alternative_name && next.includes(r.local_competitor_contrast.alternative_name)) summary.with_competitor_in_new++;
  if (len>160||len<60||!/[.!?]$/.test(next)|| !next.includes(r.brand_name) || !next.includes(cityDisplay(r.city)) || !next.includes(r.state))
    invalid.push(`${route}: meta length/identity/sentence issue (${len})`);
  if(used.has(next)) invalid.push(`${route}: duplicate with ${used.get(next)}`);
  used.set(next,route);
  // Any literal ZIP in copy must be one of the same provider-city record's ZIPs.
  for(const zip of next.match(/\b\d{5}\b/g)||[])if(!r.reported_zips.includes(zip))invalid.push(`${route}: unverified ZIP ${zip}`);
  const allowed = new Set([...(r.local_coverage_examples||[]).map(e=>Number(e.reported_footprint_pct).toFixed(1)),
    Number(r.local_zip_difference?.higher_pct).toFixed(1),Number(r.local_zip_difference?.lower_pct).toFixed(1)]);
  for(const pct of next.match(/\b\d+(?:\.\d+)?%/g)||[])if(!allowed.has(Number(pct.slice(0,-1)).toFixed(1)))
    invalid.push(`${route}: unverified percent ${pct}`);
  rows.push({route,brand:r.brand_name,city:r.city,state:r.state,before:old,after:next,changed:old!==next,length:len,
    sample_kind:r.local_zip_difference?'zip_difference':r.local_competitor_contrast?'shared_competitor':'zip_examples'});
}
summary.duplicate_descriptions=rows.length-used.size;
summary.invalid=invalid.length;summary.invalid_examples=invalid.slice(0,15);
const out=path.join(root,'reports','nonzip-source-v9');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'provider-city-meta-pass6-summary.json'),JSON.stringify(summary,null,2)+'\n');
const cols=['route','brand','city','state','before','after','changed','length','sample_kind'];
const q=s=>'"'+String(s??'').replaceAll('"','""')+'"';
fs.writeFileSync(path.join(out,'provider-city-meta-pass6-all-approved.csv'),cols.join(',')+'\n'+rows.map(r=>cols.map(k=>q(r[k])).join(',')).join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));
if(invalid.length||rows.length!==6849||cityRoutes.length!==2481||summary.duplicate_descriptions)process.exitCode=1;
