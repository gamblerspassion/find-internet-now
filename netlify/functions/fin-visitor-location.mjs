/** Netlify-provided approximate visitor city/region; no IP or GPS coordinates returned. */
const label=value=>typeof value==='string'?value.trim().replace(/[\r\n\x00-\x1f]/g,'').slice(0,70):'';
export function visitorCityRegion(geo={}) {
 const subdivision=geo.subdivision||{};
 const region=label(subdivision.name||subdivision.code||(typeof subdivision==='string'?subdivision:''));
 const city=label(geo.city);
 const place=[...new Set([city,region].filter(Boolean))].join(', ');
 if(place)return place;
 // A country-level fallback is honest when Netlify does not resolve a city.
 const country=geo.country||{};
 return label(country.name||country.code||(typeof country==='string'?country:''));
}
export default async function handler(request,context) {
 if(request.method!=='GET')return new Response(null,{status:405});
 return Response.json({geoLocation:visitorCityRegion(context?.geo)},{headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
}
export const config={rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip','domain']}};
