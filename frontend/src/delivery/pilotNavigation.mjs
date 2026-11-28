/** Only the isolated pilot document supplies an allowlist. Stateful, query-qualified,
 * hash, same-document and non-pilot navigation retain the original router. */
export function preparedDocumentDestination(href,{origin,pathname,state,allowlist}){
 if(!Array.isArray(allowlist)||state!==null&&state!==undefined)return null;
 let u;try{u=new URL(href,origin+pathname);}catch{return null;}
 if(u.origin!==origin||u.search||u.hash)return null;
 const normalized=u.pathname.replace(/\/+$/,'')||'/';
 if(normalized===pathname.replace(/\/+$/,'')||normalized==='/'&&pathname==='/')return null;
 return allowlist.includes(normalized)?u.pathname:null;
}
