import {createExplorerCoverage,isZipEvidenceLens,normalizedExplorerLens} from "../src/components/map/engine/explorerCoverage.mjs";
import { AREA_OUTLINE_STYLE } from '../src/components/map/region/outlineTokens.mjs';
import { regionOutlineKey } from '../src/components/map/region/regionOutlineKey.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub=path.join(ROOT,'public');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(pub,p),'utf8'));
const src=(p)=>fs.readFileSync(path.join(ROOT,'src',p),'utf8');
const states=read('signal/assets/region-ids/states.json');
const release=read('data/seo/release-manifest.json');
const CITY_BASE='signal/assets/region-ids/cities/';
const CONTEXT_BASE='signal/assets/region-ids/zip-context/';

test('all Census-state camera jurisdictions have exact two-digit FIPS',()=>{
  const cams=read('signal/assets/official-cameras/states.json');
  assert.equal(Object.keys(states.fips).length, 56);
  for(const [abbr,geoid] of Object.entries(states.fips)){
    assert.match(abbr,/^[A-Z]{2}$/);assert.match(geoid,/^\d{2}$/);
    assert.ok(cams.by_fips[geoid]);assert.ok(cams.by_abbr[abbr]);
    assert.deepEqual(cams.by_fips[geoid].center,cams.by_abbr[abbr].center);
  }
});

test('all approved city pages have a source-derived outline, never a guessed city polygon',()=>{
  assert.equal(release.familyPaths.city.length,2481);
  const cache=new Map();const unresolved=[];let countPlace=0,countZip=0;
  for(const url of release.familyPaths.city){
    const m=/^\/internet\/([a-z]{2})\/([a-z0-9-]+)$/.exec(url);assert.ok(m,url);
    const code=m[1].toUpperCase(), slug=m[2];
    if(!cache.has(code)) cache.set(code,{
      places:read(CITY_BASE+code+'.json').cities,
      contexts:fs.existsSync(path.join(pub,CONTEXT_BASE+code+'.json'))?read(CONTEXT_BASE+code+'.json').cities:{},
    });
    const data=cache.get(code);
    if(data.places[slug]){
      countPlace++;
      assert.match(data.places[slug],/^\d{7}$/);
      assert.ok(data.places[slug].startsWith(states.fips[code]));
    }else if(data.contexts[slug]){
      countZip++;
      const f=data.contexts[slug];
      assert.equal(f.properties?.not_municipal_boundary,true);
      assert.equal(f.properties?.boundary_type,'associated_zcta_union');
      assert.ok(['Polygon','MultiPolygon'].includes(f.geometry?.type));
      assert.ok(f.geometry.coordinates.length>0);
    }else unresolved.push(url);
  }
  assert.deepEqual(unresolved,[]);
  assert.equal(countPlace,2435);
  assert.equal(countZip,46);
});

test('all 6,849 approved provider-city pages have a trustworthy Census place or a labeled ZIP-context outline',()=>{
  assert.equal(release.familyPaths.provider_city.length,6849);
  const cache=new Map();let places=0, contexts=0;
  for(const url of release.familyPaths.provider_city){
    const bits=url.split('/'), code=bits[2].toUpperCase(), slug=bits[3];
    if(!cache.has(code))cache.set(code,{
      places: read(CITY_BASE+code+'.json').cities,
      contexts: fs.existsSync(path.join(pub,CONTEXT_BASE+code+'.json'))
        ? read(CONTEXT_BASE+code+'.json').cities : {},
    });
    const stateData=cache.get(code);
    if(stateData.places[slug])places++;
    else if(stateData.contexts[slug]){contexts++;assert.equal(stateData.contexts[slug].properties.not_municipal_boundary,true);}
    else assert.fail('Provider-city map lacks a geographic source: '+url);
  }
  assert.equal(places,6731);
  assert.equal(contexts,118);
});

test('all approved state pages can render an official matching state polygon',()=>{
  for(const url of release.familyPaths.static.filter(x=>/^\/internet\/[a-z]{2}$/.test(x))){
    const code=url.split('/')[2].toUpperCase();assert.match(states.fips[code],/^\d{2}$/);
  }
});

test('city fallback polygons are accurately labeled and use only associated ZCTAs',()=>{
  let total=0;
  for(const file of fs.readdirSync(path.join(pub,CONTEXT_BASE))){
    const payload=read(CONTEXT_BASE+file);
    assert.equal(payload.schema,'fin-city-associated-zcta-context-v1');
    const cityData=read('data/overviews/cities_by_state/'+payload.state+'.json');
    for(const [slug,f] of Object.entries(payload.cities)){
      total++;
      const officialZipSet=new Set(cityData.cities[slug].zips.map(z=>z.zip));
      assert.equal(f.properties.not_municipal_boundary,true);
      assert.ok(f.properties.included_zips.length>0);
      assert.ok(f.properties.included_zips.length<=f.properties.requested_zip_count);
      for(const z of f.properties.included_zips)assert.ok(officialZipSet.has(z),slug+' '+z);
      assert.equal(f.geometry.type==='Polygon'||f.geometry.type==='MultiPolygon',true);
    }
  }
  assert.equal(total,49);
});

