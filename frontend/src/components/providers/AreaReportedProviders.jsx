import { matchesShoppingType } from '@/content/localShoppingFilters.mjs';
import { Link } from 'react-router-dom';
import { reportedProviderDestination } from '@/content/localShoppingExperience.mjs';
import { reportedProviderOrderUrl } from '@/content/reportedProviderOrderUrl.mjs';
import { ProviderMark, fmtMbps } from './ProviderMark';
import { groupLocalNetworks } from '@/content/localProviderVisibility.mjs';
import { shoppingPrice } from '@/data/commercial/shoppingPriceCatalog.mjs';
const labels={fiber:'Fiber',cable:'Cable',fixed_wireless:'Wireless internet',dsl:'DSL',satellite:'Satellite'};
export function AreaReportedProviders({rows=[],zips=[],programs=[],filter="all",state=""}){
  const providers=groupLocalNetworks(rows,zips,programs).filter(p=>matchesShoppingType(p,filter));
  if(!providers.length)return null;
  const card=p=>{const outsideOrderUrl=reportedProviderOrderUrl(p);const reference=shoppingPrice({providerId:p.id,technologies:p.technologies},state,{includeResearch:true});return <li key={p.id} className="fin-area-reported-card"><ProviderMark profile={{id:p.brandId||p.id,name:p.name}} size="hero"/><div className="min-w-0 flex-1"><p className="break-words text-base font-extrabold text-ink">{p.name}</p><p className="text-sm text-slate">{p.technologies.map(t=>labels[t]||t).join(' · ')}{p.maxDownMbps!=null?` · Reported up to ${fmtMbps(p.maxDownMbps)}`:''}</p>{reference?.informationalOnly&&<p className="fin-research-price-label"><strong>${reference.amount.toFixed(2)}/mo</strong> · Research example · {reference.marketScope}</p>}</div>{outsideOrderUrl?<a className="fin-link shrink-0 text-sm font-bold" href={outsideOrderUrl} target="_blank" rel="noopener noreferrer" aria-label={`Order internet from ${p.name} (opens in a new tab)`}>Order Now →</a>:<Link className="fin-link shrink-0 text-sm font-bold" to={reportedProviderDestination(p)} aria-label={`View ${p.name} coverage in ZIP ${p.zips[0]}`}>View coverage →</Link>}</li>;};
  return <section className="mt-4 border-t border-line pt-4" data-testid="area-reported-providers" aria-label="Other internet providers"><h2 className="mb-3 text-lg font-extrabold text-ink">Other internet providers</h2><ul className="space-y-2">{providers.slice(0,4).map(card)}</ul>{providers.length>4&&<details className="mt-3"><summary className="cursor-pointer font-semibold text-electric-deep">See {providers.length-4} more providers</summary><ul className="mt-3 space-y-2">{providers.slice(4).map(card)}</ul></details>}<p className="mt-2 text-sm text-slate">Reported networks; service varies by address.</p></section>;
}
