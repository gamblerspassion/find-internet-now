/** Find Internet Now street -> geographic research market.
 * First reuse the original Internet4All V9 indexed-address/FCC H3-block API
 * when configured. Fallback is Census geocoding and the supplied ZIP; no
 * inferred provider is ever labeled qualified at a specific household.
 * Never log, persist, or echo the submitted street address.
 */
const json=(statusCode,body)=>({statusCode,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'},body:JSON.stringify(body)});
const zip5=v=>/^\d{5}$/.test(String(v||''))?String(v):null;
const clean=(v,n=90)=>typeof v==='string'?v.replace(/[\x00-\x1f]/g,'').trim().slice(0,n):'';
const rawZip=v=>String(v).trim().match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1]||null;
function candidatesFromEngine(payload) {
  const items=payload?.providers;
  if(!Array.isArray(items))return [];
  return items.slice(0,30).filter(v=>v&&typeof v==='object').map(v=>({
    name:clean(v.provider_name||v.provider||v.name,75),
    technology:clean(v.technology||v.tech,32),
    max_mbps:Number.isFinite(Number(v.max_mbps))?Math.max(0,Number(v.max_mbps)):null,
  })).filter(v=>v.name).slice(0,16);
}
function evidenceResolution(v) {
  const s=clean(v,60).toLowerCase();
  if(/exact/.test(s))return 'indexed_address';
  if(/block/.test(s))return 'census_block';
  if(/h3|cell/.test(s))return 'fcc_h3';
  return 'zip_research';
}
async function censusMatch(address){
  const url=new URL('https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress');
  url.searchParams.set('address',address);url.searchParams.set('benchmark','Public_AR_Current');url.searchParams.set('vintage','Current_Current');url.searchParams.set('format','json');
  try{
    const resp=await fetch(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(7000),redirect:'error'});
    if(!resp.ok)return {status:'unavailable'};
    const d=await resp.json();
    const matches=(Array.isArray(d?.result?.addressMatches)?d.result.addressMatches:[]).filter(x=>zip5(x?.addressComponents?.zip));
    const given=rawZip(address),m=matches.find(x=>zip5(x.addressComponents.zip)===given)||matches[0];
    const points=new Set(matches.map(x=>{const c=streetCenter(x);return c?`${x.addressComponents.zip}|${c.join(',')}`:'unknown';}));
    const unambiguous=points.size===1&&!points.has('unknown')&&(!given||zip5(m?.addressComponents?.zip)===given);
    return m?{status:'matched',match:m,center:unambiguous?streetCenter(m):null}:{status:'not_found'};
  }catch{return {status:'unavailable'};}
}
function streetCenter(m){
 const coord=m?.coordinates||{},lon=coord.x==null?NaN:Number(coord.x),lat=coord.y==null?NaN:Number(coord.y);
 return Number.isFinite(lon)&&Number.isFinite(lat)&&Math.abs(lat)<=85.05112878&&Math.abs(lon)<=180?[lon,lat]:null;
}
export async function handler(event) {
  if(event.httpMethod!=='POST')return json(405,{status:'error',message:'Use POST.'});
  const origin=event.headers?.origin||event.headers?.Origin||'';
  const host=event.headers?.host||event.headers?.Host||'';
  if(origin&&host){try{if(new URL(origin).host.toLowerCase()!==host.toLowerCase())return json(403,{status:'error',message:'Use the website search.'});}catch{return json(403,{status:'error',message:'Invalid request.'});}}
  if(!event.body||event.body.length>1500)return json(400,{status:'error',message:'Enter a complete street address.'});
  let input;try{input=JSON.parse(event.body);}catch{return json(400,{status:'error',message:'Invalid request.'});}
  const address=typeof input?.address==='string'?input.address.trim():'';
  if(address.length<12||address.length>220||!/^\s*\d{1,8}\s+\S/.test(address)||/[\r\n\x00-\x1f]/.test(address))return json(400,{status:'error',message:'Enter a full street address, city, and state or ZIP.'});
  const givenZip=rawZip(address);
  // Resolve the street point concurrently with the existing indexed research request.
  const geography=censusMatch(address);
  // Original private address index must be served by its existing V9 API,
  // not copied to Netlify public/, logs, query strings or the browser.
  const engineUrl=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL||'';
  if(engineUrl) {
    let endpoint;
    try{endpoint=new URL(engineUrl);if(endpoint.protocol!=='https:')endpoint=null;}catch{endpoint=null;}
    if(endpoint) {
      // V9 /api/providers supports POST and returns a precision/resolution tier.
      try {
        const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',
          ...(process.env.FIN_ADDRESS_API_TOKEN?{'Authorization':`Bearer ${process.env.FIN_ADDRESS_API_TOKEN}`}:{})},
          body:JSON.stringify({address}),signal:AbortSignal.timeout(4500),redirect:'error'});
        if(r.ok){
          const d=await r.json();
          const zip=zip5(d?.zip)||zip5(d?.location?.zip);
          if(zip){
            const precision=evidenceResolution(d.resolution||d.precision||d.area);
            const geographic=await geography;
            const center=geographic.status==='matched'&&zip5(geographic.match.addressComponents?.zip)===zip?geographic.center:null;
            return json(200,{status:'zip_matched',zip,source:'internet4all_indexed_fcc',precision,approximate:true,
              candidates:candidatesFromEngine(d),...(center?{center,streetMapSource:'census_address_range'}:{})});
          }
        }
      }catch{}// Fail open to geographic resolution, never invent exact qualification.
    }
  }
  const geographic=await geography;
  if(geographic.status!=='matched')return givenZip?json(200,{status:'zip_matched',zip:givenZip,source:'entered_zip_fallback',precision:'zip_research',approximate:true}):geographic.status==='not_found'?json(200,{status:'not_found',message:'Could not identify a location. Include your ZIP or city and state.'}):json(503,{status:'unavailable',message:'Address search is temporarily unavailable. Enter a ZIP code to browse nearby providers.'});
  const m=geographic.match;
  const zip=String(m.addressComponents.zip);
  const state=clean(m?.addressComponents?.state,2).toUpperCase();
  const center=geographic.center;
  const geo=Object.values(m.geographies||{}).flatMap(x=>Array.isArray(x)?x:[]).filter(x=>x&&typeof x==='object');
  const block=geo.find(x=>x.GEOID&&String(x.GEOID).length===15);
  return json(200,{status:'zip_matched',zip,source:'census_address_range',precision:block?'census_block':'census_geocode',approximate:true,
    ...(state?{state}:{}),...(center?{center,streetMapSource:'census_address_range'}:{}),...(block?{census_block:String(block.GEOID)}:{})});
}
