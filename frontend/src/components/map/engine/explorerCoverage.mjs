/** Explorer-only aggregate lenses. A filled ZCTA represents reporting by at least
 * one network, NOT the exact service footprint or the sum of provider percentages. */
export const EXPLORER_LENSES = Object.freeze({fixed_wireless:{label:'Fixed wireless / 5G',color:'#7C3AED'},satellite:{label:'Satellite',color:'#94A3B8'},dsl:{label:'DSL / copper',color:'#EA580C'}});
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export const isZipEvidenceLens=mode=>owns(EXPLORER_LENSES,mode);
export function normalizedExplorerLens(mode,fallback='night'){
 const value=mode==='auto'||!mode?fallback:mode;
 return ['night','fiber','cable','broadband','off'].includes(value)||isZipEvidenceLens(value)?value:'night';
}
export function validateEvidence(data,mode){
 if(!isZipEvidenceLens(mode)||data?.schema!=='fin-explorer-zip-evidence-v1'||data.technology!==mode||data.period!=='2025-12-31'||!Array.isArray(data.bins)||data.bins.length!==4)throw Error('Invalid coverage evidence');
 const seen=new Set();for(const bin of data.bins){if(!Array.isArray(bin))throw Error('Invalid coverage bin');for(const zip of bin){if(typeof zip!=='string'||!/^\d{5}$/.test(zip)||seen.has(zip))throw Error('Invalid or duplicate ZIP evidence');seen.add(zip);}}
 return data;
}
export function evidencePaint(data,mode){
 validateEvidence(data,mode);
 // Each bin has at least one real reporting provider. Empty arrays never enter a match expression.
 const key=['to-string',['get','geoid']];
 const opacity=['match',key,...data.bins.flatMap((bin,i)=>bin.length?[bin,[.20,.34,.49,.68][i]]:[]),0];
 return {'fill-color':EXPLORER_LENSES[mode].color,'fill-opacity':data.bins.some(b=>b.length)?opacity:0,'fill-antialias':false};
}
export function createExplorerCoverage(map,{tilesUrl,assetsBase='/signal/assets',fetcher=globalThis.fetch,onStatus=()=>{}}={}){
 const layer='fin-explorer-zip-evidence',source='fin-explorer-zip-evidence-source';
 let requested='off',epoch=0,stopped=false,readyData=null;const cache=new Map();
 const status=(state,mode=requested)=>{if(!stopped)onStatus({state,mode});};
 const clear=()=>{if(map.getLayer(layer))map.setLayoutProperty(layer,'visibility','none');};
 function draw(){
  if(stopped||!readyData||!isZipEvidenceLens(requested)||readyData.technology!==requested||!map.getLayer('signal-selected-fill'))return;
  try{
   if(!map.getSource(source))map.addSource(source,{type:'vector',url:tilesUrl.startsWith('pmtiles://')?tilesUrl:`pmtiles://${tilesUrl}`,attribution:'U.S. Census ZCTA / FCC BDC 2025-12-31'});
   const paint=evidencePaint(readyData,requested);
   if(!map.getLayer(layer))map.addLayer({id:layer,type:'fill',source,'source-layer':'zcta',paint,minzoom:2},'signal-selected-fill');
   else {for(const [name,value] of Object.entries(paint))map.setPaintProperty(layer,name,value);map.setLayoutProperty(layer,'visibility','visible');}
   status('configured');
  }catch{status('unavailable');}
 }
 // Retry when the engine has installed its selection layer. Do not reapply large
 // match expressions on every idle/mouse movement.
 const onIdle=()=>{if(readyData&&!map.getLayer(layer))draw();};
 map.on('idle',onIdle);map.on('load',onIdle);
 async function setLens(mode){
  if(stopped)return;if(mode===requested&&readyData){draw();return;}
  const id=++epoch;requested=mode;readyData=null;clear();
  if(!isZipEvidenceLens(mode)){status('inactive');return;}
  if(!tilesUrl){status('unavailable');return;}
  status('loading');
  try{
   let data=cache.get(mode);if(!data){const r=await fetcher(`${assetsBase.replace(/\/$/,'')}/explorer/${mode}.json`,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Coverage request failed');data=validateEvidence(await r.json(),mode);cache.set(mode,data);}
   if(stopped||id!==epoch)return;readyData=data;draw();
  }catch{if(!stopped&&id===epoch)status('unavailable');}
 }
 return {setLens,destroy(){stopped=true;++epoch;map.off('idle',onIdle);map.off('load',onIdle);}};
}
