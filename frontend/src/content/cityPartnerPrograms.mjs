/** One city shopping program per authorized commercial program. The records
 * are the existing city/ZIP intersections, not provider-city SEO articles.
 * A SINGLE program and a SINGLE ZIP are valid inputs.
 */
import { getProgramById } from '../data/commercial/partnerCatalog.mjs';
import { rankAreaPrograms } from './featuredCoverage.mjs';
import { candidateRank, commercialTechnology, technologyPriority, paidProgramInScope } from '../data/commercial/allSpeedMarketPolicy.mjs';

export function selectCityPartnerPrograms(partnerCityEvidence = {}, associatedZips = [], state = '', networkRows = null) {
  const allowedZips = new Set(associatedZips.map(z => String(typeof z === 'string' ? z : z?.zip || ''))
    .filter(z => /^\d{5}$/.test(z)));
  const result = new Map();
  for (const [brandId, rows] of Object.entries(partnerCityEvidence || {})) {
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      const program = getProgramById(row?.programId);
      if (!program || row.brandId !== brandId || program.brandId !== brandId || !paidProgramInScope(program,state)) continue;
      // Programs still require positive ZIP evidence intersecting the requested city.
      const matchingZips = (row.zips || []).map(String).filter(z => allowedZips.has(z));
      if (!matchingZips.length) continue;
      const current = result.get(program.id);
      const technology = commercialTechnology(row.technology);
      const oldTech = current?.technology || '';
      const preferNew = !current || (technology && (!oldTech || technologyPriority(technology) < technologyPriority(oldTech)));
      const selectedTech = preferNew ? technology : oldTech;
      const rowRank = candidateRank(program,row);
      const rank = preferNew ? rowRank : (selectedTech === 'dsl' && technology === 'dsl' ? Math.max(current.rank,rowRank) : current.rank);
      result.set(program.id, {
        id: program.id, brandId, name: program.name, rank, technology:selectedTech,
        zips: [...new Set([...(current?.zips || []), ...matchingZips])].sort(),
        checkoutHref: program.id === 'starlink' ? program.checkout?.href || null : null,
      });
    }
  }
  const spectrum=result.get('spectrum');
  if(spectrum){
    const counts={cable:new Set(),fiber:new Set()};
    for(const row of partnerCityEvidence.spectrum||[]){const tech=commercialTechnology(row.technology);if(row.programId==='spectrum'&&counts[tech])for(const z of row.zips||[])if(allowedZips.has(String(z)))counts[tech].add(String(z));}
    if(counts.cable.size||counts.fiber.size)spectrum.technology=counts.fiber.size>counts.cable.size?'fiber':'cable';
  }
  const ranked=[...result.values()].sort((a,b)=>a.rank-b.rank || a.name.localeCompare(b.name));
  return networkRows===null?ranked:rankAreaPrograms(ranked,networkRows,associatedZips);
}
