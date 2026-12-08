import reconciledTownRoutes from '@/seo/reconciled-town-directory-links.json';
import {isNamedLocalityLabel} from '@/content/namedLocalityLabel.mjs';
import {Link} from 'react-router-dom';
/** Optional local research navigation. Do not redirect ZIP searches or carry
 * a provider selection to a different market. The ZIP shopping hero stays first. */
export function GeographicDestinationLinks({zip,destinations=[]}){
 destinations=destinations.filter(d=>d.kind!=='neighborhood'||isNamedLocalityLabel(d.name));
 if(!destinations.length)return null;
 const preferred=d=>d.kind==='neighborhood'&&d.href===d.url?reconciledTownRoutes[d.url]:undefined;
 const card=d=><Link key={d.url} to={preferred(d)||d.href} className="rounded-lg border border-line bg-white p-3 hover:border-electric-deep"><span className="block font-semibold text-ink">{d.name}{d.kind==='neighborhood'&&d.city&&!preferred(d)?`, ${d.city}`:''}</span><span className="text-sm font-semibold text-electric-deep">Explore internet options →</span></Link>;
 return <nav className="fin-container fin-local-destinations py-6" aria-label={`City and neighborhood internet guides for ZIP ${zip}`} data-testid="zip-geographic-destinations"><div className="rounded-xl border border-line bg-mist p-4"><h2 className="font-display text-lg font-bold text-ink">Explore nearby communities</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{destinations.slice(0,3).map(card)}</div>{destinations.length>3&&<details className="mt-3"><summary className="cursor-pointer font-semibold text-electric-deep">Explore {destinations.length-3} more local areas</summary><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{destinations.slice(3).map(card)}</div></details>}</div></nav>;
}
