import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { useState } from 'react';
import { CityPartnerOffers } from './CityPartnerOffers';
import { AreaReportedProviders } from './AreaReportedProviders';
import { ShoppingFilters,LocalProviderCompare,LocalShoppingSummary } from './LocalShoppingControls';
import { groupLocalNetworks } from '@/content/localProviderVisibility.mjs';
import { areaComparisonOptions,matchesShoppingType } from '@/content/localShoppingFilters.mjs';
export function AreaShopping({place,state,programs=[],rows=[],zips=[],onChoose,selectedZip,onClearZip}) {
 const [filter,setFilter]=useState('all');
 const reported=groupLocalNetworks(rows,zips,programs);
 const options=areaComparisonOptions(programs,reported);
 const active=options.some(o=>matchesShoppingType(o,filter))?filter:'all';
 return <div className="fin-area-shopping" data-testid="area-unified-shopping">{selectedZip&&onClearZip&&<button type="button" className="fin-city-selected-zip mb-2" onClick={onClearZip} data-testid="area-clear-zip">ZIP {selectedZip} ×<span className="sr-only"> Show all local options</span></button>}<ShoppingFilters options={options} value={active} onChange={setFilter} scope="area"/><div className="fin-p1-utility">{options.length>=2&&<a href="#local-provider-compare" className="fin-shopping-compare-link">Compare providers ↓</a>}{programs.some(p=>matchesShoppingType(p,active))&&<CommissionDisclosure/>}</div><CityPartnerOffers compact place={place} state={state} programs={programs.filter(p=>matchesShoppingType(p,active))} onChoose={onChoose} selectedZip={selectedZip} showFilters={false} leadingProgramId={programs[0]?.id}/><AreaReportedProviders rows={rows} zips={zips} programs={programs} filter={active} state={state}/></div>;
}
export function AreaProviderCompare({place,state,programs=[],rows=[],zips=[],onChoose,selectedZip}) {
 const options=areaComparisonOptions(programs,groupLocalNetworks(rows,zips,programs));
 return <><LocalShoppingSummary options={options} place={place}/><LocalProviderCompare key={`${place}:${selectedZip||''}`} options={options} place={place} state={state} zip={selectedZip||(zips.length===1?zips[0]:'')} onCheck={id=>{const p=programs.find(p=>`program:${p.id}`===id);if(p)onChoose({id:p.brandId,name:p.name,programId:p.id,technology:p.technology},'');}}/></>;
}
