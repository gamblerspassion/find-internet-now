import { getPartnerStartingPrice, getPartnerPublishedSpeedMbps, getPartnerCardHeadline } from '../data/commercial/currentPartnerPriceGuide.mjs';
import { wirelessPartnerMerchandising } from '../data/commercial/wirelessPartnerMerchandising.mjs';
const TECH = {fiber:'Fiber internet',cable:'Cable internet',dsl:'Home internet',fixed_wireless:'Fixed wireless',satellite:'Satellite internet'};
export function featuredOfferPresentation(program, state, plans = []) {
  const technology = program.technology || '';
  const price = getPartnerStartingPrice(program.id,state,technology);
  const wireless = wirelessPartnerMerchandising(program.id);
  const copper = technology === 'dsl' ? getPartnerCardHeadline(program.id,technology,null) : null;
  const maxDown = getPartnerPublishedSpeedMbps(program.id,state,technology);
  const matching = price && plans.find(p=>p.programId===program.id && !p.isHistoricalExample && !p.marketSpecificPromotion && Number(p.priceMonthly)===price.amount);
  return {price, maxDown, serviceType:wireless?.serviceType || TECH[technology] || 'Home internet',
    detail:wireless?.detail || '', eyebrow:copper?'Home internet':wireless?.eyebrow||'Speeds up to',
    benefit:copper||wireless?.benefit||'', planId:matching?.planId||''};
}
