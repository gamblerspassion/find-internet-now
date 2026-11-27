// Verified same-GEOID spellings. These are research aliases, not new SEO or sales routes.
const aliases=Object.freeze({MO:Object.freeze({'o-fallon':Object.freeze({slug:'ofallon',geoid:'2954074'})}),ID:Object.freeze({'coeur-d-alene':Object.freeze({slug:'coeur-dalene',geoid:'1616750'})})});
export function selectCensusGuide(document,state,slug){
 if(document?.state!==state)return null;
 const own=document.cities?.[slug];if(own)return own;
 const alias=aliases[state]?.[slug];if(!alias)return null;
 const guide=document.cities?.[alias.slug];
 if(!guide||guide.state!==state||guide.slug!==alias.slug||guide.geoid!==alias.geoid)return null;
 // The canonical city already has a real overview. Never let a reconstructed
 // draft override it or suppress its verified commercial program.
 const {overview,...research}=guide;
 return {...research,slug,newOverview:false,commercialStatus:'EXISTING_ROUTE_UNCHANGED',researchSourceSlug:alias.slug};
}
export function canonicalCensusGuideRoute(route){
 if(typeof route!=='string')return route;
 for(const [st,records] of Object.entries(aliases))for(const [canonical,alias] of Object.entries(records))if(route===`/internet/${st.toLowerCase()}/${alias.slug}`)return `/internet/${st.toLowerCase()}/${canonical}`;
 return route;
}
