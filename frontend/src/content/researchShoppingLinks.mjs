/** Specific study conclusions lead to relevant customer decisions, not fabricated offers. */
const resources={
 '/research/fiber-vs-cable-zip-footprint-comparison':[['/compare/fiber-vs-cable','Compare fiber and cable internet'],['/fiber-internet','Explore fiber plans'],['/cable-internet','Explore cable plans'],['/research/broadband-footprint-thresholds','How network footprint thresholds change the results']],
 '/research/meaningful-wired-network-competition':[['/compare','Compare internet providers'],['/cheap-internet','Explore affordable internet plans'],['/internet-plan-comparison','Compare published plan examples'],['/research/broadband-footprint-thresholds','Understand reported network reach']],
 '/research/broadband-differences-across-neighboring-zips':[['/explore','Explore coverage by city and ZIP'],['/find','Check internet at your address'],['/compare','Compare providers'],['/internet-cost-calculator','Calculate your first-year internet cost']],
 '/research/fixed-wireless-and-wired-internet-alternatives':[['/5g-home-internet','Explore wireless home internet plans'],['/compare/5g-vs-fiber','Compare 5G home internet and fiber'],['/rural-internet','Explore rural internet options'],['/research/wireless-alternatives-to-wired-broadband','See the updated footprint threshold study']],
 '/research/fifty-six-jurisdiction-reported-gigabit-speed-ceilings':[['/gigabit-internet','Compare gigabit internet plans'],['/fastest-internet','Explore the fastest advertised plans'],['/internet-speed-calculator','Find the speed your household needs'],['/research/gigabit-tier-reporting-depth','Explore gigabit reporting depth']],
 '/internet-speed-test':[['/internet-speed-calculator','Find the speed your home needs'],['/fastest-internet','Compare faster internet plans'],['/find','Check available internet at your address']],
 '/internet-speed-calculator':[['/gigabit-internet','Compare gigabit plans'],['/internet-for-remote-work','Explore internet for working from home'],['/internet-plan-comparison','Compare published speed and price tiers']],
 '/internet-cost-calculator':[['/cheap-internet','Compare affordable internet plans'],['/internet-deals','Explore published offers'],['/internet-plan-comparison','Compare internet plan prices']],
 '/internet-plan-comparison':[['/cheap-internet','Explore budget internet plans'],['/fastest-internet','Compare high-speed internet plans'],['/internet-cost-calculator','Calculate total yearly cost']],
 '/research/broadband-footprint-thresholds':[['/compare/fiber-vs-cable','Compare fiber and cable'],['/research/fiber-vs-cable-zip-footprint-comparison','Read the fiber and cable footprint study'],['/explore','Explore your local network coverage']],
 '/research/wireless-alternatives-to-wired-broadband':[['/compare/5g-vs-fiber','Compare wireless and fiber'],['/research/fixed-wireless-and-wired-internet-alternatives','Read the original wireless alternatives study'],['/5g-home-internet','Compare wireless home internet']],
 '/research/gigabit-tier-reporting-depth':[['/gigabit-internet','Compare gigabit plans'],['/research/fifty-six-jurisdiction-reported-gigabit-speed-ceilings','Read the national gigabit speed study'],['/internet-speed-calculator','Estimate household speed needs']]
};
export const researchShoppingLinks=(route,isAllowed=()=>true)=>(resources[route]||[]).filter(([to])=>to!==route&&isAllowed(to));
export const researchShoppingSources=Object.freeze(Object.keys(resources));
export function comparisonDecisionLinks(technologies=[],isAllowed=()=>true){
 const types=new Set(technologies),rows=[['/internet-plan-comparison','Compare more published plans'],['/internet-cost-calculator','Compare first-year internet costs']];
 if(types.has('fiber')&&types.has('cable'))rows.push(['/compare/fiber-vs-cable','Compare fiber and cable connections']);
 if(types.has('fixed_wireless')&&types.has('fiber'))rows.push(['/compare/5g-vs-fiber','Compare wireless and fiber connections']);
 if(types.has('satellite')&&types.has('fiber'))rows.push(['/compare/starlink-vs-fiber','Compare satellite and fiber']);
 if(types.has('satellite')&&types.has('cable'))rows.push(['/compare/starlink-vs-cable','Compare satellite and cable']);
 return rows.filter(([p])=>isAllowed(p)).slice(0,4);
}
