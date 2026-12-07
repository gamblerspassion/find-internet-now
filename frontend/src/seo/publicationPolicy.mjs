import {validPublicPagePath} from '../ssr/publicPaths.mjs';
export function canonicalOrigin(origin){try{const u=new URL(origin);return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:null;}catch{return null;}}
export function canonicalPath(path){if(typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||/[?#\\]/.test(path))return null;const p=path.replace(/\/+$/,'')||'/';return validPublicPagePath(p)?p:null;}
export function publicationReady(a,origin){const o=canonicalOrigin(origin);return !!(o&&a?.schema==='fin.publication-approval.v1'&&a.status==='APPROVED'&&a.publicPublicationAuthorized===true&&canonicalOrigin(a.siteOrigin)===o&&Array.isArray(a.approvedPaths)&&a.approvedPaths.length&&new Set(a.approvedPaths).size===a.approvedPaths.length);}
export function makePublicationPolicy(approval,origin,mode){
 const ready=mode==='public'&&publicationReady(approval,origin);
 const allowed=new Set(ready?approval.approvedPaths:[]);
 return path=>{
  const canonical=canonicalPath(path);
  // All real routes in the owner-approved inventory are indexable in production.
  // Unrecognized URLs and preview builds stay noindex; pages still return 404 normally.
  return {noindex:!ready||!canonical||!allowed.has(canonical),canonical};
 };
}
