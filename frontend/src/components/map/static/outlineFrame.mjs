/** Phase 3 pure framing contract. No DOM, map library, WebGL, or network requests.
 * Geometry from region registry is Mercator degrees; original ZIP asset geometry is lon/lat.
 * An address is passed only in temporary memory from a validated same-ZIP geocode.
 */
const SAT='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const wrap=(x,anchor)=>anchor+(((x-anchor+180)%360)+360)%360-180;
const mercY=lat=>Math.asinh(Math.tan(clamp(lat,-85.05112878,85.05112878)*Math.PI/180))*180/Math.PI;
const invY=y=>Math.atan(Math.sinh(y*Math.PI/180))*180/Math.PI;
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85.05112878;
// Ray casting in projected coordinates, including boundary and interior holes.
function ringContains(ring,[x,y]){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[j],[c,d]=ring[i];const cross=(x-a)*(d-b)-(y-b)*(c-a);if(Math.abs(cross)<1e-10&&x>=Math.min(a,c)-1e-10&&x<=Math.max(a,c)+1e-10&&y>=Math.min(b,d)-1e-10&&y<=Math.max(b,d)+1e-10)return true;if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;}return inside;}
export function projectedContains(polys,p){return polys.some(poly=>ringContains(poly[0],p)&&!poly.slice(1).some(r=>ringContains(r,p)));}
export function outlineFrame(record,geometry,{width=660,height=620,address=null,zip=null,label=null,name=null,includePath=true}={}){
  if(!record?.refs?.length||!geometry?.coordinates||!['Polygon','MultiPolygon'].includes(geometry.type))throw Error('A source outline is required');
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<160||height<120)throw Error('Invalid viewport');
  const srcZip=record.refs[0].startsWith('z:'),anchor=(record.bounds[0]+record.bounds[2])/2;
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates;
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
  const projected=polys.map(poly=>poly.map(ring=>ring.map(p=>{const x=srcZip?wrap(p[0],anchor):p[0],y=srcZip?mercY(p[1]):p[1];if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid polygon coordinate');west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y);return [x,y]})));
  if(!(east>west&&north>south))throw Error('Degenerate outline');
  const outlineBounds=[west,south,east,north];
  let location=record.labelPoint,hasPin=!!record.pin,addressAccepted=false;
  // Never let an unrelated or implausibly remote address distort the selected map.
  // Phase 4 must resolve a new verified local polygon if the returned point is outside this context.
  if(address?.verified===true&&typeof zip==='string'&&address.zip===zip&&validPoint(address.point)){
    const p=[wrap(address.point[0],anchor),mercY(address.point[1])];
    const delta=Math.hypot(Math.max(west-p[0],p[0]-east,0),Math.max(south-p[1],p[1]-north,0))*111.195*Math.cos(address.point[1]*Math.PI/180);
    if(delta<=10&&projectedContains(projected,p)){location=p;hasPin=true;addressAccepted=true;}
  }
  if(!Array.isArray(location)||!location.every(Number.isFinite))throw Error('Missing label location');
  west=Math.min(west,location[0]);east=Math.max(east,location[0]);south=Math.min(south,location[1]);north=Math.max(north,location[1]);
  let zoom=clamp(Math.log2(Math.min(width*.78/(east-west),height*.78/(north-south))*360/512),0,16.8);
  let scale=512*2**zoom/360,cx=(west+east)/2,cy=(south+north)/2,left=cx-width/(2*scale),top=cy+height/(2*scale);
  const xy=([x,y])=>[(x-left)*scale,(top-y)*scale];
  const a=xy([outlineBounds[0],outlineBounds[3]]),b=xy([outlineBounds[2],outlineBounds[1]]),pin=xy(location),tileZoom=clamp(Math.floor(zoom+1.5),0,19),n=2**tileZoom,size=scale*360/n;
  const x0=(left+180)/360*n,y0=(180-top)/360*n,tiles=[];
  for(let y=Math.floor(y0);y<Math.ceil(y0+height/size);y++)for(let x=Math.floor(x0);x<Math.ceil(x0+width/size);x++){
    if(y<0||y>=n)continue;const wx=((x%n)+n)%n;tiles.push({z:tileZoom,x:wx,y,left:(x-x0)*size,top:(y-y0)*size,size,url:`${SAT}/${tileZoom}/${y}/${wx}`});
  }
  const path=includePath?projected.flatMap(poly=>poly.map(ring=>'M'+ring.map(p=>xy(p).map(x=>x.toFixed(2)).join(',')).join('L')+'Z')).join(' '):null;
  return {width,height,zoom,center:[cx,invY(cy)],tileZoom,tiles,path,pin,outlineBoundsPx:[...a,...b],label:label||record.label,name:name||record.name,kind:record.kind,hasPin,addressAccepted,zipBadge:!!zip};
}
