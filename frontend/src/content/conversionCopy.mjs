/** Copy only: never changes a program's sale eligibility or destination. */
export const CTA=Object.freeze({search:'See My Options',request:'Get Connected',plan:'Request This Plan',service:'Request Service',submit:'Submit Service Request',provider:'View Provider',starlink:'Order Starlink'});
export const guideSearchLabel=mode=>({cheap:'Find Affordable Plans',deals:'Explore Internet Deals',fiber:'Find Fiber Plans',gig:'Find Gigabit Plans',fast:'Find High-Speed Plans',wireless:'Find Home Internet Plans',bundle:'Compare My Options'}[mode]||CTA.search);
