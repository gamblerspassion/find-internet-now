import { useState } from 'react';
import { availableShoppingTypes,matchesShoppingType } from '@/content/localShoppingFilters.mjs';
import { MobileCompareTray } from './MobileCompareTray';
export function ShoppingFilters({options,value,onChange,scope='panel'}) {
 const types=availableShoppingTypes(options); if(types.length<=2)return null;
 return <div className="fin-shopping-filters" data-testid={`${scope}-mobile-filters`}><div role="group" aria-label="Filter internet providers" className="fin-shopping-filter-row">{types.map(([id,label])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)} data-testid={`${scope}-mobile-tech-${id}`} className="fin-shopping-chip">{label}</button>)}</div><span role="status" className="fin-shopping-count">{options.filter(o=>matchesShoppingType(o,value)).length} options</span></div>;
}
export function LocalProviderCompare({options=[],onCheck,zip='',state='',intent='',place=''}) {
 const [a,setA]=useState(''),[b,setB]=useState(''),[show,setShow]=useState(false);
 const first=options.find(o=>o.providerId===a),second=options.find(o=>o.providerId===b);
 if(options.length<2)return null;
 return <section id="local-provider-compare" className="fin-local-compare" data-testid="local-provider-compare"><div className="fin-container"><div className="fin-local-compare-heading"><div><p className="fin-local-kicker">Find your best fit</p><h2>Compare local providers</h2></div><p>Choose two options{place?` in ${place}`:''}.</p></div><div className="fin-local-compare-selectors" data-testid="panel-compare-providers">{[['a',a,setA],['b',b,setB]].map(([id,value,set])=><label key={id}>Provider {id==='a'?1:2}<select value={value} onChange={e=>{set(e.target.value);setShow(false);}}><option value="">Choose a provider</option>{options.map(o=><option key={o.providerId} value={o.providerId}>{o.partnerProgram?.name||o.name}</option>)}</select></label>)}<button type="button" className="fin-btn-primary" disabled={!first||!second||a===b} onClick={()=>setShow(true)}>Compare</button></div>{show&&first&&second&&a!==b&&<div aria-live="polite"><MobileCompareTray first={first} second={second} onCheck={onCheck} zip={zip} state={state} intent={intent} onClose={()=>setShow(false)}/></div>}</div></section>;
}

export function LocalShoppingSummary({options=[],place=''}) {
 if(!options.length)return null;
 const featured=options.filter(o=>o.partnerCandidate||o.offer?.sellable===true||o.checkoutHref).length;
 const types=availableShoppingTypes(options).filter(([id])=>id!=='all').length;
 return <section className="fin-local-summary" aria-label="Local internet at a glance"><div className="fin-container fin-local-summary-inner"><div><p className="fin-local-summary-kicker">Internet at a glance</p><h2>{place||'Your area'}</h2></div><div><strong>{options.length}</strong><span>Provider options</span></div><div><strong>{featured}</strong><span>Featured options</span></div><div><strong>{types}</strong><span>Connection types</span></div></div></section>;
}
