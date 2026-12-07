// Local, synthetic UI preview only. No identity values are transmitted or persisted.
export const previewIdentityDigits=value=>String(value??'').replace(/\D/g,'').slice(0,9);
export const formatPreviewIdentity=value=>{const d=previewIdentityDigits(value);return [d.slice(0,3),d.slice(3,5),d.slice(5,9)].filter(Boolean).join('-');};
export const completePreviewIdentity=value=>previewIdentityDigits(value).length===9;
export function identityEntryPreviewEnabled(flag,hostname){return flag==='true'&&['localhost','127.0.0.1','[::1]'].includes(hostname);}
