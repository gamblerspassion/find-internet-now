import {publicationReady,canonicalPath} from './publicationPolicy.mjs';
/** A 301 is a release decision, never a side effect of finding a city/ZIP join.
 * Only unqualified legacy document requests can redirect. Shopping lookups,
 * address context, provider/intent parameters and other queries stay on ZIP. */
export function makeZipMigrationPolicy(approval,migration,origin,mode,verifiedMigrationSha256){
 const approved=new Set(approval?.approvedPaths||[]);
 const requested=approval?.approvedZipRedirectPaths||[];
 const enabled=mode==='public'&&publicationReady(approval,origin)&&approval.zipMigrationQaPassed===true&&/^[a-f0-9]{64}$/.test(verifiedMigrationSha256||'')&&approval.zipMigrationSha256===verifiedMigrationSha256&&migration?.schema==='fin.locked-zip-migration-candidates.v1'&&migration.lockedInventorySha256===(approval.lockedInventorySha256??approval.sourceShortlistSha256)&&Array.isArray(requested);
 const targets=new Map();
 if(enabled)for(const source of requested){const target=migration.candidateRedirects?.[source];if(/^\/zip\/\d{5}$/.test(source)&&/^\/internet\/[a-z]{2}\/[a-z0-9-]+$/.test(target||'')&&approved.has(target)&&!approved.has(source))targets.set(source,target);}
 return (route,query={})=>{const source=canonicalPath(route);if(Object.keys(query||{}).some(k=>k!=='path'))return null;const target=targets.get(source);return target?`${target}?zip=${source.slice(5)}`:null;};
}
/** Explicit shopping requests must remain ZIP results, even after a legacy
 * document redirect has been authorized. Existing provider/intent query stays. */
export function protectZipLookup(href,approvedRedirects){
 const [route,query='']=String(href||'').split('?');
 if(!/^\/zip\/\d{5}$/.test(route)||!approvedRedirects?.has(route)||query)return href;
 return `${route}?lookup=1`;
}
