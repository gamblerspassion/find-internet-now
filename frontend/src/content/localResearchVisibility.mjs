import {spectrumZipIsInSalesMarket} from './territoryVisibility.mjs';
const mentionsSpectrum=value=>/\bspectrum\b/i.test(JSON.stringify(value??''));
export function localReportVisible(row,zip=''){return row!=null&&(!mentionsSpectrum(row)||spectrumZipIsInSalesMarket(zip));}
const arr=x=>Array.isArray(x)?x:[];
export function scopeLocalProfiles(profiles){return arr(profiles).map(p=>({...p,networks:arr(p.networks).filter(n=>localReportVisible(n,p.zip)),speeds:arr(p.speeds).filter(n=>localReportVisible(n,p.zip)),shoppingEvidence:p.shoppingEvidence&&localReportVisible(p.shoppingEvidence,p.zip)?p.shoppingEvidence:null}));}
export function scopeLocalComparisons(comparisons){return arr(comparisons).filter(c=>c&&localReportVisible(c.higher,c.higher?.zip)&&localReportVisible(c.lower,c.lower?.zip));}
