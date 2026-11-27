import { siteConfig, joinUrl } from "../../config/site";
import { normalizeTechnology, techLabel, TECH_META } from "../../config/technologies";
import { stateName } from "../../config/states";
import type { BorderPeer, LoadState, MarketShard, MarketViewModel, ReportedNetwork, SourceMarketRecord } from "../../types/market";
import type { SpeedSummaryRow } from "../../types/speed";
import { getJson, DataNotFoundError } from "../client/http";
import { arr, assertShard, isZip, num, padZip, str } from "../schemas/guards";
import { normalizeFindings, normalizeResearch } from "./researchAdapter";
import { getV11SpeedForZip } from "./v11SpeedAdapter";

const shardCache = new Map<string, Promise<MarketShard>>();
const marketCache = new Map<string, LoadState<MarketViewModel>>();
export const zipPrefix = (zip: string) => padZip(zip).slice(0,3);
export const shardUrl = (prefix: string) => joinUrl(siteConfig.marketDataBaseUrl, siteConfig.marketShardPattern.replace("{prefix}",prefix));
export function loadShard(prefix: string): Promise<MarketShard> {
  let p = shardCache.get(prefix);
  if (p) { shardCache.delete(prefix); shardCache.set(prefix,p); return p; }
  p = getJson(shardUrl(prefix)).then(j => assertShard(j,prefix));
  const current=p; p.catch(() => { if(shardCache.get(prefix)===current)shardCache.delete(prefix); });
  shardCache.set(prefix,p);
  if(shardCache.size>24)shardCache.delete(shardCache.keys().next().value!);
  return p;
}

function speedSourceKey(reporter: string, technology: string): string {
  return `${reporter.trim().toLowerCase().replace(/\s+/g," ")}|${technology}`;
}

/** V1.2 speeds are provider/tech observations, not a deduplicated number of households. */
function aggregateSpeeds(src: any[]): SpeedSummaryRow[] {
  const byTech = new Map<string, { technology: ReturnType<typeof normalizeTechnology>; down: number | null; up: number | null; reporterIds: Set<string>; sourceRows: any[] }>();
  src.forEach((s) => {
    const tech = normalizeTechnology(s?.technology);
    const row = byTech.get(tech) || { technology: tech, down: null, up: null, reporterIds: new Set<string>(), sourceRows: [] };
    const down = num(s?.reported_max_download_mbps ?? s?.max_down_mbps);
    const up = num(s?.reported_max_upload_mbps ?? s?.max_up_mbps);
    if (down !== null) row.down = Math.max(row.down ?? 0,down);
    if (up !== null) row.up = Math.max(row.up ?? 0,up);
    row.reporterIds.add(str(s?.provider_id) || str(s?.reporter) || `unknown-${row.sourceRows.length}`);
    row.sourceRows.push(s);
    byTech.set(tech,row);
  });
  return [...byTech.values()].map((v) => ({
    technology:v.technology, technologyLabel:techLabel(v.technology),
    maxDownMbps:v.down, maxUpMbps:v.up, providerCount:v.reporterIds.size,
    coveragePct:null, // overlapping provider speed records cannot be summed into unique-home reach
    raw:{observations:v.sourceRows},
  }));
}

function normalizeNetwork(n: any, periods: string[], reportedSpeeds: Map<string,{down:number|null;up:number|null}>): ReportedNetwork | null {
  const providerId = str(n?.provider_id) || str(n?.operator_key) || str(n?.frn);
  if (!providerId) return null;
  const technology=normalizeTechnology(n?.technology ?? n?.technology_code);
  const providerName=str(n?.provider_name) || str(n?.reporter) || providerId;
  const speed=reportedSpeeds.get(speedSourceKey(providerName,technology));
  return {
    providerId, providerName, technology, technologyLabel:techLabel(technology),
    maxDownMbps:num(n?.max_down_mbps) ?? speed?.down ?? null,
    maxUpMbps:num(n?.max_up_mbps) ?? speed?.up ?? null,
    reportedCoveragePct:num(n?.coverage_pct ?? n?.reported_footprint_pct),
    locationCount:num(n?.location_count ?? n?.reported_location_count),
    isWired:n?.is_wired ?? TECH_META[technology].wired,
    sourcePeriod:str(n?.source_period) || periods[0] || null, raw:n,
  };
}
function normalizePeer(p:any):BorderPeer|null {
  const zip=str(p?.zip);if (!zip) return null;
  return {
    zip:padZip(zip), areaLabel:str(p?.area_label) || str(p?.city) || zip,
    state:str(p?.state) || "",
    networkCount:num(p?.network_count),
    wiredNetworkCount:num(p?.wired_network_count ?? p?.meaningful_wired_reporting_brands),
    fiberCoveragePct:num(p?.fiber_pct ?? p?.fiber_leading_pct),
    maxDownMbps:num(p?.max_down_mbps), raw:p,
  };
}
const periodLabel=(p:any) => typeof p==="string"?p:str(p?.label)||str(p?.period)||str(p?.id)||"";

