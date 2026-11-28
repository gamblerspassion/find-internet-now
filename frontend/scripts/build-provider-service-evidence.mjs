/** Reproduce technology-specific ZIP reporting evidence from the existing state shards.
 * No product serviceability or sales eligibility inferred. No raw ZIP list shipped in module. */
import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'));
const registry=read('providers/registry.json').providers;
const mappings={
 'att-fiber':{ids:['att'],tech:'fiber',scope:'AT&T fiber reporting only; not copper or Internet Air.'},
 'att-internet-air':{ids:['att_air'],tech:'fixed_wireless',scope:'AT&T Internet Air-associated fixed wireless reporting; not confirmation of retail capacity.'},
 'verizon-fios':{ids:['0003469442'],tech:'fiber',scope:'Separate Verizon fiber reporting identity; not the Verizon fixed-wireless footprint.'},
 'verizon-5g-home-internet':{ids:['verizon'],tech:'fixed_wireless',scope:'Verizon fixed wireless reporting; the filings do not distinguish specific 5G Home plan eligibility.'},
 't-mobile-fiber':{ids:['metronet'],tech:'fiber',scope:'Metronet-associated fiber reporting only. This is not the complete T-Mobile Fiber successor footprint.'},
 'xfinity-now-internet':{ids:['xfinity'],tech:'cable',scope:'Xfinity cable network reporting, not NOW Internet product coverage. Fiber properties are excluded from NOW eligibility.'},
 'starlink-residential':{ids:['starlink'],tech:'satellite',scope:'Starlink satellite reporting; not proof of installation, residential capacity or plan eligibility.'},
 't-mobile-5g-home-internet':{ids:['0006945950'],tech:'fixed_wireless',scope:'T-Mobile fixed wireless reporting; excludes fiber and does not confirm individual 5G plan capacity.'},
};
export function buildServiceEvidence(){
 const results=Object.fromEntries(Object.entries(mappings).map(([id,r])=>[id,{...r,logoUrl:registry[r.ids[0]]?.logo_url||null,byState:{},reportedZipCount:0}]));
 const files=fs.readdirSync(new URL('../public/data/local-shopping/',import.meta.url)).filter(p=>/^[A-Z]{2}\.json$/.test(p)).sort();
 if(files.length!==55)throw Error('Incomplete local-shopping source');
 for(const f of files){const data=read('local-shopping/'+f);if(data.schema!=='fin.local-shopping.v1'||f!==data.state+'.json')throw Error('Invalid state shard: '+f);
 for(const row of Object.values(data.zips)){for(const d of Object.values(results)){if(row.n.some(n=>d.ids.includes(n[0])&&n[3]===d.tech)){d.byState[data.state]=(d.byState[data.state]||0)+1;d.reportedZipCount++;}}}}
 return results;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){const d=buildServiceEvidence();fs.writeFileSync(new URL('../src/content/providerServiceEvidence.mjs',import.meta.url),'/** Reproduced from 55 state local-shopping source shards. Reporting evidence, never qualification. */\nexport const SERVICE_NETWORK_EVIDENCE = '+JSON.stringify(d,null,2)+';\n');console.log(JSON.stringify(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.reportedZipCount])),null,2));}
