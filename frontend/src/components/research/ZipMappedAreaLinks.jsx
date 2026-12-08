import reconciledTownRoutes from '@/seo/reconciled-town-directory-links.json';
import {isNamedLocalityLabel} from '@/content/namedLocalityLabel.mjs';
import { compareGeographicPages } from '@/content/geographicPagePriority.mjs';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
export function ZipMappedAreaLinks({zip,areas=[]}){
 areas=areas.filter(a=>isNamedLocalityLabel(a.name));
 if(!areas.length)return null;
 const ordered=[...areas].sort(compareGeographicPages);
 const link=a=><Link key={a.url} to={reconciledTownRoutes[a.url]||a.url} className="block rounded-lg border border-line bg-white p-4 hover:border-electric-deep"><span className="block font-bold text-ink">{a.name}</span><span className="mt-1 block text-sm text-slate">{reconciledTownRoutes[a.url]?a.state:`${a.city}, ${a.state}`}</span><span className="mt-2 inline-block text-sm font-semibold text-electric-deep">Explore local research →</span></Link>;
 return <Section title={`Explore mapped neighborhoods near ZIP ${zip}`} eyebrow="Local geography" lede="Explore nearby neighborhoods, compare local networks and check internet options." tone="mist"><div data-testid="zip-mapped-area-links" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{ordered.slice(0,6).map(link)}</div>{areas.length>6&&<details className="mt-4 rounded-lg border border-line bg-white p-4"><summary className="cursor-pointer font-bold text-electric-deep">View {areas.length-6} more mapped areas</summary><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{ordered.slice(6).map(link)}</div></details>}</Section>;
}