test('official polygon vector tiles expose the geoid source-layer needed by the outline filter',()=>{
  const expected={state:'state',place:'place'};
  for(const [key,name] of Object.entries(expected)){
    const file=fs.readFileSync(path.join(pub,'signal/assets/tiles',key+'.pmtiles'));
    assert.equal(file.subarray(0,7).toString(),'PMTiles');
    // The toolchain-generated PMTiles metadata documents the string geoid.
    const metadataOffset=Number(file.readBigUInt64LE(24));
    const length=Number(file.readBigUInt64LE(32));
    const zlib=requireZlib();
    const metadata=JSON.parse(zlib.gunzipSync(file.subarray(metadataOffset,metadataOffset+length)).toString());
    assert.ok(metadata.vector_layers?.some(l=>l.id===name&&l.fields?.geoid==='String'));
  }
});
function requireZlib(){return zlib;}
import zlib from 'node:zlib';

test('regional page families route the correct city slug to a single shared regional map',()=>{
  const regional=src('components/map/RegionalMap.jsx');
  const canvas=src('components/map/MapCanvas.jsx');
  const engine=src('components/map/engine/signalEngine.js');
  assert.ok(regional.includes('getRouteGeographicFrame'));
  assert.ok(regional.includes('region={activeRegion}'));
  assert.doesNotMatch(regional,/boundary-legend|region\.legend|region\?\.legend/);
  assert.ok(canvas.includes('ctl.current?.setRegion?.(region)'));
  assert.ok(engine.includes('map.on("moveend", renderRegionOutline)'));
  assert.ok(engine.includes('"source-layer": layerType'));
  assert.ok(engine.includes('"line-blur": AREA_OUTLINE_STYLE.glowBlur'));
  assert.ok(engine.includes('isZctaList'));
  assert.ok(engine.includes('["in", ["get", "geoid"], ["literal", zips]]'));
  assert.ok(engine.includes(': ["==", ["get", "geoid"], geoid]'));
  assert.ok(src('pages/Area/AreaPages.jsx').includes('citySlug={kind === "city" ? routeParams.city : null}'));
  assert.ok(src('pages/ProviderCity/ProviderCityPage.jsx').includes('citySlug={city}'));
  assert.ok(src('pages/ProviderState/ProviderStatePage.jsx').includes('<StaticShoppingMap'));
  assert.equal(src('components/map/MarketMap.jsx').includes('region={'),false);
});

test('resolution returns correct state/place/ZIP-context shapes and fails safe for unknown names',async()=>{
  const file=src('components/map/region/resolveRegionOutline.mjs');
  const body=file;
  const resolver=await import('data:text/javascript;base64,'+Buffer.from(body).toString('base64'));
  const original=globalThis.fetch;
  const requests=[];
  globalThis.fetch=async(url)=>{
    requests.push(url);
    const p=path.join(pub,url.replace(/^\//,''));
    if(!fs.existsSync(p))return {ok:false,status:404};
    return {ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))};
  };
  try{
    assert.deepEqual(await resolver.resolveRegionOutline({state:'OH'}),{
      kind:'state',geoid:'39',state:'OH'});
    const c=await resolver.resolveRegionOutline({state:'OH',city:'Cincinnati',citySlug:'cincinnati'});
    assert.equal(c.kind,'place');assert.equal(c.geoid,'3915000');
    const la=await resolver.resolveRegionOutline({state:'CA',city:'Los Angeles',citySlug:'los-angeles'});
    assert.equal(la.geoid,'0644000');
    const fallback=await resolver.resolveRegionOutline({state:'CA',city:'Spring Valley',citySlug:'spring-valley'});
    assert.equal(fallback.kind,'zip-context');assert.equal(fallback.feature.properties.not_municipal_boundary,true);
    assert.equal(Object.hasOwn(fallback,'legend'),false);
    assert.equal(await resolver.resolveRegionOutline({state:'XX',city:'Imaginary',citySlug:'imaginary'}),null);
    assert.equal(await resolver.resolveRegionOutline({state:'OH',city:'Not A Real Place',citySlug:'not-a-real-place'}),null);
    assert.equal(await resolver.resolveRegionOutline({state:'???'}),null);
    assert.equal(resolver.slugForRegion('St. George & Lake'), 'st-george-and-lake');
    assert.equal(new Set(requests).size,requests.length,'state-asset results are cached');
  }finally{globalThis.fetch=original;}
});

