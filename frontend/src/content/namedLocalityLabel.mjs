/** A raw GIS identifier is not a human neighborhood name. Keep its record and
 * geometry accessible, but do not promote it as a named geographic destination. */
export function isNamedLocalityLabel(name){
 const s=String(name??'').trim();
 return Boolean(s&&/\p{L}/u.test(s)&&!/^\{?[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\}?$/i.test(s));
}
