/* SIGNAL National Weather Radar — V9 visual kernel, actual FCC technology fields.
   Release 2026-11-19. Never displays H3 hexagon geometry. Apache-compatible
   H3 coordinate decoder from published official h3-js package in browser.
   Load image below map-provider road/city symbols, above satellite imagery.
   ZIP selection never affects source technology scoring or world-coordinate art.
*/
(function(root){ 'use strict';
const HALF=20037508.342789244,RADIUS=6378137;
const VERSION='signal-national-h3-radar-v1';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function setCanvas(c,w,h){if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;}
function mercator(lon,lat){lat=clamp(lat,-85.05112878,85.05112878);return [RADIUS*lon*Math.PI/180,RADIUS*Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))]}
function lonlat(x,y){return [x/RADIUS*180/Math.PI,(2*Math.atan(Math.exp(y/RADIUS))-Math.PI/2)*180/Math.PI]}
function loadScript(src){return new Promise((ok,bad)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=()=>bad(Error('H3 library failed to load'));document.head.appendChild(s)})}
let h3promise=null;
function ensureH3(){if(root.h3?.cellToLatLng)return Promise.resolve(root.h3);if(h3promise)return h3promise;
 h3promise=(async()=>{for(const src of ['https://cdnjs.cloudflare.com/ajax/libs/h3-js/4.2.1/h3-js.min.js','https://cdn.jsdelivr.net/npm/h3-js@4.3.0/dist/h3-js.umd.js']){
 try{await loadScript(src);if(root.h3?.cellToLatLng)return root.h3}catch(e){} }
 throw Error('H3 decoder unavailable: cannot display FCC radar')})().catch(e=>{h3promise=null;throw e});return h3promise;}
