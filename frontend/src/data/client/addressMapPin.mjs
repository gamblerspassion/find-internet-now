let current=null;
const valid=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&Math.abs(c[0])<=180&&Math.abs(c[1])<=85.05112878;
export function rememberAddressMapPin(suggestion,now=Date.now()){
 current=null;
 const {zip,streetMapCenter,streetMapSource}=suggestion||{};
 if(/^\d{5}$/.test(zip||'')&&streetMapSource==='census_address_range'&&valid(streetMapCenter))current={zip,center:[...streetMapCenter],label:'Approximate street location',expires:now+900000};
}
export function readAddressMapPin(zip,now=Date.now()){
 if(current&&current.expires<=now)current=null;
 return current?.zip===zip?{center:[...current.center],label:current.label}:null;
}
export function clearAddressMapPin(){current=null;}