export function normalizeMarket(rec: SourceMarketRecord, shard:MarketShard):MarketViewModel {
  const zip=padZip(rec.zip);
  const periods=arr(rec.source_periods).map(periodLabel).filter(Boolean);
  const hero=rec.hero || {}, seo=rec.seo || {}, state=(rec.state || "").toUpperCase();
  const areaLabel=rec.area_label || zip;
  const sourceSpeeds=arr(rec.speed_summary);
  const speedByReporter=new Map<string,{down:number|null;up:number|null}>();
  sourceSpeeds.forEach((s:any) => {
    const key=speedSourceKey(str(s?.reporter),normalizeTechnology(s?.technology));
    const prev=speedByReporter.get(key);
    const down=num(s?.reported_max_download_mbps ?? s?.max_down_mbps);
    const up=num(s?.reported_max_upload_mbps ?? s?.max_up_mbps);
    speedByReporter.set(key,{down:down===null?prev?.down??null:Math.max(down,prev?.down??0),up:up===null?prev?.up??null:Math.max(up,prev?.up??0)});
  });
  const networks=arr(rec.networks).map((n:any)=>normalizeNetwork(n,periods,speedByReporter)).filter(Boolean) as ReportedNetwork[];
  networks.sort((a,b)=>(b.reportedCoveragePct??-1)-(a.reportedCoveragePct??-1));
  const speedSummary=aggregateSpeeds(sourceSpeeds);
  const findings=normalizeFindings(rec.findings);
  const center=Array.isArray(hero.center)&&hero.center.length===2?(hero.center as [number,number]):null;
  const filled=[networks.length,speedSummary.length,findings.length,arr(rec.official_border_peers).length].filter(n=>n>0).length;
  const method=rec.network_data_status==="DIRECT"
    ? `FCC provider-reported network observations for ${periods.join(", ") || "the recorded reporting period"}; approximate Census ZIP-area summaries. A reported footprint does not confirm installation at one address. Independent provider footprints may overlap. Neighbor comparisons use official Census ZCTA borders and comparable FCC network snapshots.`
    : "Limited local FCC evidence. Nearby information is context only, not a claim of service at a particular address.";
  // Every finding reference links to a matching source row in the page's citation ledger.
  const refs=[...new Set(findings.flatMap(f => f.evidenceRefs))];
  const citations=refs.map(ref => {
    const officialBorder=ref.startsWith("CENSUS_2020_BORDER:");
    const speed=ref.startsWith("V11:");
    const archivedCellResearch=/^(R28:|R29:|S60:)/.test(ref);
    return { id:ref,
      label:officialBorder?"U.S. Census 2020 ZCTA shared-border relationship":
        archivedCellResearch?"Archived FCC map-cell research — period not independently certified":
        speed?"FCC National Broadband Map — advertised speed reporting":"FCC Broadband Data Collection — provider-reported network footprint",
      url:officialBorder?"https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html":"https://broadbandmap.fcc.gov/home",
      period:officialBorder?"2020":archivedCellResearch?"Archived; observation date unverified":periods[0]||null,
    };
  });
  if (rec.network_data_status==="DIRECT" && !citations.length) {
    citations.push({id:`FCC-${zip}`,label:"FCC Broadband Data Collection — provider-reported network footprint",url:"https://broadbandmap.fcc.gov/home",period:periods[0]||null});
  }
  const originalCitations=arr<any>((rec.research||{}).sources || (rec.research||{}).citations);
  const allCitations=[...new Map([...originalCitations,...citations].map((x:any)=>[x.id,x])).values()];
  return {
    zip, prefix:zipPrefix(zip),areaLabel,state,city:str(hero.city)||str(rec.city)||areaLabel,
    geoBasis:str(rec.geo_basis),releaseId:shard.release_id,dataStatus:rec.network_data_status||"NONE",sourcePeriods:periods,
    headline:str(hero.headline),subhead:str(hero.subhead),
    camera:{center,bbox:Array.isArray(hero.bbox)&&hero.bbox.length===4?(hero.bbox as any):null,zoom:num(hero.zoom)},
    networks,speedSummary,findings,borderPeers:arr(rec.official_border_peers).map(normalizePeer).filter(Boolean) as BorderPeer[],
    research:normalizeResearch({
      ...rec.research,
      summary:str((rec.research||{}).summary)||str((rec as any).local_answer),
      methodology:str((rec.research||{}).methodology)||method,
      sources:allCitations,
    }),
    seo:{
      title:str(seo.title)||`Internet Providers in ${areaLabel}, ${state} ${zip}`,
      description:str(seo.description)||`Compare FCC-reported internet networks, speeds, and local broadband research for ${areaLabel}, ${stateName(state)} ${zip}.`,
      canonicalPath:str(seo.canonical_path)||`/zip/${zip}`,
      h1:str(seo.h1)||`Internet providers in ${areaLabel}, ${state} ${zip}`,
    },
    qa:{status:str(rec.qa?.status)||str(seo.indexability_decision),warnings:arr<string>(rec.qa?.warnings).map(String)},
    isFixture:Boolean(shard._fixture||rec._fixture),completeness:filled>=4?"complete":filled>=2?"partial":"minimal",source:rec,
  };
}

