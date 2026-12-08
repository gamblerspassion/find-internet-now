export const EDITORIAL_COMPARISON_PAIRS = Object.freeze([
  ['att','xfinity'],
  ['att','spectrum'],
  ['spectrum','frontier'],
  ['spectrum','xfinity'],
  ['att','frontier'],
  ['frontier','brightspeed'],
  ['spectrum','brightspeed'],
  ['xfinity','frontier'],
  ['xfinity','brightspeed'],
  ['att','brightspeed'],
  ['att','optimum'],
  ['frontier','optimum'],
  ['spectrum','optimum'],
  ['xfinity','optimum'],
  ['verizon','tmobile'],
  ['verizon','xfinity'],
  ['spectrum','verizon'],
  ['kinetic','spectrum'],
  ['brightspeed','kinetic'],
  ['optimum','kinetic'],
  ['att','kinetic'],
  ['metronet','spectrum'],
  ['metronet','frontier'],
  ['metronet','brightspeed'],
  ['metronet','att'],
  ['kinetic','frontier'],
  ['starlink','tmobile'],
]);
export const comparisonRoutes=Object.freeze(EDITORIAL_COMPARISON_PAIRS.map(([a,b])=>`/compare/${a}-vs-${b}`));

// Only recommend brands observed in the same local ZIP; do not infer retail availability.
const names={att:'AT&T',xfinity:'Xfinity',spectrum:'Spectrum',frontier:'Frontier',brightspeed:'Brightspeed',optimum:'Optimum',verizon:'Verizon',tmobile:'T-Mobile Home Internet',kinetic:'Kinetic',metronet:'T-Mobile Fiber',starlink:'Starlink'};
export function localComparisonLinks(rows=[],zips=[],isAllowed=()=>true,limit=3){
 const valid=new Set(zips.map(z=>String(typeof z==='string'?z:z?.zip||''))),byZip=new Map();
 for(const r of rows){if(!valid.has(r.zip))continue;const brand=r.brandId||r.brand_id||r.id;if(!names[brand])continue;const set=byZip.get(r.zip)||new Set();set.add(brand);byZip.set(r.zip,set);}
 return EDITORIAL_COMPARISON_PAIRS.map(([a,b])=>({to:'/compare/'+a+'-vs-'+b,label:names[a]+' vs '+names[b],count:[...byZip.values()].filter(s=>s.has(a)&&s.has(b)).length})).filter(x=>x.count>0&&isAllowed(x.to)).sort((a,b)=>b.count-a.count||a.to.localeCompare(b.to)).slice(0,limit);
}
