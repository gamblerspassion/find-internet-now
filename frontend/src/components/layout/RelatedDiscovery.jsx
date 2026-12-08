import {researchShoppingLinks} from '@/content/researchShoppingLinks.mjs';
import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import {Link,useLocation} from 'react-router-dom';
import {discoveryLinks} from '@/content/discoveryLinks.mjs';
/** Compact, visible contextual links; the existing geography and provider directories remain authoritative. */
export function RelatedDiscovery(){const {pathname}=useLocation(),links=discoveryLinks(pathname);if(!links.length||researchShoppingLinks(pathname.replace(/\/+$/,''),canonicalNavigation.has).length)return null;return <nav aria-label="Related internet decisions" data-testid="related-discovery" className="fin-container py-8"><div className="rounded-xl border border-line bg-white p-5 sm:p-6"><h2 className="font-display text-xl font-bold text-ink">Explore related internet options</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{links.map(({to,label})=><Link key={to} to={to} className="rounded-lg border border-line px-4 py-3 font-semibold text-ink hover:border-electric hover:text-electric-deep focus-visible:outline focus-visible:outline-2">{label} <span aria-hidden="true">→</span></Link>)}</div></div></nav>}