const SCHEMA='signal-national-h3-radar-v1';
class Atlas{
 constructor(base='/signal/radar/'){this.base=base.endsWith('/')?base:base+'/';this.cache=new Map();this.decoded=new Map();}
 async parentIds(bbox,res,h3){
  const pad=res===4?41000:140000;
  const sw=lonlat(bbox[0]-pad,bbox[1]-pad),ne=lonlat(bbox[2]+pad,bbox[3]+pad);
  const west=Math.max(-179.9,sw[0]),east=Math.min(179.9,ne[0]);
  const south=clamp(sw[1],-84,84),north=clamp(ne[1],-84,84);
  if(!Number.isFinite(south)||!Number.isFinite(north)||north<=south)return [];
  const rect=[[south,west],[north,west],[north,east],[south,east],[south,west]];
  const ids=new Set(h3.polygonToCells(rect,res));
  const center=lonlat((bbox[0]+bbox[2])/2,(bbox[1]+bbox[3])/2);
  if(Math.abs(center[1])<=84){for(const h of h3.gridDisk(h3.latLngToCell(center[1],center[0],res),1))ids.add(h);}
  return [...ids].sort();
 }
 async readParent(res,id){let key=`r${res}/${id}`;if(!this.cache.has(key)){
  this.cache.set(key,fetch(`${this.base}${key}.json`).then(async r=>{
   if(r.status===404)return [];
   if(!r.ok)throw Error(`National radar ${r.status}: ${key}`);
   const data=await r.json();
   if(data.schema!==SCHEMA||data.parent!==id||data.resolution!==res||!Array.isArray(data.cells))throw Error('Bad radar shard '+key);
   return data.cells;
  }).catch(e=>{this.cache.delete(key);throw e}));
  if(this.cache.size>70)this.cache.delete(this.cache.keys().next().value);
 }
 return this.cache.get(key);}
 async points(bbox){const h3=await ensureH3();const span=Math.max(bbox[2]-bbox[0],bbox[3]-bbox[1]);
  const res=span>90000?3:4,ids=await this.parentIds(bbox,res,h3);
  if(ids.length>140)throw Error(`Too many radar regional shards (${ids.length}), reduce geographic extent`);
  const vals=await Promise.all(ids.map(id=>this.readParent(res,id)));
  const pad=4000,points=[];
  for(const cells of vals)for(const row of cells){
    const [lat,lon]=h3.cellToLatLng(row[0]),[x,y]=mercator(lon,lat);
    if(x<bbox[0]-pad||x>bbox[2]+pad||y<bbox[1]-pad||y>bbox[3]+pad)continue;
    points.push({x,y,f:row[1],c:row[2],w:row[3]});
  }
  return {points,res,shards:ids.length};
 }
}
function hash(x,y,seed){let z=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1442695041);z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295;}
function nois(x,y,scale,seed){let fx=x/scale,fy=y/scale,ix=Math.floor(fx),iy=Math.floor(fy),u=fx-ix,v=fy-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
function createWeightedFields(bbox,sourcePoints,gridSize){const W=gridSize,H=gridSize;const N=W*H;const sf=new Float32Array(N),sc=new Float32Array(N),sw=new Float32Array(N),mass=new Float32Array(N);const points=sourcePoints.filter(p=>p.x>bbox[0]-2900&&p.x<bbox[2]+2900&&p.y>bbox[1]-2900&&p.y<bbox[3]+2900);const dx=(bbox[2]-bbox[0])/W,dy=(bbox[3]-bbox[1])/H;const radius=1480,sigma2=2*530*530;const scale=[1.7,1.15,3.5];
for(const p of points){let cx=(p.x-bbox[0])/dx,cy=(bbox[3]-p.y)/dy;let ri=Math.ceil(radius/Math.min(dx,dy)),xmin=Math.max(0,Math.floor(cx-radius/dx)),xmax=Math.min(W-1,Math.ceil(cx+radius/dx)),ymin=Math.max(0,Math.floor(cy-radius/dy)),ymax=Math.min(H-1,Math.ceil(cy+radius/dy));let f=1-Math.exp(-p.f/scale[0]),c=1-Math.exp(-p.c/scale[1]),w=1-Math.exp(-p.w/scale[2]);for(let y=ymin;y<=ymax;y++){let ddY=((y-cy)*dy)**2;if(ddY>radius*radius)continue;for(let x=xmin;x<=xmax;x++){let dd=ddY+((x-cx)*dx)**2;if(dd>radius*radius)continue;let k=Math.exp(-dd/sigma2);let i=y*W+x;sf[i]+=k*f;sc[i]+=k*c;sw[i]+=k*w;mass[i]+=k;}}}
return {W,H,points,sf,sc,sw,mass,dx,dy};}
function renderRadar(bbox,sourcePoints,gridSize){
 // V9 regional FCC fields, world-anchored weather echo treatment.
 // Exact data -> three continuous fields -> eligible color territory ->
 // faint connected bed + intricate echo veins; boundaries are independent.
 const {W,H,points,sf,sc,sw,mass,dx,dy}=createWeightedFields(bbox,sourcePoints,gridSize);
 const canvas=document.createElement('canvas'),echoCanvas=document.createElement('canvas');
 setCanvas(canvas,W,H);setCanvas(echoCanvas,W,H);
 const context=canvas.getContext('2d'),echoCtx=echoCanvas.getContext('2d');
 const img=context.createImageData(W,H),d=img.data;
 const brightEcho=echoCtx.createImageData(W,H),b=brightEcho.data;
 const palette=[[1,255,70],[0,220,255],[190,22,252]]; // V9: magenta-violet shifted toward reference purple
 const N=W*H;let colored=0,bright=0,counts=[0,0,0],sumAlpha=0,supported=0;
 function smoothstep(a,z,v){let t=clamp((v-a)/(z-a),0,1);return t*t*(3-2*t);}
 for(let row=0;row<H;row++){
  const y=bbox[3]-(row+.5)*dy;
  for(let col=0;col<W;col++){
   const x=bbox[0]+(col+.5)*dx,i=row*W+col,p=4*i,m=mass[i];
   if(m<.10)continue;
   const f=sf[i]/m,c=sc[i]/m,w=sw[i]/m;
   const v=[f,c,w],eligible=[f>.07,c>.07,w>.08];
   if(!eligible.some(Boolean))continue;
   supported++;
   // Technology color ownership depends on the reporting counts; geography-
   // continuous midrange variation only separates areas with overlapping types.
   const score=[-100,-100,-100];
   for(let k=0;k<3;k++)if(eligible[k]){
    const source=Math.pow(clamp(v[k]/[.63,.51,.65][k],0,1),.62);
    const broad=nois(x+[0,1420,-1750][k],y+[0,-2100,1250][k],4400,1102+317*k);
    const region=nois(x+[0,400,-900][k],y+[0,910,-530][k],1700,2103+317*k);
    score[k]=source*(.19+.90*broad+.56*region);
   }
   let k=score[0]>=score[1]&&score[0]>=score[2]?0:score[1]>=score[2]?1:2;
   const support=clamp(Math.max(f/.68,c/.53,w/.65),0,1);
   // Warp by coherent, world-coordinate variation. Identical x/y produces
   // identical echo art in every ZIP, crop and national tile.
   const offX=(nois(x,y,2500,3301)-.5)*720+(nois(x,y,780,3302)-.5)*230;
   const offY=(nois(x,y,2510,3401)-.5)*720+(nois(x,y,810,3402)-.5)*230;
   const X=x+offX,Y=y+offY;
   const macro=.53*nois(X,Y,2550,4201)+.32*nois(X+263,Y-120,1050,4202)+.15*nois(X-100,Y+80,470,4203);
   const habitat=smoothstep(.355,.58,macro);
   // Fine fractal bands, warped and nested. These do NOT create new supported
   // technologies outside the data mask; they only style eligible areas.
   const nA=nois(X+100,Y-70,520,5101),nB=nois(X-120,Y+225,250,5102),
         nC=nois(X+25,Y-25,115,5103),nD=nois(X-16,Y+43,65,5104);
   const fine=.30*nA+.29*nB+.24*nC+.17*nD;
   const veins=smoothstep(.455,.655,.37*macro+.63*fine);
   // Closely packed branching filaments around nonlinear contours, broken
   // into luminous strokes by an independent very fine coherent field.
   const fold=nois(X-240,Y+160,690,6101)*1.1+nois(X+155,Y-80,315,6102)*.74+
              nois(X-45,Y+25,135,6103)*.28;
   const filament=Math.pow(Math.abs(Math.sin((fold*7.7+macro*7.2)*Math.PI)),10);
   const ribbons=smoothstep(.37,.76,veins)*smoothstep(.29,.65,filament);
   const speck=smoothstep(.58,.82,.60*nC+.40*nD)*veins;
   // The base stays faint and connected. Bright detail is sharply selective.
   // Unlike V7 we do not turn the entire macro coverage region into a solid
   // 60-90 alpha shape. The reference leaves terrain visible between returns.
   const base=9+32*habitat;
   const mid=93*habitat*veins;
   const sharp=176*habitat*ribbons;
   const glitter=62*habitat*speck;
   let alpha=Math.min(223,Math.round((base+mid+sharp+glitter)*(.72+.28*support)));
   if(alpha<13)continue;
   const rgb=palette[k],vibrance=.79+.21*smoothstep(45,155,alpha);
   d[p]=rgb[0]*vibrance;d[p+1]=rgb[1]*vibrance;d[p+2]=rgb[2]*vibrance;d[p+3]=alpha;
   colored++;counts[k]++;sumAlpha+=alpha;
   if(alpha>=125)bright++;
   // Separate high-frequency fluorescence only on the brightest filaments.
   // Keep roads/city names above both canvases to retain geographic identity.
   const pulse=Math.max(0,alpha-105)/125;
   if(pulse>.08){
    b[p]=Math.min(255,rgb[0]+70*pulse);b[p+1]=Math.min(255,rgb[1]+30*pulse);
    b[p+2]=Math.min(255,rgb[2]+60*pulse);b[p+3]=Math.round(130*pulse);
   }
  }
 }
 context.putImageData(img,0,0);echoCtx.putImageData(brightEcho,0,0);
 context.drawImage(echoCanvas,0,0); return {canvas,nearbyCells:points.length,coloredPixels:colored,brightPixels:bright,
         pixels:N,supportedPixels:supported,meanAlpha:Math.round(sumAlpha/Math.max(1,colored)),technologyPixels:counts};
}

const RADAR_SOURCE='fin-national-v9-radar',RADAR_LAYER='fin-national-v9-radar-layer';
function beforeSymbol(map){const layers=map.getStyle()?.layers||[];
 const wanted=layers.find(l=>l.id==='signal-selected-fill' || l.id==='signal-selected-glow');
 return (wanted||layers.find(l=>l.type==='symbol'))?.id;
}
function setNeon(map){try{
 const props={
  'signal-selected-fill':[['fill-color','#8B20CB'],['fill-opacity',.27]],
  'signal-selected-glow':[['line-color','#C935FF'],['line-width',17],['line-blur',12],['line-opacity',.95]],
  'signal-selected-edge':[['line-color','#F7C4FF'],['line-width',5],['line-blur',0],['line-opacity',1]]
 };
 for(const [id,arr] of Object.entries(props))if(map.getLayer(id)){
   for(const [property,value] of arr)map.setPaintProperty(id,property,value);
   if(id!=='signal-selected-fill')map.moveLayer(id);
 }
}catch(e){console.warn('SIGNAL ZIP styling',e)}}
function attach(map,{base='/signal/radar/',enabled=true,gridSize=560}={}){
 if(!enabled)return {destroy(){}};
 const atlas=new Atlas(base);let runId=0,timer=null,closed=false,errors=0,lastKey='';
 async function update(){if(closed||!map.isStyleLoaded())return;
  const id=++runId;
  const z=map.getZoom();if(z<6.8){clearLayer();return;} // Regional/national zoom retains existing map layers.
  const bounds=map.getBounds(),[x0,y0]=mercator(bounds.getWest(),bounds.getSouth()),[x1,y1]=mercator(bounds.getEast(),bounds.getNorth());
  const bbox=[Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1)];
  if(bbox[2]-bbox[0]>800000){clearLayer();return;} // Prevent country-scale allocation.
  const key=[...bbox.map(v=>Math.round(v/350)*350),Math.round(z*3)].join('/');
  if(lastKey===key&&map.getLayer(RADAR_LAYER))return;
  try{
   const result=await atlas.points(bbox);if(closed||id!==runId)return;
   // Preserve V9 geographic kernel; wider views use the r3/r5 source aggregates.
   const out=renderRadar(bbox,result.points,Math.max(320,Math.min(720,gridSize)));
   const corners=[[bounds.getWest(),bounds.getNorth()],[bounds.getEast(),bounds.getNorth()],[bounds.getEast(),bounds.getSouth()],[bounds.getWest(),bounds.getSouth()]];
   const imageUrl=out.canvas.toDataURL('image/png');
   if(!map.getSource(RADAR_SOURCE)){
    map.addSource(RADAR_SOURCE,{type:'image',url:imageUrl,coordinates:corners});
    map.addLayer({id:RADAR_LAYER,type:'raster',source:RADAR_SOURCE,paint:{'raster-opacity':.95,'raster-fade-duration':0}},beforeSymbol(map));
   }else{
    map.getSource(RADAR_SOURCE).updateImage({url:imageUrl,coordinates:corners});
   }
   lastKey=key;
   map.fire('signal-radar-ready',{shards:result.shards,cells:result.points.length,colored:out.coloredPixels,pixels:out.pixels,resolution:result.res});
  }catch(e){if(!closed&&++errors<=2)console.warn('SIGNAL national radar unavailable; retaining base map',e);}
 }
 function clearLayer(){lastKey='';try{if(map.getLayer(RADAR_LAYER))map.removeLayer(RADAR_LAYER);if(map.getSource(RADAR_SOURCE))map.removeSource(RADAR_SOURCE)}catch(e){}}
 function schedule(){++runId;clearTimeout(timer);timer=setTimeout(()=>update(),170)}
 function invalidate(){++runId;clearTimeout(timer);}
 function onStyle(){lastKey='';schedule()}
 map.on('movestart',invalidate);
 map.on('moveend',schedule);
 map.on('style.load',onStyle);
 schedule();
 return {refresh:schedule,destroy(){closed=true;runId++;clearTimeout(timer);map.off('movestart',invalidate);map.off('moveend',schedule);map.off('style.load',onStyle);try{if(map.getLayer(RADAR_LAYER))map.removeLayer(RADAR_LAYER);if(map.getSource(RADAR_SOURCE))map.removeSource(RADAR_SOURCE)}catch(e){}}};
}
root.SignalNationalRadar={Atlas,attach,renderRadar,mercator,lonlat,version:VERSION};
})(typeof window!=='undefined'?window:globalThis);
