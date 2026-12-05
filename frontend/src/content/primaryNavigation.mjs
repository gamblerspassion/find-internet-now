/** Existing routes and Phase 15 staging landing pages. Public indexing remains gated. */
export const PRIMARY_NAV = [
  {label:'Internet',links:[{to:'/find',label:'Internet in my area'},{to:'/best-internet',label:'Best internet providers'},{to:'/cheap-internet',label:'Cheap internet'},{to:'/internet-deals',label:'Internet deals'},{to:'/fastest-internet',label:'Fastest internet'},{to:'/gigabit-internet',label:'Gigabit internet'},{to:'/rural-internet',label:'Rural internet'},{to:'/fiber-internet',label:'Fiber internet'},{to:'/cable-internet',label:'Cable internet'},{to:'/5g-home-internet',label:'5G home internet'},{to:'/no-contract-internet',label:'No-contract internet'},{to:'/internet-mobile-bundles',label:'Internet and mobile bundles'},{to:'/satellite-internet',label:'Satellite internet'},{to:'/internet-tv-bundles',label:'Internet and TV bundles'},{to:'/prepaid-internet',label:'Prepaid internet'},{to:'/unlimited-internet',label:'Unlimited internet'},{to:'/moving',label:'Moving to a new home'},{to:'/lower-bill',label:'Lower my internet bill'}]},
  {label:'Providers',links:[{to:'/providers',label:'All internet providers'},{to:'/compare',label:'Compare providers'},{to:'/providers/att',label:'AT&T'},{to:'/providers/metronet',label:'T-Mobile Fiber'},{to:'/providers/spectrum',label:'Spectrum'},{to:'/providers/frontier',label:'Frontier'},{to:'/providers/brightspeed',label:'Brightspeed'},{to:'/providers/xfinity',label:'Xfinity'},{to:'/providers/starlink',label:'Starlink'}]},
  {label:'Locations',links:[{to:'/explore',label:'Browse all locations'},{to:'/internet/tx',label:'Texas'},{to:'/internet/fl',label:'Florida'},{to:'/internet/ca',label:'California'},{to:'/internet/oh',label:'Ohio'},{to:'/internet/ny',label:'New York'}]},
  {label:'Resources',links:[{to:'/research',label:'Broadband research'},{to:'/internet-speed-test',label:'Internet speed test'},{to:'/internet-speed-calculator',label:'Speed calculator'},{to:'/internet-cost-calculator',label:'Internet cost calculator'},{to:'/internet-plan-comparison',label:'Compare internet plans'},{to:'/internet-for-apartments',label:'Internet for apartments'},{to:'/internet-installation',label:'Internet installation'},{to:'/low-income-internet',label:'Low-income internet'},{to:'/internet-for-streaming',label:'Internet for streaming'},{to:'/internet-for-gaming',label:'Internet for gaming'},{to:'/internet-for-remote-work',label:'Internet for working from home'},{to:'/technology',label:'Internet types explained'},{to:'/how-it-works',label:'How it works'},{to:'/methodology',label:'How we compare providers'}]}
];

/** Group the existing destination inventory without introducing or dropping URLs. */
const NAV_SECTIONS = {
 Internet:[
  ["What are you looking for?",["/find","/internet-deals","/lower-bill","/moving"]],
  ["Browse plans",["/best-internet","/cheap-internet","/fastest-internet","/gigabit-internet","/no-contract-internet","/unlimited-internet","/prepaid-internet","/internet-mobile-bundles","/internet-tv-bundles"]],
  ["Connection types",["/fiber-internet","/cable-internet","/5g-home-internet","/satellite-internet","/rural-internet"]]
 ],
 Providers:[["Popular providers",["/providers/att","/providers/metronet","/providers/spectrum","/providers/xfinity"]],["More providers",["/providers/frontier","/providers/brightspeed","/providers/starlink"]],["Compare & explore",["/providers","/compare"]]],
 Locations:[["Popular states",["/internet/ca","/internet/tx","/internet/fl","/internet/oh","/internet/ny"]],["Find your area",["/explore"]]],
 Resources:[["Tools",["/internet-speed-test","/internet-speed-calculator","/internet-cost-calculator","/internet-plan-comparison"]],["Helpful guides",["/internet-for-apartments","/internet-installation","/low-income-internet","/internet-for-streaming","/internet-for-gaming","/internet-for-remote-work"]],["Learn more",["/technology","/research","/how-it-works","/methodology"]]]
};
const NAV_COPY={
 "/find":["Find internet near you","See plans for your address"],
 "/internet-deals":["Internet deals","Find advertised offers"],
 "/lower-bill":["Lower my internet bill","Compare lower-cost options"],
 "/moving":["Moving to a new home","Find service for your next address"],
 "/providers":["All internet providers","Browse our provider directory"],
 "/compare":["Compare providers","See how providers compare"],
 "/explore":["Browse all locations","Find your state or city"],
 "/no-contract-internet":["No-contract plans"],
 "/internet-mobile-bundles":["Internet & mobile bundles"],
 "/internet-tv-bundles":["Internet & TV bundles"],
 "/internet-for-remote-work":["Working from home"]
};
export const GROUPED_PRIMARY_NAV=PRIMARY_NAV.map(group=>{
 const byPath=new Map(group.links.map(link=>[link.to,link]));
 const sections=NAV_SECTIONS[group.label].map(([title,paths])=>({title,links:paths.map(to=>{
  const original=byPath.get(to);
  if(!original)throw new Error("Navigation destination missing: "+to);
  byPath.delete(to);
  const copy=NAV_COPY[to];
  return copy?{...original,label:copy[0],description:copy[1]}:original;
 })}));
 if(byPath.size)sections.push({title:"More",links:[...byPath.values()]});
 return {...group,sections};
});
