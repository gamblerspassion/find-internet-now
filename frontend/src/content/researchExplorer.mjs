/** Counts are ZIP-area observations, not population or address coverage. */
export const RESEARCH_METRICS=Object.freeze([
 {id:'fiber',label:'Fiber network reports',denominator:'direct',study:'fiber-vs-cable-zip-footprint-comparison'},
 {id:'fiberCable',label:'Both fiber and cable reported',denominator:'direct',study:'fiber-vs-cable-zip-footprint-comparison'},
 {id:'wired2',label:'Two or more substantial wired networks',denominator:'direct',study:'meaningful-wired-network-competition'},
 {id:'fixed_wireless',label:'Fixed wireless reports',denominator:'direct',study:'fixed-wireless-and-wired-internet-alternatives'},
 {id:'gig',label:'Reported wired download tier of 1 Gig or more',denominator:'wiredSpeedSample',study:'fifty-six-jurisdiction-reported-gigabit-speed-ceilings'},
 {id:'multiGig',label:'Reported wired download tier of 2 Gig or more',denominator:'wiredSpeedSample',study:'fifty-six-jurisdiction-reported-gigabit-speed-ceilings'},
]);
export function researchMetric(data,id,state=''){
 const metric=RESEARCH_METRICS.find(m=>m.id===id);const row=state?data.states[state]:data.total;
 if(!metric||!row)return null;
 const count=row[id],sample=row[metric.denominator];
 if(!Number.isInteger(count)||!Number.isInteger(sample)||count<0||sample<0||count>sample)return null;
 return {...metric,count,sample,percent:sample?100*count/sample:null};
}
