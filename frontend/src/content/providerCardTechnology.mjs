/** Card service identity is not the dominant FCC network technology. */
const LABELS={fiber:'Fiber internet',cable:'Cable internet',fixed_wireless:'Wireless internet',satellite:'Satellite internet',dsl:'DSL internet'};
const SERVICE_FAMILY=Object.freeze({'att-fiber':'fiber','t-mobile-fiber':'fiber','verizon-fios':'fiber','att-internet-air':'fixed_wireless','t-mobile-home-internet':'fixed_wireless','verizon-5g-home':'fixed_wireless',starlink:'satellite'});
export function providerCardTechnology(option={},researchOnly=false){
 const explicit=!researchOnly&&SERVICE_FAMILY[option.partnerProgram?.id];
 if(explicit)return explicit;
 if(!researchOnly&&LABELS[option.commercialTechnology])return option.commercialTechnology;
 const reported=[...(option.networks||[])].sort((a,b)=>(b.reportedCoveragePct??-1)-(a.reportedCoveragePct??-1))[0]?.technology;
 return reported||option.technologies?.find(t=>LABELS[t])||'';
}
export function providerCardTechnologyLabel(option,researchOnly=false){return LABELS[providerCardTechnology(option,researchOnly)]||'Internet service';}
