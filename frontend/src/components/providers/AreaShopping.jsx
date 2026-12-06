import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { CityPartnerOffers } from './CityPartnerOffers';
import { AreaReportedProviders } from './AreaReportedProviders';
import { LocalProviderCompare,LocalShoppingSummary } from './LocalShoppingControls';
import { groupLocalNetworks } from '@/content/localProviderVisibility.mjs';
import { areaComparisonOptions } from '@/content/localShoppingFilters.mjs';
export function AreaShopping({place,state,programs=[],rows=[],zips=[],onChoose,selectedZip,onClearZip,locationControl}) {
 return <div className="fin-area-shopping" data-testid="area-unified-shopping">{selectedZip&&onClearZip&&<button type="button" className="fin-city-selected-zip mb-2" onClick={onClearZip} data-testid="area-clear-zip">ZIP {selectedZip} ×<span className="sr-only"> Show all local options</span></button>}{!programs.length && locationControl && <div className="fin-featured-heading-row"><h2 className="fin-results-list-heading">Internet options</h2>{locationControl}</div>}<CityPartnerOffers compact disclosure={<div className="fin-p1-utility fin-compact-disclosure"><CommissionDisclosure compact/></div>} locationControl={locationControl} place={place} state={state} programs={programs} onChoose={onChoose} selectedZip={selectedZip} showFilters={false} leadingProgramId={programs[0]?.id}/><AreaReportedProviders rows={rows} zips={zips} programs={programs} filter="all" state={state}/></div>;
}
export function AreaProviderCompare({place,state,programs=[],rows=[],zips=[],onChoose,selectedZip}) {
 const options=areaComparisonOptions(programs,groupLocalNetworks(rows,zips,programs));
 return <><LocalShoppingSummary options={options} place={place}/><LocalProviderCompare key={`${place}:${selectedZip||''}`} options={options} place={place} state={state} zip={selectedZip||(zips.length===1?zips[0]:'')} onCheck={id=>{const p=programs.find(p=>`program:${p.id}`===id);if(p)onChoose({id:p.brandId,name:p.name,programId:p.id,technology:p.technology},'');}}/></>;
}
