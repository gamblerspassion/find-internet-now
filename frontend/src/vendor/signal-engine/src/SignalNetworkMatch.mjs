/** Exact cross-vintage network matching; never merge by fuzzy retail-brand name.
 * A consumer card may legitimately represent fiber + cable for one FCC reporter.
 * Return *only* the documented networks with real archived H3 cell observations.
 */
const canon = s => String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
const category = raw => {
  const t=canon(raw);
  if (['50','fiber'].includes(t)) return 'fiber';
  if (['40','cable'].includes(t)) return 'cable';
  if (['10','dsl'].includes(t)) return 'dsl';
  if (['70','71','72','fixed_wireless'].includes(t)) return 'fixed_wireless';
  if (['60','61','satellite'].includes(t)) return 'satellite';
  return t;
};
export const signalNetworkKey = row => [String(row[0]).replaceAll('%','%25').replaceAll('|','%7C'),String(row[1]),String(row[2])].join('|');
export function verifiedSignalMatches(providerId,providerName,sourceNetworks=[],archivedNetworks=[],cellsByNetwork={}) {
  const byId=sourceNetworks.filter(n=>String(n?.operator_key??'')===providerId||String(n?.frn??'')===providerId);
  const sources=byId.length?byId:sourceNetworks.filter(n=>canon(n?.reporter)===canon(providerName));
  const matches=new Map();
  for (const source of sources) {
    if (!source?.reporter || !source?.frn || !source?.technology) continue;
    for (const row of archivedNetworks) {
      if (!Array.isArray(row)||row.length<3) continue;
      if (canon(source.reporter)!==canon(row[0]) || String(source.frn)!==String(row[1])) continue;
      if (category(source.technology)!==category(row[2])) continue;
      const networkId=signalNetworkKey(row);
      const cellIds=cellsByNetwork[networkId];
      if (!Array.isArray(cellIds)||!cellIds.length) continue;
      const reach=Number(source.reported_footprint_pct);
      matches.set(networkId,{networkId,technology:category(row[2]),sourcePeriod:source.source_period||null,
        reportedReach:Number.isFinite(reach)?reach:null,cellIds});
    }
  }
  const techOrder={fiber:0,cable:1,confirmed_wireless:2,dsl:3,fixed_wireless:4,satellite:5};
  return [...matches.values()].sort((a,b)=>(b.reportedReach??-1)-(a.reportedReach??-1)
    ||(techOrder[a.technology]??10)-(techOrder[b.technology]??10)||a.networkId.localeCompare(b.networkId));
}
