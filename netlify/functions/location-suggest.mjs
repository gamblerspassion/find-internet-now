/** Ephemeral US street-address suggestions; geographic evidence remains in location-resolve. */
const json=(statusCode,body)=>({statusCode,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'},body:JSON.stringify(body)});
const clean=(v,n=150)=>typeof v==='string'?v.replace(/[\x00-\x1f]/g,'').trim().slice(0,n):'';
export function normalizeAddressFeatures(features,query=''){
 const rows=[],seen=new Set();
 const given=query.match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1];
 for(const f of Array.isArray(features)?features.slice(0,10):[]){
  const p=f?.properties,c=p?.context||{};
  if(p?.feature_type!=='address'||String(c.country?.country_code||'').toUpperCase()!=='US')continue;
  const zip=clean(c.postcode?.name,5),state=clean(c.region?.region_code,2).toUpperCase(),city=clean(c.place?.name||c.locality?.name,100),street=clean(p.name,160);
  if(!/^\d{5}$/.test(zip)||!/^[A-Z]{2}$/.test(state)||!city||!/^\d{1,8}\s+\S/.test(street)||(given&&given!==zip))continue;
  const label=street+', '+city+', '+state+' '+zip,key=label.toLowerCase();
  if(seen.has(key))continue;seen.add(key);
  rows.push({label,street,city,state,zip});
  if(rows.length===5)break;
 }
 return rows;
}
/** Ranking hint only; never use a bounding box or the server's IP. */
export function addressProximity(input,geo){
 const valid=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&Math.abs(v[0])<=180&&Math.abs(v[1])<=90;
 if(valid(input?.proximity))return input.proximity.map(n=>Math.round(n*100)/100).join(',');
 if(geo?.country?.code==='US'&&valid([geo.longitude,geo.latitude]))return [geo.longitude,geo.latitude].map(n=>Math.round(n*10)/10).join(',');
 return null;
}
export async function handler(event,context={}){
 if(event.httpMethod!=='POST')return json(405,{suggestions:[]});
 const origin=event.headers?.origin||event.headers?.Origin||'',host=event.headers?.host||event.headers?.Host||'';
 if(origin&&host){try{if(new URL(origin).host.toLowerCase()!==host.toLowerCase())return json(403,{suggestions:[]});}catch{return json(403,{suggestions:[]});}}
 if(!event.body||event.body.length>1000)return json(400,{suggestions:[]});
 let input;try{input=JSON.parse(event.body);}catch{return json(400,{suggestions:[]});}
 const q=typeof input?.query==='string'?input.query.trim():'';
 if(q.length<7||q.length>200||!/^\d{1,8}\s+[^,]*[a-z]{2}/i.test(q)||/[\x00-\x1f]/.test(q))return json(200,{suggestions:[]});
 const token=process.env.FIN_MAPBOX_PUBLIC_TOKEN||"pk.eyJ1Ijoic3RhbmNlLW1hcmtldGluZyIsImEiOiJjbW44MjFla2UwNnNyMm9va2U5YnR3OXY3In0.7ZnJGh1XAcyt6FRa35XQTA"; // Existing I4A public token; server-side fallback only.
 if(!token.startsWith('pk.'))return json(503,{suggestions:[]});
 const url=new URL('https://api.mapbox.com/search/geocode/v6/forward');
 for(const [k,v] of Object.entries({q,country:'us',types:'address',autocomplete:'true',limit:'6',language:'en',access_token:token}))url.searchParams.set(k,v);
 const proximity=addressProximity(input,context.geo);
 if(proximity)url.searchParams.set('proximity',proximity);
 try{
  const r=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(4500),redirect:'error'});
  if(!r.ok)return json(r.status===429?429:503,{suggestions:[]});
  const payload=await r.json();
  return json(200,{suggestions:normalizeAddressFeatures(payload.features,q)});
 }catch{return json(503,{suggestions:[]});}
}
