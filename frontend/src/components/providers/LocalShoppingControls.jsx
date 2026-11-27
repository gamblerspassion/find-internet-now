import { useState } from 'react';
import { shoppingFilterCounts,comparisonDefaults,localOptionMetrics } from '@/content/localShoppingExperience.mjs';
import { MobileCompareTray } from './MobileCompareTray';
export function ShoppingFilters({options,value,onChange,scope='panel'}) {
 const types=shoppingFilterCounts(options); if(types.length<=2)return null;
 return <div className="fin-shopping-filters" data-testid={`${scope}-mobile-filters`}><div role="group" aria-label="Filter internet providers" className="fin-shopping-filter-row">{types.map(({id,label,count})=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)} data-testid={`${scope}-mobile-tech-${id}`} className="fin-shopping-chip">{label}<span aria-hidden="true" className="fin-shopping-chip-count">{count}</span></button>)}</div><span role="status" className="fin-shopping-count">{types.find(t=>t.id===value)?.count??0} options</span></div>;
}
export function LocalProviderCompare({options=[],onCheck,zip='',state='',intent='',place=''}) {
 const [a,setA]=useState(()=>comparisonDefaults(options)[0]),[b,setB]=useState(()=>comparisonDefaults(options)[1]),[show,setShow]=useState(false);
 const first=options.find(o=>o.providerId===a),second=options.find(o=>o.providerId===b);
 if(options.length<2)return null;
 return <section id="local-provider-compare" className="fin-local-compare" data-testid="local-provider-compare"><div className="fin-container"><div className="fin-local-compare-heading"><div><p className="fin-local-kicker">Find your best fit</p><h2>Compare local providers</h2></div><p>Compare plans, prices and reported speeds{place?` in ${place}`:''}.</p></div><div className="fin-local-compare-selectors" data-testid="panel-compare-providers">{[['a',a,setA],['b',b,setB]].map(([id,value,set])=><label key={id}>Provider {id==='a'?1:2}<select value={value} onChange={e=>{set(e.target.value);setShow(false);}}><option value="">Choose a provider</option>{options.map(o=><option key={o.providerId} value={o.providerId} disabled={o.providerId===(id==='a'?b:a)}>{o.partnerProgram?.name||o.name}</option>)}</select></label>)}<button type="button" className="fin-btn-primary" disabled={!first||!second||a===b} aria-expanded={show} aria-controls="local-comparison-result" onClick={()=>setShow(true)}>Compare Providers</button></div>{show&&first&&second&&a!==b&&<div id="local-comparison-result" aria-live="polite"><MobileCompareTray first={first} second={second} onCheck={onCheck} zip={zip} state={state} intent={intent} onClose={()=>setShow(false)}/></div>}</div></section>;
}

export function LocalShoppingSummary({options=[],place=''}) {
 if(!options.length)return null;
 const {featured,other,types}=localOptionMetrics(options);
 return <section className="fin-local-summary" aria-label="Local internet at a glance"><div className="fin-container fin-local-summary-inner"><div><p className="fin-local-summary-kicker">Internet at a glance</p><h2>{place||'Your area'}</h2></div><div><strong>{featured}</strong><span>Featured options</span></div><div><strong>{other}</strong><span>Other network options</span></div><div><strong>{types}</strong><span>Connection types</span></div></div></section>;
}
