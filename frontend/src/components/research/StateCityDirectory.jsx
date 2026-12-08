import stateCityDirectorySupplement from '@/content/stateCityDirectorySupplement.json';
import {compareMarketPriority} from '@/content/marketClusterLinks.mjs';
import { compareGeographicPages } from '@/content/geographicPagePriority.mjs';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';

const PAGE_SIZE = 24;
const CHANNELS = {
  GIGABIT_15_PLUS: 'Gigabit network research',
  FIXED_WIRELESS_GAP: 'Home internet alternatives',
  SATELLITE_GAP: 'Rural and satellite options',
  INSUFFICIENT_DATA: 'Address lookup',
  COMPETITIVE_OR_GENERAL: 'Internet options',
};

/** One national city directory per state, sourced from the exact 26,702-route
 * V1 city manifest. All matching localities are present in HTML, with a bounded visible list,
 * and does not claim a provider can be installed at an arbitrary address.
 */
export function StateCityDirectory({ state, stateName, directory }) {
  const [search, setSearch] = useState('');
  const [show, setShow] = useState(PAGE_SIZE);
  const [focus, setFocus] = useState('all');
  const cities = useMemo(() => [...new Map([...(stateCityDirectorySupplement[String(state||'').toUpperCase()]||[]),...(directory?.cities || []),...(directory?.phase2DraftCities || []),...(directory?.phase2AdditionalDraftCities || [])].map(c=>[c.url,c])).values()].sort((a,b)=>compareMarketPriority(state,a,b)||compareGeographicPages(a,b)), [directory,state]);
  const matches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return cities.filter(city =>
      (!term || String(city.name).toLowerCase().includes(term)) &&
      (focus === 'all' || city.connectionFocus === focus)
    );
  }, [cities, search, focus]);
  if (!cities.length) return null;
  const buckets = ['all',...Object.keys(CHANNELS).filter(channel => cities.some(city => city.connectionFocus === channel))];
  return <Section id="state-city-directory" eyebrow="Explore cities" title={`Compare internet by city in ${stateName}`}
    lede="Compare local networks and plans, or search for your city."
    data-testid="state-city-directory">
    <div className="rounded-xl border border-line bg-white p-4 sm:p-5" data-testid="state-national-city-directory">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <label className="block text-sm font-bold text-ink">
          Search {cities.length.toLocaleString('en-US')} local city guides
          <input type="search" value={search} onChange={e => {setSearch(e.target.value);setShow(PAGE_SIZE);}}
            className="mt-2 block w-full rounded-lg border-2 border-line bg-white px-4 py-3 text-base text-ink focus:border-electric focus:outline-none"
            placeholder="Enter a city or locality" aria-label={`Search cities in ${stateName}`}
            data-testid="state-city-directory-search" />
        </label>
        <label className="block text-sm font-bold text-ink">Connection focus
          <select className="mt-2 block w-full rounded-lg border-2 border-line bg-white px-4 py-3 text-sm text-ink focus:border-electric focus:outline-none"
            value={focus} onChange={e=>{setFocus(e.target.value);setShow(PAGE_SIZE);}} aria-label="Filter cities by connection research">
            {buckets.map(key=><option key={key} value={key}>{key==='all'?'All cities':CHANNELS[key]}</option>)}
          </select>
        </label>
      </div>
      <p className="my-4 text-sm text-slate" aria-live="polite">{matches.length.toLocaleString('en-US')} {matches.length===1?'city guide':'city guides'} found.</p>
      {matches.length ? <>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="state-all-city-links">
          {matches.map((city,i)=><li data-fin-disclosure-item="" hidden={i>=show} key={city.url}>
            <Link to={city.url} className="flex h-full min-h-20 flex-col rounded-lg border-2 border-line bg-white px-4 py-3 text-ink hover:border-electric focus-visible:outline-2 focus-visible:outline-electric">
              <span className="font-semibold">{city.name}</span>
              <span className="mt-1 text-xs text-slate">{CHANNELS[city.connectionFocus]||'Internet options'} · {city.residentialZipCount} ZIP {city.residentialZipCount===1?'area':'areas'}{city.phase2Draft ? '' : ''}</span>
              <span className="mt-2 text-xs font-bold text-electric-deep">Explore internet options →</span>
            </Link>
          </li>)}</ul>
        {show<matches.length && <button type="button" className="fin-btn-secondary mt-5" onClick={()=>setShow(n=>n+PAGE_SIZE)} data-testid="state-city-more">
          Show more cities ({(matches.length-show).toLocaleString('en-US')} remaining)
        </button>}
      </> : <p className="rounded-lg bg-mist p-5 text-sm text-slate">No city matches that search. Try a nearby city or use the ZIP search above.</p>}
    </div>
  </Section>;
}