export async function getMarketByZip(rawZip:string):Promise<LoadState<MarketViewModel>> {
  const zip=String(rawZip||"").trim();
  if (!isZip(zip))return {status:"error",message:"Enter a valid five-digit ZIP code."};
  const cached=marketCache.get(zip);if (cached){marketCache.delete(zip);marketCache.set(zip,cached);return cached;}
  let result:LoadState<MarketViewModel>;
  try{
    const shard=await loadShard(zipPrefix(zip));const rec=shard.markets[zip];
    if (!rec)result={status:"not_found",message:`ZIP ${zip} is not in this market-data release.`};
    else {
      // The default release uses pre-merged V11 arrays. For unmerged states only,
      // an optional R2/Worker sidecar may supply the same original FCC observations.
      // Slow/unavailable speed sidecars must not break network/checkout information.
      let enriched = rec;
      if (!arr(rec.speed_summary).length && siteConfig.speedDataBaseUrl && rec.state) {
        try {
          const speeds = await getV11SpeedForZip(zip,rec.state);
          if (speeds.length) enriched = {
            ...rec,speed_summary:speeds,
            qa:{...rec.qa,v11_speed_included:true,v11_speed_source_period:"2025-12-31"},
            source_periods:[...new Set([...arr(rec.source_periods),"2025-12-31"])],
          };
        } catch (err) {
          // The missing section remains visible as an explicit gap, never invented data.
          if (process.env.NODE_ENV !== "production") console.warn("V11 speed add-on unavailable",zip,err);
        }
      }
      const vm=normalizeMarket({...enriched,zip},shard);
      const missing=[!vm.networks.length&&"networks",!vm.speedSummary.length&&"speed_summary",!vm.findings.length&&"findings"].filter(Boolean) as string[];
      result=missing.length?{status:"partial",data:vm,missing}:{status:"success",data:vm};
    }
  }catch(e){result=e instanceof DataNotFoundError?{status:"not_found",message:`No market data published for ZIP prefix ${zipPrefix(zip)}.`}:{status:"error",message:(e as Error).message||"Market data failed to load."};}
  if(result.status!=="error"){marketCache.set(zip,result);if(marketCache.size>256)marketCache.delete(marketCache.keys().next().value!);}return result;
}
export const marketData=(s:LoadState<MarketViewModel>)=>s.status==="success"||s.status==="partial"?s.data:null;
export async function getMarketNetworks(zip:string){return marketData(await getMarketByZip(zip))?.networks??[];}
export async function getMarketSpeedData(zip:string){return marketData(await getMarketByZip(zip))?.speedSummary??[];}
