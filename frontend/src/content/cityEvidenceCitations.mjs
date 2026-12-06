/** Public, source-specific citation links for city research generated from FCC
 * December 2025 fixed-availability records and Census 2020 ZCTA geography.
 * A link to a dataset is not a fabricated direct link to a specific ZIP row.
 */
export const FCC_FIXED_DOWNLOAD = 'https://broadbandmap.fcc.gov/data-download/nationwide-data';
export const FCC_MAP_HELP = 'https://help.bdc.fcc.gov/hc/en-us/articles/10467446103579-How-to-Use-the-FCC-s-National-Broadband-Map';
export const CENSUS_ZCTA_PLACE = 'https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html';
export const CENSUS_ZCTA_EXPLAINER = 'https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html';

export function readablePeriod(period) {
  if (!/^\d{4}-\d\d-\d\d$/.test(String(period || ''))) return 'source period not recorded';
  const [year,month,day] = period.split('-');
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const m=Number(month);
  return m>=1 && m<=12 ? `${months[m-1]} ${Number(day)}, ${year}` : period;
}

export function cityEvidenceCitation(ref) {
  const value=String(ref||'');
  let match=value.match(/^FCC:(\d{4}-\d\d-\d\d):ZCTA:(\d{5})$/);
  if (match) return {
    kind:'fcc',ref:value,url:FCC_FIXED_DOWNLOAD,
    label:`FCC broadband data · ZIP area ${match[2]} · ${readablePeriod(match[1])}`,
    detail:`FCC broadband network reports · ZIP ${match[2]} · ${readablePeriod(match[1])}.`
  };
  match=value.match(/^CENSUS_2020_BORDER:(\d{5}):(\d{5})$/);
  if (match) return {
    kind:'census',ref:value,url:CENSUS_ZCTA_PLACE,
    label:`U.S. Census · 2020 ZIP-area geography ${match[1]} / ${match[2]}`,
    detail:'U.S. Census ZIP-to-place relationship files.'
  };
  // The project's archived ZIP research is directly inspectable in the
  // published market-data shards. These are not presented as FCC deep links.
  match=value.match(/^V11:(\d{4}-\d\d-\d\d):(\d{5}):/);
  if(match) return {kind:'archive',ref:value,url:`/data/markets/${match[2].slice(0,3)}.json`,
    label:`Original ZIP ${match[2]} speed research · ${readablePeriod(match[1])}`,
    detail:'Original ZIP-market speed research and source records.'};
  match=value.match(/^V11:.*:ZCTA:(\d{5})$/);
  if(match) return {kind:'archive',ref:value,url:`/data/markets/${match[1].slice(0,3)}.json`,
    label:`Original ZIP ${match[1]} speed comparison research`,
    detail:'View the FCC-derived speed comparison and original reporting context in the source ZIP market record.'};
  match=value.match(/^R28:(\d{5}):/);
  if(match) return {kind:'archive',ref:value,url:`/data/markets/${match[1].slice(0,3)}.json`,
    label:`Original ZIP ${match[1]} network-cell research`,
    detail:'View the original local research and its archived H3 network-cell evidence in the ZIP market record.'};
  match=value.match(/^S35:\d+:(\d{5}):/);
  if(match) return {kind:'archive',ref:value,url:`/data/markets/${match[1].slice(0,3)}.json`,
    label:`Original ZIP ${match[1]} neighboring-area research`,
    detail:'Original neighboring-ZIP study and source records.'};
  return null;
}

export function cityEvidenceCitations(refs, max=4) {
  const seen=new Set();
  return (Array.isArray(refs)?refs:[]).map(cityEvidenceCitation)
    .filter(x=>x && !seen.has(x.ref) && seen.add(x.ref)).slice(0,max);
}

/** UI-facing source URLs follow the configured data host; local audits use /data. */
export function publishedCityEvidenceUrl(source,base='/data'){
 const url=source?.url||'';
 return source?.kind==='archive'&&/^\/data\/markets\/\d{3}\.json$/.test(url) ? String(base||'/data').replace(/\/+$/,'')+url.slice('/data'.length) : url;
}