test('SIGNAL runtime renders real place/state filters, uses independently registered place tiles, and clears stale outlines', async()=>{
  class FakeMap {
    constructor(){this.layers=new Map();this.sources=new Map([['signal-state',{type:'vector'}]]);this.events=new Map();}
    isStyleLoaded(){return true;}
    getSource(id){return this.sources.get(id);}
    addSource(id,config){this.sources.set(id,config);}
    removeSource(id){this.sources.delete(id);}
    getLayer(id){return this.layers.get(id);}
    addLayer(layer){this.layers.set(layer.id,layer);}
    off(){}
    removeLayer(id){this.layers.delete(id);}
    on(event,fn){this.events.set(event,[...(this.events.get(event)||[]),fn]);}
    once(event,fn){this.on(event,fn);}
    emit(event){for(const fn of this.events.get(event)||[])fn();}
    getStyle(){return {layers:[]};}
    setPaintProperty(){}
    jumpTo(){}
    resize(){}
    remove(){}
  }
  class FakeSignalG2Map {
    constructor(){this.map=new FakeMap();FakeSignalG2Map.latest=this;this.boundary='initial-zip-shape';}
    async initialize(){}
    getMap(){return this.map;}
    setLayerMode(){}
    setBoundary(x){this.boundary=x;}
    clearProviderCoverage(){}
    destroy(){}
  }
  globalThis.__phase1GeoMocks={
    createExplorerCoverage,isZipEvidenceLens,normalizedExplorerLens,
    SignalG2Map:FakeSignalG2Map,
    SignalG2Controller:class{},
    applyLightTheme:()=>{},
    createCoverageSync:()=>()=>{},
    createPinManager:()=>()=>{},
    loadMapLibre:async()=>({maplibregl:{}}),
    reducedMotion:()=>false,
    signalConfig:()=>({assetsBase:'',tiles:{state:'/state.pmtiles',place:'/place.pmtiles'},style:'v19-night',lens:'off'}),
    connectNationalRadar:async()=>({destroy(){}}),
  };
  const file=src('components/map/engine/signalEngine.js');
  const bundle=file.replace(/^import .*?;\s*$/gm,'')
    .replace(/export const signalEngine =/, 'const signalEngine =');
  const code='const AREA_OUTLINE_STYLE='+JSON.stringify(AREA_OUTLINE_STYLE)+';\n'+'const regionOutlineKey = '+regionOutlineKey.toString()+';\n'+'const {createExplorerCoverage,isZipEvidenceLens,normalizedExplorerLens,SignalG2Map,SignalG2Controller,applyLightTheme,createCoverageSync,createPinManager,loadMapLibre,reducedMotion,signalConfig,connectNationalRadar}=globalThis.__phase1GeoMocks;\n'
    +bundle+'\nexport {signalEngine};';
  const {signalEngine}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
  const ctl=await signalEngine.mount({container:{},basemap:'satellite',lens:'night',onReady:()=>{}});
  const g2=FakeSignalG2Map.latest,map=g2.getMap();
  try{
    ctl.setRegion({kind:'state',geoid:'39'});
    assert.deepEqual(map.getLayer('fin-region-outline-edge').filter,['==',['get','geoid'],'39']);
    assert.equal(map.getLayer('fin-region-outline-edge').source,'fin-region-outline-state');
    assert.equal(map.getLayer('fin-region-outline-glow').paint['line-blur'],AREA_OUTLINE_STYLE.glowBlur);
    ctl.setRegion({kind:'place',geoid:'3915000'});
    assert.ok(map.getSource('fin-region-outline-place'),'own source registered without waiting for unrelated coverage layer');
    assert.deepEqual(map.getLayer('fin-region-outline-edge').filter,['==',['get','geoid'],'3915000']);
    assert.equal(map.getLayer('fin-region-outline-edge').source,'fin-region-outline-place');
    const feature=read('signal/assets/region-ids/zip-context/CA.json').cities['spring-valley'];
    ctl.setRegion({kind:'zip-context',feature,city:'Spring Valley',state:'CA'});
    assert.equal(map.getLayer('fin-region-outline-edge').source,'fin-region-outline-context');
    assert.equal(map.getSource('fin-region-outline-context').data.features[0].properties.not_municipal_boundary,true);
    assert.equal(g2.boundary,'initial-zip-shape','ZIP-selected boundaries stay independent');
    const chicago=read('signal/assets/region-ids/official-city-neighborhoods/IL/chicago.geojson').features;
    const albany=chicago.find(f=>f.properties.area_slug==='albany-park');
    const dunning=chicago.find(f=>f.properties.area_slug==='dunning');
    assert.ok(albany&&dunning);
    ctl.setRegion({kind:'neighborhood',feature:albany,state:'IL'});
    assert.equal(map.getSource('fin-region-outline-context').data.features[0].properties.area_slug,'albany-park');
    ctl.setRegion({kind:'neighborhood',feature:dunning,state:'IL'});
    assert.equal(map.getSource('fin-region-outline-context').data.features[0].properties.area_slug,'dunning',
      'switching within Chicago must render the NEW outline rather than leave the last neighborhood');
    ctl.setRegion(null);
    assert.equal(map.getLayer('fin-region-outline-edge'),undefined);
    assert.equal(map.getSource('fin-region-outline-context'),undefined);
  }finally{ctl.destroy();delete globalThis.__phase1GeoMocks;}
});
