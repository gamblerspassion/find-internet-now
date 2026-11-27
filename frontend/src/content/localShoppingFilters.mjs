export const SHOPPING_TYPES = [['all','All providers'],['fiber','Fiber'],['cable','Cable'],['fixed_wireless','Wireless'],['satellite','Satellite'],['dsl','DSL']];
export const shoppingTypes = o => [...new Set(o?.commercialTechnology ? [o.commercialTechnology] : o?.technologies || (o?.technology ? [o.technology] : []))];
export const matchesShoppingType = (o,type) => type==='all'||shoppingTypes(o).includes(type);
export const availableShoppingTypes = options => SHOPPING_TYPES.filter(([id])=>id==='all'||options.some(o=>matchesShoppingType(o,id)));
export const shoppingTypeLabel = t => SHOPPING_TYPES.find(([id])=>id===t)?.[1] || 'Internet';
export function areaComparisonOptions(programs, reported) {
 return [...programs.map(p=>({providerId:`program:${p.id}`,consumerBrandId:p.brandId,name:p.name,technologies:p.technology?[p.technology]:[],commercialTechnology:p.technology,partnerCandidate:true,partnerProgram:p,checkoutHref:p.checkoutHref,reportedCoveragePct:null,maxDownMbps:null})),...reported.map(p=>({providerId:p.id,consumerBrandId:p.brandId,name:p.name,technologies:p.technologies,maxDownMbps:p.maxDownMbps,reportedCoveragePct:null,localZip:p.zips[0]}))];
}
